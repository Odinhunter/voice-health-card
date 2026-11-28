import { describe, expect, it } from "vitest";
import { downsample, encodeWav, parseWav, rms, TARGET_RATE } from "@/lib/audio/wav";

describe("wav", () => {
  it("encodes a WAV that parses back to the expected format", () => {
    const samples = new Float32Array(TARGET_RATE); // 1 second
    const info = parseWav(encodeWav(samples));
    expect(info).toEqual({ sampleRate: 16000, channels: 1, bitsPerSample: 16, durationSec: 1 });
  });

  it("rejects anything that is not our exact format", () => {
    const wav = encodeWav(new Float32Array(1000));
    expect(parseWav(wav.slice(0, 40))).toBeNull();
    const wrongRate = wav.slice();
    new DataView(wrongRate.buffer).setUint32(24, 44100, true);
    expect(parseWav(wrongRate)).toBeNull();
    const truncated = wav.slice(0, wav.length - 2);
    expect(parseWav(truncated)).toBeNull();
    expect(parseWav(new TextEncoder().encode("not audio at all, just some text padding..."))).toBeNull();
  });

  it("downsamples 48 kHz to 16 kHz", () => {
    const input = new Float32Array(48000).fill(0.5);
    const out = downsample(input, 48000);
    expect(out.length).toBe(16000);
    expect(out[100]).toBeCloseTo(0.5);
  });

  it("measures loudness", () => {
    expect(rms(new Float32Array(100))).toBe(0);
    expect(rms(new Float32Array(100).fill(0.5))).toBeCloseTo(0.5);
  });
});
