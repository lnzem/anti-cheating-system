"use client";

import { useEffect, useState, use } from "react";
import { ViolationLog } from "@/lib/types";

interface SessionDetail {
  id: string;
  status: string;
  startedAt: string;
  submittedAt: string | null;
  answers: string | null;
  score: number | null;
  exam: {
    title: string;
    duration: number;
    questions: { id: string; text: string; options: string[]; correctAnswer: number; points: number }[];
  };
  student: { name: string; email: string };
  violations: ViolationLog[];
  _count: { violations: number };
}

export default function SessionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [session, setSession] = useState<SessionDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/sessions/${id}`)
      .then((r) => r.json())
      .then(setSession)
      .finally(() => setLoading(false));
  }, [id]);

  const toggleFlag = async () => {
    if (!session) return;
    const newStatus = session.status === "FLAGGED" ? "SUBMITTED" : "FLAGGED";
    await fetch(`/api/sessions/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    setSession({ ...session, status: newStatus });
  };

  const exportReport = () => {
    if (!session) return;
    const lines = [
      `EXAM SESSION REPORT`,
      `==================`,
      `Student: ${session.student.name} (${session.student.email})`,
      `Exam: ${session.exam.title}`,
      `Status: ${session.status}`,
      `Score: ${session.score !== null ? session.score.toFixed(1) + "%" : "N/A"}`,
      `Started: ${new Date(session.startedAt).toLocaleString()}`,
      `Submitted: ${session.submittedAt ? new Date(session.submittedAt).toLocaleString() : "N/A"}`,
      ``,
      `VIOLATIONS (${session.violations.length})`,
      `-------------------`,
      ...session.violations.map(
        (v, i) =>
          `${i + 1}. [${new Date(v.timestamp).toLocaleTimeString()}] ${v.type}: ${v.description}`
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `session-report-${id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return <div className="animate-pulse bg-slate-800 rounded-xl h-64"></div>;
  }

  if (!session) {
    return <p className="text-slate-400">Session not found</p>;
  }

  const violationTypes: Record<string, number> = {};
  session.violations.forEach((v) => {
    violationTypes[v.type] = (violationTypes[v.type] || 0) + 1;
  });

  const answers = session.answers ? JSON.parse(session.answers) : {};
  const typeColors: Record<string, string> = {
    TAB_SWITCH: "bg-blue-500",
    WINDOW_BLUR: "bg-purple-500",
    COPY_PASTE: "bg-amber-500",
    RIGHT_CLICK: "bg-orange-500",
    FULLSCREEN_EXIT: "bg-red-500",
    DEVTOOLS_OPEN: "bg-pink-500",
    KEYBOARD_SHORTCUT: "bg-cyan-500",
    PRINT_SCREEN: "bg-teal-500",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Session Detail</h1>
          <p className="text-slate-400 text-sm">
            {session.student.name} — {session.exam.title}
          </p>
        </div>
        <div className="flex gap-3">
          <button onClick={exportReport} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-sm rounded-lg transition-colors">
            📥 Export Report
          </button>
          <button
            onClick={toggleFlag}
            className={`px-4 py-2 text-sm rounded-lg transition-colors ${
              session.status === "FLAGGED"
                ? "bg-green-600 hover:bg-green-700 text-white"
                : "bg-red-600 hover:bg-red-700 text-white"
            }`}
          >
            {session.status === "FLAGGED" ? "✓ Unflag" : "🚩 Flag Session"}
          </button>
        </div>
      </div>

      {/* Overview cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4">
          <p className="text-slate-400 text-xs mb-1">Status</p>
          <span className={`text-sm font-medium ${session.status === "FLAGGED" ? "text-red-400" : session.status === "SUBMITTED" ? "text-green-400" : "text-blue-400"}`}>
            {session.status}
          </span>
        </div>
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4">
          <p className="text-slate-400 text-xs mb-1">Score</p>
          <p className="text-white font-bold text-lg">{session.score !== null ? `${session.score.toFixed(1)}%` : "—"}</p>
        </div>
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4">
          <p className="text-slate-400 text-xs mb-1">Violations</p>
          <p className="text-red-400 font-bold text-lg">{session._count.violations}</p>
        </div>
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4">
          <p className="text-slate-400 text-xs mb-1">Duration</p>
          <p className="text-white font-bold text-lg">{session.exam.duration} min</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Violation timeline */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
          <h2 className="text-white font-semibold mb-4">Violation Timeline</h2>
          {session.violations.length === 0 ? (
            <p className="text-slate-500 text-sm">No violations 🎉</p>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {session.violations.map((v) => (
                <div key={v.id} className="flex gap-3 items-start">
                  <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${typeColors[v.type] || "bg-gray-500"}`}></div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-white text-sm font-medium">{v.type.replace(/_/g, " ")}</span>
                      <span className="text-slate-500 text-xs">{new Date(v.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <p className="text-slate-400 text-xs">{v.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Violation breakdown */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
          <h2 className="text-white font-semibold mb-4">Violation Breakdown</h2>
          {Object.keys(violationTypes).length === 0 ? (
            <p className="text-slate-500 text-sm">No data</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(violationTypes)
                .sort(([, a], [, b]) => b - a)
                .map(([type, count]) => (
                  <div key={type} className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded ${typeColors[type] || "bg-gray-500"}`}></div>
                    <span className="text-slate-300 text-sm flex-1">{type.replace(/_/g, " ")}</span>
                    <span className="text-white font-medium">{count}</span>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* Answers comparison */}
      {session.exam.questions.length > 0 && (
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
          <h2 className="text-white font-semibold mb-4">Answers Review</h2>
          <div className="space-y-4">
            {session.exam.questions.map((q, i) => {
              const studentAnswer = answers[q.id];
              const isCorrect = studentAnswer === q.correctAnswer;
              return (
                <div key={q.id} className={`p-4 rounded-lg border ${isCorrect ? "border-green-500/30 bg-green-500/5" : studentAnswer !== undefined ? "border-red-500/30 bg-red-500/5" : "border-slate-700 bg-slate-800/30"}`}>
                  <p className="text-white text-sm mb-2">
                    <span className="text-slate-500">Q{i + 1}.</span> {q.text}
                  </p>
                  <div className="flex gap-4 text-xs">
                    <span className="text-green-400">Correct: {q.options[q.correctAnswer]}</span>
                    <span className={studentAnswer !== undefined ? (isCorrect ? "text-green-400" : "text-red-400") : "text-slate-500"}>
                      Student: {studentAnswer !== undefined ? q.options[studentAnswer] : "No answer"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
