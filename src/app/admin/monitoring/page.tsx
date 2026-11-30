"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Eye,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  User,
  Users,
  X,
} from "lucide-react";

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
  const [filter, setFilter] = useState<"all" | "active" | "flagged" | "submitted">("all");
  const [search, setSearch] = useState("");
  const [refreshCountdown, setRefreshCountdown] = useState(5);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchSessions = async (showSpinner = false) => {
    if (showSpinner) setIsRefreshing(true);
    try {
      const res = await fetch("/api/sessions");
      const data = await res.json();
      if (res.ok && Array.isArray(data)) {
        setSessions(data);
      }
    } catch (err) {
      console.error("Failed to fetch sessions:", err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
      setRefreshCountdown(5);
    }
  };

  useEffect(() => {
    fetchSessions();

    const timer = setInterval(() => {
      setRefreshCountdown((prev) => {
        if (prev <= 1) {
          fetchSessions();
          return 5;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const filtered = useMemo(() => {
    return sessions.filter((s) => {
      const matchesSearch =
        s.student.name.toLowerCase().includes(search.toLowerCase()) ||
        s.student.email.toLowerCase().includes(search.toLowerCase()) ||
        s.exam.title.toLowerCase().includes(search.toLowerCase());

      if (!matchesSearch) return false;

      if (filter === "active") return s.status === "IN_PROGRESS";
      if (filter === "flagged") return s.status === "FLAGGED";
      if (filter === "submitted") return s.status === "SUBMITTED";
      return true;
    });
  }, [sessions, search, filter]);

  // Aggregate metrics
  const activeCount = sessions.filter((s) => s.status === "IN_PROGRESS").length;
  const flaggedCount = sessions.filter((s) => s.status === "FLAGGED").length;
  const submittedCount = sessions.filter((s) => s.status === "SUBMITTED").length;
  const totalViolations = sessions.reduce(
    (sum, s) => sum + (s._count?.violations ?? 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Live Proctoring & Monitoring
            </h1>
          </div>
          <p className="text-slate-400 text-sm">
            Real-time behavioral stream • Auto-refreshing in {refreshCountdown}s
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => fetchSessions(true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700/80 transition"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-indigo-400 ${
                isRefreshing ? "animate-spin" : ""
              }`}
            />
            {isRefreshing ? "Refreshing..." : "Refresh Now"}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">
              Live Active
            </span>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-emerald-400">{activeCount}</p>
          <p className="text-xs text-slate-500 mt-1">Currently taking exams</p>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">
              Flagged Sessions
            </span>
            <ShieldAlert className="w-4 h-4 text-red-400" />
          </div>
          <p className="text-2xl font-bold text-red-400">{flaggedCount}</p>
          <p className="text-xs text-slate-500 mt-1">5+ violations or flagged</p>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">
              Completed
            </span>
            <CheckCircle2 className="w-4 h-4 text-sky-400" />
          </div>
          <p className="text-2xl font-bold text-sky-400">{submittedCount}</p>
          <p className="text-xs text-slate-500 mt-1">Submitted sessions</p>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">
              Total Violations
            </span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-amber-400">{totalViolations}</p>
          <p className="text-xs text-slate-500 mt-1">Caught by anti-cheat</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student or exam..."
            className="w-full pl-10 pr-4 py-2 bg-slate-800/80 border border-slate-700/80 rounded-xl text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-3 top-3 text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 bg-slate-800/80 p-1 rounded-xl border border-slate-700/80 shrink-0 overflow-x-auto w-full md:w-auto">
          <button
            onClick={() => setFilter("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              filter === "all"
                ? "bg-indigo-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            All ({sessions.length})
          </button>
          <button
            onClick={() => setFilter("active")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
              filter === "active"
                ? "bg-emerald-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Live ({activeCount})
          </button>
          <button
            onClick={() => setFilter("flagged")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              filter === "flagged"
                ? "bg-red-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Flagged ({flaggedCount})
          </button>
          <button
            onClick={() => setFilter("submitted")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              filter === "submitted"
                ? "bg-slate-700 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Submitted ({submittedCount})
          </button>
        </div>
      </div>

      {/* Sessions Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="bg-slate-900/50 border border-slate-800 rounded-xl p-5 animate-pulse space-y-3"
            >
              <div className="flex justify-between">
                <div className="h-5 bg-slate-800 rounded w-1/2"></div>
                <div className="h-5 bg-slate-800 rounded w-16"></div>
              </div>
              <div className="h-4 bg-slate-800/60 rounded w-3/4"></div>
              <div className="h-8 bg-slate-800/40 rounded w-full"></div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/50 border border-slate-800 rounded-2xl p-8">
          <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mx-auto mb-4">
            <Activity className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">No Sessions Found</h2>
          <p className="text-slate-400 text-sm max-w-sm mx-auto mb-4">
            {filter === "active"
              ? "There are currently no active exam sessions in progress."
              : filter === "flagged"
              ? "No sessions have been flagged for integrity violations."
              : search
              ? "No exam sessions match your search keyword."
              : "No exam sessions recorded yet."}
          </p>
          {(search || filter !== "all") && (
            <button
              onClick={() => {
                setSearch("");
                setFilter("all");
              }}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl transition"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((session) => {
            const startedDate = new Date(session.startedAt);
            const elapsedMins = Math.floor(
              (Date.now() - startedDate.getTime()) / 60000
            );
            const remainingMins = Math.max(
              0,
              session.exam.duration - elapsedMins
            );
            const progressPercent = Math.min(
              100,
              Math.max(0, (elapsedMins / session.exam.duration) * 100)
            );
            const violationCount = session._count?.violations ?? 0;

            const isFlagged = session.status === "FLAGGED";
            const isLive = session.status === "IN_PROGRESS";

            return (
              <Link
                key={session.id}
                href={`/admin/monitoring/${session.id}`}
                className={`bg-slate-900/80 border rounded-2xl p-5 transition-all group relative overflow-hidden flex flex-col justify-between ${
                  isFlagged
                    ? "border-red-500/40 hover:border-red-500/80 bg-red-950/10"
                    : isLive
                    ? "border-slate-800 hover:border-indigo-500/60"
                    : "border-slate-800/80 hover:border-slate-700"
                }`}
              >
                {/* Top session row */}
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 ${
                          isFlagged
                            ? "bg-red-500/20 text-red-400 border border-red-500/30"
                            : isLive
                            ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
                            : "bg-slate-800 text-slate-400 border border-slate-700"
                        }`}
                      >
                        {session.student.name?.[0]?.toUpperCase() || "S"}
                      </div>
                      <div>
                        <p className="text-white font-semibold text-sm group-hover:text-indigo-300 transition-colors">
                          {session.student.name}
                        </p>
                        <p className="text-slate-400 text-xs">
                          {session.student.email}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${
                          isFlagged
                            ? "bg-red-500/15 text-red-300 border-red-500/30"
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
                  </div>

                  {/* Exam title & duration */}
                  <div className="bg-slate-800/50 rounded-xl p-3 border border-slate-700/50 mb-4">
                    <p className="text-slate-200 text-xs font-semibold mb-1 line-clamp-1">
                      {session.exam.title}
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-500" />
                        {session.exam.duration}m exam
                      </span>
                      <span>
                        {isLive
                          ? `${remainingMins}m remaining (${elapsedMins}m elapsed)`
                          : session.submittedAt
                          ? `Submitted at ${new Date(
                              session.submittedAt
                            ).toLocaleTimeString()}`
                          : "Ended"}
                      </span>
                    </div>

                    {isLive && (
                      <div className="w-full h-1.5 bg-slate-700/70 rounded-full mt-2 overflow-hidden">
                        <div
                          className="h-full bg-indigo-500 transition-all rounded-full"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer metrics */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold ${
                        violationCount >= 5
                          ? "bg-red-500/20 text-red-400 border border-red-500/30"
                          : violationCount >= 1
                          ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                          : "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                      }`}
                    >
                      <AlertTriangle className="w-3 h-3" />
                      {violationCount} Violation{violationCount === 1 ? "" : "s"}
                    </span>

                    {session.score !== null && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                        <Award className="w-3 h-3" />
                        {session.score.toFixed(1)}%
                      </span>
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1 text-indigo-400 group-hover:text-indigo-300 font-semibold transition">
                    Inspect Session <ArrowRight className="w-3.5 h-3.5" />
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
