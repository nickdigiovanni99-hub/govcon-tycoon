// Rebindable game controls. The game's handlers listen for their default keys (W, A, S, D, E...); this layer runs
// first and turns a key you chose into the default key it stands for, so every handler keeps working unchanged.
// Bindings live in localStorage 'govcon-keys' as { action: key }.

export const CONTROLS: [string, string, string][] = [
  ['up', 'Walk or drive forward', 'w'], ['left', 'Turn left', 'a'], ['down', 'Walk back or brake', 's'], ['right', 'Turn right', 'd'],
  ['use', 'Talk or use', 'e'], ['phone', 'Phone', 'h'], ['pause', 'Pause the clock', 'p'], ['gps', 'GPS', 'g'],
  ['foot', 'Get out of the car or back in', 'f'], ['map', 'Big map', 'm'], ['cam', 'Car camera', 'c'], ['run', 'Run or boost', 'Shift'],
];
const LS = 'govcon-keys';
let binds: Record<string, string> = {};
try { binds = JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch { binds = {}; }
let recording = '', onDone: (() => void) | null = null, msg: ((t: string) => void) | null = null;

const norm = (k: string) => (k.length === 1 ? k.toLowerCase() : k);
export const keyFor = (a: string) => binds[a] || (CONTROLS.find(c => c[0] === a) || ['', '', ''])[2];
export const keyLabel = (k: string) => (k === ' ' ? 'Space' : k.length === 1 ? k.toUpperCase() : k.replace(/^Arrow/, ''));
export const isRebound = (a: string) => !!binds[a];
export const recordingKey = () => recording;

/** Keys you chose, mapped to the default key they stand for. A default key that was moved elsewhere goes quiet. */
function table() {
  const map = new Map<string, string>(), quiet = new Set<string>();
  for (const [a, , d] of CONTROLS) { const b = binds[a]; if (b && norm(b) !== norm(d)) { map.set(norm(b), d); quiet.add(norm(d)); } }
  for (const k of map.keys()) quiet.delete(k);
  return { map, quiet };
}
let T = table();
const save = () => { try { localStorage.setItem(LS, JSON.stringify(binds)); } catch {} T = table(); };

export function startRecord(a: string, done: () => void, say: (t: string) => void) { recording = a; onDone = done; msg = say; done(); }
export function resetKeys() { binds = {}; recording = ''; save(); }

const typing = (t: any) => t && t.matches && t.matches('input,select,textarea,[contenteditable="true"]');
const codeOf = (k: string) => (k.length === 1 && /[a-z]/i.test(k) ? 'Key' + k.toUpperCase() : k === 'Shift' ? 'ShiftLeft' : k === ' ' ? 'Space' : k);

function onKey(e: KeyboardEvent) {
  if ((e as any).__remapped) return;
  if (recording && e.type === 'keydown') {
    e.preventDefault(); e.stopImmediatePropagation();
    const a = recording; recording = '';
    if (e.key !== 'Escape') {
      const k = e.key, used = CONTROLS.find(c => c[0] !== a && norm(keyFor(c[0])) === norm(k));
      if (used) msg && msg(`${keyLabel(k)} is already used for ${used[1].toLowerCase()}.`);
      else if (/^[1-9`/?]$/.test(k) || k === 'Tab' || k === 'Enter') msg && msg(`${keyLabel(k)} is kept for other shortcuts.`);
      else { const d = (CONTROLS.find(c => c[0] === a) as any)[2]; if (norm(k) === norm(d)) delete binds[a]; else binds[a] = k; save(); }
    }
    onDone && onDone(); return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
  const k = norm(e.key), to = T.map.get(k);
  if (to) {
    e.preventDefault(); e.stopImmediatePropagation();
    const ev: any = new KeyboardEvent(e.type, { key: to, code: codeOf(to), shiftKey: e.shiftKey || to === 'Shift', repeat: e.repeat, bubbles: true, cancelable: true });
    ev.__remapped = true; (e.target || window).dispatchEvent(ev); return;
  }
  if (T.quiet.has(k)) { e.preventDefault(); e.stopImmediatePropagation(); }
}
if (typeof window !== 'undefined') { window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKey, true); }
