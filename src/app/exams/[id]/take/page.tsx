"use client";

import { useCallback, useEffect, useMemo, useRef, useState, use } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Maximize2,
  Send,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useAntiCheat } from "@/hooks/useAntiCheat";
import { Question } from "@/lib/types";

interface ExamPayload {
  id: string;
  title: string;
  description: string;
  duration: number;
  questions: Question[];
}

export default function TakeExamPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: examId } = use(params);
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [exam, setExam] = useState<ExamPayload | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string>("");
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [started, setStarted] = useState(false);
  const [starting, setStarting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [score, setScore] = useState<number | null>(null);
  const [redBorderFlash, setRedBorderFlash] = useState(false);

  // Keep latest answers and sessionId in refs for timer auto-submit
  const answersRef = useRef<Record<string, number>>({});
  const sessionIdRef = useRef<string>("");
  const submittingRef = useRef(false);
  const submittedRef = useRef(false);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    sessionIdRef.current = sessionId;
  }, [sessionId]);

  const { violations, violationCount, isFullscreen, requestFullscreen } =
    useAntiCheat({
      sessionId,
      enabled: started && !submitted,
    });

  // Trigger prominent red border flash whenever a new violation is detected
  const prevViolationCountRef = useRef(0);
  useEffect(() => {
    if (started && violationCount > prevViolationCountRef.current) {
      setRedBorderFlash(true);
      const timer = setTimeout(() => setRedBorderFlash(false), 1000);
      prevViolationCountRef.current = violationCount;
      return () => clearTimeout(timer);
    }
    prevViolationCountRef.current = violationCount;
  }, [violationCount, started]);

  // Fetch exam on mount
  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
      return;
    }

    if (user && examId) {
      fetch(`/api/exams/${examId}`)
        .then(async (res) => {
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data?.error || "Unable to load exam");
          }
          return data as ExamPayload;
        })
        .then((data) => {
          setExam(data);
          setTimeLeft(data.duration * 60);
        })
        .catch((err) => {
          setLoadError(
            err instanceof Error ? err.message : "Failed to fetch exam"
          );
        });
    }
  }, [user, authLoading, examId, router]);

  // Create session & start exam
  const startExam = async () => {
    if (!exam || starting) return;
    setStarting(true);
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ examId }),
      });

      const session = await res.json();
      if (!res.ok) {
        throw new Error(session?.error || "Failed to start exam session");
      }

      sessionIdRef.current = session.id;
      setSessionId(session.id);

      // Preserve remaining time if resuming an IN_PROGRESS session
      if (session.startedAt) {
        const startedMs = new Date(session.startedAt).getTime();
        const totalSec = exam.duration * 60;
        const elapsedSec = Math.max(0, Math.floor((Date.now() - startedMs) / 1000));
        setTimeLeft(Math.max(0, totalSec - elapsedSec));
      } else {
        setTimeLeft(exam.duration * 60);
      }

      setStarted(true);
      await requestFullscreen();
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Could not start exam session"
      );
    } finally {
      setStarting(false);
    }
  };

  const handleSubmit = useCallback(async () => {
    const activeSessionId = sessionIdRef.current;
    if (!activeSessionId || submittingRef.current || submittedRef.current) {
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setConfirmOpen(false);

    try {
      const res = await fetch(`/api/sessions/${activeSessionId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: answersRef.current }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Submission failed");
      }

      const finalScore = typeof data.score === "number" ? data.score : 0;
      submittedRef.current = true;
      setScore(finalScore);
      setSubmitted(true);

      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    } catch (err) {
      console.error("Submit error:", err);
      setLoadError(
        err instanceof Error ? err.message : "Failed to submit exam"
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, []);

  // Redirect to result page shortly after score is shown
  useEffect(() => {
    if (!submitted || !sessionId) return;
    const timer = setTimeout(() => {
      router.push(`/exams/${examId}/result?sessionId=${sessionId}`);
    }, 2500);
    return () => clearTimeout(timer);
  }, [submitted, sessionId, examId, router]);

  // Countdown timer
  useEffect(() => {
    if (!started || submitted) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [started, submitted]);

  // Auto-submit when timer expires
  useEffect(() => {
    if (started && !submitted && timeLeft === 0) {
      handleSubmit();
    }
  }, [started, submitted, timeLeft, handleSubmit]);

  const handleAnswer = (questionId: string, optionIndex: number) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hrs > 0) {
      return `${hrs.toString().padStart(2, "0")}:${mins
        .toString()
        .padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    }
    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  const latestViolation = useMemo(
    () => (violations.length > 0 ? violations[violations.length - 1] : null),
    [violations]
  );

  if (loadError) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 max-w-md w-full text-center">
          <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-white mb-2">
            Unable to Open Exam
          </h1>
          <p className="text-slate-400 text-sm mb-6">{loadError}</p>
          <button
            type="button"
            onClick={() => router.push("/exams")}
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-medium transition"
          >
            Back to Exams
          </button>
        </div>
      </div>
    );
  }

  if (authLoading || !user || !exam) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin h-9 w-9 border-4 border-indigo-500 border-t-transparent rounded-full" />
          <p className="text-slate-400 text-sm">Loading exam environment...</p>
        </div>
      </div>
    );
  }

  // Submitted score screen (before automatic redirect to /exams/[id]/result)
  if (submitted) {
    const passed = (score ?? 0) >= 50;
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="bg-slate-900/90 backdrop-blur border border-slate-800 rounded-2xl p-8 max-w-md w-full text-center shadow-2xl">
          <div
            className={`w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center ${
              passed
                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                : "bg-red-500/15 text-red-400 border border-red-500/30"
            }`}
          >
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-1">Exam Submitted</h1>
          <p className="text-slate-400 text-sm mb-6">{exam.title}</p>

          <div className="bg-slate-800/60 border border-slate-700/70 rounded-2xl p-6 mb-6">
            <p className="text-xs uppercase tracking-wider text-slate-400 mb-1">
              Your Score
            </p>
            <p className="text-4xl font-extrabold text-white">
              {(score ?? 0).toFixed(1)}%
            </p>
            <span
              className={`inline-block mt-2 text-xs font-semibold px-3 py-1 rounded-full ${
                passed
                  ? "bg-emerald-500/15 text-emerald-400"
                  : "bg-red-500/15 text-red-400"
              }`}
            >
              {passed ? "PASSED" : "FAILED"}
            </span>
          </div>

          <p className="text-xs text-slate-500 mb-4">
            Redirecting to detailed results...
          </p>

          <button
            type="button"
            onClick={() =>
              router.push(`/exams/${examId}/result?sessionId=${sessionId}`)
            }
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl transition"
          >
            View Full Results
          </button>
        </div>
      </div>
    );
  }

  // Pre-start instructions screen
  if (!started) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 flex items-center justify-center p-4">
        <div className="bg-slate-900/90 backdrop-blur-xl border border-slate-800 rounded-2xl p-8 max-w-lg w-full shadow-2xl">
          <div className="text-center mb-7">
            <div className="w-14 h-14 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 text-indigo-400 flex items-center justify-center mx-auto mb-4">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">{exam.title}</h1>
            <p className="text-slate-400 text-sm">{exam.description}</p>
            <div className="flex items-center justify-center gap-4 mt-4 text-xs font-medium text-slate-300">
              <span className="bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
                {exam.questions.length} Questions
              </span>
              <span className="bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
                {exam.duration} Minutes
              </span>
            </div>
          </div>

          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 mb-6">
            <h3 className="text-amber-300 font-semibold text-sm flex items-center gap-2 mb-2.5">
              <ShieldAlert className="w-4 h-4" />
              Anti-Cheat Monitoring Rules
            </h3>
            <ul className="text-amber-200/80 text-xs space-y-1.5 leading-relaxed">
              <li>• Exam starts in fullscreen mode; exiting is logged.</li>
              <li>• Switching tabs or unfocusing the window triggers a violation.</li>
              <li>• Copy, paste, cut, and right-click menus are disabled.</li>
              <li>• Restricted shortcuts (Ctrl+C/V/P, F12, PrintScreen, Alt+Tab) are blocked.</li>
              <li>• Opening Developer Tools is continuously monitored.</li>
              <li>• Reaching 5+ violations automatically flags your session.</li>
            </ul>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => router.push("/exams")}
              className="px-5 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-xl transition text-sm"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={startExam}
              disabled={starting}
              className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 text-white font-semibold rounded-xl transition shadow-lg shadow-indigo-600/25 text-sm"
            >
              {starting ? "Starting Session..." : "I Understand — Start Exam"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const question = exam.questions[currentQ];
  const answeredCount = Object.keys(answers).length;
  const remainingSeconds = timeLeft ?? exam.duration * 60;

  return (
    <div
      className="min-h-screen bg-slate-950 select-none relative overflow-x-hidden"
      style={{ userSelect: "none", WebkitUserSelect: "none" }}
    >
      {/* Red border flash overlay on violation detection */}
      {redBorderFlash && (
        <div className="fixed inset-0 pointer-events-none z-50 border-[6px] border-red-500/90 shadow-[inset_0_0_40px_rgba(239,68,68,0.45)] animate-pulse" />
      )}

      {/* Tiled Watermark Overlay with Student Info */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-40 overflow-hidden opacity-[0.045]"
      >
        <div className="w-[150%] h-[150%] -translate-x-1/6 -translate-y-1/6 grid grid-cols-3 gap-16 rotate-[-25deg] items-center justify-items-center">
          {Array.from({ length: 12 }).map((_, idx) => (
            <p
              key={idx}
              className="text-white text-xl font-bold whitespace-nowrap tracking-wide"
            >
              {user.name} • {user.email} • {sessionId.slice(0, 8)}
            </p>
          ))}
        </div>
      </div>

      {/* Violation Warning Banner */}
      {violationCount > 0 && (
        <div className="sticky top-0 z-30 bg-red-600/95 backdrop-blur border-b border-red-400/50 text-white px-4 py-2.5 shadow-lg">
          <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-medium">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 animate-bounce" />
              <span>
                Warning: {violationCount} violation
                {violationCount > 1 ? "s" : ""} detected!
                {latestViolation ? ` Latest: ${latestViolation.description}` : ""}
              </span>
            </div>
            {violationCount >= 5 && (
              <span className="bg-black/30 px-2.5 py-0.5 rounded-full text-xs font-semibold">
                Session Flagged
              </span>
            )}
          </div>
        </div>
      )}

      {/* Top Monitoring & Timer Bar */}
      <header className="sticky top-0 z-20 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-4 py-3">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="text-white font-semibold text-sm sm:text-base truncate max-w-[240px] sm:max-w-sm">
                {exam.title}
              </h1>
              <p className="text-slate-400 text-xs">
                Question {currentQ + 1} of {exam.questions.length}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {!isFullscreen && (
              <button
                type="button"
                onClick={requestFullscreen}
                className="inline-flex items-center gap-1.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-medium px-3 py-1.5 rounded-lg transition"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                Enter Fullscreen
              </button>
            )}

            {/* Violation Counter Warning Badge */}
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                violationCount > 0
                  ? "bg-red-500/15 border-red-500/40 text-red-300"
                  : "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Violations: {violationCount}</span>
            </div>

            {/* Prominent Countdown Timer */}
            <div
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl font-mono font-bold text-sm sm:text-base border ${
                remainingSeconds < 60
                  ? "bg-red-500/20 border-red-500/50 text-red-300 animate-pulse"
                  : remainingSeconds < 300
                  ? "bg-amber-500/15 border-amber-500/40 text-amber-300"
                  : "bg-slate-800 border-slate-700 text-emerald-400"
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>{formatTime(remainingSeconds)}</span>
            </div>

            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={submitting}
              className="hidden sm:inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition"
            >
              <Send className="w-3.5 h-3.5" />
              Submit Exam
            </button>
          </div>
        </div>
      </header>

      {/* Main Question Workspace */}
      <main className="max-w-4xl mx-auto px-4 py-8 relative z-10">
        {/* Progress bar */}
        <div className="mb-6">
          <div className="flex justify-between text-xs text-slate-400 mb-2">
            <span>
              Progress: {currentQ + 1} / {exam.questions.length}
            </span>
            <span>
              Answered: {answeredCount} / {exam.questions.length}
            </span>
          </div>
          <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
            <div
              className="bg-gradient-to-r from-indigo-500 to-cyan-400 h-2 rounded-full transition-all duration-300"
              style={{
                width: `${((currentQ + 1) / exam.questions.length) * 100}%`,
              }}
            />
          </div>
        </div>

        {/* Question Card */}
        {question && (
          <div className="bg-slate-900/80 backdrop-blur border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-semibold">
                Question {currentQ + 1}
              </span>
              <span className="text-slate-400 text-xs font-medium bg-slate-800 px-2.5 py-1 rounded-lg">
                {question.points} {question.points === 1 ? "pt" : "pts"}
              </span>
            </div>

            <h2 className="text-lg sm:text-xl text-white font-semibold leading-relaxed mb-7">
              {question.text}
            </h2>

            {/* Radio Button Options */}
            <div role="radiogroup" aria-label={`Question ${currentQ + 1}`} className="space-y-3">
              {question.options.map((option, idx) => {
                const selected = answers[question.id] === idx;
                return (
                  <label
                    key={idx}
                    className={`flex items-center gap-4 w-full p-4 rounded-xl border cursor-pointer transition-all ${
                      selected
                        ? "border-indigo-500 bg-indigo-500/15 text-white shadow-md shadow-indigo-500/10"
                        : "border-slate-700/80 bg-slate-800/40 text-slate-300 hover:border-slate-600 hover:bg-slate-800/70"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`question-${question.id}`}
                      value={idx}
                      checked={selected}
                      onChange={() => handleAnswer(question.id, idx)}
                      className="sr-only"
                    />
                    <span
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition ${
                        selected
                          ? "border-indigo-400 bg-indigo-500"
                          : "border-slate-500 bg-transparent"
                      }`}
                    >
                      {selected && (
                        <span className="w-2 h-2 rounded-full bg-white" />
                      )}
                    </span>
                    <span
                      className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                        selected
                          ? "bg-indigo-500/30 text-indigo-200"
                          : "bg-slate-700/60 text-slate-400"
                      }`}
                    >
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="text-sm sm:text-base leading-snug">
                      {option}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* Prev / Question Pills / Next / Submit */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6">
          <button
            type="button"
            onClick={() => setCurrentQ((p) => Math.max(0, p - 1))}
            disabled={currentQ === 0}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl transition text-sm font-medium border border-slate-700"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>

          <div className="flex flex-wrap justify-center gap-1.5">
            {exam.questions.map((q, i) => {
              const isCurrent = i === currentQ;
              const isAnswered = answers[q.id] !== undefined;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentQ(i)}
                  className={`w-9 h-9 rounded-lg text-xs font-semibold transition-all ${
                    isCurrent
                      ? "bg-indigo-600 text-white ring-2 ring-indigo-400/50"
                      : isAnswered
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                      : "bg-slate-800 text-slate-400 hover:bg-slate-700 border border-slate-700"
                  }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>

          {currentQ === exam.questions.length - 1 ? (
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={submitting}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl transition text-sm font-semibold shadow-lg shadow-emerald-600/20"
            >
              <Send className="w-4 h-4" />
              {submitting ? "Submitting..." : "Submit Exam"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                setCurrentQ((p) => Math.min(exam.questions.length - 1, p + 1))
              }
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition text-sm font-semibold"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </main>

      {/* Submit Confirmation Modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-md w-full shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-2">
              Submit Exam Now?
            </h3>
            <p className="text-slate-400 text-sm mb-4">
              You have answered{" "}
              <span className="text-white font-semibold">{answeredCount}</span>{" "}
              out of{" "}
              <span className="text-white font-semibold">
                {exam.questions.length}
              </span>{" "}
              questions.
              {answeredCount < exam.questions.length && (
                <span className="block text-amber-400 mt-1">
                  You still have{" "}
                  {exam.questions.length - answeredCount} unanswered question
                  {exam.questions.length - answeredCount > 1 ? "s" : ""}.
                </span>
              )}
            </p>
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-sm font-medium transition"
              >
                Continue Exam
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-sm font-semibold transition"
              >
                {submitting ? "Submitting..." : "Confirm Submit"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
