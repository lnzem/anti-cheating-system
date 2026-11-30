"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  BookOpen,
  Clock,
  FileQuestion,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import Navbar from "@/components/Navbar";
import { Exam, ExamSession, ExamSessionStatus } from "@/lib/types";

export default function ExamsPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [exams, setExams] = useState<Exam[]>([]);
  const [sessions, setSessions] = useState<ExamSession[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    Promise.all([
      fetch("/api/exams").then(async (r) => {
        if (!r.ok) throw new Error("Failed to load exams");
        return r.json();
      }),
      fetch("/api/sessions").then(async (r) => (r.ok ? r.json() : [])),
    ])
      .then(([examsData, sessionsData]) => {
        if (cancelled) return;
        setExams(Array.isArray(examsData) ? examsData : []);
        setSessions(Array.isArray(sessionsData) ? sessionsData : []);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load available exams"
          );
        }
      })
      .finally(() => {
        if (!cancelled) setFetching(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const sessionsByExam = useMemo(() => {
    const map = new Map<
      string,
      { inProgress?: ExamSession; latestSubmitted?: ExamSession }
    >();
    for (const session of sessions) {
      const entry = map.get(session.examId) ?? {};
      if (
        session.status === ExamSessionStatus.IN_PROGRESS &&
        !session.submittedAt &&
        !entry.inProgress
      ) {
        entry.inProgress = session;
      }
      if (session.submittedAt && !entry.latestSubmitted) {
        entry.latestSubmitted = session;
      }
      map.set(session.examId, entry);
    }
    return map;
  }, [sessions]);

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-medium mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              Proctored Assessment Portal
            </div>
            <h1 className="text-3xl font-bold text-white tracking-tight">
              Available Exams
            </h1>
            <p className="text-slate-400 mt-1.5">
              Select an exam to begin. Fullscreen mode and activity monitoring
              will activate automatically.
            </p>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-xl px-4 py-3 flex items-center gap-3 text-sm text-slate-300">
            <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
            <span>Keep this tab focused & fullscreen active during exams</span>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/40 text-red-300 rounded-xl px-4 py-3 mb-6 text-sm">
            {error}
          </div>
        )}

        {fetching ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 animate-pulse"
              >
                <div className="h-6 bg-slate-800 rounded w-3/4 mb-4" />
                <div className="h-4 bg-slate-800 rounded w-full mb-2" />
                <div className="h-4 bg-slate-800 rounded w-2/3 mb-6" />
                <div className="flex gap-4 mb-6">
                  <div className="h-4 bg-slate-800 rounded w-20" />
                  <div className="h-4 bg-slate-800 rounded w-24" />
                </div>
                <div className="h-11 bg-slate-800 rounded-xl" />
              </div>
            ))}
          </div>
        ) : exams.length === 0 ? (
          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl text-center py-16 px-6">
            <div className="w-16 h-16 rounded-2xl bg-slate-800/80 border border-slate-700 flex items-center justify-center mx-auto mb-4 text-slate-400">
              <BookOpen className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">
              No Exams Available
            </h2>
            <p className="text-slate-400 text-sm max-w-md mx-auto">
              There are currently no active exams assigned. Please check back
              later or contact your instructor.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {exams.map((exam) => {
              const sessionInfo = sessionsByExam.get(exam.id);
              const inProgress = sessionInfo?.inProgress;
              const latestSubmitted = sessionInfo?.latestSubmitted;

              return (
                <div
                  key={exam.id}
                  className="bg-slate-900/70 backdrop-blur border border-slate-800 rounded-2xl p-6 flex flex-col justify-between hover:border-indigo-500/60 hover:-translate-y-1 transition-all duration-200 hover:shadow-xl hover:shadow-indigo-500/10 group"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <h3 className="text-lg font-semibold text-white group-hover:text-indigo-300 transition-colors leading-snug">
                        {exam.title}
                      </h3>
                      <span
                        className={`shrink-0 text-xs font-medium px-2.5 py-1 rounded-full border ${
                          inProgress
                            ? "bg-amber-500/10 text-amber-300 border-amber-500/30"
                            : "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                        }`}
                      >
                        {inProgress ? "In Progress" : "Active"}
                      </span>
                    </div>

                    <p className="text-slate-400 text-sm mb-6 line-clamp-3 leading-relaxed">
                      {exam.description}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center gap-4 text-xs font-medium text-slate-400 mb-5 pb-4 border-b border-slate-800/80">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-indigo-400" />
                        {exam.duration} min
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <FileQuestion className="w-4 h-4 text-cyan-400" />
                        {exam.questions.length}{" "}
                        {exam.questions.length === 1 ? "question" : "questions"}
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() => router.push(`/exams/${exam.id}/take`)}
                        className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl transition-all text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20"
                      >
                        <span>
                          {inProgress ? "Resume Exam" : "Start Exam"}
                        </span>
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                      </button>

                      {latestSubmitted && (
                        <Link
                          href={`/exams/${exam.id}/result?sessionId=${latestSubmitted.id}`}
                          className="w-full py-2 px-4 bg-slate-800/70 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white font-medium rounded-xl transition-colors text-xs flex items-center justify-center gap-1.5"
                        >
                          <Award className="w-3.5 h-3.5 text-emerald-400" />
                          <span>
                            Last Score: {(latestSubmitted.score ?? 0).toFixed(1)}%
                            • View Result
                          </span>
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
