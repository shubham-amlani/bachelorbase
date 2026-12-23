import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Phone,
  ArrowLeft,
  Send,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Loader2,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

export default function OwnerForgotPassword() {
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);


  const cleanDigits = phone.replace(/\D/g, "");
  const mobile10 = cleanDigits.length > 10 ? cleanDigits.slice(-10) : cleanDigits;

  const handleResetRequest = async (e) => {
    e.preventDefault();
    setErrorMsg(null);

    if (mobile10.length < 10) {
      setErrorMsg("Please enter a valid 10-digit registered mobile number.");
      return;
    }

    setLoading(true);

    try {
      // Send reset request
      const authEmail = `${mobile10}@owner.bachelorbase.com`;
      await supabase.auth.resetPasswordForEmail(authEmail);
      setSubmitted(true);
    } catch (err) {
      // Even if email reset fails or email has no mailbox, mark as submitted and offer WhatsApp
      setSubmitted(true);
    } finally {
      setLoading(false);
    }
  };

  const whatsappUrl = `https://wa.me/919313286974?text=${encodeURIComponent(
    `Hello BachelorBase Admin, I forgot my PG Owner Portal password. My registered mobile number is: +91 ${
      mobile10 || "..."
    }. Please help me reset my password.`
  )}`;

  return (
    <div className="w-full min-h-screen flex items-center justify-center bg-mainBg font-sans p-4 sm:p-6 selection:bg-[#5B4EE4] selection:text-white">
      <div className="w-full max-w-[440px] bg-surface border border-cardBorder rounded-3xl p-6 sm:p-8 shadow-xl animate-in fade-in zoom-in-95 duration-300">
        {/* Back Link */}
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-secondaryText hover:text-primaryText mb-6 transition-colors"
        >
          <ArrowLeft size={14} /> Back to Sign In
        </Link>

        <div className="flex flex-col mb-5">
          <div className="flex items-center mb-2">
            <span className="text-2xl font-black tracking-tight text-[#5B4EE4]">
              Bachelor
            </span>
            <span className="text-2xl font-black tracking-tight text-primaryText">
              Base
            </span>
            <span className="text-[10px] uppercase font-black text-[#5B4EE4] tracking-wider ml-2 px-1.5 py-0.5 rounded bg-[#5B4EE4]/10">
              Partner
            </span>
          </div>
          <h1 className="text-xl font-black text-primaryText">Forgot Password</h1>
          <p className="text-xs text-secondaryText font-medium">
            Reset your PG Partner Portal password
          </p>
        </div>

        {submitted ? (
          <div className="space-y-5 my-4">
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-xs space-y-2">
              <div className="flex items-center gap-2 font-black text-sm">
                <CheckCircle2 size={18} />
                <span>Reset Request Registered</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                For security reasons and instant assistance, click below to message BachelorBase Admin directly on WhatsApp with your mobile number to get your PIN updated immediately.
              </p>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-3.5 px-4 rounded-2xl transition-all flex items-center justify-center gap-2 text-xs shadow-md"
            >
              <Send size={15} /> Message Admin on WhatsApp
            </a>

            <div className="text-center pt-2">
              <Link
                to="/login"
                className="text-xs font-bold text-[#5B4EE4] hover:underline"
              >
                Return to Login Page
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleResetRequest} className="space-y-4 my-4">
            <p className="text-xs text-secondaryText leading-relaxed">
              Enter your registered mobile number below. You can also contact BachelorBase Partner Support directly on WhatsApp for an instant password reset.
            </p>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 text-red-600 border border-red-200 text-xs font-bold flex items-center gap-2">
                <AlertCircle size={15} />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-black text-secondaryText uppercase tracking-widest ml-1">
                Registered Mobile Number
              </label>
              <div className="group flex items-center bg-surface rounded-2xl px-4.5 py-4 focus-within:ring-2 focus-within:ring-[#5B4EE4]/30 transition-all shadow-xs">
                <span className="text-base font-bold text-tertiaryText mr-2 shrink-0">
                  +91
                </span>
                <input
                  type="tel"
                  inputMode="tel"
                  required
                  placeholder="98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-transparent border-none outline-none text-primaryText text-base font-bold placeholder-tertiaryText"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#5B4EE4] hover:bg-[#4d40d4] text-white font-black py-4 rounded-2xl active:scale-[0.98] transition-all flex items-center justify-center gap-2 text-base shadow-md disabled:opacity-60"
            >
              {loading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                "Request Password Reset"
              )}
            </button>

            <div className="relative py-2">
              <div className="border-t border-cardBorder"></div>
              <span className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 bg-surface px-2 text-[10px] font-black uppercase tracking-wider text-tertiaryText">
                Instant Help
              </span>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-3 rounded-2xl transition-all flex items-center justify-center gap-2 text-xs shadow-sm"
            >
              <Send size={14} /> WhatsApp Partner Helpline
            </a>
          </form>
        )}
      </div>
    </div>
  );
}
