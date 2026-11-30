"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface Exam {
  id: string;
  title: string;
  description: string;
  duration: number;
  questions: unknown[];
  isActive: boolean;
  createdAt: string;
  _count?: { sessions: number };
}

export default function AdminExamsPage() {
  const router = useRouter();
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchExams = () => {
    fetch("/api/exams")
      .then((r) => r.json())
      .then((data) => setExams(Array.isArray(data) ? data : []))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchExams(); }, []);

  const toggleActive = async (id: string, isActive: boolean) => {
    await fetch(`/api/exams/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !isActive }),
    });
    fetchExams();
  };

  const deleteExam = async (id: string) => {
    if (!confirm("Are you sure you want to delete this exam?")) return;
    await fetch(`/api/exams/${id}`, { method: "DELETE" });
    fetchExams();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Exam Management</h1>
          <p className="text-slate-400 text-sm">Create and manage exams</p>
        </div>
        <button
          onClick={() => router.push("/admin/exams/create")}
          className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors"
        >
          + Create Exam
        </button>
      </div>

      {loading ? (
        <div className="bg-slate-800/50 rounded-xl p-8 animate-pulse">
          <div className="h-8 bg-slate-700 rounded w-1/3 mb-4"></div>
          <div className="h-4 bg-slate-700 rounded w-full mb-2"></div>
          <div className="h-4 bg-slate-700 rounded w-2/3"></div>
        </div>
      ) : exams.length === 0 ? (
        <div className="text-center py-16 bg-slate-800/50 border border-slate-700 rounded-xl">
          <span className="text-5xl mb-4 block">📝</span>
          <h2 className="text-xl text-white mb-2">No Exams Yet</h2>
          <p className="text-slate-400 mb-4">Create your first exam to get started.</p>
          <button
            onClick={() => router.push("/admin/exams/create")}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm rounded-lg transition-colors"
          >
            Create Exam
          </button>
        </div>
      ) : (
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="text-slate-400 text-xs uppercase border-b border-slate-700">
                <th className="text-left p-4">Title</th>
                <th className="text-left p-4">Questions</th>
                <th className="text-left p-4">Duration</th>
                <th className="text-left p-4">Sessions</th>
                <th className="text-left p-4">Status</th>
                <th className="text-left p-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {exams.map((exam) => (
                <tr key={exam.id} className="border-b border-slate-800 hover:bg-slate-800/30">
                  <td className="p-4">
                    <p className="text-white font-medium">{exam.title}</p>
                    <p className="text-slate-500 text-xs truncate max-w-[200px]">{exam.description}</p>
                  </td>
                  <td className="p-4 text-slate-300">{exam.questions.length}</td>
                  <td className="p-4 text-slate-300">{exam.duration} min</td>
                  <td className="p-4 text-slate-300">{exam._count?.sessions || 0}</td>
                  <td className="p-4">
                    <button
                      onClick={() => toggleActive(exam.id, exam.isActive)}
                      className={`text-xs px-2 py-1 rounded-full ${
                        exam.isActive
                          ? "bg-green-500/10 text-green-400"
                          : "bg-slate-500/10 text-slate-400"
                      }`}
                    >
                      {exam.isActive ? "Active" : "Inactive"}
                    </button>
                  </td>
                  <td className="p-4">
                    <div className="flex gap-2">
                      <button
                        onClick={() => deleteExam(exam.id)}
                        className="text-red-400 hover:text-red-300 text-sm transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
