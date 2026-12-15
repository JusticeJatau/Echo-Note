# EchoNotes

**Your thoughts. Everywhere. Anytime.**

EchoNotes is an offline-first notes workspace from **Echo8V**. Notes are stored on the device first, so writing and organizing remain available without an internet connection. When a user signs in and is online, EchoNotes synchronizes changes with their account.

The product includes a web application, an Android companion app, and a Windows desktop bridge for nearby clipboard sharing.

## Core capabilities

- Create and edit notes locally, including while offline.
- Organize notes with folders, tags, favorites, archive and trash.
- Search notes by title, content and tags.
- Write with Markdown, live preview, formatting tools and autosave.
- Open multiple note tabs.
- Import Markdown and text files; export PDF, Markdown and text.
- Share read-only public note links.
- Sync account workspaces across supported devices when online.
- Choose light, dark or system appearance and configure editor preferences.
- Use guest workspaces without creating an account.
- Manage account devices and Basic/Pro subscription features.

## Applications

### Web

The web application is built with React 19, JavaScript/JSX, TanStack Start and Vite. It is installable as a Progressive Web App.

- **Local storage:** IndexedDB stores each workspace on the device.
- **Cloud services:** Supabase provides authentication, database storage, realtime updates and synchronization.
- **Offline behavior:** Notes are read and written locally. Pending changes are retained for later synchronization when connectivity returns.
- **Payments:** Paystack handles Pro checkout and subscription events through server-side routes and webhooks.

### Android

The native companion app is built with React Native and Expo SDK 54.

- SQLite stores notes locally.
- A queued operation system retries cloud changes after reconnecting.
- Supabase provides account authentication and cloud synchronization.
- Paystack checkout and subscription management are handed off to the web billing flow; secret keys are not stored in the mobile app.

See [mobile/README.md](mobile/README.md) for setup, native build instructions, feature details and offline testing.

### Windows desktop bridge

The desktop bridge pairs with EchoNotes on Android over a local Wi-Fi network or hotspot to transfer clipboard text. Pairing and transfers are encrypted. The bridge is a companion utility and does not replace the web or mobile note database.

## Technology

| Area | Technology |
|---|---|
| Web UI | React 19, JavaScript/JSX |
| Web framework and build | TanStack Start, Vite |
| Styling | Tailwind CSS |
| Local web database | IndexedDB |
| Native mobile | React Native, Expo SDK 54 |
| Local mobile database | SQLite |
| Cloud backend | Supabase |
| Payments | Paystack |
| Desktop clipboard bridge | Windows companion application |

## Getting started

### Web application

Requirements: Node.js 22 or newer and Bun.

```bash
bun install --frozen-lockfile
bun run dev
```

The development server runs on port 3000.

Create the required environment variables for your Supabase project before testing authentication and cloud synchronization. The web app can still be used as a local workspace when cloud configuration is unavailable.

### Android application

See [mobile/README.md](mobile/README.md) for environment setup, Expo Go development, EAS builds and offline testing.

## Offline-first behavior

The local workspace is the immediate source of truth for editing on the current device. Cloud synchronization is a separate process and should never be required to open or edit locally saved notes.

For a basic web offline check:

1. Open EchoNotes while online and allow the app to load.
2. Create or edit a note.
3. Disconnect the device from the internet.
4. Reload the installed PWA or reopen the app.
5. Confirm that the local workspace and note content are available.
6. Reconnect and confirm pending changes synchronize.

## Repository structure

- `src/` — web application, routes, components, state and local/cloud data services.
- `public/` — web app static assets and PWA files.
- `supabase/` — database migrations and backend configuration.
- `mobile/` — Expo React Native application.
- `desktop-bridge/` — Windows companion utility, when included in the checkout.

## Deployment notes

The web application is configured for TanStack Start deployment on Vercel. Configure the Supabase environment variables and Paystack server-side secrets in the deployment environment. Apply the Supabase migrations before enabling cloud features.

Never expose Supabase service-role credentials or Paystack secret keys in browser or mobile environment variables.
