import { useEffect, useState } from "react";

import { supabase } from "@/integrations/supabase/client";

const LAST_USER_KEY = "echonotes-last-user";

function readLastUserId() {
  if (typeof localStorage === "undefined") return null;
  try {
    return localStorage.getItem(LAST_USER_KEY);
  } catch {
    return null;
  }
}

function rememberUser(session) {
  if (typeof localStorage === "undefined") return;
  try {
    const userId = session?.user?.id;
    if (userId) localStorage.setItem(LAST_USER_KEY, userId);
    else localStorage.removeItem(LAST_USER_KEY);
  } catch {
    // Authentication must remain usable when browser storage is unavailable.
  }
}

export function useAuth() {
  const [session, setSession] = useState(null);
  const [offlineUserId, setOfflineUserId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let settled = false;

    const finishLoading = (nextSession, { preserveOfflineIdentity = false } = {}) => {
      if (!active) return;
      setSession(nextSession ?? null);

      if (nextSession?.user?.id) {
        rememberUser(nextSession);
        setOfflineUserId(null);
      } else if (preserveOfflineIdentity && typeof navigator !== "undefined" && !navigator.onLine) {
        setOfflineUserId(readLastUserId());
      } else {
        setOfflineUserId(null);
      }

      setLoading(false);
    };

    const { data: sub } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;

      if (nextSession?.user?.id) {
        rememberUser(nextSession);
        setSession(nextSession);
        setOfflineUserId(null);
        setLoading(false);
      } else if (event === "SIGNED_OUT") {
        rememberUser(null);
        setSession(null);
        setOfflineUserId(null);
        setLoading(false);
      } else if (event !== "INITIAL_SESSION") {
        setSession(nextSession ?? null);
        setLoading(false);
      }
    });

    // Do not let a stalled auth-storage read keep the local workspace behind
    // the loading screen. The cached identity is only used while offline.
    const timeoutId = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      finishLoading(null, { preserveOfflineIdentity: true });
    }, 750);

    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) throw error;
        if (settled) {
          finishLoading(data.session);
          return;
        }
        settled = true;
        window.clearTimeout(timeoutId);
        finishLoading(data.session);
      })
      .catch(() => {
        if (!active || settled) return;
        settled = true;
        window.clearTimeout(timeoutId);
        finishLoading(null, { preserveOfflineIdentity: true });
      });

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
      sub.subscription.unsubscribe();
    };
  }, []);

  const user = session?.user ?? null;
  return { session, user, loading, offlineUserId, signedIn: !!user };
}
