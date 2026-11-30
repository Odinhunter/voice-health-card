/**
 * The path the app is served under. Empty everywhere except a hosted copy
 * under a sub-path (e.g. /parchi on a personal site), where it is set at build
 * time. Next.js adds it to links and router calls; plain URLs (fetch, audio,
 * images) go through `withBase`.
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function withBase(path: string): string {
  if (!BASE_PATH || !path.startsWith("/") || path.startsWith(`${BASE_PATH}/`)) return path;
  return `${BASE_PATH}${path}`;
}
