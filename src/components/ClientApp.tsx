"use client";

import dynamic from "next/dynamic";

// The app depends on the microphone and on storage in the browser, so it only
// renders in the browser. The server sends a lightweight placeholder.
const VoiceApp = dynamic(() => import("./app/VoiceApp"), {
  ssr: false,
  loading: () => <p className="app-loading">Loading…</p>,
});

export function ClientApp() {
  return <VoiceApp />;
}
