// One daily hook for the founder systems: sandbox event pacing, co-founders, exit offers and legacy.
import { G } from './ctx';
import { dailySandbox } from './setup';
import { dailyCofounders } from './cofounders';
import { dailyExit } from './exit';
import { dailyLegacy } from './legacy';
export function dailyFounding() { if (!G.S || (G.S as any).sold) return; dailySandbox(); dailyCofounders(); dailyExit(); dailyLegacy(); }
