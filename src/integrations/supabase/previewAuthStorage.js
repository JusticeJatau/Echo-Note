// Standard browser auth storage adapter for Supabase client sessions.
export function brokeredPreviewStorage() {
  if (typeof window === "undefined") return undefined;
  return window.localStorage;
}
