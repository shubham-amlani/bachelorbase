import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";
import ScrollToTop from "./components/global/ScrollToTop";

// Dedicated PG Owner Portal Pages
import OwnerDashboard from "./pages/owner/OwnerDashboard";
import OwnerLogin from "./pages/owner/OwnerLogin";
import OwnerForgotPassword from "./pages/owner/OwnerForgotPassword";

export default function AppPg() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            {/* Primary Subdomain Routes */}
            <Route path="/" element={<OwnerDashboard />} />
            <Route path="/login" element={<OwnerLogin />} />
            <Route path="/forgot-password" element={<OwnerForgotPassword />} />

            {/* Direct matches for /owner paths (instant render, zero redirect loops) */}
            <Route path="/owner" element={<OwnerDashboard />} />
            <Route path="/owner/login" element={<OwnerLogin />} />
            <Route path="/owner/forgot-password" element={<OwnerForgotPassword />} />

            {/* Wildcard Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}
