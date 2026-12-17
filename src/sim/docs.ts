// The document repository behind Bindery. Documents are small records: a folder, a name, a kind, a day and a
// compact body (numbers and short strings). The text is rendered when someone opens the file, never stored.
// - fileDoc() stores a document; the same key replaces the earlier one.
// - Some folders are virtual: weekly reports, a person's offer letter, a contract's delivery statistics. Their
//   documents are built on demand by a provider (see provide()) from state the sim already keeps.
import { G } from './ctx';

export type DocKind = 'doc' | 'sheet' | 'slides' | 'pdf';
export interface Doc { id: string; folder: string; name: string; kind: DocKind; day: number; from?: string; body: any; tag?: string; key?: string }
export interface FolderDef { id: string; name: string; parent: string; what?: string }

/** The fixed top of the tree. Contracts, people and weeks get their own subfolders (see subfolders()). */
export const FOLDERS: FolderDef[] = [
  { id: 'co', name: 'Company', parent: '', what: 'Capability statement, company overview and business reviews' },
  { id: 'people', name: 'People', parent: '', what: 'A folder per employee: offer letter, onboarding paperwork, weekly reports' },
  { id: 'wr', name: 'Weekly reports', parent: '', what: 'What every employee did each week, filed every Friday' },
  { id: 'del', name: 'Deliverables', parent: '', what: 'Decks, packs and sheets your staff send you' },
  { id: 'del/bd', name: 'Capture and BD', parent: 'del', what: 'Pipeline decks' },
  { id: 'del/hr', name: 'HR', parent: 'del', what: 'HR stats packs' },
  { id: 'del/recruit', name: 'Recruiting', parent: 'del', what: 'Hiring funnels' },
  { id: 'del/contracts', name: 'Contracts', parent: 'del', what: 'Contract status sheets' },
  { id: 'del/finance', name: 'Finance', parent: 'del', what: 'Monthly close' },
  { id: 'del/delivery', name: 'Delivery', parent: 'del', what: 'Program status decks' },
  { id: 'ctr', name: 'Contracts', parent: '', what: 'A folder per contract: award, modifications, CPARS, delivery statistics, customer kudos' },
  { id: 'part', name: 'Partners', parent: '', what: 'Teaming agreements' },
  { id: 'pp', name: 'Past performance', parent: '', what: 'CPARS and finished contracts you can cite' },
  { id: 'fin', name: 'Finance', parent: '', what: 'Statements, rates and monthly closes' },
  { id: 'cert', name: 'Certifications', parent: '', what: 'Set-aside status and registrations' },
  { id: 'props', name: 'Proposals', parent: '', what: 'Drafts, submissions and results' },
  { id: 'in', name: 'Unfiled', parent: '', what: 'Attachments filed without a better home' },
];

interface Store { n: number; list: Doc[] }
function store(): Store { const S = G.S as any; return (S.docs ||= { n: 0, list: [] }); }
/** Most stored documents a folder keeps; the oldest go first. Deliverables come weekly or monthly, so this is over a year. */
const PER_FOLDER = 16, TOTAL = 700;

/** File a document. Returns its id. A document filed with the same key replaces the earlier one. */
export function fileDoc(d: { folder: string; name: string; kind: DocKind; day: number; from?: string; body: any; tag?: string; key?: string }): string {
  const st = store();
  if (d.key) { const old = st.list.find(x => x.key === d.key); if (old) { Object.assign(old, d); ver++; return old.id; } }
  const doc: Doc = { id: 'd' + (++st.n).toString(36), ...d };
  if (doc.from == null) delete doc.from; if (doc.tag == null) delete doc.tag; if (doc.key == null) delete doc.key;
  st.list.push(doc); ver++;
  const same = st.list.filter(x => x.folder === d.folder);
  if (same.length > PER_FOLDER) { const drop = new Set(same.slice(0, same.length - PER_FOLDER).map(x => x.id)); st.list = st.list.filter(x => !drop.has(x.id)); }
  if (st.list.length > TOTAL) st.list.splice(0, st.list.length - TOTAL);
  return doc.id;
}
export function removeDoc(id: string) { const st = store(); st.list = st.list.filter(x => x.id !== id); ver++; }
let ver = 0;
/** Changes whenever a stored document is added, replaced or removed. For UI caches. */
export const docsVersion = () => ver + ':' + store().list.length;

// ---------- virtual folders ----------
export interface Provider { folders?: (parent: string) => FolderDef[]; list?: (folder: string) => Doc[]; get?: (id: string) => Doc | null; name?: (folder: string) => string | null }
const providers: Provider[] = [];
export function provide(p: Provider) { providers.push(p); }

/** Documents in a folder, newest first: stored ones plus whatever the sim keeps for that folder. */
export function docsIn(folder: string): Doc[] {
  const out = store().list.filter(x => x.folder === folder);
  for (const p of providers) if (p.list) { const v = p.list(folder); if (v && v.length) out.push(...v); }
  return out.sort((a, b) => b.day - a.day);
}
export function docById(id: string): Doc | null {
  const d = store().list.find(x => x.id === id); if (d) return d;
  for (const p of providers) if (p.get) { const v = p.get(id); if (v) return v; }
  return null;
}
/** Child folders: the fixed ones, then one per contract, person or week. */
export function subfolders(parent: string): FolderDef[] {
  const out = FOLDERS.filter(f => f.parent === parent);
  for (const p of providers) if (p.folders) out.push(...p.folders(parent));
  return out;
}
export function folderName(id: string): string {
  const f = FOLDERS.find(x => x.id === id); if (f) return f.name;
  for (const p of providers) if (p.name) { const n = p.name(id); if (n) return n; }
  return id;
}
export const folderParent = (id: string) => { const f = FOLDERS.find(x => x.id === id); return f ? f.parent : id.includes('/') ? id.slice(0, id.lastIndexOf('/')) : ''; };
/** "Bindery > Contracts > Title" for a folder id. */
export function folderPath(id: string): string { const parts: string[] = []; for (let f = id; f; f = folderParent(f)) parts.unshift(folderName(f)); return parts.join(' > '); }
/** Stored documents, newest first, for "Recent" and search. */
export function recentDocs(n = 30): Doc[] { return store().list.slice(-n).reverse(); }
export function searchDocs(q: string, n = 60): Doc[] { q = q.toLowerCase(); const out: Doc[] = []; const l = store().list; for (let i = l.length - 1; i >= 0 && out.length < n; i--) if (l[i].name.toLowerCase().includes(q) || folderName(l[i].folder).toLowerCase().includes(q)) out.push(l[i]); return out; }
