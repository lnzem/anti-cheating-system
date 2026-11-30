import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { handleApiError, requireAuth } from "@/lib/api-helpers";
import { ExamSessionStatus, type Question, UserRole } from "@/lib/types";

type RouteContext = { params: Promise<{ id: string }> };

function parseQuestions(raw: string): Question[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Question[]) : [];
  } catch {
    return [];
  }
}

export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const user = await requireAuth(req);
    const { id } = await context.params;

    const session = await prisma.examSession.findUnique({
      where: { id },
      include: {
        exam: true,
        student: { select: { name: true, email: true } },
        violations: { orderBy: { timestamp: "asc" } },
        _count: { select: { violations: true } },
      },
    });

    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    if (user.role !== UserRole.ADMIN && session.studentId !== user.id) {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 }
      );
    }

    const questions = parseQuestions(session.exam.questions);
    const visibleQuestions =
      user.role === UserRole.ADMIN
        ? questions
        : questions.map(({ id: qId, text, options, points }) => ({
            id: qId,
            text,
            options,
            points,
          }));

    return NextResponse.json({
      ...session,
      exam: { ...session.exam, questions: visibleQuestions },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest, context: RouteContext) {
  try {
    const user = await requireAuth(req);
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const { answers, status } = body ?? {};

    const session = await prisma.examSession.findUnique({
      where: { id },
      include: {
        exam: true,
        _count: { select: { violations: true } },
      },
    });

    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    if (user.role !== UserRole.ADMIN && session.studentId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const data: Record<string, unknown> = {};

    if (answers !== undefined) {
      if (
        typeof answers !== "object" ||
        answers === null ||
        Array.isArray(answers)
      ) {
        return NextResponse.json(
          { error: "Answers must be an object mapping questionId to option index" },
          { status: 400 }
        );
      }

      if (user.role !== UserRole.ADMIN && session.submittedAt !== null) {
        return NextResponse.json(
          { error: "Session already submitted" },
          { status: 409 }
        );
      }

      const answerMap = answers as Record<string, number>;
      data.answers = JSON.stringify(answerMap);

      const questions = parseQuestions(session.exam.questions);
      let earnedPoints = 0;
      let totalPoints = 0;

      for (const q of questions) {
        const pts = Number(q.points) || 0;
        totalPoints += pts;
        if (answerMap[q.id] === q.correctAnswer) {
          earnedPoints += pts;
        }
      }

      data.score = totalPoints > 0 ? (earnedPoints / totalPoints) * 100 : 0;
      data.submittedAt = new Date();
      data.status =
        session.status === ExamSessionStatus.FLAGGED
          ? ExamSessionStatus.FLAGGED
          : ExamSessionStatus.SUBMITTED;
    }

    if (typeof status === "string") {
      if (user.role !== UserRole.ADMIN) {
        return NextResponse.json(
          { error: "Only admins can manually change session status" },
          { status: 403 }
        );
      }
      if (
        !Object.values(ExamSessionStatus).includes(
          status as ExamSessionStatus
        )
      ) {
        return NextResponse.json(
          { error: "Invalid session status" },
          { status: 400 }
        );
      }
      data.status = status;
    }

    const updated = await prisma.examSession.update({
      where: { id },
      data,
      include: {
        _count: { select: { violations: true } },
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
