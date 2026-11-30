import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { cookies } from "next/headers";
import { type AuthTokenPayload } from "./types";

export const AUTH_COOKIE_NAME = "token";

function getJwtSecret(): string {
  return process.env.JWT_SECRET || "dev-secret";
}

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function verifyPassword(
  password: string,
  hashedPassword: string
): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}

export function generateToken(
  payload: Omit<AuthTokenPayload, "iat" | "exp">,
  expiresIn: SignOptions["expiresIn"] = "7d"
): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn });
}

export function verifyToken(token: string): AuthTokenPayload | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (typeof decoded === "string" || !decoded) {
      return null;
    }
    return decoded as AuthTokenPayload;
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<AuthTokenPayload | null> {
  try {
    const cookieStore = await cookies();
    const token =
      cookieStore.get(AUTH_COOKIE_NAME)?.value ??
      cookieStore.get("auth_token")?.value;

    if (!token) {
      return null;
    }

    return verifyToken(token);
  } catch {
    return null;
  }
}
