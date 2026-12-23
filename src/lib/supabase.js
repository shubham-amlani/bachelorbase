import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error("Missing Supabase URL or Publishable Key in environment variables.");
}

// Completely isolate PG Owner sessions from student user sessions
const isPgPortal =
  typeof window !== 'undefined' &&
  (window.location.hostname.startsWith('pg.') ||
   window.location.hostname.includes('owner') ||
   window.location.port === '5175' ||
   window.location.pathname.startsWith('/owner'));

// Initialize the client with domain/portal-specific auth storage key
export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    storageKey: isPgPortal ? 'bb-pg-owner-session' : 'bb-student-session',
    persistSession: true,
    autoRefreshToken: true,
  },
});