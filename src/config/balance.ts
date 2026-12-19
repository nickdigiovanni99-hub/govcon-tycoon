// Every tunable number in the game lives here, so balancing never means hunting through logic.
import type { FnId } from './content';

export const BALANCE = {
  time: { dayStart: 7, dayEnd: 26, lateHour: 23, latePenalty: 15, passOutPenalty: 35, monthDays: 30, speeds: [0, 1, 5, 20], busyRate: 90, minPerSec: 0.5 },
  energy: { base: 100, grad: 120, endorphins: 6, coffee: 10, coffeeCost: 6, coffeeMax: 2,
    // fitness points -> extra max energy. One workout is about 1 point, more on a streak; skipping days decays it.
    curve: [[0, 0], [30, 50], [90, 150], [180, 250], [300, 350], [450, 500]] as [number, number][],
    perWorkout: 0.6, streak3: 0.2, streak14: 0.2, decayAfterDays: 2, decayPerDay: 0.3 },
  actions: {
    register: { e: 20, h: 3 }, scan: { e: 10, h: 1 }, research: { e: 8, h: 1 }, writeProp: { e: 5, h: 2 }, review: { e: 12, h: 2 }, qa: { e: 6, h: 1 },
    deliver: { e: 25, h: 4 }, rebut: { e: 15, h: 2 }, course: { e: 15, h: 2, cost: 300 }, books: { e: 8, h: 1 }, linkedin: { e: 10, h: 1 },
    workout: { e: 15, h: 1.5 }, network: { e: 15, h: 2 }, industryDay: { e: 20, h: 3 }, talk: { e: 5, h: 0.5 }, coffee: { e: 0, h: 0.5 },
    meet: { e: 15, h: 2 }, compIntel: { e: 10, h: 2 }, teamUp: { e: 5, h: 1 }, visit: { e: 12, h: 2 }, zoom: { e: 6, h: 1 }, lunch: { e: 6, h: 1.5 }, teaming: { e: 12, h: 2 }, mixer: { e: 18, h: 3 }, conference: { e: 22, h: 5 }, eat: { e: 0, h: 1 }, rfi: { e: 15, h: 3 }, solution: { e: 20, h: 3 }, interview: { e: 8, h: 1 }, vehicleProp: { e: 25, h: 4 },
  },
  // reputation gains taper off above softFrom; minGain is the smallest share of a gain that still lands near 100
  rep: { softFrom: 35, minGain: 0.05, cparsMonthlyMax: 2, bigWinShare: 0.1, minWinShare: 0.1 },
  xp: { perLevel: 30, gradMult: 2 },
  tiers: {
    micro: { name: 'Micro-purchase', effort: 40, bonus: 0, reqPP: 0, months: [1, 2], val: [3000, 10000], dueDays: [6, 12] },
    sub:   { name: 'Subcontract', effort: 70, bonus: -6, reqPP: 0, months: [12, 12], val: [60000, 400000], dueDays: [10, 20] },
    sb:    { name: 'Small business set-aside', effort: 140, bonus: -15, reqPP: 1, months: [36, 60], val: [500000, 8000000], dueDays: [18, 40] },
    socio: { name: 'Socioeconomic set-aside', effort: 140, bonus: -11, reqPP: 1, months: [60, 60], val: [500000, 15000000], dueDays: [18, 40] },
    fo:    { name: 'Full and open', effort: 300, bonus: -29, reqPP: 3, months: [60, 60], val: [10000000, 120000000], dueDays: [25, 45] },
    to:    { name: 'Task order', effort: 120, bonus: 6, reqPP: 0, months: [12, 48], val: [0, 0], dueDays: [10, 25] },
    vehicle: { name: 'Contract vehicle', effort: 200, bonus: 0, reqPP: 0, months: [0, 0], val: [0, 0], dueDays: [30, 60] },
  } as Record<string, { name: string; effort: number; bonus: number; reqPP: number; months: [number, number]; val: [number, number]; dueDays: [number, number] }>,
  // SBA size standard (average annual receipts, NAICS 541512) and life after you outgrow it
  size: { standard: 34e6, midTierPenalty: -20, midTierTop: 1.2e9, bureaucracyPerDoubling: 0.4, bureaucracyFrom: 80 },
  win: {
    localOffice: 6, noLocalSled: -6, stateCert: 6,
    fieldPivot: 4, fieldEach: -1.2, fieldMax: -10, rivalIncumbent: -9, ghost: 5, painPoints: 4, teamed: 3, keyPersonnel: 4, noKeyPersonnel: -5, kpMinValue: 5e6,
    repPivot: 20, repWeight: 0.15, ppEach: 4, ppMax: 3, ppMissing: -15, relWeight: 0.12,
    blueBird: -8, blueBirdMax: 6, captureWeight: 0.3, toPerLogAwardee: 3, soleSource: 60, hubzonePref: 5,
    qualityPivot: 50, qualityWeight: 0.25, priceAggressive: 6, pricePremium: -6, setAside: 5, noContacts: -10, contactEach: 1.5, contactMax: 8, noClearance: -25,
    coPerk: 6, incumbent: 22, intelMax: 6, min: 1, max: 90,
    vehicleApply: 45, vehicleSlotsWeight: 10, vehicleOffset: -20,
    terminationEach: 6, terminationMax: 30, recruitFtePerMonth: 2, staffingEach: 5, staffingMax: 20,
    capacityBase: 200000, capacityTtm: 0.5, capacityPerHead: 35000, capacityBasePenalty: 8, capacityLogPenalty: 10, capacityMaxPenalty: 60,
    bidRulesMaxGap: 0.06, growthFloor: 15, growthPivot: 0.2, growthEach: 16, growthMax: 40, ppSizeFloor: 250000, ppSizeRatio: 5, ppSizeEach: 4, ppSizeMax: 16,
  },
  capture: {
    meetMinRel: 10, meetBase: 4, meetPerBd: 1, meetCooldown: 8, meetRel: 2, rfiBase: 10, rfiShapeMinRel: 25,
    solutionBase: 5, solutionPerProp: 1, solutionCooldown: 7, solutionQuality: 4, researchRel: 3, researchCap: 40, industryCap: 70, researchForecast: 0.7,
    industryRel: 8, industryCapture: 10, warmOfficeRel: 30, warmForecastChance: 0.015, bdDailyCapture: 7.5, bdForecastChance: 0.75, bdRelMult: 3,
    soleSourceMinRel: 60, soleSourceMax: 4500000, eightAYears: 9, startQualityPerCapture: 0.2, sourcesDaysBeforeRfp: 40,
    forecastLead: [60, 150] as [number, number], samSourcesShare: 0.25,
  },
  proposal: { sessionPower: 10, staffPower: 2, skillMult: 0.1, capturePerk: 1.4, qualityBase: 35, qualityPerSkill: 6, qualityNoise: 8, libraryMax: 20, startQuality: 30 },
  pricing: { aggressive: 0.97, balanced: 1, premium: 1.04 },
  delivery: { billPerFte: 235000, internCredit: 0.5, fteDays: 20, offFunctionCredit: 0.5, altFunctionCredit: 0.85, crossTrainCost: 6000, crossTrainDays: 45, founderDaysPerSession: 0.5, founderMaxDays: 24, engineerPerk: 2 },
  cpars: { base: 1, coverage: 3, understaffedFrom: 0.9, understaffed: 5, skillPivot: 4, skillWeight: 0.25, contractsWeight: 0.3, pmBonus: 0.3, goodRep: 1, badRep: -2, terminationRep: -8, reprocurementMonths: 2, terminationRel: -25 },
  people: {
    fringe: 0.31, otherOverheadPerHead: 260, placementFee: 0.2, placementFeeWithRecruiter: 0.05,
    clearancePremium: { None: 1, Secret: 1.1, TS: 1.18, 'TS/SCI': 1.25 } as Record<string, number>,
    moraleBase: 68, moraleHr: 5, moraleBigOffice: 4, moraleNoOps: -12, moraleBench: -6, moraleWrongMode: -6, moraleDrift: 0.04,
    reqBaseRate: 0.35, reqSalaryExp: 4, reqRepDiv: 40, reqRecruiter: 1.4, reqRecruiterMax: 5, reqBoards: 1.8, reqAgency: 3, reqBoardsMonthly: 400, reqAgencyFee: 0.2, agencyBase: 6, agencyShare: 1, reqsPerRecruiter: 14, onboardFounder: 5, onboardRecruiter: 10, onboardHr: 7,
    reqClearance: { None: 1, Secret: 0.35, TS: 0.22, 'TS/SCI': 0.15 } as Record<string, number>, applicantDays: 14, applicantsMax: 30, screenDays: 2, hubShare: 0.3,
    reqLevel: { intern: 1.5, junior: 1.2, mid: 1, senior: 0.7, manager: 0.5, director: 0.35, vp: 0.27, svp: 0.2, c: 0.12 } as Record<string, number>,
    quitBelow: 30, quitChance: 0.03, severanceWeeks: 2, candidatesBase: 8, candidatesPerRecruiter: 3, candidatesMax: 16,
  },
  finance: {
    subMarkup: 0.03, // the prime keeps 3% of a teaming partner's workshare billing
    baseMonthlyOverhead: 450, gaRevenueShare: 0.01, samUpkeep: 50, creditBase: 50000, creditAr: 0.8, creditTtm: 0.1, creditInterestMonthly: 0.01,
    monthsOverLimitToFail: 3, receivableLagMonths: 1, paymentDays: 30, financeWsDiscount: 0.02, financeWsMax: 0.08, financePerk: 0.04,
  },
  acquisitions: { unlockTtm: 2000000, maxTargets: 4, spawnChance: 0.1, multMin: 0.6, multMax: 1.5, financePerk: 0.85, cfoPerk: 0.9 },
};

