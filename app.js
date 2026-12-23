import { mergeData, mergeFav, cleanEntry, cleanWorkouts } from './merge.js';
import { GYMS, WILD, lowest, rankOf, gradeAt, topRank } from './gyms.js';
import { AREAS, MACHINES, SKILLS, SKILL_INFO, SKILL_AREAS, STYLES, STYLE_INFO, STYLE_GROUPS, mPic } from './exercises.js';
import { moveOf, play } from './moves.js';
import { stepsOf } from './steps.js';

/* ---------- helpers ---------- */
const KEY = 'pb:v1'; // from the app's first name; never change it or saved logs disappear
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ymd = dt => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
const today = () => ymd(new Date());
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const daysBetween = (a, b) => Math.round((parseD(b) - parseD(a)) / 864e5);
const addDays = (s, n) => { const dt = parseD(s); dt.setDate(dt.getDate() + n); return ymd(dt); };
const yearOf = s => (s.slice(0, 4) === today().slice(0, 4) ? {} : { year: 'numeric' }); // only when it isn't this year
const fmtD = s => parseD(s).toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...yearOf(s) });
const fmtDay = s => {
  const n = daysBetween(s, today());
  if (n === 0) return 'Today';
  if (n === 1) return 'Yesterday';
  return parseD(s).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', ...yearOf(s) });
};
const round = (n, p = 1) => Math.round(n * 10 ** p) / 10 ** p;
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const validDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(parseD(s));
const weeks = d => (d < 14 ? `${d} days` : `${Math.floor(d / 7)} weeks`);

/* ---------- reference data ---------- */
const machineFor = name => MACHINES.find(m => gymKey(m.n) === gymKey(name));

const skillName = k => (SKILL_INFO[k].name || SKILLS[k].name).replace(/-/g, '\u2011'); // hyphens that never split a word
const placeId = e => (GYMS[e.gym] ? e.gym : 'v'); // climbs from before gyms were added use V grades
const gName = (id, rank) => gradeAt(id, rank).n;
const placeName = e => (placeId(e) === 'v' ? '' : `${GYMS[e.gym].name}${GYMS[e.gym].branches[e.br] ? ', ' + GYMS[e.gym].branches[e.br] : ''}`);
const RES = { flash: 'first try', send: 'finished', try: 'not finished' };
const ico = d => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const RES_ICO = { flash: ico('<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>'), send: ico('<path d="m5 12.5 4.5 4.5L19 7.5"/>'), try: ico('<path d="M7 7l10 10M17 7 7 17"/>') };
const climbChip = e => `<button type="button" data-del="${esc(e.id)}" class="r-${e.r}" aria-label="Remove ${gName(placeId(e), e.g)} ${RES[e.r]}">${gName(placeId(e), e.g)} ${RES_ICO[e.r]}</button>`;
const setTxt = e => (e.kg > 0 ? `${e.kg}kg${isHelp(e.ex) ? ' help' : ''} × ${repsTxt(e.reps)}` : repsTxt(e.reps));
const repsTxt = n => `${n} rep${n === 1 ? '' : 's'}`;
const setsTxt = n => `${n} set${n === 1 ? '' : 's'}`;
const isSend = e => e.r === 'flash' || e.r === 'send';

/* ---------- storage ---------- */
const blank = () => ({ entries: [], deleted: {}, lastBackup: 0, seenWelcome: false, sport: 'gym', pSport: 'gym', workouts: [], run: null, place: null, fav: { gym: [], cali: [], climb: [] } });
function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
    const d = JSON.parse(raw || 'null');
    if (d && Array.isArray(d.entries)) {
      const out = Object.assign(blank(), d);
      // What this version can't read is kept aside, never thrown away: a newer version may know it.
      const all = [...d.entries, ...(Array.isArray(d.unread) ? d.unread : [])];
      out.entries = all.map(cleanEntry).filter(Boolean).sort(byTime);
      out.unread = all.filter(e => e && typeof e === 'object' && !cleanEntry(e));
      out.workouts = cleanWorkouts(out.workouts);
      if (!out.deleted || typeof out.deleted !== 'object') out.deleted = {};
      out.fav = mergeFav(out.fav);
      return out;
    }
  } catch { /* fall through */ }
  if (raw) try { localStorage.setItem(KEY + ':broken', raw); } catch { /* no space for a copy */ }
  return blank();
}
const byTime = (a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.t - b.t);
let db = load();
let saveFailed = false;
function persist() {
  const before = saveFailed;
  try { localStorage.setItem(KEY, JSON.stringify(db)); saveFailed = false; if (before) renderBackupStatus(); } catch {
    saveFailed = true;
    toast('Saved');
  }
}
let askedPersist = false;
function requestPersist() {
  if (askedPersist) return;
  askedPersist = true;
  navigator.storage?.persist?.().catch(() => {});
}
const live = () => db.entries.filter(e => !db.deleted[e.id]);
function addEntry(e) {
  const entry = { id: uid(), t: Date.now(), ...e };
  db.entries.push(entry);
  db.entries.sort(byTime);
  persist(); requestPersist(); renderAll();
  return entry;
}
function deleteEntry(id) {
  const e = db.entries.find(x => x.id === id);
  if (!e) return;
  db.deleted[id] = Date.now();
  db.entries = db.entries.filter(x => x.id !== id);
  persist(); renderAll();
  toast('Deleted', 'Undo', () => {
    const { id: _old, ...rest } = e; // keeps its time, so the order stays right
    addEntry(rest);
  });
}

/* ---------- toast ---------- */
let toastTimer;
function toast(msg, actionLabel, action) {
  if (saveFailed && /^(Saved|New best|Hardest|Restored|Updated|Deleted|Added|Removed)/.test(msg)) { msg = 'Not saved: this phone has no space left for the app. Export a backup now.'; actionLabel = null; }
  const el = $('#toast');
  el.innerHTML = `<span>${esc(msg)}</span>${actionLabel ? `<button type="button">${esc(actionLabel)}</button>` : ''}`;
  if (actionLabel) $('button', el).onclick = ev => { ev.currentTarget.onclick = null; el.classList.remove('show'); action(); }; // once, even on a double tap
  el.classList.toggle('best', /^(New best|Hardest)/.test(msg));
  el.classList.add('show');
  clearTimeout(toastTimer);
  const hide = () => {
    if (el.contains(document.activeElement) && el.classList.contains('show')) toastTimer = setTimeout(hide, 1000);
    else el.classList.remove('show');
  };
  toastTimer = setTimeout(hide, actionLabel ? 8000 : 2600);
}

/* ---------- scoring ---------- */
const gymKey = name => name.trim().toLowerCase().replace(/\s+/g, ' ');
const e1rm = e => (e.kg > 0 ? (e.reps <= 1 ? e.kg : e.kg * (1 + e.reps / 30)) : e.reps);
// How to compare sets: 'help' machines get harder with less kg; bodyweight moves go by added kg, then reps;
// everything else by the estimated 1-rep max.
const isHelp = name => /^assisted\b/i.test(name || '');
const gymKind = it => (isHelp(it.name) ? 'help' : machineFor(it.name)?.bw || it.entries.filter(e => !(e.kg > 0)).length * 2 > it.entries.length ? 'body' : 'lift');
const gymScore = kind => e => (kind === 'help' ? -e.kg + e.reps / 1000 : kind === 'body' ? (e.kg || 0) + e.reps / 1000 : e.kg > 0 ? e1rm(e) : e.reps / 1000);
const bestOf = (entries, score) => entries.reduce((a, b) => (score(b) > score(a) + 1e-9 ? b : a));
const caliKey = e => (e.sk && SKILLS[e.sk] ? e.sk : 'c:' + gymKey(e.name || 'custom'));
const caliName = e => (e.sk && SKILLS[e.sk] ? SKILLS[e.sk].name : e.name || 'Custom skill');
const caliScore = e => (e.step || 0) * 1e6 + (e.add || 0) * 1e3 + (e.v || 0);
// A skill can be logged in seconds or in reps; they can't be compared, so follow the one used last.
const sameKind = it => it.entries.filter(e => e.m === it.entries[it.entries.length - 1].m);
const caliTarget = m => (m === 'hold' ? 15 : 10);
const caliLevel = e => {
  const part = (e.v || 0) / ((e.v || 0) + caliTarget(e.m)); // more reps or seconds: always higher, never past the next level
  return (e.step || 0) + (e.add > 0 ? 0.5 + 0.4 * (e.add / (e.add + 40)) + part / 5000 : 0.5 * part);
};
const caliDesc = e => {
  const amount = e.m === 'hold' ? `${e.v} sec` : repsTxt(e.v);
  const step = e.stepName ? `${e.stepName}, ` : '';
  return `${step}${amount}${e.add > 0 ? ` +${e.add}kg` : ''}`;
};

function gymCat(name) {
  const n = ' ' + name.toLowerCase() + ' ';
  if (/crunch|(leg|knee) raise|sit-?up|plank|twist|rollout|woodchop|side bend|back extension|hyperextension|toe touch|pallof|rotary/.test(n)) return 'other';
  if (/pull-through/.test(n)) return 'legs';
  if (/squat|deadlift|good morning|swing|sled|lunge|\bleg|rdl|hip |thrust|calf|split|step-up|glute|hamstring|quad/.test(n)) return 'legs';
  if (/\blat(eral)? raise/.test(n)) return 'push';
  if (/\brows?\b|\browing\b|pull|\bchin\b| lat |pulldown|curl|face|shrug|lever|rear delt/.test(n)) return 'pull';
  if (/bench|press|skull|dip|push|fly|tricep|extension|raise/.test(n)) return 'push';
  return 'other';
}

// best score per training day
function perDay(entries, score) {
  const m = new Map();
  for (const e of entries) {
    const s = score(e);
    if (!m.has(e.d) || s > m.get(e.d).y) m.set(e.d, { d: e.d, y: s, e });
  }
  return [...m.values()].sort((a, b) => (a.d < b.d ? -1 : 1));
}

// Plateau logic: stuck = no new best in 21+ days with 3+ sessions since
function analyze(pts) {
  const n = pts.length;
  if (!n) return { state: 'new', sessions: 0 };
  let best = -Infinity, prDate = pts[0].d, prPoint = pts[0], since = 0;
  for (const p of pts) {
    if (p.y > best + 1e-9) { best = p.y; prDate = p.d; prPoint = p; since = 0; } else since++;
  }
  const t = today();
  const last = pts[n - 1].d;
  const daysSincePR = daysBetween(prDate, t);
  const daysSinceLast = daysBetween(last, t);
  let state;
  if (n < 3) state = 'new';
  else if (daysSinceLast > 35) state = 'inactive';
  else if (daysSincePR < 21) state = prDate === pts[0].d ? 'start' : 'up'; // still the first result: nothing has improved yet
  else if (since >= 3) state = 'stuck';
  else state = 'slow';
  return { state, best, prDate, prPoint, since, sessions: n, last, daysSincePR, daysSinceLast };
}

/* ---------- item collections ---------- */
function gymItems() {
  const m = new Map();
  for (const e of live()) {
    if (e.s !== 'gym') continue;
    const k = gymKey(e.ex);
    if (!m.has(k)) m.set(k, { key: k, name: e.ex, entries: [] });
    const it = m.get(k); it.entries.push(e); it.name = e.ex;
  }
  return [...m.values()];
}
function caliItems() {
  const m = new Map();
  for (const e of live()) {
    if (e.s !== 'cali') continue;
    const k = caliKey(e);
    if (!m.has(k)) m.set(k, { key: k, name: caliName(e), sk: e.sk, entries: [] });
    m.get(k).entries.push(e);
  }
  return [...m.values()];
}
const climbEntries = () => live().filter(e => e.s === 'climb');
const climbPerDay = entries => {
  const m = new Map();
  for (const e of entries) {
    if (!m.has(e.d)) m.set(e.d, { d: e.d, y: -2 });
    if (isSend(e)) m.get(e.d).y = Math.max(m.get(e.d).y, e.g);
  }
  return [...m.values()].sort((a, b) => (a.d < b.d ? -1 : 1));
};

