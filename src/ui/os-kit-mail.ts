// @ts-nocheck
// Small shared pieces for Dispatch, Calendar and Bindery (os-mail.ts, os-calendar.ts, os-docs.ts).
import * as A from '../api';
import { UI } from './hooks';
import { jumpItems } from './desk';
import { MAIL_CSS } from './os-mail-css';
import { portrait } from './people';
const { G, dateLabel } = A as any;

export const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const ic = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const day = d => dateLabel(d, { month: 'short', day: 'numeric' });
const initials = (n: string) => String(n).split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const hue = (s: string) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 360; };
/** A face for an employee who still works here, initials for anyone else. */
export function avatar(name: string, eid = '', cls = '') {
  const e = eid ? G.S.employees.find(x => x.id === eid) : null;
  if (e) { const p = A.presenceOf(e); return `<span class="avw${/\blg\b/.test(cls) ? " avlg" : ""}"><canvas width="56" height="56" data-look="${eid}" class="av mav ${cls}"></canvas><i class="pres ${p}" title="${A.PRESENCE_TEXT[p]}"></i></span>`; }
  return `<span class="oav ${cls}" style="--h:${hue(name)}">${esc(initials(name))}</span>`;
}
export const I = {
  inbox: 'M3 13l2.5-8h13L21 13v6H3zM3 13h5l1.5 2.5h5L16 13h5', unread: 'M3.5 6.5A1.5 1.5 0 015 5h14a1.5 1.5 0 011.5 1.5v11A1.5 1.5 0 0119 19H5a1.5 1.5 0 01-1.5-1.5zM4 7l8 6 8-6', archive: 'M3 4h18v4H3zM5 8v12h14V8M10 12h4',
  team: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20a6.5 6.5 0 0113 0M16 4.6a3.5 3.5 0 010 6.8M18 14.2A6 6 0 0121.5 20', report: 'M6 3h8l5 5v13H6zM14 3v5h5M9 12h7M9 15.5h7M9 19h4', deck: 'M3 4h18v11H3zM12 15v3.5M8 21l4-2.5 4 2.5M7 11.5l3-3 2.5 2.5L17 6.5',
  cal: 'M4 6h16v14H4zM4 10h16M8 3.5v4M16 3.5v4', out: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9S14.5 18.4 12 21c-2.500-2.6-3.8-5.600-3.8-9S9.500 5.600 12 3z', clip: 'M8 12.5l6.2-6.2a3 3 0 014.3 4.200l-8 8a4.500 4.500 0 01-6.400-6.400L11 5.300',
  search: 'M10.5 4a6.5 6.5 0 104.6 11.1L20 20M10.5 4a6.5 6.5 0 010 13', check: 'M5 12.5l4.5 4.5L19 7.5', folder: 'M3 7.5A2 2 0 015 5.5h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z', doc: 'M6 3h8l5 5v13H6zM14 3v5h5',
  sheet: 'M4 4h16v16H4zM4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16', left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', clock: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7.500V12l3 2', plus: 'M12 5v14M5 12h14', x: 'M7 7l10 10M17 7L7 17', recent: 'M12 3a9 9 0 11-8.500 6M3 4v5h5M12 7.500V12l3 2',
  quill: 'M6 3h8l5 5v13H6zM14 3v5h5M9 12h7M9 15.5h7M9 19h4', down: 'M6 9l6 6 6-6',
};
export const KIND_IC = { doc: I.quill, sheet: I.sheet, slides: I.deck, pdf: I.doc, folder: I.folder };
export const KIND_APP = { doc: ['quill', 'Documents'], sheet: ['grid', 'Sheets'], slides: ['podium', 'Slides'] };
export const sideItem = (cmd: string, v: string, label: string, glyph: string, on: boolean, extra = '') => `<button class="oside-i ${on ? 'on' : ''}" data-os="${cmd}" data-v="${esc(v)}" aria-current="${on}">${glyph ? ic(glyph) : ''}<span>${label}</span>${extra}</button>`;
export const cnt = (n: number, hot = false) => n ? `<b class="ocnt ${hot ? 'hot' : ''}">${n > 99 ? '99+' : n}</b>` : '';
export const empty = (t: string, glyph = I.doc) => `<div class="oempty">${ic(glyph)}<p>${t}</p></div>`;
export function css() { if (!document.getElementById('os-css2')) { const st = document.createElement('style'); st.id = 'os-css2'; st.textContent = MAIL_CSS; document.head.appendChild(st); } }
/** Open any filed document in the app that reads it. */
export function openDoc(id: string) {
  const d = A.docById(id); if (!d) { A.toast('That file is no longer in the repository.', 'bad'); return; }
  if (d.kind === 'slides') UI.osOpen('podium', { sub: { deck: 'd:' + id, slide: 0 } });
  else if (d.kind === 'sheet') UI.osOpen('grid', { sub: { sheet: 'd:' + id, cell: 'A1' } });
  else if (d.kind === 'doc') UI.osOpen('quill', { sub: { doc: 'd:' + id } });
  else UI.osOpen('bindery', { sub: { folder: d.folder, file: id, q: '' } });
}
/** Jump to one person in Roster. */
export function openPerson(eid: string) { const e = G.S.employees.find(x => x.id === eid); if (!e) { A.toast('They no longer work here.', 'bad'); return; } const j = jumpItems().find(i => i.k === 'Person' && i.label === e.name); if (j) j.go(); }
export const fromLine = (code: string, role = '') => { const s = A.sender(code, role); return { ...s, av: avatar(s.name, s.eid || '') }; };

// Links from desk views (Roster profiles) into Dispatch, Relay, Calendar and Bindery: data-mgo="app|key|value".
if (typeof document !== 'undefined') document.addEventListener('click', ev => {
  const t = (ev.target as HTMLElement).closest?.('[data-mgo]') as HTMLElement; if (!t) return;
  const [app, k, v] = t.dataset.mgo.split('|'); ev.preventDefault(); ev.stopPropagation();
  if (k === 'meet1') UI.osOpen('cal', { sub: { nm: { grp: 'One-on-one', t: 'one', who: [v], tg: '', team: '', slot: '' }, pq: '', meet: '' } });
  else UI.osOpen(app, { sub: { [k]: v, file: '', q: '' } });
});

/** Faces in an app's side list: the shell paints only the main pane, so paint these once they are in the page. */
let sideQ = false;
export function paintSide() {
  if (sideQ || typeof requestAnimationFrame === 'undefined') return; sideQ = true;
  requestAnimationFrame(() => { sideQ = false; let by = null;
    document.querySelectorAll('.osw-side canvas[data-look]:not([data-pt])').forEach((cv: any) => { by ||= new Map(G.S.employees.map(e => [e.id, e])); const e = by.get(cv.dataset.look); cv.dataset.pt = '1'; if (e) portrait(cv, e.look); }); });
}
