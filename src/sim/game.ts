import { compressToUTF16, decompressFromUTF16 } from 'lz-string';
import { renamePrimes } from '../config/content';
import { LADDERS, fitLevel, titlesFor } from '../config/positions';
import type { FnId } from '../config/content';
// Game lifecycle: new game, save, load, and migration of older saves.
import { G, setState, syncSeed, log, money, toast } from './ctx';
import { BALANCE as B } from '../config/balance';
import { BACKGROUNDS, type Look } from '../config/content';
import { upgradeLook } from '../config/looks';
import { migrateCars } from './carcare';
import { SAVE_VERSION, type GameState } from '../core/state';
import { genOpp } from './opps';
import { scheduleOnramps } from './capture';
import { BUYERS } from '../config/content';
import { applyStart, applyFounding, type CofCand, type Sandbox } from './setup';
import { applyLegacy } from './legacy';
import { weeklyChallenges, challenges } from './career';

export const SAVE_KEY = 'govcon-tycoon-save';
const OLD_KEY = 'govcon-tycoon-save-v1';

export function newGame(bgId: string, player: { name: string; company: string; look: Look; wosb?: boolean; certs?: string[] }, seed?: number, opts?: { city?: string; cofs?: CofCand[]; sandbox?: Sandbox; rating?: number; label?: string }) {
  const bg = BACKGROUNDS.find(b => b.id === bgId)!;
  const energy = bgId === 'grad' ? B.energy.grad : B.energy.base;
  const S: GameState = {
    version: SAVE_VERSION, seed: seed ?? (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0,
    day: 1, hour: B.time.dayStart, energy, maxEnergy: energy, fitness: 0,
    player: { ...player, wosb: false, sdvosb: false, certs: ['SB', ...(player.certs || [])], eightAEnds: 1 + B.capture.eightAYears * 360, bg: bgId, clearance: bgId === 'military' ? 'Secret' : 'None', skills: { ...bg.skills }, xp: { bd: 0, prop: 0, tech: 0, fin: 0, lead: 0 } },
    cash: bg.cash, ar: 0, arq: [], days: [], rep: bg.rep, contacts: bg.contacts, relations: {}, intel: {}, library: 0, registered: false,
    opps: [], props: [], reqs: [], vehicles: {}, onramps: {}, contracts: [], pastPerf: [], employees: [], candidates: [], acqTargets: [],
    office: 'home', achievements: {}, log: [], ledger: [], months: [], debtMonths: 0,
    stats: { bids: 0, wins: 0, losses: 0, workouts: 0, exceptional: 0, acquisitions: 0, terminations: 0, hires: 0, quits: 0 },
    scene: 'apartment', px: 5.5, py: 5.5, gameOver: false,
  };
  setState(S); (S as any).home = { id: 'studio', own: false, since: 1 }; (S as any).pd = { lvl: 'big', q: [], n: 0, no: {}, done: 0 };
  applyStart(S, opts || {}); // home city, co-founders, sandbox, starting contacts (sim/setup.ts)
  if (opts?.rating) Object.assign((S as any).founding, { rating: opts.rating, label: opts.label });
  for (let i = 0; i < 4; i++) S.opps.push(genOpp({ tier: i < 2 ? 'micro' : undefined }));
  S.opps.push(genOpp({ tier: 'micro', stage: 'forecast', seen: 'forecast' }));
  scheduleOnramps();
  log(`${player.company} is founded. You have ${money(S.cash)} in the bank and a lot to prove.`, 'big');
  log('Tip: blue-bird bids you find cold on SAM almost never win. Research buying offices, read their forecasts, and work capture before the RFP drops.');
  syncSeed(); applyFounding();
  weeklyChallenges(); // day 1 is a Monday: the first week's challenges are ready right away
  return S;
}
/** After an exit: the same founder starts a new company with the proceeds, contacts and fame (sim/legacy.ts). */
export function nextCompany(player: { company: string; look?: Look; certs?: string[] }, opts: { city?: string; cofs?: CofCand[]; sandbox?: Sandbox; rating?: number; label?: string }) {
  const old: any = G.S, L = old?.legacy, c = L?.carry; if (!c) return null;
  newGame(c.bg, { name: c.name, company: player.company, look: player.look || c.look, certs: player.certs }, undefined, opts);
  applyLegacy(G.S, L); applyFounding(); syncSeed();
  // a second-time founder skips the guided opening (it can be switched on from the menu)
  (G.S as any).story = { v: 1, on: false, beats: {}, log: [], act: {}, seen: {}, base: { workouts: 0 }, last: 0, pd: 1, ph: G.S.hour }; (G.S as any).goalsDone ||= [];
  return G.S;
}

// v0.1 saves had no ledger, seed or version. Convert them so nobody loses a game.
export function migrate(raw: any): GameState {
  if (!raw.version || raw.version < 2) {
    raw.version = 2;
    raw.seed = (Date.now() >>> 0);
    raw.ledger = []; raw.months = (raw.revHistory || []).map((m: any) => ({ m: m.m, pl: { revenue: m.rev, overhead: -m.cost }, cash: {}, byContract: {}, endCash: m.cash, ar: 0, heads: m.heads }));
    delete raw.revHistory;
    raw.ar = raw.ar || 0; raw.intel = raw.intel || {}; raw.library = raw.library || 0; raw.debtMonths = raw.debtMonths || 0;
    raw.stats = { terminations: 0, hires: raw.employees?.length || 0, quits: 0, ...raw.stats };
    for (const c of raw.contracts || []) c.badMonths = c.badMonths || 0;
    for (const p of raw.props || []) p.spent = p.spent || 0;
    delete raw.monthCosts; delete raw.booksDone; delete raw.lateNight;
  }
  if (raw.version < 3) {
    raw.version = 3;
    const p = raw.player;
    p.certs = ['SB', ...(p.wosb ? ['WOSB'] : []), ...(p.sdvosb ? ['SDVOSB'] : [])]; p.eightAEnds = 1 + B.capture.eightAYears * 360;
    const old = raw.relations || {}; raw.relations = {};
    for (const b of BUYERS) raw.relations[b.id] = old[b.agency] || 0;
    for (const o of raw.opps || []) Object.assign(o, { office: BUYERS.find(b => b.agency === o.agency)!.id, stage: 'rfp', rfpDay: raw.day, capture: 0, seen: 'sam' });
    for (const pr of raw.props || []) Object.assign(pr.opp, { office: BUYERS.find(b => b.agency === pr.opp.agency)!.id, stage: 'rfp', rfpDay: raw.day, capture: 0, seen: 'sam' });
    for (const c of raw.contracts || []) c.office = BUYERS.find(b => b.agency === c.agency)!.id;
    raw.reqs = []; raw.vehicles = {}; raw.onramps = {}; raw.streak = 0;
    for (const c of raw.candidates || []) { c.known = true; c.met = true; c.ask = c.salary; }
    raw.candidates = (raw.candidates || []).filter((c: any) => c.met);
    raw.fitness = Math.min(raw.fitness || 0, 60);
  }
  if (raw.version < 4) {
    raw.version = 4;
    raw.arq = raw.ar ? [{ due: raw.day + 15, amt: raw.ar, m: 'Invoices from last month' }] : [];
    raw.days = [];
  }
  if (raw.version < 5) {
    raw.version = 5; raw.personal = raw.personal || 0;
    // v0.4 people: old looks become MakeHuman bodies and real outfits
    let i = 0; const up = (p: any) => { if (p) p.look = upgradeLook(p.look, ((i++ * 0.6180339) % 1) || 0.5); };
    up(raw.player); (raw.employees || []).forEach(up); (raw.candidates || []).forEach(up);
    (raw.reqs || []).forEach((r: any) => (r.applicants || []).forEach(up));
  }

  raw.home ||= { id: 'studio', own: false, since: raw.day || 1 }; // homes: old saves keep the studio (src/sim/homes.ts)
  migrateCars(raw); // cars: fuel, wear, damage and upgrades (src/sim/carcare.ts); fills in old saves
  // realistic title ladders (Dec 16): move people off levels their function doesn't staff, drop invented titles
  for (const x of [...(raw.employees || []), ...(raw.candidates || []), ...(raw.reqs || [])]) {
    if (!x || !x.fn || !LADDERS[x.fn as FnId]) continue;
    const lv = fitLevel(x.fn, x.level); if (lv && lv !== x.level) x.level = lv;
    const tl = titlesFor(x.fn, x.level); if (x.title && !tl.includes(x.title)) x.title = tl[0];
  }
  return raw as GameState;
}
let saveWarned = 0;
export function save() {
  try { syncSeed(); localStorage.setItem(SAVE_KEY, pack(JSON.stringify(G.S))); return true; }
  catch {
    if (G.S && G.S.day - saveWarned > 30) { saveWarned = G.S.day; toast('Autosave failed: browser storage is full. Clear an old save slot from the menu.', 'bad'); }
    return false;
  }
}
/** Saves are stored LZ-compressed (prefix 'lz:'); plain JSON from older saves still loads. */
const LZP = 'lz:';
function pack(json: string) { try { return LZP + compressToUTF16(json); } catch { return json; } }
function unpack(t: string | null): string | null { if (!t) return t; if (t.startsWith(LZP)) { const d = decompressFromUTF16(t.slice(LZP.length)); return d == null ? null : d; } return t; }
export function hasSave() { try { return !!(localStorage.getItem(SAVE_KEY) || localStorage.getItem(OLD_KEY)); } catch { return false; } }
export function load() {
  try {
    const t = unpack(localStorage.getItem(SAVE_KEY)) || localStorage.getItem(OLD_KEY); if (!t) return false;
    setState(migrate(JSON.parse(renamePrimes(t)))); scheduleOnramps(); G.S.busy = undefined; applyFounding(); if (!challenges().length) weeklyChallenges(); return true;
  } catch { return false; }
}

// Save slots: three named saves on top of the running autosave. Each keeps a small -meta entry so the menu
// does not have to parse megabytes of save just to show the company name and date.
export function deleteSlot(n: number) { try { localStorage.removeItem(slotKey(n)); localStorage.removeItem(slotKey(n) + '-meta'); return true; } catch { return false; } }
const slotKey = (n: number) => `govcon-tycoon-slot-${n}`;
export function slotInfo(n: number): { company: string; day: number; cash: number; at: number } | null {
  try {
    const m = localStorage.getItem(slotKey(n) + '-meta'); if (m) return JSON.parse(m);
    const t = unpack(localStorage.getItem(slotKey(n))); if (!t) return null; const d = JSON.parse(t);
    if (d.meta) localStorage.setItem(slotKey(n) + '-meta', JSON.stringify(d.meta));
    return d.meta || null;
  } catch { return null; }
}
export function saveSlot(n: number) {
  try {
    syncSeed(); const S = G.S, meta = { company: S.player.company, day: S.day, cash: S.cash, at: Date.now() };
    localStorage.removeItem(slotKey(n) + '-meta');
    localStorage.setItem(slotKey(n), pack(JSON.stringify({ meta, state: S }))); localStorage.setItem(slotKey(n) + '-meta', JSON.stringify(meta)); return true;
  } catch { return false; }
}
/** A save as a file: the same JSON a slot holds, so it can be moved between browsers and the desktop app. */
export function exportSave() { syncSeed(); const S = G.S; return JSON.stringify({ meta: { company: S.player.company, day: S.day, cash: S.cash, at: Date.now() }, state: S }); }
export function importSave(text: string) {
  try { const d = JSON.parse(renamePrimes(unpack(text.trim()) || '')); const st = d && d.state ? d.state : d; if (!st || typeof st.day !== 'number' || !st.player) return false;
    setState(migrate(st)); scheduleOnramps(); G.S.busy = undefined; applyFounding(); if (!challenges().length) weeklyChallenges(); save(); return true;
  } catch { return false; }
}
export function loadSlot(n: number) {
  try { const t = unpack(localStorage.getItem(slotKey(n))); if (!t) return false; setState(migrate(JSON.parse(renamePrimes(t)).state)); scheduleOnramps(); G.S.busy = undefined; applyFounding(); if (!challenges().length) weeklyChallenges(); save(); return true; } catch { return false; }
}