/* ---------- how to do it: moving picture and steps ---------- */
const PICS = { gym: n => machineFor(n), cali: k => SKILL_INFO[k], climb: s => STYLE_INFO[s] };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const playPic = (svg, kind, key) => play(svg, PICS[kind](key).d, moveOf[kind](PICS[kind](key).n || key), calm());
const VIDEO = { gym: n => `${n} how to do`, cali: k => `${SKILLS[k].name} calisthenics tutorial`, climb: s => `${s} climbing technique` };
const guides = {}; // for each form: what is shown, and if it is open
// Open the first time; closed once it is in your log, so the form stays short.
function renderGuide(kind, key, known) {
  const el = $(`#${{ gym: 'g', cali: 'c', climb: 'k' }[kind]}-guide`), steps = key ? stepsOf(kind, machineFor(key)?.n || key) : null;
  const g = guides[kind] ||= {};
  if (g.key !== key) { g.key = key; g.open = !known(); g.drawn = null; }
  el.classList.toggle('hidden', !steps);
  el.closest('.logform').classList.toggle('guided', !!steps && g.open);
  if (!steps || g.drawn === g.open) return;
  g.drawn = g.open;
  g.stop?.(); g.stop = null;
  el.innerHTML = !g.open ? '<button type="button" class="morebtn" aria-expanded="false">How to do it</button>'
    : `<div class="how">${mPic(PICS[kind](key))}<ol>${steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>
      <div class="howend"><a href="https://www.youtube.com/results?search_query=${encodeURIComponent(VIDEO[kind](key))}" target="_blank" rel="noopener noreferrer">Find a video on YouTube</a><button type="button" aria-expanded="true">Hide</button></div>`;
  $('button', el).onclick = () => { g.open = !g.open; renderGuide(kind, key, known); $('button', el).focus({ preventScroll: true }); };
  if (g.open) g.stop = playPic($('svg', el), kind, key);
}
const gymGuide = () => renderGuide('gym', $('#g-ex').value, () => gymItems().some(i => i.key === gymKey($('#g-ex').value)));
const caliGuide = () => renderGuide('cali', skillChosen && $('#c-skill').value !== 'custom' ? $('#c-skill').value : '', () => caliItems().some(i => i.key === $('#c-skill').value));
const climbGuide = () => renderGuide('climb', $('#k-box').classList.contains('hidden') ? getStyle() || '' : '', () => climbEntries().some(e => e.st === getStyle()));
// Small pictures move under the mouse, or while a finger holds them. A hold does not choose.
function wirePreview() {
  let tile = null, stop = null, timer = 0, held = false, at = null;
  const end = () => { clearTimeout(timer); stop?.(); stop = tile = null; };
  const start = b => {
    end();
    const kind = b.dataset.n ? 'gym' : b.dataset.k ? 'cali' : 'climb', key = b.dataset.n || b.dataset.k || b.dataset.v;
    tile = b; stop = playPic($('svg', b), kind, key);
  };
  const of = ev => { const b = ev.target.closest?.('.mtile, .stile'); return b && $('svg', b) ? b : null; };
  document.addEventListener('pointerover', ev => { if (ev.pointerType !== 'mouse') return; const b = of(ev); if (b !== tile) { if (b) start(b); else end(); } });
  document.documentElement.addEventListener('pointerleave', ev => { if (ev.pointerType === 'mouse') end(); });
  document.addEventListener('pointerdown', ev => {
    held = false;
    if (ev.pointerType === 'mouse') return;
    end();
    const b = of(ev); if (!b) return;
    at = [ev.clientX, ev.clientY];
    timer = setTimeout(() => { held = true; start(b); }, 350);
  });
  document.addEventListener('pointermove', ev => { if (ev.pointerType !== 'mouse' && !held && at && Math.hypot(ev.clientX - at[0], ev.clientY - at[1]) > 10) clearTimeout(timer); });
  for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, ev => { if (ev.pointerType === 'mouse') return; end(); if (t === 'pointercancel') held = false; });
  document.addEventListener('click', ev => { if (held && of(ev)) { ev.preventDefault(); ev.stopPropagation(); } held = false; }, true);
  document.addEventListener('contextmenu', ev => { if (of(ev) && (held || at)) ev.preventDefault(); });
}

/* ---------- favourites ---------- */
const favCount = () => db.fav.gym.length + db.fav.cali.length + db.fav.climb.length;
const isFav = (kind, key) => db.fav[kind].some(x => gymKey(x) === gymKey(key));
// What the star next to each choice belongs to; nothing when there is nothing to star.
const STARS = {
  gym: ['#g-star', () => (pickerOpen ? '' : $('#g-ex').value)],
  cali: ['#c-star', () => (skillChosen && $('#c-grid').classList.contains('hidden') && $('#c-skill').value !== 'custom' ? $('#c-skill').value : '')],
  climb: ['#k-star', () => (db.place && db.place.gym !== 'v' && $('#k-places').classList.contains('hidden') ? `${db.place.gym}:${db.place.br}` : '')],
};
function renderStars() {
  for (const [kind, [sel, of]] of Object.entries(STARS)) {
    const key = of(), on = !!key && isFav(kind, key);
    $(sel).classList.toggle('hidden', !key);
    $(sel).classList.toggle('on', on);
    $(sel).setAttribute('aria-pressed', on);
  }
}
function toggleFav(kind) {
  const key = STARS[kind][1](); if (!key) return;
  const on = isFav(kind, key);
  db.fav[kind] = on ? db.fav[kind].filter(x => gymKey(x) !== gymKey(key)) : [...db.fav[kind], key];
  hadFavs = { gym: db.fav.gym.length, cali: db.fav.cali.length };
  persist(); renderStars();
  toast(on ? 'Removed from Favourites' : 'Added to Favourites');
}
// After a restore, or a change in another tab: draw the open lists again, with the new favourites.
let hadFavs = { gym: 0, cali: 0 };
function renderChoices() {
  if (!hadFavs.gym && db.fav.gym.length && !$('#g-ex').value) pickArea = 'fav';
  if (!hadFavs.cali && db.fav.cali.length && !skillChosen) skillArea = 'fav';
  hadFavs = { gym: db.fav.gym.length, cali: db.fav.cali.length };
  renderGym();
  renderSkill(!$('#c-grid').classList.contains('hidden'));
  // The list was only open because no branch was chosen? Then a branch chosen elsewhere closes it.
  renderPlace(!$('#k-where').classList.contains('hidden') && !$('#k-places').classList.contains('hidden'));
}
// "Favourites" is the first group, once there is one.
const withFav = (kind, groups) => (db.fav[kind].length ? { fav: 'Favourites', ...groups } : groups);

/* ---------- light or dark ---------- */
const THEME_KEY = 'pb:theme'; // kept apart from the log: it belongs to this phone, not to a backup
function renderTheme() {
  window.applyTheme();
  let saved = 'auto';
  try { saved = localStorage.getItem(THEME_KEY) || 'auto'; } catch { /* private mode */ }
  $$('#themeSeg button').forEach(b => { b.classList.toggle('on', b.dataset.t === saved); b.setAttribute('aria-pressed', b.dataset.t === saved); });
  $('#themeBtn').setAttribute('aria-label', document.documentElement.dataset.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
}
function setTheme(t) {
  try { if (t === 'auto') localStorage.removeItem(THEME_KEY); else localStorage.setItem(THEME_KEY, t); } catch { toast('Could not save this choice'); }
  renderTheme();
}

/* ---------- backup status ---------- */
const BACKUP_DUE_DAYS = 14;
function backupDue() {
  if (!live().length) return false;
  if (!db.lastBackup) return live().length >= 5; // let new people settle in first
  return (Date.now() - db.lastBackup) / 864e5 >= BACKUP_DUE_DAYS;
}
function renderBackupStatus() {
  const pill = $('#syncPill');
  const due = backupDue();
  pill.textContent = due ? 'Backup due' : 'Saved on phone';
  pill.className = 'pill ' + (due ? 'err' : 'ok');
  const info = $('#backupInfo');
  if (info) {
    info.textContent = db.lastBackup
      ? `Last backup: ${new Date(db.lastBackup).toLocaleDateString()}.` + (due ? ' Time for a new one.' : '')
      : (live().length ? 'No backup yet. Export one now.' : '');
    info.className = 'tiny ' + (due ? 'warn' : 'muted');
  }
  if (saveFailed) { pill.textContent = 'Not saved'; pill.className = 'pill err'; }
}

/* ---------- UI: tabs & segments ---------- */
function showTab(name) {
  $$('.tab').forEach(t => t.classList.toggle('active', t.id === 'tab-' + name));
  $$('.tabs button').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === name);
    if (b.dataset.tab === name) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  window.scrollTo(0, 0);
  pOpen = false;
  if (name === 'progress') renderProgress();
  if (name === 'coach') renderCoach();
  if (name === 'more') renderMore();
}
/* ---------- going back: the arrow, or the phone's own back ---------- */
const listAt = {}; // where each list was when something was chosen
const chosen = () => (db.sport === 'gym' ? !pickerOpen && !!$('#g-ex').value : db.sport === 'cali' && skillChosen && $('#c-grid').classList.contains('hidden'));
const onLog = () => $('#tab-log').classList.contains('active');
function backToList() {
  const at = listAt[db.sport];
  if (db.sport === 'gym') {
    togglePicker(true);
    if (at) { pickArea = at.area; $('#g-q').value = at.q; renderPicker(); }
    $('#g-pick').focus({ preventScroll: true });
  } else {
    if (at) skillArea = at.area;
    renderSkill(true);
    $('#c-pick').focus({ preventScroll: true });
  }
  if (at) window.scrollTo(0, at.y); else toForm(db.sport === 'gym' ? '#f-gym' : '#f-cali');
}
function wireBack() {
  $('#g-back').addEventListener('click', backToList);
  $('#c-back').addEventListener('click', backToList);
  // One extra step in the browser's history, so the phone's back goes to the list and does not close the app.
  document.addEventListener('click', () => setTimeout(() => { if ((chosen() || !onLog()) && !history.state?.inside) history.pushState({ inside: true }, ''); }, 0));
  window.addEventListener('popstate', () => {
    if (history.state?.inside || edit) return;
    if (!onLog()) { if (pOpen) { pOpen = false; renderProgress(); } else showTab('log'); if (chosen()) history.pushState({ inside: true }, ''); } else if (chosen()) backToList(); else history.back();
  });
}
function setSport(s) {
  db.sport = s; persist();
  $$('#sportSeg button').forEach(b => b.classList.toggle('on', b.dataset.s === s));
  $$('.logform').forEach(f => f.classList.toggle('hidden', f.dataset.s !== s));
}

function wireSteppers() {
  $$('.stepper').forEach(st => {
    const inp = $('input', st);
    const step = parseFloat(st.dataset.step) || 1;
    const min = parseFloat(st.dataset.min) || 0;
    const bump = dir => {
      const v = Math.max(min, round((parseFloat(inp.value) || 0) + dir * step, 2));
      inp.value = v;
      inp.dispatchEvent(new Event('input'));
    };
    $('.dec', st).onclick = () => bump(-1);
    $('.inc', st).onclick = () => bump(1);
  });
}
function chipSelect(container, attr) {
  container.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    const was = b.classList.contains('on');
    $$('button', container).forEach(x => x.classList.remove('on'));
    if (!was) b.classList.add('on');
  });
  return () => $(`button.on`, container)?.dataset[attr] ?? null;
}
const num = sel => parseFloat($(sel).value);

/* ---------- GYM form ---------- */
let getRpe;
function gymLastHint() {
  const it = gymItems().find(i => i.key === gymKey($('#g-ex').value || ''));
  const el = $('#g-last');
  $('#g-help').classList.toggle('hidden', gymItems().length > 0);
  if (!it) { el.innerHTML = ''; return; }
  const last = it.entries[it.entries.length - 1];
  const best = bestOf(it.entries, gymScore(gymKind(it)));
  el.innerHTML = `<span>Last time: <b>${setTxt(last)}, ${setsTxt(last.sets)}</b></span><span>Best: <b>${setTxt(best)}</b></span>`;
}
function fillGymFromLast() {
  const k = gymKey($('#g-ex').value || '');
  const it = gymItems().find(i => i.key === k);
  if (!it) return;
  const last = it.entries[it.entries.length - 1];
  $('#g-kg').value = last.kg; $('#g-reps').value = last.reps; $('#g-sets').value = last.sets;
}
let pickArea = 'chest';
const areaChips = (area, groups = AREAS) => Object.entries(groups).map(([k, v]) => `<button type="button" data-a="${k}" class="${k === area ? 'on' : ''}">${v}</button>`).join('');
const tilesFor = (list, isOn) => list.map(m =>
  `<button type="button" class="mtile${isOn(m.n) ? ' on' : ''}${isFav('gym', m.n) ? ' fav' : ''}" data-n="${esc(m.n)}">${mPic(m)}<b>${esc(m.n).replace(/-(?=up\b)/g, '\u2011')}</b></button>`).join('');
