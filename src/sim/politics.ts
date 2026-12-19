// Office politics: every employee has a trait, coworkers on the same work form friendships and rivalries,
// and now and then the founder has to step in.
import { promote } from './lifecycle';
import { offboard } from './people';
import { G, log, toast, money } from './ctx';
import { promoTitle } from './roles';
import type { Person } from '../core/state';
import { hasAmenity } from './amenities';
import { titleOf, staffChanged } from './derived';
import { nextLevel, titlesFor } from '../config/positions';

export type Trait = 'teamPlayer' | 'ambitious' | 'gossip' | 'loner' | 'hothead' | 'mentor' | 'perfectionist';
export const TRAITS: Record<Trait, { name: string; text: string }> = {
  teamPlayer: { name: 'Team player', text: 'Makes friends easily.' },
  ambitious: { name: 'Ambitious', text: 'Wants a promotion, and will ask for one.' },
  gossip: { name: 'Gossip', text: 'Friendships and feuds both spread fast around them.' },
  loner: { name: 'Heads-down', text: 'Rarely forms close ties, good or bad.' },
  hothead: { name: 'Hothead', text: 'Clashes with coworkers.' },
  mentor: { name: 'Mentor', text: 'Lifts the morale of the people around them.' },
  perfectionist: { name: 'Perfectionist', text: 'Great work, frustrated by sloppy teammates.' },
};
const KEYS = Object.keys(TRAITS) as Trait[];
export function traitOf(e: Person): Trait {
  const x = e as any; if (x.trait) return x.trait;
  let h = 7; for (const c of e.id) h = (h * 33 + c.charCodeAt(0)) >>> 0;
  return (x.trait = KEYS[h % KEYS.length]);
}
interface Bond { a: string; b: string; v: number }
const bonds = (): Bond[] => ((G.S as any).bonds ||= []);
let idx: { day: number; n: number; m: Map<string, { f: string[]; r: string[] }> } | null = null;
export function ties(eid: string) {
  const S = G.S, bs = bonds();
  if (!idx || idx.day !== S.day || idx.n !== bs.length) {
    const m = new Map<string, { f: string[]; r: string[] }>();
    const add = (k: string, o: string, f: boolean) => { const t = m.get(k) || { f: [], r: [] }; (f ? t.f : t.r).push(o); m.set(k, t); };
    for (const b of bs) { if (b.v >= 40) { add(b.a, b.b, true); add(b.b, b.a, true); } else if (b.v <= -40) { add(b.a, b.b, false); add(b.b, b.a, false); } }
    idx = { day: S.day, n: bs.length, m };
  }
  return idx.m.get(eid) || { f: [], r: [] };
}
// Morale effect of someone's relationships at work, for the morale breakdown.
export function politicsMorale(e: Person): [string, number][] {
  const t = ties(e.id), out: [string, number][] = [];
  if (t.f.length) out.push([`Friends at work (${t.f.length})`, Math.min(6, t.f.length * 2)]);
  if (t.r.length) out.push([`Rivals at work (${t.r.length})`, -Math.min(9, t.r.length * 3)]);
  { const l = (e as any).lost; if (l && G.S.day - l.d < 45) out.push([`Misses ${l.n}, who left`, -2]); }
  return out;
}
/** Push two coworkers' bond toward friendship (team socials and the like). */
export function nudgeBond(a: string, b: string, amt: number) {
  if (a === b) return;
  let bd = bonds().find(x => (x.a === a && x.b === b) || (x.a === b && x.b === a));
  if (!bd) { bd = { a, b, v: 0 }; bonds().push(bd); }
  bd.v = Math.max(-100, Math.min(100, bd.v + amt));
}
const nameOf = (id: string) => G.S.employees.find(x => x.id === id)?.name || 'someone';

