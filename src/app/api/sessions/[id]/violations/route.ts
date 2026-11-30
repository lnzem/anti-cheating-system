import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { handleApiError, requireAuth } from "@/lib/api-helpers";
import { ExamSessionStatus, UserRole } from "@/lib/types";

type RouteContext = { params: Promise<{ id: string }> };

const AUTO_FLAG_THRESHOLD = 5;

export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const user = await requireAuth(req);
    const { id } = await context.params;

    const session = await prisma.examSession.findUnique({
      where: { id },
      select: { id: true, studentId: true },
    });

    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    if (user.role !== UserRole.ADMIN && session.studentId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const violations = await prisma.violationLog.findMany({
      where: { sessionId: id },
      orderBy: { timestamp: "asc" },
    });

    return NextResponse.json(violations);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const user = await requireAuth(req);
    const { id } = await context.params;

    const session = await prisma.examSession.findUnique({
      where: { id },
      select: { id: true, studentId: true, status: true },
    });

    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    if (user.role !== UserRole.ADMIN && session.studentId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const type = typeof body?.type === "string" ? body.type.trim() : "";
    const description =
      typeof body?.description === "string" ? body.description.trim() : "";
    const metadata = body?.metadata;

    if (!type || !description) {
      return NextResponse.json(
        { error: "Type and description are required" },
        { status: 400 }
      );
    }

    const serializedMetadata =
      metadata !== undefined && metadata !== null
        ? typeof metadata === "string"
          ? metadata
          : JSON.stringify(metadata)
        : null;

    const violation = await prisma.violationLog.create({
      data: {
        sessionId: id,
        type,
        description,
        metadata: serializedMetadata,
      },
    });

    const count = await prisma.violationLog.count({
      where: { sessionId: id },
    });

    if (
      count >= AUTO_FLAG_THRESHOLD &&
      session.status === ExamSessionStatus.IN_PROGRESS
    ) {
      await prisma.examSession.update({
        where: { id },
        data: { status: ExamSessionStatus.FLAGGED },
      });
    }

    return NextResponse.json(violation, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
