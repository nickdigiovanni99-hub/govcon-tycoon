// @ts-nocheck
// Small helpers shared by the browser, the store and the Beacon tiers (kept apart from os-apps.ts so those
// files can register themselves with the OS without an import cycle).
import * as A from '../api';
import { UI } from './hooks';
const { G, money, moneyShort, dateLabel } = A as any;
export const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const ic = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const day = d => dateLabel(d, { month: 'short', day: 'numeric' });
export const dayY = d => dateLabel(d, { month: 'short', day: 'numeric', year: 'numeric' });
export const usd = v => money(Math.round(v));
export const short = v => moneyShort(v);
export const pct = (v: number) => `${Math.round(v * 100)}%`;
export const hrs = (h: number) => h >= 1 ? `${h}h` : `${Math.round(h * 60)} min`;
export const costLine = (e: number, h: number, extra = '') => `<small>${e ? `${e} energy · ` : ''}${hrs(h)}${extra ? ' · ' + extra : ''}</small>`;
export const initials = (n: string) => String(n).split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
export const hue = (s: string) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 360; };
export const av = (name: string, cls = '') => `<span class="oav ${cls}" style="--h:${hue(name)}">${esc(initials(name))}</span>`;
export const tile = (glyph: string, c: [string, string], cls = '') => `<span class="otile ${cls}" style="--a:${c[0]};--b:${c[1]}" aria-hidden="true">${ic(glyph)}</span>`;
/** Run a sim call that returns '' or an error string; toast the error, then refresh everything. */
export function run(r: string | void) { if (r) A.toast(r, 'bad'); UI.afterAction(); return true; }
export function injectCss(id: string, css: string) { if (!document.getElementById(id)) { const st = document.createElement('style'); st.id = id; st.textContent = css; document.head.appendChild(st); } }
export const S = () => G.S as any;
