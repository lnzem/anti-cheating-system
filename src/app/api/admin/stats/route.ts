import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { handleApiError, requireAdmin } from "@/lib/api-helpers";
import { ExamSessionStatus, UserRole } from "@/lib/types";

interface ViolationGroup {
  type: string;
  _count: { type: number };
}

interface StudentSessionSummary {
  score: number | null;
  _count: { violations: number };
}

interface StudentWithSessions {
  id: string;
  name: string;
  email: string;
  sessions: StudentSessionSummary[];
}

export async function GET(req: NextRequest) {
  try {
    await requireAdmin(req);

    const [
      totalStudents,
      totalExams,
      totalSessions,
      totalViolations,
      activeSessions,
      flaggedSessions,
      scoreAggregate,
      violationsByType,
      recentSessions,
      students,
    ] = await Promise.all([
      prisma.user.count({ where: { role: UserRole.STUDENT } }),
      prisma.exam.count(),
      prisma.examSession.count(),
      prisma.violationLog.count(),
      prisma.examSession.count({
        where: { status: ExamSessionStatus.IN_PROGRESS },
      }),
      prisma.examSession.count({
        where: { status: ExamSessionStatus.FLAGGED },
      }),
      prisma.examSession.aggregate({
        where: { score: { not: null } },
        _avg: { score: true },
      }),
      prisma.violationLog.groupBy({
        by: ["type"],
        _count: { type: true },
        orderBy: { _count: { type: "desc" } },
      }),
      prisma.examSession.findMany({
        take: 10,
        orderBy: { startedAt: "desc" },
        include: {
          exam: { select: { title: true } },
          student: { select: { name: true, email: true } },
          _count: { select: { violations: true } },
        },
      }),
      prisma.user.findMany({
        where: { role: UserRole.STUDENT },
        select: {
          id: true,
          name: true,
          email: true,
          sessions: {
            select: {
              score: true,
              _count: { select: { violations: true } },
            },
          },
        },
      }),
    ]);

    const studentStats = (students as StudentWithSessions[])
      .map((s) => {
        const gradedSessions = s.sessions.filter(
          (sess) => sess.score !== null
        );
        const totalScore = gradedSessions.reduce(
          (sum, sess) => sum + (sess.score ?? 0),
          0
        );
        const totalStudentViolations = s.sessions.reduce(
          (sum, sess) => sum + sess._count.violations,
          0
        );

        return {
          id: s.id,
          name: s.name,
          email: s.email,
          examsTaken: s.sessions.length,
          totalViolations: totalStudentViolations,
          averageScore:
            gradedSessions.length > 0 ? totalScore / gradedSessions.length : 0,
        };
      })
      .sort((a, b) => b.totalViolations - a.totalViolations);

    return NextResponse.json({
      totalStudents,
      totalExams,
      totalSessions,
      totalViolations,
      activeSessions,
      flaggedSessions,
      averageScore: scoreAggregate._avg.score ?? 0,
      violationsByType: (violationsByType as ViolationGroup[]).map((v) => ({
        type: v.type,
        count: v._count.type,
      })),
      recentSessions,
      studentStats,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
