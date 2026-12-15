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

function readOfflineUserId() {
  return typeof navigator !== "undefined" && !navigator.onLine ? readLastUserId() : null;
}

export function useAuth() {
  const [session, setSession] = useState(null);
  const [offlineUserId, setOfflineUserId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let authResolved = false;
    let timeoutId;

    const applySession = (nextSession) => {
      if (!active) return;
      setSession(nextSession ?? null);
      rememberUser(nextSession);
      setOfflineUserId(null);
      setLoading(false);
    };

    const applyOfflineFallback = () => {
      if (!active) return;
      setSession(null);
      setOfflineUserId(readOfflineUserId());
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

    // Let the local workspace open even if auth storage is slow or unavailable.
    // A cached account identity is only used as a local-data key while offline.
    timeoutId = window.setTimeout(() => {
      if (!authResolved) applyOfflineFallback();
    }, 750);

    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!active || authResolved) return;
        if (error) throw error;
        authResolved = true;
        window.clearTimeout(timeoutId);
        applySession(data.session);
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
  return { session, user, loading, offlineUserId, signedIn: !!user };
}
