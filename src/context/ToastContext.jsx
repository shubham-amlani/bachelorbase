import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import MorphingPillToast from "../components/global/MorphingPillToast";

const ToastContext = createContext({
  showToast: () => {},
  closeToast: () => {},
});

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);

  const showToast = useCallback((msg, type = "success", action = null) => {
    let text = msg;
    let toastType = type || "success";
    let toastAction = action || null;

    if (typeof msg === "object" && msg !== null) {
      text = msg.msg || msg.message;
      toastType = msg.type || type || "success";
      toastAction = msg.action || action || null;
    }

    // Sanitize empty object strings or empty values so "{}" is never displayed to the user
    if (
      !text ||
      text === "{}" ||
      text === "null" ||
      text === "undefined" ||
      (typeof text === "object" && Object.keys(text).length === 0)
    ) {
      text =
        toastType === "error"
          ? "An unexpected error occurred. Please try again."
          : "Action completed successfully.";
    } else {
      text = String(text);
    }

    setToast({
      id: Date.now(),
      msg: text,
      type: toastType,
      action: toastAction,
    });
  }, []);

  const closeToast = useCallback(() => {
    setToast(null);
  }, []);

  // Expose global window.showToast so any callback, redirect, or sub-component can call it seamlessly
  useEffect(() => {
    window.showToast = showToast;
    return () => {
      delete window.showToast;
    };
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ showToast, closeToast }}>
      {children}
      <MorphingPillToast toast={toast} onClose={closeToast} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    // Return fallback if used outside provider
    return {
      showToast: (msg, type) => window.showToast ? window.showToast(msg, type) : console.log(msg),
      closeToast: () => {},
    };
  }
  return context;
}
