"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { addSampleFamily, hasProfile } from "@/lib/client/profile";
import styles from "./landing.module.css";

/**
 * The two ways in. Someone who already set up a family on this phone gets
 * "Open my health card" instead. The sample family opens in English screens
 * with Hindi read-backs, so no typing and no key is needed to see everything.
 */
export function StartButtons() {
  const router = useRouter();
  const [returning, setReturning] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void hasProfile()
      .then((yes) => {
        if (!cancelled) setReturning(yes);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const trySample = async () => {
    setBusy(true);
    await addSampleFamily("en-IN", "hi-IN");
    router.push("/app");
  };

  if (returning) {
    return (
      <div className={styles.actions}>
        <Link href="/app" className={styles.primary}>
          Open my health card
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.actions}>
      <button type="button" className={styles.primary} onClick={() => void trySample()} disabled={busy}>
        Try with a sample family
      </button>
      <Link href="/start" className={styles.secondary}>
        Set up my family
      </Link>
    </div>
  );
}
