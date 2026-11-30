"use client";

import { Suspense, useEffect, useMemo, useState, use } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/contexts/AuthContext";
import { ExamSession, ExamSessionStatus, Question } from "@/lib/types";

interface SessionDetail extends Omit<ExamSession, "exam"> {
  exam: {
    id: string;
    title: string;
    description: string;
    duration: number;
    questions: Question[];
  };
}

function formatDurationTaken(startedAt: Date | string, submittedAt: Date | string | null): string {
  if (!submittedAt) return "N/A";
  const startMs = new Date(startedAt).getTime();
  const endMs = new Date(submittedAt).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs < startMs) {
    return "N/A";
  }

  const totalSeconds = Math.floor((endMs - startMs) / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
}

function ResultContent({ examId }: { examId: string }) {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionIdParam = searchParams.get("sessionId");

  const [session, setSession] = useState<SessionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    async function loadResult() {
      try {
        let targetSessionId = sessionIdParam;

        if (!targetSessionId) {
          const listRes = await fetch("/api/sessions");
          if (!listRes.ok) {
            throw new Error("Failed to load exam sessions");
          }
          const sessions: ExamSession[] = await listRes.json();
          const matching = sessions.find(
            (s) => s.examId === examId && s.submittedAt !== null
          );
          if (!matching) {
            throw new Error("No submitted result found for this exam yet.");
          }
          targetSessionId = matching.id;
        }

        const detailRes = await fetch(`/api/sessions/${targetSessionId}`);
        const detailData = await detailRes.json();
        if (!detailRes.ok) {
          throw new Error(detailData?.error || "Failed to load exam result");
        }

        if (!cancelled) {
          setSession(detailData as SessionDetail);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load exam result"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadResult();

    return () => {
      cancelled = true;
    };
  }, [user, examId, sessionIdParam]);

  const parsedAnswersCount = useMemo(() => {
    if (!session?.answers) return 0;
    try {
      const parsed =
        typeof session.answers === "string"
          ? JSON.parse(session.answers)
          : session.answers;
      return parsed && typeof parsed === "object"
        ? Object.keys(parsed).length
        : 0;
    } catch {
      return 0;
    }
  }, [session]);

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950">
        <Navbar />
        <div className="max-w-3xl mx-auto px-4 py-16 flex flex-col items-center justify-center gap-3">
          <div className="w-9 h-9 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400 text-sm">Loading exam results...</p>
        </div>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="min-h-screen bg-slate-950">
        <Navbar />
        <div className="max-w-lg mx-auto px-4 py-16">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center">
            <AlertTriangle className="w-12 h-12 text-amber-400 mx-auto mb-4" />
            <h1 className="text-xl font-bold text-white mb-2">
              Result Unavailable
            </h1>
            <p className="text-slate-400 text-sm mb-6">
              {error ?? "We could not locate this exam result."}
            </p>
            <Link
              href="/exams"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-semibold transition"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Exams
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const percentage = session.score ?? 0;
  const passed = percentage >= 50;
  const isFlagged = session.status === ExamSessionStatus.FLAGGED;
  const violationCount =
    session._count?.violations ?? session.violations?.length ?? 0;
  const totalPoints =
    session.exam?.questions?.reduce((sum, q) => sum + (Number(q.points) || 0), 0) ??
    0;
  const earnedPoints =
    totalPoints > 0 ? Math.round((percentage / 100) * totalPoints * 10) / 10 : 0;
  const timeTaken = formatDurationTaken(session.startedAt, session.submittedAt);

  return (
    <div className="min-h-screen bg-slate-950">
      <Navbar />

      <main className="max-w-3xl mx-auto px-4 py-10">
        <Link
          href="/exams"
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Exams List
        </Link>

        <div className="bg-slate-900/80 backdrop-blur border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl">
          {/* Header Status */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400 mb-1">
                Assessment Summary
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">
                {session.exam.title}
              </h1>
              {session.submittedAt && (
                <p className="text-slate-400 text-xs mt-1">
                  Submitted on{" "}
                  {new Date(session.submittedAt).toLocaleString()}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 self-start sm:self-center">
              <span
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border ${
                  passed
                    ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                    : "bg-red-500/15 text-red-300 border-red-500/30"
                }`}
              >
                {passed ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <XCircle className="w-4 h-4" />
                )}
                {passed ? "PASSED" : "FAILED"}
              </span>

              {isFlagged && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  <ShieldAlert className="w-4 h-4" />
                  FLAGGED
                </span>
              )}
            </div>
          </div>

          {/* Score Highlight */}
          <div className="my-8 bg-gradient-to-br from-slate-800/80 to-slate-900 border border-slate-700/80 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div
                className={`w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 ${
                  passed
                    ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                    : "bg-red-500/15 text-red-400 border border-red-500/30"
                }`}
              >
                <Award className="w-8 h-8" />
              </div>
              <div>
                <p className="text-slate-400 text-xs uppercase tracking-wider font-medium">
                  Final Percentage Score
                </p>
                <p className="text-4xl sm:text-5xl font-extrabold text-white mt-1">
                  {percentage.toFixed(1)}%
                </p>
              </div>
            </div>

            {totalPoints > 0 && (
              <div className="text-center sm:text-right bg-slate-950/60 border border-slate-800 rounded-xl px-5 py-3">
                <p className="text-xs text-slate-400">Points Earned</p>
                <p className="text-xl font-bold text-indigo-300 mt-0.5">
                  {earnedPoints} / {totalPoints}
                </p>
              </div>
            )}
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            <div className="bg-slate-800/40 border border-slate-800 rounded-xl p-4">
              <div className="flex items-center gap-2 text-slate-400 text-xs mb-1.5">
                <Clock className="w-4 h-4 text-cyan-400" />
                Time Taken
              </div>
              <p className="text-xl font-bold text-white">{timeTaken}</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Limit: {session.exam.duration} min
              </p>
            </div>

            <div className="bg-slate-800/40 border border-slate-800 rounded-xl p-4">
              <div className="flex items-center gap-2 text-slate-400 text-xs mb-1.5">
                <ShieldCheck className="w-4 h-4 text-indigo-400" />
                Questions Answered
              </div>
              <p className="text-xl font-bold text-white">
                {parsedAnswersCount} / {session.exam.questions?.length ?? 0}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Passing threshold: 50%
              </p>
            </div>

            <div className="bg-slate-800/40 border border-slate-800 rounded-xl p-4">
              <div className="flex items-center gap-2 text-slate-400 text-xs mb-1.5">
                <ShieldAlert
                  className={`w-4 h-4 ${
                    violationCount > 0 ? "text-red-400" : "text-emerald-400"
                  }`}
                />
                Violations Detected
              </div>
              <p
                className={`text-xl font-bold ${
                  violationCount > 0 ? "text-red-400" : "text-emerald-400"
                }`}
              >
                {violationCount}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {violationCount === 0
                  ? "Clean session"
                  : isFlagged
                  ? "Flagged for proctor review"
                  : "Recorded in proctor log"}
              </p>
            </div>
          </div>

          {/* Violations Breakdown if any */}
          {session.violations && session.violations.length > 0 && (
            <div className="mb-8 bg-red-950/20 border border-red-500/30 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-red-300 flex items-center gap-2 mb-3">
                <AlertTriangle className="w-4 h-4" />
                Recorded Integrity Events ({session.violations.length})
              </h2>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {session.violations.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between gap-3 bg-slate-900/70 border border-slate-800 rounded-lg px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-red-300 mr-2">
                        {v.type}
                      </span>
                      <span className="text-slate-300">{v.description}</span>
                    </div>
                    <span className="text-slate-500 shrink-0">
                      {new Date(v.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Footer */}
          <div className="flex flex-col sm:flex-row gap-3 justify-end">
            <Link
              href="/exams"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl transition shadow-lg shadow-indigo-600/20 text-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Exams
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function ExamResultPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <ResultContent examId={id} />
    </Suspense>
  );
}
