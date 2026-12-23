import React, { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const AuthContext = createContext({
  user: null,
  session: null,
  profile: null,
  loading: true,
  isPhoneVerified: false,
  isEmailVerified: false,
  signOut: async () => {},
  refreshProfile: async () => {},
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (userId) => {
    if (!userId) {
      setProfile(null);
      return null;
    }
    try {
      const { data } = await supabase
        .from("users")
        .select("id, email, full_name, phone_number, is_phone_verified, is_email_verified, role, is_blacklisted")
        .eq("id", userId)
        .maybeSingle();
      setProfile(data || null);
      return data || null;
    } catch (err) {
      console.warn("AuthContext: Error fetching profile", err);
      return null;
    }
  };

  useEffect(() => {
    let isMounted = true;

    // Safety timeout in case getSession takes unusually long
    const timeout = setTimeout(() => {
      if (isMounted) setLoading(false);
    }, 3000);

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (!isMounted) return;
        clearTimeout(timeout);
        setSession(session);
        setUser(session?.user || null);
        if (session?.user) {
          fetchProfile(session.user.id).finally(() => {
            if (isMounted) setLoading(false);
          });
        } else {
          setLoading(false);
        }
      })
      .catch((err) => {
        console.warn("AuthContext: getSession error", err);
        if (isMounted) {
          clearTimeout(timeout);
          setLoading(false);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!isMounted) return;
      setSession(newSession);
      setUser(newSession?.user || null);
      if (newSession?.user) {
        await fetchProfile(newSession.user.id);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      isMounted = false;
      clearTimeout(timeout);
      subscription?.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
  };

  const refreshProfile = async () => {
    if (user?.id) {
      return await fetchProfile(user.id);
    }
    return null;
  };

  const isPhoneVerified = Boolean(
    profile?.is_phone_verified || user?.phone || user?.user_metadata?.phone_verified
  );
  const isEmailVerified = Boolean(
    profile?.is_email_verified || user?.email_confirmed_at
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        isPhoneVerified,
        isEmailVerified,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
