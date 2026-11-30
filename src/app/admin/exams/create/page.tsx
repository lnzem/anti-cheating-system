"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { v4 as uuidv4 } from "uuid";

interface Question {
  id: string;
  text: string;
  options: string[];
  correctAnswer: number;
  points: number;
}

export default function CreateExamPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [duration, setDuration] = useState(30);
  const [questions, setQuestions] = useState<Question[]>([
    { id: uuidv4(), text: "", options: ["", "", "", ""], correctAnswer: 0, points: 1 },
  ]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const addQuestion = () => {
    setQuestions([
      ...questions,
      { id: uuidv4(), text: "", options: ["", "", "", ""], correctAnswer: 0, points: 1 },
    ]);
  };

  const removeQuestion = (index: number) => {
    if (questions.length <= 1) return;
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const updateQuestion = (index: number, field: keyof Question, value: unknown) => {
    const updated = [...questions];
    updated[index] = {
      ...updated[index],
      [field]: value,
    };
    setQuestions(updated);
  };

  const updateOption = (qIndex: number, oIndex: number, value: string) => {
    const updated = [...questions];
    updated[qIndex].options[oIndex] = value;
    setQuestions(updated);
  };

  const moveQuestion = (index: number, direction: "up" | "down") => {
    const newIndex = direction === "up" ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= questions.length) return;
    const updated = [...questions];
    [updated[index], updated[newIndex]] = [updated[newIndex], updated[index]];
    setQuestions(updated);
  };

  const handleSave = async () => {
    setError("");
    if (!title.trim() || !description.trim()) {
      setError("Title and description are required");
      return;
    }
    for (const q of questions) {
      if (!q.text.trim()) { setError("All questions must have text"); return; }
      if (q.options.some((o) => !o.trim())) { setError("All options must be filled"); return; }
    }

    setSaving(true);
    try {
      const res = await fetch("/api/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, duration, questions }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create exam");
      }
      router.push("/admin/exams");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Create New Exam</h1>
        <p className="text-slate-400 text-sm">Build your exam with multiple-choice questions</p>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Exam details */}
      <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 space-y-4">
        <h2 className="text-white font-semibold">Exam Details</h2>
        <div>
          <label className="block text-sm text-slate-300 mb-1">Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="e.g. Mathematics Final Exam"
          />
        </div>
        <div>
          <label className="block text-sm text-slate-300 mb-1">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="Describe the exam..."
          />
        </div>
        <div>
          <label className="block text-sm text-slate-300 mb-1">Duration (minutes)</label>
          <input
            type="number"
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            min={1}
            className="w-32 px-4 py-2.5 bg-slate-700/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Questions */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-white font-semibold">Questions ({questions.length})</h2>
          <button
            onClick={addQuestion}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm rounded-lg transition-colors"
          >
            + Add Question
          </button>
        </div>

        {questions.map((q, qi) => (
          <div key={q.id} className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-indigo-400 text-sm font-medium">Question {qi + 1}</span>
              <div className="flex items-center gap-2">
                <button onClick={() => moveQuestion(qi, "up")} disabled={qi === 0} className="text-slate-400 hover:text-white disabled:opacity-30 text-sm">↑</button>
                <button onClick={() => moveQuestion(qi, "down")} disabled={qi === questions.length - 1} className="text-slate-400 hover:text-white disabled:opacity-30 text-sm">↓</button>
                <button onClick={() => removeQuestion(qi)} className="text-red-400 hover:text-red-300 text-sm ml-2">Remove</button>
              </div>
            </div>

            <input
              type="text"
              value={q.text}
              onChange={(e) => updateQuestion(qi, "text", e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 mb-4"
              placeholder="Question text..."
            />

            <div className="space-y-2 mb-4">
              {q.options.map((opt, oi) => (
                <div key={oi} className="flex items-center gap-3">
                  <button
                    onClick={() => updateQuestion(qi, "correctAnswer", oi)}
                    className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-xs flex-shrink-0 transition-colors ${
                      q.correctAnswer === oi
                        ? "border-green-500 bg-green-500 text-white"
                        : "border-slate-500 text-slate-400 hover:border-slate-400"
                    }`}
                  >
                    {String.fromCharCode(65 + oi)}
                  </button>
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => updateOption(qi, oi, e.target.value)}
                    className="flex-1 px-3 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                    placeholder={`Option ${String.fromCharCode(65 + oi)}`}
                  />
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <label className="text-sm text-slate-400">Points:</label>
              <input
                type="number"
                value={q.points}
                onChange={(e) => updateQuestion(qi, "points", Number(e.target.value))}
                min={1}
                className="w-20 px-3 py-1.5 bg-slate-700/50 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-4">
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium rounded-lg transition-colors"
        >
          {saving ? "Saving..." : "Create Exam"}
        </button>
        <button
          onClick={() => router.push("/admin/exams")}
          className="px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
