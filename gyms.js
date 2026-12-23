// Bouldering gyms: their branches and their own grades, from easiest to hardest.
// All branches of a gym share its grades. Each gym is tracked on its own, because the scales can't be compared fairly.
//
// Checked on 23 Dec 2026:
//   Camp5  colours and V grades: the "Boulder grades" chart on camp5.com/routesetting
//   BHub   numbers and V grades: the "Grading system" sign on bhubbouldering.com
//   Bump   1 to 12 dots, then Alien. Bump publishes no V grades for them, so none are shown.
//
// Never rename or remove a gym id, branch id or grade k: saved climbs point to them.
// If a gym changes what its grades mean, add a new gym id instead of editing the old list.
const camp5 = (k, n, v, c) => ({ k, n, v, c });
const FONT = ['3', '4', '5', '5+', '6A', '6B', '6C', '7A', '7A+', '7B', '7C', '7C+', '8A', '8A+', '8B', '8B+', '8C', '8C+', '9A'];

export const GYMS = {
  camp5: {
    name: 'Camp5',
    branches: { '1utama': '1 Utama', ecocity: 'KL Eco City', kleast: 'KL East', utropolis: 'Utropolis', jumpa: 'Jumpa (closed)', paradigm: 'Paradigm JB' },
    hidden: ['jumpa', 'paradigm'], // not offered: closed since 21 Dec 2026, and in Johor. Kept so climbs saved there still show.
    grades: [
      camp5('pink', 'Pink', 'VB–V1', '#d93277'), camp5('blue', 'Blue', 'V0–V2', '#4eaae8'), camp5('yellow', 'Yellow', 'V1–V3', '#fbe04a'),
      camp5('orange', 'Orange', 'V2–V4', '#e27038'), camp5('green', 'Green', 'V3–V5', '#4ca55c'), camp5('purple', 'Purple', 'V4–V6', '#94308b'),
      camp5('red', 'Red', 'V5–V7', '#da3933'), camp5('black', 'Black', 'V6–V8+', '#000000'),
    ],
  },
  bump: {
    name: 'Bump',
    branches: { jayaone: 'Jaya One', pbj: 'Pavilion Bukit Jalil', sunway: 'Sunway Square' },
    note: 'Bump has no official V grades, so your dots are tracked on their own.',
    grades: [
      ...Array.from({ length: 12 }, (_, i) => ({ k: String(i + 1), n: `${i + 1} dot${i ? 's' : ''}`, dots: i + 1 })),
      { k: 'alien', n: 'Alien', v: 'Hardest' },
    ],
  },
  bhub: {
    name: 'BHub',
    branches: { pj: 'Seksyen 51A, PJ', hextar: 'Hextar' },
    hidden: ['hextar'], // not open yet: remove this line when it opens
    grades: [
      { k: '1', n: 'B1', v: 'VB', c: '#ffffff' }, { k: '2', n: 'B2', v: 'V0', c: '#a4d233' }, { k: '3', n: 'B3', v: 'V1', c: '#f0d02c' },
      { k: '4', n: 'B4', v: 'V2–V3', c: '#3d57a8' }, { k: '5', n: 'B5', v: 'V3–V4', c: '#5b2d8a' }, { k: '6', n: 'B6', v: 'V4–V5', c: '#f08a3c' },
      { k: '7', n: 'B7', v: 'V5–V6', c: '#b3202a' }, { k: '8', n: 'B8', v: 'V6–V7', c: '#b5309a' }, { k: '9', n: 'B9', v: 'V7–V8', c: '#000000' },
      { k: 'beast', n: 'Beast', v: 'V9+', c: '#9a9a9a' },
      { k: 'wild', n: 'Wild card', v: 'Any grade', wild: true }, // could be any grade, so it never counts as a best
    ],
  },
  // Every other gym, and all climbs logged before gyms were added. Ranks start at -1 (VB).
  v: { name: 'Other gym', branches: { any: 'Any other gym (V grades)' }, grades: FONT.map((f, i) => ({ k: String(i - 1), n: i ? `V${i - 1}` : 'VB', v: f })) },
};
export const WILD = -3; // below "nothing finished" (-2)
export const lowest = id => (id === 'v' ? -1 : 0);
export const rankOf = (id, k) => {
  const i = Object.hasOwn(GYMS, id) ? GYMS[id].grades.findIndex(x => x.k === String(k)) : -1;
  return i < 0 ? null : GYMS[id].grades[i].wild ? WILD : i + lowest(id);
};
export const gradeAt = (id, rank) => (rank === WILD ? GYMS[id].grades.find(x => x.wild) : GYMS[id].grades[rank - lowest(id)]);
export const topRank = id => GYMS[id].grades.filter(x => !x.wild).length - 1 + lowest(id);
