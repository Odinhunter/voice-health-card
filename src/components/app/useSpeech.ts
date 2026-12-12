"use client";

import { useCallback, useRef, useState } from "react";
import { player } from "@/lib/audio/player";
import { speech } from "@/lib/client/api";
import type { LanguageCode } from "@/lib/languages";
import interviewAudio from "@/lib/interview-audio.json";
import sampleAudio from "@/lib/sample-audio.json";

// Bundled recordings, looked up by "language|exact sentence": the sample's lines and the health-history questions.
const sampleFiles: Record<string, string> = {
  ...(sampleAudio as { files: Record<string, string> }).files,
  ...(interviewAudio as { files: Record<string, string> }).files,
};

/**
 * Splits a read-back into the first sentence, the second, and the rest, so the
 * first can be fetched and played in under a second while the others are
 * still being made. Three calls, not one per sentence, to stay well inside
 * the server's per-minute limit.
 */
export function speechChunks(text: string): string[] {
  const sentences = text
    .split(/(?<=[.?!।])\s+/u)
    .map((s) => s.trim())
    .filter(Boolean);
  if (sentences.length <= 2) return sentences.length ? sentences : [text];
  return [sentences[0], sentences[1], sentences.slice(2).join(" ")];
}

/**
 * Speaks a sentence: the bundled recording if the sample has one (looked up by
 * its exact text), otherwise Sarvam in live mode. Speech is a bonus; the text
 * is always on screen.
 */
export function useSpeech(live: boolean) {
  const [speaking, setSpeaking] = useState(false);
  // Each call gets a number; a newer call stops an older one's remaining parts.
  const turn = useRef(0);

  const say = useCallback(
    async (text: string, language: LanguageCode) => {
      const mine = ++turn.current;
      const bundled = sampleFiles[`${language}|${text}`];
      setSpeaking(true);
      try {
        if (bundled) await player.play(bundled);
        else if (live) {
          // Ask for every part at once; play them in order as each arrives.
          const parts = speechChunks(text).map((part) => speech(part, language));
          parts.forEach((p) => p.catch(() => undefined));
          for (const part of parts) {
            const clip = await part;
            if (turn.current !== mine) return;
            await player.play(clip);
            if (turn.current !== mine) return;
          }
        }
      } catch {
        // Speaking failed; the screen still shows everything.
      } finally {
        if (turn.current === mine) setSpeaking(false);
      }
    },
    [live],
  );

  return { say, speaking };
}
