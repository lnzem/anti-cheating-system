import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950 flex flex-col justify-between">
      {/* Header */}
      <header className="border-b border-slate-800/80 px-6 py-4 flex items-center justify-between backdrop-blur sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <span className="text-3xl">🛡️</span>
          <span className="text-xl font-bold bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
            ExamGuard
          </span>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href="/login"
            className="text-sm font-medium text-slate-300 hover:text-white px-4 py-2 transition"
          >
            Sign In
          </Link>
          <Link
            href="/login"
            className="text-sm font-medium bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg shadow-lg shadow-indigo-500/20 transition"
          >
            Get Started
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-6xl mx-auto px-6 py-16 text-center flex-1 flex flex-col justify-center items-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-semibold uppercase tracking-wider mb-6">
          🔒 Secure Online Proctoring & Anti-Cheat Suite
        </div>

        <h1 className="text-4xl md:text-6xl font-extrabold text-white tracking-tight max-w-4xl leading-tight mb-6">
          Improve Online Exams, <br />
          <span className="bg-gradient-to-r from-indigo-400 via-sky-300 to-emerald-400 bg-clip-text text-transparent">
            Eliminate Cheating & Monitor Behavior.
          </span>
        </h1>

        <p className="text-slate-400 text-lg md:text-xl max-w-2xl mb-10">
          Real-time detection for tab switching, screen capture, keyboard shortcuts, window blur, and devtools. Designed for universities, academies, and remote assessments.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 mb-16">
          <Link
            href="/exams"
            className="px-8 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-xl shadow-lg shadow-indigo-600/25 transition text-base"
          >
            Student Exam Portal →
          </Link>
          <Link
            href="/admin"
            className="px-8 py-3.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-medium rounded-xl transition text-base"
          >
            Admin Proctor Dashboard
          </Link>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left max-w-5xl w-full">
          <div className="bg-slate-800/40 border border-slate-700/60 rounded-2xl p-6 backdrop-blur">
            <div className="text-3xl mb-3">👁️</div>
            <h3 className="text-lg font-semibold text-white mb-2">Tab & Focus Detection</h3>
            <p className="text-slate-400 text-sm">
              Instantly detects when a student unfocuses the exam tab, navigates elsewhere, or minimizes the window.
            </p>
          </div>

          <div className="bg-slate-800/40 border border-slate-700/60 rounded-2xl p-6 backdrop-blur">
            <div className="text-3xl mb-3">🛑</div>
            <h3 className="text-lg font-semibold text-white mb-2">Clipboard & Shortcut Block</h3>
            <p className="text-slate-400 text-sm">
              Prevents copy-pasting, right-click context menus, print-screen captures, and developer console shortcuts.
            </p>
          </div>

          <div className="bg-slate-800/40 border border-slate-700/60 rounded-2xl p-6 backdrop-blur">
            <div className="text-3xl mb-3">📊</div>
            <h3 className="text-lg font-semibold text-white mb-2">Real-Time Proctoring</h3>
            <p className="text-slate-400 text-sm">
              Live admin dashboard with violation logs, automated exam flagging, auto-grading, and student risk analytics.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 px-6 py-6 text-center text-slate-500 text-sm">
        ExamGuard © 2026. Built for secure, integrity-first digital testing.
      </footer>
    </div>
  );
}
