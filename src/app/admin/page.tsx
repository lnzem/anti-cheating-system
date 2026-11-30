"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface RecentSession {
  id: string;
  status: string;
  startedAt: string;
  score: number | null;
  exam: { title: string };
  student: { name: string; email: string };
  _count: { violations: number };
}

interface StudentStat {
  id: string;
  name: string;
  email: string;
  examsTaken: number;
  totalViolations: number;
  averageScore: number;
}

interface Stats {
  totalStudents: number;
  totalExams: number;
  totalSessions: number;
  totalViolations: number;
  activeSessions: number;
  flaggedSessions: number;
  averageScore?: number;
  violationsByType: { type: string; count: number }[];
  recentSessions: RecentSession[];
  studentStats: StudentStat[];
}

interface SessionSummary {
  id: string;
  startedAt: string;
  status: string;
}

interface DayBucket {
  key: string;
  label: string;
  total: number;
  flagged: number;
}

function buildLast7Days(sessions: SessionSummary[]): DayBucket[] {
  const buckets: DayBucket[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let offset = 6; offset >= 0; offset--) {
    const date = new Date(today);
    date.setDate(today.getDate() - offset);
    const key = date.toISOString().slice(0, 10);
    const label = date.toLocaleDateString(undefined, {
      weekday: "short",
      month: "numeric",
      day: "numeric",
    });
    buckets.push({ key, label, total: 0, flagged: 0 });
  }

  const bucketMap = new Map(buckets.map((b) => [b.key, b]));
  for (const s of sessions) {
    const dayKey = new Date(s.startedAt).toISOString().slice(0, 10);
    const bucket = bucketMap.get(dayKey);
    if (bucket) {
      bucket.total += 1;
      if (s.status === "FLAGGED") {
        bucket.flagged += 1;
      }
    }
  }

  return buckets;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [allSessions, setAllSessions] = useState<SessionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    Promise.all([
      fetch("/api/admin/stats").then(async (r) => {
        if (!r.ok) throw new Error("Failed to load stats");
        return r.json();
      }),
      fetch("/api/sessions")
        .then((r) => (r.ok ? r.json() : []))
        .catch(() => []),
    ])
      .then(([statsData, sessionsData]) => {
        if (!active) return;
        setStats(statsData);
        setAllSessions(
          Array.isArray(sessionsData)
            ? sessionsData
            : statsData?.recentSessions ?? []
        );
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load dashboard");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-slate-800 rounded-lg w-48" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-slate-800/70 rounded-xl h-32" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-800/70 rounded-xl h-72" />
          <div className="bg-slate-800/70 rounded-xl h-72" />
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-6 text-red-300">
        <p className="font-semibold">Unable to load admin dashboard</p>
        <p className="text-sm text-red-400 mt-1">{error || "Unknown error"}</p>
      </div>
    );
  }

  const maxViolation = Math.max(
    ...stats.violationsByType.map((v) => v.count),
    1
  );
  const dailyBuckets = buildLast7Days(
    allSessions.length > 0 ? allSessions : stats.recentSessions
  );
  const maxDailySessions = Math.max(...dailyBuckets.map((d) => d.total), 1);

  const statCards = [
    {
      label: "Total Students",
      value: stats.totalStudents,
      sublabel: "Registered candidates",
      icon: "👥",
      color: "text-blue-400",
      border: "border-blue-500/25",
      bg: "bg-blue-500/10",
    },
    {
      label: "Total Exams",
      value: stats.totalExams,
      sublabel: `${stats.totalSessions} total attempts`,
      icon: "📝",
      color: "text-indigo-400",
      border: "border-indigo-500/25",
      bg: "bg-indigo-500/10",
    },
    {
      label: "Active Sessions",
      value: stats.activeSessions,
      sublabel: "Currently in progress",
      icon: "🟢",
      color: "text-emerald-400",
      border: "border-emerald-500/25",
      bg: "bg-emerald-500/10",
    },
    {
      label: "Total Violations",
      value: stats.totalViolations,
      sublabel: `${stats.flaggedSessions} flagged sessions`,
      icon: "🚨",
      color: "text-red-400",
      border: "border-red-500/25",
      bg: "bg-red-500/10",
    },
  ];

  const topFlaggedStudents = [...stats.studentStats]
    .sort((a, b) => b.totalViolations - a.totalViolations)
    .slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            Real-time overview of exams, active sessions, and integrity alerts
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/admin/monitoring"
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-sm font-medium rounded-lg transition-colors"
          >
            🔍 Live Monitoring
          </Link>
          <Link
            href="/admin/exams/create"
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-lg transition-colors"
          >
            + New Exam
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div
            key={card.label}
            className={`${card.bg} border ${card.border} rounded-xl p-5 transition-colors`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                {card.label}
              </span>
              <span className="text-2xl" aria-hidden="true">
                {card.icon}
              </span>
            </div>
            <p className={`text-3xl font-bold ${card.color}`}>{card.value}</p>
            <p className="text-slate-400 text-xs mt-1">{card.sublabel}</p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Violations by Type Bar Chart */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-white font-semibold">Violations by Type</h2>
              <p className="text-slate-400 text-xs mt-0.5">
                Distribution of detected anti-cheat events
              </p>
            </div>
            <span className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 px-2.5 py-1 rounded-full font-medium">
              {stats.totalViolations} total
            </span>
          </div>

          {stats.violationsByType.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-slate-500 text-sm">
              No violations recorded yet
            </div>
          ) : (
            <div className="space-y-3">
              {stats.violationsByType.map((v) => {
                const widthPct = Math.max(
                  8,
                  Math.round((v.count / maxViolation) * 100)
                );
                return (
                  <div key={v.type} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300 font-medium">
                        {v.type.replace(/_/g, " ")}
                      </span>
                      <span className="text-red-400 font-semibold">
                        {v.count}
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-red-600 to-rose-400 h-3 rounded-full transition-all duration-300"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sessions Over Time (Last 7 Days) */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-white font-semibold">
                Sessions Over Time (Last 7 Days)
              </h2>
              <p className="text-slate-400 text-xs mt-0.5">
                Daily exam sessions started across the past week
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-indigo-500 inline-block" />
                Total
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-red-500 inline-block" />
                Flagged
              </span>
            </div>
          </div>

          <div className="h-52 flex items-end justify-between gap-2 pt-4">
            {dailyBuckets.map((day) => {
              const totalPct =
                day.total > 0
                  ? Math.max(12, Math.round((day.total / maxDailySessions) * 100))
                  : 4;
              const flaggedPct =
                day.total > 0
                  ? Math.round((day.flagged / day.total) * 100)
                  : 0;

              return (
                <div
                  key={day.key}
                  className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                >
                  <span className="text-xs font-semibold text-slate-300">
                    {day.total}
                  </span>
                  <div className="w-full max-w-[44px] flex-1 flex items-end bg-slate-800/40 rounded-lg p-1">
                    <div
                      className="w-full rounded-md bg-indigo-500/80 relative overflow-hidden transition-all duration-300"
                      style={{ height: `${totalPct}%` }}
                      title={`${day.label}: ${day.total} sessions (${day.flagged} flagged)`}
                    >
                      {day.flagged > 0 && (
                        <div
                          className="absolute bottom-0 left-0 right-0 bg-red-500/90"
                          style={{ height: `${flaggedPct}%` }}
                        />
                      )}
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-400 text-center leading-tight">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Row: Top Flagged Students & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Flagged Students */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-white font-semibold">Top Flagged Students</h2>
            <Link
              href="/admin/students"
              className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
            >
              View all →
            </Link>
          </div>

          {topFlaggedStudents.length === 0 ? (
            <p className="text-slate-500 text-sm">No students recorded yet</p>
          ) : (
            <div className="space-y-3">
              {topFlaggedStudents.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between p-3 bg-slate-800/50 border border-slate-700/60 rounded-lg"
                >
                  <div className="min-w-0 pr-3">
                    <p className="text-white text-sm font-medium truncate">
                      {s.name}
                    </p>
                    <p className="text-slate-400 text-xs truncate">{s.email}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`inline-block text-xs font-bold px-2 py-0.5 rounded-full ${
                        s.totalViolations >= 4
                          ? "bg-red-500/15 text-red-400"
                          : s.totalViolations > 0
                          ? "bg-amber-500/15 text-amber-400"
                          : "bg-emerald-500/15 text-emerald-400"
                      }`}
                    >
                      {s.totalViolations} violations
                    </span>
                    <p className="text-slate-500 text-[11px] mt-1">
                      {s.examsTaken} exams • {s.averageScore.toFixed(0)}% avg
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity Feed (Last 10 Sessions) */}
        <div className="lg:col-span-2 bg-slate-900/70 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-white font-semibold">
                Recent Activity (Last 10 Sessions)
              </h2>
              <p className="text-slate-400 text-xs mt-0.5">
                Click any session to inspect violation logs and answers
              </p>
            </div>
            <Link
              href="/admin/monitoring"
              className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
            >
              Open Monitor →
            </Link>
          </div>

          {stats.recentSessions.length === 0 ? (
            <p className="text-slate-500 text-sm">No exam sessions yet</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-slate-400 text-xs uppercase border-b border-slate-800">
                    <th className="text-left pb-3 pr-4">Student</th>
                    <th className="text-left pb-3 pr-4">Exam</th>
                    <th className="text-left pb-3 pr-4">Status</th>
                    <th className="text-left pb-3 pr-4">Score</th>
                    <th className="text-left pb-3 pr-4">Violations</th>
                    <th className="text-left pb-3">Started</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {stats.recentSessions.slice(0, 10).map((session) => (
                    <tr
                      key={session.id}
                      className="border-b border-slate-800/70 hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 pr-4">
                        <Link
                          href={`/admin/monitoring/${session.id}`}
                          className="block group"
                        >
                          <p className="text-white font-medium group-hover:text-indigo-300 transition-colors">
                            {session.student.name}
                          </p>
                          <p className="text-slate-500 text-xs">
                            {session.student.email}
                          </p>
                        </Link>
                      </td>
                      <td className="py-3 pr-4 text-slate-300">
                        {session.exam.title}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                            session.status === "FLAGGED"
                              ? "bg-red-500/15 text-red-400"
                              : session.status === "SUBMITTED"
                              ? "bg-emerald-500/15 text-emerald-400"
                              : "bg-blue-500/15 text-blue-400"
                          }`}
                        >
                          {session.status}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-slate-300">
                        {session.score !== null
                          ? `${session.score.toFixed(1)}%`
                          : "—"}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`font-semibold ${
                            session._count.violations >= 4
                              ? "text-red-400"
                              : session._count.violations >= 1
                              ? "text-amber-400"
                              : "text-emerald-400"
                          }`}
                        >
                          {session._count.violations}
                        </span>
                      </td>
                      <td className="py-3 text-slate-400 text-xs whitespace-nowrap">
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
    </div>
  );
}
