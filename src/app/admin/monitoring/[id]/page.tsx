"use client";

import { useEffect, useMemo, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileQuestion,
  HelpCircle,
  Maximize2,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  User,
  X,
  XCircle,
} from "lucide-react";
import { ViolationLog } from "@/lib/types";

interface QuestionItem {
  id: string;
  text: string;
  options: string[];
  correctAnswer: number;
  points: number;
}

interface SessionDetail {
  id: string;
  status: string;
  startedAt: string;
  submittedAt: string | null;
  answers: string | null;
  score: number | null;
  exam: {
    id: string;
    title: string;
    duration: number;
    questions: QuestionItem[];
  };
  student: {
    id?: string;
    name: string;
    email: string;
  };
  violations: ViolationLog[];
  _count: { violations: number };
}

export default function SessionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const [session, setSession] = useState<SessionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [togglingFlag, setTogglingFlag] = useState(false);
  const [selectedViolationType, setSelectedViolationType] = useState<string>("ALL");
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const loadSession = async () => {
    try {
      const res = await fetch(`/api/sessions/${id}`);
      const data = await res.json();
      if (!res.ok || data?.error) {
        throw new Error(data?.error || "Failed to load session details");
      }
      setSession(data as SessionDetail);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load session");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSession();
    // Auto-refresh every 6 seconds if session is in progress
    const timer = setInterval(() => {
      if (session?.status === "IN_PROGRESS") {
        loadSession();
      }
    }, 6000);
    return () => clearInterval(timer);
  }, [id, session?.status]);

  const toggleFlag = async () => {
    if (!session || togglingFlag) return;
    const newStatus = session.status === "FLAGGED" ? "SUBMITTED" : "FLAGGED";
    setTogglingFlag(true);

    try {
      const res = await fetch(`/api/sessions/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to update session status");
      }
      setSession({ ...session, status: newStatus });
      showToast(
        "success",
        newStatus === "FLAGGED"
          ? "Session flagged for review"
          : "Flag removed from session"
      );
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to change flag status"
      );
    } finally {
      setTogglingFlag(false);
    }
  };

  const exportReport = () => {
    if (!session) return;
    const violationsList = Array.isArray(session.violations)
      ? session.violations
      : [];
    const questionsList = Array.isArray(session.exam?.questions)
      ? session.exam.questions
      : [];

    let parsedAnswers: Record<string, number> = {};
    try {
      if (session.answers) parsedAnswers = JSON.parse(session.answers);
    } catch {}

    const lines = [
      `============================================================`,
      `EXAMGUARD PROCTORING & INTEGRITY AUDIT REPORT`,
      `============================================================`,
      `Session ID: ${session.id}`,
      `Generated At: ${new Date().toLocaleString()}`,
      ``,
      `[STUDENT INFORMATION]`,
      `Name: ${session.student.name}`,
      `Email: ${session.student.email}`,
      ``,
      `[EXAM INFORMATION]`,
      `Title: ${session.exam.title}`,
      `Duration: ${session.exam.duration} Minutes`,
      `Status: ${session.status}`,
      `Score: ${session.score !== null ? `${session.score.toFixed(1)}%` : "Not graded / In Progress"}`,
      `Started At: ${new Date(session.startedAt).toLocaleString()}`,
      `Submitted At: ${session.submittedAt ? new Date(session.submittedAt).toLocaleString() : "Still In Progress"}`,
      ``,
      `[INTEGRITY AUDIT LOG - ${violationsList.length} VIOLATION(S)]`,
      `------------------------------------------------------------`,
      ...violationsList.map((v, i) => {
        return `${i + 1}. [${new Date(v.timestamp).toLocaleTimeString()}] TYPE: ${v.type}\n   Description: ${v.description}${v.metadata ? `\n   Metadata: ${v.metadata}` : ""}`;
      }),
      ``,
      `[QUESTION & ANSWER AUDIT]`,
      `------------------------------------------------------------`,
      ...questionsList.map((q, idx) => {
        const studentAns = parsedAnswers[q.id];
        const isCorrect = studentAns === q.correctAnswer;
        return `Q${idx + 1}: ${q.text}\nCorrect Answer: ${q.options[q.correctAnswer]}\nStudent Answer: ${studentAns !== undefined ? q.options[studentAns] : "No Answer"}\nResult: ${isCorrect ? "CORRECT" : "INCORRECT"} (${q.points} pts)\n`;
      }),
      `============================================================`,
      `END OF REPORT`,
    ];

    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ExamGuard-Report-${session.student.name.replace(/\s+/g, "_")}-${session.id.slice(0, 8)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("success", "Audit report downloaded");
  };

  const parsedAnswers = useMemo(() => {
    if (!session?.answers) return {};
    try {
      return typeof session.answers === "string"
        ? JSON.parse(session.answers)
        : session.answers;
    } catch {
      return {};
    }
  }, [session?.answers]);

  const violationStats = useMemo(() => {
    const list = Array.isArray(session?.violations) ? session!.violations : [];
    const counts: Record<string, number> = {};
    for (const v of list) {
      counts[v.type] = (counts[v.type] || 0) + 1;
    }
    return counts;
  }, [session?.violations]);

  const filteredViolations = useMemo(() => {
    const list = Array.isArray(session?.violations) ? session!.violations : [];
    if (selectedViolationType === "ALL") return list;
    return list.filter((v) => v.type === selectedViolationType);
  }, [session?.violations, selectedViolationType]);

  const getViolationIcon = (type: string) => {
    switch (type) {
      case "TAB_SWITCH":
        return <Eye className="w-3.5 h-3.5 text-blue-400" />;
      case "WINDOW_BLUR":
        return <Eye className="w-3.5 h-3.5 text-purple-400" />;
      case "COPY_PASTE":
        return <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />;
      case "RIGHT_CLICK":
        return <ShieldAlert className="w-3.5 h-3.5 text-orange-400" />;
      case "FULLSCREEN_EXIT":
        return <Maximize2 className="w-3.5 h-3.5 text-red-400" />;
      case "DEVTOOLS_OPEN":
        return <Terminal className="w-3.5 h-3.5 text-pink-400" />;
      case "KEYBOARD_SHORTCUT":
        return <AlertTriangle className="w-3.5 h-3.5 text-cyan-400" />;
      case "PRINT_SCREEN":
        return <AlertCircle className="w-3.5 h-3.5 text-teal-400" />;
      default:
        return <AlertCircle className="w-3.5 h-3.5 text-slate-400" />;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-slate-800 rounded-xl w-1/4 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-slate-800/60 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-96 bg-slate-800/60 rounded-xl animate-pulse" />
          <div className="h-96 bg-slate-800/60 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="py-16 text-center max-w-md mx-auto">
        <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-white mb-2">Session Not Found</h2>
        <p className="text-slate-400 text-sm mb-6">
          {error || "The requested exam session could not be retrieved."}
        </p>
        <Link
          href="/admin/monitoring"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Live Monitoring
        </Link>
      </div>
    );
  }

  const isFlagged = session.status === "FLAGGED";
  const isLive = session.status === "IN_PROGRESS";
  const violationCount = Array.isArray(session.violations)
    ? session.violations.length
    : 0;
  const questionsList = Array.isArray(session.exam?.questions)
    ? session.exam.questions
    : [];

  return (
    <div className="space-y-6 pb-12">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl border shadow-xl text-sm transition-all animate-in slide-in-from-bottom-3 ${
            toast.type === "success"
              ? "bg-slate-900 border-emerald-500/40 text-emerald-300"
              : "bg-slate-900 border-red-500/40 text-red-300"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Top Header & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div>
          <Link
            href="/admin/monitoring"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Live Monitoring
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Session Inspection
            </h1>
            <span
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border ${
                isFlagged
                  ? "bg-red-500/20 text-red-300 border-red-500/40"
                  : isLive
                  ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                  : "bg-slate-800 text-slate-300 border-slate-700"
              }`}
            >
              {isLive && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              )}
              {session.status}
            </span>
          </div>
          <p className="text-slate-400 text-xs mt-1">
            Session ID: <code className="text-slate-300">{session.id}</code>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleFlag}
            disabled={togglingFlag}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border transition ${
              isFlagged
                ? "bg-emerald-600/20 hover:bg-emerald-600/30 border-emerald-500/40 text-emerald-300"
                : "bg-red-600/20 hover:bg-red-600/30 border-red-500/40 text-red-300"
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            {togglingFlag
              ? "Updating..."
              : isFlagged
              ? "Clear Flag Status"
              : "Flag Session"}
          </button>

          <button
            type="button"
            onClick={exportReport}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition"
          >
            <Download className="w-4 h-4 text-indigo-400" />
            Download Audit Report
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Student card */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">
              Student
            </span>
            <User className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-base font-bold text-white truncate">
            {session.student.name}
          </p>
          <p className="text-xs text-slate-400 truncate mt-0.5">
            {session.student.email}
          </p>
        </div>

        {/* Assessment card */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">
              Exam
            </span>
            <Clock className="w-4 h-4 text-sky-400" />
          </div>
          <p className="text-base font-bold text-white truncate">
            {session.exam.title}
          </p>
          <p className="text-xs text-slate-400 mt-0.5">
            {session.exam.duration}m duration
          </p>
        </div>

        {/* Score card */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">
              Score
            </span>
            <Award className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-white">
            {session.score !== null ? `${session.score.toFixed(1)}%` : "—"}
          </p>
          <p className="text-xs text-slate-400 mt-0.5">
            {session.score !== null
              ? session.score >= 50
                ? "Passing grade"
                : "Below passing threshold"
              : "In progress"}
          </p>
        </div>

        {/* Violations card */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">
              Integrity Risk
            </span>
            <ShieldAlert
              className={`w-4 h-4 ${
                violationCount >= 5
                  ? "text-red-400"
                  : violationCount >= 1
                  ? "text-amber-400"
                  : "text-emerald-400"
              }`}
            />
          </div>
          <p
            className={`text-2xl font-bold ${
              violationCount >= 5
                ? "text-red-400"
                : violationCount >= 1
                ? "text-amber-400"
                : "text-emerald-400"
            }`}
          >
            {violationCount} Violations
          </p>
          <p className="text-xs text-slate-400 mt-0.5">
            {violationCount >= 5
              ? "High Risk (Auto-flagged)"
              : violationCount >= 1
              ? "Suspicious activity detected"
              : "Clean session"}
          </p>
        </div>
      </div>

      {/* Main 2-column Inspection View */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Left Column: Violation Audit Log & Timeline */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-red-400" />
                Violation Timeline ({violationCount})
              </h2>
              <p className="text-slate-400 text-xs mt-0.5">
                Timestamped audit log of all proctoring events
              </p>
            </div>

            {Object.keys(violationStats).length > 0 && (
              <select
                value={selectedViolationType}
                onChange={(e) => setSelectedViolationType(e.target.value)}
                className="px-2.5 py-1 bg-slate-800 border border-slate-700 rounded-lg text-slate-300 text-xs focus:outline-none"
              >
                <option value="ALL">All Types ({violationCount})</option>
                {Object.entries(violationStats).map(([type, count]) => (
                  <option key={type} value={type}>
                    {type.replace(/_/g, " ")} ({count})
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Breakdown summary chips */}
          {Object.keys(violationStats).length > 0 && (
            <div className="flex flex-wrap gap-2 pb-2">
              {Object.entries(violationStats).map(([type, count]) => (
                <button
                  key={type}
                  onClick={() =>
                    setSelectedViolationType(
                      selectedViolationType === type ? "ALL" : type
                    )
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition ${
                    selectedViolationType === type
                      ? "bg-indigo-600/30 border-indigo-500 text-indigo-300"
                      : "bg-slate-800/60 border-slate-700 text-slate-400 hover:text-white"
                  }`}
                >
                  {getViolationIcon(type)}
                  <span>{type.replace(/_/g, " ")}:</span>
                  <strong className="text-white">{count}</strong>
                </button>
              ))}
            </div>
          )}

          {/* Timeline items */}
          {filteredViolations.length === 0 ? (
            <div className="text-center py-12 bg-slate-800/30 rounded-xl border border-slate-800/80 p-6">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
              <p className="text-white text-sm font-semibold">
                No Violations Recorded
              </p>
              <p className="text-slate-400 text-xs mt-1">
                Student adhered to exam guidelines without triggering anti-cheat events.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
              {filteredViolations.map((v, idx) => {
                const time = new Date(v.timestamp);
                return (
                  <div
                    key={v.id || idx}
                    className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/60 hover:bg-slate-800/60 transition"
                  >
                    <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center shrink-0 border border-slate-700">
                      {getViolationIcon(v.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-white text-xs font-semibold">
                          {v.type.replace(/_/g, " ")}
                        </span>
                        <span className="text-slate-500 text-[11px] shrink-0">
                          {time.toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-slate-300 text-xs mt-0.5">
                        {v.description}
                      </p>
                      {v.metadata && (
                        <p className="text-slate-500 text-[10px] font-mono mt-1 bg-slate-900/60 p-1.5 rounded border border-slate-800 truncate">
                          {typeof v.metadata === "string"
                            ? v.metadata
                            : JSON.stringify(v.metadata)}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Question & Answers Review */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <FileQuestion className="w-4 h-4 text-indigo-400" />
              Questions & Answers Audit ({questionsList.length})
            </h2>
            <p className="text-slate-400 text-xs mt-0.5">
              Compare student responses against official answer keys
            </p>
          </div>

          {questionsList.length === 0 ? (
            <p className="text-slate-500 text-sm">
              No questions found for this exam.
            </p>
          ) : (
            <div className="space-y-4 max-h-[580px] overflow-y-auto pr-1">
              {questionsList.map((q, qIndex) => {
                const studentAnswer = parsedAnswers[q.id];
                const hasAnswered = studentAnswer !== undefined;
                const isCorrect = studentAnswer === q.correctAnswer;

                return (
                  <div
                    key={q.id || qIndex}
                    className={`p-4 rounded-xl border transition ${
                      isCorrect
                        ? "bg-emerald-500/5 border-emerald-500/30"
                        : hasAnswered
                        ? "bg-red-500/5 border-red-500/30"
                        : "bg-slate-800/30 border-slate-700/60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 mb-2.5">
                      <p className="text-white text-xs font-semibold">
                        <span className="text-indigo-400 font-bold mr-1.5">
                          Q{qIndex + 1}.
                        </span>
                        {q.text}
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold shrink-0 ${
                          isCorrect
                            ? "bg-emerald-500/20 text-emerald-300"
                            : hasAnswered
                            ? "bg-red-500/20 text-red-300"
                            : "bg-slate-700 text-slate-400"
                        }`}
                      >
                        {isCorrect ? (
                          <>
                            <Check className="w-3 h-3" /> +{q.points} pts
                          </>
                        ) : hasAnswered ? (
                          <>
                            <X className="w-3 h-3" /> 0 pts
                          </>
                        ) : (
                          "Unanswered"
                        )}
                      </span>
                    </div>

                    {/* Options Breakdown */}
                    <div className="space-y-1.5 pt-1">
                      {q.options.map((opt, optIdx) => {
                        const isStudentChoice = studentAnswer === optIdx;
                        const isOfficialCorrect = q.correctAnswer === optIdx;
                        const letter = String.fromCharCode(65 + optIdx);

                        return (
                          <div
                            key={optIdx}
                            className={`flex items-center justify-between p-2 rounded-lg text-xs font-medium border ${
                              isOfficialCorrect
                                ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-200"
                                : isStudentChoice && !isCorrect
                                ? "bg-red-500/10 border-red-500/40 text-red-200"
                                : "bg-slate-800/50 border-slate-700/40 text-slate-400"
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <span className="w-4 h-4 rounded text-[10px] font-bold flex items-center justify-center bg-black/30">
                                {letter}
                              </span>
                              <span>{opt}</span>
                            </span>

                            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider">
                              {isStudentChoice && (
                                <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
                                  Student Choice
                                </span>
                              )}
                              {isOfficialCorrect && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                                  Correct Key
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
