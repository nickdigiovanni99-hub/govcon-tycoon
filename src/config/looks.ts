// Character looks (v2): MakeHuman-based bodies rendered in Blender. A look picks a body build,
// a height, an outfit (with up to three recolourable regions), shoes, a hairstyle and colours.
// The sprite sheets live in assets/people; see art/people.py.

export interface Look {
  v: 2;
  body: string;        // one of BODIES ids
  ht: number;          // height scale, 0.9 to 1.1
  outfit: string;      // one of OUTFITS ids
  oc: string[];        // outfit region colours (1 to 3)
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
// kind: what the wardrobe groups it under. mf: who it is drawn for at random (anyone can wear anything).
export const OUTFITS: Record<string, { label: string; kind: 'business' | 'casual' | 'formal' | 'active'; mf: string; colors: string[] }> = {
  male_elegantsuit01: { label: 'Classic suit', kind: 'business', mf: 'm', colors: ['#292929'] },
  'toigo_male_double-breasted_suit': { label: 'Double-breasted suit', kind: 'business', mf: 'm', colors: ['#34364d',  '#c7d9bf'] },
  toigo_suit_with_jacket_and_bowtie: { label: 'Bow tie suit', kind: 'formal', mf: 'm', colors: ['#3e3f41',  '#bfc2ca',  '#63597d'] },
  toigo_suit_with_dinner_jacket: { label: 'Dinner jacket', kind: 'formal', mf: 'm', colors: ['#262729',  '#eeedeb',  '#b69a38'] },
  toigo_female_suit: { label: 'Skirt suit', kind: 'business', mf: 'f', colors: ['#333333',  '#f2ebdd',  '#000000'] },
  'toigo_female_double-breasted_suit': { label: 'Pantsuit', kind: 'business', mf: 'f', colors: ['#474249',  '#d4d4d4'] },
  female_elegantsuit01: { label: 'Blouse and slacks', kind: 'business', mf: 'f', colors: ['#444843',  '#261b1c',  '#63343f'] },
  male_casualsuit03: { label: 'Button-down and chinos', kind: 'business', mf: 'm', colors: ['#3f5f7b',  '#271b1d',  '#613640'] },
  male_casualsuit05: { label: 'Sweater and jeans', kind: 'casual', mf: 'm', colors: ['#3f423d',  '#3a5a78',  '#5f798d'] },
  male_casualsuit06: { label: 'Polo and jeans', kind: 'casual', mf: 'm', colors: ['#cfcfcf',  '#3a5a78',  '#60798d'] },
  male_casualsuit01: { label: 'Henley and jeans', kind: 'casual', mf: 'm', colors: ['#40495e'] },
  male_casualsuit02: { label: 'Tee and jeans', kind: 'casual', mf: 'mf', colors: ['#41607b',  '#2d558c'] },
  male_casualsuit04: { label: 'Tank and jeans', kind: 'active', mf: 'm', colors: ['#41607b',  '#2c558b'] },
  female_casualsuit01: { label: 'Casual top and jeans', kind: 'casual', mf: 'f', colors: ['#2c558b',  '#42617b'] },
  female_casualsuit02: { label: 'Cardigan and jeans', kind: 'casual', mf: 'f', colors: ['#2d558b',  '#617195'] },
  female_sportsuit01: { label: 'Gym wear', kind: 'active', mf: 'mf', colors: ['#333333',  '#2d568e',  '#ce8d8b'] },
  toigo_halter_dress_midi: { label: 'Halter dress', kind: 'formal', mf: 'f', colors: ['#5d1623'] },
  toigo_dress_with_tiered_skirt: { label: 'Tiered dress', kind: 'casual', mf: 'f', colors: ['#d8aab3',  '#cdcfc8',  '#bacb98'] },
  toigo_cut_out_dress: { label: 'Cocktail dress', kind: 'formal', mf: 'f', colors: ['#4d2e18',  '#6a5541',  '#97856c'] },
  male_worksuit01: { label: 'Work overalls', kind: 'casual', mf: 'm', colors: ['#6491ce',  '#ffffff',  '#1c1b21'] },
};
export const HAIRS: Record<string, { label: string; mf: string }> = {
  none: { label: 'Bald', mf: 'm' }, short01: { label: 'Crew cut', mf: 'm' }, short02: { label: 'Side part', mf: 'm' }, short03: { label: 'Textured', mf: 'mf' },
  short04: { label: 'Buzz', mf: 'm' }, afro01: { label: 'Afro', mf: 'mf' }, bob01: { label: 'Bob', mf: 'f' }, bob02: { label: 'Long bob', mf: 'f' },
  long01: { label: 'Long', mf: 'f' }, ponytail01: { label: 'Ponytail', mf: 'f' }, braid01: { label: 'Braid', mf: 'f' }, rehmanpolanski_hair_bun_brown: { label: 'Bun', mf: 'f' },
  toigo_blunt_bob_with_bangs: { label: 'Bangs', mf: 'f' }, toigo_curled_under_bob: { label: 'Curled bob', mf: 'f' }, culturalibre_hair_01: { label: 'Waves', mf: 'f' },
  culturalibre_hair_02: { label: 'Cropped', mf: 'mf' }, elvs_reverse_french_braid_bun: { label: 'Braided bun', mf: 'f' },
};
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
  const fits = (mf: string, w: number): number => mf.includes(g) ? w : w * 0.06;
  const outfits = Object.entries(OUTFITS).map(([k, o]) => [k, fits(o.mf, opts.business === false ? (o.kind === 'casual' ? 3 : 1) : o.kind === 'business' ? 4 : o.kind === 'casual' ? 1.2 : 0.3)] as [string, number]);
  const outfit = pickW(r, outfits);
  const hair = pickW(r, Object.entries(HAIRS).map(([k, h]) => [k, h.mf.includes(g) ? 1 : 0.05] as [string, number]));
  const pc = (a: string[]) => a[Math.floor(r() * a.length)];
  const skin = pc(PALETTE.skin);
  const age = r();
  const hc = age > 0.85 ? pc(['#9a9a98', '#d9d7d2']) : pc(PALETTE.hairColor.slice(0, 8));
  const base = OUTFITS[outfit].colors;
  const oc = base.map((c, i) => i === 0 && r() < 0.7 ? pc(PALETTE.cloth) : c);
  return { v: 2, body: `${g}_${build}`, ht: Math.round((0.92 + r() * 0.16 + (g === 'm' ? 0.02 : -0.02)) * 100) / 100, outfit, oc, shoe: base.length && OUTFITS[outfit].kind === 'active' ? '#e9e6df' : pc(PALETTE.shoe.slice(0, 3)), hair, hairColor: hc, skin, eye: pc(PALETTE.eye) };
}
// Old v1 looks (Short/Buzz/Suit/Polo...) map onto the new wardrobe; gender and build come from a stable hash.
export function upgradeLook(l: any, seed = 0.5): Look {
  if (l && l.v === 2) return l;
  let s = Math.floor((seed || 0.37) * 2147483646) + 1; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const base = makeLook(r);
  if (!l) return base;
  const fem = l.outfit === 'Dress' || l.hair === 'Long' || l.hair === 'Bun' ? true : l.hair === 'Buzz' || l.hair === 'Bald' ? false : base.body.startsWith('f');
  const g = fem ? 'f' : 'm';
  const hair = ({ Short: fem ? 'bob01' : 'short01', Buzz: 'short04', 'Side part': fem ? 'bob02' : 'short02', Long: 'long01', Bun: 'rehmanpolanski_hair_bun_brown', Curly: 'afro01', Bald: 'none' } as any)[l.hair] || base.hair;
  const outfit = ({ Suit: fem ? 'toigo_female_suit' : 'male_elegantsuit01', Blazer: fem ? 'toigo_female_double-breasted_suit' : 'toigo_male_double-breasted_suit', Polo: 'male_casualsuit06', Hoodie: fem ? 'female_casualsuit02' : 'male_casualsuit05', Dress: 'toigo_halter_dress_midi' } as any)[l.outfit] || base.outfit;
  const oc = [...OUTFITS[outfit].colors]; if (l.outfitColor) oc[0] = l.outfitColor;
  return { ...base, body: g + base.body.slice(1), outfit, oc, hair, hairColor: l.hairColor || base.hairColor, skin: l.skin || base.skin };
}
