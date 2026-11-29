"use client";

import dynamic from "next/dynamic";

// Onboarding reads and writes storage in the browser, so it only renders there.
const Onboarding = dynamic(() => import("./onboarding/Onboarding"), {
  ssr: false,
  loading: () => <div className="app-loading" role="status" aria-label="Loading" />,
});

export function ClientOnboarding() {
  return <Onboarding />;
}
