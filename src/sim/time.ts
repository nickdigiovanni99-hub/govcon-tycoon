import { dailyPersonal } from './life';
import { drinksCheck } from './drinks';
import { careerAct, careerWin, dailyCareer, weeklyChallenges, weeklyRecap } from './career';
import { dailySecurity } from './fcl';
import { dailyExecsAll } from './execs';
import { sched } from './schedule';
import { comfortEnergy, hasFurniture, roomKey } from './rooms';
import { nightSleep, logNight } from './sleep';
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
import { dailyReviews } from './reviews';
import { monthlyGrowth } from './growth';
import { checkAchievements } from './achievements';
import { closeWellbeingDay } from './wellbeing';
import { dailyPartners, dailyDecisions } from './partners';
import { nightAway } from './travel';
import { dailyQuirks } from './quirks';
import { dailySled } from './sled';
import { dailyChores, weeklyReport, dailySeat } from './backoffice';
import { dailyRoles } from './roles';
import { dailyReports } from './reports';
import { dailyMeetings } from './meetings';
import { pruneTalk } from './talk';
import { dailyApps } from './apps';
import { dailyWeb } from './web';
import { dailyNet } from './network';
import { dailyFounding } from './founding';
import { dailyIT } from './itops';
import { dailyHR } from './engagement';

function dailyTick() {
  if ((G.S as any).auto) (G.S as any).auto.on = false; // the founder autopilot was retired: hire people instead
  const S = G.S, E = B.energy;
  dailyFinance(S.day - 1);
  dailyBids();
  dailyCapture(); dailyFiscal(); dailyBidRules(); dailyQuirks();
  dailyPartners(); drinksCheck();
  dailyDecisions();
  dailyReqs(); dailyCrossTrain(); dailyBench(); founderHiring();
  dailySled(); dailyDelivery(); dailyRoles(); dailyApps(); dailyWeb(); dailyNet();
  dailyCareer(); dailyPersonal();
  if (S.day % 7 === 1) { weeklyRecap(); weeklyChallenges(); weeklyReport(); weeklyStaffing(); weeklyPolitics(); weeklyRapport(); }
  dailyChores();
  dailyPeople(); dailyCreds(); dailyExecsAll(); dailyIT(); dailyHR(); dailySecurity();
  dailyMeetings(); dailyReports(); pruneTalk();
  dailyAcq();
  dailyFounding(); // co-founders, exit offers, legacy (src/sim/founding.ts)
  if (S.lastWorkout == null || S.day - S.lastWorkout > E.decayAfterDays) S.fitness = Math.max(0, +(S.fitness - E.decayPerDay).toFixed(2));
  if (S.lastWorkout != null && S.day - S.lastWorkout > 1) S.streak = 0;
  updateMaxEnergy();
}
export function sleep(passedOut = false) {
  const S = G.S, T = B.time; if (S.gameOver) return;
  const burnHit = closeWellbeingDay(S.hour, passedOut), bedHour = S.hour;
  S.busy = undefined;
  nightAway();
  const sc = sched();
  S.day++; S.hour = sc.wake;
  dailyTick();
  const home = !away(), bed = !home || hasFurniture(roomKey('apartment'), 'sleep');
  const n = nightSleep(passedOut ? 26 : bedHour, sc.wake, passedOut, bed, home, (S as any).wb?.burn || 0);
  S.energy = Math.max(10, Math.min(S.maxEnergy, n.energy - burnHit + (home ? Math.round(comfortEnergy() * 0.5) : 0)));
  if (!passedOut) logNight(n.night, n.notes);
  if (!bed && !passedOut) log('No bed at home: you slept on the floor. Buy one in build mode.', 'bad');
  dailySeat(); dailyReviews();
  if (passedOut) log('You fell asleep at your desk at 2 AM. You wake up wrecked.', 'bad');
  if ((S.day - 1) % T.monthDays === 0) { monthClose(); monthlyGrowth(); }
  checkAchievements(); syncSeed(); changed();
}
