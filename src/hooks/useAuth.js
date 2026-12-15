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

function isOffline() {
  return typeof navigator !== "undefined" && !navigator.onLine;
}

export function useAuth() {
  const [session, setSession] = useState(null);
  const [offlineAtStart] = useState(isOffline);
  const [offlineUserId, setOfflineUserId] = useState(() => isOffline() ? readLastUserId() : null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let authResolved = false;
    let timeoutId;

    const applySession = (nextSession, preserveOfflineIdentity = false) => {
      if (!active) return;
      setSession(nextSession ?? null);

      if (nextSession?.user?.id) {
        rememberUser(nextSession);
        setOfflineUserId(null);
      } else if (preserveOfflineIdentity && isOffline()) {
        setOfflineUserId(readLastUserId());
      } else {
        rememberUser(null);
        setOfflineUserId(null);
      }

      setLoading(false);
    };

    const applyOfflineFallback = () => {
      if (!active) return;
      setSession(null);
      setOfflineUserId(isOffline() ? readLastUserId() : null);
      setLoading(false);
    };

    const { data: sub } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;

      if (nextSession?.user?.id) {
        authResolved = true;
        window.clearTimeout(timeoutId);
        applySession(nextSession);
      } else if (event === "SIGNED_OUT") {
        authResolved = true;
        window.clearTimeout(timeoutId);
        applySession(null);
      } else if (event !== "INITIAL_SESSION") {
        setSession(nextSession ?? null);
        setLoading(false);
      }
    });

    // Keep auth storage from blocking startup. The workspace itself is local.
    timeoutId = window.setTimeout(() => {
      if (!authResolved) applyOfflineFallback();
    }, 750);

    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!active || authResolved) return;
        if (error) throw error;
        authResolved = true;
        window.clearTimeout(timeoutId);
        applySession(data.session, !data.session && isOffline());
      })
      .catch(() => {
        if (!active || authResolved) return;
        authResolved = true;
        window.clearTimeout(timeoutId);
        applyOfflineFallback();
      });

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
      sub.subscription.unsubscribe();
    };
  }, []);

  const user = session?.user ?? null;
  return { session, user, loading, offlineAtStart, offlineUserId, signedIn: !!user };
}
