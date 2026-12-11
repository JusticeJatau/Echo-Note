import { Link } from "@tanstack/react-router";

export function AuthShell({ title, subtitle, children, footer, error, notice, onGoogle }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-10 safe-top safe-bottom">
      <div className="w-full max-w-[400px]">
        <Link to="/app" className="mb-8 flex items-center justify-center gap-3">
          <img src="/echo8v-logo.png" alt="EchoNotes" className="size-10 rounded-xl object-contain" />
          <div className="text-left">
            <span className="block text-base font-semibold tracking-tight text-foreground">EchoNotes</span>
            <span className="block text-[11px] font-medium tracking-wide text-muted-foreground">Echo8V</span>
          </div>
        </Link>

        <div className="rounded-2xl border border-border bg-card p-6 sm:p-7">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">{title}</h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{subtitle}</p>

          {error && (
            <p className="mt-4 rounded-lg border border-destructive/35 bg-destructive/10 px-3.5 py-2.5 text-xs leading-relaxed text-destructive">
              {error}
            </p>
          )}
          {notice && (
            <p className="mt-4 rounded-lg border border-success/35 bg-success/10 px-3.5 py-2.5 text-xs leading-relaxed text-success">
              {notice}
            </p>
          )}

          <div className="mt-5">{children}</div>

          {onGoogle && (
            <>
              <div className="my-5 flex items-center gap-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                or
                <span className="h-px flex-1 bg-border" />
              </div>
              <button
                type="button"
                onClick={onGoogle}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-input bg-surface text-sm font-medium text-foreground transition-colors hover:bg-surface-2"
              >
                Continue with Google
              </button>
            </>
          )}
        </div>

        {footer && <p className="mt-5 text-center text-sm text-muted-foreground">{footer}</p>}
        <p className="mt-3 text-center text-xs text-muted-foreground">
          <Link to="/app" className="underline-offset-4 hover:text-foreground hover:underline">
            Continue offline without an account
          </Link>
        </p>
      </div>
    </main>
  );
}
