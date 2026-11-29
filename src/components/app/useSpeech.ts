"use client";

import { useCallback, useState } from "react";
import { player } from "@/lib/audio/player";
import { speech } from "@/lib/client/api";
import type { LanguageCode } from "@/lib/languages";
import sampleAudio from "@/lib/sample-audio.json";

const sampleFiles = (sampleAudio as { files: Record<string, string> }).files;

/**
 * Speaks a sentence: the bundled recording if the sample has one (looked up by
 * its exact text), otherwise Sarvam in live mode. Speech is a bonus; the text
 * is always on screen.
 */
export function useSpeech(live: boolean) {
  const [speaking, setSpeaking] = useState(false);

  const say = useCallback(
    async (text: string, language: LanguageCode) => {
      const bundled = sampleFiles[`${language}|${text}`];
      setSpeaking(true);
      try {
        if (bundled) await player.play(bundled);
        else if (live) await player.play(await speech(text, language));
      } catch {
        // Speaking failed; the screen still shows everything.
      } finally {
        setSpeaking(false);
      }
    },
    [live],
  );

  return { say, speaking };
}
