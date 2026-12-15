// The simulation never touches the DOM. It emits events; the UI (or the headless harness) listens.
export type GameEvent =
  | { type: 'log'; text: string; kind?: '' | 'good' | 'bad' | 'big' }
  | { type: 'toast'; text: string; kind?: '' | 'bad' | 'trophy' }
  | { type: 'modal'; title: string; text: string; celebrate?: boolean }
  | { type: 'changed' }
  | { type: 'quirk' };
type Fn = (e: GameEvent) => void;
const subs: Fn[] = [];
export const bus = {
  on(fn: Fn) { subs.push(fn); },
  emit(e: GameEvent) { for (const f of subs) f(e); },
};
