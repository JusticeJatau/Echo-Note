import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  CircleHelp,
  Folder,
  FolderPlus,
  Menu,
  Moon,
  NotebookPen,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Star,
  Sun,
  Tag,
  Trash2,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import { useState } from "react";
import { useEcho } from "@/store/echo";
import { useAuth } from "@/hooks/useAuth";
import { resolveTheme, usePreferences } from "@/store/preferences";
import { useNotifications } from "@/store/notifications";
import { cn } from "@/lib/utils";

export function MobileHeader() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [folderName, setFolderName] = useState("");
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const {
    notes,
    folders,
    createFolder,
    createNote,
    setActiveNote,
    setCommandOpen,
    setPanel,
    setSearch,
  } = useEcho();
  const { user } = useAuth();
  const theme = usePreferences((s) => s.theme);
  const setPreference = usePreferences((s) => s.setPreference);
  const resolved = resolveTheme(theme);
  const unreadAlerts = useNotifications((s) => s.alerts.filter((a) => !a.read).length);
  const tags = [...new Set(notes.filter((n) => !n.is_deleted).flatMap((n) => n.tags ?? []))].sort();

  const closeAnd = (fn) => {
    setDrawerOpen(false);
    fn();
  };

  return (
    <>
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-sidebar px-3 safe-top lg:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open menu"
          className="flex size-11 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-surface"
        >
          <Menu className="size-5" />
        </button>

        <Link to="/app" className="flex items-center gap-2">
          <img src="/echo8v-logo.png" alt="EchoNotes" className="size-7 rounded-md object-contain" />
          <span className="text-sm font-semibold tracking-tight text-foreground">EchoNotes</span>
        </Link>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            aria-label="Search notes"
            className="flex size-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface hover:text-foreground"
          >
            <Search className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => {
              const note = createNote();
              setActiveNote(note.id);
              void navigate({ to: "/app" });
            }}
            aria-label="New note"
            className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Plus className="size-5" />
          </button>
        </div>
      </header>

      {drawerOpen && (
        <div
          className="fixed inset-0 z-[80] flex bg-black/55 backdrop-blur-xs lg:hidden"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            className="flex h-full w-[min(84vw,310px)] flex-col border-r border-border bg-sidebar safe-top safe-bottom"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-sidebar-border px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                <img src="/echo8v-logo.png" alt="EchoNotes" className="size-8 rounded-lg object-contain" />
                <div>
                  <p className="text-sm font-semibold text-foreground">EchoNotes</p>
                  <p className="text-[11px] text-muted-foreground">Echo8V Workspace</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPreference("theme", resolved === "dark" ? "light" : "dark")}
                  aria-label={`Switch to ${resolved === "dark" ? "light" : "dark"} mode`}
                  className="flex size-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface hover:text-foreground"
                >
                  {resolved === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close menu"
                  className="flex size-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface hover:text-foreground"
                >
                  <X className="size-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-3">
              <div className="space-y-1">
                {[
                  { to: "/app", label: "All Notes", icon: NotebookPen, exact: true },
                  { to: "/app/favorites", label: "Favorites", icon: Star, exact: false },
                  { to: "/app/trash", label: "Trash", icon: Trash2, exact: false },
                ].map((item) => {
                  const active = item.exact ? pathname === item.to : pathname.startsWith(item.to);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setDrawerOpen(false)}
                      className={cn(
                        "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition-colors",
                        active ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground" : "text-muted-foreground hover:bg-surface hover:text-foreground",
                      )}
                    >
                      <item.icon className={cn("size-4", active && "text-accent-text")} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>

              <div className="mt-5 flex items-center justify-between px-3 pb-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Folders</span>
                <button
                  type="button"
                  onClick={() => setCreatingFolder((v) => !v)}
                  aria-label="New folder"
                  className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-surface hover:text-foreground"
                >
                  <FolderPlus className="size-4" />
                </button>
              </div>

              {creatingFolder && (
                <form
                  className="mb-2 px-1"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!folderName.trim()) return;
                    createFolder(folderName.trim());
                    setFolderName("");
                    setCreatingFolder(false);
                  }}
                >
                  <input
                    autoFocus
                    value={folderName}
                    onChange={(e) => setFolderName(e.target.value)}
                    placeholder="Folder name"
                    className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none focus:border-ring"
                  />
                </form>
              )}

              <div className="space-y-0.5">
                {folders.map((folder) => {
                  const active = pathname === `/app/folders/${folder.id}`;
                  return (
                    <Link
                      key={folder.id}
                      to="/app/folders/$folderId"
                      params={{ folderId: folder.id }}
                      onClick={() => setDrawerOpen(false)}
                      className={cn(
                        "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition-colors",
                        active ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground" : "text-muted-foreground hover:bg-surface hover:text-foreground",
                      )}
                    >
                      <Folder className={cn("size-4", active && "text-accent-text")} />
                      <span className="truncate">{folder.name}</span>
                    </Link>
                  );
                })}
                {folders.length === 0 && !creatingFolder && (
                  <p className="px-3 py-1.5 text-xs text-muted-foreground">No folders yet</p>
                )}
              </div>

              {tags.length > 0 && (
                <div className="mt-5 border-t border-sidebar-border pt-3">
                  <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Tags</p>
                  <div className="space-y-0.5">
                    {tags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() =>
                          closeAnd(() => {
                            setSearch(`#${tag}`);
                            void navigate({ to: "/app" });
                          })
                        }
                        className="flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm text-muted-foreground hover:bg-surface hover:text-foreground"
                      >
                        <Tag className="size-3.5 text-brown" />
                        <span className="truncate">{tag}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-5 space-y-1 border-t border-sidebar-border pt-3">
                <button
                  type="button"
                  onClick={() => closeAnd(() => setPanel("sync"))}
                  className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground hover:bg-surface hover:text-foreground"
                >
                  <RefreshCw className="size-4" />
                  <span>Sync status</span>
                </button>
                <button
                  type="button"
                  onClick={() => closeAnd(() => setPanel("notifications"))}
                  className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground hover:bg-surface hover:text-foreground"
                >
                  <Bell className="size-4" />
                  <span className="flex-1 text-left">Alerts</span>
                  {unreadAlerts > 0 && (
                    <span className="rounded-full bg-destructive px-1.5 py-0.5 text-[10px] font-semibold text-destructive-foreground tabular-nums">
                      {unreadAlerts}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => closeAnd(() => setPanel("import"))}
                  className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground hover:bg-surface hover:text-foreground"
                >
                  <Upload className="size-4" />
                  <span>Import Markdown</span>
                </button>
                <button
                  type="button"
                  onClick={() => closeAnd(() => setPanel("help"))}
                  className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground hover:bg-surface hover:text-foreground"
                >
                  <CircleHelp className="size-4" />
                  <span>Help & feedback</span>
                </button>
                <Link
                  to="/app/settings"
                  onClick={() => setDrawerOpen(false)}
                  className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground hover:bg-surface hover:text-foreground"
                >
                  <Settings className="size-4" />
                  <span>Settings</span>
                </Link>
              </div>
            </div>

            <div className="border-t border-sidebar-border p-3">
              <Link
                to={user ? "/app/profile" : "/login"}
                onClick={() => setDrawerOpen(false)}
                className="flex min-h-12 items-center gap-3 rounded-xl border border-sidebar-border bg-card px-3 py-2"
              >
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                  {user ? (user.email ?? "U")[0].toUpperCase() : <UserRound className="size-4" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-foreground">
                    {user ? (user.user_metadata?.full_name ?? "Your account") : "Guest workspace"}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {user ? user.email : "Sign in to sync"}
                  </p>
                </div>
              </Link>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}

export function MobileNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const setPanel = useEcho((s) => s.setPanel);
  const isFolderRoute = pathname.startsWith("/app/folders/");

  const navItems = [
    { to: "/app", label: "Notes", icon: NotebookPen, active: pathname === "/app" },
    { to: null, label: "Folders", icon: Folder, active: isFolderRoute, onClick: () => setPanel("folders") },
    { to: "/app/favorites", label: "Favorites", icon: Star, active: pathname.startsWith("/app/favorites") },
    { to: "/app/trash", label: "Trash", icon: Trash2, active: pathname.startsWith("/app/trash") },
    { to: "/app/settings", label: "Settings", icon: Settings, active: pathname.startsWith("/app/settings") },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="grid shrink-0 grid-cols-5 border-t border-border bg-sidebar safe-bottom lg:hidden"
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const className = cn(
          "flex min-h-[54px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap",
          item.active ? "text-accent-text" : "text-muted-foreground hover:text-foreground",
        );

        if (!item.to) {
          return (
            <button key={item.label} type="button" onClick={item.onClick} className={className}>
              <Icon className={cn("size-5", item.active && "text-accent-text")} />
              <span>{item.label}</span>
            </button>
          );
        }

        return (
          <Link key={item.label} to={item.to} className={className}>
            <Icon className={cn("size-5", item.active && "text-accent-text")} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