// Weekly: coworkers on the same assignment drift toward friendship or rivalry depending on their traits.
export function weeklyPolitics() {
  const S = G.S, rng = G.rng, E = S.employees;
  const alive = new Set(E.map(e => e.id));
  // friends feel it when someone they were close to leaves
  { const gone = (S as any).gone || {}, sad: string[] = [];
    for (const b of bonds()) { if (b.v < 40 || alive.has(b.a) === alive.has(b.b)) continue;
      const stay = E.find(e => e.id === (alive.has(b.a) ? b.a : b.b)), left = alive.has(b.a) ? b.b : b.a; if (!stay) continue;
      (stay as any).lost = { n: gone[left] || 'a close friend', d: S.day }; stay.morale = Math.max(0, stay.morale - 5); sad.push(stay.name.split(' ')[0]); }
    if (sad.length) log(`${sad.slice(0, 3).join(', ')}${sad.length > 3 ? ` and ${sad.length - 3} more` : ''} lost a close friend at work this week, and it shows. A check-in helps.`); }
  (S as any).gone = Object.fromEntries(E.map(e => [e.id, e.name.split(' ')[0]]));
  (S as any).bonds = bonds().filter(b => alive.has(b.a) && alive.has(b.b));
  // issues nobody answered lapse (openIssues hides them); drop them so they do not pile up in the save
  (S as any).issues = issues().filter(i => i.until >= S.day);
  if (E.length < 3) return;
  const groups = new Map<string, Person[]>(); for (const e of E) { const g = groups.get(e.assign) || []; g.push(e); groups.set(e.assign, g); }
  const tries = Math.min(60, Math.ceil(E.length / 3));
  for (let k = 0; k < tries; k++) {
    const a = rng.pick(E), g = groups.get(a.assign) || [], b = g.length > 1 && rng.chance(0.8) ? rng.pick(g) : rng.pick(E);
    if (!b || a.id === b.id) continue;
    const ta = traitOf(a), tb = traitOf(b);
    let d = rng.range(-6, 9);
    for (const t of [ta, tb]) { if (t === 'teamPlayer' || t === 'mentor') d += 5; if (t === 'hothead') d -= 9; if (t === 'gossip') d *= 1.6; if (t === 'loner') d *= 0.4; }
    // Coffee-break chats: two people who both come in get to know each other faster (more with a coffee bar or lounge).
    if (S.office !== 'home' && a.mode !== 'remote' && b.mode !== 'remote' && d > -3) d += 2 + (hasAmenity('coffee') ? 1.5 : 0) + (hasAmenity('lounge') ? 1.5 : 0);
    if (ta === 'perfectionist' && b.skill < a.skill - 2) d -= 6;
    if (ta === 'ambitious' && tb === 'ambitious') d -= 5;
    let bd = bonds().find(x => (x.a === a.id && x.b === b.id) || (x.a === b.id && x.b === a.id));
    if (!bd) { if (ties(a.id).f.length + ties(a.id).r.length >= 4) continue; bd = { a: a.id, b: b.id, v: 0 }; bonds().push(bd); }
    const before = bd.v; bd.v = Math.max(-100, Math.min(100, bd.v + d));
    if (before < 40 && bd.v >= 40 && rng.chance(0.4)) log(`${a.name} and ${b.name} have become friends. They lift each other's morale.`);
    if (before > -40 && bd.v <= -40) log(`${a.name} and ${b.name} can't stand each other. It's hurting morale.`, 'bad');
  }
  if (bonds().length > 4 * E.length) bonds().sort((x, y) => Math.abs(y.v) - Math.abs(x.v)).length = 4 * E.length;
  if (rng.chance(0.18)) raiseIssue();
}

