import { Link } from "@tanstack/react-router";
import { Cloud, CloudOff, Loader2, Moon, RefreshCw, Sun } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useEcho } from "@/store/echo";
import { resolveTheme, usePreferences } from "@/store/preferences";

export function SyncBar() {
  const { user } = useAuth();
  const syncState = useEcho((s) => s.syncState);
  const dirty = useEcho((s) => s.dirty.length);
  const setPanel = useEcho((s) => s.setPanel);
  const theme = usePreferences((s) => s.theme);
  const setPreference = usePreferences((s) => s.setPreference);
  const resolved = resolveTheme(theme);

  return (
    <header className="flex h-[54px] shrink-0 items-center gap-3 border-b border-border bg-background px-6">
      <div className="flex min-w-0 items-center gap-2.5">
        {user ? (
          <>
            {syncState === "syncing" ? (
              <Loader2 className="size-4 shrink-0 animate-spin text-accent-text" />
            ) : syncState === "error" ? (
              <CloudOff className="size-4 shrink-0 text-destructive" />
            ) : (
              <Cloud className="size-4 shrink-0 text-success" />
            )}
            <span className="truncate text-xs font-medium text-muted-foreground tabular-nums">
              {syncState === "syncing"
                ? "Syncing changes…"
                : syncState === "error"
                  ? "Sync needs attention"
                  : dirty > 0
                    ? `${dirty} change${dirty === 1 ? "" : "s"} pending`
                    : "All notes synced"}
            </span>
          </>
        ) : (
          <>
            <CloudOff className="size-4 shrink-0 text-muted-foreground" />
            <span className="truncate text-xs font-medium text-muted-foreground">
              Local workspace · saved on this device
            </span>
          </>
        )}
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => setPreference("theme", resolved === "dark" ? "light" : "dark")}
          title={`Switch to ${resolved === "dark" ? "light" : "dark"} mode`}
          aria-label={`Switch to ${resolved === "dark" ? "light" : "dark"} mode`}
          className="flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-surface hover:text-foreground"
        >
          {resolved === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </button>

        {user ? (
          <button
            type="button"
            onClick={() => setPanel("sync")}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface"
          >
            <RefreshCw className="size-3.5 text-muted-foreground" />
            Sync
          </button>
        ) : (
          <Link
            to="/login"
            className="inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            Sign in to sync
          </Link>
        )}
      </div>
    </header>
  );
}
