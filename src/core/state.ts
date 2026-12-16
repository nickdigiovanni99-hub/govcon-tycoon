import type { FnId, Look, SkillId, WsId, ServiceDomain } from '../config/content';
import type { Txn, MonthSummary } from './ledger';

export const SAVE_VERSION = 5;

export interface LaborCat { fn: FnId; n: number }
export interface Opp {
  id: string; tier: string; title: string; agency: string; domain: ServiceDomain; value: number; months: number;
  setAside: string; lcats: LaborCat[]; prime: string | null; due: number; reqPP: number; reqClear: boolean;
  naics: string; effort: number; recompete?: boolean;
  // capture lifecycle
  office: string; stage: 'forecast' | 'sources' | 'rfp'; rfpDay: number; capture: number; tracked?: boolean;
  rfiDone?: boolean; lastMeet?: number; lastSolution?: number; qualityBoost?: number; sole?: boolean;
  vehicle?: string; seen: 'sam' | 'forecast' | 'network' | 'vehicle' | 'recompete';
  // capture plan
  comp?: number; rival?: string; compKnown?: boolean; meets?: number; team?: string; kp?: string;
  evKnown?: boolean; // learned the evaluation method before the RFP
  lead?: string; autoLead?: string; // capture lead: an employee id or 'you' (player pick), or the system's pick
}
export interface Proposal { id: string; opp: Opp; progress: number; quality: number; sessions: number; price: 'aggressive' | 'balanced' | 'premium'; submitted: boolean; awardDay: number; chance?: number; spent: number; reviews?: string[]; lead?: string; autoLead?: string }
export interface Contract {
  billedMonth?: number;
  id: string; title: string; agency: string; tier: string; annual: number; months: number; monthsDone: number; lcats: LaborCat[];
  selfDays: number; cpars: number[]; avgCpars: number; prime: string | null; setAside: string; startDay: number; badMonths: number; terminated?: boolean; office?: string; vehicle?: string;
}
export interface PastPerf { title: string; agency: string; rating: number; bad?: boolean; annual?: number }
export interface Person {
  id: string; name: string; fn: FnId; level: string; skill: number; salary: number; clearance: string; look: Look;
  morale: number; mode: 'remote' | 'hybrid' | 'onsite'; assign: string; wantsMode: string; hiredDay?: number; met?: boolean;
  hub?: boolean; known?: boolean; ask?: number; applied?: number; title?: string;
}
export interface AcqTarget { id: string; name: string; size: number; rev: number; price: number; domain: ServiceDomain; agency: string; cert: string | null }
export interface Req {
  id: string; fn: FnId; level: string; clearance: string; mode: Person['mode']; salary: number; seats: number;
  posting: 'free' | 'boards' | 'agency'; opened: number; applicants: Person[]; acc: number; title?: string;
}
export interface VehicleHold { status: 'held' | 'pending'; day: number }
export interface LogEntry { day: number; text: string; kind: string }

export interface GameState {
  version: number; seed: number;
  day: number; hour: number; energy: number; maxEnergy: number; fitness: number;
  lastWorkout?: number; streak?: number; coffeeDay?: number; coffees?: number; busy?: { label: string; until: number; from: number };
  player: { name: string; company: string; look: Look; bg: string; wosb: boolean; sdvosb: boolean; certs: string[]; eightAEnds?: number; hubMonths?: number; clearance: string; skills: Record<SkillId, number>; xp: Record<SkillId, number> };
  cash: number; ar: number; arq?: { due: number; amt: number; c?: string; m?: string }[]; days?: { d: number; in: number; out: number; end: number; r?: number }[]; rep: number; contacts: number; relations: Record<string, number>; intel: Record<string, number>; library: number; registered: boolean;
  opps: Opp[]; props: Proposal[]; reqs: Req[]; vehicles: Record<string, VehicleHold>; onramps: Record<string, number>; contracts: Contract[]; pastPerf: PastPerf[]; employees: Person[]; candidates: Person[]; acqTargets: AcqTarget[];
  office: string; achievements: Record<string, number>; log: LogEntry[];
  ledger: Txn[]; months: MonthSummary[]; debtMonths: number;
  stats: { bids: number; wins: number; losses: number; workouts: number; exceptional: number; acquisitions: number; terminations: number; hires: number; quits: number };
  scene: string; px: number; py: number; gameOver: boolean;
}
export type { WsId };
