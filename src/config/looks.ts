// Character looks (v2): MakeHuman-based bodies rendered in Blender. A look picks a body build,
// a height, an outfit (with up to three recolourable regions), shoes, a hairstyle and colours.
// The sprite sheets live in assets/people; see art/qpeople.py.
import { WARDROBE } from './wardrobe';

export interface Look {
  v: 3;
  body: string;        // one of BODIES ids
  ht: number;          // height scale, 0.9 to 1.1
  outfit: string;      // one of OUTFITS ids (each outfit is drawn for one gender)
  oc: string[];        // outfit region colours (3)
  shoe: string;        // shoe colour
  hair: string;        // one of HAIRS ids, or 'none'
  hairColor: string;
  skin: string;
  eye: string;
}

export const BODIES = [
  { id: 'm_slim', g: 'm', label: 'Slim' }, { id: 'm_avg', g: 'm', label: 'Average' }, { id: 'm_heavy', g: 'm', label: 'Heavyset' }, { id: 'm_large', g: 'm', label: 'Big' },
  { id: 'f_slim', g: 'f', label: 'Slim' }, { id: 'f_avg', g: 'f', label: 'Average' }, { id: 'f_heavy', g: 'f', label: 'Curvy' }, { id: 'f_large', g: 'f', label: 'Plus size' },
];
// Quaternius modular people (see art/qpeople.py). kind: what the wardrobe groups it under. mf: the gender it is drawn for.
export const OUTFITS: Record<string, { label: string; kind: 'business' | 'casual' | 'formal' | 'active'; mf: string; colors: string[] }> = Object.fromEntries(
  Object.entries(WARDROBE.outfits).map(([k, o]: [string, any]) => { const c = o.colors; const c5 = c['5'] || '#3a3f48', c6 = c['6'] || c5, c7 = c['7'] || c6; return [k, { label: o.label, kind: o.kind, mf: o.g, colors: [c5, c6, c7] }]; }));
export const HAIRS: Record<string, { label: string; mf: string }> = {
  ...Object.fromEntries(Object.entries(WARDROBE.hairs).map(([k, h]: [string, any]) => [k, { label: h.label, mf: h.g }])),
};
const forG = (rec: Record<string, { mf: string }>, g: string) => Object.keys(rec).filter(k => rec[k].mf.includes(g));
/** The same kind of outfit, or the first hairstyle, for the other gender (used when switching body). */
export function swapGender(L: Look, g: string): Look {
  const o = OUTFITS[L.outfit];
  const outfit = o && o.mf.includes(g) ? L.outfit : (forG(OUTFITS, g).find(k => OUTFITS[k].kind === (o?.kind || 'business')) || forG(OUTFITS, g)[0]);
  const hair = HAIRS[L.hair] && HAIRS[L.hair].mf.includes(g) ? L.hair : forG(HAIRS, g).filter(k => k !== 'none')[0];
  const oc = outfit === L.outfit ? L.oc : [L.oc[0] || OUTFITS[outfit].colors[0], ...OUTFITS[outfit].colors.slice(1)];
  return { ...L, body: g + L.body.slice(1), outfit, oc, hair };
}
export const PALETTE = {
  skin: ['#f8dcc4', '#f0c8a6', '#e2b08a', '#cf9a70', '#b97f56', '#a06a45', '#85543a', '#6d432c', '#553322', '#3f261a'],
  hairColor: ['#151313', '#2b1d14', '#47301f', '#6b4126', '#8e5a32', '#b78450', '#d8b884', '#e8d8b4', '#9a9a98', '#d9d7d2', '#8a3a22', '#7b2840', '#2f4f7a'],
  cloth: ['#1c1d22', '#2b2f36', '#4a5566', '#8a9bb0', '#1f2b44', '#2c4f84', '#3d5677', '#cfe0f0', '#11706f', '#2f5d50', '#5d7a3a', '#8a6a3a', '#b9a37c', '#5a4a36', '#6b2d3a', '#a23b3b', '#c46a3c', '#d9a441', '#7a5c9e', '#d98aa0', '#e9e6df', '#f2f1ec'],
  shoe: ['#1b1b1d', '#3b2a1e', '#6a4a2e', '#8a8f96', '#e9e6df', '#6b2d3a'],
  eye: ['#3b2a1e', '#5a3c22', '#4a6a3a', '#3d6a8a', '#7a8a96'],
};

