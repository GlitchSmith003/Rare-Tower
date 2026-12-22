const KEY = "rare-tower-best";
const listeners = new Set<() => void>();
let best = 0;
let loaded = false;

export function subscribeBest(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getBestServer() {
  return 0;
}

export function getBest() {
  if (loaded) return best;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? Number(raw) : 0;
    best = Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
  } catch {
    best = 0;
  }
  return best;
}

export function rememberBest(stories: number) {
  const current = getBest();
  if (stories <= current) return current;
  best = stories;
  try {
    localStorage.setItem(KEY, String(best));
  } catch {
    // The climb still counts for this visit if the browser refuses the write.
  }
  listeners.forEach((listener) => listener());
  return best;
}
