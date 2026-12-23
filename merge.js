import { GYMS, rankOf } from './gyms.js';

// Used when restoring a backup.
// Combines two copies of the training log without losing anything:
// every entry from both sides is kept; deletions win; newer edits win.

// Returns a safe copy of an entry, or null when it can't be used. One damaged entry must never stop the app.
export function cleanEntry(e) {
  if (!e || typeof e !== 'object' || typeof e.id !== 'string' || !e.id) return null;
  if (typeof e.d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(e.d) || isNaN(new Date(e.d + 'T00:00'))) return null;
  const num = (v, fallback) => (v !== null && v !== '' && Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : fallback);
  const text = v => (typeof v === 'string' ? v : '');
  const base = { ...e, t: Number(e.t) || 0 };
  if (e.s === 'gym') {
    const reps = num(e.reps, null);
    if (!text(e.ex).trim() || reps === null) return null;
    return { ...base, kg: num(e.kg, 0), reps, sets: num(e.sets, 1) || 1, rpe: num(e.rpe, null) || null };
  }
  if (e.s === 'cali') {
    const v = num(e.v, null);
    if (v === null) return null;
    return { ...base, sk: text(e.sk) in {} ? null : text(e.sk) || null, name: text(e.name), stepName: text(e.stepName), m: e.m === 'reps' ? 'reps' : 'hold', v, step: Math.round(num(e.step, 0)), sets: num(e.sets, 1) || 1, add: num(e.add, 0) };
  }
  if (e.s === 'climb') {
    if (!['flash', 'send', 'try'].includes(e.r)) return null;
    if (text(e.gym)) { // the grade is saved by name; its rank (g) follows from the gym's list
      const g = rankOf(e.gym, e.k);
      return g === null ? null : { ...base, br: Object.hasOwn(GYMS[e.gym].branches, text(e.br)) ? e.br : '', g, st: text(e.st) || null };
    }
    if (!Number.isInteger(e.g) || e.g < -1 || e.g > 17) return null;
    return { ...base, st: text(e.st) || null };
  }
  return null;
}

export const cleanWorkouts = list => (Array.isArray(list) ? list : []).filter(w => w && typeof w.id === 'string' && typeof w.name === 'string' && Array.isArray(w.items) && w.items.length && w.items.every(n => typeof n === 'string'));

// Favourites: lists of exercise names, skill keys and 'gym:branch'. Both copies are kept, without doubles.
export function mergeFav(...all) {
  const list = k => [...new Set(all.flatMap(f => (Array.isArray(f?.[k]) ? f[k].filter(x => typeof x === 'string' && x.trim()) : [])))];
  return { gym: list('gym'), cali: list('cali'), climb: list('climb') };
}

export function mergeData(a, b) {
  const deleted = {};
  for (const src of [a?.deleted, b?.deleted]) {
    if (!src || typeof src !== 'object') continue;
    for (const [id, t] of Object.entries(src)) {
      const n = Number(t) || 1;
      deleted[id] = Math.max(deleted[id] || 0, n);
    }
  }
  const newest = list => {
    const byId = new Map();
    for (const e of list) {
      if (!e || typeof e !== 'object' || typeof e.id !== 'string' || deleted[e.id]) continue;
      const old = byId.get(e.id);
      if (!old || (Number(e.t) || 0) > (Number(old.t) || 0)) byId.set(e.id, e);
    }
    return [...byId.values()];
  };
  const entries = newest([...(a?.entries || []), ...(b?.entries || [])].map(cleanEntry)).sort((x, y) =>
    x.d < y.d ? -1 : x.d > y.d ? 1 : (Number(x.t) || 0) - (Number(y.t) || 0));
  const workouts = newest([...cleanWorkouts(a?.workouts), ...cleanWorkouts(b?.workouts)]); // backups from before workouts have none
  return { entries, workouts, deleted, fav: mergeFav(a?.fav, b?.fav) };
}
