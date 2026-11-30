"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Session {
  id: string;
  status: string;
  startedAt: string;
  submittedAt: string | null;
  score: number | null;
  exam: { title: string; duration: number };
  student: { name: string; email: string };
  _count: { violations: number };
}

export default function MonitoringPage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "active" | "flagged">("all");

  const fetchSessions = () => {
    fetch("/api/sessions")
      .then((r) => r.json())
      .then((data) => setSessions(Array.isArray(data) ? data : []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchSessions();
    const interval = setInterval(fetchSessions, 5000);
    return () => clearInterval(interval);
  }, []);

  const filtered = sessions.filter((s) => {
    if (filter === "active") return s.status === "IN_PROGRESS";
    if (filter === "flagged") return s.status === "FLAGGED";
    return true;
  });

  const getViolationColor = (count: number) => {
    if (count >= 5) return "text-red-400 bg-red-500/10";
    if (count >= 1) return "text-amber-400 bg-amber-500/10";
    return "text-green-400 bg-green-500/10";
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Live Monitoring</h1>
          <p className="text-slate-400 text-sm">Real-time exam session monitoring • Auto-refreshes every 5s</p>
        </div>
        <div className="flex gap-2">
          {(["all", "active", "flagged"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                filter === f
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)} {f === "active" && `(${sessions.filter((s) => s.status === "IN_PROGRESS").length})`}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div key={i} className="bg-slate-800/50 rounded-xl h-40 animate-pulse"></div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-slate-800/50 border border-slate-700 rounded-xl">
          <span className="text-5xl mb-4 block">🔍</span>
          <h2 className="text-xl text-white mb-2">No Sessions Found</h2>
          <p className="text-slate-400">
            {filter === "active" ? "No active sessions right now" : "No sessions match the filter"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((session) => {
            const elapsed = Math.floor(
              (Date.now() - new Date(session.startedAt).getTime()) / 60000
            );
            const remaining = Math.max(0, session.exam.duration - elapsed);

            return (
              <Link
                key={session.id}
                href={`/admin/monitoring/${session.id}`}
                className="bg-slate-800/50 border border-slate-700 rounded-xl p-5 hover:border-indigo-500/50 transition-all group"
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="text-white font-medium group-hover:text-indigo-300 transition-colors">
                      {session.student.name}
                    </p>
                    <p className="text-slate-500 text-xs">{session.student.email}</p>
                  </div>
                  <span
                    className={`text-xs px-2 py-1 rounded-full ${
                      session.status === "FLAGGED"
                        ? "bg-red-500/10 text-red-400"
                        : session.status === "IN_PROGRESS"
                        ? "bg-blue-500/10 text-blue-400 animate-pulse"
                        : "bg-green-500/10 text-green-400"
                    }`}
                  >
                    {session.status}
                  </span>
                </div>

                <p className="text-slate-400 text-sm mb-3">{session.exam.title}</p>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 text-xs text-slate-500">
                    {session.status === "IN_PROGRESS" ? (
                      <span>⏱ {remaining} min remaining</span>
                    ) : (
                      <span>{session.score !== null ? `Score: ${session.score.toFixed(1)}%` : "Not graded"}</span>
                    )}
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${getViolationColor(session._count.violations)}`}>
                    {session._count.violations} violations
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
