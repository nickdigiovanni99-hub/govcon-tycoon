// The People desk: staffing moves your team proposes wait here for a one-click yes or no,
// unless you have told the team to decide on its own. Nothing here resolves by itself.
import { G, log } from './ctx';
import { staffChanged } from './derived';
const day = () => G.S.day;

export type PdLevel = 'team' | 'big' | 'all';
export type PdKind = 'promo' | 'req' | 'move' | 'offer';
export interface PdItem { id: number; k: PdKind; d: number; by: string; text: string; why: string; key: string; data: any }
interface PdState { lvl: PdLevel; q: PdItem[]; n: number; no: Record<string, number>; done: number }

export const PD_LEVELS: { id: PdLevel; name: string; what: string }[] = [
  { id: 'all', name: 'I approve everything', what: 'Promotions, new requisitions, bench moves and recruiter offers all wait for you.' },
  { id: 'big', name: 'I approve the big calls', what: 'Promotions and new requisitions wait for you. Bench moves and recruiter offers go ahead.' },
  { id: 'team', name: 'My team decides', what: 'HR and recruiting act on their own and tell you afterwards.' },
];
const NEEDS: Record<PdLevel, PdKind[]> = { all: ['promo', 'req', 'move', 'offer'], big: ['promo', 'req'], team: [] };

export function pd(): PdState {
  const S: any = G.S;
  if (!S.pd) S.pd = { lvl: 'team', q: [], n: 0, no: {}, done: 0 };
  return S.pd;
}
/** True when this kind of move has to wait for the player. */
export function pdNeeds(k: PdKind) { return NEEDS[pd().lvl].includes(k); }
export function setPdLevel(l: PdLevel) {
  const P = pd(); if (!NEEDS[l]) return 'Unknown level.';
  P.lvl = l;
  // anything no longer needing you goes ahead now
  for (const it of [...P.q]) if (!NEEDS[l].includes(it.k)) pdApprove(it.id, true);
  return '';
}
export function pdHas(key: string) { return pd().q.some(i => i.key === key); }
/** Queue a proposal. Skips duplicates and anything you turned down in the last 30 days. */
export function pdAdd(k: PdKind, key: string, by: string, text: string, why: string, data: any) {
  const P = pd();
  if (P.q.some(i => i.key === key)) return false;
  if (P.no[key] != null && day() - P.no[key] < 30) return false;
  P.q.push({ id: ++P.n, k, d: day(), by, text, why, key, data });
  if (P.q.length > 60) P.q.shift();
  return true;
}
/** Seats already proposed for a contract and function (so the plan does not ask twice). */
export function pdReqSeats(cid: string, fn: string) {
  return pd().q.filter(i => i.k === 'req' && i.data.forC === cid && i.data.fn === fn).reduce((a, i) => a + i.data.seats, 0);
}

// The real work lives in people.ts and lifecycle.ts; they register here to avoid an import cycle.
const RUN: Partial<Record<PdKind, (data: any) => string>> = {};
export function pdRunner(k: PdKind, f: (data: any) => string) { RUN[k] = f; }

export function pdApprove(id: number, quiet = false): string {
  const P = pd(), it = P.q.find(i => i.id === id); if (!it) return 'Already handled.';
  const f = RUN[it.k]; const err = f ? f(it.data) : 'Nothing to do.';
  P.q = P.q.filter(i => i.id !== id);
  if (err) { if (!quiet) log(`${it.text}: could not go ahead. ${err}`, 'bad'); return err; }
  P.done++; staffChanged();
  return '';
}
export function pdReject(id: number): string {
  const P = pd(), it = P.q.find(i => i.id === id); if (!it) return 'Already handled.';
  P.q = P.q.filter(i => i.id !== id); P.no[it.key] = day();
  for (const k of Object.keys(P.no)) if (day() - P.no[k] > 60) delete P.no[k];
  log(`You turned down: ${it.text}. ${it.by} will not raise it again for a month.`);
  return '';
}
export function pdApproveAll(): string {
  const P = pd(); let ok = 0, bad = 0;
  for (const it of [...P.q]) (pdApprove(it.id, true) ? bad++ : ok++);
  if (ok) log(`You approved ${ok} people move${ok > 1 ? 's' : ''} from the People desk.${bad ? ` ${bad} could not go ahead any more.` : ''}`, 'good');
  return ok || !bad ? '' : 'None of them could go ahead any more.';
}
/** Drop proposals that no longer make sense (the person left, the contract ended, the req closed). */
export function pdPrune() {
  const S: any = G.S, P = pd();
  P.q = P.q.filter(i => {
    if (i.data.eid && !S.employees.some((e: any) => e.id === i.data.eid)) return false;
    if (i.data.forC && !S.contracts.some((c: any) => c.id === i.data.forC && !c.terminated)) return false;
    if (i.data.cid && !S.contracts.some((c: any) => c.id === i.data.cid && !c.terminated)) return false;
    if (i.k === 'offer') { const r = S.reqs.find((r: any) => r.id === i.data.rid); if (!r || !r.applicants.some((a: any) => a.id === i.data.aid)) return false; }
    if (i.k === 'move') { const e = S.employees.find((e: any) => e.id === i.data.eid); if (!e || e.assign !== 'bench') return false; }
    return true;
  });
}
