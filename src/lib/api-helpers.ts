import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, verifyToken } from "./auth";
import prisma from "./prisma";
import { type PublicUser, UserRole } from "./types";

export interface ApiErrorBody {
  error: string;
  details?: unknown;
}

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export function errorResponse(
  message: string,
  status = 400,
  details?: unknown
): NextResponse<ApiErrorBody> {
  const body: ApiErrorBody =
    details !== undefined ? { error: message, details } : { error: message };
  return NextResponse.json(body, { status });
}

export function badRequestResponse(
  message = "Bad request",
  details?: unknown
): NextResponse<ApiErrorBody> {
  return errorResponse(message, 400, details);
}

export function unauthorizedResponse(
  message = "Authentication required"
): NextResponse<ApiErrorBody> {
  return errorResponse(message, 401);
}

export function forbiddenResponse(
  message = "Insufficient permissions"
): NextResponse<ApiErrorBody> {
  return errorResponse(message, 403);
}

export function notFoundResponse(
  message = "Resource not found"
): NextResponse<ApiErrorBody> {
  return errorResponse(message, 404);
}

export function conflictResponse(
  message = "Resource conflict"
): NextResponse<ApiErrorBody> {
  return errorResponse(message, 409);
}

export function serverErrorResponse(
  message = "Internal server error",
  error?: unknown
): NextResponse<ApiErrorBody> {
  if (error !== undefined) {
    console.error("[API Error]", message, error);
  }
  return errorResponse(message, 500);
}

export function successResponse<T>(data: T, status = 200): NextResponse<T> {
  return NextResponse.json(data, { status });
}

export function handleApiError(error: unknown): NextResponse<ApiErrorBody> {
  if (error instanceof ApiError) {
    return errorResponse(error.message, error.status, error.details);
  }
  if (error instanceof SyntaxError) {
    return badRequestResponse("Invalid JSON payload in request body");
  }
  if (error && typeof error === "object" && "code" in error) {
    const prismaError = error as { code: string; message?: string };
    if (prismaError.code === "P2002") {
      return conflictResponse("A record with this identifier already exists");
    }
    if (prismaError.code === "P2025") {
      return notFoundResponse("Requested record not found");
    }
    if (prismaError.code === "P2003") {
      return badRequestResponse("Operation failed due to related records constraint");
    }
  }
  console.error("[Unhandled Server Error]", error);
  const message =
    error instanceof Error && error.message
      ? error.message
      : "Internal server error";
  return serverErrorResponse(message, error);
}

export async function safeJsonBody<T = Record<string, unknown>>(
  req: NextRequest
): Promise<T> {
  try {
    const body = await req.json();
    return (body && typeof body === "object" ? body : {}) as T;
  } catch {
    return {} as T;
  }
}

export function extractTokenFromRequest(request?: NextRequest): string | null {
  if (request) {
    const cookieToken =
      request.cookies.get(AUTH_COOKIE_NAME)?.value ??
      request.cookies.get("auth_token")?.value;

    if (cookieToken) {
      return cookieToken;
    }

    const authHeader = request.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      return authHeader.slice(7).trim() || null;
    }
  }

  return null;
}

export async function getAuthUser(
  request?: NextRequest
): Promise<PublicUser | null> {
  let token = extractTokenFromRequest(request);

  if (!token) {
    try {
      const cookieStore = await cookies();
      token =
        cookieStore.get(AUTH_COOKIE_NAME)?.value ??
        cookieStore.get("auth_token")?.value ??
        null;
    } catch {
      token = null;
    }
  }

  if (!token) {
    return null;
  }

  const payload = verifyToken(token);
  if (!payload?.userId) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      createdAt: true,
    },
  });

  if (!user) {
    return null;
  }

  return {
    ...user,
    role: user.role as UserRole,
  };
}

export async function requireAuth(request: NextRequest): Promise<PublicUser> {
  const user = await getAuthUser(request);
  if (!user) {
    throw new ApiError(401, "Authentication required");
  }
  return user;
}

export async function requireAdmin(request: NextRequest): Promise<PublicUser> {
  const user = await requireAuth(request);
  if (user.role !== UserRole.ADMIN) {
    throw new ApiError(403, "Admin access required");
  }
  return user;
}

export type RouteContext<TParams = Record<string, string>> = {
  params: Promise<TParams>;
};

export type AuthenticatedRouteContext<TParams = Record<string, string>> = {
  user: PublicUser;
  params: Promise<TParams>;
};

export type AuthenticatedHandler<TParams = Record<string, string>> = (
  request: NextRequest,
  context: AuthenticatedRouteContext<TParams>
) => Promise<NextResponse | Response> | NextResponse | Response;

export function withAuth<TParams = Record<string, string>>(
  handler: AuthenticatedHandler<TParams>
) {
  return async (
    request: NextRequest,
    context?: RouteContext<TParams>
  ): Promise<NextResponse | Response> => {
    try {
      const user = await requireAuth(request);
      const params = context?.params ?? Promise.resolve({} as TParams);
      return await handler(request, { user, params });
    } catch (error) {
      return handleApiError(error);
    }
  };
}

export function withAdmin<TParams = Record<string, string>>(
  handler: AuthenticatedHandler<TParams>
) {
  return withAuth<TParams>(async (request, context) => {
    if (context.user.role !== UserRole.ADMIN) {
      return forbiddenResponse("Admin access required");
    }

    return handler(request, context);
  });
}
