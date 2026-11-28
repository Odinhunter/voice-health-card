/**
 * Small, dependency-free WAV helpers shared by the browser recorder and the
 * server's upload check. The app always sends 16 kHz, mono, 16-bit PCM WAV, so
 * every browser (including iPhone Safari) produces the same format.
 */

export const TARGET_RATE = 16_000;

/** Downsamples by averaging each window, which also filters out high frequencies. */
export function downsample(input: Float32Array, fromRate: number, toRate = TARGET_RATE): Float32Array {
  if (fromRate === toRate) return input.slice();
  if (fromRate < toRate) throw new Error("Upsampling is not supported");
  const ratio = fromRate / toRate;
  const length = Math.floor(input.length / ratio);
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(input.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = start; j < end; j++) sum += input[j];
    out[i] = end > start ? sum / (end - start) : 0;
  }
  return out;
}

export function encodeWav(samples: Float32Array, sampleRate = TARGET_RATE): Uint8Array {
  const dataBytes = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };
  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true); // fmt chunk size
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeAscii(36, "data");
  view.setUint32(40, dataBytes, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Uint8Array(buffer);
}

export type WavInfo = { sampleRate: number; channels: number; bitsPerSample: number; durationSec: number };

/**
 * Checks that bytes are the exact WAV format the app produces. Anything else is
 * rejected before it reaches Sarvam.
 */
export function parseWav(bytes: Uint8Array): WavInfo | null {
  if (bytes.length < 44) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const ascii = (offset: number, length: number) =>
    String.fromCharCode(...bytes.subarray(offset, offset + length));
  if (ascii(0, 4) !== "RIFF" || ascii(8, 4) !== "WAVE" || ascii(12, 4) !== "fmt ") return null;
  if (view.getUint32(16, true) !== 16 || view.getUint16(20, true) !== 1) return null;
  const channels = view.getUint16(22, true);
  const sampleRate = view.getUint32(24, true);
  const bitsPerSample = view.getUint16(34, true);
  if (ascii(36, 4) !== "data") return null;
  const dataBytes = view.getUint32(40, true);
  if (dataBytes !== bytes.length - 44) return null;
  if (channels !== 1 || sampleRate !== TARGET_RATE || bitsPerSample !== 16) return null;
  return { sampleRate, channels, bitsPerSample, durationSec: dataBytes / (sampleRate * 2) };
}

/** Root-mean-square loudness of a block of samples, 0 (silent) to 1. */
export function rms(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  return Math.sqrt(sum / samples.length);
}

/** Tiny silent WAV used to unlock audio playback on the first tap (iOS). */
export function silentWav(durationSec = 0.05): Uint8Array {
  return encodeWav(new Float32Array(Math.round(TARGET_RATE * durationSec)));
}

/** A soft two-note chime (rising), used as a "done" signal before speech. */
export function chimeWav(): Uint8Array {
  const notes = [659.25, 987.77]; // E5, B5
  const noteSec = 0.16;
  const samples = new Float32Array(Math.round(TARGET_RATE * noteSec * notes.length));
  notes.forEach((freq, n) => {
    const start = Math.round(n * noteSec * TARGET_RATE);
    const length = Math.round(noteSec * TARGET_RATE);
    for (let i = 0; i < length; i++) {
      const t = i / TARGET_RATE;
      const attack = Math.min(1, i / (0.01 * TARGET_RATE));
      const decay = Math.exp(-t * 14);
      samples[start + i] = 0.25 * attack * decay * Math.sin(2 * Math.PI * freq * t);
    }
  });
  return encodeWav(samples);
}
