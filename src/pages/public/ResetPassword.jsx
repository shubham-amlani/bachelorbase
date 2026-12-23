import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import {
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
  ArrowRight,
  HelpCircle,
} from "lucide-react";
import { useToast } from "../../context/ToastContext";

export default function ResetPassword() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    // Check if recovery session or existing session exists
    let mounted = true;

    const checkAuth = async () => {
      // Check session directly
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (mounted) {
        if (session) {
          setHasSession(true);
        }
        setCheckingSession(false);
      }
    };

    checkAuth();

    // Listen for PASSWORD_RECOVERY event
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) {
        if (mounted) {
          setHasSession(true);
          setCheckingSession(false);
        }
      }
    });

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  // Password strength calculation
  const getStrength = (pass) => {
    let score = 0;
    if (pass.length >= 6) score++;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass) && /[a-z]/.test(pass)) score++;
    if (/\d/.test(pass) || /[^A-Za-z0-9]/.test(pass)) score++;
    return score;
  };

  const strength = getStrength(password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg(null);

    if (password.length < 8) {
      setErrorMsg("Password must be at least 8 characters long.");
      showToast("Password must be at least 8 characters long.", "error");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match. Please verify both fields.");
      showToast("Passwords do not match.", "error");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: password,
      });

      if (error) {
        setErrorMsg(error.message);
        showToast(error.message, "error");
        setLoading(false);
        return;
      }

      setIsSuccess(true);
      setLoading(false);
      showToast("Password successfully updated! Welcome to BachelorBase.", "success");

      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 1500);
    } catch (err) {
      setErrorMsg(err.message || "Failed to update password.");
      showToast(err.message || "Failed to update password.", "error");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] bg-mainBg flex items-center justify-center p-4 sm:p-6 animate-in fade-in">
      <div className="w-full max-w-[440px] bg-surface border border-cardBorder rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        {/* Subtle accent glow */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#5B4EE4] via-indigo-400 to-[#7E73ED]"></div>

        <div className="flex flex-col items-center text-center mb-6 pt-2">
          <div className="w-12 h-12 bg-[#5B4EE4]/10 rounded-2xl flex items-center justify-center mb-4 border border-[#5B4EE4]/20 shadow-sm text-[#5B4EE4]">
            <Lock size={22} />
          </div>
          <h1 className="text-2xl font-black text-primaryText tracking-tight mb-1.5">
            Set New Password
          </h1>
          <p className="text-xs sm:text-sm font-medium text-secondaryText max-w-sm">
            Please enter your new secure password below to regain access to your account.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 rounded-2xl text-xs sm:text-sm font-bold mb-5 flex items-center gap-2.5">
            <AlertCircle size={18} className="shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {isSuccess ? (
          <div className="flex flex-col items-center bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 p-6 rounded-2xl text-center animate-in zoom-in-95">
            <CheckCircle2 size={44} className="text-emerald-500 mb-3" />
            <h2 className="text-lg font-black text-emerald-800 dark:text-emerald-300 mb-1">
              Password Updated!
            </h2>
            <p className="text-xs sm:text-sm text-emerald-700 dark:text-emerald-400 font-medium mb-4">
              Your password has been changed successfully. Redirecting to login...
            </p>
            <Link
              to="/login"
              className="w-full bg-emerald-600 text-white font-black py-3 rounded-xl hover:bg-emerald-700 transition-colors text-xs uppercase tracking-wider"
            >
              Sign In Now
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* New Password */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-black text-secondaryText uppercase tracking-widest ml-1">
                New Password
              </label>
              <div className="group flex items-center bg-mainBg border border-cardBorder rounded-2xl px-4 py-3 sm:py-3.5 focus-within:border-[#5B4EE4] focus-within:ring-4 focus-within:ring-[#5B4EE4]/10 transition-all shadow-sm">
                <Lock
                  size={18}
                  className="text-tertiaryText mr-3 shrink-0 group-focus-within:text-[#5B4EE4] transition-colors"
                />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-transparent border-none outline-none text-primaryText text-sm font-bold placeholder-tertiaryText"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="ml-2 text-tertiaryText hover:text-primaryText transition-colors focus:outline-none cursor-pointer"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {/* Password strength bar */}
              {password.length > 0 && (
                <div className="flex items-center gap-1.5 mt-1 px-1">
                  <div
                    className={`h-1 flex-1 rounded-full transition-all ${
                      strength >= 1 ? "bg-red-500" : "bg-zinc-200 dark:bg-zinc-800"
                    }`}
                  />
                  <div
                    className={`h-1 flex-1 rounded-full transition-all ${
                      strength >= 2 ? "bg-amber-500" : "bg-zinc-200 dark:bg-zinc-800"
                    }`}
                  />
                  <div
                    className={`h-1 flex-1 rounded-full transition-all ${
                      strength >= 3 ? "bg-blue-500" : "bg-zinc-200 dark:bg-zinc-800"
                    }`}
                  />
                  <div
                    className={`h-1 flex-1 rounded-full transition-all ${
                      strength >= 4 ? "bg-emerald-500" : "bg-zinc-200 dark:bg-zinc-800"
                    }`}
                  />
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-black text-secondaryText uppercase tracking-widest ml-1">
                Confirm New Password
              </label>
              <div className="group flex items-center bg-mainBg border border-cardBorder rounded-2xl px-4 py-3 sm:py-3.5 focus-within:border-[#5B4EE4] focus-within:ring-4 focus-within:ring-[#5B4EE4]/10 transition-all shadow-sm">
                <ShieldCheck
                  size={18}
                  className="text-tertiaryText mr-3 shrink-0 group-focus-within:text-[#5B4EE4] transition-colors"
                />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="Repeat new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-transparent border-none outline-none text-primaryText text-sm font-bold placeholder-tertiaryText"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full bg-gradient-to-r from-[#5B4EE4] to-[#7E73ED] hover:from-[#4c3ec8] hover:to-[#6c61db] text-white font-black py-3.5 sm:py-4 rounded-2xl transition-all shadow-[0_8px_25px_-8px_rgba(91,78,228,0.5)] active:scale-[0.98] flex items-center justify-center gap-2 text-sm disabled:opacity-75 cursor-pointer"
            >
              {loading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <>
                  <span>Update Password</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>

            {!hasSession && !checkingSession && (
              <div className="mt-4 p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-2xl text-[11px] font-medium text-amber-800 dark:text-amber-200 leading-relaxed flex items-start gap-2">
                <HelpCircle size={15} className="shrink-0 text-amber-600 mt-0.5" />
                <span>
                  <strong>Need a new link?</strong> If this password reset link has expired, please request a fresh reset link from the login page or contact BachelorBase support.
                </span>
              </div>
            )}
          </form>
        )}

        <div className="mt-6 pt-4 border-t border-cardBorder text-center">
          <Link
            to="/login"
            className="text-xs font-bold text-secondaryText hover:text-primaryText transition-colors"
          >
            &larr; Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
