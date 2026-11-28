"use client";

import { useEffect, useState } from "react";
import styles from "./KeyStatus.module.css";

type Status = "checking" | "live" | "sample" | "offline";

const MESSAGES: Record<Status, string> = {
  checking: "Checking setup…",
  live: "Live mode: Sarvam API key found.",
  sample: "Sample mode: no API key set. The app will run a sample consultation.",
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
