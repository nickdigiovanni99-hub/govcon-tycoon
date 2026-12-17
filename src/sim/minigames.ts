// Replayable minigames. Each builds permanent mastery (small, capped perks) and a great run
// grants a short buff. Repeat plays on the same day earn less, so they stay a treat, not a grind.
import { G, log, toast, changed } from './ctx';
import { gainXP, doAction } from './actions';
import { oralsPending, presentOrals } from './bids';

export interface MinigameDef { id: string; name: string; where: string; skill: 'prop' | 'bd' | 'lead' | 'fin' | 'tech'; perk: string; buff: { id: string; label: string; days: number; text: string }; e: number; h: number }
export const MINIGAMES: Record<string, MinigameDef> = {
  sprint: { id: 'sprint', name: 'Proposal sprint', where: 'At your desk', skill: 'prop', e: 6, h: 0.5,
    perk: 'Each mastery level makes proposal writing 2% faster (up to 20%).',
    buff: { id: 'zone', label: 'In the zone', days: 2, text: 'Proposal pages 15% faster to write' } },
  golf: { id: 'golf', name: 'Three-hole golf', where: 'Potomac Links', skill: 'bd', e: 10, h: 1.5,
    perk: 'Each mastery level adds 3% to relationship gains (up to 30%).',
    buff: { id: 'rapport', label: 'Good rapport', days: 3, text: 'Relationship gains 25% higher' } },
  lift: { id: 'lift', name: 'Power lift', where: 'At the gym', skill: 'lead', e: 8, h: 0.5,
    perk: 'Each mastery level adds 4% to fitness gained per workout (up to 40%).',
    buff: { id: 'pumped', label: 'Pumped', days: 1, text: '+20 energy now, workouts count 30% more today' } },
  quiz: { id: 'quiz', name: 'Q&A lightning round', where: 'At your desk', skill: 'bd', e: 5, h: 0.5,
    perk: 'Each mastery level adds 2% to capture from customer meetings and RFI answers (up to 20%).',
    buff: { id: 'sharp', label: 'Sharp', days: 2, text: 'Customer meetings and RFI answers build 20% more capture' } },
  pitch: { id: 'pitch', name: 'Orals pitch', where: 'At your desk', skill: 'lead', e: 6, h: 0.5,
    perk: 'Each mastery level adds 0.5 to the quality of every proposal page you write (up to 5).',
    buff: { id: 'poised', label: 'Poised', days: 2, text: 'Pages you write +5 quality' } },
};
export interface MgState { best: number; plays: number; xp: number; level: number; day: number; today: number }
function st(id: string): MgState {
  const S = G.S as any; S.mg ||= {};
  return (S.mg[id] ||= { best: 0, plays: 0, xp: 0, level: 0, day: 0, today: 0 });
}
export const mastery = (id: string) => st(id).level;
export const mgState = (id: string) => st(id);
export function buffActive(id: string) { return ((G.S as any).buffs || []).some((b: any) => b.id === id && b.until >= G.S.day); }
export function activeBuffs(): { id: string; label: string; until: number; text: string }[] { return ((G.S as any).buffs || []).filter((b: any) => b.until >= G.S.day); }
export const levelNeed = (lvl: number) => 100 + lvl * 60;

export function startMinigame(id: string) { return doAction('minigame', id); }
// score is 0..1 (1 = perfect run). raw is the game's own number for the record (wpm, strokes, reps).
export function finishMinigame(id: string, score: number, raw: number) {
  const S = G.S as any, d = MINIGAMES[id], s = st(id);
  if (s.day !== S.day) { s.day = S.day; s.today = 0; }
  s.today++; s.plays++;
  const fresh = s.today <= 3 ? 1 : 0.3;
  const gain = Math.round((20 + 80 * score) * fresh);
  s.xp += gain; s.best = Math.max(s.best, raw);
  let up = false;
  while (s.level < 10 && s.xp >= levelNeed(s.level)) { s.xp -= levelNeed(s.level); s.level++; up = true; }
  gainXP(d.skill as any, Math.round(gain / 4));
  let buff = false;
  if (score >= 0.7) {
    S.buffs = (S.buffs || []).filter((b: any) => b.id !== d.buff.id && b.until >= S.day);
    S.buffs.push({ id: d.buff.id, label: d.buff.label, until: S.day + d.buff.days - 1, text: d.buff.text }); buff = true;
    if (id === 'lift') S.energy = Math.min(S.maxEnergy, S.energy + 20);
  }
  if (id === 'pitch') { const pr = oralsPending()[0]; if (pr) presentOrals(pr, score); }
  if (up) { log(`${d.name} mastery ${s.level}. ${d.perk}`, 'good'); toast(`${d.name} mastery ${s.level}`); }
  changed();
  return { gain, up, level: s.level, buff, fresh: fresh === 1 };
}
