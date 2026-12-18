// Living competitors: the small and mid-size firms you keep running into. They win work, grow or fade,
// get bought by primes, and new startups take their place. Their strength sets how hard they are to beat.
import { G, log } from './ctx';
import { AGENCIES, RIVALS } from '../config/content';
import type { Opp } from '../core/state';

export interface Rival { name: string; rev: number; str: number; focus: string; wins: number; beatYou: number; lostToYou: number; since: number; cert?: string }
const NEW_NAMES = ['Arcadia Federal', 'Bluewater Digital', 'Cobalt Ridge Partners', 'Driftwood Analytics', 'Evergreen Mission Group', 'Foxhall Systems', 'Granite Peak Federal', 'Harborline IT', 'Juniper Civic', 'Lakeshore Data', 'Monument Solutions', 'Oakmont Federal', 'Potomac Signal', 'Riverbend Consulting', 'Silverline Gov', 'Summit Path Federal'];
const CERTS = ['8(a)', 'WOSB', 'SDVOSB', 'HUBZone'];
const hashf = (s: string, k: number) => { let h = k * 2654435761 >>> 0; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 2246822519) >>> 0; return (h % 100000) / 100000; };

function make(name: string, since: number, small = false): Rival {
  const fed = AGENCIES.filter(a => a.id !== 'sled');
  const str = small ? 25 + hashf(name, 1) * 25 : 30 + hashf(name, 1) * 50;
  return { name, since, str: Math.round(str), rev: Math.round((small ? 1.5e6 : 2e6 + str * 0.3e6) * (0.6 + hashf(name, 2) * 0.8)), focus: fed[Math.floor(hashf(name, 3) * fed.length)].id, wins: 0, beatYou: 0, lostToYou: 0, cert: hashf(name, 4) < 0.45 ? CERTS[Math.floor(hashf(name, 5) * CERTS.length)] : undefined };
}
export function rivals(): Rival[] {
  const S = G.S as any;
  if (!S.rivals) S.rivals = RIVALS.map(n => make(n, 0));
  return S.rivals;
}
export const rivalByName = (n?: string | null) => n ? rivals().find(r => r.name === n) : undefined;

// Pick who shows up as the incumbent or main threat on an opportunity (stable per opportunity).
export function pickRival(o: Opp, h: number): string {
  // only firms that can bid it: a WOSB set-aside goes to WOSB firms (EDWOSB counts), small-business tiers skip the giants
  const sa = o.setAside || '', need = sa === 'EDWOSB' ? 'WOSB' : CERTS.includes(sa) ? sa : '', smallOnly = ['Micro', 'Sub', 'SB'].includes(sa) || !!need;
  const all = rivals(), ok = all.filter(r => (!need || (r as any).cert === need) && (!smallOnly || r.rev < 3.4e7)), rs = ok.length ? ok : all;
  const w = rs.map(r => (r.focus === o.agency ? 3 : 1) * (0.5 + r.str / 100));
  let x = h * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < rs.length; i++) { x -= w[i]; if (x <= 0) return rs[i].name; }
  return rs[rs.length - 1].name;
}

// Who won when you lost. The named rival if there was one, otherwise someone who works that agency.
export function recordLoss(o: Opp, value: number): Rival {
  const rs = rivals();
  let r = rivalByName(o.rival);
  if (!r) { const pool = rs.filter(x => x.focus === o.agency); r = G.rng.pick(pool.length && G.rng.chance(0.7) ? pool : rs); }
  r.wins++; r.beatYou++; r.rev += Math.min(value, 3e7) * 0.3; r.str = Math.min(95, r.str + 1.5);
  return r;
}
export function recordWin(o: Opp) {
  const r = rivalByName(o.rival); if (!r) return;
  r.lostToYou++; r.str = Math.max(10, r.str - (o.recompete ? 2 : 4)); r.rev *= o.recompete ? 0.97 : 0.92;
  log(`${r.name} lost ${o.title} to you${o.recompete ? '' : ' and the incumbent revenue that came with it'}.`, 'good');
}

// Monthly drift: rivals win elsewhere, grow or shrink, and now and then a prime buys one.
export function rivalsMonth() {
  const S = G.S, rs = rivals();
  for (const r of rs) {
    const g = (r.str - 50) / 3000 + (G.rng.next() - 0.5) * 0.02;
    r.rev = Math.max(4e5, r.rev * (1 + g));
    if (G.rng.chance(0.08 + r.str / 900)) { r.wins++; r.str = Math.min(95, r.str + 1); }
    r.str += (50 - r.str) * 0.01;
    if (r.cert === '8(a)' && r.rev > 34e6 && G.rng.chance(0.1)) { r.cert = undefined; r.str -= 6; log(`${r.name} outgrew its 8(a) status and has to compete full and open now.`); }
  }
  // one acquisition every year or two: a strong rival gets bought, a startup takes its seat
  if (G.rng.chance(0.06)) {
    const cands = rs.filter(r => r.rev > 25e6);
    if (cands.length) {
      const r = G.rng.pick(cands), i = rs.indexOf(r);
      const used = new Set(rs.map(x => x.name)), nn = NEW_NAMES.find(n => !used.has(n)) || `${r.name.split(' ')[0]} Spinout`;
      rs[i] = make(nn, S.day, true);
      log(`Market news: a large prime bought ${r.name} for about ${Math.round(r.rev * 1.1 / 1e6)} million dollars. ${nn}, a new small business, is chasing the same customers.`, 'big');
    }
  }
}
