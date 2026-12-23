import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import { useToast } from "../../context/ToastContext";

/**
 * AuthEmailVerificationSync
 * Listens for email verification redirects (type=signup, verified=true, etc.)
 * and automatically synchronizes Supabase Auth email_confirmed_at with public.users.is_email_verified.
 */
export default function AuthEmailVerificationSync() {
  const { showToast } = useToast();
  const location = useLocation();
  const hasSyncedRef = useRef(false);

  useEffect(() => {
    const handleSync = async () => {
      const hash = window.location.hash || "";
      const search = window.location.search || "";
      const isVerificationUrl =
        hash.includes("type=signup") ||
        hash.includes("type=email_change") ||
        search.includes("type=signup") ||
        search.includes("verified=true");

      if (isVerificationUrl && !hasSyncedRef.current) {
        hasSyncedRef.current = true;
        try {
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

            showToast(
              "Email verified successfully! Your account is now active.",
              "success"
            );
          }
        } catch (err) {
          console.error("Failed to sync email verification status:", err);
        }
      }
    };

    handleSync();

    // Subscribe to auth state changes to keep public.users.is_email_verified in sync
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user?.email_confirmed_at) {
        try {
          const { data: profile } = await supabase
            .from("users")
            .select("id, is_email_verified")
            .eq("id", session.user.id)
            .maybeSingle();

          if (profile && !profile.is_email_verified) {
            await supabase
              .from("users")
              .update({
                is_email_verified: true,
                updated_at: new Date().toISOString(),
              })
              .eq("id", session.user.id);
          }

          // Throttle updating last_active_at in sessionStorage to once per 15 minutes
          const lastActiveKey = `bb_last_active_sync_${session.user.id}`;
          const lastSync = sessionStorage.getItem(lastActiveKey);
          const now = Date.now();
          if (!lastSync || now - Number(lastSync) > 15 * 60 * 1000) {
            sessionStorage.setItem(lastActiveKey, String(now));
            supabase
              .from("users")
              .update({ last_active_at: new Date().toISOString() })
              .eq("id", session.user.id)
              .then(() => {});
          }
        } catch (syncErr) {
          console.warn("Background verification sync error:", syncErr);
        }
      } else if (session?.user) {
        // Also update last_active_at for users whose email is not yet confirmed
        const lastActiveKey = `bb_last_active_sync_${session.user.id}`;
        const lastSync = sessionStorage.getItem(lastActiveKey);
        const now = Date.now();
        if (!lastSync || now - Number(lastSync) > 15 * 60 * 1000) {
          sessionStorage.setItem(lastActiveKey, String(now));
          supabase
            .from("users")
            .update({ last_active_at: new Date().toISOString() })
            .eq("id", session.user.id)
            .then(() => {});
        }
      }
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, [location, showToast]);

  return null;
}
