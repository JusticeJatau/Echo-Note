import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  ChevronRight,
  Folder as FolderIcon,
  FolderPlus,
  NotebookPen,
  Search,
  Star,
  Trash2,
  ShieldCheck,
  Bell,
  CircleHelp,
  Settings,
  Tag,
  Upload,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useEcho } from "@/store/echo";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { useNotifications } from "@/store/notifications";

const links = [
  { to: "/app", label: "All Notes", icon: NotebookPen, exact: true },
  { to: "/app/favorites", label: "Favorites", icon: Star, exact: false },
  { to: "/app/trash", label: "Trash", icon: Trash2, exact: false },
];

export function AppSidebar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const { notes, folders, createFolder, setCommandOpen, setPanel, setSearch, sidebarOpen, toggleSidebar, setSidebarOpen } = useEcho();
  const { user } = useAuth();
  const [newFolder, setNewFolder] = useState(false);
  const [name, setName] = useState("");
  const unreadAlerts = useNotifications((state) => state.alerts.filter((alert) => !alert.read).length);

  const counts = {
    "/app": notes.filter((n) => !n.is_deleted).length,
    "/app/favorites": notes.filter((n) => n.is_favorite && !n.is_deleted).length,
    "/app/trash": notes.filter((n) => n.is_deleted).length,
  };
  const tags = [...new Set(notes.filter((n) => !n.is_deleted).flatMap((note) => note.tags ?? []))].sort();

  useEffect(() => {
    const saved = localStorage.getItem("echonotes-sidebar-open");
    if (saved !== null) setSidebarOpen(saved === "true");
  }, [setSidebarOpen]);

  return (
    <aside className={cn("hidden h-full shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 lg:flex", sidebarOpen ? "w-[260px]" : "w-[72px]")}>
      <div className={cn("flex items-center gap-2.5 py-4", sidebarOpen ? "px-4" : "flex-col px-3")}>
        <Link to="/app" className="flex min-w-0 items-center gap-2.5">
          <img src="/echo8v-logo.png" alt="EchoNotes" className="size-8 shrink-0 rounded-lg object-contain" />
          {sidebarOpen && <span className="truncate text-base font-semibold tracking-tight text-sidebar-foreground">EchoNotes</span>}
        </Link>
        <button
          type="button"
          onClick={toggleSidebar}
          title={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
          aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
          className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface hover:text-foreground", sidebarOpen && "ml-auto")}
        >
          {sidebarOpen ? <PanelLeftClose className="size-4" /> : <PanelLeftOpen className="size-4" />}
        </button>
      </div>

      <div className={sidebarOpen ? "px-3" : "px-3"}>
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          title="Search notes (⌘K)"
          className={cn("flex h-9 w-full items-center rounded-lg border border-sidebar-border bg-card text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground", sidebarOpen ? "gap-2 px-3" : "justify-center px-2")}
        >
          <Search className="size-3.5 shrink-0" />
          {sidebarOpen && (
            <>
              <span className="flex-1 truncate text-left">Search notes…</span>
              <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                ⌘K
              </kbd>
            </>
          )}
        </button>
      </div>

      <nav className="mt-4 space-y-0.5 px-3">
        {links.map((link) => {
          const active = link.exact ? pathname === link.to : pathname.startsWith(link.to);
          return (
            <Link
              key={link.to}
              to={link.to}
              title={link.label}
              className={cn(
                "flex h-9 items-center rounded-lg text-[13px] transition-colors",
                sidebarOpen ? "gap-3 px-3" : "justify-center px-2",
                active
                  ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-surface/80 hover:text-foreground",
              )}
            >
              <link.icon className={cn("size-4 shrink-0", active && "text-accent-text")} />
              {sidebarOpen && (
                <>
                  <span className="flex-1 truncate">{link.label}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{counts[link.to]}</span>
                </>
              )}
            </Link>
          );
        })}
      </nav>

      {sidebarOpen && (
        <>
          <div className="mt-6 flex items-center justify-between px-4 pb-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Folders
            </span>
            <button
              type="button"
              onClick={() => setNewFolder((v) => !v)}
              className="flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface hover:text-foreground"
              aria-label="New folder"
              title="New folder"
            >
              <FolderPlus className="size-3.5" />
            </button>
          </div>

          <div className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-3">
            {newFolder && (
              <form
                className="px-1 py-1.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!name.trim()) return;
                  createFolder(name.trim());
                  setName("");
                  setNewFolder(false);
                }}
              >
                <input
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Folder name"
                  className="h-8 w-full rounded-md border border-input bg-card px-2.5 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:border-ring"
                />
              </form>
            )}
            {folders.map((folder) => {
              const active = pathname === `/app/folders/${folder.id}`;
              const count = notes.filter((n) => n.folder_id === folder.id && !n.is_deleted).length;
              return (
                <Link
                  key={folder.id}
                  to="/app/folders/$folderId"
                  params={{ folderId: folder.id }}
                  className={cn(
                    "flex h-8.5 items-center gap-2.5 rounded-lg px-3 text-[13px] transition-colors",
                    active
                      ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
                      : "text-muted-foreground hover:bg-surface/80 hover:text-foreground",
                  )}
                >
                  <FolderIcon className={cn("size-4 shrink-0", active && "text-accent-text")} />
                  <span className="flex-1 truncate">{folder.name}</span>
                  <span className="text-xs tabular-nums">{count}</span>
                </Link>
              );
            })}
            {folders.length === 0 && !newFolder && (
              <p className="px-3 py-1.5 text-xs text-muted-foreground">No folders yet.</p>
            )}

            {tags.length > 0 && (
              <div className="mt-5 border-t border-sidebar-border pt-3">
                <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                  Tags
                </p>
                {tags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      setSearch(`#${tag}`);
                      void navigate({ to: "/app" });
                    }}
                    className="flex h-8 w-full items-center gap-2 rounded-lg px-3 text-xs text-muted-foreground transition-colors hover:bg-surface/80 hover:text-foreground"
                  >
                    <Tag className="size-3.5 shrink-0 text-brown" />
                    <span className="truncate">{tag}</span>
                    <span className="ml-auto tabular-nums">
                      {notes.filter((note) => (note.tags ?? []).includes(tag) && !note.is_deleted).length}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {!sidebarOpen && <div className="flex-1" />}

      {sidebarOpen && (
        <div className="mx-3 mb-2.5 flex items-center gap-2.5 rounded-lg border border-sidebar-border bg-card/70 px-3 py-2">
          <ShieldCheck className="size-4 shrink-0 text-success" />
          <p className="text-[11px] leading-tight text-muted-foreground">
            Saved locally on this device
          </p>
        </div>
      )}

      <div className={cn("mb-2 grid gap-1", sidebarOpen ? "grid-cols-4 px-3" : "grid-cols-1 px-3")}>
        <Link
          to="/app/settings"
          title="Settings"
          className="flex flex-col items-center gap-1 rounded-lg py-2 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-surface hover:text-foreground"
        >
          <Settings className="size-4" />
          {sidebarOpen && <span>Settings</span>}
        </Link>
        {[
          [Bell, "Alerts", () => setPanel("notifications")],
          [CircleHelp, "Help", () => setPanel("help")],
          [Upload, "Import", () => setPanel("import")],
        ].map(([Icon, label, action]) => (
          <button
            key={label}
            type="button"
            onClick={action}
            title={label}
            className="relative flex flex-col items-center gap-1 rounded-lg py-2 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-surface hover:text-foreground"
          >
            <Icon className="size-4" />
            {sidebarOpen && <span>{label}</span>}
            {label === "Alerts" && unreadAlerts > 0 ? (
              <span className="absolute right-2 top-1 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-semibold leading-4 text-destructive-foreground tabular-nums">
                {unreadAlerts > 9 ? "9+" : unreadAlerts}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      <Link
        to={user ? "/app/profile" : "/login"}
        title={user ? user.email : "Sign in"}
        className={cn("mx-3 mb-3 flex items-center rounded-xl border border-sidebar-border bg-card py-2 transition-colors hover:border-primary/40", sidebarOpen ? "gap-2.5 px-3" : "justify-center px-2")}
      >
        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
          {(user?.email ?? "G")[0].toUpperCase()}
        </div>
        {sidebarOpen && (
          <>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-foreground">
                {user ? (user.user_metadata?.full_name ?? "Your account") : "Guest workspace"}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {user ? user.email : "Sign in to sync"}
              </p>
            </div>
            <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
          </>
        )}
      </Link>
    </aside>
  );
}
