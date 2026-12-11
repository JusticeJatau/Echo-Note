import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Cloud, FileText, Folder, Search } from "lucide-react";

export const Route = createFileRoute("/")({ component: WelcomePage });

function WelcomePage() {
  const pillars = [
    { icon: FileText, title: "Focused writing", body: "Live Markdown preview without syntax clutter." },
    { icon: Folder, title: "Quiet organization", body: "Folders, tags, and instant connections between notes." },
    { icon: Search, title: "Command search", body: "Find any thought or tag across your library." },
    { icon: Cloud, title: "Offline-first sync", body: "Saved locally on this device, synced when signed in." },
  ];

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-5 py-12 safe-top safe-bottom">
      <section className="w-full max-w-xl">
        <div className="flex items-center gap-3">
          <img src="/echo8v-logo.png" alt="EchoNotes" className="size-11 rounded-xl object-contain" />
          <div>
            <span className="block text-sm font-semibold tracking-tight text-foreground">EchoNotes</span>
            <span className="block text-xs text-muted-foreground">By Echo8V</span>
          </div>
        </div>

        <h1 className="mt-8 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          A calm place for your everyday thinking.
        </h1>
        <p className="mt-3 max-w-lg text-base leading-relaxed text-muted-foreground">
          Write naturally, organize with subtle structure, and keep every note available offline across web and mobile.
        </p>

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {pillars.map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-lg bg-surface text-brown">
                  <Icon className="size-4" />
                </span>
                <h2 className="text-sm font-semibold text-foreground">{title}</h2>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{body}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to="/app"
            className="inline-flex min-h-11 w-full max-w-xs items-center justify-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 sm:w-auto"
          >
            Open Workspace
            <ArrowRight className="size-4" />
          </Link>
          <Link
            to="/login"
            className="inline-flex min-h-11 w-full max-w-xs items-center justify-center rounded-lg border border-border bg-card px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-surface sm:w-auto"
          >
            Sign in to sync
          </Link>
        </div>
      </section>
    </main>
  );
}
