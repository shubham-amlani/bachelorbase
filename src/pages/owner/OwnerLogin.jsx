import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Phone,
  Lock,
  ArrowRight,
  Loader2,
  ShieldCheck,
  Eye,
  EyeOff,
  AlertCircle,
  HelpCircle,
  CheckCircle2,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

export default function OwnerLogin() {
  const navigate = useNavigate();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  // Check if already logged in
  useEffect(() => {
    let isMounted = true;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!isMounted) return;
      if (session?.user) {
        navigate("/", { replace: true });
      }
    });
    return () => {
      isMounted = false;
    };
  }, [navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    const cleanInput = phone.trim();
    const cleanPassword = password.trim();

    if (!cleanInput) {
      setLoading(false);
      setErrorMsg("Please enter your registered mobile number.");
      return;
    }

    if (!cleanPassword) {
      setLoading(false);
      setErrorMsg("Please enter your password.");
      return;
    }

    let authEmail = cleanInput;
    let cleanPhoneDigits = "";
    let fallbackEmail = null;

    // 1. Resolve Auth Email: Check if input is mobile number or email
    if (!cleanInput.includes("@")) {
      const digitsOnly = cleanInput.replace(/\D/g, "");
      cleanPhoneDigits = digitsOnly.length > 10 ? digitsOnly.slice(-10) : digitsOnly;
      if (cleanPhoneDigits.length !== 10) {
        setLoading(false);
        setErrorMsg("Please enter a valid 10-digit mobile number.");
        return;
      }

      // Primary synthetic auth email for PG partner portal
      authEmail = `${cleanPhoneDigits}@owner.bachelorbase.com`;

      // Check if user has a custom registered email in public.users
      try {
        const { data: userProfile } = await supabase
          .from("users")
          .select("email, phone_number, role")
          .eq("phone_number", cleanPhoneDigits)
          .maybeSingle();

        if (userProfile?.email && userProfile.email !== authEmail) {
          fallbackEmail = userProfile.email;
        }
      } catch (err) {
        console.warn("[OwnerLogin] Profile lookup warning:", err);
      }
    }

    try {
      // Helper function to attempt sign in with automatic email confirmation
      const trySignIn = async (targetEmail) => {
        let res = await supabase.auth.signInWithPassword({
          email: targetEmail,
          password: cleanPassword,
        });

        if (
          res.error &&
          (res.error.message.toLowerCase().includes("email not confirmed") ||
            res.error.message.toLowerCase().includes("not confirmed"))
        ) {
          try {
            await supabase.rpc("confirm_pg_owner_email", {
              target_identifier: targetEmail,
            });
            res = await supabase.auth.signInWithPassword({
              email: targetEmail,
              password: cleanPassword,
            });
          } catch (rpcErr) {
            console.warn("[OwnerLogin] Auto-confirm warning:", rpcErr);
          }
        }
        return res;
      };

      // Attempt sign in with primary authEmail
      let { data, error } = await trySignIn(authEmail);

      // If primary failed and a custom email exists, attempt with fallback email
      if (error && fallbackEmail) {
        const fallbackRes = await trySignIn(fallbackEmail);
        if (!fallbackRes.error && fallbackRes.data?.user) {
          data = fallbackRes.data;
          error = null;
        }
      }

      // If still error
      if (error) {
        setLoading(false);
        let msg = "Invalid mobile number or password. Please verify your credentials or contact support.";
        if (error.message.toLowerCase().includes("email not confirmed")) {
          msg = "Your partner account is pending confirmation. Please contact BachelorBase Admin.";
        }
        setErrorMsg(msg);
        return;
      }

      // Ensure profile flags and phone number are active in public.users
      if (data?.user) {
        try {
          const resolvedPhone = cleanPhoneDigits || (data.user.email?.includes("@owner.bachelorbase.com") ? data.user.email.split("@")[0].replace(/\D/g, "").slice(-10) : "");
          await supabase
            .from("users")
            .upsert({
              id: data.user.id,
              email: data.user.email || (resolvedPhone ? `${resolvedPhone}@owner.bachelorbase.com` : undefined),
              phone_number: resolvedPhone || undefined,
              role: "pg_owner",
              is_email_verified: true,
              is_phone_verified: true,
              updated_at: new Date().toISOString(),
            });

          // Claim listings immediately upon successful login
          try {
            await supabase.rpc("claim_pg_owner_listings");
          } catch (claimErr) {
            console.warn("[OwnerLogin] Auto-claim listings notice:", claimErr);
          }
        } catch (updateErr) {
          console.warn("[OwnerLogin] Role update warning:", updateErr);
        }
      }

      setLoading(false);
      navigate("/", { replace: true });
    } catch (err) {
      setLoading(false);
      setErrorMsg(err.message || "An unexpected error occurred. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-mainBg flex flex-col lg:flex-row select-none">
      {/* LEFT COLUMN: Visual Brand Section (Hidden on Mobile) */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#090D16] relative p-12 flex-col justify-between overflow-hidden border-r border-cardBorder">
        {/* Background Ambient Glow & Photo */}
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&q=80&w=1600"
            alt="BachelorBase Partner Portal"
            className="w-full h-full object-cover opacity-20 filter saturate-50"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090D16] via-[#090D16]/80 to-transparent" />
          <div className="absolute -top-32 -left-32 w-96 h-96 bg-[#5B4EE4]/25 rounded-full blur-[120px] pointer-events-none" />
        </div>

        {/* Brand Header */}
        <div className="relative z-10 flex flex-col items-start">
          <div className="flex items-center">
            <span className="text-3xl font-black tracking-tight text-[#5B4EE4]">
              Bachelor
            </span>
            <span className="text-3xl font-black tracking-tight text-white">
              Base
            </span>
          </div>
          <span className="text-[10px] uppercase font-black text-[#5B4EE4] tracking-widest mt-1">
            Partner Portal
          </span>
        </div>

        {/* Feature Hero Message */}
        <div className="relative z-10 flex flex-col gap-6 max-w-lg my-auto">
          <h2 className="text-4xl xl:text-5xl font-black text-white leading-tight tracking-tight mt-4">
            Manage your PG rooms & pricing in real-time.
          </h2>

          <p className="text-zinc-300 font-medium text-base leading-relaxed">
            Welcome to the dedicated portal for BachelorBase PG and Flat partners. Update your room sharing rates, review verified student callbacks, and track inquiries seamlessly.
          </p>

          <div className="grid grid-cols-2 gap-4 mt-6 pt-6 border-t border-white/10">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="text-[#5B4EE4]" size={22} />
              <span className="text-white text-xs font-bold tracking-wide">
                Direct Student Leads
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="text-emerald-400" size={22} />
              <span className="text-white text-xs font-bold tracking-wide">
                Instant Price Updates
              </span>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-zinc-500 font-medium">
          © {new Date().getFullYear()} BachelorBase Inc. All rights reserved.
        </div>
      </div>

      {/* RIGHT COLUMN: Password Login Form */}
      <div className="w-full lg:w-1/2 flex flex-col items-center justify-center p-6 sm:p-12 relative overflow-y-auto">
        <div className="w-full max-w-[420px] flex flex-col my-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
          {/* Mobile Top Brand (only on small screens) */}
          <div className="flex lg:hidden flex-col items-start mb-6">
            <div className="flex items-center">
              <span className="text-2xl font-black tracking-tight text-[#5B4EE4]">
                Bachelor
              </span>
              <span className="text-2xl font-black tracking-tight text-primaryText">
                Base
              </span>
            </div>
            <span className="text-[10px] uppercase font-black text-[#5B4EE4] tracking-wider mt-0.5">
              PG Partner Portal
            </span>
          </div>

          <div className="flex flex-col mb-8">
            <h1 className="text-2xl sm:text-3xl font-black text-primaryText tracking-tight mb-2">
              PG Partner Sign In
            </h1>
            <p className="text-xs sm:text-sm font-medium text-secondaryText">
              Enter your registered mobile number and password to access your dashboard.
            </p>
          </div>

          {errorMsg && (
            <div className="mb-6 p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-300 text-xs font-bold flex items-start gap-2.5">
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <span className="leading-relaxed">{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="flex flex-col gap-5">
            {/* Phone Number / Email Input */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-black text-secondaryText uppercase tracking-widest ml-1">
                Registered Mobile Number
              </label>
              <div className="group flex items-center bg-surface rounded-2xl px-4.5 py-4 focus-within:ring-2 focus-within:ring-[#5B4EE4]/30 transition-all shadow-xs">
                {!phone.includes("@") && (
                  <span className="text-base font-bold text-tertiaryText mr-2 shrink-0">
                    +91
                  </span>
                )}
                <input
                  type="text"
                  required
                  placeholder="9876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-transparent border-none outline-none text-primaryText text-base font-bold placeholder-tertiaryText"
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between items-center ml-1">
                <label className="text-xs font-black text-secondaryText uppercase tracking-widest">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-black text-[#5B4EE4] hover:underline uppercase tracking-wider"
                >
                  Forgot Password?
                </Link>
              </div>
              <div className="group flex items-center bg-surface rounded-2xl px-4.5 py-4 focus-within:ring-2 focus-within:ring-[#5B4EE4]/30 transition-all shadow-xs">
                <Lock
                  size={19}
                  className="text-tertiaryText mr-3 shrink-0 group-focus-within:text-[#5B4EE4] transition-colors"
                />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-transparent border-none outline-none text-primaryText text-base font-bold placeholder-tertiaryText"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="ml-2 text-tertiaryText hover:text-primaryText transition-colors focus:outline-none"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full py-4.5 rounded-2xl bg-[#5B4EE4] hover:bg-[#4d40d4] text-white font-black text-base tracking-wide shadow-md hover:shadow-lg active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Signing In...
                </>
              ) : (
                "Sign In to Dashboard"
              )}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          {/* Help & Support note */}
          <div className="mt-8 p-4 rounded-2xl bg-surface border border-cardBorder text-xs text-secondaryText space-y-2">
            <div className="flex items-center gap-1.5 font-black text-primaryText">
              <HelpCircle size={15} className="text-[#5B4EE4]" />
              <span>Need help logging in?</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              Log in using your registered 10-digit mobile number and password. If you forgot your password or need your partner account credentials, contact BachelorBase Partner Support on WhatsApp.
            </p>
            <a
              href="https://wa.me/919313286974?text=Hi%20BachelorBase,%20I%20need%20assistance%20logging%20into%20the%20PG%20Owner%20portal."
              target="_blank"
              rel="noreferrer"
              className="inline-block text-[#5B4EE4] font-bold hover:underline text-[11px]"
            >
              Contact Support on WhatsApp →
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
