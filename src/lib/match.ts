/**
 * Fuzzy matching for medicine names, which speech recognition often gets
 * slightly wrong ("Metfornin" for "Metformin").
 */

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const curr = [i];
    for (let j = 1; j <= b.length; j++) {
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = curr;
  }
  return prev[b.length];
}

const simplify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");

/** How alike two names are, from 0 (nothing in common) to 1 (same). */
export function nameSimilarity(a: string, b: string): number {
  const x = simplify(a);
  const y = simplify(b);
  if (!x || !y) return 0;
  return 1 - levenshtein(x, y) / Math.max(x.length, y.length);
}

/** Index of the closest name at or above `threshold`, or -1. */
export function closestName(name: string, candidates: readonly string[], threshold = 0.75): number {
  let best = -1;
  let bestScore = threshold;
  candidates.forEach((c, i) => {
    const score = nameSimilarity(name, c);
    if (score >= bestScore) {
      best = i;
      bestScore = score;
    }
  });
  return best;
}