// ---------- office issues the founder decides ----------
export interface Issue { id: string; kind: 'feud' | 'promo' | 'counter'; title: string; text: string; until: number; data: any; options: { label: string; note: string }[] }
export const issues = (): Issue[] => ((G.S as any).issues ||= []);
export const openIssues = () => issues().filter(i => i.until >= G.S.day);
function raiseIssue() {
  const S = G.S, rng = G.rng;
  if (openIssues().length >= 2) return;
  const feud = bonds().filter(b => b.v <= -60)[0];
  if (feud && rng.chance(0.6)) {
    const A = nameOf(feud.a), B = nameOf(feud.b);
    issues().push({ id: rng.id(), kind: 'feud', until: S.day + 7, data: { a: feud.a, b: feud.b }, title: `${A.split(' ')[0]} and ${B.split(' ')[0]} are feuding`,
      text: `${A} and ${B} got into it in front of the team again. People are picking sides.`,
      options: [{ label: 'Sit them both down', note: 'Takes 2 hours of your day. Usually patches things up.' }, { label: 'Split them onto different work', note: 'Ends the feud, but one of them loses work they liked.' }, { label: 'Stay out of it', note: 'Free, but feuds spread and someone may quit.' }] });
    log('Office drama: two employees are feuding. Open Team to step in.', 'bad'); toast('Office drama in Team'); return;
  }
  const amb = S.employees.find(e => traitOf(e) === 'ambitious' && e.skill >= 5 && S.day - ((e as any).askedDay ?? -999) > 240 && S.day - (e.hiredDay || 0) > 120);
  if (amb) {
    (amb as any).askedDay = S.day; const raise = Math.round(amb.salary * 0.1 / 1000) * 1000;
    issues().push({ id: rng.id(), kind: 'promo', until: S.day + 7, data: { eid: amb.id, raise }, title: `${amb.name.split(' ')[0]} wants a promotion`,
      text: `${amb.name}, your ${titleOf(amb)}, says they have outgrown the role and asks for a promotion and a ${money(raise)} raise.`,
      options: [{ label: `Promote them (+${money(raise)}/yr)`, note: 'Morale +15. Their output rises a little.' }, { label: 'Not yet', note: 'Morale -12. They may start looking elsewhere.' }] });
    log(`${amb.name} asked for a promotion. Open Team to answer.`); toast('A promotion request in Team');
  }
}
/** A strong performer has an offer from a competitor: the player can counter before they go. */
export function counterIssue(e: Person, rival: string) {
  const S = G.S, raise = Math.round(e.salary * 0.12 / 1000) * 1000;
  (e as any).flight = S.day + 5;
  issues().push({ id: G.rng.id(), kind: 'counter', until: S.day + 5, data: { eid: e.id, raise }, title: `${e.name.split(' ')[0]} has an offer from ${rival}`,
    text: `${e.name}, one of your best ${titleOf(e).toLowerCase()}s (skill ${e.skill}/10), told you ${rival} offered them a job. They leave in five days unless you give them a reason to stay.`,
    options: [{ label: `Counter (+${money(raise)}/yr)`, note: 'They stay and morale jumps. Others may hear about it.' }, { label: 'Wish them well', note: 'They leave now on good terms.' }] });
  log(`${e.name} has a competing offer from ${rival}. Open Team to answer.`, 'bad'); toast('A counteroffer decision in Team');
}
export function resolveIssue(id: string, choice: number): string {
  const S = G.S, i = issues().find(x => x.id === id); if (!i) return 'That has already blown over.';
  (S as any).issues = issues().filter(x => x !== i);
  if (i.kind === 'feud') {
    const bd = bonds().find(b => b.a === i.data.a && b.b === i.data.b); const a = S.employees.find(e => e.id === i.data.a), b = S.employees.find(e => e.id === i.data.b);
    if (!bd || !a || !b) return '';
    if (choice === 0) {
      if (S.energy < 15) return 'You need 15 energy to mediate.';
      S.energy -= 15; S.hour += 2; const ok = G.rng.chance(0.55 + S.player.skills.lead * 0.05);
      bd.v = ok ? 10 : bd.v + 20; a.morale += ok ? 5 : 1; b.morale += ok ? 5 : 1;
      log(ok ? `You sat down with ${a.name} and ${b.name}. They shook hands.` : `You tried to mediate between ${a.name} and ${b.name}. It cooled things down, a little.`, ok ? 'good' : '');
    } else if (choice === 1) { bd.v = -20; b.morale -= 6; log(`You split ${a.name} and ${b.name} onto different work. ${b.name} is not thrilled.`); }
    else { bd.v = Math.max(-100, bd.v - 15); for (const e of S.employees) if (e.assign === a.assign) e.morale -= 2; if (G.rng.chance(0.2)) { (b as any).quit = true; log(`${b.name} quit over the feud with ${a.name}.`, 'bad'); } else log('You stayed out of the feud. The team is tense.', 'bad'); }
  } else if (i.kind === 'counter') {
    const e = S.employees.find(x => x.id === i.data.eid) as any; if (!e) return '';
    delete e.flight;
    if (choice === 0) { e.salary += i.data.raise; e.morale = Math.min(100, Math.max(e.morale, 45) + 25); e.countered = S.day; for (const o of S.employees) if (o !== e && o.fn === e.fn) o.morale -= 1; log(`You countered and ${e.name} is staying.`, 'good'); }
    else { S.employees = S.employees.filter(x => x !== e); offboard(e, 'Took a competing offer'); S.stats.quits++; const ex: any[] = ((S as any).exits ||= []); ex.push({ d: S.day, why: 'Took a competing offer', fn: e.fn }); if (ex.length > 60) ex.shift(); log(`${e.name} left for a competitor. You parted on good terms.`); }
  } else {
    const e = S.employees.find(x => x.id === i.data.eid); if (!e) return '';
    if (choice === 0) {
      // a real promotion through the one shared path (level locks, title in their role, market pay floor; report bug 12)
      const old = titleOf(e), block = promote(e.id, true);
      if (block) { e.salary += i.data.raise; e.morale = Math.min(100, e.morale + 8); log(`${e.name} gets the raise, but the title has to wait: ${block}`, 'good'); return ''; }
      e.morale = Math.min(100, e.morale + 5); e.skill = Math.min(10, e.skill + (G.rng.chance(0.5) ? 1 : 0));
      log(`You promoted ${e.name} from ${old} to ${titleOf(e)} at ${money(e.salary)}. They are fired up.`, 'good');
    }
    else { e.morale -= 12; log(`You told ${e.name} not yet. They took it hard.`, 'bad'); }
  }
  return '';
}
