import {
  ArrowLeft,
  Bold,
  Cloud,
  Code,
  Download,
  Eye,
  FileCode2,
  Folder,
  Heading1,
  Heading2,
  Heading3,
  History,
  Italic,
  Link2,
  List,
  ListOrdered,
  ListTodo,
  Minus,
  Moon,
  Plus,
  Quote,
  Share2,
  Star,
  Strikethrough,
  Sun,
  Trash2,
  Underline as UnderlineIcon,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useEcho, wordCount } from "@/store/echo";
import { cn } from "@/lib/utils";
import { LiveMarkdownEditor } from "@/components/LiveMarkdownEditor";
import { resolveTheme, usePreferences } from "@/store/preferences";
import { normalizeTags, noteLinks } from "@/lib/noteTools";
import { useNavigate } from "@tanstack/react-router";

const tools = [
  { icon: Heading1, label: "Heading 1", heading: 1 },
  { icon: Heading2, label: "Heading 2", heading: 2 },
  { icon: Heading3, label: "Heading 3", heading: 3 },
  { icon: Bold, label: "Bold", wrap: ["**", "**"], insert: "**bold**" },
  { icon: Italic, label: "Italic", wrap: ["*", "*"], insert: "*italic*" },
  { icon: UnderlineIcon, label: "Underline", wrap: ["<u>", "</u>"], insert: "<u>text</u>" },
  { icon: Strikethrough, label: "Strikethrough", wrap: ["~~", "~~"], insert: "~~text~~" },
  { icon: Link2, label: "Link", wrap: ["[", "](url)"], insert: "[label](url)" },
  { icon: Quote, label: "Quote", prefix: "> ", insert: "> " },
  { icon: Code, label: "Code block", insert: "```js\n\n```" },
  { icon: List, label: "Bullet list", prefix: "- ", insert: "- " },
  { icon: ListOrdered, label: "Numbered list", prefix: "1. ", insert: "1. " },
  { icon: ListTodo, label: "Task", prefix: "- [ ] ", insert: "- [ ] " },
  { icon: Minus, label: "Divider", insert: "\n---\n" },
];

