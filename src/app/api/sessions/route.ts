import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { handleApiError, requireAuth } from "@/lib/api-helpers";
import { ExamSessionStatus, UserRole } from "@/lib/types";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const where =
      user.role === UserRole.ADMIN ? {} : { studentId: user.id };

    const sessions = await prisma.examSession.findMany({
      where,
      include: {
        exam: { select: { title: true, duration: true } },
        student: { select: { name: true, email: true } },
        _count: { select: { violations: true } },
      },
      orderBy: { startedAt: "desc" },
    });

    return NextResponse.json(sessions);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const body = await req.json().catch(() => ({}));
    const examId = typeof body?.examId === "string" ? body.examId.trim() : "";

    if (!examId) {
      return NextResponse.json(
        { error: "Exam ID is required" },
        { status: 400 }
      );
    }

    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      select: { id: true, isActive: true },
    });

    if (!exam || (user.role !== UserRole.ADMIN && !exam.isActive)) {
      return NextResponse.json({ error: "Exam not found" }, { status: 404 });
    }

    const existing = await prisma.examSession.findFirst({
      where: {
        examId,
        studentId: user.id,
        status: ExamSessionStatus.IN_PROGRESS,
      },
    });

    if (existing) {
      return NextResponse.json(existing);
    }

    const session = await prisma.examSession.create({
      data: {
        examId,
        studentId: user.id,
        status: ExamSessionStatus.IN_PROGRESS,
      },
    });

    return NextResponse.json(session, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
