// Seeded RNG (mulberry32). Its state lives in the save, so a game replays the same way from a save.
export class Rng {
  constructor(public state: number) {}
  next(): number {
    let t = (this.state = (this.state + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a: number, b: number) { return a + this.next() * (b - a); }
  int(a: number, b: number) { return Math.floor(this.range(a, b + 1)); }
  pick<T>(a: readonly T[]): T { return a[Math.floor(this.next() * a.length)]; }
  chance(p: number) { return this.next() < p; }
  id() { return Math.floor(this.next() * 2 ** 32).toString(36) + Math.floor(this.next() * 2 ** 16).toString(36); }
}
// Deterministic hash for cosmetic, stable-per-day things (NPC looks) that should not consume the game RNG.
export function hash01(n: number) { const x = Math.sin(n * 9301 + 49297) * 233280; return x - Math.floor(x); }