const machineTiles = (area, isOn) => tilesFor(MACHINES.filter(m => m.a === area), isOn);
let pickerOpen = true;
const loose = n => gymKey(n).replace(/-/g, ' '); // for matching only; saved names keep their own key
// Search looks through every area; without a search, one area shows at a time.
function renderPicker() {
  const cur = gymKey($('#g-ex').value || ''), q = gymKey($('#g-q').value), words = q.split(' ');
  const hit = n => words.every(w => loose(n).includes(loose(w)));
  $('#g-area').classList.toggle('hidden', !!q);
  if (pickArea === 'fav' && !db.fav.gym.length) pickArea = 'chest';
  $('#g-area').innerHTML = areaChips(pickArea, withFav('gym', AREAS));
  const favs = !q && pickArea === 'fav';
  const list = q ? MACHINES.filter(m => hit(m.n)) : favs ? db.fav.gym.map(machineFor).filter(Boolean) : MACHINES.filter(m => m.a === pickArea);
  $('#g-mgrid').innerHTML = tilesFor(list, n => gymKey(n) === cur);
  const own = q ? gymItems().filter(i => !machineFor(i.name) && hit(i.name)).map(i => i.name) : favs ? db.fav.gym.filter(n => !machineFor(n)) : newestFirst(gymItems()).filter(i => !machineFor(i.name)).slice(0, 6).map(i => i.name);
  const typed = $('#g-q').value.trim().replace(/\s+/g, ' ');
  const isNew = q && ![...list.map(m => m.n), ...own].some(n => loose(n) === loose(q));
  $('#g-own').innerHTML = (own.length && !q && !favs ? '<div class="lbl">Your own</div>' : '') + own.map(n => `<button type="button" class="btn" data-n="${esc(n)}">${esc(n)}</button>`).join('')
    + (isNew ? `<button type="button" class="btn" data-n="${esc(typed)}">Use "${esc(typed)}"</button>` : '');
}
function renderGym() {
  const name = $('#g-ex').value, open = pickerOpen || !name, m = machineFor(name);
  $('#g-pick').classList.toggle('hidden', !name);
  $('#g-picker').classList.toggle('hidden', !open);
  $('#g-rest').classList.toggle('hidden', open);
  $('#w-list').classList.toggle('away', !open && !activeRun());
  $('#w-newbox').classList.toggle('away', !open);
  $('#g-pick').setAttribute('aria-expanded', open);
  fitWeight();
  $('#g-wlabel').textContent = isHelp(name) ? 'Help from the machine (kg)' : m?.bw ? 'Added weight (kg)' : 'Weight (kg)';
  if (name) $('#g-pick').innerHTML = `${m ? mPic(m) : ''}<span><b>${esc(name)}</b><small>${m ? esc(m.how) : 'Your own exercise'}</small></span><em>${open ? 'Close' : 'Change'}</em>`;
  if (open) renderPicker();
  $('#g-back').classList.toggle('hidden', open);
  renderStars(); gymGuide();
}
const fitWeight = () => $('#g-kg').classList.toggle('long', $('#g-kg').value.length > 4);
function togglePicker(open = !pickerOpen) {
  pickerOpen = open;
  $('#g-q').value = '';
  const cur = $('#g-ex').value;
  if (open && cur) pickArea = isFav('gym', cur) ? 'fav' : machineFor(cur)?.a || pickArea;
  renderGym();
}
function wirePicker() {
  $('#g-pick').addEventListener('click', () => togglePicker());
  $('#g-q').addEventListener('input', renderPicker);
  $('#g-q').addEventListener('keydown', ev => {
    if (ev.key !== 'Enter') return;
    ev.preventDefault();
    const only = $$('#g-mgrid button, #g-own button').filter((b, _, all) => all.length === 1 || loose(b.dataset.n) === loose($('#g-q').value));
    if (only.length === 1) choose(only[0].dataset.n); else $('#g-q').blur();
  });
  $('#g-area').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) { pickArea = b.dataset.a; renderPicker(); } });
  const choose = n => { listAt.gym = { y: window.scrollY, area: pickArea, q: $('#g-q').value }; pickGym(n); $('#g-pick').focus({ preventScroll: true }); toForm('#f-gym'); };
  for (const box of ['#g-mgrid', '#g-own']) $(box).addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) choose(b.dataset.n); });
}
// After a choice the list closes, so bring the next step into view.
const toForm = sel => window.scrollTo({ top: Math.max(0, $(sel).getBoundingClientRect().top + window.scrollY - 70) });
function showSaved(form) {
  if (saveFailed) return;
  const b = $('button[type=submit]', form);
  b.textContent = 'Saved ✓';
  clearTimeout(b.timer);
  b.timer = setTimeout(() => { b.textContent = 'Save'; }, 1600);
}
// A double tap on Save must not log a second set.
let savedAt = -1e9, deletedAt = -1e9;
const doubleTap = () => performance.now() - savedAt < 700;
function saveGym(ev) {
  ev.preventDefault(); rollDay();
  if (doubleTap()) return;
  const ex = $('#g-ex').value.trim().replace(/\s+/g, ' ');
  const kg = num('#g-kg'), reps = Math.round(num('#g-reps')), sets = Math.round(num('#g-sets'));
  if (!ex) { toast('Choose an exercise first'); togglePicker(true); return; }
  if (!(kg >= 0 && kg < 1000)) { toast('Check the weight'); return; }
  if (!(reps >= 1 && reps <= 100)) { toast('Reps must be 1–100'); return; }
  if (!(sets >= 1 && sets <= 50)) { toast('Sets must be 1–50'); return; }
  const d = pickedDate('#g-date');
  if (!d) return;
  const prev = gymItems().find(i => i.key === gymKey(ex));
  const rpe = getRpe() ? Number(getRpe()) : null;
  savedAt = performance.now();
  const e = addEntry({ s: 'gym', d, ex, kg, reps, sets, rpe });
  $$('#g-rpe button').forEach(b => b.classList.remove('on'));
  updateMore();
  const score = prev && gymScore(gymKind({ name: ex, entries: [...prev.entries, e] }));
  const isBest = !!prev && score(e) > Math.max(...prev.entries.map(score)) + 1e-9;
  const step = advanceRun(ex);
  const finished = step === 'done' ? '. Workout done' : step === 'next' ? `. Next: ${$('#g-ex').value}` : '';
  if (isBest) toast(`New best! ${ex}, ${setTxt(e)}${finished}`);
  else toast(`Saved: ${ex}, ${setTxt(e)}${finished}`);
  if (!step) showSaved($('#f-gym'));
  else if (step === 'next') toForm('#f-gym'); else window.scrollTo(0, 0);
}

/* ---------- quick picks, workouts, "more" sections ---------- */
// Fill the form for an exercise. A new one gets the default numbers, never the previous exercise's.
function pickGym(name) {
  $('#g-ex').value = name;
  const bw = machineFor(name)?.bw;
  $('#g-kg').value = bw ? 0 : 20; $('#g-reps').value = bw ? 10 : 5; $('#g-sets').value = 3;
  $$('#g-rpe button').forEach(b => b.classList.remove('on'));
  fillGymFromLast(); gymLastHint(); togglePicker(false);
  renderRun(); updateMore();
}
const newestFirst = items => items
  .map(i => ({ ...i, last: i.entries[i.entries.length - 1] }))
  .sort((a, b) => (a.last.d === b.last.d ? b.last.t - a.last.t : a.last.d < b.last.d ? 1 : -1));

let edit = null;
const RUN_MAX = 12 * 36e5; // a workout left open ends by itself
const workouts = () => db.workouts.filter(w => !db.deleted[w.id]);
function activeRun() {
  if (!db.run || Date.now() - db.run.t > RUN_MAX) return null;
  const w = workouts().find(x => x.id === db.run.id);
  if (!w) return null;
  const logged = new Set(live().filter(e => e.s === 'gym' && e.t >= db.run.t).map(e => gymKey(e.ex)));
  return { w, done: w.items.map(n => logged.has(gymKey(n))) };
}
function renderRun() {
  const r = activeRun(), el = $('#w-list');
  el.classList.toggle('away', !r && !pickerOpen && !!$('#g-ex').value);
  $('#w-newbox').innerHTML = r || edit || gymItems().length < 2 ? '' : '<button type="button" class="link wide" data-w="new">Make a workout list</button>';
  if (r) {
    const cur = gymKey($('#g-ex').value || ''), n = r.done.filter(Boolean).length;
    el.innerHTML = `<div class="card run"><div class="runhead"><b>${esc(r.w.name)}</b><span class="muted">${n} of ${r.w.items.length} done</span><button type="button" class="link" data-w="finish">Finish</button></div>
      <div class="quick">${r.w.items.map((x, i) => `<button type="button" data-w="go" data-n="${esc(x)}" class="${gymKey(x) === cur ? 'on' : ''}${r.done[i] ? ' done' : ''}"><b>${r.done[i] ? '✓ ' : ''}${esc(x)}</b></button>`).join('')}</div></div>`;
    return;
  }
  el.innerHTML = !workouts().length ? '' : `<div class="lbl">Your workouts</div><div class="card">${workouts().map(w =>
    `<div class="wrow"><button type="button" class="wstart" data-w="start" data-id="${esc(w.id)}">${ico('<path d="M7 5v14l11-7z"/>')}<b>${esc(w.name)}</b><span>${w.items.length} exercise${w.items.length === 1 ? '' : 's'}</span></button><button type="button" class="link" data-w="edit" data-id="${esc(w.id)}" aria-label="Edit ${esc(w.name)}">Edit</button></div>`).join('')}</div>`;
}
// Called after each gym save: jump to the next exercise not done yet.
function advanceRun(ex) {
  const r = activeRun();
  if (!r) return '';
  const at = r.w.items.findIndex(n => gymKey(n) === gymKey(ex));
  if (at < 0) return '';
  const len = r.w.items.length;
  for (let k = 1; k <= len; k++) {
    const i = (at + k) % len;
    if (!r.done[i]) { pickGym(r.w.items[i]); return 'next'; }
  }
  db.run = null; persist(); renderRun(); togglePicker(true);
  return 'done';
}

let editArea = 'back';
function openEditor(w) {
  const todays = [...new Map(live().filter(e => e.s === 'gym' && e.d === today()).map(e => [gymKey(e.ex), e.ex])).values()];
  edit = w ? { id: w.id, items: [...w.items] } : { id: null, items: todays };
  $('#w-name').value = w ? w.name : '';
  $('#w-add').value = '';
  $('#w-title').textContent = w ? 'Edit workout' : 'New workout';
  $('#w-del').classList.toggle('hidden', !w);
  $('#w-edit').classList.remove('hidden');
  $('#w-list').classList.add('hidden'); $('#f-gym').classList.add('away'); $('#w-newbox').innerHTML = '';
  renderEditor();
  toForm('#w-edit');
}
function closeEditor() {
  edit = null;
  $('#w-edit').classList.add('hidden');
  $('#w-list').classList.remove('hidden'); $('#f-gym').classList.remove('away');
  renderAll();
  window.scrollTo(0, 0);
}
function renderEditor() {
  const has = n => edit.items.some(x => gymKey(x) === gymKey(n));
  $('#w-items').innerHTML = edit.items.length ? edit.items.map((n, i) =>
    `<div class="wrow"><span class="grow">${i + 1}. ${esc(n)}</span><button type="button" class="x" data-up="${i}" aria-label="Move ${esc(n)} up" ${i ? '' : 'disabled'}>↑</button><button type="button" class="x" data-rm="${i}" aria-label="Remove ${esc(n)}">×</button></div>`).join('')
    : '<div class="tiny muted">No exercises yet. Tap pictures below or type a name.</div>';
  const mine = newestFirst(gymItems()).filter(i => !has(i.name)).slice(0, 8);
  $('#w-mine').innerHTML = mine.length ? `<div class="lbl">Tap to add your exercises</div><div class="quick">${mine.map(i => `<button type="button" data-n="${esc(i.name)}"><b>${esc(i.name)}</b></button>`).join('')}</div>` : '';
  $('#w-area').innerHTML = areaChips(editArea);
  $('#w-grid').innerHTML = machineTiles(editArea, has);
}
function editToggle(name) {
  const n = name.trim().replace(/\s+/g, ' ');
  if (!n) return;
  const i = edit.items.findIndex(x => gymKey(x) === gymKey(n));
  if (i >= 0) edit.items.splice(i, 1); else edit.items.push(n);
  renderEditor();
}
function addTyped() {
  const typed = $('#w-add').value.trim();
  const n = [...MACHINES.map(m => m.n), ...gymItems().map(i => i.name)].find(x => loose(x) === loose(typed)) || typed; // "push up" is Push-up
  if (n && !edit.items.some(x => gymKey(x) === gymKey(n))) editToggle(n);
  $('#w-add').value = '';
}
const byName = list => list.sort((a, b) => a.name.localeCompare(b.name));
function saveWorkout() {
  addTyped(); // keep a name that was typed but not added yet
  const name = $('#w-name').value.trim().replace(/\s+/g, ' ');
  if (!edit.items.length) { toast('Add at least one exercise'); return; }
  if (!name) { toast('Give the workout a name'); $('#w-name').focus(); return; }
  const w = { id: edit.id && !db.deleted[edit.id] ? edit.id : uid(), t: Date.now(), name, items: edit.items };
  db.workouts = byName([...db.workouts.filter(x => x.id !== w.id), w]);
  persist(); requestPersist(); closeEditor();
  toast(`Saved workout: ${name}`);
}
function deleteWorkout() {
  const w = db.workouts.find(x => x.id === edit.id);
  if (!w) { closeEditor(); return; } // already deleted in another tab
  db.deleted[w.id] = Date.now();
  db.workouts = db.workouts.filter(x => x.id !== w.id);
  persist(); closeEditor();
  toast(`Deleted ${w.name}`, 'Undo', () => {
    db.workouts = byName([...db.workouts, { ...w, id: uid(), t: Date.now() }]); persist(); renderAll();
  });
}

// "More" buttons hide the optional fields but always show a value that differs from the default.
function updateMore() {
  $$('.morebtn[data-more]').forEach(b => {
    const box = document.getElementById(b.dataset.more), d = $('.date', box).value;
    const open = !box.classList.contains('hidden');
    const set = [validDate(d) && d !== today() ? fmtD(d) : '', box.id === 'g-more' && getRpe() ? `Effort ${getRpe()}` : '', box.id === 'c-more' && num('#c-add') > 0 ? `+${num('#c-add')}kg` : ''].filter(Boolean);
    b.textContent = open ? 'Less' : set.length ? set.join(', ') : b.dataset.label;
    b.setAttribute('aria-expanded', open);
    b.classList.toggle('set', !open && set.length > 0);
  });
}
// The app can stay open overnight: move untouched dates to the new day.
// The chosen day, or null (with a message) when it is in the future. An empty date means today.
function pickedDate(sel) {
  const v = $(sel).value;
  if (!validDate(v)) return today();
  if (v > today()) { toast('That date is in the future'); return null; }
  if (v < '2000-01-01') { toast('Check the year'); return null; }
  return v;
}
let dayShown = today();
function rollDay() {
  const t = today();
  if (t === dayShown) return;
  $$('.date').forEach(i => { i.max = t; if (i.value === dayShown) i.value = t; });
  dayShown = t;
  renderAll();
}

