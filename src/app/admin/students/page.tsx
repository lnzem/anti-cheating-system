"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileQuestion,
  HelpCircle,
  MoreVertical,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  User,
  Users,
  X,
} from "lucide-react";

interface StudentStat {
  id: string;
  name: string;
  email: string;
  examsTaken: number;
  totalViolations: number;
  averageScore: number;
}

interface StudentSession {
  id: string;
  examTitle: string;
  status: string;
  score: number | null;
  violationsCount: number;
  startedAt: string;
}

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState<"all" | "safe" | "caution" | "high">("all");
  const [sortField, setSortField] = useState<"name" | "score" | "violations" | "exams">("violations");
  const [selectedStudent, setSelectedStudent] = useState<StudentStat | null>(null);

  useEffect(() => {
    fetch("/api/admin/stats")
      .then((r) => r.json())
      .then((data) => {
        if (data && Array.isArray(data.studentStats)) {
          setStudents(data.studentStats);
        }
      })
      .catch((err) => console.error("Failed to load students:", err))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return students
      .filter((s) => {
        const matchesSearch =
          s.name.toLowerCase().includes(search.toLowerCase()) ||
          s.email.toLowerCase().includes(search.toLowerCase());

        if (!matchesSearch) return false;

        if (riskFilter === "safe") return s.totalViolations === 0;
        if (riskFilter === "caution")
          return s.totalViolations > 0 && s.totalViolations < 5;
        if (riskFilter === "high") return s.totalViolations >= 5;
        return true;
      })
      .sort((a, b) => {
        if (sortField === "name") return a.name.localeCompare(b.name);
        if (sortField === "score") return b.averageScore - a.averageScore;
        if (sortField === "exams") return b.examsTaken - a.examsTaken;
        return b.totalViolations - a.totalViolations;
      });
  }, [students, search, riskFilter, sortField]);

  const exportStudentsCSV = () => {
    const headers = ["Student Name", "Email", "Exams Taken", "Average Score", "Total Violations", "Risk Level"];
    const rows = filtered.map((s) => [
      `"${s.name.replace(/"/g, '""')}"`,
      `"${s.email}"`,
      s.examsTaken,
      `"${s.averageScore.toFixed(1)}%"`,
      s.totalViolations,
      s.totalViolations >= 5 ? "High Risk" : s.totalViolations > 0 ? "Caution" : "Safe",
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `students-directory-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Metrics
  const totalStudents = students.length;
  const highRiskCount = students.filter((s) => s.totalViolations >= 5).length;
  const averageOverallScore =
    students.length > 0
      ? students.reduce((sum, s) => sum + s.averageScore, 0) / students.length
      : 0;
  const totalExamsTaken = students.reduce((sum, s) => sum + s.examsTaken, 0);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Students Directory & Integrity
          </h1>
          <p className="text-slate-400 text-sm mt-0.5">
            Monitor registered student performance, assessment frequency, and cheating risk.
          </p>
        </div>

        <button
          type="button"
          onClick={exportStudentsCSV}
          disabled={filtered.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition shrink-0"
        >
          <Download className="w-3.5 h-3.5 text-indigo-400" />
          Export Students (CSV)
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">
              Total Students
            </span>
            <Users className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-bold text-white">{totalStudents}</p>
          <p className="text-xs text-slate-500 mt-1">Enrolled accounts</p>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">
              High Risk
            </span>
            <ShieldAlert className="w-4 h-4 text-red-400" />
          </div>
          <p className="text-2xl font-bold text-red-400">{highRiskCount}</p>
          <p className="text-xs text-slate-500 mt-1">5+ recorded violations</p>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">
              Average Score
            </span>
            <Award className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-amber-400">
            {averageOverallScore.toFixed(1)}%
          </p>
          <p className="text-xs text-slate-500 mt-1">Across all submissions</p>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">
              Exams Completed
            </span>
            <CheckCircle2 className="w-4 h-4 text-sky-400" />
          </div>
          <p className="text-2xl font-bold text-sky-400">{totalExamsTaken}</p>
          <p className="text-xs text-slate-500 mt-1">Submitted assessments</p>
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
            placeholder="Search students by name or email..."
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

        <div className="flex items-center gap-2 w-full md:w-auto justify-end overflow-x-auto">
          {/* Risk Level filter */}
          <div className="flex bg-slate-800/80 p-1 rounded-xl border border-slate-700/80 shrink-0">
            <button
              onClick={() => setRiskFilter("all")}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                riskFilter === "all"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              All ({students.length})
            </button>
            <button
              onClick={() => setRiskFilter("safe")}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                riskFilter === "safe"
                  ? "bg-emerald-600 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Clean ({students.filter((s) => s.totalViolations === 0).length})
            </button>
            <button
              onClick={() => setRiskFilter("caution")}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                riskFilter === "caution"
                  ? "bg-amber-600 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Caution (
              {
                students.filter(
                  (s) => s.totalViolations > 0 && s.totalViolations < 5
                ).length
              }
              )
            </button>
            <button
              onClick={() => setRiskFilter("high")}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                riskFilter === "high"
                  ? "bg-red-600 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              High Risk ({highRiskCount})
            </button>
          </div>

          {/* Sort dropdown */}
          <select
            value={sortField}
            onChange={(e) => setSortField(e.target.value as typeof sortField)}
            className="px-3 py-1.5 bg-slate-800/80 border border-slate-700/80 rounded-xl text-slate-300 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 shrink-0"
          >
            <option value="violations">Sort: Most Violations</option>
            <option value="score">Sort: Highest Score</option>
            <option value="exams">Sort: Most Exams</option>
            <option value="name">Sort: Name A-Z</option>
          </select>
        </div>
      </div>

      {/* Main Table */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-slate-900/50 border border-slate-800/80 rounded-xl p-5 animate-pulse flex items-center justify-between"
            >
              <div className="space-y-2 w-1/3">
                <div className="h-5 bg-slate-800 rounded w-3/4"></div>
                <div className="h-3 bg-slate-800/60 rounded w-full"></div>
              </div>
              <div className="h-8 bg-slate-800 rounded w-24"></div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/50 border border-slate-800 rounded-2xl p-8">
          <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">No Students Found</h2>
          <p className="text-slate-400 text-sm max-w-sm mx-auto mb-4">
            {search || riskFilter !== "all"
              ? "No students match your selected search or risk filter criteria."
              : "No student records found in the system."}
          </p>
          {(search || riskFilter !== "all") && (
            <button
              onClick={() => {
                setSearch("");
                setRiskFilter("all");
              }}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl transition"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/90 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">Exams Taken</th>
                  <th className="py-3.5 px-4">Average Score</th>
                  <th className="py-3.5 px-4">Total Violations</th>
                  <th className="py-3.5 px-4">Integrity Level</th>
                  <th className="py-3.5 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-sm">
                {filtered.map((student) => {
                  const isHighRisk = student.totalViolations >= 5;
                  const isCaution =
                    student.totalViolations > 0 && student.totalViolations < 5;

                  return (
                    <tr
                      key={student.id}
                      className="hover:bg-slate-800/40 transition-colors group cursor-pointer"
                      onClick={() => setSelectedStudent(student)}
                    >
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                              isHighRisk
                                ? "bg-red-500/20 text-red-300 border border-red-500/30"
                                : isCaution
                                ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                                : "bg-indigo-500/15 text-indigo-300 border border-indigo-500/30"
                            }`}
                          >
                            {student.name?.[0]?.toUpperCase() || "S"}
                          </div>
                          <div>
                            <p className="text-white font-semibold group-hover:text-indigo-300 transition-colors">
                              {student.name}
                            </p>
                            <p className="text-slate-400 text-xs">
                              {student.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4 text-slate-300">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 border border-slate-700">
                          {student.examsTaken} attempt{student.examsTaken === 1 ? "" : "s"}
                        </span>
                      </td>

                      <td className="py-4 px-4">
                        <span
                          className={`font-semibold text-sm ${
                            student.averageScore >= 75
                              ? "text-emerald-400"
                              : student.averageScore >= 50
                              ? "text-sky-400"
                              : "text-red-400"
                          }`}
                        >
                          {student.averageScore.toFixed(1)}%
                        </span>
                      </td>

                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 font-bold ${
                            isHighRisk
                              ? "text-red-400"
                              : isCaution
                              ? "text-amber-400"
                              : "text-emerald-400"
                          }`}
                        >
                          {student.totalViolations}
                        </span>
                      </td>

                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                            isHighRisk
                              ? "bg-red-500/15 text-red-300 border-red-500/30"
                              : isCaution
                              ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                              : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                          }`}
                        >
                          {isHighRisk ? (
                            <>
                              <ShieldAlert className="w-3.5 h-3.5 text-red-400" />
                              High Risk
                            </>
                          ) : isCaution ? (
                            <>
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                              Caution
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                              Clean
                            </>
                          )}
                        </span>
                      </td>

                      <td className="py-4 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedStudent(student);
                          }}
                          className="px-3 py-1.5 bg-slate-800 hover:bg-indigo-600 hover:text-white text-slate-300 text-xs font-medium rounded-lg border border-slate-700 transition"
                        >
                          View Profile
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Student Profile Inspection Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 flex items-center justify-center text-lg font-bold">
                  {selectedStudent.name?.[0]?.toUpperCase() || "S"}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">
                    {selectedStudent.name}
                  </h3>
                  <p className="text-slate-400 text-xs">{selectedStudent.email}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedStudent(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/60">
                <p className="text-xs text-slate-400 uppercase font-semibold">
                  Exams
                </p>
                <p className="text-xl font-bold text-white mt-1">
                  {selectedStudent.examsTaken}
                </p>
              </div>
              <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/60">
                <p className="text-xs text-slate-400 uppercase font-semibold">
                  Avg Score
                </p>
                <p className="text-xl font-bold text-amber-400 mt-1">
                  {selectedStudent.averageScore.toFixed(1)}%
                </p>
              </div>
              <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/60">
                <p className="text-xs text-slate-400 uppercase font-semibold">
                  Violations
                </p>
                <p
                  className={`text-xl font-bold mt-1 ${
                    selectedStudent.totalViolations >= 5
                      ? "text-red-400"
                      : selectedStudent.totalViolations > 0
                      ? "text-amber-400"
                      : "text-emerald-400"
                  }`}
                >
                  {selectedStudent.totalViolations}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl border bg-slate-800/40 border-slate-700/60 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Integrity Risk Level:</span>
                <span
                  className={`font-bold px-2 py-0.5 rounded-full ${
                    selectedStudent.totalViolations >= 5
                      ? "bg-red-500/20 text-red-300"
                      : selectedStudent.totalViolations > 0
                      ? "bg-amber-500/20 text-amber-300"
                      : "bg-emerald-500/20 text-emerald-300"
                  }`}
                >
                  {selectedStudent.totalViolations >= 5
                    ? "High Risk (Frequent Violations)"
                    : selectedStudent.totalViolations > 0
                    ? "Caution (Occasional Events)"
                    : "Safe & Compliant"}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {selectedStudent.totalViolations >= 5
                  ? "This student has repeatedly triggered focus loss, tab switches, or forbidden key combinations. Recommend reviewing session logs."
                  : selectedStudent.totalViolations > 0
                  ? "Minor infractions noted during past assessments. Within tolerable limits."
                  : "No behavioral anomalies detected during any completed exams."}
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition"
              >
                Close
              </button>
              <Link
                href={`/admin/monitoring`}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition shadow-lg shadow-indigo-600/20"
              >
                View in Monitor
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
