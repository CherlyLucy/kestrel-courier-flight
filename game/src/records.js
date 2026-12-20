// Best-leg record persistence. Storage is injected so the logic is testable
// headlessly; in the browser main.js passes window.localStorage. Every access
// is guarded — private-mode / disabled storage must never break the game.
const KEY = 'kestrel-courier.best-leg.v1';

export function loadBest(storage) {
  try {
    const raw = storage && storage.getItem(KEY);
    if (!raw) return null;
    const best = JSON.parse(raw);
    if (!best || !Number.isFinite(best.score) || typeof best.grade !== 'string') return null;
    return { score: best.score, grade: best.grade, leg: Number(best.leg) || 1 };
  } catch { return null; }
}

/** Record a finished leg; returns { best, isNew } — isNew only on a strict improvement. */
export function recordLeg(storage, { score, grade, leg }) {
  const prev = loadBest(storage);
  if (prev && prev.score >= score) return { best: prev, isNew: false };
  const best = { score, grade, leg };
  try { if (storage) storage.setItem(KEY, JSON.stringify(best)); } catch { /* storage unavailable */ }
  return { best, isNew: true };
}

const BADGE_KEY = 'kestrel-courier.badges.v1';

export function loadBadges(storage) {
  try {
    const raw = storage && storage.getItem(BADGE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : [];
  } catch { return []; }
}

/** Merge newly earned badge ids; returns { badges, fresh } (fresh = first time). */
export function recordBadges(storage, earned) {
  const prev = loadBadges(storage);
  const fresh = earned.filter((id) => !prev.includes(id));
  const badges = [...prev, ...fresh];
  try { if (storage && fresh.length) storage.setItem(BADGE_KEY, JSON.stringify(badges)); } catch { /* ignore */ }
  return { badges, fresh };
}
