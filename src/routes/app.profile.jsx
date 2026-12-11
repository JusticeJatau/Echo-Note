import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useEcho } from "@/store/echo";
import { copyWorkspaceToGuest } from "@/lib/offlineDB";
import { usePreferences } from "@/store/preferences";
import { useEffect, useState } from "react";
import { getBillingOverview } from "@/lib/billing";

export const Route = createFileRoute("/app/profile")({
  component: ProfilePage,
});

function ProfilePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const setSyncState = useEcho((s) => s.setSyncState);
  const keepDataAfterLogout = usePreferences((s) => s.keepDataAfterLogout);
  const [billing, setBilling] = useState(null);
  const [editingName, setEditingName] = useState(false);
  const [fullName, setFullName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    setFullName(user?.user_metadata?.["full_name"] ?? "");
  }, [user?.user_metadata?.["full_name"]]);

  useEffect(() => {
    if (!user) return setBilling(null);
    let cancelled = false;
    void getBillingOverview(user.id)
      .then((overview) => {
        if (!cancelled) setBilling(overview);
      })
      .catch((error) => console.error("Could not load plan", error));
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  async function saveProfileName(event) {
    event.preventDefault();
    if (!user || savingName) return;
    setSavingName(true);
    setStatusMessage("");
    const { error } = await supabase.auth.updateUser({ data: { full_name: fullName.trim() } });
    setSavingName(false);
    if (error) {
      setStatusMessage(error.message);
      return;
    }
    setEditingName(false);
    setStatusMessage("Display name updated.");
  }

  async function signOut() {
    if (user && keepDataAfterLogout) await copyWorkspaceToGuest(`user:${user.id}`);
    await supabase.auth.signOut();
    setSyncState("offline");
    void navigate({ to: keepDataAfterLogout ? "/app" : "/login", replace: true });
  }

  const name = user?.user_metadata?.["full_name"] || "Your account";

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 md:px-10 md:py-8">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>

        <div className="mt-7 rounded-xl border border-border bg-card p-6">
          {user ? (
            <>
              <div className="flex items-center gap-4">
                <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-primary text-lg font-semibold text-primary-foreground">
                  {(user.email ?? "U")[0].toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-foreground">{name}</p>
                  <p className="truncate text-sm text-muted-foreground">{user.email}</p>
                </div>
              </div>

              {editingName ? (
                <form onSubmit={saveProfileName} className="mt-5 flex flex-col gap-2 sm:flex-row">
                  <input
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    placeholder="Display name"
                    className="h-11 flex-1 rounded-lg border border-input bg-surface px-3.5 text-sm outline-none focus:border-ring"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={savingName}
                      className="min-h-11 flex-1 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50 sm:flex-none"
                    >
                      {savingName ? "Saving…" : "Save"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingName(false);
                        setFullName(user?.user_metadata?.["full_name"] ?? "");
                      }}
                      className="min-h-11 rounded-lg border border-border px-4 text-sm hover:bg-surface"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setStatusMessage("");
                    setEditingName(true);
                  }}
                  className="mt-5 min-h-11 w-full rounded-lg border border-border px-4 py-2 text-sm font-medium transition-colors hover:bg-surface"
                >
                  Edit profile
                </button>
              )}

              {statusMessage ? <p className="mt-2 text-xs text-accent-text">{statusMessage}</p> : null}

              <div className="mt-5 divide-y divide-border rounded-xl border border-border bg-surface/50 px-4 text-sm">
                <p className="flex justify-between py-3">
                  <span className="text-muted-foreground">Plan</span>
                  <span className="font-medium capitalize">{billing?.plan ?? "Basic"}</span>
                </p>
                <p className="flex justify-between py-3">
                  <span className="text-muted-foreground">Cloud notes</span>
                  <span className="tabular-nums">
                    {billing?.usage.cloudNotes ?? "—"}
                    {billing?.plan === "pro" ? "" : " / 100"}
                  </span>
                </p>
                <p className="flex justify-between py-3">
                  <span className="text-muted-foreground">Devices</span>
                  <span className="tabular-nums">
                    {billing?.devices.length ?? "—"} / {billing?.plan === "pro" ? 5 : 2}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={signOut}
                className="mt-6 min-h-11 rounded-lg border border-border px-4 py-2 text-sm font-medium transition-colors hover:border-destructive/50 hover:text-destructive"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                You're browsing as a guest. Your notes live on this device only.
              </p>
              <Link
                to="/login"
                className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                Sign in to sync
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
