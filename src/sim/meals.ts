// One lunch and one dinner a day. Partner lunches, customer lunches, team lunches, dinners out and dates all
// share the same two slots, so you can't have lunch with three executives in one afternoon.
import { G } from './ctx';

export type Meal = 'lunch' | 'dinner';
/** Which meal an outing or activity uses up, if any. */
export const MEAL_OF: Record<string, Meal> = { lunch: 'lunch', dinner: 'dinner', home: 'dinner', casino: 'dinner', date: 'dinner', askOut: 'dinner' };

function today() { const S = G.S as any; if (!S.meals || S.meals.d !== S.day) S.meals = { d: S.day }; return S.meals as { d: number; lunch?: string; dinner?: string }; }
/** Why you can't have this meal now ('' if you can). */
export function mealBlock(kind: string): string {
  const m = MEAL_OF[kind]; if (!m) return '';
  const w = today()[m]; return w ? `You already had ${m} today, with ${w}. One ${m} a day.` : '';
}
export function mealTake(kind: string, withWho: string) { const m = MEAL_OF[kind]; if (m) today()[m] = withWho; }
