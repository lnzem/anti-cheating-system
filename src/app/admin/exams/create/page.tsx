"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  FileQuestion,
  HelpCircle,
  MoveDown,
  MoveUp,
  Plus,
  Save,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { v4 as uuidv4 } from "uuid";

interface Question {
  id: string;
  text: string;
  options: string[];
  correctAnswer: number;
  points: number;
}

const SAMPLE_QUESTIONS: Question[] = [
  {
    id: "sample-1",
    text: "Which layer of the OSI model is responsible for end-to-end communication and flow control?",
    options: ["Network Layer", "Transport Layer", "Data Link Layer", "Session Layer"],
    correctAnswer: 1,
    points: 10,
  },
  {
    id: "sample-2",
    text: "What is the worst-case time complexity of standard QuickSort with poor pivot selection?",
    options: ["O(n log n)", "O(n)", "O(n²)", "O(log n)"],
    correctAnswer: 2,
    points: 10,
  },
  {
    id: "sample-3",
    text: "Which principle states that a security system should be designed to require the minimum privileges necessary?",
    options: [
      "Principle of Least Privilege",
      "Defense in Depth",
      "Fail-Safe Defaults",
      "Complete Mediation",
    ],
    correctAnswer: 0,
    points: 10,
  },
];

export default function CreateExamPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [duration, setDuration] = useState(30);
  const [isActive, setIsActive] = useState(true);
  const [questions, setQuestions] = useState<Question[]>([
    {
      id: uuidv4(),
      text: "",
      options: ["", "", "", ""],
      correctAnswer: 0,
      points: 10,
    },
  ]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const totalPoints = useMemo(() => {
    return questions.reduce((sum, q) => sum + (Number(q.points) || 0), 0);
  }, [questions]);

  const addQuestion = (type: "mcq" | "boolean" = "mcq") => {
    if (type === "boolean") {
      setQuestions((prev) => [
        ...prev,
        {
          id: uuidv4(),
          text: "",
          options: ["True", "False"],
          correctAnswer: 0,
          points: 5,
        },
      ]);
    } else {
      setQuestions((prev) => [
        ...prev,
        {
          id: uuidv4(),
          text: "",
          options: ["", "", "", ""],
          correctAnswer: 0,
          points: 10,
        },
      ]);
    }
  };

  const addSampleQuestions = () => {
    setQuestions((prev) => [
      ...prev,
      ...SAMPLE_QUESTIONS.map((q) => ({ ...q, id: uuidv4() })),
    ]);
  };

  const removeQuestion = (index: number) => {
    if (questions.length <= 1) return;
    setQuestions((prev) => prev.filter((_, i) => i !== index));
  };

  const duplicateQuestion = (index: number) => {
    const target = questions[index];
    const copy: Question = {
      ...target,
      id: uuidv4(),
      text: `${target.text} (Copy)`,
      options: [...target.options],
    };
    const updated = [...questions];
    updated.splice(index + 1, 0, copy);
    setQuestions(updated);
  };

  const moveQuestion = (index: number, direction: "up" | "down") => {
    const newIndex = direction === "up" ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= questions.length) return;
    const updated = [...questions];
    [updated[index], updated[newIndex]] = [updated[newIndex], updated[index]];
    setQuestions(updated);
  };

  const updateQuestion = (index: number, field: keyof Question, value: unknown) => {
    const updated = [...questions];
    updated[index] = { ...updated[index], [field]: value };
    setQuestions(updated);
  };

  const updateOption = (qIndex: number, oIndex: number, value: string) => {
    const updated = [...questions];
    const newOptions = [...updated[qIndex].options];
    newOptions[oIndex] = value;
    updated[qIndex].options = newOptions;
    setQuestions(updated);
  };

  const addOptionToQuestion = (qIndex: number) => {
    const updated = [...questions];
    if (updated[qIndex].options.length >= 6) return;
    updated[qIndex].options.push("");
    setQuestions(updated);
  };

  const removeOptionFromQuestion = (qIndex: number, oIndex: number) => {
    const updated = [...questions];
    if (updated[qIndex].options.length <= 2) return;
    updated[qIndex].options.splice(oIndex, 1);
    if (updated[qIndex].correctAnswer >= updated[qIndex].options.length) {
      updated[qIndex].correctAnswer = updated[qIndex].options.length - 1;
    }
    setQuestions(updated);
  };

  const handleSave = async () => {
    setError(null);

    if (!title.trim()) {
      setError("Exam title is required");
      return;
    }
    if (!description.trim()) {
      setError("Exam description is required");
      return;
    }
    if (!duration || duration <= 0) {
      setError("Please set a valid positive duration in minutes");
      return;
    }
    if (questions.length === 0) {
      setError("Please include at least one question in the exam");
      return;
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.text.trim()) {
        setError(`Question #${i + 1} is missing question text`);
        return;
      }
      if (q.options.some((o) => !o.trim())) {
        setError(`Question #${i + 1} has blank answer options`);
        return;
      }
    }

    setSaving(true);
    try {
      const res = await fetch("/api/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          duration: Number(duration),
          questions,
          isActive,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to create exam");
      }

      router.push("/admin/exams");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong creating exam");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/exams"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Exams Management
          </Link>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Create New Assessment
          </h1>
          <p className="text-slate-400 text-sm mt-0.5">
            Configure proctoring rules, duration, and question items.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium rounded-xl border border-slate-700 transition"
          >
            <Eye className="w-4 h-4 text-indigo-400" />
            Preview
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-semibold rounded-xl shadow-lg shadow-indigo-600/20 transition"
          >
            <Save className="w-4 h-4" />
            {saving ? "Publishing..." : "Publish Exam"}
          </button>
        </div>
      </div>

      {/* Error alert */}
      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-500/10 border border-red-500/40 rounded-xl text-red-300 text-sm animate-in fade-in">
          <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
          <span className="flex-1">{error}</span>
          <button
            onClick={() => setError(null)}
            className="text-red-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Basic Info & Configuration Card */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-sm">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <span className="w-6 h-6 rounded-lg bg-indigo-500/15 text-indigo-400 flex items-center justify-center text-xs font-bold">
            1
          </span>
          Exam Information & Timing
        </h2>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Exam Title <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Distributed Systems & Network Architecture"
              className="w-full px-4 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Description & Instructions <span className="text-red-400">*</span>
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide a brief overview for students before they begin..."
              className="w-full px-4 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Duration (Minutes)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  value={duration}
                  onChange={(e) => setDuration(Math.max(1, Number(e.target.value)))}
                  className="w-28 px-3.5 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <div className="flex items-center gap-1">
                  {[15, 30, 45, 60].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setDuration(mins)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition ${
                        duration === mins
                          ? "bg-indigo-600 border-indigo-500 text-white"
                          : "bg-slate-800 border-slate-700 text-slate-400 hover:text-white"
                      }`}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Visibility Status
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsActive(!isActive)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition ${
                    isActive
                      ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                      : "bg-slate-800 border-slate-700 text-slate-400"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isActive ? "bg-emerald-400 animate-pulse" : "bg-slate-500"
                    }`}
                  />
                  {isActive ? "Active (Visible Immediately)" : "Draft (Hidden)"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Summary KPI Bar */}
      <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 text-xs font-medium text-slate-300">
        <div className="flex items-center gap-6">
          <span className="flex items-center gap-2">
            <FileQuestion className="w-4 h-4 text-indigo-400" />
            <strong className="text-white text-sm">{questions.length}</strong> Questions
          </span>
          <span className="flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-400" />
            <strong className="text-white text-sm">{totalPoints}</strong> Total Points
          </span>
          <span className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-sky-400" />
            <strong className="text-white text-sm">
              {questions.length > 0 ? (duration / questions.length).toFixed(1) : 0}
            </strong>{" "}
            min/question
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={addSampleQuestions}
            className="flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 transition px-2.5 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20"
          >
            <Sparkles className="w-3.5 h-3.5" />
            + Load 3 CS Templates
          </button>
        </div>
      </div>

      {/* Question Builder List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-indigo-500/15 text-indigo-400 flex items-center justify-center text-xs font-bold">
              2
            </span>
            Questions ({questions.length})
          </h2>
        </div>

        {questions.map((q, qIndex) => {
          return (
            <div
              key={q.id}
              className="bg-slate-900/80 border border-slate-800 hover:border-slate-700/80 rounded-2xl p-6 space-y-4 shadow-sm transition"
            >
              {/* Question Card Header */}
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="px-2.5 py-1 rounded-lg bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 text-xs font-bold">
                    Q{qIndex + 1}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <label className="text-xs text-slate-400 font-medium">
                      Points:
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={q.points}
                      onChange={(e) =>
                        updateQuestion(
                          qIndex,
                          "points",
                          Math.max(1, Number(e.target.value))
                        )
                      }
                      className="w-16 px-2 py-1 bg-slate-800 border border-slate-700 rounded-lg text-white text-xs font-semibold text-center focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveQuestion(qIndex, "up")}
                    disabled={qIndex === 0}
                    title="Move Question Up"
                    className="p-1.5 text-slate-400 hover:text-white disabled:opacity-30 rounded-lg hover:bg-slate-800 transition"
                  >
                    <MoveUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveQuestion(qIndex, "down")}
                    disabled={qIndex === questions.length - 1}
                    title="Move Question Down"
                    className="p-1.5 text-slate-400 hover:text-white disabled:opacity-30 rounded-lg hover:bg-slate-800 transition"
                  >
                    <MoveDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateQuestion(qIndex)}
                    title="Duplicate Question"
                    className="p-1.5 text-slate-400 hover:text-sky-300 rounded-lg hover:bg-slate-800 transition"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeQuestion(qIndex)}
                    disabled={questions.length <= 1}
                    title="Delete Question"
                    className="p-1.5 text-slate-400 hover:text-red-400 disabled:opacity-30 rounded-lg hover:bg-red-500/10 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Question Text */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Question Text
                </label>
                <textarea
                  rows={2}
                  value={q.text}
                  onChange={(e) =>
                    updateQuestion(qIndex, "text", e.target.value)
                  }
                  placeholder={`Enter question #${qIndex + 1}...`}
                  className="w-full px-4 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Options */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Answer Options (Select correct answer on left)
                  </label>
                  {q.options.length < 6 && (
                    <button
                      type="button"
                      onClick={() => addOptionToQuestion(qIndex)}
                      className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
                    >
                      + Add Option
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {q.options.map((opt, oIndex) => {
                    const isCorrect = q.correctAnswer === oIndex;
                    const letter = String.fromCharCode(65 + oIndex); // A, B, C, D...

                    return (
                      <div
                        key={oIndex}
                        className={`flex items-center gap-3 p-2.5 rounded-xl border transition ${
                          isCorrect
                            ? "bg-emerald-500/10 border-emerald-500/40"
                            : "bg-slate-800/50 border-slate-700/60"
                        }`}
                      >
                        {/* Radio for correct answer */}
                        <button
                          type="button"
                          onClick={() =>
                            updateQuestion(qIndex, "correctAnswer", oIndex)
                          }
                          className={`w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center transition shrink-0 ${
                            isCorrect
                              ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/20"
                              : "bg-slate-700 text-slate-400 hover:bg-slate-600 hover:text-white"
                          }`}
                          title={
                            isCorrect
                              ? "Marked as Correct Answer"
                              : "Click to set as Correct Answer"
                          }
                        >
                          {isCorrect ? <Check className="w-4 h-4" /> : letter}
                        </button>

                        <input
                          type="text"
                          value={opt}
                          onChange={(e) =>
                            updateOption(qIndex, oIndex, e.target.value)
                          }
                          placeholder={`Option ${letter}...`}
                          className="flex-1 bg-transparent border-0 text-white placeholder-slate-500 text-sm focus:outline-none"
                        />

                        {isCorrect && (
                          <span className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/20 shrink-0">
                            Correct
                          </span>
                        )}

                        {q.options.length > 2 && (
                          <button
                            type="button"
                            onClick={() =>
                              removeOptionFromQuestion(qIndex, oIndex)
                            }
                            className="p-1 text-slate-500 hover:text-red-400 transition"
                            title="Remove this option"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Question Actions */}
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => addQuestion("mcq")}
          className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-white font-medium text-sm rounded-xl border border-slate-700 flex items-center justify-center gap-2 transition"
        >
          <Plus className="w-4 h-4 text-indigo-400" />
          Add Multiple Choice (4 Options)
        </button>

        <button
          type="button"
          onClick={() => addQuestion("boolean")}
          className="py-3 px-5 bg-slate-800 hover:bg-slate-700 text-white font-medium text-sm rounded-xl border border-slate-700 flex items-center justify-center gap-2 transition"
        >
          <Plus className="w-4 h-4 text-emerald-400" />
          Add True / False
        </button>
      </div>

      {/* Sticky Bottom Actions Bar */}
      <div className="sticky bottom-4 z-20 bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl p-4 flex items-center justify-between shadow-2xl">
        <div className="text-xs text-slate-400">
          <strong className="text-white">{questions.length}</strong> questions •{" "}
          <strong className="text-white">{totalPoints}</strong> total points •{" "}
          <strong className="text-white">{duration}</strong> min duration
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/exams"
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium rounded-xl transition"
          >
            Cancel
          </Link>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-semibold rounded-xl shadow-lg shadow-indigo-600/20 transition"
          >
            {saving ? "Publishing..." : "Publish Exam"}
          </button>
        </div>
      </div>

      {/* Live Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-900/90">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Eye className="w-4 h-4 text-indigo-400" />
                  Student Preview Mode
                </h3>
                <p className="text-slate-400 text-xs">
                  This is how students will view the questions during the proctored test.
                </p>
              </div>
              <button
                onClick={() => setPreviewOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              <div className="p-4 bg-slate-800/60 border border-slate-700/60 rounded-xl">
                <h4 className="text-white font-bold text-base mb-1">
                  {title || "Untitled Assessment"}
                </h4>
                <p className="text-slate-400 text-xs">
                  {description || "No description provided."}
                </p>
                <div className="flex items-center gap-3 mt-3 text-xs text-slate-300 font-medium">
                  <span className="bg-slate-700/50 px-2.5 py-1 rounded-lg">
                    {duration} Minutes
                  </span>
                  <span className="bg-slate-700/50 px-2.5 py-1 rounded-lg">
                    {questions.length} Questions
                  </span>
                  <span className="bg-slate-700/50 px-2.5 py-1 rounded-lg">
                    {totalPoints} Total Points
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                {questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="p-4 bg-slate-800/40 border border-slate-700/50 rounded-xl space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-white text-sm font-semibold">
                        <span className="text-indigo-400 mr-1.5">Q{idx + 1}.</span>
                        {q.text || "Empty question..."}
                      </p>
                      <span className="text-xs text-slate-400 shrink-0 font-medium">
                        {q.points} pts
                      </span>
                    </div>

                    <div className="space-y-1.5 pl-2">
                      {q.options.map((opt, oIdx) => (
                        <div
                          key={oIdx}
                          className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-800/60 border border-slate-700/50 text-slate-200 text-xs"
                        >
                          <span className="w-5 h-5 rounded-md bg-slate-700 text-slate-300 font-bold flex items-center justify-center text-[10px]">
                            {String.fromCharCode(65 + oIdx)}
                          </span>
                          <span>{opt || `Option ${oIdx + 1}`}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 border-t border-slate-800 bg-slate-900/90 flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs rounded-xl transition"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
