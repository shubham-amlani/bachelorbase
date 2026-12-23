import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";
import { AuthProvider } from "./context/AuthContext";
import { runAutoDelistCheck } from "./lib/autoDelistCheck";

import ErrorBoundary from "./components/global/ErrorBoundary";

// Layouts
import MainLayout from "./layouts/MainLayout";
import ScrollToTop from "./components/global/ScrollToTop";
import AuthEmailVerificationSync from "./components/global/AuthEmailVerificationSync";
import ProtectedRoute from "./components/global/ProtectedRoute";

// Public Pages
import Home from "./pages/public/Home";
import Login from "./pages/public/Login";
import Register from "./pages/public/Register";
import ForgotPassword from "./pages/public/ForgotPassword";
import ResetPassword from "./pages/public/ResetPassword";
// Public Information & Legal Pages
import About from "./pages/public/About";
import Contact from "./pages/public/Contact";
import Terms from "./pages/public/Terms";
import PrivacyPolicy from "./pages/public/PrivacyPolicy";
import CookiePolicy from "./pages/public/CookiePolicy";
import Sitemap from "./pages/public/Sitemap";

// Detail Views & Tools
import ViewTiffin from "./pages/marketplace/ViewTiffin";
import PublicAccommodationView from "./pages/public/PublicAccommodationView";
import LocationSearch from "./pages/marketplace/LocationSearch";
import ListYourProperty from "./pages/public/ListYourProperty";
import EventTripView from "./pages/public/EventTripView";
import InstituteView from "./pages/public/InstituteView";
import OfferDetails from "./pages/public/OfferDetails";
import ThingsToDo from "./pages/public/ThingsToDo";
import NotFound from "./pages/public/NotFound";

// User Pages
import Profile from "./pages/user/Profile";
import Favorites from "./pages/user/Favorites";

// PG Partner Owner Pages
import OwnerDashboard from "./pages/owner/OwnerDashboard";
import OwnerLogin from "./pages/owner/OwnerLogin";
import OwnerForgotPassword from "./pages/owner/OwnerForgotPassword";

function RedirectToPgSubdomain() {
  useEffect(() => {
    const isLocal =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    if (isLocal) {
      window.location.href = `http://${window.location.hostname}:5175`;
    } else {
      window.location.href = "https://pg.bachelorbase.com";
    }
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-mainBg">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-[#5B4EE4] border-t-transparent animate-spin" />
        <p className="text-xs font-bold text-secondaryText">
          Redirecting to BachelorBase PG Partner Portal (pg.bachelorbase.com)...
        </p>
      </div>
    </div>
  );
}

export default function App() {
  // Run auto-delisting check on application load to ensure expired listings are delisted
  useEffect(() => {
    runAutoDelistCheck();
  }, []);

  // Detect if app is accessed via pg.bachelorbase.com or pg.localhost
  const isPgSubdomain =
    typeof window !== "undefined" &&
    window.location.hostname.startsWith("pg.");

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <ScrollToTop />
              <AuthEmailVerificationSync />
              {isPgSubdomain ? (
                /* =======================================================
                   PG PARTNER SUBDOMAIN (pg.bachelorbase.com)
                   Direct root access for PG Owners
                ======================================================= */
                <Routes>
                  <Route path="/" element={<OwnerDashboard />} />
                  <Route path="/login" element={<OwnerLogin />} />
                  <Route path="/forgot-password" element={<OwnerForgotPassword />} />
                  <Route path="*" element={<OwnerDashboard />} />
                </Routes>
              ) : (
                /* =======================================================
                   MAIN WEBSITE (bachelorbase.com)
                   Redirect any /owner access to dedicated pg.bachelorbase.com
                ======================================================= */
                <Routes>
                  {/* Redirect /owner to dedicated PG Partner Subdomain */}
                  <Route path="/owner" element={<RedirectToPgSubdomain />} />
                  <Route path="/owner/*" element={<RedirectToPgSubdomain />} />

                  {/* Main Public & Marketplace Pages */}
                  <Route element={<MainLayout />}>
                    {/* Public Information & Legal Pages */}
                    <Route path="/" element={<Home />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/contact" element={<Contact />} />
                    <Route path="/terms" element={<Terms />} />
                    <Route path="/privacy" element={<PrivacyPolicy />} />
                    <Route path="/cookies" element={<CookiePolicy />} />
                    <Route path="/sitemap" element={<Sitemap />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/reset-password" element={<ResetPassword />} />

                    {/* Tools & Discovery */}
                    <Route path="/list-property" element={<ListYourProperty />} />
                    <Route path="/location-search" element={<LocationSearch />} />
                    <Route path="/things-to-do" element={<ThingsToDo />} />
                    <Route path="/explore" element={<ThingsToDo />} />
                    <Route path="/scan" element={<Navigate to="/" replace />} />

                    {/* Legacy / Alias Clean Route Redirects (All Old Pages Redirect to Unified Home Tabs) */}
                    <Route path="/accommodations" element={<Navigate to="/?tab=pg" replace />} />
                    <Route path="/accommodation" element={<Navigate to="/?tab=pg" replace />} />
                    <Route path="/flatmates" element={<Navigate to="/?tab=flat" replace />} />
                    <Route path="/flatmate" element={<Navigate to="/?tab=flat" replace />} />
                    <Route path="/tiffins" element={<Navigate to="/?tab=tiffin" replace />} />
                    <Route path="/tiffin" element={<Navigate to="/?tab=tiffin" replace />} />
                    <Route path="/events" element={<Navigate to="/?tab=fun" replace />} />
                    <Route path="/trips" element={<Navigate to="/?tab=fun" replace />} />
                    <Route path="/partner" element={<Navigate to="/list-property" replace />} />
                    <Route path="/refund" element={<Navigate to="/terms" replace />} />
                    <Route path="/careers" element={<Navigate to="/about" replace />} />
                    <Route path="/blog" element={<Navigate to="/" replace />} />

                    {/* Protected Detail Views & User Pages (Require Login) */}
                    <Route
                      path="/accommodations/view/:id"
                      element={
                        <ProtectedRoute>
                          <PublicAccommodationView />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/tiffins/view/:id"
                      element={
                        <ProtectedRoute>
                          <ViewTiffin />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/events/view/:id"
                      element={
                        <ProtectedRoute>
                          <EventTripView />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/institutes/view/:id"
                      element={
                        <ProtectedRoute>
                          <InstituteView />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/offers/view/:id"
                      element={
                        <ProtectedRoute>
                          <OfferDetails />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/profile"
                      element={
                        <ProtectedRoute>
                          <Profile />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/favorites"
                      element={
                        <ProtectedRoute>
                          <Favorites />
                        </ProtectedRoute>
                      }
                    />

                    <Route path="*" element={<NotFound />} />
                  </Route>
                </Routes>
              )}
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
