import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Mail,
  Lock,
  ArrowRight,
  Loader2,
  CheckCircle2,
  ShieldCheck,
  Home,
  Eye,
  EyeOff,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import { GoogleLogin } from "@react-oauth/google";
import { useToast } from "../../context/ToastContext";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [redirectHint, setRedirectHint] = useState("");

  // Sync Google Button theme with Tailwind Dark Mode
  useEffect(() => {
    const checkDark = () => document.documentElement.classList.contains("dark");
    setIsDark(checkDark());

    const observer = new MutationObserver(() => setIsDark(checkDark()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, []);

  // Check if user is already logged in, redirect to destination
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        const returnTo = getReturnToUrl();
        navigate(returnTo, { replace: true });
      }
    });
  }, []);

  // Preserve return destination and check verification status on mount
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const hash = window.location.hash || "";
    const redirectParam = searchParams.get("redirect") || sessionStorage.getItem("returnTo");
    const stateReturn = location.state?.returnTo || location.state?.from;
    const target = redirectParam || stateReturn;

    // Only persist returnTo and show hint banner for actionable destinations, NOT plain /profile or auth routes
    if (
      target &&
      target !== "/" &&
      target !== "/profile" &&
      target !== "/profile/" &&
      !target.startsWith("/login") &&
      !target.startsWith("/register")
    ) {
      sessionStorage.setItem("returnTo", target);
      setRedirectHint(target);
    } else {
      sessionStorage.removeItem("returnTo");
      setRedirectHint("");
    }

    // Check verification status from URL parameters or hash
    const isVerifiedQuery = searchParams.get("verified") === "true";
    const isCheckEmail = searchParams.get("check_email") === "true";
    const isSignupHash =
      hash.includes("type=signup") || searchParams.get("type") === "signup";

    if (isCheckEmail) {
      showToast(
        "Verification email sent! Please check your inbox and verify your email before signing in.",
        "info"
      );
    } else if (isVerifiedQuery || isSignupHash) {
      const syncVerifiedUser = async () => {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (session?.user) {
          await supabase
            .from("users")
            .update({
              is_email_verified: true,
              updated_at: new Date().toISOString(),
            })
            .eq("id", session.user.id);

          if (session.user.email) {
            setEmail(session.user.email);
          }
        }
        showToast(
          "Email verified successfully! You can now log in to your account.",
          "success"
        );
      };
      syncVerifiedUser();

      // Clean query params so refresh doesn't trigger toast again
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [location, showToast]);

  const getReturnToUrl = () => {
    const searchParams = new URLSearchParams(location.search);
    const redirectTo = searchParams.get("redirect");
    const stateReturn = location.state?.returnTo || location.state?.from;
    const sessionReturn = sessionStorage.getItem("returnTo");

    sessionStorage.removeItem("returnTo");

    // Actionable protected intents (such as saving a favorite, contact inquiry, booking, etc.)
    const hasActionableIntent = (url) => {
      if (!url || typeof url !== "string") return false;
      const lower = url.toLowerCase();
      return (
        lower.includes("inquiry") ||
        lower.includes("favorite") ||
        lower.includes("action=") ||
        lower.includes("contact") ||
        lower.includes("book") ||
        lower.includes("/accommodations/view/") ||
        lower.includes("/tiffins/view/") ||
        lower.includes("/institutes/view/") ||
        lower.includes("/offers/view/") ||
        lower.includes("/events/view/") ||
        lower.includes("?id=") ||
        lower.includes("&id=")
      );
    };

    let destination = redirectTo || stateReturn || sessionReturn || "/";

    // If an unauthenticated user simply clicks the "Profile" tab to view their account or log in,
    // once authenticated they should be redirected directly to the Homepage ('/'),
    // NOT forced to stay in '/profile' unless explicitly arriving from an actionable protected intent.
    // Ensure redirectTo defaults cleanly to '/' after normal login.
    if (
      !destination ||
      destination === "/" ||
      destination === "/login" ||
      destination === "/register" ||
      destination === "/profile" ||
      destination === "/profile/" ||
      (destination.startsWith("/profile") && !hasActionableIntent(destination))
    ) {
      return "/";
    }

    return destination;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    const cleanEmail = email.trim().toLowerCase();
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    // 1. Client-side input validation
    if (!cleanEmail || !emailRegex.test(cleanEmail)) {
      setLoading(false);
      showToast("Please enter a valid email address.", "error");
      return;
    }

    if (!password || password.length < 8) {
      setLoading(false);
      showToast("Password must be at least 8 characters long.", "error");
      return;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error) {
      setLoading(false);
      const errMsg = (error.message || "").toLowerCase();
      if (
        errMsg.includes("email not confirmed") ||
        errMsg.includes("email not verified")
      ) {
        const redirectUrl = `${window.location.origin}/login?verified=true`;
        await supabase.auth.resend({
          type: "signup",
          email: cleanEmail,
          options: { emailRedirectTo: redirectUrl },
        });
        showToast(
          "Your email is not verified yet. We have resent a verification link to your inbox.",
          "error"
        );
      } else if (
        errMsg.includes("invalid login credentials") ||
        errMsg.includes("invalid credentials")
      ) {
        // Smart check: Check if email exists in public.users to guide Google OAuth users!
        try {
          const { data: userRecord } = await supabase
            .from("users")
            .select("id, email")
            .ilike("email", cleanEmail)
            .limit(1)
            .maybeSingle();

          if (userRecord) {
            showToast(
              "Incorrect password. Try 'Continue with Google' or use 'Forgot password?' below.",
              "error"
            );
          } else {
            showToast(
              "No account found with this email. Please check your email or click 'Create Account'.",
              "error"
            );
          }
        } catch {
          showToast("Invalid email or password. Please try again.", "error");
        }
      } else {
        showToast(error.message, "error");
      }
      return;
    }

    // 2. Fetch user profile from public.users
    const { data: profile } = await supabase
      .from("users")
      .select("id, is_email_verified, is_phone_verified, is_blacklisted")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profile?.is_blacklisted) {
      await supabase.auth.signOut();
      setLoading(false);
      showToast("Your account has been suspended. Please contact support.", "error");
      return;
    }

    // 3. STRICT EMAIL VERIFICATION GATE:
    // If public.users.is_email_verified is NOT true, strictly block login!
    if (!profile || profile.is_email_verified !== true) {
      await supabase.auth.signOut();
      try {
        const redirectUrl = `${window.location.origin}/login?verified=true`;
        await supabase.auth.resend({
          type: "signup",
          email: cleanEmail,
          options: { emailRedirectTo: redirectUrl },
        });
      } catch (resendErr) {
        console.warn("Auto-resend verification error:", resendErr);
      }
      setLoading(false);
      showToast(
        "Your email is not verified yet. Please check your inbox and verify your email before logging in. We just sent you a fresh verification link.",
        "error"
      );
      return;
    }

    setLoading(false);
    setIsSuccess(true);

    const hasVerifiedPhone = profile?.is_phone_verified || !!data.user?.phone;

    if (!hasVerifiedPhone) {
      showToast(
        "Login successful! Note: Phone verification required for premium features.",
        "success"
      );
    } else {
      showToast("Welcome back to BachelorBase!", "success");
    }

    // Immediate seamless transition without freeze
    setTimeout(() => {
      const returnTo = getReturnToUrl();
      navigate(returnTo, { replace: true });
    }, 250);
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: "google",
      token: credentialResponse.credential,
    });

    if (error) {
      setLoading(false);
      showToast(error.message, "error");
      return;
    }

    // Ensure Google user is synced with is_email_verified = true
    if (data?.user) {
      const { data: profile } = await supabase
        .from("users")
        .select("id, is_blacklisted, is_phone_verified")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profile?.is_blacklisted) {
        await supabase.auth.signOut();
        setLoading(false);
        showToast("Your account has been suspended. Please contact support.", "error");
        return;
      }

      await supabase
        .from("users")
        .upsert(
          {
            id: data.user.id,
            email: data.user.email?.toLowerCase(),
            full_name:
              data.user.user_metadata?.full_name ||
              data.user.user_metadata?.name ||
              data.user.email?.split("@")[0],
            is_email_verified: true,
            is_verified: true,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "id" }
        );
    }

    const { data: profile } = await supabase
      .from("users")
      .select("is_phone_verified")
      .eq("id", data.user.id)
      .maybeSingle();

    setLoading(false);
    setIsSuccess(true);
    const hasVerifiedPhone = profile?.is_phone_verified || !!data.user?.phone;

    if (!hasVerifiedPhone) {
      showToast("Login successful! Phone verification required.", "success");
    } else {
      showToast("Welcome back to BachelorBase!", "success");
    }

    // Immediate seamless transition without freeze
    setTimeout(() => {
      const returnTo = getReturnToUrl();
      navigate(returnTo, { replace: true });
    }, 250);
  };

  return (
    <div className="w-full flex bg-mainBg font-sans relative selection:bg-[#5B4EE4] selection:text-white lg:min-h-[calc(100vh-72px)]">

      {/* LEFT COLUMN: Immersive Branding */}
      <div className="hidden lg:flex w-[45%] xl:w-1/2 bg-zinc-900 relative overflow-hidden flex-col justify-center p-12 xl:p-20">
        <img
          src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80"
          alt="Premium Living"
          className="absolute inset-0 w-full h-full object-cover opacity-60 transition-transform duration-[30s] hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/40 to-transparent"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-[#09090b]/90 to-transparent"></div>

        {/* Vertically Centered Content */}
        <div className="relative z-10 flex flex-col gap-6 max-w-lg my-auto">
          <div className="w-12 h-1.5 bg-[#5B4EE4] rounded-full mb-2"></div>
          <h2 className="text-4xl xl:text-5xl font-black text-white leading-[1.15] tracking-tight">
            Find your perfect space, without the broker hassle.
          </h2>
          <p className="text-zinc-300 font-medium text-base md:text-lg mt-2 leading-relaxed">
            Join a community connecting directly with verified property owners.
            Safe, secure, and entirely transparent.
          </p>

          <div className="flex items-center gap-6 mt-4 pt-8 border-t border-white/10">
            <div className="flex items-center gap-2">
              <ShieldCheck className="text-[#5B4EE4]" size={24} />
              <span className="text-white text-sm font-bold tracking-wide">
                100% Verified
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Home className="text-[#5B4EE4]" size={24} />
              <span className="text-white text-sm font-bold tracking-wide">
                Zero Brokerage
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: Premium Form */}
      <div className="w-full lg:w-[55%] xl:w-1/2 flex flex-col items-center justify-start lg:justify-center px-4 pt-4 pb-6 sm:px-8 sm:py-10 lg:p-12 relative">
        {/* Form Container */}
        <div className="w-full max-w-[400px] flex flex-col my-0 lg:my-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="flex flex-col mb-4 sm:mb-6 lg:mb-8 text-center sm:text-left">
            <h1 className="text-2xl sm:text-4xl font-black text-primaryText tracking-tight mb-1 sm:mb-2">
              Welcome back
            </h1>
            <p className="text-xs sm:text-sm font-medium text-secondaryText">
              Enter your credentials to securely access your account.
            </p>
          </div>

          {redirectHint && (
            <div className="mb-5 flex items-center gap-2.5 p-3.5 bg-[#5B4EE4]/10 border border-[#5B4EE4]/25 rounded-2xl text-xs font-bold text-[#5B4EE4] animate-in fade-in">
              <Lock size={16} className="shrink-0" />
              <span>
                Please sign in to view this {
                  redirectHint.includes("tiffin")
                    ? "tiffin service"
                    : redirectHint.includes("event")
                    ? "event"
                    : redirectHint.includes("institute")
                    ? "coaching institute"
                    : redirectHint.includes("offer")
                    ? "discount offer"
                    : redirectHint.includes("profile")
                    ? "profile"
                    : redirectHint.includes("favorite")
                    ? "saved favorites"
                    : "accommodation"
                }.
              </span>
            </div>
          )}

          {/* Official Google Login Component - Safe Auto Width */}
          <div className="flex justify-center mb-4 lg:mb-6">
            <div className="rounded-md transition-shadow hover:shadow-md bg-white dark:bg-[#131314]">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => showToast("Google Login Failed", "error")}
                theme={isDark ? "filled_black" : "outline"}
                size="large"
                shape="rectangular"
                text="continue_with"
              />
            </div>
          </div>

          <div className="flex items-center mb-4 lg:mb-6 opacity-60">
            <div className="flex-grow border-t border-cardBorder"></div>
            <span className="px-4 text-[10px] uppercase tracking-widest font-black text-secondaryText">
              Or sign in with email
            </span>
            <div className="flex-grow border-t border-cardBorder"></div>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-3.5 sm:gap-4 lg:gap-5">
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-black text-secondaryText uppercase tracking-widest ml-1">
                Email Address
              </label>
              <div className="group flex items-center bg-surface border border-cardBorder rounded-2xl px-4 py-3 sm:py-3.5 focus-within:border-[#5B4EE4] focus-within:ring-4 focus-within:ring-[#5B4EE4]/10 transition-all shadow-sm">
                <Mail
                  size={18}
                  className="text-tertiaryText mr-3 shrink-0 group-focus-within:text-[#5B4EE4] transition-colors"
                />
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-transparent border-none outline-none text-primaryText text-sm font-bold placeholder-tertiaryText [&:-webkit-autofill]:bg-transparent [&:-webkit-autofill]:[transition:background-color_5000s_ease-in-out_0s] dark:[&:-webkit-autofill]:[-webkit-text-fill-color:#fff]"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-black text-secondaryText uppercase tracking-widest ml-1">
                Password
              </label>
              <div className="group flex items-center bg-surface border border-cardBorder rounded-2xl px-4 py-3 sm:py-3.5 focus-within:border-[#5B4EE4] focus-within:ring-4 focus-within:ring-[#5B4EE4]/10 transition-all shadow-sm">
                <Lock
                  size={18}
                  className="text-tertiaryText mr-3 shrink-0 group-focus-within:text-[#5B4EE4] transition-colors"
                />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-transparent border-none outline-none text-primaryText text-sm font-bold placeholder-tertiaryText [&:-webkit-autofill]:bg-transparent [&:-webkit-autofill]:[transition:background-color_5000s_ease-in-out_0s] dark:[&:-webkit-autofill]:[-webkit-text-fill-color:#fff]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="ml-2 text-tertiaryText hover:text-primaryText transition-colors focus:outline-none cursor-pointer"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {/* Forgot password link below password field */}
              <div className="flex justify-end pt-1">
                <Link
                  to="/forgot-password"
                  className="text-xs font-bold text-[#5B4EE4] hover:text-[#4b40ce] hover:underline transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || isSuccess}
              className={`group relative mt-1 sm:mt-2 w-full text-white font-black py-3.5 sm:py-4 rounded-2xl active:scale-[0.98] transition-all flex items-center justify-center gap-2 text-sm shadow-[0_8px_25px_-8px_rgba(91,78,228,0.5)] hover:shadow-[0_12px_30px_-8px_rgba(91,78,228,0.7)] disabled:opacity-85 overflow-hidden cursor-pointer ${
                isSuccess
                  ? "bg-gradient-to-r from-emerald-600 to-teal-500 shadow-emerald-500/30"
                  : "bg-gradient-to-r from-[#5B4EE4] to-[#7E73ED]"
              }`}
            >
              <div className="absolute inset-0 w-full h-full bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 ease-in-out"></div>
              {isSuccess ? (
                <>
                  <CheckCircle2 size={18} className="animate-in zoom-in duration-200" />
                  <span>Signing In...</span>
                </>
              ) : loading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight
                    size={18}
                    className="group-hover:translate-x-1 transition-transform"
                  />
                </>
              )}
            </button>
          </form>

          <p className="text-center text-sm font-medium text-secondaryText mt-4 sm:mt-6 lg:mt-8">
            Don't have an account yet?{" "}
            <Link
              to={`/register${location.search}`}
              className="font-black text-primaryText hover:text-[#5B4EE4] transition-colors"
            >
              Create Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
