import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { handleApiError, requireAdmin, requireAuth } from "@/lib/api-helpers";
import { type Question, UserRole } from "@/lib/types";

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

    const exam = await prisma.exam.findUnique({
      where: { id },
      include: { createdBy: { select: { name: true } } },
    });

    if (!exam || (user.role !== UserRole.ADMIN && !exam.isActive)) {
      return NextResponse.json({ error: "Exam not found" }, { status: 404 });
    }

    const questions = parseQuestions(exam.questions);
    const sanitizedQuestions =
      user.role === UserRole.ADMIN
        ? questions
        : questions.map(({ id: qId, text, options, points }) => ({
            id: qId,
            text,
            options,
            points,
          }));

    return NextResponse.json({ ...exam, questions: sanitizedQuestions });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest, context: RouteContext) {
  try {
    await requireAdmin(req);
    const { id } = await context.params;

    const existing = await prisma.exam.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Exam not found" }, { status: 404 });
    }

    const body = await req.json().catch(() => ({}));
    const data: Record<string, unknown> = {};

    if (typeof body?.title === "string" && body.title.trim()) {
      data.title = body.title.trim();
    }
    if (typeof body?.description === "string" && body.description.trim()) {
      data.description = body.description.trim();
    }
    if (body?.duration !== undefined) {
      const duration = Number(body.duration);
      if (!Number.isFinite(duration) || duration <= 0) {
        return NextResponse.json(
          { error: "Duration must be a positive number" },
          { status: 400 }
        );
      }
      data.duration = duration;
    }
    if (Array.isArray(body?.questions)) {
      if (body.questions.length === 0) {
        return NextResponse.json(
          { error: "Exam must have at least one question" },
          { status: 400 }
        );
      }
      data.questions = JSON.stringify(body.questions);
    }
    if (typeof body?.isActive === "boolean") {
      data.isActive = body.isActive;
    }

    const exam = await prisma.exam.update({
      where: { id },
      data,
      include: { createdBy: { select: { name: true } } },
    });

    return NextResponse.json({
      ...exam,
      questions: parseQuestions(exam.questions),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  try {
    await requireAdmin(req);
    const { id } = await context.params;

    const existing = await prisma.exam.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Exam not found" }, { status: 404 });
    }

    await prisma.exam.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
