"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  Info,
  Maximize2,
  RefreshCw,
  RotateCcw,
  Save,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  X,
} from "lucide-react";

interface Settings {
  maxViolationsBeforeFlag: number;
  enableTabSwitchDetection: boolean;
  enableCopyPasteDetection: boolean;
  enableRightClickDetection: boolean;
  enableFullscreenRequirement: boolean;
  enableDevToolsDetection: boolean;
  enableKeyboardShortcutDetection: boolean;
  enableWatermark: boolean;
  enableScreenFlash: boolean;
  defaultDuration: number;
  defaultPointsPerQuestion: number;
  passingScoreThreshold: number;
  shuffleQuestions: boolean;
}

const defaultSettings: Settings = {
  maxViolationsBeforeFlag: 5,
  enableTabSwitchDetection: true,
  enableCopyPasteDetection: true,
  enableRightClickDetection: true,
  enableFullscreenRequirement: true,
  enableDevToolsDetection: true,
  enableKeyboardShortcutDetection: true,
  enableWatermark: true,
  enableScreenFlash: true,
  defaultDuration: 30,
  defaultPointsPerQuestion: 10,
  passingScoreThreshold: 50,
  shuffleQuestions: false,
};

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Sandbox testing state
  const [sandboxLogs, setSandboxLogs] = useState<string[]>([]);
  const [sandboxFlashed, setSandboxFlashed] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("examguard-settings");
      if (saved) {
        setSettings({ ...defaultSettings, ...JSON.parse(saved) });
      }
    } catch {}
  }, []);

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const handleSave = () => {
    try {
      localStorage.setItem("examguard-settings", JSON.stringify(settings));
      showToast("success", "System settings saved successfully");
    } catch {
      showToast("error", "Failed to save settings to browser storage");
    }
  };

  const resetDefaults = () => {
    setSettings(defaultSettings);
    localStorage.removeItem("examguard-settings");
    showToast("success", "Settings restored to factory defaults");
  };

  const toggleSetting = (key: keyof Settings) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Sandbox trigger helper
  const triggerSandboxViolation = (name: string) => {
    setSandboxLogs((prev) => [
      `[${new Date().toLocaleTimeString()}] Violation Detected: ${name}`,
      ...prev.slice(0, 9),
    ]);
    setSandboxFlashed(true);
    setTimeout(() => setSandboxFlashed(false), 800);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Toast */}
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
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            System & Anti-Cheat Settings
          </h1>
          <p className="text-slate-400 text-sm mt-0.5">
            Configure proctoring sensitivity, auto-flagging rules, and assessment defaults.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetDefaults}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl border border-slate-700 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Defaults
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-indigo-600/20 transition"
          >
            <Save className="w-3.5 h-3.5" />
            Save Changes
          </button>
        </div>
      </div>

      {/* Anti-Cheat Sensitivity Configuration */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-6 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-indigo-400" />
              Proctoring Triggers & Detection Rules
            </h2>
            <p className="text-slate-400 text-xs mt-0.5">
              Control which browser and hardware events are tracked as cheating violations.
            </p>
          </div>
        </div>

        {/* Auto Flag Threshold Slider */}
        <div className="bg-slate-800/40 p-4 rounded-xl border border-slate-700/60 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-semibold text-white block">
                Auto-Flag Violation Threshold
              </label>
              <p className="text-xs text-slate-400">
                Number of detected violations required before a student session is marked FLAGGED.
              </p>
            </div>
            <span className="text-lg font-extrabold text-indigo-400 px-3 py-1 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
              {settings.maxViolationsBeforeFlag}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <input
              type="range"
              min={1}
              max={15}
              value={settings.maxViolationsBeforeFlag}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  maxViolationsBeforeFlag: Number(e.target.value),
                })
              }
              className="flex-1 accent-indigo-500 cursor-pointer"
            />
            <div className="flex items-center gap-1 text-xs text-slate-400">
              <span>Strict (1)</span>
              <span>•</span>
              <span>Moderate (5)</span>
              <span>•</span>
              <span>Lenient (15)</span>
            </div>
          </div>
        </div>

        {/* Feature Toggles */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            {
              key: "enableTabSwitchDetection" as const,
              label: "Tab Switch & Window Blur",
              desc: "Logs when students change tabs, minimize window, or click outside.",
              icon: Eye,
            },
            {
              key: "enableCopyPasteDetection" as const,
              label: "Clipboard Protection",
              desc: "Prevents and logs Copy, Cut, and Paste events inside exam.",
              icon: AlertTriangle,
            },
            {
              key: "enableRightClickDetection" as const,
              label: "Right-Click Context Menu",
              desc: "Disables browser context menus to prevent inspect element or saving.",
              icon: ShieldCheck,
            },
            {
              key: "enableFullscreenRequirement" as const,
              label: "Fullscreen Enforcement",
              desc: "Requires student to enter fullscreen; logs when exited.",
              icon: Maximize2,
            },
            {
              key: "enableDevToolsDetection" as const,
              label: "DevTools Detection",
              desc: "Continuously checks window dimensions for open inspector panels.",
              icon: Terminal,
            },
            {
              key: "enableKeyboardShortcutDetection" as const,
              label: "Keyboard Shortcut Blocking",
              desc: "Intercepts Alt+Tab, F12, PrintScreen, Ctrl+C/V/P shortcuts.",
              icon: ShieldAlert,
            },
          ].map((item) => {
            const Icon = item.icon;
            const enabled = settings[item.key];
            return (
              <div
                key={item.key}
                onClick={() => toggleSetting(item.key)}
                className={`p-3.5 rounded-xl border flex items-center justify-between cursor-pointer transition select-none ${
                  enabled
                    ? "bg-slate-800/80 border-indigo-500/30 hover:border-indigo-500/60"
                    : "bg-slate-800/30 border-slate-800 hover:border-slate-700"
                }`}
              >
                <div className="flex items-start gap-3 pr-2">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                      enabled
                        ? "bg-indigo-500/20 text-indigo-300"
                        : "bg-slate-800 text-slate-500"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-white text-xs font-semibold">{item.label}</p>
                    <p className="text-slate-400 text-[11px] leading-relaxed mt-0.5">
                      {item.desc}
                    </p>
                  </div>
                </div>

                <div
                  className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors shrink-0 ${
                    enabled ? "bg-indigo-600 justify-end" : "bg-slate-700 justify-start"
                  }`}
                >
                  <div className="bg-white w-4 h-4 rounded-full shadow-md" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Visual Deterrents & Policies */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-sm">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-indigo-400" />
          Visual Deterrents & Watermarking
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div
            onClick={() => toggleSetting("enableScreenFlash")}
            className={`p-4 rounded-xl border flex items-center justify-between cursor-pointer transition ${
              settings.enableScreenFlash
                ? "bg-slate-800/80 border-indigo-500/30"
                : "bg-slate-800/30 border-slate-800"
            }`}
          >
            <div>
              <p className="text-white text-xs font-semibold">
                Red Perimeter Flash
              </p>
              <p className="text-slate-400 text-[11px] mt-0.5">
                Flashes a glowing red border on the student screen when a violation occurs.
              </p>
            </div>
            <div
              className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors shrink-0 ml-3 ${
                settings.enableScreenFlash
                  ? "bg-indigo-600 justify-end"
                  : "bg-slate-700 justify-start"
              }`}
            >
              <div className="bg-white w-4 h-4 rounded-full shadow-md" />
            </div>
          </div>

          <div
            onClick={() => toggleSetting("enableWatermark")}
            className={`p-4 rounded-xl border flex items-center justify-between cursor-pointer transition ${
              settings.enableWatermark
                ? "bg-slate-800/80 border-indigo-500/30"
                : "bg-slate-800/30 border-slate-800"
            }`}
          >
            <div>
              <p className="text-white text-xs font-semibold">
                Identity Screen Watermark
              </p>
              <p className="text-slate-400 text-[11px] mt-0.5">
                Displays diagonal translucent student info overlay to deter camera photography.
              </p>
            </div>
            <div
              className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors shrink-0 ml-3 ${
                settings.enableWatermark
                  ? "bg-indigo-600 justify-end"
                  : "bg-slate-700 justify-start"
              }`}
            >
              <div className="bg-white w-4 h-4 rounded-full shadow-md" />
            </div>
          </div>
        </div>
      </div>

      {/* Assessment Default Policies */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-sm">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <Award className="w-5 h-5 text-indigo-400" />
          Default Assessment Values
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Default Duration (Min)
            </label>
            <input
              type="number"
              min={5}
              value={settings.defaultDuration}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  defaultDuration: Number(e.target.value),
                })
              }
              className="w-full px-3.5 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Default Points / Question
            </label>
            <input
              type="number"
              min={1}
              value={settings.defaultPointsPerQuestion}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  defaultPointsPerQuestion: Number(e.target.value),
                })
              }
              className="w-full px-3.5 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Passing Score (%)
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={settings.passingScoreThreshold}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  passingScoreThreshold: Number(e.target.value),
                })
              }
              className="w-full px-3.5 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* Interactive Anti-Cheat Testing Sandbox */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-sm relative overflow-hidden">
        {sandboxFlashed && (
          <div className="absolute inset-0 pointer-events-none z-10 border-4 border-red-500 animate-pulse bg-red-500/10" />
        )}

        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Terminal className="w-5 h-5 text-indigo-400" />
              Interactive Anti-Cheat Tester Sandbox
            </h2>
            <p className="text-slate-400 text-xs mt-0.5">
              Simulate actions to test violation detection and perimeter screen flashing right here.
            </p>
          </div>
          {sandboxLogs.length > 0 && (
            <button
              onClick={() => setSandboxLogs([])}
              className="text-xs text-slate-400 hover:text-white"
            >
              Clear Log
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => triggerSandboxViolation("Tab Switch / Window Blur")}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition text-center"
          >
            Simulate Tab Switch
          </button>
          <button
            type="button"
            onClick={() => triggerSandboxViolation("Clipboard Copy/Paste (Ctrl+C)")}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition text-center"
          >
            Simulate Copy/Paste
          </button>
          <button
            type="button"
            onClick={() => triggerSandboxViolation("Right-Click Context Menu")}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition text-center"
          >
            Simulate Right Click
          </button>
          <button
            type="button"
            onClick={() => triggerSandboxViolation("Restricted Key F12 / DevTools")}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition text-center"
          >
            Simulate F12 Shortcut
          </button>
        </div>

        {/* Live sandbox log feed */}
        <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 font-mono text-xs max-h-36 overflow-y-auto space-y-1">
          {sandboxLogs.length === 0 ? (
            <p className="text-slate-600 italic">
              Click any simulator button above to preview violation triggers and screen flashing.
            </p>
          ) : (
            sandboxLogs.map((log, i) => (
              <p
                key={i}
                className={
                  i === 0
                    ? "text-red-400 font-semibold"
                    : "text-slate-400"
                }
              >
                {log}
              </p>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