export function NoteEditor({ note, mobileVisible = false, onMobileBack }) {
  const readOnly = !!note.is_system;
  const navigate = useNavigate();
  const {
    notes,
    folders,
    openedNoteIds,
    updateNote,
    toggleFavorite,
    trashNote,
    createNote,
    closeNoteTab,
    setPanel,
    setActiveNote,
    setSearch,
  } = useEcho();

  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [tags, setTags] = useState(note.tags ?? []);
  const [tagText, setTagText] = useState("");
  const [saved, setSaved] = useState(true);
  const editorRef = useRef(null);

  const autosaveDelay = usePreferences((state) => state.autosaveDelay);
  const editorMode = usePreferences((state) => state.editorMode);
  const theme = usePreferences((state) => state.theme);
  const setPreference = usePreferences((state) => state.setPreference);
  const resolvedTheme = resolveTheme(theme);

  useEffect(() => {
    setTitle(note.title);
    setContent(note.content);
    setTags(note.tags ?? []);
    setSaved(true);
  }, [note.id]);

  // debounced auto-save
  useEffect(() => {
    if (readOnly) return;
    if (
      title === note.title &&
      content === note.content &&
      JSON.stringify(tags) === JSON.stringify(note.tags ?? [])
    ) {
      return;
    }
    setSaved(false);
    const t = setTimeout(() => {
      updateNote(note.id, { title, content, tags });
      setSaved(true);
    }, autosaveDelay);
    return () => clearTimeout(t);
  }, [title, content, tags, autosaveDelay, readOnly]);

  const insert = (snippet) => {
    const view = editorRef.current;
    if (!view) return;
    const { from, to } = view.state.selection.main;
    view.dispatch({
      changes: { from, to, insert: snippet },
      selection: { anchor: from + snippet.length },
      scrollIntoView: true,
    });
    view.focus();
  };

  const prefixLines = (prefix) => {
    const view = editorRef.current;
    if (!view) return;
    const { from, to } = view.state.selection.main;
    const firstLine = view.state.doc.lineAt(from);
    const lastLine = view.state.doc.lineAt(to);
    const end = to > from && to === lastLine.from
      ? view.state.doc.lineAt(to - 1).to
      : lastLine.to;
    const selected = view.state.sliceDoc(firstLine.from, end);
    const formatted = selected
      .split("\n")
      .map((line) => `${prefix}${line.replace(/^#{1,6}\s+/, "")}`)
      .join("\n");
    view.dispatch({
      changes: { from: firstLine.from, to: end, insert: formatted },
      selection: { anchor: firstLine.from + formatted.length },
      scrollIntoView: true,
    });
    view.focus();
  };

  const applyTool = (tool) => {
    if (tool.heading) return prefixLines(`${"#".repeat(tool.heading)} `);
    if (tool.prefix) return prefixLines(tool.prefix);
    if (tool.wrap) {
      const view = editorRef.current;
      if (!view) return;
      const { from, to } = view.state.selection.main;
      if (from !== to) return wrapSelection(tool.wrap[0], tool.wrap[1]);
    }
    return insert(tool.insert);
  };

  const wrapSelection = (before, after = before) => {
    const view = editorRef.current;
    if (!view) return;
    const { from, to } = view.state.selection.main;
    const selected = view.state.sliceDoc(from, to);
    view.dispatch({
      changes: { from, to, insert: `${before}${selected}${after}` },
      selection: { anchor: from + before.length, head: from + before.length + selected.length },
      scrollIntoView: true,
    });
    view.focus();
  };

  useEffect(() => {
    const onKeyDown = (event) => {
      if (readOnly || !(event.ctrlKey || event.metaKey) || !editorRef.current?.hasFocus) return;
      const key = event.key.toLowerCase();
      if (key === "b") {
        event.preventDefault();
        wrapSelection("**");
      }
      if (key === "i") {
        event.preventDefault();
        wrapSelection("*");
      }
      if (key === "u") {
        event.preventDefault();
        wrapSelection("<u>", "</u>");
      }
      if (key === "s") {
        event.preventDefault();
        updateNote(note.id, { title, content, tags });
        setSaved(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [note.id, title, content, tags, readOnly]);

  const addTag = () => {
    if (!tagText.trim()) return;
    const next = normalizeTags([...tags, ...tagText.split(",")]);
    setTags(next);
    setTagText("");
  };

  const outboundTitles = noteLinks(content);
  const outbound = notes.filter(
    (item) =>
      item.id !== note.id &&
      outboundTitles.some((itemTitle) => itemTitle.toLowerCase() === item.title.toLowerCase()),
  );
  const backlinks = notes.filter(
    (item) =>
      item.id !== note.id &&
      noteLinks(item.content).some((itemTitle) => itemTitle.toLowerCase() === titleCase(note.title)),
  );
  const openConnection = (id) => {
    setSearch("");
    setActiveNote(id);
    void navigate({ to: "/app" });
  };
  const openNotePanel = (name) => {
    if (!readOnly) updateNote(note.id, { title, content, tags });
    setSaved(true);
    setPanel(name);
  };

  const stats = wordCount(content);
  const openTabs = openedNoteIds.map((id) => notes.find((item) => item.id === id)).filter(Boolean);
  const saveDraft = () => {
    if (
      !readOnly &&
      (title !== note.title ||
        content !== note.content ||
        JSON.stringify(tags) !== JSON.stringify(note.tags ?? []))
    ) {
      updateNote(note.id, { title, content, tags });
    }
  };
  const activateTab = (id) => {
    if (id === note.id) return;
    saveDraft();
    setSearch("");
    void navigate({ to: "/app" }).then(() => setActiveNote(id));
  };
  const closeTab = (event, id) => {
    event.stopPropagation();
    if (id === note.id) saveDraft();
    closeNoteTab(id);
  };

  return (
    <section
      className={cn(
        "min-w-0 flex-1 flex-col bg-card",
        mobileVisible ? "flex" : "hidden md:flex",
      )}
    >
      {/* Mobile back bar */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-border bg-sidebar px-2 md:hidden">
        <button
          type="button"
          onClick={() => {
            saveDraft();
            onMobileBack?.();
          }}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-foreground hover:bg-surface"
        >
          <ArrowLeft className="size-4" />
          <span>Notes</span>
        </button>

        <div className="flex items-center gap-1">
          {!readOnly && (
            <button
              type="button"
              onClick={() => toggleFavorite(note.id)}
              aria-label="Favorite"
              className={cn(
                "flex size-10 items-center justify-center rounded-lg transition-colors hover:bg-surface",
                note.is_favorite ? "text-primary" : "text-muted-foreground",
              )}
            >
              <Star className={cn("size-4", note.is_favorite && "fill-current")} />
            </button>
          )}
          <button
            type="button"
            onClick={() => openNotePanel("export")}
            aria-label="Export note"
            className="flex size-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface hover:text-foreground"
          >
            <Download className="size-4" />
          </button>
          {!readOnly && (
            <>
              <button
                type="button"
                onClick={() => openNotePanel("share")}
                aria-label="Share note"
                className="flex size-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface hover:text-foreground"
              >
                <Share2 className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  trashNote(note.id);
                  onMobileBack?.();
                }}
                aria-label="Move to trash"
                className="flex size-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface hover:text-destructive"
              >
                <Trash2 className="size-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Desktop open tabs strip */}
      <div className="hidden h-11 min-w-0 items-end border-b border-border bg-sidebar pl-3 pr-2 md:flex">
        <div className="flex min-w-0 flex-1 items-end gap-1 overflow-x-auto [scrollbar-width:thin]">
          {openTabs.map((tab) => {
            const active = tab.id === note.id;
            const tabTitle = active ? title : tab.title;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => activateTab(tab.id)}
                title={tabTitle || "Untitled Note"}
                className={cn(
                  "group flex h-9 min-w-[130px] max-w-[230px] shrink-0 items-center gap-2 rounded-t-lg border px-3 text-xs transition-colors",
                  active
                    ? "border-border border-b-card bg-card font-medium text-foreground"
                    : "border-transparent bg-transparent text-muted-foreground hover:bg-surface/70 hover:text-foreground",
                )}
              >
                <span
                  className={cn(
                    "size-1.5 shrink-0 rounded-full",
                    tab.is_welcome ? "bg-brown" : active ? "bg-primary" : "bg-muted-foreground/40",
                  )}
                />
                <span className="min-w-0 flex-1 truncate text-left">{tabTitle || "Untitled Note"}</span>
                <span
                  role="button"
                  tabIndex={0}
                  aria-label={`Close ${tabTitle || "Untitled Note"}`}
                  onClick={(event) => closeTab(event, tab.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") closeTab(event, tab.id);
                  }}
                  className="flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground opacity-60 hover:bg-surface-2 hover:text-foreground group-hover:opacity-100"
                >
                  <X className="size-3" />
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => createNote()}
          title="New note"
          aria-label="New note"
          className="mb-1 ml-1 flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-surface hover:text-foreground"
        >
          <Plus className="size-4" />
        </button>

        <div className="mb-1 ml-2 flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setPreference("theme", resolvedTheme === "dark" ? "light" : "dark")}
            title={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} mode`}
            aria-label="Toggle theme"
            className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-surface hover:text-foreground"
          >
            {resolvedTheme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
          <button
            type="button"
            onClick={() => setPanel("sync")}
            title="Cloud sync"
            aria-label="Cloud sync"
            className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-surface hover:text-foreground"
          >
            <Cloud className="size-4" />
          </button>
        </div>
      </div>

      {/* Formatting toolbar */}
      <div className="flex items-center gap-0.5 overflow-x-auto border-b border-border px-2 py-1.5 [scrollbar-width:none] md:px-4">
        {tools.map((tool, i) => (
          <button
            key={tool.label}
            type="button"
            title={tool.label}
            aria-label={tool.label}
            onClick={() => applyTool(tool)}
            disabled={readOnly}
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface hover:text-foreground disabled:cursor-not-allowed disabled:opacity-35 md:size-8",
              (i === 3 || i === 6 || i === 9) && "ml-1.5",
            )}
          >
            <tool.icon className="size-4" />
          </button>
        ))}

        <div className="ml-auto hidden shrink-0 items-center gap-0.5 md:flex">
          {!readOnly && (
            <button
              type="button"
              onClick={() => setPanel("history")}
              title="Note history"
              aria-label="Note history"
              className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-surface hover:text-foreground"
            >
              <History className="size-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => openNotePanel("export")}
            title="Export note"
            aria-label="Export note"
            className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-surface hover:text-foreground"
          >
            <Download className="size-4" />
          </button>
          {!readOnly && (
            <>
              <button
                type="button"
                onClick={() => openNotePanel("share")}
                title="Share note"
                aria-label="Share note"
                className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-surface hover:text-foreground"
              >
                <Share2 className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => toggleFavorite(note.id)}
                title={note.is_favorite ? "Remove favorite" : "Favorite"}
                aria-label={note.is_favorite ? "Remove favorite" : "Favorite"}
                className={cn(
                  "flex size-8 items-center justify-center rounded-md transition-colors hover:bg-surface",
                  note.is_favorite ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Star className={cn("size-4", note.is_favorite && "fill-current")} />
              </button>
              <button
                type="button"
                onClick={() => trashNote(note.id)}
                title="Move to trash"
                aria-label="Move to trash"
                className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface hover:text-destructive"
              >
                <Trash2 className="size-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Document body */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="mx-auto w-full max-w-3xl shrink-0 px-5 pb-2 pt-6 md:px-10 md:pt-8">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            readOnly={readOnly}
            placeholder="Untitled Note"
            className="w-full bg-transparent text-2xl font-bold leading-tight tracking-tight text-foreground outline-none placeholder:text-muted-foreground/60 md:text-[30px]"
          />

          <div className="mt-3 flex flex-wrap items-center gap-2 border-b border-border/70 pb-3">
            {!readOnly && folders.length > 0 && (
              <label className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface/60 px-2 py-1 text-xs text-muted-foreground">
                <Folder className="size-3.5 text-brown" />
                <select
                  aria-label="Folder"
                  value={note.folder_id ?? ""}
                  onChange={(e) => updateNote(note.id, { folder_id: e.target.value || null })}
                  className="bg-transparent text-xs text-foreground outline-none"
                >
                  <option value="">No folder</option>
                  {folders.map((folder) => (
                    <option key={folder.id} value={folder.id}>
                      {folder.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {tags.map((tag) =>
              readOnly ? (
                <span key={tag} className="text-xs font-medium text-accent-text">
                  #{tag}
                </span>
              ) : (
                <button
                  key={tag}
                  type="button"
                  title="Remove tag"
                  onClick={() => setTags(tags.filter((item) => item !== tag))}
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-surface/70 px-2 py-0.5 text-xs font-medium text-accent-text transition-colors hover:border-destructive/40 hover:text-destructive"
                >
                  #{tag}
                  <span aria-hidden="true">×</span>
                </button>
              ),
            )}

            {!readOnly && (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  addTag();
                }}
                className="flex items-center"
              >
                <input
                  value={tagText}
                  onChange={(event) => setTagText(event.target.value)}
                  onBlur={addTag}
                  placeholder="+ Add tag"
                  className="h-7 w-24 bg-transparent px-1 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:w-36"
                />
              </form>
            )}

            {readOnly && (
              <span className="ml-auto text-[11px] font-medium text-muted-foreground">
                Built-in guide · Read only
              </span>
            )}
          </div>
        </div>

        <div className="min-h-0 flex-1">
          <LiveMarkdownEditor value={content} onChange={setContent} editorRef={editorRef} readOnly={readOnly} />
        </div>
      </div>

      {(outbound.length > 0 || backlinks.length > 0) && (
        <div className="flex flex-wrap items-center gap-2 border-t border-border bg-background/50 px-5 py-2 text-xs md:px-6">
          <span className="font-medium text-muted-foreground">Connections:</span>
          {outbound.map((item) => (
            <button
              key={`out-${item.id}`}
              type="button"
              onClick={() => openConnection(item.id)}
              className="text-info underline-offset-4 hover:underline"
            >
              → {item.title}
            </button>
          ))}
          {backlinks.map((item) => (
            <button
              key={`back-${item.id}`}
              type="button"
              onClick={() => openConnection(item.id)}
              className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              ← {item.title}
            </button>
          ))}
        </div>
      )}

      <footer className="flex items-center gap-4 border-t border-border bg-background px-5 py-2 text-xs text-muted-foreground md:px-6">
        <span className="tabular-nums">{stats.words} words</span>
        <span className="tabular-nums">{stats.characters} characters</span>
        <div className="ml-auto flex items-center gap-3">
          <button
            type="button"
            onClick={() =>
              setPreference("editorMode", editorMode === "live-preview" ? "source" : "live-preview")
            }
            title="Switch editor mode"
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface hover:text-foreground"
          >
            {editorMode === "live-preview" ? <Eye className="size-3.5" /> : <FileCode2 className="size-3.5" />}
            <span>{editorMode === "live-preview" ? "Live Preview" : "Source"}</span>
          </button>
          <span className="font-medium">
            {readOnly ? "Guide" : saved ? "Saved" : "Saving…"}
          </span>
        </div>
      </footer>
    </section>
  );
}

function titleCase(value) {
  return String(value ?? "").trim().toLowerCase();
}
