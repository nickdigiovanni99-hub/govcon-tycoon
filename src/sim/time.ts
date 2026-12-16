import { sched } from './schedule';
import { comfortEnergy, hasFurniture, roomKey } from './rooms';
import { away } from './travel';
import { dailyBidRules } from './bids';
import { dailyDelivery } from './delivery';
import { dailyCreds } from './credentials';
import { weeklyPolitics } from './politics';
import { weeklyRapport } from './hosting';
import { G, syncSeed, changed, log } from './ctx';
import { BALANCE as B } from '../config/balance';
import { dailyBids } from './bids';
import { dailyPeople, dailyReqs, weeklyStaffing, dailyCrossTrain, dailyBench, founderHiring } from './people';
import { dailyCapture, dailyFiscal } from './capture';
import { updateMaxEnergy } from './actions';
import { dailyAcq } from './office';
import { monthClose, dailyFinance } from './finance';
import { checkAchievements } from './achievements';
import { closeWellbeingDay } from './wellbeing';
import { dailyPartners, dailyDecisions } from './partners';
import { nightAway } from './travel';
import { dailyQuirks } from './quirks';
import { dailySled } from './sled';
import { dailyChores, weeklyReport, dailySeat } from './backoffice';

function dailyTick() {
  if ((G.S as any).auto) (G.S as any).auto.on = false; // the founder autopilot was retired: hire people instead
  const S = G.S, E = B.energy;
  dailyFinance(S.day - 1);
  dailyBids();
  dailyCapture(); dailyFiscal(); dailyBidRules(); dailyQuirks();
  dailyPartners();
  dailyDecisions();
  dailyReqs(); dailyCrossTrain(); dailyBench(); founderHiring();
  dailySled(); dailyDelivery();
  if (S.day % 7 === 1) { weeklyReport(); weeklyStaffing(); weeklyPolitics(); weeklyRapport(); }
  dailyChores();
  dailyPeople(); dailyCreds();
  dailyAcq();
  if (S.lastWorkout == null || S.day - S.lastWorkout > E.decayAfterDays) S.fitness = Math.max(0, +(S.fitness - E.decayPerDay).toFixed(2));
  if (S.lastWorkout != null && S.day - S.lastWorkout > 1) S.streak = 0;
  updateMaxEnergy();
}
export function sleep(passedOut = false) {
  const S = G.S, T = B.time; if (S.gameOver) return;
  const late = S.hour > T.lateHour, burnHit = closeWellbeingDay(S.hour, passedOut);
  S.busy = undefined;
  nightAway();
  const sc = sched(), slept = passedOut ? 5 : Math.min(12, 24 + sc.wake - S.hour), short = Math.max(0, 7 - slept);
  S.day++; S.hour = sc.wake;
  dailyTick();
  const home = !away(), bed = !home || hasFurniture(roomKey('apartment'), 'sleep');
  S.energy = Math.max(10, S.maxEnergy - (passedOut ? T.passOutPenalty : late ? T.latePenalty : 0) - burnHit + (home ? comfortEnergy() : 0) - (bed ? 0 : 15));
  if (short > 0 && !passedOut) { S.energy = Math.max(10, S.energy - Math.round(short * 6)); log(`Only ${slept.toFixed(1)} hours of sleep. You start the day ${Math.round(short * 6)} energy down.`, 'bad'); }
  if (!bed && !passedOut) log('No bed at home: you slept on the floor. Buy one in build mode.', 'bad');
  dailySeat();
  if (passedOut) log('You fell asleep at your desk at 2 AM. You wake up wrecked.', 'bad');
  if ((S.day - 1) % T.monthDays === 0) monthClose();
  checkAchievements(); syncSeed(); changed();
}
