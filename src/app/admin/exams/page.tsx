"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  Copy,
  Edit,
  ExternalLink,
  FileQuestion,
  HelpCircle,
  MoreVertical,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  Users,
  X,
} from "lucide-react";

interface Question {
  id: string;
  text: string;
  options: string[];
  correctAnswer?: number;
  points?: number;
}

interface Exam {
  id: string;
  title: string;
  description: string;
  duration: number;
  questions: Question[];
  isActive: boolean;
  createdAt: string;
  _count?: { sessions: number };
}

interface ToastMessage {
  id: number;
  type: "success" | "error";
  text: string;
}

export default function AdminExamsPage() {
  const router = useRouter();
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [sortKey, setSortKey] = useState<"newest" | "title" | "duration" | "questions">("newest");
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Quick edit state
  const [editingExam, setEditingExam] = useState<Exam | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editDuration, setEditDuration] = useState(30);
  const [editIsActive, setEditIsActive] = useState(true);
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete modal state
  const [deletingExam, setDeletingExam] = useState<Exam | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ id: Date.now(), type, text });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const fetchExams = async () => {
    try {
      const res = await fetch("/api/exams");
      const data = await res.json();
      if (res.ok && Array.isArray(data)) {
        setExams(data);
      } else {
        showToast("error", data?.error || "Failed to load exams");
      }
    } catch {
      showToast("error", "Network error while fetching exams");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExams();
  }, []);

  const toggleActive = async (id: string, currentStatus: boolean) => {
    // Optimistic update
    setExams((prev) =>
      prev.map((e) => (e.id === id ? { ...e, isActive: !currentStatus } : e))
    );

    try {
      const res = await fetch(`/api/exams/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !currentStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to update exam status");
      }
      showToast(
        "success",
        `Exam marked as ${!currentStatus ? "Active" : "Inactive"}`
      );
    } catch (err) {
      // Revert optimistic update
      setExams((prev) =>
        prev.map((e) => (e.id === id ? { ...e, isActive: currentStatus } : e))
      );
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to toggle status"
      );
    }
  };

  const handleDuplicate = async (exam: Exam) => {
    try {
      const res = await fetch("/api/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `${exam.title} (Copy)`,
          description: exam.description,
          duration: exam.duration,
          questions: exam.questions,
          isActive: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to duplicate exam");
      }
      showToast("success", `Exam cloned as "${exam.title} (Copy)"`);
      fetchExams();
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Could not duplicate exam"
      );
    }
  };

  const openEditModal = (exam: Exam) => {
    setEditingExam(exam);
    setEditTitle(exam.title);
    setEditDescription(exam.description);
    setEditDuration(exam.duration);
    setEditIsActive(exam.isActive);
  };

  const saveQuickEdit = async () => {
    if (!editingExam) return;
    if (!editTitle.trim() || !editDescription.trim()) {
      showToast("error", "Title and description cannot be empty");
      return;
    }
    if (editDuration <= 0) {
      showToast("error", "Duration must be greater than 0");
      return;
    }

    setSavingEdit(true);
    try {
      const res = await fetch(`/api/exams/${editingExam.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle.trim(),
          description: editDescription.trim(),
          duration: editDuration,
          isActive: editIsActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to update exam");
      }
      showToast("success", "Exam details saved successfully");
      setEditingExam(null);
      fetchExams();
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to save exam"
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const confirmDeleteExam = async () => {
    if (!deletingExam) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/exams/${deletingExam.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to delete exam");
      }
      showToast("success", "Exam deleted successfully");
      setDeletingExam(null);
      fetchExams();
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Could not delete exam"
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredExams = useMemo(() => {
    return exams
      .filter((exam) => {
        const matchesSearch =
          exam.title.toLowerCase().includes(search.toLowerCase()) ||
          exam.description.toLowerCase().includes(search.toLowerCase());
        const matchesStatus =
          statusFilter === "all" ||
          (statusFilter === "active" && exam.isActive) ||
          (statusFilter === "inactive" && !exam.isActive);
        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        if (sortKey === "title") return a.title.localeCompare(b.title);
        if (sortKey === "duration") return b.duration - a.duration;
        if (sortKey === "questions") return (b.questions?.length ?? 0) - (a.questions?.length ?? 0);
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [exams, search, statusFilter, sortKey]);

  // Aggregate stats
  const totalQuestions = exams.reduce(
    (sum, e) => sum + (Array.isArray(e.questions) ? e.questions.length : 0),
    0
  );
  const activeExamsCount = exams.filter((e) => e.isActive).length;
  const totalSessionsCount = exams.reduce(
    (sum, e) => sum + (e._count?.sessions ?? 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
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
          <button
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-white ml-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Exam Management
          </h1>
          <p className="text-slate-400 text-sm mt-0.5">
            Configure assessments, manage active status, and track student sessions.
          </p>
        </div>
        <Link
          href="/admin/exams/create"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-indigo-600/20 transition-all shrink-0"
        >
          <Plus className="w-4 h-4" />
          Create New Exam
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">
              Total Exams
            </span>
            <BookOpen className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-bold text-white">{exams.length}</p>
          <p className="text-xs text-slate-500 mt-1">Configured in system</p>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">
              Active Exams
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          </div>
          <p className="text-2xl font-bold text-emerald-400">{activeExamsCount}</p>
          <p className="text-xs text-slate-500 mt-1">Available to students</p>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">
              Total Questions
            </span>
            <FileQuestion className="w-4 h-4 text-sky-400" />
          </div>
          <p className="text-2xl font-bold text-sky-400">{totalQuestions}</p>
          <p className="text-xs text-slate-500 mt-1">Across all exams</p>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">
              Total Sessions
            </span>
            <Users className="w-4 h-4 text-purple-400" />
          </div>
          <p className="text-2xl font-bold text-purple-400">{totalSessionsCount}</p>
          <p className="text-xs text-slate-500 mt-1">Student attempts</p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search exams by title or topic..."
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
          {/* Status filter buttons */}
          <div className="flex bg-slate-800/80 p-1 rounded-xl border border-slate-700/80 shrink-0">
            <button
              onClick={() => setStatusFilter("all")}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                statusFilter === "all"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              All ({exams.length})
            </button>
            <button
              onClick={() => setStatusFilter("active")}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                statusFilter === "active"
                  ? "bg-emerald-600 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Active ({activeExamsCount})
            </button>
            <button
              onClick={() => setStatusFilter("inactive")}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                statusFilter === "inactive"
                  ? "bg-slate-700 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Inactive ({exams.length - activeExamsCount})
            </button>
          </div>

          {/* Sort dropdown */}
          <select
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as typeof sortKey)}
            className="px-3 py-1.5 bg-slate-800/80 border border-slate-700/80 rounded-xl text-slate-300 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 shrink-0"
          >
            <option value="newest">Sort: Newest</option>
            <option value="title">Sort: Title</option>
            <option value="duration">Sort: Duration</option>
            <option value="questions">Sort: Questions</option>
          </select>
        </div>
      </div>

      {/* Main Content Area */}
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
      ) : filteredExams.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/50 border border-slate-800 rounded-2xl p-8">
          <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mx-auto mb-4">
            <BookOpen className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">No Exams Found</h2>
          <p className="text-slate-400 text-sm max-w-sm mx-auto mb-6">
            {search || statusFilter !== "all"
              ? "No exams match your search or filter criteria. Try clearing filters."
              : "No exams have been created yet. Create your first proctored exam to get started."}
          </p>
          {search || statusFilter !== "all" ? (
            <button
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
              }}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium rounded-xl transition"
            >
              Clear Filters
            </button>
          ) : (
            <Link
              href="/admin/exams/create"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-indigo-600/20 transition"
            >
              <Plus className="w-4 h-4" />
              Create First Exam
            </Link>
          )}
        </div>
      ) : (
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/90 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-4">Exam Info</th>
                  <th className="py-3.5 px-4">Questions</th>
                  <th className="py-3.5 px-4">Duration</th>
                  <th className="py-3.5 px-4">Sessions</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-sm">
                {filteredExams.map((exam) => {
                  const qCount = Array.isArray(exam.questions)
                    ? exam.questions.length
                    : 0;
                  const totalPoints = Array.isArray(exam.questions)
                    ? exam.questions.reduce(
                        (sum, q) => sum + (Number(q.points) || 1),
                        0
                      )
                    : 0;

                  return (
                    <tr
                      key={exam.id}
                      className="hover:bg-slate-800/40 transition-colors group"
                    >
                      <td className="py-4 px-4 max-w-xs">
                        <p className="text-white font-semibold group-hover:text-indigo-300 transition-colors">
                          {exam.title}
                        </p>
                        <p className="text-slate-400 text-xs line-clamp-1 mt-0.5">
                          {exam.description}
                        </p>
                        <p className="text-slate-500 text-[11px] mt-1">
                          Created {new Date(exam.createdAt).toLocaleDateString()}
                        </p>
                      </td>

                      <td className="py-4 px-4 text-slate-300">
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium text-white">{qCount}</span>
                          <span className="text-xs text-slate-500">
                            ({totalPoints} pts)
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <span className="inline-flex items-center gap-1.5 text-xs text-slate-300 bg-slate-800/70 px-2.5 py-1 rounded-lg border border-slate-700/60 font-medium">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {exam.duration}m
                        </span>
                      </td>

                      <td className="py-4 px-4 text-slate-300">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-purple-500/10 text-purple-300 border border-purple-500/20">
                          {exam._count?.sessions ?? 0} attempts
                        </span>
                      </td>

                      <td className="py-4 px-4">
                        <button
                          type="button"
                          onClick={() => toggleActive(exam.id, exam.isActive)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition border ${
                            exam.isActive
                              ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25"
                              : "bg-slate-800 text-slate-400 border-slate-700 hover:text-white"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              exam.isActive
                                ? "bg-emerald-400 animate-pulse"
                                : "bg-slate-500"
                            }`}
                          />
                          {exam.isActive ? "Active" : "Inactive"}
                        </button>
                      </td>

                      <td className="py-4 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/exams/${exam.id}/take`}
                            target="_blank"
                            title="Preview as Student"
                            className="p-1.5 text-slate-400 hover:text-indigo-300 hover:bg-slate-800 rounded-lg transition"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Link>

                          <button
                            type="button"
                            onClick={() => openEditModal(exam)}
                            title="Quick Edit Details"
                            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
                          >
                            <Edit className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDuplicate(exam)}
                            title="Duplicate Exam"
                            className="p-1.5 text-slate-400 hover:text-sky-300 hover:bg-slate-800 rounded-lg transition"
                          >
                            <Copy className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeletingExam(exam)}
                            title="Delete Exam"
                            className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Quick Edit Modal */}
      {editingExam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Edit className="w-4 h-4 text-indigo-400" />
                Quick Edit Exam
              </h2>
              <button
                onClick={() => setEditingExam(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Exam Title
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={editDuration}
                    onChange={(e) => setEditDuration(Number(e.target.value))}
                    className="w-full px-3.5 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Status
                  </label>
                  <button
                    type="button"
                    onClick={() => setEditIsActive(!editIsActive)}
                    className={`w-full py-2 px-3 rounded-xl border text-sm font-semibold transition ${
                      editIsActive
                        ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                        : "bg-slate-800 border-slate-700 text-slate-400"
                    }`}
                  >
                    {editIsActive ? "Active (Visible)" : "Inactive (Draft)"}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setEditingExam(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveQuickEdit}
                disabled={savingEdit}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-semibold rounded-xl transition shadow-lg shadow-indigo-600/20"
              >
                {savingEdit ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingExam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center">
              <h2 className="text-lg font-bold text-white mb-1">Delete Exam?</h2>
              <p className="text-slate-400 text-sm">
                Are you sure you want to delete{" "}
                <strong className="text-white">{deletingExam.title}</strong>?
              </p>
              {(deletingExam._count?.sessions ?? 0) > 0 && (
                <div className="mt-3 p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-300 text-xs text-left">
                  ⚠️ This exam has {deletingExam._count?.sessions} student session(s).
                  Deleting it will cascade delete all student records and violation logs.
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingExam(null)}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteExam}
                disabled={isDeleting}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-sm font-semibold rounded-xl transition shadow-lg shadow-red-600/20"
              >
                {isDeleting ? "Deleting..." : "Delete Permanently"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
