import { Plus, Search, Star, RotateCcw, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { NoteEditor } from "@/components/NoteEditor";
import { preview, relativeTime, searchNotes, useEcho } from "@/store/echo";
import { cn } from "@/lib/utils";

function Highlight({ text, query }) {
  const value = query.trim().replace(/^#/, "");
  if (!value) return text;
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = String(text).split(new RegExp(`(${escaped})`, "gi"));
  return parts.map((part, index) =>
    part.toLowerCase() === value.toLowerCase() ? (
      <mark key={index} className="rounded bg-primary/25 px-0.5 text-inherit">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

export function Workspace({
  title,
  filter,
  emptyTitle,
  emptyHint,
  variant = "notes",
  folderId = null,
}) {
  const [listWidth, setListWidth] = useState(330);
  const [mobileEditing, setMobileEditing] = useState(false);
  const {
    notes,
    activeNoteId,
    setActiveNote,
    createNote,
    search,
    setSearch,
    toggleFavorite,
    trashNote,
    restoreNote,
    destroyNote,
  } = useEcho();

  const visible = searchNotes(notes.filter(filter), search).sort(
    (a, b) => Number(!!b.is_welcome) - Number(!!a.is_welcome) || b.updated_at.localeCompare(a.updated_at),
  );
  const active = visible.find((n) => n.id === activeNoteId) ?? null;

  useEffect(() => {
    if (activeNoteId && !active && visible.length && variant === "notes") {
      setActiveNote(visible[0].id);
    }
    if (!active) {
      setMobileEditing(false);
    }
  }, [visible.length, active, activeNoteId, variant]);

  useEffect(() => {
    const savedWidth = Number(localStorage.getItem("echonotes-note-list-width"));
    if (savedWidth >= 260 && savedWidth <= 520) setListWidth(savedWidth);
  }, []);

  const resizeList = (event) => {
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = listWidth;
    let nextWidth = listWidth;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    const move = (moveEvent) => {
      nextWidth = Math.min(520, Math.max(260, startWidth + moveEvent.clientX - startX));
      setListWidth(nextWidth);
    };
    const stop = () => {
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      localStorage.setItem("echonotes-note-list-width", String(nextWidth));
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
  };

  const resizeWithKeyboard = (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const width = Math.min(520, Math.max(260, listWidth + (event.key === "ArrowRight" ? 16 : -16)));
    setListWidth(width);
    localStorage.setItem("echonotes-note-list-width", String(width));
  };

  const openNote = (id) => {
    setActiveNote(id);
    setMobileEditing(true);
  };

  const handleNewNote = () => {
    createNote(folderId);
    setMobileEditing(true);
  };

  return (
    <div className="flex h-full min-w-0 flex-1 overflow-hidden">
      <div
        style={{ "--note-list-width": `${listWidth}px` }}
        className={cn(
          "flex w-full shrink-0 flex-col bg-background md:w-[var(--note-list-width)]",
          mobileEditing && active ? "hidden md:flex" : "flex",
        )}
      >
        <header className="flex h-[54px] shrink-0 items-center justify-between gap-2 border-b border-border px-4">
          <div className="flex min-w-0 items-baseline gap-2">
            <h1 className="truncate text-[15px] font-semibold tracking-tight text-foreground">{title}</h1>
            <span className="text-xs text-muted-foreground tabular-nums">{visible.length}</span>
          </div>
          {variant === "notes" && (
            <button
              type="button"
              onClick={handleNewNote}
              className="flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              aria-label="New note"
            >
              <Plus className="size-4" />
              <span className="md:hidden">New</span>
            </button>
          )}
        </header>

        <div className="border-b border-border p-3">
          <div className="flex min-h-10 items-center gap-2 rounded-lg border border-input bg-card px-3 focus-within:border-ring">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes or #tag…"
              className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 space-y-1.5 overflow-y-auto p-2.5">
          {visible.length === 0 && (
            <div className="px-4 py-12 text-center">
              <p className="text-sm font-medium text-foreground">{emptyTitle}</p>
              <p className="mt-1 text-xs text-muted-foreground">{emptyHint}</p>
              {variant === "notes" && (
                <button
                  type="button"
                  onClick={handleNewNote}
                  className="mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
                >
                  <Plus className="size-3.5" />
                  Create note
                </button>
              )}
            </div>
          )}

          {visible.map((note) => {
            const isSelected = note.id === activeNoteId;
            return (
              <div
                key={note.id}
                role="button"
                tabIndex={0}
                onClick={() => openNote(note.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openNote(note.id);
                  }
                }}
                className={cn(
                  "group w-full cursor-pointer rounded-xl border px-3.5 py-3 text-left transition-colors",
                  isSelected
                    ? "border-primary/70 bg-card shadow-xs"
                    : "border-border/70 bg-card/60 hover:border-border hover:bg-card",
                )}
              >
                <div className="flex items-start gap-2">
                  <p className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">
                    <Highlight text={note.title || "Untitled Note"} query={search} />
                  </p>
                  {note.is_welcome ? (
                    <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-brown">
                      Guide
                    </span>
                  ) : (
                    note.is_favorite && <Star className="size-3.5 shrink-0 fill-primary text-primary" />
                  )}
                </div>

                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  <Highlight text={preview(note.content) || "Empty note"} query={search} />
                </p>

                <div className="mt-2.5 flex items-center gap-2">
                  <span className="truncate text-[11px] text-muted-foreground tabular-nums">
                    {note.is_welcome ? "Always here" : relativeTime(note.updated_at)}
                    {(note.tags ?? []).length > 0 && (
                      <span className="text-accent-text">
                        {" · "}
                        {note.tags
                          .slice(0, 2)
                          .map((t) => `#${t}`)
                          .join(" ")}
                      </span>
                    )}
                  </span>

                  <div className="ml-auto flex shrink-0 items-center gap-0.5">
                    {note.is_system ? null : variant === "notes" ? (
                      <>
                        <button
                          type="button"
                          aria-label={note.is_favorite ? "Remove favorite" : "Favorite note"}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavorite(note.id);
                          }}
                          className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface hover:text-primary"
                        >
                          <Star className={cn("size-3.5", note.is_favorite && "fill-primary text-primary")} />
                        </button>
                        <button
                          type="button"
                          aria-label="Move note to trash"
                          onClick={(e) => {
                            e.stopPropagation();
                            trashNote(note.id);
                          }}
                          className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          aria-label="Restore note"
                          onClick={(e) => {
                            e.stopPropagation();
                            restoreNote(note.id);
                          }}
                          className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface hover:text-success"
                        >
                          <RotateCcw className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Delete permanently"
                          onClick={(e) => {
                            e.stopPropagation();
                            destroyNote(note.id);
                          }}
                          className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div
        role="separator"
        aria-label="Resize note list"
        aria-orientation="vertical"
        tabIndex={0}
        onPointerDown={resizeList}
        onDoubleClick={() => {
          setListWidth(330);
          localStorage.setItem("echonotes-note-list-width", "330");
        }}
        onKeyDown={resizeWithKeyboard}
        className="group relative hidden w-1 shrink-0 cursor-col-resize bg-border outline-none transition-colors hover:bg-primary/60 focus-visible:bg-info md:block"
      />

      {active ? (
        <NoteEditor
          note={active}
          mobileVisible={mobileEditing}
          onMobileBack={() => setMobileEditing(false)}
        />
      ) : (
        <div className="hidden flex-1 flex-col items-center justify-center gap-3 bg-card px-6 text-center md:flex">
          <p className="text-sm text-muted-foreground">{emptyHint}</p>
          {variant === "notes" && (
            <button
              type="button"
              onClick={handleNewNote}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              <Plus className="size-4" /> New note
            </button>
          )}
        </div>
      )}
    </div>
  );
}
