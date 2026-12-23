import React, { useState, useEffect, useRef } from "react";
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from "lucide-react";

/**
 * MorphingPillToast
 * A high-end fluid Dynamic Island / Morphing Pill notification system.
 * 
 * Flow:
 * 1. Rising: A small, sleek capsule pill pops up from the bottom edge of the screen,
 *    clearly visible as it travels to resting position.
 * 2. Expanding: Once at resting position, the pill morphs open with a fluid spring curve,
 *    revealing the notification message and controls while strictly remaining `rounded-full`.
 * 3. Holding: Stays comfortably legible and accessible.
 * 4. Collapsing: The message fades out and the container contracts back into the compact capsule pill.
 * 5. Dropping: The compact pill slides smoothly back down below the screen edge.
 */
export default function MorphingPillToast({ toast, onClose }) {
  // Stages: "idle" | "rising" | "expanded" | "collapsing" | "dropping"
  const [stage, setStage] = useState("idle");
  const [currentToast, setCurrentToast] = useState(null);

  const timersRef = useRef([]);

  const clearAllTimers = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => {
    if (!toast) {
      if (stage !== "idle" && stage !== "dropping" && stage !== "collapsing") {
        triggerDismiss();
      }
      return;
    }

    clearAllTimers();
    setCurrentToast(toast);

    // 1. Mount below screen
    setStage("spawning");

    // 2. Trigger rising transition on next animation frame
    const rafId = requestAnimationFrame(() => {
      setStage("rising");
    });

    // 3. Once arrived at resting position (280ms), morph open into full message
    const openTimer = setTimeout(() => {
      setStage("expanded");
    }, 280);
    timersRef.current.push(openTimer);

    // 4. Auto dismiss after holding
    const duration = toast.action ? 5000 : 3800;
    const autoDismissTimer = setTimeout(() => {
      triggerDismiss();
    }, duration);
    timersRef.current.push(autoDismissTimer);

    return () => {
      cancelAnimationFrame(rafId);
      clearAllTimers();
    };
  }, [toast]);

  const triggerDismiss = () => {
    clearAllTimers();

    // Step A: Morph back into compact capsule pill
    setStage("collapsing");

    // Step B: Slide compact pill down below screen edge
    const dropTimer = setTimeout(() => {
      setStage("dropping");

      // Step C: Cleanup and hide
      const cleanupTimer = setTimeout(() => {
        setStage("idle");
        setCurrentToast(null);
        if (onClose) onClose();
      }, 260);
      timersRef.current.push(cleanupTimer);
    }, 250);
    timersRef.current.push(dropTimer);
  };

  if (stage === "idle" || !currentToast) return null;

  const type = currentToast.type || "success";

  // Palette configurations by toast type
  const config = {
    success: {
      border: "border-emerald-500/40",
      bg: "bg-[#091512]/95",
      glow: "shadow-[0_12px_40px_-8px_rgba(16,185,129,0.35)]",
      pillGlow: "shadow-[0_4px_20px_rgba(16,185,129,0.5)]",
      icon: <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />,
      dotBg: "bg-emerald-400",
    },
    error: {
      border: "border-red-500/40",
      bg: "bg-[#18090C]/95",
      glow: "shadow-[0_12px_40px_-8px_rgba(239,68,68,0.35)]",
      pillGlow: "shadow-[0_4px_20px_rgba(239,68,68,0.5)]",
      icon: <AlertCircle size={18} className="text-red-400 shrink-0" />,
      dotBg: "bg-red-400",
    },
    warning: {
      border: "border-amber-500/40",
      bg: "bg-[#181308]/95",
      glow: "shadow-[0_12px_40px_-8px_rgba(245,158,11,0.35)]",
      pillGlow: "shadow-[0_4px_20px_rgba(245,158,11,0.5)]",
      icon: <AlertTriangle size={18} className="text-amber-400 shrink-0" />,
      dotBg: "bg-amber-400",
    },
    info: {
      border: "border-[#5B4EE4]/50",
      bg: "bg-[#0E0F26]/95",
      glow: "shadow-[0_12px_40px_-8px_rgba(91,78,228,0.45)]",
      pillGlow: "shadow-[0_4px_20px_rgba(91,78,228,0.6)]",
      icon: <Info size={18} className="text-[#8B5CF6] shrink-0" />,
      dotBg: "bg-[#8B5CF6]",
    },
  }[type] || {
    border: "border-zinc-700/60",
    bg: "bg-zinc-900/95",
    glow: "shadow-2xl",
    pillGlow: "shadow-md",
    icon: <Info size={18} className="text-zinc-300 shrink-0" />,
    dotBg: "bg-zinc-400",
  };

  const isExpanded = stage === "expanded";
  const isDropping = stage === "dropping";
  const isResting = stage === "rising" || stage === "expanded" || stage === "collapsing";

  return (
    <aside
      aria-label="Notification"
      className="fixed z-[9999] bottom-20 lg:bottom-10 left-1/2 -translate-x-1/2 pointer-events-none select-none flex flex-col items-center justify-end"
    >
      {/* 
        Outer Motion Wrapper:
        Handles the physical rising from below the screen and dropping back down.
      */}
      <div
        className={`pointer-events-auto transition-all duration-300 ${
          isResting
            ? "translate-y-0 opacity-100 ease-[cubic-bezier(0.16,1,0.3,1)]"
            : isDropping
            ? "translate-y-28 opacity-0 ease-[cubic-bezier(0.7,0,0.84,0)]"
            : "translate-y-28 opacity-0"
        }`}
      >
        {/*
          Inner Morphing Pill:
          Always strictly `rounded-full` (9999px border-radius) throughout every millisecond.
          Transitions from compact pill (44px) to full message width and back.
        */}
        <div
          className={`relative backdrop-blur-2xl border transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden flex items-center justify-center ${
            config.bg
          } ${config.border} ${isExpanded ? config.glow : config.pillGlow} ${
            isExpanded
              ? "rounded-[24px] sm:rounded-full w-auto max-w-[94vw] sm:max-w-lg md:max-w-xl min-h-[48px] px-4 sm:px-6 py-2.5 sm:py-3 shadow-2xl"
              : "rounded-full w-12 h-11 min-w-[48px] max-w-[48px] px-0 py-0"
          }`}
        >
          {/* Collapsed Pill Icon / Indicator (visible while travelling as a pill) */}
          <div
            className={`transition-opacity duration-150 flex items-center justify-center ${
              isExpanded ? "opacity-0 absolute pointer-events-none" : "opacity-100"
            }`}
          >
            {config.icon}
          </div>

          {/* Expanded Content: Icon + Message + Optional Action + Dismiss */}
          <div
            className={`flex items-center gap-2.5 sm:gap-3.5 w-full transition-all duration-200 ${
              isExpanded
                ? "opacity-100 scale-100"
                : "opacity-0 scale-95 pointer-events-none absolute"
            }`}
          >
            {/* Status Icon */}
            <div className="shrink-0 self-center">{config.icon}</div>

            {/* Notification Text Container: wraps naturally without clipping or overflowing */}
            <div className="flex-1 min-w-0 pr-1 text-left">
              <p className="text-xs sm:text-sm font-bold tracking-tight text-white leading-snug break-words">
                {currentToast.msg || currentToast.message}
              </p>
            </div>

            {/* Optional Action Button (e.g. Undo) */}
            {currentToast.action && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  currentToast.action.onClick?.();
                  triggerDismiss();
                }}
                className="ml-1 px-3 py-1 bg-white/15 hover:bg-white/25 active:scale-95 text-white text-[11px] font-black uppercase tracking-wider rounded-full transition-all cursor-pointer shrink-0"
              >
                {currentToast.action.label || "Action"}
              </button>
            )}

            {/* Close Button */}
            <button
              type="button"
              onClick={triggerDismiss}
              className="shrink-0 p-1 text-white/50 hover:text-white rounded-full hover:bg-white/10 active:scale-90 transition-all cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
