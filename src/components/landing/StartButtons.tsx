"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { addSampleFamily, hasProfile } from "@/lib/client/profile";
import styles from "./landing.module.css";

export const MAIN_ACTION = "Try with a sample family";

/**
 * The way in. The sample family opens in English screens with Hindi
 * read-backs, so no typing and no key is needed to see everything. Someone who
 * already set up a family on this phone gets "Open my health card" instead.
 */
export function TrySample({ size = "md", secondary = false }: { size?: "md" | "lg"; secondary?: boolean }) {
  const router = useRouter();
  const [returning, setReturning] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // Fetch the app's code and route now, so the tap goes straight to a drawn home screen.
    router.prefetch("/app");
    void import("@/components/app/VoiceApp");
    let cancelled = false;
    void hasProfile()
      .then((yes) => {
        if (!cancelled) setReturning(yes);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [router]);

  const cls = `${styles.btnPrimary} ${size === "lg" ? styles.btnLarge : ""}`;
  return (
    <>
      {returning ? (
        <Link href="/app" className={cls}>
          Open my health card
        </Link>
      ) : (
        <button
          type="button"
          className={cls}
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await addSampleFamily("en-IN", "hi-IN");
            router.push("/app");
          }}
        >
          {MAIN_ACTION}
        </button>
      )}
      {secondary && !returning && (
        <Link href="/start" className={styles.btnSecondary}>
          Set up my family
        </Link>
      )}
    </>
  );
}
