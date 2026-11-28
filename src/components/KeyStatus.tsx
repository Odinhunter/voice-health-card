"use client";

import { useEffect, useState } from "react";
import styles from "./KeyStatus.module.css";

type Status = "checking" | "live" | "sample" | "offline";

const MESSAGES: Record<Status, string> = {
  checking: "Checking setup…",
  live: "Live mode: a Sarvam API key is set, so the microphone uses real speech recognition.",
  sample: "Sample mode: no API key is set. Press the big button to play a recorded sample consultation. Add a key in .env to speak live.",
  offline: "Can't reach the app server.",
};

export function KeyStatus() {
  const [status, setStatus] = useState<Status>("checking");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/status", { signal: controller.signal, cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((body: unknown) => {
        const live = typeof body === "object" && body !== null && (body as { sarvam?: unknown }).sarvam === true;
        setStatus(live ? "live" : "sample");
      })
      .catch((err: unknown) => {
        if (!(err instanceof DOMException && err.name === "AbortError")) setStatus("offline");
      });
    return () => controller.abort();
  }, []);

  return (
    <p className={`${styles.status} ${styles[status]}`} role="status">
      {MESSAGES[status]}
    </p>
  );
}