function wireQuick() {
  const onWorkout = ev => {
    const b = ev.target.closest('[data-w]'); if (!b) return;
    const w = workouts().find(x => x.id === b.dataset.id);
    if (b.dataset.w === 'new') openEditor(null);
    if (b.dataset.w === 'edit') openEditor(w);
    if (b.dataset.w === 'go') pickGym(b.dataset.n);
    if (b.dataset.w === 'finish') { db.run = null; persist(); renderRun(); togglePicker(true); }
    if (b.dataset.w === 'start') { db.run = { id: w.id, t: Date.now() }; persist(); pickGym(w.items[0]); }
  };
  $('#w-list').addEventListener('click', onWorkout);
  $('#w-newbox').addEventListener('click', onWorkout);
  $('#w-items').addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.rm) edit.items.splice(Number(b.dataset.rm), 1);
    if (b.dataset.up) { const i = Number(b.dataset.up); edit.items.splice(i - 1, 0, edit.items.splice(i, 1)[0]); }
    renderEditor();
  });
  $('#w-mine').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) editToggle(b.dataset.n); });
  $('#w-grid').addEventListener('click', ev => { const b = ev.target.closest('.mtile'); if (b) editToggle(b.dataset.n); });
  $('#w-area').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) { editArea = b.dataset.a; renderEditor(); } });
  $('#w-addbtn').addEventListener('click', addTyped);
  $('#w-add').addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); addTyped(); } });
  $('#w-save').addEventListener('click', saveWorkout);
  $('#w-cancel').addEventListener('click', closeEditor);
  $('#w-del').addEventListener('click', deleteWorkout);
  $$('.morebtn[data-more]').forEach(b => b.addEventListener('click', () => { document.getElementById(b.dataset.more).classList.toggle('hidden'); updateMore(); }));
  $$('.date').forEach(i => i.addEventListener('change', updateMore));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) rollDay(); });
}


