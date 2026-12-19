// Founder skill tree: every skill unlocks a perk at levels 3, 6 and 9.
import { G } from './ctx';
import type { SkillId } from '../config/content';

export interface Perk { id: string; skill: SkillId; at: number; name: string; text: string }
export const PERKS: Perk[] = [
  { id: 'warmIntro', skill: 'bd', at: 3, name: 'Warm intro', text: 'Customer meetings build 25% more capture.' },
  { id: 'rainmaker', skill: 'bd', at: 6, name: 'Rainmaker', text: '+3 win chance at buying offices where your relationship is 50 or more.' },
  { id: 'shaper', skill: 'bd', at: 9, name: 'Requirement shaper', text: 'With a good relationship, your sources-sought answers always convince the CO to set work aside for you.' },
  { id: 'boilerplate', skill: 'prop', at: 3, name: 'Boilerplate library', text: 'Every proposal starts 3 points of quality higher.' },
  { id: 'colorTeams', skill: 'prop', at: 6, name: 'Color team reviews', text: 'You write proposal pages 15% faster.' },
  { id: 'winThemes', skill: 'prop', at: 9, name: 'Win themes', text: '+4 win chance on bids judged on technical merit.' },
  { id: 'architect', skill: 'tech', at: 3, name: 'Solution architect', text: 'Solution workshops build 25% more capture.' },
  { id: 'founderKP', skill: 'tech', at: 6, name: 'Founder as key personnel', text: 'You stand in as key personnel, so bids never lose points for naming nobody.' },
  { id: 'ghostwriter', skill: 'tech', at: 9, name: 'Incumbent ghostwriter', text: 'Incumbents defend their work a third less effectively against you.' },
  { id: 'cleanBooks', skill: 'fin', at: 3, name: 'Clean books', text: 'Factoring companies charge you half their usual fee.' },
  { id: 'banker', skill: 'fin', at: 6, name: 'A banker who knows you', text: 'Your line of credit is 25% larger.' },
  { id: 'rates', skill: 'fin', at: 9, name: 'Rate negotiator', text: 'An aggressive price only gives up 1.5% of revenue instead of 3%.' },
  { id: 'mentor', skill: 'lead', at: 3, name: 'Mentor', text: 'Everyone\'s morale target is 4 points higher.' },
  { id: 'magnet', skill: 'lead', at: 6, name: 'Talent magnet', text: 'Job postings attract applicants 20% faster.' },
  { id: 'delegator', skill: 'lead', at: 9, name: 'Delegator', text: 'People you send to customer meetings are as effective as you are.' },
];
export const hasPerk = (id: string) => { const p = PERKS.find(x => x.id === id); return !!p && !!G.S && ((G.S.player.skills[p.skill] || 0) >= p.at || careerPicked(id)); };
/** Perks unlocked early with a career-tier pick (sim/career.ts). */
export const careerPicked = (id: string) => !!((G.S as any)?.career?.picks || []).includes(id);
/** Career picks: one for every career tier from Small shop up, spent on any perk you have not unlocked yet. */
export const careerPicksLeft = () => { const c = (G.S as any)?.career; return c ? Math.max(0, (c.tier || 0) - 2 - (c.picks || []).length) : 0; };
export function pickCareerPerk(id: string): string {
  const p = PERKS.find(x => x.id === id); if (!p) return 'No such perk.';
  if (hasPerk(id)) return 'You already have that perk.';
  if (careerPicksLeft() <= 0) return 'Reach the next career tier to earn another pick.';
  const c = (G.S as any).career; (c.picks ||= []).push(id); return '';
}
export const perksFor = (k: SkillId) => PERKS.filter(p => p.skill === k);
