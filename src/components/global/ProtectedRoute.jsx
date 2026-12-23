import React, { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (!loading && !user) {
      const isPlainProfile =
        location.pathname === "/profile" &&
        !location.search.includes("action=") &&
        !location.search.includes("returnTo");

      if (!isPlainProfile) {
        const targetUrl = location.pathname + location.search;
        sessionStorage.setItem("returnTo", targetUrl);
      } else {
        sessionStorage.removeItem("returnTo");
      }
    }
  }, [loading, user, location]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center bg-mainBg px-4">
        <div className="flex flex-col items-center gap-4 bg-surface p-8 rounded-3xl border border-cardBorder shadow-sm max-w-sm w-full text-center">
          <div className="w-10 h-10 rounded-full border-3 border-[#5B4EE4] border-t-transparent animate-spin" />
          <div className="flex flex-col gap-1">
            <p className="text-sm font-bold text-primaryText">
              Verifying Authentication
            </p>
            <p className="text-xs text-secondaryText">
              Checking access permissions...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    const isPlainProfile =
      location.pathname === "/profile" &&
      !location.search.includes("action=") &&
      !location.search.includes("returnTo");

    if (isPlainProfile) {
      return <Navigate to="/login" replace />;
    }

    const targetUrl = location.pathname + location.search;
    return (
      <Navigate
        to={`/login?redirect=${encodeURIComponent(targetUrl)}`}
        state={{ returnTo: targetUrl }}
        replace
      />
    );
  }

  return children;
}