export interface LevelDef { id: string; name: string; min: number; max: number; out: number; rep: number; skill: [number, number] }
export const LEVELS: LevelDef[] = [
  { id: 'intern',   name: 'Intern',    min: 40000,  max: 40000,  out: 0.35, rep: 0,  skill: [1, 2] },
  { id: 'junior',   name: 'Junior',    min: 65000,  max: 85000,  out: 0.7,  rep: 0,  skill: [2, 4] },
  { id: 'mid',      name: 'Mid-level', min: 85000,  max: 115000, out: 1.0,  rep: 0,  skill: [3, 6] },
  { id: 'senior',   name: 'Senior',    min: 115000, max: 150000, out: 1.4,  rep: 10, skill: [5, 8] },
  { id: 'manager',  name: 'Manager',   min: 135000, max: 175000, out: 1.7,  rep: 20, skill: [5, 8] },
  { id: 'director', name: 'Director',  min: 165000, max: 220000, out: 2.1,  rep: 35, skill: [6, 9] },
  { id: 'vp',       name: 'Vice President', min: 195000, max: 265000, out: 2.35, rep: 45, skill: [7, 9] },
  { id: 'svp',      name: 'Senior VP', min: 230000, max: 320000, out: 2.6,  rep: 55, skill: [7, 10] },
  { id: 'c',        name: 'C-suite',   min: 280000, max: 450000, out: 3.0,  rep: 70, skill: [8, 10] },
];
export const FN_PAY_MULT: Record<FnId, number> = {
  swe: 1.15, cyber: 1.15, data: 1.15, pm: 1.05, ba: 0.95, itops: 0.95, bd: 1.10, prop: 0.95,
  contracts: 1.00, fin: 1.00, hr: 0.90, recruit: 0.85, legal: 1.25, mkt: 0.90, fso: 0.90, admin: 0.75,
};