/* ---------- CALI form ---------- */
let caliMetric = 'hold';
// The level most people do, for the first log of a skill. Others start at level 1.
const START = { pup: 3, dip: 1, pu: 2, chin: 2, row: 2, plk: 1, spl: 1, bsq: 1, pike: 1, rpu: 1, sbd: 2, dh: 1, scp: 1, lng: 1, mtc: 1, dbg: 1 };
let skillArea = 'push', skillChosen = false; // nothing chosen yet: show only the pictures
function renderSkill(open) {
  const cur = $('#c-skill').value, btn = $('#c-pick');
  btn.innerHTML = `${mPic(SKILL_INFO[cur])}<span><b>${esc(skillName(cur))}</b><small>${esc(SKILL_INFO[cur].how)}</small></span><em>${open ? 'Close' : 'Change'}</em>`;
  open = open || !skillChosen;
  btn.setAttribute('aria-expanded', open);
  btn.classList.toggle('hidden', !skillChosen);
  $('#c-title').classList.toggle('hidden', !open);
  $('#c-rest').classList.toggle('hidden', open);
  $('#c-grid').classList.toggle('hidden', !open);
  $('#c-area').classList.toggle('hidden', !open);
  if (skillArea === 'fav' && !db.fav.cali.length) skillArea = SKILLS[cur]?.area || 'push';
  $('#c-area').innerHTML = areaChips(skillArea, withFav('cali', SKILL_AREAS));
  const shown = skillArea === 'fav' ? db.fav.cali.filter(k => SKILLS[k]) : Object.keys(SKILL_INFO).filter(k => k === 'custom' || SKILLS[k].area === skillArea);
  // skills you typed yourself come after "Other", so the name never has to be typed again
  const own = skillArea === 'fav' ? [] : newestFirst(caliItems()).filter(i => !i.sk && i.last.name), mine = skillChosen && cur === 'custom' ? 'c:' + gymKey($('#c-custom').value) : '';
  const isOn = k => skillChosen && k === cur && !(k === 'custom' && own.some(i => i.key === mine));
  $('#c-grid').innerHTML = !open ? '' : shown.map(k =>
    `<button type="button" class="stile${isOn(k) ? ' on' : ''}${isFav('cali', k) ? ' fav' : ''}" data-k="${k}" aria-pressed="${isOn(k)}"><b>${esc(skillName(k))}</b>${mPic(SKILL_INFO[k])}</button>`).join('')
    + own.map(i => `<button type="button" class="stile${i.key === mine ? ' on' : ''}" data-k="custom" data-own="${esc(i.last.name)}"><b>${esc(i.name)}</b></button>`).join('');
  $('#c-back').classList.toggle('hidden', open);
  renderStars(); caliGuide();
}
function setMetric(m) {
  caliMetric = m;
  $$('#c-metric button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
  $('#c-vlabel').textContent = m === 'hold' ? 'Seconds held' : 'Reps';
}
const lastCaliOf = key => caliItems().find(i => i.key === key)?.entries.slice(-1)[0];
function caliSkillChanged(fromLast = true) {
  const sk = $('#c-skill').value;
  const custom = sk === 'custom';
  if (!custom && skillChosen) skillArea = SKILLS[sk].area;
  renderSkill(false);
  $('#c-custom-wrap').classList.toggle('hidden', !custom);
  $('#c-step-wrap').classList.toggle('hidden', custom);
  const def = SKILLS[sk];
  if (custom) $('#c-ladder').innerHTML = '';
  else $('#c-step').innerHTML = def.steps.map((s, i) => `<option value="${i}">${i + 1}. ${esc(s)}</option>`).join('');
  const last = fromLast ? lastCaliOf(custom ? 'c:' + gymKey($('#c-custom').value) : sk) : null;
  if (!custom) $('#c-step').value = String(last ? Math.min(last.step || 0, def.steps.length - 1) : START[sk] || 0);
  setMetric(last ? last.m : def ? def.m : 'reps');
  $('#c-v').value = last ? last.v : 5; $('#c-sets').value = last ? last.sets : 3; $('#c-add').value = last ? last.add || 0 : 0;
  updateMore();
  caliHint();
}
const ladder = (steps, cur, best) => `<div>${steps.map((_, i) => `<i class="${i === cur ? 'cur' : i <= best ? 'done' : ''}"></i>`).join('')}</div>Level ${cur + 1} of ${steps.length}${steps[cur + 1] ? `. Next: ${esc(steps[cur + 1])}` : ''}`;
function caliHint() {
  const sk = $('#c-skill').value;
  const el = $('#c-last');
  if (sk === 'custom') {
    const name = $('#c-custom').value.trim();
    const it = name ? caliItems().find(i => i.key === 'c:' + gymKey(name)) : null;
    el.innerHTML = it ? `<span>Last time: <b>${esc(caliDesc(it.entries[it.entries.length - 1]))}</b></span>` : '';
    return;
  }
  const def = SKILLS[sk];
  const cur = Number($('#c-step').value) || 0;
  const it = caliItems().find(i => i.key === sk);
  const bestStep = it ? Math.max(...it.entries.map(e => e.step || 0)) : -1;
  $('#c-ladder').innerHTML = ladder(def.steps, cur, bestStep);
  if (!it) { el.innerHTML = ''; return; }
  const last = it.entries[it.entries.length - 1];
  const atStep = it.entries.filter(e => (e.step || 0) === cur && e.m === last.m);
  const bestAt = atStep.length ? atStep.reduce((a, b) => (caliScore(b) > caliScore(a) ? b : a)) : null;
  el.innerHTML = `<span>Last time: <b>${esc(caliDesc(last))}</b></span>` +
    (bestAt ? `<span>Best on this level: <b>${esc(caliDesc(bestAt))}</b></span>` : '');
}
function saveCali(ev) {
  ev.preventDefault(); rollDay();
  if (doubleTap()) return;
  const sk = $('#c-skill').value;
  const v = Math.round(num('#c-v')), sets = Math.round(num('#c-sets')), add = num('#c-add') || 0;
  if (!(v >= 0 && v <= 600)) { toast(caliMetric === 'hold' ? 'Hold must be 0–600 s' : 'Reps must be 0–600'); return; }
  if (!(sets >= 1 && sets <= 50)) { toast('Sets must be 1–50'); return; }
  if (!(add >= 0 && add < 500)) { toast('Check the added weight'); return; }
  const d = pickedDate('#c-date');
  if (!d) return;
  let e;
  if (sk === 'custom') {
    const name = $('#c-custom').value.trim().replace(/\s+/g, ' ');
    if (!name) { toast('Type the skill name'); $('#c-custom').focus(); return; }
    const known = Object.keys(SKILLS).find(k => gymKey(SKILLS[k].name) === gymKey(name));
    if (known) {
      $('#c-skill').value = known; caliSkillChanged(true);
      toast(`${SKILLS[known].name} is in the list. Check the level, then save.`); return;
    }
    e = { s: 'cali', d, sk: null, name, step: 0, stepName: '', m: caliMetric, v, sets, add };
  } else {
    const step = Number($('#c-step').value) || 0;
    e = { s: 'cali', d, sk, step, stepName: SKILLS[sk].steps[step], m: caliMetric, v, sets, add };
  }
  const prev = caliItems().find(i => i.key === caliKey(e));
  const same = prev ? prev.entries.filter(x => x.m === e.m) : [];
  const prevBest = same.length ? Math.max(...same.map(caliScore)) : null;
  savedAt = performance.now();
  addEntry(e);
  if (prevBest !== null && caliScore(e) > prevBest) toast(`New best! ${caliName(e)}: ${caliDesc(e)}`);
  else toast(`Saved: ${caliName(e)}, ${caliDesc(e)}`);
  showSaved($('#f-cali'));
}

/* ---------- CLIMB form ---------- */
let climbRes = 'send';
let getStyle;
function saveClimb(k) {
  rollDay();
  const d = pickedDate('#k-date');
  if (!d || !db.place) return;
  const { gym, br } = db.place, g = rankOf(gym, k), at = gym === 'v' ? '' : ` at ${GYMS[gym].name}`;
  const prevBest = hardestOf(climbEntries().filter(e => placeId(e) === gym));
  const e = addEntry({ s: 'climb', d, g, r: climbRes, st: getStyle() || null, ...(gym === 'v' ? {} : { gym, br, k }) });
  if (isSend(e) && g > prevBest && prevBest > -2) toast(`Hardest climb ever${at}: ${gName(gym, g)}!`, 'Undo', () => deleteEntry(e.id));
  else toast(`Saved: ${gName(gym, g)}${at}, ${RES[climbRes]}`, 'Undo', () => deleteEntry(e.id));
}
// Where you climb: one tap picks the gym and the branch, and the app remembers it.
const dotsPic = n => `<svg class="dots" viewBox="0 0 40 22" aria-hidden="true">${Array.from({ length: n }, (_, i) => {
  const rows = Math.ceil(n / 4), row = Math.floor(i / 4), inRow = Math.min(4, n - row * 4);
  return `<circle cx="${20 + (i % 4 - (inRow - 1) / 2) * 8}" cy="${11 + (row - (rows - 1) / 2) * 8}" r="2.6"/>`;
}).join('')}</svg>`;
function renderPlace(open = !db.place) {
  const p = db.place, gym = p && GYMS[p.gym], btn = $('#k-where');
  open = open || !p;
  btn.classList.toggle('hidden', !p);
  btn.setAttribute('aria-expanded', open);
  $('#k-title').classList.toggle('hidden', !!p);
  $('#k-places').classList.toggle('hidden', !open);
  $('#k-rest').classList.toggle('hidden', open);
  const chip = (id, b, n) => `<button type="button" data-g="${id}" data-b="${b}" class="${p && p.gym === id && p.br === b ? 'on' : ''}">${n}</button>`;
  const favs = db.fav.climb.map(x => x.split(':')).filter(([id, b]) => GYMS[id] && b in GYMS[id].branches && !GYMS[id].hidden?.includes(b));
  if (open) $('#k-places').innerHTML = (favs.length ? `<div class="place"><h3>Favourites</h3><div class="chips wrap">${favs.map(([id, b]) => chip(id, b, `${GYMS[id].name}, ${GYMS[id].branches[b]}`)).join('')}</div></div>` : '') + Object.entries(GYMS).map(([id, g]) => `<div class="place"><h3>${g.name}</h3><div class="chips wrap">${Object.entries(g.branches).filter(([b]) => !g.hidden?.includes(b)).map(([b, n]) => chip(id, b, n)).join('')}</div></div>`).join('');
  renderStars();
  if (!p) return;
  btn.innerHTML = `<span><b>${gym.name}</b><small>${gym.branches[p.br]}</small></span><em>${open ? 'Close' : 'Change'}</em>`;
  $('#k-grades').className = 'grades' + (p.gym === 'v' ? '' : ' own');
  $('#k-grades').innerHTML = gym.grades.map(x =>
    `<button type="button" data-k="${x.k}">${x.c ? `<i class="tape" style="background:${x.c}"></i>` : x.dots ? dotsPic(x.dots) : ''}<b>${x.n}</b>${x.v ? `<small>${x.v}</small>` : ''}</button>`).join('');
  $('#k-note').textContent = gym.note || '';
}
function renderClimbToday() {
  const d = validDate($('#k-date').value) ? $('#k-date').value : today();
  const es = climbEntries().filter(e => e.d === d);
  const el = $('#k-today');
  if (!es.length) { el.innerHTML = ''; return; }
  const sends = es.filter(isSend).length;
  el.innerHTML = `<div class="lbl">${d === today() ? 'Today' : fmtD(d)}: ${sends} of ${es.length} finished. Tap one to remove it.</div>
    <div class="climbchips">${es.map(e => climbChip(e)).join('')}</div>`;
}

/* ---------- history ---------- */
let histDays = 14;
function renderHistory() {
  const es = live();
  const el = $('#history');
  $('#recent').classList.toggle('hidden', !es.length);
  if (!es.length) { el.innerHTML = ''; return; }
  const byDay = new Map();
  for (const e of es) {
    if (!byDay.has(e.d)) byDay.set(e.d, []);
    byDay.get(e.d).push(e);
  }
  const days = [...byDay.keys()].sort().reverse().slice(0, histDays);
  el.innerHTML = days.map(d => {
    const list = byDay.get(d);
    const climbs = list.filter(e => e.s === 'climb');
    const rows = list.filter(e => e.s !== 'climb').map(e => {
      if (e.s === 'gym') {
        return `<div class="item"><div class="grow"><div>${esc(e.ex)}</div><div class="sub">${setTxt(e)}, ${setsTxt(e.sets)}${e.rpe ? `, RPE ${e.rpe}` : ''}</div></div><button class="x" data-del="${esc(e.id)}" aria-label="Delete ${esc(e.ex)}">×</button></div>`;
      }
      return `<div class="item"><div class="grow"><div>${esc(caliName(e))}</div><div class="sub">${esc(caliDesc(e))}, ${setsTxt(e.sets)}</div></div><button class="x" data-del="${esc(e.id)}" aria-label="Delete ${esc(caliName(e))}">×</button></div>`;
    }).join('');
    const places = [...new Set(climbs.map(placeName))];
    const climbRow = places.map(p => {
      const at = climbs.filter(e => placeName(e) === p);
      return `<div class="item"><div class="grow"><div>${esc(p || 'Bouldering')} <span class="sub">${at.filter(isSend).length} of ${at.length} finished</span></div>
      <div class="climbchips">${at.map(e => climbChip(e)).join('')}</div></div></div>`;
    }).join('');
    return `<div class="day"><div class="dh">${fmtDay(d)}</div>${rows}${climbRow}</div>`;
  }).join('') + (byDay.size > histDays ? '<button type="button" class="link wide" data-older>Show older days</button>' : '');
}

// Days without a finished climb count as sessions, but never as a best.
function analyzeClimbs(es) {
  const days = climbPerDay(es), first = days.findIndex(p => p.y > -2);
  if (first < 0) return { state: days.length && daysBetween(days[days.length - 1].d, today()) > 35 ? 'inactive' : 'none', sessions: days.length };
  return analyze(days.slice(first));
}

// One item per gym, newest first.
function climbItems() {
  const m = new Map();
  for (const e of climbEntries()) {
    const id = placeId(e);
    if (!m.has(id)) m.set(id, { key: id, name: id === 'v' ? 'Other gyms (V grades)' : GYMS[id].name, entries: [] });
    m.get(id).entries.push(e);
  }
  return [...m.values()].sort(lastFirst);
}
const lastFirst = (a, b) => -byTime(a.entries[a.entries.length - 1], b.entries[b.entries.length - 1]);
const hardestOf = es => Math.max(-2, ...es.filter(isSend).map(e => e.g));

/* ---------- charts ---------- */
function lineChart(pts, { fmtY = v => round(v), ticks = null, whole = false, color = 'var(--accent)' } = {}) {
  if (pts.length < 2) return '<div class="empty">The chart starts after 2 sessions with a result.</div>';
  const W = 340, H = 180, L = 60, R = 6, T = 12, B = 26;
  const xs = pts.map(p => parseD(p.d).getTime());
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  let y0 = Math.min(...pts.map(p => p.y)), y1 = Math.max(...pts.map(p => p.y));
  if (ticks) { y0 = Math.min(y0, ...ticks); y1 = Math.max(y1, ...ticks); }
  const flat = y1 - y0 < 1e-9;
  if (flat) { y0 -= 1; y1 += 1; }
  const pad = (y1 - y0) * 0.08; y0 -= pad; y1 += pad;
  const X = t => L + (x1 === x0 ? (W - L - R) / 2 : ((t - x0) / (x1 - x0)) * (W - L - R));
  const Y = v => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
  const tk = ticks || (flat ? [pts[0].y] : [y0 + pad, (y0 + y1) / 2, y1 - pad]);
  const said = new Set();
  const marks = (whole ? tk.map(Math.round) : tk).filter(v => !said.has(String(fmtY(v))) && said.add(String(fmtY(v))));
  let best = -Infinity;
  const bestPts = pts.map(p => { const pr = p.y > best + 1e-9; best = Math.max(best, p.y); return { d: p.d, y: best, pr }; });
  const path = arr => arr.map((p, i) => `${i ? 'L' : 'M'}${X(parseD(p.d).getTime()).toFixed(1)},${Y(p.y).toFixed(1)}`).join('');
  // best-so-far as a step line: flat stretches = plateaus
  let stepPath = '';
  bestPts.forEach((p, i) => {
    const x = X(parseD(p.d).getTime()).toFixed(1), y = Y(p.y).toFixed(1);
    stepPath += i ? `H${x}V${y}` : `M${x},${y}`;
  });
  const grid = marks.map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" stroke-width="1"/>
    <text x="${L - 12}" y="${Y(v) + 4}" fill="var(--muted)" font-size="12" text-anchor="end">${esc(fmtY(v))}</text>`).join('');
  const dots = pts.map((p, i) => `<circle cx="${X(parseD(p.d).getTime())}" cy="${Y(p.y)}" r="${bestPts[i].pr ? 4.5 : 3}" fill="${bestPts[i].pr ? color : 'var(--bg)'}" stroke="${color}" stroke-width="1.6"/>`).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Progress chart">
    ${grid}
    <path d="${stepPath}" fill="none" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="4 4"/>
    <path d="${path(pts)}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round"/>
    ${dots}
    <text x="${L}" y="${H - 6}" fill="var(--muted)" font-size="12">${fmtD(pts[0].d)}</text>
    <text x="${W - R}" y="${H - 6}" fill="var(--muted)" font-size="12" text-anchor="end">${fmtD(pts[pts.length - 1].d)}</text>
  </svg>
  <div class="legend"><span><i style="background:${color}"></i>Each session</span><span><i class="dash"></i>Best so far</span><span><i class="dot" style="background:${color}"></i>New best</span></div>`;
}
const intTicks = (lo, hi) => {
  const a = Math.floor(lo), b = Math.ceil(hi);
  const span = Math.max(1, b - a), stepN = Math.ceil(span / 5);
  const out = []; for (let v = a; v <= b; v += stepN) out.push(v);
  return out;
};
const stat = (k, v) => `<div class="stat"><div class="v">${v}</div><div class="k">${k}</div></div>`;
const badge = a => ({
  stuck: `<span class="badge b-stuck">Stuck ${weeks(a.daysSincePR)}</span>`,
  up: '<span class="badge b-up">Improving</span>',
  start: '<span class="badge b-new">Starting point set</span>',
  slow: `<span class="badge b-slow">No new best ${weeks(a.daysSincePR)}</span>`,
  new: '<span class="badge b-new">Need 3+ sessions</span>',
  none: '<span class="badge b-new">No best yet</span>',
  inactive: '<span class="badge b-new">Not trained lately</span>',
}[a.state]);

/* ---------- PROGRESS tab ---------- */
// Monday to Sunday: which days had training, and of which kind.
function renderWeek() {
  const t = today(), mon = addDays(t, -((parseD(t).getDay() + 6) % 7)), all = live();
  const did = d => [['gym', 'Gym'], ['cali', 'Cali'], ['climb', 'Climb']].filter(([s]) => all.some(e => e.d === d && e.s === s)).map(x => x[1]);
  const days = n => Array.from({ length: 7 }, (_, i) => addDays(mon, i - 7 * n));
  const now = days(0).map(d => ({ d, did: did(d) })), n = now.filter(x => x.did.length).length, last = days(1).filter(d => did(d).length).length;
  const txt = k => `${k} day${k === 1 ? '' : 's'}`;
  $('#p-week').innerHTML = !all.length ? '' : `<div class="titled"><h2>This week</h2><span class="small muted">${txt(n)}, last week ${last}</span></div>
    <ol class="wk">${now.map(({ d, did }) => `<li class="${did.length ? 'on' : ''}${d === t ? ' today' : ''}"${d === t ? ' aria-current="date"' : ''}><span class="sr">${parseD(d).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}: ${did.join(', ') || (d > t ? 'not yet' : 'rest')}</span><span aria-hidden="true">${parseD(d).toLocaleDateString(undefined, { weekday: 'short' })}</span><b aria-hidden="true">${parseD(d).getDate()}</b>${did.map(x => `<small aria-hidden="true">${x}</small>`).join('')}</li>`).join('')}</ol>`;
}
let pOpen = false;
const itemPic = it => (it.sk ? SKILL_INFO[it.sk] : it.key in GYMS ? null : machineFor(it.name));
function renderProgressPick(items, it) {
  const m = itemPic(it), more = items.length > 1, open = pOpen && more, btn = $('#p-pick');
  btn.disabled = !more;
  btn.setAttribute('aria-expanded', open);
  btn.innerHTML = `${m ? mPic(m) : ''}<span><b>${esc(it.name)}</b>${m ? `<small>${esc(m.how)}</small>` : ''}</span>${more ? `<em>${open ? 'Close' : 'Change'}</em>` : ''}`;
  $('#p-grid').classList.toggle('hidden', !open);
  $('#p-body').classList.toggle('hidden', open);
  $('#p-grid').innerHTML = !open ? '' : items.map(x => {
    const p = itemPic(x);
    return `<button type="button" class="mtile${x === it ? ' on' : ''}" data-p="${esc(x.key)}"${p ? (x.sk ? ` data-k="${esc(x.sk)}"` : ` data-n="${esc(p.n)}"`) : ''}>${p ? mPic(p) : ''}<b>${esc(x.name)}</b></button>`;
  }).join('');
}
function renderProgress() {
  renderWeek();
  const s = db.pSport || 'gym';
  $$('#pSeg button').forEach(b => b.classList.toggle('on', b.dataset.s === s));
  const sel = $('#p-item');
  const body = $('#p-body');
  const items = s === 'gym' ? gymItems() : s === 'cali' ? caliItems() : climbItems();
  $('#p-pick').classList.toggle('hidden', !items.length);
  if (!items.length) { $('#p-grid').classList.add('hidden'); body.classList.remove('hidden'); body.innerHTML = `<div class="empty">No ${{ gym: 'gym', cali: 'calisthenics', climb: 'bouldering' }[s]} sessions yet. Log some on the Log tab.</div>`; return; }
  items.sort(lastFirst);
  const prevSel = sel.value;
  sel.innerHTML = items.map(i => `<option value="${esc(i.key)}">${esc(i.name)}</option>`).join('');
  if (items.some(i => i.key === prevSel)) sel.value = prevSel;
  const it = items.find(i => i.key === sel.value) || items[0];
  renderProgressPick(items, it);
  body.innerHTML = s === 'gym' ? gymProgress(it) : s === 'cali' ? caliProgress(it) : climbProgress(it, items);
}
function gymProgress(it) {
  const kind = gymKind(it), score = gymScore(kind);
  const a = analyze(perDay(it.entries, score));
  const bestSet = bestOf(it.entries, score);
  const recent = it.entries.slice(-8).reverse();
  const reps = kind === 'body' && !it.entries.some(e => e.kg > 0); // never any added weight: show reps
  const pts = perDay(it.entries, score).map(p => (reps ? { ...p, y: p.e.reps } : p));
  const first = kind === 'help' ? stat('Least help', `${bestSet.kg}<small>kg</small>`)
    : kind === 'body' ? (reps ? stat('Best reps', bestSet.reps) : stat('Most added', `${bestSet.kg}<small>kg</small>`))
    : stat('Estimated max', `${round(e1rm(bestSet))}<small>kg</small>`);
  return `<div class="card">
    ${badge(a)}
    <div class="stats">
      ${first}
      ${stat('Best set', bestSet.kg > 0 ? `${bestSet.kg}<small>kg</small> <span class="nb">× ${bestSet.reps}</span>` : `${bestSet.reps} <small>rep${bestSet.reps === 1 ? '' : 's'}</small>`)}
      ${stat('Last new best', a.prDate ? fmtD(a.prDate) : '—')}
    </div>
    ${lineChart(pts, { whole: reps, fmtY: v => (reps ? round(v) : `${Math.abs(round(v))}kg`) })}
    ${kind === 'help' ? '<p class="tiny muted">Higher on the chart means less help from the machine.</p>' : ''}
  </div>
  <div class="card"><h3>Recent sets</h3>
  <table class="t"><tr><th>Date</th><th>Set</th><th>RPE</th>${kind === 'lift' ? '<th>Est. max</th>' : ''}</tr>
  ${recent.map(e => `<tr><td>${fmtD(e.d)}</td><td>${e.kg > 0 ? `${e.kg}kg × ${e.reps}` : repsTxt(e.reps)} × ${e.sets}</td><td>${e.rpe || '–'}</td>${kind === 'lift' ? `<td>${e.kg > 0 ? `${round(e1rm(e))}kg` : '–'}</td>` : ''}</tr>`).join('')}
  </table></div>`;
}
function caliProgress(it) {
  const own = sameKind(it), days = perDay(own, caliScore), weighted = own.some(e => e.add > 0);
  const plain = e => (weighted ? (e.add || 0) + (e.v || 0) / 1e4 : e.v || 0); // no levels: show the number itself
  const pts = days.map(p => ({ d: p.d, y: SKILLS[it.sk] ? caliLevel(p.e) : plain(p.e) }));
  const a = analyze(days);
  const best = own.reduce((x, y) => (caliScore(y) > caliScore(x) ? y : x));
  const def = it.sk && SKILLS[it.sk];
  const steps = def ? def.steps : null;
  const top = it.entries.reduce((x, y) => ((y.step || 0) > (x.step || 0) ? y : x));
  const lo = Math.min(...pts.map(p => p.y)), hi = Math.max(...pts.map(p => p.y));
  const ticks = steps ? intTicks(lo, Math.min(hi + 1, steps.length - 1)) : null;
  const recent = it.entries.slice(-8).reverse();
  return `<div class="card">
    ${badge(a)}
    <div class="stats">
      ${steps ? stat('Highest level', esc(top.stepName || '—')) : stat('Sessions', days.length)}
      ${stat('Best', esc(caliDesc(best).slice(best.stepName ? best.stepName.length + 2 : 0)))}
      ${stat('Last new best', a.prDate ? fmtD(a.prDate) : '—')}
    </div>
    ${steps ? `<div class="ladder">${ladder(steps, top.step || 0, top.step || 0)}</div>` : ''}
    ${lineChart(pts, { ticks, whole: !steps && !weighted, fmtY: v => (steps ? `Level ${Math.round(v) + 1}` : `${round(v)}${weighted ? 'kg' : best.m === 'hold' ? 's' : ''}`) })}
    ${steps ? '<p class="tiny muted">Between levels, the line rises with more reps, seconds or weight.</p>' : ''}
  </div>
  <div class="card"><h3>Recent</h3>
  <table class="t"><tr><th>Date</th><th>Result</th><th>Sets</th></tr>
  ${recent.map(e => `<tr><td>${fmtD(e.d)}</td><td>${esc(caliDesc(e))}</td><td>${e.sets}</td></tr>`).join('')}
  </table></div>`;
}
let pBranch = ''; // '' = all branches
function climbProgress(it, items) {
  const id = it.key, used = Object.entries(GYMS[id].branches).filter(([b]) => it.entries.some(e => e.br === b));
  if (!used.some(([b]) => b === pBranch)) pBranch = '';
  const branches = used.length < 2 ? '' : `<div class="chips words" id="p-branch">${[['', 'All branches'], ...used].map(([b, n]) => `<button type="button" data-br="${b}" class="${b === pBranch ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  const all = pBranch ? it.entries.filter(e => e.br === pBranch) : it.entries;
  const es = all.filter(e => e.g !== WILD), wild = all.length - es.length;
  const days = climbPerDay(all);
  const a = analyzeClimbs(all);
  const sendDays = days.filter(p => p.y > -2);
  const hardest = hardestOf(es), low = lowest(id);
  const since90 = addDays(today(), -89);
  const recent = es.filter(e => e.d >= since90);
  const sends = recent.filter(isSend);
  const shown = sends.length ? sends : recent;
  const maxG = Math.max(low, ...shown.map(e => e.g));
  const counts = {};
  for (const e of sends) { counts[e.g] = counts[e.g] || { n: 0, f: 0 }; counts[e.g].n++; if (e.r === 'flash') counts[e.g].f++; }
  const maxN = Math.max(1, ...Object.values(counts).map(c => c.n));
  let pyr = '';
  const minG = Math.min(maxG, ...shown.map(e => e.g));
  for (let g = maxG; g >= Math.max(low, minG, maxG - 7); g--) {
    const c = counts[g] || { n: 0, f: 0 };
    pyr += `<div><b>${gName(id, g)}</b></div><div><div class="bar" style="width:${(c.n / maxN) * 100}%"></div></div><div class="muted">${c.n}</div>`;
  }
  const styleRows = STYLES.map(st => {
    const all = recent.filter(e => e.st === st);
    if (!all.length) return '';
    const ok = all.filter(isSend).length;
    return `<tr><td>${st}</td><td>${ok}/${all.length}</td><td>${Math.round((ok / all.length) * 100)}%</td></tr>`;
  }).join('');
  const ticks = sendDays.length ? intTicks(Math.min(...sendDays.map(p => p.y)), Math.max(...sendDays.map(p => p.y))) : null;
  return `${branches}<div class="card">
    <div class="titled"><h3>Hardest climb each session</h3>${badge(a)}</div>
    <div class="stats">
      ${stat('Hardest ever', hardest > -2 ? `${gName(id, hardest)}${gradeAt(id, hardest).v ? ` <small class="nb">${gradeAt(id, hardest).v}</small>` : ''}` : '—')}
      ${stat('Sessions in 30 days', days.filter(p => p.d >= addDays(today(), -29)).length)}
      ${stat('Last new best', a.prDate && hardest > -2 ? fmtD(a.prDate) : '—')}
    </div>
    ${lineChart(sendDays, { ticks, fmtY: v => gName(id, Math.round(v)) })}
  </div>
  <div class="card"><h3>Grade pyramid</h3>
    <p class="why">Climbs you finished in 90 days. Wide at the bottom is healthy.</p>
    ${es.length ? `<div class="pyr">${pyr}</div>` : '<p class="small muted">Only wild cards here so far.</p>'}
    ${wild ? `<p class="tiny muted">${wild} wild card${wild === 1 ? '' : 's'} not counted: they can be any grade.</p>` : ''}
  </div>
  <div class="card"><h3>By style</h3>
    ${styleRows ? `<p class="why">Last 90 days</p><table class="t"><tr><th>Style</th><th>Finished</th><th>Rate</th></tr>${styleRows}</table>` : '<p class="small muted">Tag a style when you log climbs to see your strong and weak styles.</p>'}
  </div>${items.length < 2 ? '' : `<div class="card"><h3>All your gyms</h3>
    <table class="t"><tr><th>Gym</th><th>Hardest</th><th>V grade</th></tr>${items.map(x => {
    const top = hardestOf(x.entries);
    return `<tr><td>${x.name}</td><td>${top > -2 ? gName(x.key, top) : '–'}</td><td>${top > -2 ? (x.key === 'v' ? gName('v', top) : gradeAt(x.key, top).dots || gradeAt(x.key, top).k === 'alien' ? '–' : gradeAt(x.key, top).v) : '–'}</td></tr>`;
  }).join('')}</table></div>`}`;
}

/* ---------- advice ---------- */
const VARIATIONS = [ // the first match wins; ideas with the exercise's own name are left out
  [/leg curl/, ['Romanian deadlift', 'Nordic curls', 'one-leg curls']],
  [/wrist curl/, ['reverse wrist curls', 'dead hangs', "farmer's carries"]],
  [/leg press|hack squat/, ['Bulgarian split squat', 'one-leg press', 'slow reps (3 seconds down)']],
  [/upright row/, ['Dumbbell lateral raise', 'Face pull', 'Cable lateral raise']],
  [/bench(?! dip)/, ['Paused bench press (1 second on the chest)', 'Close-grip bench press', 'Dumbbell bench press']],
  [/squat/, ['Pause squat (2 seconds at the bottom)', 'Front squat', 'slow squat (3 seconds down)']],
  [/romanian|rdl|good morning/, ['Good morning', 'one-leg Romanian deadlift', 'Hip thrust']],
  [/deadlift/, ['Romanian deadlift', 'paused deadlift (pause below the knee)', 'deadlift standing on a low plate']],
  [/overhead|ohp|military|shoulder press|arnold/, ['Push press', 'Dumbbell shoulder press', 'Arnold press']],
  [/\brows?\b/, ['Barbell row with a pause', 'Chest-supported row machine', 'Dumbbell row']],
  [/pull[- ]?up|\bchin\b/, ['slow pull-ups (4 seconds down)', 'pull-ups with a pause at the top', 'archer pull-ups']],
  [/\bdips?\b/, ['ring dips', 'slow dips (3 seconds down)', 'dips with a pause at the bottom']],
  [/curl/, ['Incline dumbbell curl', 'Hammer curl', 'slow curls (3 seconds down)']],
];
function gymAdvice(it, load) {
  const tips = [], kind = gymKind(it), last = it.entries[it.entries.length - 1];
  const plain = kind === 'body' && !(last.kg > 0); // nothing but your own body
  const pulling = gymCat(it.name) === 'pull' && load.heavy;
  if (pulling) tips.push(['Check your pulling load', 'Your week has a lot of pulling (see "Last 7 days"). Tired elbows and back slow down pulling lifts.']);
  const since28 = addDays(today(), -27);
  const recent = it.entries.filter(e => e.d >= since28);
  const rated = recent.filter(e => e.rpe);
  const avgRpe = rated.length ? rated.reduce((s, e) => s + e.rpe, 0) / rated.length : 0;
  if (rated.length >= 2 && avgRpe >= 8.5) {
    tips.push(['Take a lighter week (deload)', `Your average effort is RPE ${round(avgRpe)}: you're grinding every session. Do one week with half the sets${kind === 'help' ? ' and a little more help from the machine' : plain ? '' : ' and about 10% less weight'}, then build back up.`]);
  }
  const repSet = new Set(recent.map(e => e.reps));
  const sessions = new Set(recent.map(e => e.d)).size;
  if (repSet.size === 1 && recent.length >= 3) {
    const r = [...repSet][0];
    tips.push(r <= 5
      ? ['Change the rep range', `Every session is ${repsTxt(r)}. Spend 3–4 weeks on 8–10 reps ${kind === 'help' ? 'with more help' : plain ? 'of an easier version' : 'with lighter weight'} to build muscle, then go back. You'll usually come back stronger.`]
      : ['Change the rep range', `Every session is ${repsTxt(r)}. Spend 4–6 weeks on ${kind === 'help' ? 'sets of 3–5 reps with less help' : plain ? 'a harder version, or add a little weight, for 3–5 reps' : 'heavier sets of 3–5 reps'} to build max strength.`]);
  }
  if (sessions <= 3 && !pulling && !(rated.length >= 2 && avgRpe >= 8.5)) tips.push(['Train it more often', `Only ${sessions} session${sessions === 1 ? '' : 's'} in 4 weeks. Do it 2× per week: one heavy day, one lighter day with more sets.`]);
  const ideas = kind === 'help' ? [] : (VARIATIONS.find(([re]) => re.test(it.key))?.[1] || []).filter(x => gymKey(x) !== it.key);
  tips.push(['Swap in a variation for 4 weeks', ideas.length ? `Try one of these: ${ideas.join(', ')}. Then test the main lift again.` : 'Use a close variation (different grip, pause or tempo) for 4 weeks, then test the main lift again.']);
  if (kind === 'help' && !(last.kg > 0)) tips.push(['Move to the real exercise', 'You need no help from the machine now. Try the real pull-up or dip, even for 1 rep.']);
  else if (kind === 'help') tips.push(['Use a little less help', 'Lower the machine weight by the smallest step, even if you do fewer reps. At 0 kg you are ready for the real exercise.']);
  else if (plain) tips.push(['Add one rep at a time', 'Add 1 rep to one set each week. When you can do 12 or more in every set, add a little weight or choose a harder version.']);
  else tips.push(['Use smaller jumps', 'Add 1–1.25 kg at a time, or add 1 rep per set until you hit the top of your rep range, then add weight (double progression).']);
  return tips.slice(0, 4);
}
function caliAdvice(it, load) {
  const tips = [];
  const last = it.entries[it.entries.length - 1];
  const def = it.sk && SKILLS[it.sk];
  const since28 = addDays(today(), -27);
  const lately = it.entries.filter(e => e.d >= since28 && e.m === last.m); // advice is about what you can do now
  const topStep = Math.min(Math.max(last.step || 0, ...lately.map(e => e.step || 0)), def ? def.steps.length - 1 : 0);
  const atTop = it.entries.filter(e => (e.step || 0) === topStep && e.m === last.m && e.d >= since28);
  const bestV = atTop.length ? Math.max(...atTop.map(e => e.v)) : last.v;
  const hold = last.m === 'hold';
  const pulling = def && def.area === 'pull' && load.heavy;
  if (pulling) tips.push(['Too much pulling this week', 'Pulling skills stall when the gym and climbing also tire your back and elbows. Put this skill at the start of a session, after 1+ rest day.']);
  const ready = hold ? 12 : 8;
  const tooHard = hold ? 5 : 3;
  const nextWeighted = def && /Weighted/.test(def.steps[topStep + 1] || '');
  if (nextWeighted && atTop.some(e => e.add > 0)) {
    tips.push(['Log it as Weighted', `You already add weight. Choose the level ${def.steps[topStep + 1]} from now on, and add 1–2.5 kg when you can do 8 clean reps.`]);
  } else if (def && bestV >= ready && topStep < def.steps.length - 1) {
    tips.push([`Move up to ${def.steps[topStep + 1]}`, `You can do ${hold ? `${bestV} second${bestV === 1 ? '' : 's'}` : repsTxt(bestV)} on ${def.steps[topStep]}: that's enough. Start ${def.steps[topStep + 1]} with ${hold ? '3–5 s holds' : 'sets of 1–3'}, 6–8 sets. Keep the old level as a warm-up.`]);
  } else if (def && bestV < tooHard && topStep > 0) {
    tips.push(['Step back to build volume', `Only ${hold ? `${bestV} second${bestV === 1 ? '' : 's'}` : repsTxt(bestV)} on ${def.steps[topStep]} is too little to grow from. Train ${def.steps[topStep - 1]} for 5–8 sets at ~70% of your max, then finish with 3 short tries of ${def.steps[topStep]}.`]);
  } else {
    tips.push(['Add a little each week', `Aim for +1${hold ? ' s' : ' rep'} per week. Do 5–8 sets at 70–80% of your best and rest 2–3 minutes. Stop each set with good form left.`]);
  }
  const since14 = addDays(today(), -13);
  const sets14 = it.entries.filter(e => e.d >= since14).reduce((s, e) => s + (e.sets || 0), 0);
  if (sets14 / 2 < 6 && !pulling) tips.push(['Practise more often', `About ${setsTxt(Math.round(sets14 / 2))} per week right now. Skills need 6–10 hard sets per week, spread over 2–3 days.`]);
  if (bestV > 0 && !atTop.some(e => e.add > 0) && def && /Weighted/.test(def.steps[def.steps.length - 1]) && topStep >= def.steps.length - 2) {
    tips.push(['Add weight', 'Once you have 8+ clean reps, add 2.5–5 kg and work in the 3–6 rep range.']);
  }
  tips.push(['Build the strength behind it', def ? def.extra : 'Pick 1–2 strength exercises that train the hardest part of the movement.']);
  return tips.slice(0, 4);
}
function climbAdvice(it, load) {
  const tips = [], id = it.key, low = lowest(id), top = topRank(id), name = g => gName(id, g);
  const es = it.entries.filter(e => e.g !== WILD);
  const since60 = addDays(today(), -59);
  const recent = es.filter(e => e.d >= since60);
  const sends = recent.filter(isSend);
  if (!es.length) return [['Log a graded climb', 'Wild cards can be any grade, so they never count as a best. Log climbs with a grade to see your progress.']];
  const everSent = es.filter(isSend).map(e => e.g);
  if (!everSent.length) {
    const easiest = Math.min(top, ...es.map(e => e.g));
    return [['Finish an easier climb first', easiest > low ? `The easiest you tried is ${name(easiest)}. Climb the ${name(easiest - 1)} grade until you finish most of them, then go back up.` : `Try other ${name(low)} climbs, and ask the gym staff to show you the moves.`],
      ['Climb more often', '2–3 sessions a week is where most people improve fastest. Rest 1 day between them.']];
  }
  const max = sends.length ? Math.max(...sends.map(e => e.g)) : Math.max(...everSent); // no recent finish: use your best ever
  const next = name(Math.min(top, max + 1));
  // weak style
  const rates = STYLES.map(st => {
    const all = recent.filter(e => e.st === st);
    return { st, n: all.length, rate: all.length ? all.filter(isSend).length / all.length : 0 };
  }).filter(r => r.n >= 3).sort((a, b) => a.rate - b.rate);
  if (rates.length >= 2 && rates[rates.length - 1].rate - rates[0].rate >= 0.15) {
    tips.push([`Work on ${rates[0].st.toLowerCase()} problems`, `Your success rate on ${rates[0].st.toLowerCase()} is ${Math.round(rates[0].rate * 100)}%, vs ${Math.round(rates[rates.length - 1].rate * 100)}% on ${rates[rates.length - 1].st.toLowerCase()}. Spend one session a week on ${rates[0].st.toLowerCase()} problems 1–2 grades below your max.`]);
  } else if (!recent.some(e => e.st)) {
    tips.push(['Tag your climb styles', 'Pick a style (crimpy, slopey, overhang…) when you log. The app will then show which style is holding you back.']);
  }
  // pyramid
  const below1 = sends.filter(e => e.g === max - 1).length;
  if (max >= low + 2 && below1 < 4) {
    tips.push(['Widen your pyramid', `Only ${below1} finished at ${name(max - 1)} in 2 months. Aim for 4+ at ${name(max - 1)} and 8+ at ${name(max - 2)}: a wide base makes the next grade feel possible.`]);
  }
  // limit bouldering / projecting
  const since30 = addDays(today(), -29);
  const triesAbove = recent.filter(e => e.d >= since30 && e.g > max).length;
  if (max >= top) {
    tips.push(['Repeat your hardest climbs', `${name(top)} is the hardest grade here. Finish more climbs at ${name(top - 2)} and ${name(top - 1)} too, and vary the style.`]);
  } else if (triesAbove < 5) {
    tips.push(['Try harder problems (limit bouldering)', `Only ${triesAbove} attempt${triesAbove === 1 ? '' : 's'} above ${name(max)} this month. Spend 30–45 min each session on climbs graded ${next}. Failing on hard moves is how you get stronger.`]);
  } else {
    tips.push(['Project one problem', `Pick 1–2 climbs graded ${next} and work on them over 3–4 sessions. Break them into sections, rest 3–5 min between tries, and film yourself to see wasted moves.`]);
  }
  // frequency
  const days28 = new Set(climbEntries().filter(e => e.d >= addDays(today(), -27)).map(e => e.d)).size;
  if (days28 > 16) tips.push(['Rest more', `${days28} climbing days in 4 weeks. Fingers need 48 h to recover: climb 3–4 days a week max.`]);
  else if (days28 < 5) tips.push(['Climb more often', `Only ${days28} climbing day${days28 === 1 ? '' : 's'} in 4 weeks. 2–3 sessions a week is where most people improve fastest.`]);
  if (load.heavy) tips.push(['Too much pulling around climbing', 'Heavy gym pulling the day before climbing leaves your fingers and elbows tired. Climb first in the week, or on fresh days.']);
  tips.push(['Finger strength (if you\'ve climbed 1+ year)', '2× per week after a warm-up: 10-second hangs on a 20 mm edge, 5 sets, 3 min rest. Add weight slowly. Stop if fingers hurt.']);
  return tips.slice(0, 4);
}

/* ---------- LOAD check ---------- */
function weekLoad() {
  const t = today();
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = addDays(t, -i);
    const es = live().filter(e => e.d === d);
    const tags = new Set();
    let pull = 0, push = 0;
    for (const e of es) {
      if (e.s === 'gym') {
        const c = gymCat(e.ex);
        if (c === 'pull') { tags.add('pull'); pull += e.sets; }
        else if (c === 'push') { tags.add('push'); push += e.sets; }
        else if (c === 'legs') tags.add('legs');
      } else if (e.s === 'cali') {
        const a = e.sk && SKILLS[e.sk] ? SKILLS[e.sk].area : 'other';
        if (a === 'pull') { tags.add('pull'); pull += e.sets; }
        else if (a === 'push') { tags.add('push'); push += e.sets; }
        else if (a === 'legs') tags.add('legs');
      }
    }
    if (es.some(e => e.s === 'climb')) { tags.add('climb'); pull += 10; }
    days.push({ d, tags, pull, push, any: es.length > 0 });
  }
  const pullDays = days.filter(x => x.tags.has('pull') || x.tags.has('climb')).length;
  let run = 0, maxRun = 0;
  for (const x of days) { if (x.tags.has('pull') || x.tags.has('climb')) { run++; maxRun = Math.max(maxRun, run); } else run = 0; }
  const restDays = days.filter(x => !x.any).length;
  const pull = days.reduce((s, x) => s + x.pull, 0), push = days.reduce((s, x) => s + x.push, 0);
  const alerts = [];
  if (pullDays >= 5) alerts.push(`Pulling or climbing on ${pullDays} of the last 7 days. Elbows and fingers need ~48 h. ${days.some(x => x.tags.has('climb')) ? 'Put gym pulling on climbing days, or drop one session.' : 'Drop one pulling session.'}`);
  else if (maxRun >= 3) alerts.push(`${maxRun} pulling/climbing days in a row. Put a rest day or a legs/push day in between.`);
  if (restDays === 0) alerts.push('No rest day in the last 7 days. Strength is built while you recover: take at least 1–2 rest days a week.');
  if (pull >= 20 && pull > push * 2.5) alerts.push(`Much more pulling (~${pull} sets) than pushing (${push} sets). Add push-ups, dips or presses to protect your shoulders.`);
  return { days, alerts, heavy: pullDays >= 5 || maxRun >= 3, pull, push, restDays, pullDays };
}
function renderLoad(load) {
  const el = $('#load');
  const rows = [['climb', 'Climb'], ['pull', 'Pull'], ['push', 'Push'], ['legs', 'Legs']];
  const grid = '<span></span>' + load.days.map(x => `<span class="${x.d === today() ? 'today' : ''}">${parseD(x.d).toLocaleDateString(undefined, { weekday: 'narrow' })}</span>`).join('')
    + rows.map(([k, label]) => `<span class="rl">${label}</span>` + load.days.map(x => `<i class="${x.tags.has(k) ? 'y' : ''}" role="img" aria-label="${fmtD(x.d)}: ${x.tags.has(k) ? '' : 'no '}${label.toLowerCase()}"></i>`).join('')).join('');
  if (!load.days.some(x => x.any)) { el.innerHTML = '<div class="empty">Nothing logged in the last 7 days.</div>'; return; }
  const alerts = load.alerts.length ? load.alerts.map(a => `<p class="alert bad">${esc(a)}</p>`).join('') : '<p class="alert">Your week looks balanced.</p>';
  el.innerHTML = `<div class="week">${grid}</div>${alerts}
    <div class="stats two">${stat('Pull or climb days', load.pullDays)}${stat('Rest days', load.restDays)}${stat('Pull sets, about', load.pull)}${stat('Push sets', load.push)}</div>
    <p class="tiny muted">A climbing session counts as about 10 pull sets.</p>`;
}

