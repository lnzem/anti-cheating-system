"use client";

import { useEffect, useState } from "react";

interface Stats {
  totalStudents: number;
  totalExams: number;
  totalSessions: number;
  totalViolations: number;
  activeSessions: number;
  flaggedSessions: number;
  violationsByType: { type: string; count: number }[];
  recentSessions: {
    id: string;
    status: string;
    startedAt: string;
    score: number | null;
    exam: { title: string };
    student: { name: string; email: string };
    _count: { violations: number };
  }[];
  studentStats: {
    id: string;
    name: string;
    email: string;
    examsTaken: number;
    totalViolations: number;
    averageScore: number;
  }[];
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/stats")
      .then((r) => r.json())
      .then(setStats)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-slate-800 rounded-xl h-32"></div>
          ))}
        </div>
      </div>
    );
  }

  if (!stats) return <p className="text-slate-400">Failed to load dashboard</p>;

  const maxViolation = Math.max(...stats.violationsByType.map((v) => v.count), 1);

  const statCards = [
    { label: "Total Students", value: stats.totalStudents, icon: "👥", color: "text-blue-400", bg: "bg-blue-500/10" },
    { label: "Total Exams", value: stats.totalExams, icon: "📝", color: "text-green-400", bg: "bg-green-500/10" },
    { label: "Active Sessions", value: stats.activeSessions, icon: "🟢", color: "text-emerald-400", bg: "bg-emerald-500/10" },
    { label: "Total Violations", value: stats.totalViolations, icon: "⚠️", color: "text-red-400", bg: "bg-red-500/10" },
    { label: "Total Sessions", value: stats.totalSessions, icon: "📊", color: "text-purple-400", bg: "bg-purple-500/10" },
    { label: "Flagged Sessions", value: stats.flaggedSessions, icon: "🚩", color: "text-amber-400", bg: "bg-amber-500/10" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Dashboard</h1>
        <p className="text-slate-400 text-sm">Monitor exam activity and student behavior</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((card) => (
          <div
            key={card.label}
            className={`${card.bg} border border-slate-700/50 rounded-xl p-5`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-2xl">{card.icon}</span>
            </div>
            <p className={`text-3xl font-bold ${card.color}`}>{card.value}</p>
            <p className="text-slate-400 text-sm mt-1">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Violations by type */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
          <h2 className="text-white font-semibold mb-4">Violations by Type</h2>
          {stats.violationsByType.length === 0 ? (
            <p className="text-slate-500 text-sm">No violations recorded yet</p>
          ) : (
            <div className="space-y-3">
              {stats.violationsByType.map((v) => (
                <div key={v.type} className="flex items-center gap-3">
                  <span className="text-slate-400 text-xs w-36 truncate">{v.type.replace(/_/g, " ")}</span>
                  <div className="flex-1 bg-slate-700 rounded-full h-6 overflow-hidden">
                    <div
                      className="bg-red-500/60 h-6 rounded-full flex items-center justify-end pr-2 transition-all"
                      style={{ width: `${(v.count / maxViolation) * 100}%`, minWidth: "2rem" }}
                    >
                      <span className="text-white text-xs font-medium">{v.count}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top flagged students */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
          <h2 className="text-white font-semibold mb-4">Top Flagged Students</h2>
          {stats.studentStats.length === 0 ? (
            <p className="text-slate-500 text-sm">No students yet</p>
          ) : (
            <div className="space-y-3">
              {stats.studentStats.slice(0, 5).map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between p-3 bg-slate-700/30 rounded-lg"
                >
                  <div>
                    <p className="text-white text-sm font-medium">{s.name}</p>
                    <p className="text-slate-500 text-xs">{s.email}</p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`text-sm font-bold ${
                        s.totalViolations > 5 ? "text-red-400" : s.totalViolations > 0 ? "text-amber-400" : "text-green-400"
                      }`}
                    >
                      {s.totalViolations} violations
                    </span>
                    <p className="text-slate-500 text-xs">{s.examsTaken} exams</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent sessions */}
      <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
        <h2 className="text-white font-semibold mb-4">Recent Sessions</h2>
        {stats.recentSessions.length === 0 ? (
          <p className="text-slate-500 text-sm">No sessions yet</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-slate-400 text-xs uppercase border-b border-slate-700">
                  <th className="text-left pb-3 pr-4">Student</th>
                  <th className="text-left pb-3 pr-4">Exam</th>
                  <th className="text-left pb-3 pr-4">Status</th>
                  <th className="text-left pb-3 pr-4">Score</th>
                  <th className="text-left pb-3 pr-4">Violations</th>
                  <th className="text-left pb-3">Time</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {stats.recentSessions.map((session) => (
                  <tr key={session.id} className="border-b border-slate-800 hover:bg-slate-800/30">
                    <td className="py-3 pr-4">
                      <p className="text-white">{session.student.name}</p>
                      <p className="text-slate-500 text-xs">{session.student.email}</p>
                    </td>
                    <td className="py-3 pr-4 text-slate-300">{session.exam.title}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`text-xs px-2 py-1 rounded-full ${
                          session.status === "FLAGGED"
                            ? "bg-red-500/10 text-red-400"
                            : session.status === "SUBMITTED"
                            ? "bg-green-500/10 text-green-400"
                            : "bg-blue-500/10 text-blue-400"
                        }`}
                      >
                        {session.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-slate-300">
                      {session.score !== null ? `${session.score.toFixed(1)}%` : "-"}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`font-medium ${
                          session._count.violations > 3
                            ? "text-red-400"
                            : session._count.violations > 0
                            ? "text-amber-400"
                            : "text-green-400"
                        }`}
                      >
                        {session._count.violations}
                      </span>
                    </td>
                    <td className="py-3 text-slate-500 text-xs">
                      {new Date(session.startedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
