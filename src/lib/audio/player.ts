import { chimeWav, silentWav } from "./wav";
import { withBase } from "@/lib/base-path";

/**
 * Plays spoken read-backs through one shared <audio> element.
 * - iPhone only allows sound that a tap started, so unlock() plays a moment of
 *   silence on the first tap and the same element is reused afterwards.
 * - An <audio> element still plays with the iPhone's silent switch on, unlike
 *   Web Audio.
 */

type AudioSessionNavigator = Navigator & { audioSession?: { type: string } };

class Player {
  private el: HTMLAudioElement | null = null;
  private objectUrl: string | null = null;
  private finish: (() => void) | null = null;

  private element(): HTMLAudioElement {
    if (!this.el) {
      this.el = new Audio();
      this.el.preload = "auto";
    }
    return this.el;
  }

  /** Call inside a tap handler, before any await. */
  unlock(): void {
    const el = this.element();
    if (el.dataset.unlocked === "1") return;
    const url = URL.createObjectURL(new Blob([silentWav() as Uint8Array<ArrayBuffer>], { type: "audio/wav" }));
    el.src = url;
    el.play()
      .then(() => {
        el.dataset.unlocked = "1";
      })
      .catch(() => undefined)
      .finally(() => URL.revokeObjectURL(url));
  }

  /** Plays a URL or a Blob. Resolves when playback ends, is stopped, or fails. */
  play(source: string | Blob): Promise<void> {
    this.stop();
    try {
      (navigator as AudioSessionNavigator).audioSession!.type = "playback";
    } catch {
      // Not Safari 16.4+.
    }
    const el = this.element();
    if (source instanceof Blob) {
      this.objectUrl = URL.createObjectURL(source);
      el.src = this.objectUrl;
    } else {
      el.src = withBase(source);
    }
    return new Promise<void>((resolve) => {
      const done = () => {
        el.removeEventListener("ended", done);
        el.removeEventListener("error", done);
        this.finish = null;
        resolve();
      };
      this.finish = done;
      el.addEventListener("ended", done);
      el.addEventListener("error", done);
      el.play().catch(done);
    });
  }

  /** Plays the short "done" chime. */
  chime(): Promise<void> {
    return this.play(new Blob([chimeWav() as Uint8Array<ArrayBuffer>], { type: "audio/wav" }));
  }

  stop(): void {
    if (this.el) {
      this.el.pause();
      this.el.removeAttribute("src");
      this.el.load();
    }
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = null;
    this.finish?.();
  }
}

export const player = new Player();
