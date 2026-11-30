"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ViolationLog, ViolationType } from "@/lib/types";

export interface UseAntiCheatOptions {
  sessionId: string;
  enabled?: boolean;
}

export interface UseAntiCheatReturn {
  violations: ViolationLog[];
  violationCount: number;
  isFullscreen: boolean;
  requestFullscreen: () => Promise<boolean>;
}

const DEBOUNCE_WINDOW_MS = 2000;
const DEVTOOLS_THRESHOLD_PX = 160;
const DEVTOOLS_POLL_INTERVAL_MS = 3000;

/**
 * Standalone helper to request browser fullscreen mode.
 */
export async function enterFullscreen(): Promise<boolean> {
  if (typeof document === "undefined") return false;
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
    }
    return true;
  } catch {
    console.warn("Fullscreen request denied");
    return false;
  }
}

export function useAntiCheat(
  sessionIdOrOptions: string | UseAntiCheatOptions
): UseAntiCheatReturn {
  const sessionId =
    typeof sessionIdOrOptions === "string"
      ? sessionIdOrOptions
      : sessionIdOrOptions.sessionId;
  const enabled =
    typeof sessionIdOrOptions === "string"
      ? true
      : (sessionIdOrOptions.enabled ?? true);

  const [violations, setViolations] = useState<ViolationLog[]>([]);
  const [violationCount, setViolationCount] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const lastViolationByType = useRef<Map<string, number>>(new Map());
  const flashTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevFullscreenRef = useRef<boolean>(false);

  const triggerViolationFlash = useCallback(() => {
    if (typeof document === "undefined") return;
    document.body.classList.add("violation-flash");
    if (flashTimeoutRef.current) {
      clearTimeout(flashTimeoutRef.current);
    }
    flashTimeoutRef.current = setTimeout(() => {
      document.body.classList.remove("violation-flash");
      flashTimeoutRef.current = null;
    }, 1000);
  }, []);

  const reportViolation = useCallback(
    async (
      type: ViolationType,
      description: string,
      metadata?: Record<string, unknown>
    ) => {
      if (!sessionId) return;

      const now = Date.now();
      const lastTime = lastViolationByType.current.get(type) ?? 0;
      if (now - lastTime < DEBOUNCE_WINDOW_MS) {
        return;
      }
      lastViolationByType.current.set(type, now);

      triggerViolationFlash();

      try {
        const res = await fetch(`/api/sessions/${sessionId}/violations`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type, description, metadata }),
        });

        if (res.ok) {
          const violation: ViolationLog = await res.json();
          setViolations((prev) => [...prev, violation]);
          setViolationCount((prev) => prev + 1);
        }
      } catch (err) {
        console.error("Failed to report violation:", err);
      }
    },
    [sessionId, triggerViolationFlash]
  );

  const requestFullscreen = useCallback(async () => {
    const ok = await enterFullscreen();
    if (ok && typeof document !== "undefined") {
      const active = Boolean(document.fullscreenElement);
      prevFullscreenRef.current = active;
      setIsFullscreen(active);
    }
    return ok;
  }, []);

  // Load any existing violations if resuming an in-progress session
  useEffect(() => {
    if (!sessionId) {
      setViolations([]);
      setViolationCount(0);
      return;
    }

    let cancelled = false;
    fetch(`/api/sessions/${sessionId}/violations`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!cancelled && Array.isArray(data)) {
          setViolations(data);
          setViolationCount(data.length);
        }
      })
      .catch(() => {
        // Ignore initial fetch errors
      });

    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  useEffect(() => {
    if (typeof document !== "undefined") {
      const active = Boolean(document.fullscreenElement);
      prevFullscreenRef.current = active;
      setIsFullscreen(active);
    }
  }, []);

  useEffect(() => {
    if (!enabled || !sessionId) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        reportViolation(
          ViolationType.TAB_SWITCH,
          "Student switched to another tab or minimized the browser"
        );
      }
    };

    const handleBlur = () => {
      reportViolation(
        ViolationType.WINDOW_BLUR,
        "Exam window lost focus"
      );
    };

    const handleCopyPaste = (e: Event) => {
      e.preventDefault();
      reportViolation(
        ViolationType.COPY_PASTE,
        `Student attempted to ${e.type} content`
      );
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      reportViolation(
        ViolationType.RIGHT_CLICK,
        "Student attempted right-click context menu"
      );
    };

    const handleFullscreenChange = () => {
      const isFull = Boolean(document.fullscreenElement);
      const wasFull = prevFullscreenRef.current;
      prevFullscreenRef.current = isFull;
      setIsFullscreen(isFull);

      if (wasFull && !isFull) {
        reportViolation(
          ViolationType.FULLSCREEN_EXIT,
          "Student exited fullscreen mode"
        );
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const keyLower = e.key.toLowerCase();
      const hasModifier = e.ctrlKey || e.metaKey;

      if (e.key === "PrintScreen") {
        e.preventDefault();
        reportViolation(
          ViolationType.PRINT_SCREEN,
          "Student pressed Print Screen"
        );
        return;
      }

      if (e.altKey && e.key === "Tab") {
        e.preventDefault();
        reportViolation(
          ViolationType.KEYBOARD_SHORTCUT,
          "Student pressed restricted shortcut: Alt+Tab"
        );
        return;
      }

      if (e.key === "F12") {
        e.preventDefault();
        reportViolation(
          ViolationType.KEYBOARD_SHORTCUT,
          "Student pressed restricted shortcut: F12"
        );
        return;
      }

      if (
        (hasModifier && ["c", "v", "x", "p", "s", "u", "a"].includes(keyLower)) ||
        (hasModifier && e.shiftKey && ["i", "j", "c"].includes(keyLower))
      ) {
        e.preventDefault();
        const modLabel = e.metaKey ? "Cmd" : "Ctrl";
        const shortcut = `${modLabel}+${e.shiftKey ? "Shift+" : ""}${e.key.toUpperCase()}`;
        reportViolation(
          ViolationType.KEYBOARD_SHORTCUT,
          `Student pressed restricted shortcut: ${shortcut}`
        );
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === "PrintScreen") {
        reportViolation(
          ViolationType.PRINT_SCREEN,
          "Student pressed Print Screen"
        );
      }
    };

    const checkDevTools = () => {
      const widthDiff = window.outerWidth - window.innerWidth;
      const heightDiff = window.outerHeight - window.innerHeight;
      if (
        widthDiff > DEVTOOLS_THRESHOLD_PX ||
        heightDiff > DEVTOOLS_THRESHOLD_PX
      ) {
        reportViolation(
          ViolationType.DEVTOOLS_OPEN,
          "Browser DevTools detected open",
          { widthDiff, heightDiff }
        );
      }
    };

    const devToolsInterval = setInterval(
      checkDevTools,
      DEVTOOLS_POLL_INTERVAL_MS
    );

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);
    document.addEventListener("copy", handleCopyPaste);
    document.addEventListener("paste", handleCopyPaste);
    document.addEventListener("cut", handleCopyPaste);
    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("keyup", handleKeyUp);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleBlur);
      document.removeEventListener("copy", handleCopyPaste);
      document.removeEventListener("paste", handleCopyPaste);
      document.removeEventListener("cut", handleCopyPaste);
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("keyup", handleKeyUp);
      clearInterval(devToolsInterval);
      if (flashTimeoutRef.current) {
        clearTimeout(flashTimeoutRef.current);
      }
      document.body.classList.remove("violation-flash");
    };
  }, [enabled, sessionId, reportViolation]);

  return { violations, violationCount, isFullscreen, requestFullscreen };
}
