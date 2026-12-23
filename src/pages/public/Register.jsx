import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Mail,
  Lock,
  User,
  Phone,
  ArrowRight,
  Loader2,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import { GoogleLogin } from "@react-oauth/google";
import { useToast } from "../../context/ToastContext";

export default function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isDark, setIsDark] = useState(false);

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

  const getReturnToUrl = () => {
    const searchParams = new URLSearchParams(location.search);
    const redirectTo = searchParams.get("redirect");
    const stateReturn = location.state?.returnTo || location.state?.from;
    const sessionReturn = sessionStorage.getItem("returnTo");

    sessionStorage.removeItem("returnTo");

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

  // Check if user is already logged in, redirect to destination
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        const returnTo = getReturnToUrl();
        navigate(returnTo, { replace: true });
      }
    });
  }, [location, navigate]);

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);

    const cleanName = (formData.fullName || "").trim();
    const cleanEmail = (formData.email || "").trim().toLowerCase();
    const cleanPhone = (formData.phone || "").replace(/\D/g, "").slice(-10);
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    // 1. Validation checks
    if (!cleanName || cleanName.length < 2) {
      setLoading(false);
      showToast("Please enter your full name (at least 2 characters).", "error");
      return;
    }

    if (!cleanEmail || !emailRegex.test(cleanEmail)) {
      setLoading(false);
      showToast("Please enter a valid email address.", "error");
      return;
    }

    if (cleanPhone.length !== 10) {
      setLoading(false);
      showToast("Please enter a valid 10-digit phone number.", "error");
      return;
    }

    if (!formData.password || formData.password.length < 8) {
      setLoading(false);
      showToast("Password must be at least 8 characters long.", "error");
      return;
    }

    try {
      // 2. Check if email is already registered in public.users
      const { data: existingEmailUser } = await supabase
        .from("users")
        .select("id, email")
        .ilike("email", cleanEmail)
        .limit(1)
        .maybeSingle();

      if (existingEmailUser) {
        setLoading(false);
        showToast(
          "An account with this email already exists. Please log in or use Google Login if you registered with Google.",
          "error"
        );
        return;
      }

      // 3. Check if phone number is already registered in public.users
      const { data: existingPhoneUser } = await supabase
        .from("users")
        .select("id, phone_number")
        .or(`phone_number.eq.${cleanPhone},phone_number.ilike.%${cleanPhone}%`)
        .limit(1)
        .maybeSingle();

      if (existingPhoneUser) {
        setLoading(false);
        showToast(
          "This phone number is already registered with another account. Please log in or use a different number.",
          "error"
        );
        return;
      }

      // 4. Proceed with Supabase Auth sign up with dynamic emailRedirectTo
      const redirectUrl = `${window.location.origin}/login?verified=true`;
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password: formData.password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            full_name: cleanName,
            phone_number: cleanPhone,
          },
        },
      });

      if (error) {
        const msg = (error.message || "").toLowerCase();
        if (msg.includes("already registered") || msg.includes("already exists")) {
          setLoading(false);
          showToast(
            "An account with this email already exists. Please log in or use 'Forgot password?'.",
            "error"
          );
          return;
        }
        if (msg.includes("password should be at least")) {
          setLoading(false);
          showToast("Password must be at least 8 characters long.", "error");
          return;
        }
        throw error;
      }

      // 5. Supabase email obfuscation check:
      // When email confirmation is enabled in Supabase, duplicate signups return user with identities: []
      if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setLoading(false);
        showToast(
          "An account with this email already exists. Please log in or use Google Login.",
          "error"
        );
        return;
      }

      // 6. Explicitly upsert public.users to guarantee the database record exists immediately
      if (data?.user) {
        await supabase
          .from("users")
          .upsert(
            {
              id: data.user.id,
              email: cleanEmail,
              full_name: cleanName,
              phone_number: cleanPhone,
              is_email_verified: false,
              is_phone_verified: true,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "id" }
          );
      }

      setIsSuccess(true);
      showToast(
        "Account created! A verification link has been sent to your email. Please verify before signing in.",
        "success"
      );
      setTimeout(() => {
        const searchParams = new URLSearchParams(location.search);
        const redirectParam = searchParams.get("redirect");
        navigate(`/login?check_email=true${redirectParam ? `&redirect=${encodeURIComponent(redirectParam)}` : ""}`);
      }, 1500);
    } catch (err) {
      let errorMsg = err?.message;
      if (!errorMsg || errorMsg === "{}" || typeof errorMsg !== "string") {
        errorMsg = "Unable to create account. Please check your details and try again.";
      }
      showToast(errorMsg, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: "google",
      token: credentialResponse.credential,
    });

    setLoading(false);

    if (error) {
      showToast(error.message, "error");
    } else {
      if (data?.user) {
        const gEmail = (data.user.email || "").trim().toLowerCase();
        const gName =
          data.user.user_metadata?.full_name ||
          data.user.user_metadata?.name ||
          formData.fullName.trim() ||
          gEmail.split("@")[0];

        // Google authentication guarantees verified email
        await supabase
          .from("users")
          .upsert(
            {
              id: data.user.id,
              email: gEmail,
              full_name: gName,
              is_email_verified: true,
              is_verified: true,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "id" }
          );
      }
      setIsSuccess(true);
      showToast("Account connected via Google! Welcome to BachelorBase.", "success");
      const returnTo = getReturnToUrl();
      setTimeout(() => navigate(returnTo, { replace: true }), 300);
    }
  };

  return (
    <div className="w-full min-h-screen flex bg-mainBg font-sans relative selection:bg-[#5B4EE4] selection:text-white">

      {/* LEFT COLUMN: Premium Form */}
      <div className="w-full lg:w-[55%] xl:w-1/2 flex flex-col items-center justify-center p-6 sm:p-12 relative overflow-y-auto">
        {/* Form Container */}
        <div className="w-full max-w-[400px] flex flex-col my-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="flex flex-col mb-8 text-center sm:text-left">
            <h1 className="text-3xl sm:text-4xl font-black text-primaryText tracking-tight mb-2">
              Create Account
            </h1>
            <p className="text-sm font-medium text-secondaryText">
              Join the ecosystem to save properties and find flatmates.
            </p>
          </div>

          {/* Official Google Login Component - Safe Auto Width */}
          <div className="flex justify-center mb-6">
            <div className="rounded-md transition-shadow hover:shadow-md bg-white dark:bg-[#131314]">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => showToast("Google Registration Failed", "error")}
                theme={isDark ? "filled_black" : "outline"}
                size="large"
                shape="rectangular"
                text="signup_with"
              />
            </div>
          </div>

          <div className="flex items-center mb-6 opacity-60">
            <div className="flex-grow border-t border-cardBorder"></div>
            <span className="px-4 text-[10px] uppercase tracking-widest font-black text-secondaryText">
              Or register with email
            </span>
            <div className="flex-grow border-t border-cardBorder"></div>
          </div>

          <form onSubmit={handleRegister} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-black text-secondaryText uppercase tracking-widest ml-1">
                Full Name
              </label>
              <div className="group flex items-center bg-surface border border-cardBorder rounded-2xl px-4 py-3.5 focus-within:border-[#5B4EE4] focus-within:ring-4 focus-within:ring-[#5B4EE4]/10 transition-all shadow-sm">
                <User
                  size={18}
                  className="text-tertiaryText mr-3 shrink-0 group-focus-within:text-[#5B4EE4] transition-colors"
                />
                <input
                  type="text"
                  required
                  placeholder="Shubham Amlani"
                  value={formData.fullName}
                  onChange={(e) =>
                    setFormData({ ...formData, fullName: e.target.value })
                  }
                  className="w-full bg-transparent border-none outline-none text-primaryText text-sm font-bold placeholder-tertiaryText [&:-webkit-autofill]:bg-transparent [&:-webkit-autofill]:[transition:background-color_5000s_ease-in-out_0s] dark:[&:-webkit-autofill]:[-webkit-text-fill-color:#fff]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-black text-secondaryText uppercase tracking-widest ml-1">
                  Email Address
                </label>
                <div className="group flex items-center bg-surface border border-cardBorder rounded-2xl px-4 py-3.5 focus-within:border-[#5B4EE4] focus-within:ring-4 focus-within:ring-[#5B4EE4]/10 transition-all shadow-sm">
                  <Mail
                    size={18}
                    className="text-tertiaryText mr-3 shrink-0 group-focus-within:text-[#5B4EE4] transition-colors"
                  />
                  <input
                    type="email"
                    required
                    placeholder="name@example.com"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className="w-full bg-transparent border-none outline-none text-primaryText text-sm font-bold placeholder-tertiaryText [&:-webkit-autofill]:bg-transparent [&:-webkit-autofill]:[transition:background-color_5000s_ease-in-out_0s] dark:[&:-webkit-autofill]:[-webkit-text-fill-color:#fff]"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-black text-secondaryText uppercase tracking-widest ml-1">
                  Phone Number
                </label>
                <div className="group flex items-center bg-surface border border-cardBorder rounded-2xl px-4 py-3.5 focus-within:border-[#5B4EE4] focus-within:ring-4 focus-within:ring-[#5B4EE4]/10 transition-all shadow-sm">
                  <Phone
                    size={18}
                    className="text-tertiaryText mr-3 shrink-0 group-focus-within:text-[#5B4EE4] transition-colors"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="98765 43210"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        phone: e.target.value.replace(/\D/g, ""),
                      })
                    }
                    className="w-full bg-transparent border-none outline-none text-primaryText text-sm font-bold placeholder-tertiaryText [&:-webkit-autofill]:bg-transparent [&:-webkit-autofill]:[transition:background-color_5000s_ease-in-out_0s] dark:[&:-webkit-autofill]:[-webkit-text-fill-color:#fff]"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 mt-1">
              <div className="flex items-center justify-between ml-1">
                <label className="text-[11px] font-black text-secondaryText uppercase tracking-widest">
                  Create a Password
                </label>
                {formData.password.length > 0 && (
                  <span
                    className={`text-[10px] font-bold transition-colors ${
                      formData.password.length >= 8
                        ? "text-emerald-500"
                        : "text-amber-500"
                    }`}
                  >
                    {formData.password.length >= 8
                      ? "✓ At least 8 characters"
                      : `${formData.password.length}/8 characters`}
                  </span>
                )}
              </div>
              <div className="group flex items-center bg-surface border border-cardBorder rounded-2xl px-4 py-3.5 focus-within:border-[#5B4EE4] focus-within:ring-4 focus-within:ring-[#5B4EE4]/10 transition-all shadow-sm">
                <Lock
                  size={18}
                  className="text-tertiaryText mr-3 shrink-0 group-focus-within:text-[#5B4EE4] transition-colors"
                />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  placeholder="At least 8 characters"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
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
              <p className="text-[11px] text-tertiaryText ml-1 font-medium">
                Must be at least 8 characters long.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading || isSuccess}
              className={`group relative mt-4 w-full text-white font-black py-4 rounded-2xl active:scale-[0.98] transition-all flex items-center justify-center gap-2 text-sm shadow-[0_8px_25px_-8px_rgba(91,78,228,0.5)] hover:shadow-[0_12px_30px_-8px_rgba(91,78,228,0.7)] disabled:opacity-85 overflow-hidden cursor-pointer ${
                isSuccess
                  ? "bg-gradient-to-r from-emerald-600 to-teal-500 shadow-emerald-500/30"
                  : "bg-gradient-to-r from-[#5B4EE4] to-[#7E73ED]"
              }`}
            >
              <div className="absolute inset-0 w-full h-full bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 ease-in-out"></div>
              {isSuccess ? (
                <>
                  <CheckCircle2 size={18} className="animate-in zoom-in duration-200" />
                  <span>Account Created!</span>
                </>
              ) : loading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <>
                  <span>Create Account</span>
                  <ArrowRight
                    size={18}
                    className="group-hover:translate-x-1 transition-transform"
                  />
                </>
              )}
            </button>
          </form>

          <p className="text-center text-sm font-medium text-secondaryText mt-8">
            Already have an account?{" "}
            <Link
              to={`/login${location.search}`}
              className="font-black text-primaryText hover:text-[#5B4EE4] transition-colors"
            >
              Sign In
            </Link>
          </p>
        </div>
      </div>

      {/* RIGHT COLUMN: Immersive Branding (Reversed for Register) */}
      <div className="hidden lg:flex w-[45%] xl:w-1/2 bg-zinc-900 relative overflow-hidden flex-col justify-center p-12 xl:p-20">
        <img
          src="https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80"
          alt="Premium Living Space"
          className="absolute inset-0 w-full h-full object-cover opacity-60 transition-transform duration-[30s] hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/40 to-transparent"></div>
        <div className="absolute inset-0 bg-gradient-to-l from-[#09090b]/90 to-transparent"></div>

        <div className="relative z-10 flex flex-col gap-6 max-w-lg my-auto ml-auto text-right">
          <div className="w-12 h-1.5 bg-[#5B4EE4] rounded-full mb-2 ml-auto"></div>
          <h2 className="text-4xl xl:text-5xl font-black text-white leading-[1.15] tracking-tight">
            Elevate your living experience today.
          </h2>
          <p className="text-zinc-300 font-medium text-base md:text-lg mt-2 leading-relaxed">
            Create an account to securely save favorite properties, review
            flatmate matches, and access verified listings instantly.
          </p>

          <div className="flex items-center justify-end gap-6 mt-4 pt-8 border-t border-white/10">
            <div className="flex items-center gap-2">
              <span className="text-white text-sm font-bold tracking-wide">
                Privacy Protected
              </span>
              <ShieldCheck className="text-[#5B4EE4]" size={24} />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-white text-sm font-bold tracking-wide">
                Instant Access
              </span>
              <CheckCircle2 className="text-[#5B4EE4]" size={24} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
