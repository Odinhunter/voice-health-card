/**
 * The live voice level and elapsed time while recording, outside React.
 *
 * The recorder reports about 11 times a second. Putting that in React state
 * re-rendered the whole app on every report, which cheap phones feel. Instead
 * the rings, time bar and clock subscribe here and write straight to the DOM
 * (CSS custom properties through the CSSOM, which the strict CSP allows).
 */
export type MeterReading = { level: number; elapsed: number };

export type Meter = {
  set: (level: number, elapsed: number) => void;
  reset: () => void;
  read: () => MeterReading;
  subscribe: (listener: (reading: MeterReading) => void) => () => void;
};

export function createMeter(): Meter {
  let reading: MeterReading = { level: 0, elapsed: 0 };
  const listeners = new Set<(reading: MeterReading) => void>();
  const emit = () => listeners.forEach((l) => l(reading));
  return {
    set(level, elapsed) {
      reading = { level, elapsed };
      emit();
    },
    reset() {
      reading = { level: 0, elapsed: 0 };
      emit();
    },
    read: () => reading,
    subscribe(listener) {
      listeners.add(listener);
      listener(reading);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
