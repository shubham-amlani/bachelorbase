import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LogOut,
  Moon,
  Sun,
  ExternalLink,
  ChevronDown,
  Home,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  X,
  Menu,
} from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { supabase } from "../lib/supabase";
import { getLiveListingUrl } from "../lib/domainUrls";

export default function OwnerLayout({
  children,
  ownerProfile,
  listings = [],
  activeListingId,
  onSelectListing,
  sidebarTabs = [],
  activeTab,
  onSelectTab,
}) {
  const { isDarkMode, toggleMode } = useTheme();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswordText, setShowPasswordText] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState(null);

  const activeListing =
    listings.find((l) => l.id === activeListingId) || listings[0] || null;

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.error("Error signing out:", e);
    }
    navigate("/login", { replace: true });
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    const cleanPass = newPassword.trim();
    if (cleanPass.length < 6) {
      setPasswordMsg({ type: "error", text: "Password must be at least 6 characters long." });
      return;
    }
    if (cleanPass !== confirmPassword.trim()) {
      setPasswordMsg({ type: "error", text: "Passwords do not match." });
      return;
    }
    setUpdatingPassword(true);
    setPasswordMsg(null);
    try {
      const { error } = await supabase.auth.updateUser({ password: cleanPass });
      if (error) {
        setPasswordMsg({ type: "error", text: error.message });
      } else {
        setPasswordMsg({ type: "success", text: "Password updated successfully!" });
        setTimeout(() => {
          setShowPasswordModal(false);
          setNewPassword("");
          setConfirmPassword("");
          setPasswordMsg(null);
        }, 1000);
      }
    } catch (err) {
      setPasswordMsg({ type: "error", text: err.message });
    } finally {
      setUpdatingPassword(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-mainBg font-sans text-primaryText selection:bg-[#5B4EE4] selection:text-white transition-colors duration-200 overflow-x-hidden">
      {/* TOP NAVIGATION BAR */}
      <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-md border-b border-cardBorder/20">
        <div className="max-w-[1400px] mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            {/* Hamburger button on mobile */}
            {sidebarTabs.length > 0 && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="md:hidden p-2 rounded-xl text-secondaryText hover:text-primaryText hover:bg-cardBorder/30 transition-colors shrink-0"
                aria-label="Open Navigation"
              >
                <Menu size={22} />
              </button>
            )}

            {/* Brand Logo & Name */}
            <Link
              to={typeof window !== "undefined" && window.location.hostname.startsWith("pg.") ? "/" : "/owner"}
              className="flex items-center min-w-0 shrink-0"
            >
              <span className="text-xl sm:text-2xl font-black tracking-tight text-[#5B4EE4]">
                Bachelor
              </span>
              <span className="text-xl sm:text-2xl font-black tracking-tight text-primaryText">
                Base
              </span>
              <span className="text-[10px] sm:text-xs font-bold px-1.5 sm:px-2 py-0.5 rounded-md bg-[#5B4EE4]/10 text-[#5B4EE4] shrink-0 ml-1.5">
                Owner
              </span>
            </Link>

            {/* Property Switcher for multiple properties (Desktop header) */}
            {listings.length > 1 && (
              <div className="relative hidden lg:block ml-3">
                <button
                  type="button"
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-mainBg text-xs sm:text-sm font-semibold text-primaryText hover:bg-cardBorder/30 transition-colors shadow-xs"
                >
                  <Home size={15} className="text-[#5B4EE4]" />
                  <span className="max-w-[180px] truncate">
                    {activeListing?.title || "Select PG"}
                  </span>
                  <span className="text-xs text-secondaryText font-medium">
                    ({listings.length})
                  </span>
                  <ChevronDown size={14} className="text-tertiaryText" />
                </button>

                {dropdownOpen && (
                  <div
                    className="absolute left-0 mt-2 w-80 bg-surface rounded-2xl shadow-2xl py-2 z-50 animate-in fade-in zoom-in-95 duration-100"
                    onClick={() => setDropdownOpen(false)}
                  >
                    <div className="px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-tertiaryText mb-1">
                      Properties
                    </div>
                    {listings.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => onSelectListing && onSelectListing(l.id)}
                        className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between gap-2 hover:bg-cardBorder/30 transition-colors ${
                          l.id === activeListingId
                            ? "font-bold text-[#5B4EE4] bg-[#5B4EE4]/5"
                            : "text-primaryText"
                        }`}
                      >
                        <span className="truncate">{l.title}</span>
                        <span className="text-xs text-tertiaryText shrink-0">
                          {l.locality || l.city}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Header Actions - Compact and completely responsive without overflow */}
          <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
            {activeListing && (
              <a
                href={getLiveListingUrl(activeListing.id)}
                target="_blank"
                rel="noreferrer"
                className="hidden md:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-[#5B4EE4] bg-[#5B4EE4]/10 hover:bg-[#5B4EE4]/20 transition-colors shrink-0"
                title="View Student View"
              >
                <span>Live View</span>
                <ExternalLink size={14} />
              </a>
            )}

            <button
              type="button"
              onClick={() => {
                setPasswordMsg(null);
                setNewPassword("");
                setConfirmPassword("");
                setShowPasswordModal(true);
              }}
              className="p-2 sm:px-3.5 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold bg-surface hover:bg-cardBorder/30 text-primaryText transition-colors shadow-xs flex items-center gap-1.5 shrink-0"
              title="Change Password"
            >
              <KeyRound size={16} className="text-[#5B4EE4]" />
              <span className="hidden sm:inline">Password</span>
            </button>

            <button
              type="button"
              onClick={toggleMode}
              className="p-2 sm:p-2 rounded-xl text-secondaryText hover:text-primaryText hover:bg-cardBorder/30 transition-colors shadow-xs shrink-0"
              aria-label="Toggle Theme"
            >
              {isDarkMode ? <Sun size={17} className="text-amber-400" /> : <Moon size={17} />}
            </button>

            {ownerProfile && (
              <div className="hidden xl:flex items-center gap-2.5 pl-3 text-xs sm:text-sm text-right">
                <div>
                  <div className="font-bold text-primaryText leading-tight">
                    {ownerProfile.full_name || "PG Owner"}
                  </div>
                  <div className="text-xs text-secondaryText">
                    +91 {ownerProfile.phone_number || ""}
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="p-2 sm:px-3.5 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold text-red-600 bg-red-50/80 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-900/50 transition-colors shadow-xs flex items-center gap-1.5 shrink-0"
              title="Sign Out"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* LAYOUT BODY */}
      <div className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {sidebarTabs.length > 0 ? (
          <div className="flex flex-col md:flex-row gap-6 lg:gap-8 items-start">
            {/* DESKTOP SIDEBAR */}
            <aside className="hidden md:block w-60 lg:w-68 shrink-0 sticky top-24 space-y-4">
              {/* If multiple listings, selector in sidebar */}
              {listings.length > 1 && (
                <div className="p-3.5 rounded-2xl bg-surface shadow-xs space-y-1.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-tertiaryText block">
                    Active Property
                  </span>
                  <select
                    value={activeListingId || ""}
                    onChange={(e) => onSelectListing && onSelectListing(e.target.value)}
                    className="w-full bg-mainBg rounded-xl px-3 py-2 text-sm font-bold text-primaryText border-none outline-none focus:ring-2 focus:ring-[#5B4EE4]/30"
                  >
                    {listings.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Sidebar Navigation */}
              <nav className="p-2 rounded-2xl bg-surface shadow-xs space-y-1">
                {sidebarTabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => onSelectTab && onSelectTab(tab.id)}
                      className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-semibold transition-all ${
                        isActive
                          ? "bg-[#5B4EE4] text-white shadow-md shadow-[#5B4EE4]/25"
                          : "text-secondaryText hover:text-primaryText hover:bg-cardBorder/30"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        {Icon && <Icon size={18} />}
                        <span>{tab.label}</span>
                      </div>
                      {tab.badge !== undefined && tab.badge !== null && tab.badge > 0 && (
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                            isActive
                              ? "bg-white/20 text-white"
                              : "bg-mainBg text-secondaryText"
                          }`}
                        >
                          {tab.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              {/* Sidebar bottom info */}
              {activeListing && (
                <div className="p-3.5 rounded-2xl bg-surface shadow-xs text-sm space-y-2">
                  <div className="text-xs text-secondaryText space-y-0.5">
                    <span className="font-bold text-sm text-primaryText block truncate">{activeListing.title}</span>
                    <span className="truncate block">{activeListing.locality}, {activeListing.city}</span>
                  </div>
                  <a
                    href={getLiveListingUrl(activeListing.id)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B4EE4] hover:underline"
                  >
                    <span>View Student Listing</span>
                    <ExternalLink size={12} />
                  </a>
                </div>
              )}
            </aside>

            {/* MAIN CONTENT */}
            <main className="flex-1 min-w-0 w-full">
              {children}
            </main>
          </div>
        ) : (
          <main className="w-full">
            {children}
          </main>
        )}
      </div>

      {/* MOBILE HAMBURGER SLIDE-OUT DRAWER */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Drawer Panel */}
          <div className="fixed inset-y-0 left-0 w-80 max-w-[85vw] bg-surface p-6 shadow-2xl flex flex-col justify-between z-10 animate-in slide-in-from-left duration-200">
            <div className="space-y-5">
              {/* Header with Close */}
              <div className="flex items-center justify-between pb-3 border-b border-cardBorder/20">
                <div className="flex items-center gap-2">
                  <span className="font-black text-lg text-primaryText">Menu</span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-[#5B4EE4]/10 text-[#5B4EE4]">
                    Owner
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-xl text-secondaryText hover:text-primaryText hover:bg-cardBorder/30"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Mobile PG Selector */}
              {listings.length > 1 && (
                <div className="space-y-1.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-tertiaryText">
                    Select Property
                  </span>
                  <select
                    value={activeListingId || ""}
                    onChange={(e) => {
                      onSelectListing && onSelectListing(e.target.value);
                    }}
                    className="w-full bg-mainBg rounded-xl px-3.5 py-2.5 text-sm font-bold text-primaryText border-none outline-none focus:ring-2 focus:ring-[#5B4EE4]/30"
                  >
                    {listings.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Navigation items */}
              <nav className="space-y-1.5">
                {sidebarTabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        onSelectTab && onSelectTab(tab.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                        isActive
                          ? "bg-[#5B4EE4] text-white"
                          : "text-secondaryText hover:text-primaryText hover:bg-cardBorder/30"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {Icon && <Icon size={18} />}
                        <span>{tab.label}</span>
                      </div>
                      {tab.badge !== undefined && tab.badge !== null && tab.badge > 0 && (
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                            isActive
                              ? "bg-white/20 text-white"
                              : "bg-mainBg text-secondaryText"
                          }`}
                        >
                          {tab.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Bottom Actions on mobile */}
            <div className="pt-4 border-t border-cardBorder/20 space-y-2 text-sm">
              {activeListing && (
                <a
                  href={getLiveListingUrl(activeListing.id)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-secondaryText hover:text-primaryText hover:bg-cardBorder/30"
                >
                  <span className="font-semibold">Live Student View</span>
                  <ExternalLink size={14} />
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShowPasswordModal(true);
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-secondaryText hover:text-primaryText hover:bg-cardBorder/30 text-left font-semibold"
              >
                <KeyRound size={15} className="text-[#5B4EE4]" />
                <span>Change Password</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 text-left font-semibold"
              >
                <LogOut size={15} />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FOOTER */}
      <footer className="bg-surface py-5 mt-auto shadow-xs border-t border-cardBorder/10">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs sm:text-sm text-secondaryText">
          <div className="flex items-center font-medium">
            <span className="font-black text-[#5B4EE4]">Bachelor</span>
            <span className="font-black text-primaryText">Base</span>
            <span className="text-secondaryText text-xs sm:text-sm ml-1.5">Partner Portal</span>
          </div>
          <div>
            Need help? Contact Partner Support on WhatsApp.
          </div>
        </div>
      </footer>

      {/* CHANGE PASSWORD MODAL */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-surface rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock size={18} className="text-[#5B4EE4]" />
                <h4 className="text-base font-bold text-primaryText">Update Your Password</h4>
              </div>
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                className="text-tertiaryText hover:text-primaryText p-1.5 rounded-xl hover:bg-cardBorder/30"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-secondaryText">
              Enter your new password below. You will use this password to sign in next time.
            </p>

            {passwordMsg && (
              <div
                className={`p-3 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-2 ${
                  passwordMsg.type === "success"
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                    : "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300"
                }`}
              >
                {passwordMsg.type === "success" ? (
                  <CheckCircle2 size={16} className="shrink-0" />
                ) : (
                  <AlertCircle size={16} className="shrink-0" />
                )}
                <span>{passwordMsg.text}</span>
              </div>
            )}

            <form onSubmit={handleUpdatePassword} className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-secondaryText block mb-1">
                  New Password (min 6 characters)
                </label>
                <div className="relative flex items-center">
                  <input
                    type={showPasswordText ? "text" : "password"}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full bg-mainBg rounded-xl px-4 py-2.5 pr-10 text-sm font-mono text-primaryText border-none outline-none focus:ring-2 focus:ring-[#5B4EE4]/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswordText(!showPasswordText)}
                    className="absolute right-3 text-secondaryText hover:text-primaryText focus:outline-none"
                    aria-label="Toggle password view"
                  >
                    {showPasswordText ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-secondaryText block mb-1">
                  Confirm New Password
                </label>
                <input
                  type={showPasswordText ? "text" : "password"}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full bg-mainBg rounded-xl px-4 py-2.5 text-sm font-mono text-primaryText border-none outline-none focus:ring-2 focus:ring-[#5B4EE4]/30"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(false)}
                  className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-secondaryText hover:bg-cardBorder/30 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingPassword}
                  className="px-5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#5B4EE4] hover:bg-[#4d40d4] text-white shadow-sm disabled:opacity-50 flex items-center gap-1.5"
                >
                  {updatingPassword && <RefreshCw size={13} className="animate-spin" />}
                  {updatingPassword ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
