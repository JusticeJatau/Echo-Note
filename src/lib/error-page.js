export function renderErrorPage() {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>This page didn't load — EchoNotes</title>
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <style>
      body { font: 15px/1.55 "DM Sans", system-ui, -apple-system, sans-serif; background: #f5f2eb; color: #252522; display: grid; place-items: center; min-height: 100dvh; margin: 0; padding: 1.5rem; }
      @media (prefers-color-scheme: dark) {
        body { background: #1b1b18; color: #f5f2eb; }
        p { color: #a6a08f; }
        .secondary { background: #252522; color: #f5f2eb; border-color: #363530; }
      }
      .card { max-width: 26rem; width: 100%; text-align: center; padding: 2rem; }
      h1 { font-size: 1.25rem; font-weight: 600; margin: 0 0 0.5rem; letter-spacing: -0.02em; }
      p { color: #6c6659; margin: 0 0 1.5rem; font-size: 0.9375rem; }
      .actions { display: flex; gap: 0.625rem; justify-content: center; flex-wrap: wrap; }
      a, button { min-height: 44px; padding: 0.625rem 1.125rem; border-radius: 0.5rem; font: inherit; font-weight: 600; cursor: pointer; text-decoration: none; border: 1px solid transparent; display: inline-flex; align-items: center; }
      .primary { background: #c5a47e; color: #252522; }
      .secondary { background: #fbf9f4; color: #252522; border-color: #ddd6c7; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>This page didn't load</h1>
      <p>Something went wrong on our end. You can try refreshing or head back to your workspace.</p>
      <div class="actions">
        <button class="primary" onclick="location.reload()">Try again</button>
        <a class="secondary" href="/app">Go home</a>
      </div>
    </div>
  </body>
</html>`;
}
