// @ts-nocheck
// Spatial keyboard navigation for the desk and the phone: arrow keys move focus to the nearest control in that
// direction (cards, list rows, buttons, table rows), so a grid of cards or a table feels like a grid.
export const FOCUSABLE = 'button:not([disabled]), a[href], select:not([disabled]), input:not([disabled]), textarea, summary, [tabindex]:not([tabindex="-1"])';

function visible(n: HTMLElement) {
  if (n.closest('[hidden]')) return false;
  const r = n.getBoundingClientRect(); return r.width > 0 && r.height > 0;
}
/** Move focus from `from` toward `key` among focusable elements inside `root`. Returns true if focus moved. */
export function spatialMove(root: HTMLElement, from: HTMLElement, key: string): boolean {
  const r = from.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let best: HTMLElement = null, bs = Infinity;
  for (const n of root.querySelectorAll(FOCUSABLE) as any as HTMLElement[]) {
    if (n === from || n.contains(from) || from.contains(n) || !visible(n)) continue;
    const q = n.getBoundingClientRect(), qx = q.left + q.width / 2, qy = q.top + q.height / 2;
    // gap along the axis of travel, and how far off that axis the candidate sits
    let main: number, off: number;
    if (key === 'ArrowDown') { if (qy <= cy + 2 || q.bottom <= r.bottom) continue; main = Math.max(0, q.top - r.bottom); off = Math.max(0, q.left - r.right, r.left - q.right); }
    else if (key === 'ArrowUp') { if (qy >= cy - 2 || q.top >= r.top) continue; main = Math.max(0, r.top - q.bottom); off = Math.max(0, q.left - r.right, r.left - q.right); }
    else if (key === 'ArrowRight') { if (qx <= cx + 2 || q.right <= r.right) continue; main = Math.max(0, q.left - r.right); off = Math.max(0, q.top - r.bottom, r.top - q.bottom); }
    else if (key === 'ArrowLeft') { if (qx >= cx - 2 || q.left >= r.left) continue; main = Math.max(0, r.left - q.right); off = Math.max(0, q.top - r.bottom, r.top - q.bottom); }
    else return false;
    const align = key === 'ArrowDown' || key === 'ArrowUp' ? Math.abs(qx - cx) : Math.abs(qy - cy);
    const s = main + off * 3 + (off > 0 ? 40 : 0) + align * 0.15;
    if (s < bs) { bs = s; best = n; }
  }
  if (!best) return false;
  best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  return true;
}
/** Enter or Space on a clickable element that is not a native button. */
export function activate(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement;
  if ((e.key !== 'Enter' && e.key !== ' ') || !t || t.tagName === 'BUTTON' || t.tagName === 'A' || t.tagName === 'SUMMARY' || /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return false;
  if (t.getAttribute('role') !== 'button' && !t.dataset.act) return false;
  t.click(); return true;
}
