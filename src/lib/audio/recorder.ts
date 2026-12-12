import { downsample, encodeWav, rms, TARGET_RATE } from "./wav";

/**
 * Records from the microphone as 16 kHz mono WAV in every browser.
 *
 * It uses ScriptProcessorNode on purpose: it is old but works everywhere,
 * including iPhone Safari, and unlike AudioWorklet it needs no extra script
 * file, which our strict Content-Security-Policy would block.
 */

export interface RecordingResult {
  wav: Blob;
  durationSec: number;
  /** True if anything louder than background noise was heard. */
  speechDetected: boolean;
}

export interface RecorderOptions {
  maxSec: number;
  silenceSec: number;
  onLevel?: (level: number, elapsedSec: number) => void;
  onAutoStop?: (reason: "silence" | "max") => void;
  /**
   * Short answers (the health-history interview): wait up to this long for
   * speech to start, then stop only after speech followed by `silenceSec` of
   * quiet. The "speaking" level adapts to the room (2.5 times the noise in
   * the first ~0.3 s), so a noisy hall does not keep it listening forever.
   */
  leadSec?: number;
  /** Fail instead of recording silently if the browser has not allowed audio (no tap): the caller shows "Tap to answer". */
  mustRun?: boolean;
}

export class NeedsTapError extends Error {}

/** Loudness above this counts as someone speaking (with auto gain on). */
const SPEECH_LEVEL = 0.02;

type AudioSessionNavigator = Navigator & { audioSession?: { type: string } };

export function recordingSupported(): boolean {
  return typeof window !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof AudioContext !== "undefined";
}

export class Recorder {
  private ctx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private processor: ScriptProcessorNode | null = null;
  private chunks: Float32Array[] = [];
  private elapsed = 0;
  private lastLoud = 0;
  private heard = false;
  private stopped = false;

  /** Must be called from a tap so the browser allows audio. */
  async start(options: RecorderOptions): Promise<void> {
    // Create the audio context before any await, while still inside the tap.
    const ctx = new AudioContext();
    this.ctx = ctx;
    try {
      (navigator as AudioSessionNavigator).audioSession!.type = "play-and-record";
    } catch {
      // Not Safari 16.4+; nothing to do.
    }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch (err) {
      await ctx.close().catch(() => undefined);
      this.ctx = null;
      throw err;
    }
    if (ctx.state === "suspended") await ctx.resume().catch(() => undefined);
    if (options.mustRun && ctx.state !== "running") {
      this.release();
      throw new NeedsTapError();
    }
    const lead = options.leadSec;
    let threshold = SPEECH_LEVEL;
    let noise = 0;
    let noiseBlocks = 0;

    const source = ctx.createMediaStreamSource(this.stream);
    const processor = ctx.createScriptProcessor(4096, 1, 1);
    const mute = ctx.createGain();
    mute.gain.value = 0; // processing needs a connected output, but we don't want to hear ourselves
    source.connect(processor);
    processor.connect(mute);
    mute.connect(ctx.destination);
    this.processor = processor;

    processor.onaudioprocess = (event) => {
      if (this.stopped) return;
      const block = event.inputBuffer.getChannelData(0);
      this.chunks.push(new Float32Array(block));
      this.elapsed += block.length / ctx.sampleRate;
      const level = rms(block);
      if (lead !== undefined && this.elapsed <= 0.3) {
        // The room's own level before anyone speaks; capped, so a loud start still counts as speech.
        noise += level;
        noiseBlocks += 1;
        threshold = Math.min(0.08, Math.max(SPEECH_LEVEL, (2.5 * noise) / noiseBlocks));
      } else if (level > threshold) {
        this.heard = true;
        this.lastLoud = this.elapsed;
      }
      options.onLevel?.(level, this.elapsed);
      if (this.elapsed >= options.maxSec) {
        this.stopped = true;
        options.onAutoStop?.("max");
      } else if (lead !== undefined) {
        if ((this.heard && this.elapsed - this.lastLoud >= options.silenceSec) || (!this.heard && this.elapsed >= lead)) {
          this.stopped = true;
          options.onAutoStop?.("silence");
        }
      } else if (this.elapsed - this.lastLoud >= options.silenceSec && this.elapsed > 1.5) {
        this.stopped = true;
        options.onAutoStop?.("silence");
      }
    };
  }

  /** Stops recording and releases the microphone (needed for full-volume playback on iPhone). */
  async stop(): Promise<RecordingResult> {
    this.stopped = true;
    const rate = this.ctx?.sampleRate ?? TARGET_RATE;
    this.release();
    const total = this.chunks.reduce((n, c) => n + c.length, 0);
    const merged = new Float32Array(total);
    let offset = 0;
    for (const c of this.chunks) {
      merged.set(c, offset);
      offset += c.length;
    }
    this.chunks = [];
    const samples = downsample(merged, rate);
    const wav = encodeWav(samples);
    return {
      wav: new Blob([wav as Uint8Array<ArrayBuffer>], { type: "audio/wav" }),
      durationSec: samples.length / TARGET_RATE,
      speechDetected: this.heard,
    };
  }

  cancel(): void {
    this.stopped = true;
    this.chunks = [];
    this.release();
  }

  private release(): void {
    if (this.processor) this.processor.onaudioprocess = null;
    this.processor?.disconnect();
    this.stream?.getTracks().forEach((t) => t.stop());
    void this.ctx?.close().catch(() => undefined);
    this.processor = null;
    this.stream = null;
    this.ctx = null;
  }
}
