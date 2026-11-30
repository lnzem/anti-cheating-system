"use client";

import { useState, useEffect } from "react";

interface Settings {
  maxViolationsBeforeFlag: number;
  enableTabSwitchDetection: boolean;
  enableCopyPasteDetection: boolean;
  enableRightClickDetection: boolean;
  enableFullscreenRequirement: boolean;
  enableDevToolsDetection: boolean;
  enableKeyboardShortcutDetection: boolean;
  defaultDuration: number;
  defaultPointsPerQuestion: number;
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
  defaultDuration: 30,
  defaultPointsPerQuestion: 1,
  shuffleQuestions: false,
};

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("examguard-settings");
    if (saved) {
      setSettings({ ...defaultSettings, ...JSON.parse(saved) });
    }
  }, []);

  const handleSave = () => {
    localStorage.setItem("examguard-settings", JSON.stringify(settings));
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const toggleSetting = (key: keyof Settings) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Settings</h1>
        <p className="text-slate-400 text-sm">Configure anti-cheat sensitivity and exam defaults</p>
      </div>

      {saved && (
        <div className="bg-green-500/10 border border-green-500/50 text-green-400 px-4 py-3 rounded-lg text-sm">
          ✓ Settings saved successfully
        </div>
      )}

      {/* Anti-Cheat Settings */}
      <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 space-y-5">
        <h2 className="text-white font-semibold text-lg">Anti-Cheat Configuration</h2>

        <div>
          <label className="block text-sm text-slate-300 mb-1">Max Violations Before Auto-Flag</label>
          <input
            type="number"
            value={settings.maxViolationsBeforeFlag}
            onChange={(e) => setSettings({ ...settings, maxViolationsBeforeFlag: Number(e.target.value) })}
            min={1}
            className="w-32 px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="space-y-3">
          {[
            { key: "enableTabSwitchDetection" as const, label: "Tab Switch Detection", desc: "Detect when students switch browser tabs" },
            { key: "enableCopyPasteDetection" as const, label: "Copy/Paste Prevention", desc: "Block and log copy/paste attempts" },
            { key: "enableRightClickDetection" as const, label: "Right-Click Prevention", desc: "Block context menu on exam pages" },
            { key: "enableFullscreenRequirement" as const, label: "Fullscreen Requirement", desc: "Require fullscreen mode during exams" },
            { key: "enableDevToolsDetection" as const, label: "DevTools Detection", desc: "Detect when browser developer tools are opened" },
            { key: "enableKeyboardShortcutDetection" as const, label: "Keyboard Shortcut Blocking", desc: "Block common keyboard shortcuts (Ctrl+C, F12, etc.)" },
          ].map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between p-3 bg-slate-700/30 rounded-lg"
            >
              <div>
                <p className="text-white text-sm font-medium">{item.label}</p>
                <p className="text-slate-500 text-xs">{item.desc}</p>
              </div>
              <button
                onClick={() => toggleSetting(item.key)}
                className={`w-12 h-6 rounded-full transition-colors relative ${
                  settings[item.key] ? "bg-indigo-600" : "bg-slate-600"
                }`}
              >
                <span
                  className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
                    settings[item.key] ? "translate-x-6" : "translate-x-0.5"
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Exam Defaults */}
      <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 space-y-4">
        <h2 className="text-white font-semibold text-lg">Exam Defaults</h2>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-slate-300 mb-1">Default Duration (minutes)</label>
            <input
              type="number"
              value={settings.defaultDuration}
              onChange={(e) => setSettings({ ...settings, defaultDuration: Number(e.target.value) })}
              min={1}
              className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm text-slate-300 mb-1">Default Points Per Question</label>
            <input
              type="number"
              value={settings.defaultPointsPerQuestion}
              onChange={(e) => setSettings({ ...settings, defaultPointsPerQuestion: Number(e.target.value) })}
              min={1}
              className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="flex items-center justify-between p-3 bg-slate-700/30 rounded-lg">
          <div>
            <p className="text-white text-sm font-medium">Shuffle Questions</p>
            <p className="text-slate-500 text-xs">Randomize question order for each student</p>
          </div>
          <button
            onClick={() => toggleSetting("shuffleQuestions")}
            className={`w-12 h-6 rounded-full transition-colors relative ${
              settings.shuffleQuestions ? "bg-indigo-600" : "bg-slate-600"
            }`}
          >
            <span
              className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
                settings.shuffleQuestions ? "translate-x-6" : "translate-x-0.5"
              }`}
            />
          </button>
        </div>
      </div>

      <button
        onClick={handleSave}
        className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors"
      >
        Save Settings
      </button>
    </div>
  );
}