export interface OfficeDef { id: string; name: string; rent: number; seats: number; desc: string; /** bought outright instead of leased: the purchase price (rent is then the building's monthly running cost) */ price?: number }
export const OFFICES: OfficeDef[] = [
  { id: 'home',  name: 'Home office',           rent: 0,      seats: 0,   desc: 'Your kitchen table. Only remote hires.' },
  { id: 'cowork',name: 'Coworking hot desks',   rent: 2700,   seats: 6,   desc: 'Six hot desks and a bookable meeting room.' },
  { id: 'suite', name: 'Small office suite',    rent: 9000,   seats: 15,  desc: 'Your own door, private offices and a conference room.' },
  { id: 'floor', name: 'Corporate floor',       rent: 38000,  seats: 60,  desc: 'A full floor with a break room and training room.' },
  { id: 'hq',    name: 'Headquarters building', rent: 160000, seats: 250, desc: 'Your name on the building. Executive suite and SCIF.' },
  { id: 'penthouse', name: 'Penthouse headquarters', rent: 240000, seats: 1200, price: 100000000, desc: 'The whole top floor of a downtown tower, ten times the size of headquarters: floor-to-ceiling glass on two sides, a walnut executive row, glass offices round the core, a conference suite, café and lounge. You buy it outright.' },
];