/* ---------- COACH tab ---------- */
const sinceTxt = n => (n ? `, ${n} session${n === 1 ? '' : 's'} since` : '');
function renderCoach() {
  const load = weekLoad();
  const cards = [];
  for (const it of gymItems()) {
    const a = analyze(perDay(it.entries, gymScore(gymKind(it))));
    const best = a.prPoint?.e;
    cards.push({ a, pic: itemPic(it), name: it.name, why: best ? `Best: ${setTxt(best)} on ${fmtD(a.prDate)}${sinceTxt(a.since)}` : '', tips: () => gymAdvice(it, load) });
  }
  for (const it of caliItems()) {
    const a = analyze(perDay(sameKind(it), caliScore));
    const best = a.prPoint?.e;
    cards.push({ a, pic: itemPic(it), name: it.name, why: best ? `Best: ${caliDesc(best)} on ${fmtD(a.prDate)}${sinceTxt(a.since)}` : '', tips: () => caliAdvice(it, load) });
  }
  for (const it of climbItems()) {
    const a = analyzeClimbs(it.entries), hardest = hardestOf(it.entries);
    cards.push({ a, climb: true, name: it.key === 'v' ? 'Bouldering (V grades)' : `Bouldering at ${it.name}`, why: hardest > -2 ? `Hardest climb: ${gName(it.key, hardest)} on ${fmtD(a.prDate)}${sinceTxt(a.since)}` : 'Finish one and it becomes your best to beat.', tips: () => climbAdvice(it, load) });
  }
  const order = { stuck: 0, slow: 1, start: 2, up: 2, new: 3, none: 3, inactive: 4 };
  cards.sort((x, y) => order[x.a.state] - order[y.a.state]);
  const el = $('#coach');
  if (!cards.length) { el.innerHTML = '<div class="empty">Log a few sessions first. After 3 sessions of something, the app can tell if you\'re stuck.</div>'; renderLoad(load); return; }
  const active = cards.filter(c => !['inactive', 'new'].includes(c.a.state)), fresh = cards.filter(c => c.a.state === 'new');
  const inactive = cards.filter(c => c.a.state === 'inactive');
  el.innerHTML = active.map(c => {
    const showTips = ['stuck', 'slow', 'none'].includes(c.a.state);
    const tips = showTips ? c.tips() : [];
    const extra = c.a.state === 'up' ? `<p class="why">Last new best ${c.a.daysSincePR <= 0 ? 'today' : c.a.daysSincePR === 1 ? 'yesterday' : `${c.a.daysSincePR} days ago`}. Keep doing what you're doing.</p>`
      : c.a.state === 'start' ? '<p class="why">Your first session is still your best. That is normal in the first 3 weeks. Try to add 1 rep or a little weight next time.</p>'.replace('1 rep or a little weight', c.climb ? 'one harder climb' : '1 rep or a little weight')
      : c.a.state === 'slow' ? `<p class="why">No new best for ${weeks(c.a.daysSincePR)}, but only ${c.a.since} session${c.a.since === 1 ? '' : 's'} since. Train it more regularly.</p>`
      : '';
    return `<div class="card coach-card"><div class="tiphead">${c.pic ? mPic(c.pic) : ''}<div><div class="titled"><h3>${esc(c.name)}</h3>${badge(c.a)}</div>${c.pic ? `<p class="why">${esc(c.pic.how)}</p>` : ''}</div></div>
      ${c.why ? `<p class="why">${esc(c.why)}</p>` : ''}${extra}
      ${tips.length ? tips.map(([t, d], i) => `<details${i ? '' : ' open'}><summary>${esc(t)}</summary><p>${esc(d)}</p></details>`).join('') : ''}
    </div>`;
  }).join('') + (fresh.length ? `<p class="why few"><b>Need 3 sessions first</b>${fresh.map(c => `<span>${c.pic ? mPic(c.pic) : ''}<u>${esc(c.name)}</u> <i>${c.a.sessions} of 3${c.climb ? ' since first finish' : ''}</i></span>`).join('')}</p>` : '') + (inactive.length ? `<p class="tiny muted">Not trained in 5+ weeks: ${inactive.map(c => esc(c.name)).join(', ')}</p>` : '');
  renderLoad(load);
}

