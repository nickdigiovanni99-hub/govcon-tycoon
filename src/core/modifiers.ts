// Explainable numbers: every important stat is built from named parts the player can inspect.
export interface Part { label: string; value: number; kind: 'add' | 'mul' }
export class Breakdown {
  parts: Part[] = [];
  constructor(public label: string) {}
  add(label: string, value: number) { if (value && isFinite(value)) this.parts.push({ label, value, kind: 'add' }); return this; }
  mul(label: string, factor: number) { if (factor !== 1 && isFinite(factor)) this.parts.push({ label, value: factor, kind: 'mul' }); return this; }
  raw() { let v = 0; for (const p of this.parts) if (p.kind === 'add') v += p.value; for (const p of this.parts) if (p.kind === 'mul') v *= p.value; return v; }
  clamped(min: number, max: number) { return Math.max(min, Math.min(max, this.raw())); }
}
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
