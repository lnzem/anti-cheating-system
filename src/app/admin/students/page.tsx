"use client";

import { useEffect, useState } from "react";

interface StudentStat {
  id: string;
  name: string;
  email: string;
  examsTaken: number;
  totalViolations: number;
  averageScore: number;
}

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/admin/stats")
      .then((r) => r.json())
      .then((data) => setStudents(data.studentStats || []))
      .finally(() => setLoading(false));
  }, []);

  const filtered = students.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Students</h1>
        <p className="text-slate-400 text-sm">View all registered students and their exam activity</p>
      </div>

      <div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or email..."
          className="w-full max-w-md px-4 py-2.5 bg-slate-800/50 border border-slate-700 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {loading ? (
        <div className="bg-slate-800/50 rounded-xl p-8 animate-pulse">
          <div className="h-8 bg-slate-700 rounded w-1/4 mb-4"></div>
          <div className="h-4 bg-slate-700 rounded w-full mb-2"></div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-slate-800/50 border border-slate-700 rounded-xl">
          <span className="text-5xl mb-4 block">👥</span>
          <h2 className="text-xl text-white mb-2">No Students Found</h2>
          <p className="text-slate-400">
            {search ? "No students match your search" : "No students have registered yet"}
          </p>
        </div>
      ) : (
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="text-slate-400 text-xs uppercase border-b border-slate-700">
                <th className="text-left p-4">Student</th>
                <th className="text-left p-4">Exams Taken</th>
                <th className="text-left p-4">Average Score</th>
                <th className="text-left p-4">Violations</th>
                <th className="text-left p-4">Risk Level</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((student) => (
                <tr key={student.id} className="border-b border-slate-800 hover:bg-slate-800/30">
                  <td className="p-4">
                    <p className="text-white font-medium">{student.name}</p>
                    <p className="text-slate-500 text-xs">{student.email}</p>
                  </td>
                  <td className="p-4 text-slate-300">{student.examsTaken}</td>
                  <td className="p-4">
                    <span className={student.averageScore >= 50 ? "text-green-400" : "text-red-400"}>
                      {student.averageScore.toFixed(1)}%
                    </span>
                  </td>
                  <td className="p-4">
                    <span className={`font-medium ${
                      student.totalViolations > 5 ? "text-red-400" : student.totalViolations > 0 ? "text-amber-400" : "text-green-400"
                    }`}>
                      {student.totalViolations}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      student.totalViolations > 5
                        ? "bg-red-500/10 text-red-400"
                        : student.totalViolations > 0
                        ? "bg-amber-500/10 text-amber-400"
                        : "bg-green-500/10 text-green-400"
                    }`}>
                      {student.totalViolations > 5 ? "High" : student.totalViolations > 0 ? "Medium" : "Low"}
                    </span>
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