/* ---------- MORE tab ---------- */
function renderMore() {
  $('#entryCount').textContent = live().length;
  renderBackupStatus();
}
async function exportBackup() {
  const data = JSON.stringify({ app: 'justlift', version: 1, exported: new Date().toISOString(), entries: [...db.entries, ...(db.unread || [])], workouts: db.workouts, deleted: db.deleted, fav: db.fav }, null, 1);
  const name = `justlift-backup-${today()}.json`;
  const done = msg => { db.lastBackup = Date.now(); persist(); renderBackupStatus(); toast(msg); };
  // Phones: the share sheet can save to Files, iCloud or Drive, and tells us when it was cancelled.
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare) {
    const file = new File([data], name, { type: 'application/json' });
    if (navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); done('Backup file saved'); return; } catch (err) {
        if (err.name === 'AbortError') { toast('Backup cancelled. Nothing was saved.'); return; }
      } // any other problem: use a normal download
    }
  }
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  done('Backup file made. Check that it is in your Downloads.');
}
async function importBackup(file) {
  try {
    const d = JSON.parse(await file.text());
    if (!d || !Array.isArray(d.entries)) throw new Error('bad');
    const old = new Map([...live(), ...workouts()].map(x => [x.id, x.t])), had = new Set([...db.entries, ...db.workouts].map(x => x.id)), empty = !live().length;
    const m = mergeData(db, d);
    db.entries = m.entries; db.workouts = m.workouts; db.deleted = m.deleted;
    const favs = favCount(); db.fav = m.fav;
    db.seenWelcome = true;
    if (empty) db.lastBackup = Math.max(db.lastBackup, Date.parse(d.exported) || 0); // everything here is in that file
    persist(); renderAll(); renderChoices();
    const count = (n, one, many) => (n ? [`${n} ${n === 1 ? one : many}`] : []);
    const added = [...count(live().filter(e => !had.has(e.id)).length, 'entry', 'entries'), ...count(workouts().filter(w => !had.has(w.id)).length, 'workout list', 'workout lists'), ...count(favCount() - favs, 'favourite', 'favourites')];
    const now = new Map([...live(), ...workouts()].map(x => [x.id, x.t]));
    const gone = [...old.keys()].filter(id => !now.has(id)).length, newer = [...old].filter(([id, t]) => now.has(id) && now.get(id) !== t).length, bad = d.entries.filter(e => !cleanEntry(e)).length;
    const said = [added.length ? `Restored: ${added.join(', ')}` : '', newer ? `Updated: ${newer}` : '', gone ? `Removed: ${gone} deleted in that file` : '', bad ? `Could not read: ${bad}` : ''].filter(Boolean);
    toast(said.length ? said.join('. ') : 'Nothing new in that file. Your log is unchanged.');
  } catch {
    toast('That file is not a JustLift backup');
  }
}