function pickW<T>(r: () => number, items: [T, number][]): T { let t = items.reduce((a, [, w]) => a + w, 0) * r(); for (const [v, w] of items) { if ((t -= w) <= 0) return v; } return items[0][0]; }
/** A plausible random person from any 0..1 random source. */
export function makeLook(r: () => number, opts: { business?: boolean } = {}): Look {
  const g = r() < 0.5 ? 'm' : 'f';
  const build = pickW(r, [['slim', 26], ['avg', 40], ['heavy', 22], ['large', 12]]);
  const fits = (mf: string, w: number): number => mf.includes(g) ? w : 0;
  const outfits = Object.entries(OUTFITS).map(([k, o]) => [k, fits(o.mf, opts.business === false ? (o.kind === 'casual' ? 3 : 1) : o.kind === 'business' ? 4 : o.kind === 'casual' ? 1.2 : 0.3)] as [string, number]);
  const outfit = pickW(r, outfits);
  const hair = pickW(r, Object.entries(HAIRS).map(([k, h]) => [k, h.mf.includes(g) ? 1 : 0] as [string, number]));
  const pc = (a: string[]) => a[Math.floor(r() * a.length)];
  const skin = pc(PALETTE.skin);
  const age = r();
  const hc = age > 0.85 ? pc(['#9a9a98', '#d9d7d2']) : pc(PALETTE.hairColor.slice(0, 8));
  const base = OUTFITS[outfit].colors;
  const oc = base.map((c, i) => i === 0 && r() < 0.7 && OUTFITS[outfit].kind !== 'active' ? pc(PALETTE.cloth) : c);
  return { v: 3, body: `${g}_${build}`, ht: Math.round((0.92 + r() * 0.16 + (g === 'm' ? 0.02 : -0.02)) * 100) / 100, outfit, oc, shoe: base.length && OUTFITS[outfit].kind === 'active' ? '#e9e6df' : pc(PALETTE.shoe.slice(0, 3)), hair, hairColor: hc, skin, eye: pc(PALETTE.eye) };
}
// Old v1 looks (Short/Buzz/Suit/Polo...) map onto the new wardrobe; gender and build come from a stable hash.
export function upgradeLook(l: any, seed = 0.5): Look {
  if (l && l.v === 3) return l;
  if (l && l.v === 2) {
    const g = (l.body || 'm')[0], kind = ({ business: 'business', casual: 'casual', formal: 'formal', active: 'active' } as any)[(OLD_KIND as any)[l.outfit] || 'business'];
    const pool = Object.keys(OUTFITS).filter(k => OUTFITS[k].mf === g);
    const same = pool.filter(k => OUTFITS[k].kind === kind); const outfit = (same.length ? same : pool)[Math.floor((seed || 0.5) * 997) % (same.length || pool.length)];
    const hairs = Object.keys(HAIRS).filter(k => k !== 'none' && HAIRS[k].mf === g);
    const hair = hairs[Math.floor((seed || 0.5) * 7919) % hairs.length];
    const oc = [l.oc && l.oc[0] || OUTFITS[outfit].colors[0], ...OUTFITS[outfit].colors.slice(1)];
    return { ...l, v: 3, outfit, oc, hair };
  }
  let s = Math.floor((seed || 0.37) * 2147483646) + 1; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const base = makeLook(r);
  if (!l) return base;
  const fem = l.outfit === 'Dress' || l.hair === 'Long' || l.hair === 'Bun' ? true : l.hair === 'Buzz' || l.hair === 'Bald' ? false : base.body.startsWith('f');
  const g = fem ? 'f' : 'm';
  const hair = ({ Short: fem ? 'bob01' : 'short01', Buzz: 'short04', 'Side part': fem ? 'bob02' : 'short02', Long: 'long01', Bun: 'rehmanpolanski_hair_bun_brown', Curly: 'afro01', Bald: 'none' } as any)[l.hair] || base.hair;
  const outfit = ({ Suit: fem ? 'toigo_female_suit' : 'male_elegantsuit01', Blazer: fem ? 'toigo_female_double-breasted_suit' : 'toigo_male_double-breasted_suit', Polo: 'male_casualsuit06', Hoodie: fem ? 'female_casualsuit02' : 'male_casualsuit05', Dress: 'toigo_halter_dress_midi' } as any)[l.outfit] || base.outfit;
  const v2 = { ...base, v: 2, body: g + base.body.slice(1), outfit, hair, oc: [l.outfitColor || OUTFITS[base.outfit].colors[0]], hairColor: l.hairColor || base.hairColor, skin: l.skin || base.skin };
  return upgradeLook(v2, seed);
}

// v2 (MakeHuman) outfit ids by wardrobe kind, for upgrading old saves
const OLD_KIND: Record<string, string> = {
  male_elegantsuit01: 'business', 'toigo_male_double-breasted_suit': 'business', toigo_suit_with_jacket_and_bowtie: 'business', toigo_suit_with_dinner_jacket: 'formal',
  toigo_female_suit: 'business', 'toigo_female_double-breasted_suit': 'business', female_elegantsuit01: 'business', male_casualsuit03: 'business',
  male_casualsuit05: 'casual', male_casualsuit06: 'casual', male_casualsuit01: 'casual', male_casualsuit02: 'casual', male_casualsuit04: 'active',
  female_casualsuit01: 'casual', female_casualsuit02: 'casual', female_sportsuit01: 'active', toigo_halter_dress_midi: 'formal',
  toigo_dress_with_tiered_skirt: 'formal', toigo_cut_out_dress: 'formal', male_worksuit01: 'casual',
};
