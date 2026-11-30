import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { handleApiError, requireAdmin, requireAuth } from "@/lib/api-helpers";
import { type Question, UserRole } from "@/lib/types";

function parseQuestions(raw: string): Question[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Question[]) : [];
  } catch {
    return [];
  }
}

function sanitizeQuestionsForRole(questions: Question[], role: UserRole) {
  if (role === UserRole.ADMIN) {
    return questions;
  }
  return questions.map(({ id, text, options, points }) => ({
    id,
    text,
    options,
    points,
  }));
}

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const where = user.role === UserRole.ADMIN ? {} : { isActive: true };

    const exams = await prisma.exam.findMany({
      where,
      include: {
        createdBy: { select: { name: true } },
        _count: { select: { sessions: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const formatted = exams.map((exam: (typeof exams)[number]) => ({
      ...exam,
      questions: sanitizeQuestionsForRole(
        parseQuestions(exam.questions),
        user.role
      ),
    }));

    return NextResponse.json(formatted);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAdmin(req);
    const body = await req.json().catch(() => ({}));

    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const description =
      typeof body?.description === "string" ? body.description.trim() : "";
    const duration = Number(body?.duration);
    const questions = Array.isArray(body?.questions) ? body.questions : [];
    const isActive =
      typeof body?.isActive === "boolean" ? body.isActive : true;

    if (
      !title ||
      !description ||
      !Number.isFinite(duration) ||
      duration <= 0 ||
      questions.length === 0
    ) {
      return NextResponse.json(
        {
          error:
            "Title, description, positive duration, and at least one question are required",
        },
        { status: 400 }
      );
    }

    const exam = await prisma.exam.create({
      data: {
        title,
        description,
        duration,
        questions: JSON.stringify(questions),
        isActive,
        createdById: user.id,
      },
      include: {
        createdBy: { select: { name: true } },
        _count: { select: { sessions: true } },
      },
    });

    return NextResponse.json(
      { ...exam, questions: parseQuestions(exam.questions) },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