/* ---------- screen readers ---------- */
const PICKS = '.sports button, .seg button, .chips button, .mtile, .stile, .quick button';
function tellSelected(root) {
  for (const b of [...(root.matches?.(PICKS) ? [root] : []), ...root.querySelectorAll(PICKS)]) b.setAttribute('aria-pressed', b.classList.contains('on'));
}
new MutationObserver(list => {
  for (const m of list) {
    if (m.type === 'attributes') { if (m.target.matches(PICKS)) tellSelected(m.target); } else m.addedNodes.forEach(n => n.nodeType === 1 && tellSelected(n));
  }
}).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
tellSelected(document.body);

// When the pressed button is redrawn or hidden, focus its new copy, the one next to it, or the next step.
document.addEventListener('click', ev => {
  const b = ev.target.closest('button');
  if (!b || document.activeElement !== b) return;
  const box = b.parentElement.closest('[id]') || document.body, key = JSON.stringify(b.dataset), at = [...box.querySelectorAll('button')].indexOf(b);
  setTimeout(() => {
    const now = document.activeElement;
    if (now && now !== document.body && now.offsetWidth) return;
    const near = $$('button', box).filter(e => e.offsetWidth && !e.disabled);
    const next = near.find(e => JSON.stringify(e.dataset) === key) || near[Math.min(at, near.length - 1)]
      || ['#w-title', '#g-pick', '#c-pick', '#k-pick', '#k-where', '#p-pick', '#sportSeg .on'].map(s => $(s)).find(e => e?.offsetWidth);
    next?.focus({ preventScroll: true });
  }, 0);
}, true);

/* ---------- render ---------- */
function renderAll() {
  const names = [...new Set([...gymItems().map(i => i.name), ...MACHINES.map(m => m.n)])];
  $('#g-list').innerHTML = names.map(n => `<option value="${esc(n)}">`).join('');
  gymLastHint();
  renderRun();
  updateMore();
  caliHint();
  renderClimbToday();
  renderHistory();
  renderBackupStatus();
  const intro = !db.seenWelcome && !live().length && !workouts().length;
  $('#welcome').classList.toggle('hidden', !intro);
  $('#tab-log').classList.toggle('first', intro);
  const active = $('.tab.active')?.id;
  if (active === 'tab-progress') renderProgress();
  if (active === 'tab-coach') renderCoach();
  if (active === 'tab-more') renderMore();
}

function init() {
  const t = today();
  $$('.date').forEach(i => { i.value = t; i.max = t; });

  $$('.tabs button').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
  $('#sportSeg').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) setSport(b.dataset.s); });
  $('#pSeg').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) { db.pSport = b.dataset.s; pOpen = false; persist(); renderProgress(); } });
  $('#p-item').addEventListener('change', () => { pBranch = ''; renderProgress(); });
  $('#p-pick').addEventListener('click', () => { pOpen = !pOpen; renderProgress(); });
  $('#p-grid').addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    $('#p-item').value = b.dataset.p; pBranch = ''; pOpen = false; renderProgress();
    $('#p-pick').focus({ preventScroll: true });
    if ($('#p-pick').getBoundingClientRect().top < 70) toForm('#p-pick');
  });
  $('#p-body').addEventListener('click', ev => { const b = ev.target.closest('[data-br]'); if (b) { pBranch = b.dataset.br; renderProgress(); } });
  $('#syncPill').addEventListener('click', () => showTab('more'));
  $('#themeBtn').addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
  $('#themeSeg').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) setTheme(b.dataset.t); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', renderTheme);
  renderTheme();
  wireSteppers();
  for (const kind in STARS) $(STARS[kind][0]).addEventListener('click', () => toggleFav(kind));
  wirePreview(); wireBack();
  document.addEventListener('touchstart', () => {}, { passive: true }); // lets iPhone show pressed buttons

  // gym
  getRpe = chipSelect($('#g-rpe'), 'v');
  $('#c-add').addEventListener('input', updateMore);
  $('#g-rpe').addEventListener('click', updateMore);
  $('#g-kg').addEventListener('input', fitWeight);
  $('#f-gym').addEventListener('submit', saveGym);
  wirePicker();
  wireQuick();

  // cali
  $('#c-skill').innerHTML = Object.entries(SKILLS).map(([k, s]) => `<option value="${k}">${esc(s.name)}</option>`).join('') + '<option value="custom">Other (type your own)…</option>';
  $('#c-skill').addEventListener('change', () => caliSkillChanged(true));
  $('#c-step').addEventListener('change', caliHint);
  $('#c-custom').addEventListener('input', caliHint);
  $('#c-metric').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) setMetric(b.dataset.m); });
  $('#f-cali').addEventListener('submit', saveCali);
  const lastCali = live().filter(e => e.s === 'cali').pop();
  if (lastCali) $('#c-skill').value = lastCali.sk && SKILLS[lastCali.sk] ? lastCali.sk : 'custom';
  if ($('#c-skill').value === 'custom' && lastCali) $('#c-custom').value = lastCali.name || '';
  skillChosen = !!lastCali;
  if (db.fav.cali.length) skillArea = 'fav';
  caliSkillChanged(true);
  $('#c-pick').addEventListener('click', () => {
    const cur = $('#c-skill').value;
    skillArea = isFav('cali', cur) ? 'fav' : SKILLS[cur]?.area || skillArea;
    renderSkill($('#c-grid').classList.contains('hidden'));
  });
  $('#c-area').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) { skillArea = b.dataset.a; renderSkill(true); } });
  $('#c-grid').addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    listAt.cali = { y: window.scrollY, area: skillArea };
    $('#c-skill').value = b.dataset.k;
    if (b.dataset.k === 'custom') $('#c-custom').value = b.dataset.own || '';
    skillChosen = true;
    caliSkillChanged(true); updateMore();
    $('#c-pick').focus({ preventScroll: true });
    toForm('#f-cali');
    if (b.dataset.k === 'custom' && !b.dataset.own) $('#c-custom').focus();
  });

  // climb
  $('#k-style').innerHTML = STYLES.map(s => `<button type="button" class="stile" data-v="${s}" aria-pressed="false"><b>${s.replace('-', '\u2011')}</b>${mPic(STYLE_INFO[s])}</button>`).join('');
  const showGroup = g => {
    $('#k-group').innerHTML = areaChips(g, Object.fromEntries(Object.keys(STYLE_GROUPS).map(x => [x, x])));
    $$('#k-style button').forEach(b => b.classList.toggle('hidden', !STYLE_GROUPS[g].includes(b.dataset.v)));
  };
  showGroup('Holds');
  $('#k-group').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) showGroup(b.dataset.a); });
  getStyle = chipSelect($('#k-style'), 'v');
  const showStyle = open => {
    const st = getStyle(), btn = $('#k-pick');
    $$('#k-style button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === st));
    $('#k-box').classList.toggle('hidden', !open);
    btn.setAttribute('aria-expanded', open);
    btn.innerHTML = `${st ? mPic(STYLE_INFO[st]) : ''}<span><b>${st || 'Climb style'}</b><small>${st ? STYLE_INFO[st].how : 'Optional. Shows your weak spots.'}</small></span><em>${open ? 'Close' : st ? 'Change' : 'Choose'}</em>`;
    climbGuide();
  };
  showStyle(false);
  $('#k-pick').addEventListener('click', () => showStyle($('#k-box').classList.contains('hidden')));
  $('#k-style').addEventListener('click', ev => { if (ev.target.closest('button')) showStyle(false); });
  $('#k-res').addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    climbRes = b.dataset.r;
    $$('#k-res button').forEach(x => x.classList.toggle('on', x === b));
  });
  $$('#k-res button').forEach(x => x.classList.toggle('on', x.dataset.r === climbRes));
  if (db.place && !(GYMS[db.place.gym] && db.place.br in GYMS[db.place.gym].branches)) db.place = null;
  renderPlace();
  $('#k-where').addEventListener('click', () => renderPlace($('#k-places').classList.contains('hidden')));
  $('#k-places').addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    db.place = { gym: b.dataset.g, br: b.dataset.b }; persist();
    renderPlace(false);
    $('#k-where').focus({ preventScroll: true }); toForm('#f-climb');
  });
  $('#k-grades').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) saveClimb(b.dataset.k); });
  $('#k-date').addEventListener('change', renderClimbToday);

  // deletes (history + today's climbs)
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-del]');
    if (b && performance.now() - deletedAt > 600) { deletedAt = performance.now(); deleteEntry(b.dataset.del); }
    if (ev.target.closest('[data-older]')) { histDays += 30; renderHistory(); }
  });

  // welcome
  $('#welcomeOk').addEventListener('click', () => { db.seenWelcome = true; persist(); renderAll(); window.scrollTo(0, 0); });
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.navigator.standalone;
  $('#iosHint').classList.toggle('hidden', !ios);

  // more
  $('#exportBtn').addEventListener('click', exportBackup);
  $('#welcomeRestore').addEventListener('click', () => $('#importFile').click());
  $('#importBtn').addEventListener('click', () => $('#importFile').click());
  $('#importFile').addEventListener('change', ev => { const f = ev.target.files[0]; if (f) importBackup(f); ev.target.value = ''; });

  window.addEventListener('storage', ev => { if (ev.key === KEY) { const mine = db; db = load(); if (saveFailed) { Object.assign(db, mergeData(db, mine)); persist(); } renderAll(); renderChoices(); } if (ev.key === THEME_KEY) renderTheme(); });

  setSport(db.sport || 'gym');
  if (db.fav.gym.length) pickArea = 'fav';
  hadFavs = { gym: db.fav.gym.length, cali: db.fav.cali.length };
  renderAll();
  renderGym();
  const run = activeRun(); // reopened in the middle of a workout
  if (run) pickGym(run.w.items[Math.max(0, run.done.indexOf(false))]);

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
}
init();

// exposed for testing in the browser console
window.__pb = { analyze, perDay, e1rm, caliScore, mergeData, weekLoad, get db() { return db; } };
