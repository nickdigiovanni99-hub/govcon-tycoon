"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // src/api.ts
  var api_exports = {};
  __export(api_exports, {
    ACCOUNT_NAMES: () => ACCOUNT_NAMES,
    ACHIEVEMENTS: () => ACHIEVEMENTS,
    ACTIONS: () => ACTIONS,
    ACTION_LABELS: () => ACTION_LABELS,
    ADJACENT: () => ADJACENT,
    AGENCIES: () => AGENCIES,
    ALL_CITIES: () => ALL_CITIES,
    AMENITIES: () => AMENITIES,
    AUTO_DEFAULT: () => AUTO_DEFAULT,
    BACKGROUNDS: () => BACKGROUNDS,
    BALANCE: () => BALANCE,
    BLOCKS: () => BLOCKS,
    BODIES: () => BODIES,
    BRANCH: () => BRANCH,
    BUYERS: () => BUYERS,
    Breakdown: () => Breakdown,
    CAPS: () => CAPS,
    CAP_BRANCHES: () => CAP_BRANCHES,
    CAR_COLORS: () => CAR_COLORS,
    CAR_MODELS: () => CAR_MODELS,
    CERTS: () => CERTS,
    CITIES: () => CITIES,
    CITY_IDS: () => CITY_IDS,
    COMPANY_PREFIX: () => COMPANY_PREFIX,
    COMPANY_SUFFIX: () => COMPANY_SUFFIX,
    CPARS: () => CPARS,
    CREDS: () => CREDS,
    DEPARTMENTS: () => DEPARTMENTS,
    DOWN: () => DOWN,
    DRESS: () => DRESS,
    EVAL_NAME: () => EVAL_NAME,
    FIRST: () => FIRST,
    FN_IDS: () => FN_IDS,
    FN_PAY_MULT: () => FN_PAY_MULT,
    FUNCTIONS: () => FUNCTIONS,
    G: () => G,
    GAME_START: () => GAME_START,
    GOALS: () => GOALS,
    GRID: () => GRID,
    HAIRS: () => HAIRS,
    INTEL_FACTS: () => INTEL_FACTS,
    LADDERS: () => LADDERS,
    LAST: () => LAST,
    LEVELS: () => LEVELS,
    LEVEL_IDS: () => LEVEL_IDS,
    LOAN_TYPES: () => LOAN_TYPES,
    LOOK: () => LOOK,
    MAP: () => MAP,
    MEGAS: () => MEGAS,
    MICRO_TASKS: () => MICRO_TASKS,
    MINIGAMES: () => MINIGAMES,
    NAICS: () => NAICS,
    OFFICES: () => OFFICES,
    OUTFITS: () => OUTFITS,
    PALETTE: () => PALETTE,
    PARTNER_OUTINGS: () => PARTNER_OUTINGS,
    PEEVES: () => PEEVES,
    PERKS: () => PERKS,
    PLACES: () => PLACES,
    POSITIONS: () => POSITIONS,
    PRIMES: () => PRIMES,
    PRIME_PROFILES: () => PRIME_PROFILES,
    PROP_TYPES: () => PROP_TYPES,
    RATE: () => RATE,
    REVIEWS: () => REVIEWS,
    RIVALS: () => RIVALS,
    RIVER: () => RIVER,
    Rng: () => Rng,
    SAVE_KEY: () => SAVE_KEY,
    SELL_FEE: () => SELL_FEE,
    SERVICES: () => SERVICES,
    SKILL_NAMES: () => SKILL_NAMES,
    STATES: () => STATES,
    STATE_IDS: () => STATE_IDS,
    TERM_MONTHS: () => TERM_MONTHS,
    TIERS: () => TIERS,
    TRAITS: () => TRAITS,
    TRIP_COST: () => TRIP_COST,
    TRIP_LABEL: () => TRIP_LABEL,
    VEHICLES: () => VEHICLES,
    WARDROBE: () => WARDROBE,
    WORKSTREAMS: () => WORKSTREAMS,
    acceptChance: () => acceptChance,
    acquire: () => acquire,
    activeBuffs: () => activeBuffs,
    addPrel: () => addPrel,
    addPropWork: () => addPropWork,
    addRel: () => addRel,
    advance: () => advance,
    agency: () => agency,
    agencyRel: () => agencyRel,
    altOf: () => altOf,
    amenity: () => amenity,
    amenityBlock: () => amenityBlock,
    amenityList: () => amenityList,
    amenityUpkeep: () => amenityUpkeep,
    answerQuirk: () => answerQuirk,
    applyForVehicle: () => applyForVehicle,
    applyStateCert: () => applyStateCert,
    askQuestions: () => askQuestions,
    attention: () => attention,
    autopilot: () => autopilot,
    autopilotTick: () => autopilotTick,
    away: () => away,
    badgeFor: () => badgeFor,
    baseEnergy: () => baseEnergy,
    bidRules: () => bidRules,
    bonus: () => bonus,
    bonusEveryone: () => bonusEveryone,
    branchCost: () => branchCost,
    branchList: () => branchList,
    branchRent: () => branchRent,
    branchSeats: () => branchSeats,
    buffActive: () => buffActive,
    buildCap: () => buildCap,
    bureaucracy: () => bureaucracy,
    burn: () => burn,
    bus: () => bus,
    busyToday: () => busyToday,
    buyAmenity: () => buyAmenity,
    buyCondo: () => buyCondo,
    buyProperty: () => buyProperty,
    buyer: () => buyer,
    canBid: () => canBid,
    capBlock: () => capBlock,
    capPoints: () => capPoints,
    capPointsEarned: () => capPointsEarned,
    capSources: () => capSources,
    capacity: () => capacity,
    casinoSettle: () => casinoSettle,
    cents: () => cents,
    cevents: () => cevents,
    changed: () => changed,
    checkAchievements: () => checkAchievements,
    checkGoals: () => checkGoals,
    chooseTier: () => chooseTier,
    cityOf: () => cityOf,
    clamp: () => clamp,
    clearAmenities: () => clearAmenities,
    clockLabel: () => clockLabel,
    closeBranch: () => closeBranch,
    closeDay: () => closeDay,
    closeReq: () => closeReq,
    clubUntil: () => clubUntil,
    compact: () => compact,
    complianceRisk: () => complianceRisk,
    condoValue: () => condoValue,
    counterIssue: () => counterIssue,
    coverage: () => coverage,
    cparsBreakdown: () => cparsBreakdown,
    credBlocker: () => credBlocker,
    credEffects: () => credEffects,
    credStatus: () => credStatus,
    creditLimit: () => creditLimit,
    crossTrain: () => crossTrain,
    curCity: () => curCity,
    dailyAcq: () => dailyAcq,
    dailyBench: () => dailyBench,
    dailyBidRules: () => dailyBidRules,
    dailyBids: () => dailyBids,
    dailyCapture: () => dailyCapture,
    dailyCreds: () => dailyCreds,
    dailyCrossTrain: () => dailyCrossTrain,
    dailyDecisions: () => dailyDecisions,
    dailyFinance: () => dailyFinance,
    dailyFiscal: () => dailyFiscal,
    dailyPartners: () => dailyPartners,
    dailyPeople: () => dailyPeople,
    dailyQuirks: () => dailyQuirks,
    dailyReqs: () => dailyReqs,
    dailySled: () => dailySled,
    dateLabel: () => dateLabel,
    decide: () => decide,
    defaultTitle: () => defaultTitle,
    delegates: () => delegates,
    deleteSlot: () => deleteSlot,
    doAction: () => doAction,
    dressCode: () => dressCode,
    dressMeetMult: () => dressMeetMult,
    dressMorale: () => dressMorale,
    dropProp: () => dropProp,
    eligibleSetAside: () => eligibleSetAside,
    equity: () => equity,
    evalOf: () => evalOf,
    evalVisible: () => evalVisible,
    execLookSeed: () => execLookSeed,
    exitReasons: () => exitReasons,
    extraStaff: () => extraStaff,
    factorInvoices: () => factorInvoices,
    factorQuote: () => factorQuote,
    field: () => field,
    fieldSkill: () => fieldSkill,
    fieldableFor: () => fieldableFor,
    finishMinigame: () => finishMinigame,
    fire: () => fire,
    fitnessBonus: () => fitnessBonus,
    fly: () => fly,
    fnCredit: () => fnCredit,
    founderHiring: () => founderHiring,
    fun: () => fun,
    gainXP: () => gainXP,
    gameDate: () => gameDate,
    genAcqTarget: () => genAcqTarget,
    genCandidate: () => genCandidate,
    genOpp: () => genOpp,
    genVehicleOpp: () => genVehicleOpp,
    goalsDone: () => goalsDone,
    goalsLeft: () => goalsLeft,
    hasAmenity: () => hasAmenity,
    hasBranch: () => hasBranch,
    hasCap: () => hasCap,
    hasCert: () => hasCert,
    hasCred: () => hasCred,
    hasInvite: () => hasInvite,
    hasPerk: () => hasPerk,
    hasSave: () => hasSave,
    hash01: () => hash01,
    hire: () => hire,
    hireFee: () => hireFee,
    hiringBandwidth: () => hiringBandwidth,
    hiringLoad: () => hiringLoad,
    holdings: () => holdings,
    intelEffects: () => intelEffects,
    intelKnown: () => intelKnown,
    intelLines: () => intelLines,
    interview: () => interview,
    invite: () => invite,
    isBlueBird: () => isBlueBird,
    isSmall: () => isSmall,
    isStopped: () => isStopped,
    isWeekend: () => isWeekend,
    issues: () => issues,
    knows: () => knows,
    largestReference: () => largestReference,
    learnIntel: () => learnIntel,
    leaseBranch: () => leaseBranch,
    leaseOffice: () => leaseOffice,
    levelNeed: () => levelNeed,
    levelOf: () => levelOf,
    listPrice: () => listPrice,
    listings: () => listings,
    load: () => load,
    loadSlot: () => loadSlot,
    loanBalance: () => loanBalance,
    loanList: () => loanList,
    loanOffer: () => loanOffer,
    loanPayments: () => loanPayments,
    log: () => log,
    makeLook: () => makeLook,
    markFun: () => markFun,
    marketPay: () => marketPay,
    mastery: () => mastery,
    mentors: () => mentors,
    mgState: () => mgState,
    migrate: () => migrate,
    modal: () => modal,
    money: () => money,
    moneyShort: () => moneyShort,
    monthClose: () => monthClose,
    monthIndex: () => monthIndex,
    monthlyBilling: () => monthlyBilling,
    monthlyDelivery: () => monthlyDelivery,
    monthlyLoans: () => monthlyLoans,
    monthlyTurnover: () => monthlyTurnover,
    moraleTarget: () => moraleTarget,
    netDaysFor: () => netDaysFor,
    newGame: () => newGame,
    nextAutoAction: () => nextAutoAction,
    nextEnergyTier: () => nextEnergyTier,
    nextLevel: () => nextLevel,
    nightAway: () => nightAway,
    offer: () => offer,
    office: () => office2,
    officeProfile: () => officeProfile,
    officesOf: () => officesOf,
    openCEvents: () => openCEvents,
    openDecisions: () => openDecisions,
    openIssues: () => openIssues,
    openReq: () => openReq,
    oralsOpen: () => oralsOpen,
    oralsPending: () => oralsPending,
    overheadSavings: () => overheadSavings,
    ownsIn: () => ownsIn,
    partnerOuting: () => partnerOuting,
    pastPerfCount: () => pastPerfCount,
    payOwner: () => payOwner,
    payPersonal: () => payPersonal,
    payTaxi: () => payTaxi,
    payment: () => payment,
    payoffLoan: () => payoffLoan,
    pendingQuirk: () => pendingQuirk,
    perksFor: () => perksFor,
    personOutput: () => personOutput,
    personal: () => personal,
    pickRival: () => pickRival,
    pnl: () => pnl,
    politicsMorale: () => politicsMorale,
    portfolio: () => portfolio,
    post: () => post,
    prel: () => prel,
    presentOrals: () => presentOrals,
    priceBuild: () => priceBuild,
    priceToWin: () => priceToWin,
    profileOf: () => profileOf,
    proposalSession: () => proposalSession,
    proposalSessionPreview: () => proposalSessionPreview,
    pursue: () => pursue,
    qaReady: () => qaReady,
    quarterClose: () => quarterClose,
    quarters: () => quarters,
    quirkView: () => quirkView,
    randomLook: () => randomLook,
    randomName: () => randomName,
    rates: () => rates,
    realEstateMonth: () => realEstateMonth,
    rebalanceStaff: () => rebalanceStaff,
    recordLoss: () => recordLoss,
    recordWin: () => recordWin,
    refreshCandidates: () => refreshCandidates,
    registerState: () => registerState,
    rel: () => rel,
    reqCapacity: () => reqCapacity,
    reqRate: () => reqRate,
    resolveCEvent: () => resolveCEvent,
    resolveIssue: () => resolveIssue,
    reviewReady: () => reviewReady,
    rivalByName: () => rivalByName,
    rivals: () => rivals,
    rivalsMonth: () => rivalsMonth,
    runReview: () => runReview,
    salaryFor: () => salaryFor,
    save: () => save,
    saveSlot: () => saveSlot,
    scheduleOnramps: () => scheduleOnramps,
    seatsUsed: () => seatsUsed,
    sellCondo: () => sellCondo,
    sellProperty: () => sellProperty,
    sendDelegate: () => sendDelegate,
    setAssign: () => setAssign,
    setAutoStaff: () => setAutoStaff,
    setAutopilot: () => setAutopilot,
    setBidRule: () => setBidRule,
    setDressCode: () => setDressCode,
    setMode: () => setMode,
    setPrice: () => setPrice,
    setReqAuto: () => setReqAuto,
    setSplit: () => setSplit,
    setState: () => setState,
    sizeReceipts: () => sizeReceipts2,
    skillGuess: () => skillGuess,
    sledBlock: () => sledBlock,
    sleep: () => sleep,
    slotInfo: () => slotInfo,
    spend: () => spend2,
    staffByContract: () => staffByContract,
    staffChanged: () => staffChanged,
    staffingGaps: () => staffingGaps,
    startCred: () => startCred,
    startMinigame: () => startMinigame,
    stateActive: () => stateActive,
    stateCert: () => stateCert,
    stateOf: () => stateOf,
    stateReg: () => stateReg,
    submitProp: () => submitProp,
    summarize: () => summarize,
    swapGender: () => swapGender,
    syncSeed: () => syncSeed,
    takeLoan: () => takeLoan,
    taxiFare: () => taxiFare,
    tierOf: () => tierOf,
    ties: () => ties,
    timeShare: () => timeShare,
    titleOf: () => titleOf,
    titlesFor: () => titlesFor,
    toast: () => toast,
    totalSeats: () => totalSeats,
    traitOf: () => traitOf,
    ttm: () => ttm,
    txFeeFor: () => txFeeFor,
    updateMaxEnergy: () => updateMaxEnergy,
    upgradeLook: () => upgradeLook,
    valuation: () => valuation,
    valueLabel: () => valueLabel,
    vehicle: () => vehicle,
    weeklyNews: () => weeklyNews,
    weeklyPolitics: () => weeklyPolitics,
    weeklyStaffing: () => weeklyStaffing,
    winBreakdown: () => winBreakdown,
    winChance: () => winChance,
    wsCount: () => wsCount
  });

  // src/core/rng.ts
  var Rng = class {
    constructor(state) {
      this.state = state;
    }
    next() {
      let t = this.state = this.state + 1831565813 | 0;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
    range(a, b) {
      return a + this.next() * (b - a);
    }
    int(a, b) {
      return Math.floor(this.range(a, b + 1));
    }
    pick(a) {
      return a[Math.floor(this.next() * a.length)];
    }
    chance(p) {
      return this.next() < p;
    }
    id() {
      return Math.floor(this.next() * 2 ** 32).toString(36) + Math.floor(this.next() * 2 ** 16).toString(36);
    }
  };
  function hash01(n) {
    const x = Math.sin(n * 9301 + 49297) * 233280;
    return x - Math.floor(x);
  }

  // src/core/events.ts
  var subs = [];
  var bus = {
    on(fn) {
      subs.push(fn);
    },
    emit(e) {
      for (const f of subs) f(e);
    }
  };

  // src/config/content.ts
  var GAME_START = new Date(2027, 0, 4);
  var SKILL_NAMES = { bd: "Business development", prop: "Proposals", tech: "Technical", fin: "Finance", lead: "Leadership" };
  var BACKGROUNDS = [
    {
      id: "finance",
      name: "Finance",
      sub: "Ex-investment banker",
      cash: 25e4,
      rep: 5,
      contacts: 2,
      skills: { bd: 2, prop: 1, tech: 1, fin: 5, lead: 3 },
      perk: "Lower indirect rates and cheaper acquisitions",
      blurb: "You left a bank with a fat savings account and a spreadsheet for everything. You know money. You know nobody in government."
    },
    {
      id: "capture",
      name: "Capture and proposals",
      sub: "Proposal manager at a big prime",
      cash: 6e4,
      rep: 15,
      contacts: 6,
      skills: { bd: 4, prop: 5, tech: 2, fin: 1, lead: 2 },
      perk: "Proposals progress 40% faster",
      blurb: "You have written a hundred winning volumes for someone else. Time to write them for yourself."
    },
    {
      id: "co",
      name: "Contracting officer",
      sub: "Former federal CO",
      cash: 8e4,
      rep: 20,
      contacts: 10,
      skills: { bd: 2, prop: 3, tech: 1, fin: 2, lead: 2 },
      perk: "+8% win chance, you know the FAR cold",
      blurb: "Twelve years on the government side of the table. You know exactly how evaluators read a proposal."
    },
    {
      id: "military",
      name: "Military officer",
      sub: "Service-disabled veteran",
      cash: 7e4,
      rep: 15,
      contacts: 8,
      skills: { bd: 2, prop: 1, tech: 2, fin: 1, lead: 5 },
      perk: "Secret clearance and SDVOSB set-aside eligibility",
      blurb: "Twenty years leading soldiers. You hold a clearance and qualify for SDVOSB set-asides."
    },
    {
      id: "engineer",
      name: "Software engineer",
      sub: "Senior dev at a tech firm",
      cash: 12e4,
      rep: 5,
      contacts: 3,
      skills: { bd: 1, prop: 1, tech: 5, fin: 1, lead: 2 },
      perk: "Delivers technical work at double speed",
      blurb: "You can build anything. Convincing a contracting officer to let you is the hard part."
    },
    {
      id: "grad",
      name: "Fresh graduate",
      sub: "Hard mode",
      cash: 15e3,
      rep: 0,
      contacts: 1,
      skills: { bd: 1, prop: 1, tech: 1, fin: 1, lead: 1 },
      perk: "120 max energy and skills grow twice as fast",
      blurb: "A degree, a laptop and boundless energy. Nothing else."
    }
  ];
  var AGENCIES = [
    { id: "army", name: "U.S. Army", color: "#5b6b3a", defense: true },
    { id: "navy", name: "U.S. Navy", color: "#1d3a6b", defense: true },
    { id: "usaf", name: "U.S. Air Force", color: "#2f5fa8", defense: true },
    { id: "disa", name: "DISA", color: "#3b4f7a", defense: true },
    { id: "dhs", name: "Homeland Security", color: "#24527a", defense: true },
    { id: "va", name: "Veterans Affairs", color: "#7a2f2f" },
    { id: "cms", name: "CMS", color: "#2b7a78" },
    { id: "nih", name: "NIH", color: "#2a6f97" },
    { id: "irs", name: "IRS", color: "#3d5a40" },
    { id: "doj", name: "Justice", color: "#5a4a2f" },
    { id: "state", name: "State", color: "#3a3f7a" },
    { id: "nasa", name: "NASA", color: "#0b3d91" },
    { id: "gsa", name: "GSA", color: "#6b4c9a" },
    { id: "faa", name: "FAA", color: "#2c5f6f" },
    { id: "dla", name: "Defense Logistics Agency", color: "#4a5a6b", defense: true },
    { id: "sled", name: "State and local", color: "#7a5a2f" }
  ];
  var FUNCTIONS = {
    swe: { name: "Software engineering", noun: "Software Engineer", ws: "bench", bill: true, c: "Chief Technology Officer", pool: "direct" },
    cyber: { name: "Cybersecurity", noun: "Cybersecurity Analyst", ws: "bench", bill: true, c: "Chief Information Security Officer", pool: "direct" },
    data: { name: "Data science", noun: "Data Scientist", ws: "bench", bill: true, c: "Chief Data Officer", pool: "direct" },
    pm: { name: "Program management", noun: "Program Manager", ws: "bench", bill: true, c: "Chief Operating Officer", pool: "direct" },
    ba: { name: "Business analysis", noun: "Business Analyst", ws: "bench", bill: true, c: "Chief Strategy Officer", pool: "direct" },
    itops: { name: "IT operations", noun: "Systems Administrator", ws: "bench", bill: true, c: "Chief Information Officer", pool: "direct" },
    bd: { name: "Capture and BD", noun: "Capture Manager", ws: "bd", bill: false, c: "Chief Growth Officer", pool: "ga" },
    prop: { name: "Proposal", noun: "Proposal Writer", ws: "prop", bill: false, c: "Chief Proposal Officer", pool: "ga" },
    contracts: { name: "Contracts", noun: "Contracts Administrator", ws: "contracts", bill: false, c: "Chief Contracts Officer", pool: "ga" },
    fin: { name: "Finance and accounting", noun: "Accountant", ws: "finance", bill: false, c: "Chief Financial Officer", pool: "ga" },
    hr: { name: "HR", noun: "HR Generalist", ws: "hr", bill: false, c: "Chief People Officer", pool: "ga" },
    recruit: { name: "Recruiting", noun: "Recruiter", ws: "recruit", bill: false, c: "Chief Talent Officer", pool: "ga" },
    legal: { name: "Legal", noun: "Attorney", ws: "contracts", bill: false, c: "General Counsel", pool: "ga" },
    mkt: { name: "Marketing", noun: "Marketing Specialist", ws: "bd", bill: false, c: "Chief Marketing Officer", pool: "ga" },
    fso: { name: "Facility security", noun: "Security Officer", ws: "ops", bill: false, c: "Chief Security Officer", pool: "overhead" },
    admin: { name: "Admin", noun: "Office Administrator", ws: "ops", bill: false, c: "Chief Administrative Officer", pool: "overhead" }
  };
  var FN_IDS = Object.keys(FUNCTIONS);
  var ADJACENT = {
    swe: ["data", "itops", "cyber"],
    cyber: ["itops", "swe", "fso"],
    data: ["swe", "ba"],
    pm: ["ba", "contracts", "bd"],
    ba: ["pm", "data"],
    itops: ["cyber", "swe"],
    bd: ["prop", "mkt", "pm"],
    prop: ["bd", "mkt"],
    contracts: ["legal", "fin", "pm"],
    fin: ["contracts"],
    hr: ["recruit", "admin"],
    recruit: ["hr"],
    legal: ["contracts"],
    mkt: ["prop", "bd"],
    fso: ["admin", "cyber"],
    admin: ["hr", "fso"]
  };
  var WORKSTREAMS = {
    bench: { name: "Bench (unassigned)", desc: "Waiting for a contract seat. Costs money, earns nothing." },
    bd: { name: "Business development", desc: "Finds bids every day and builds agency relationships." },
    prop: { name: "Capture and proposals", desc: "Writes your open proposals automatically." },
    recruit: { name: "Recruiting", desc: "More and better candidates, lower placement fees." },
    hr: { name: "HR", desc: "Keeps morale up and attrition down." },
    contracts: { name: "Contracts and compliance", desc: "Lowers cure-notice risk, small CPARS boost." },
    finance: { name: "Finance", desc: "Lower indirect costs and cheaper credit." },
    ops: { name: "Operations and IT", desc: "Keeps a growing company running. Needed above 25 people." }
  };
  var SERVICES = {
    swe: ["Application Modernization", "Agile Software Development", "Legacy System Sustainment", "Digital Services Delivery"],
    cyber: ["Zero Trust Implementation", "Security Operations Center Support", "RMF Assessment and Authorization", "Cyber Threat Hunting"],
    data: ["Enterprise Data Analytics", "AI and ML Pilot", "Data Platform Engineering", "Decision Dashboards"],
    pm: ["Program Management Support", "PMO Advisory Services", "Acquisition Support Services"],
    ba: ["Business Process Reengineering", "Requirements Analysis", "Financial Management Support"],
    itops: ["Help Desk and End-User Support", "Network Operations", "Cloud Hosting Operations"]
  };
  var NAICS = { swe: "541511", cyber: "541519", data: "541512", pm: "541611", ba: "541611", itops: "541513" };
  var MICRO_TASKS = ["Section 508 Accessibility Audit", "Training Workshop Delivery", "Dashboard Prototype", "Process Assessment", "Data Cleanup Sprint", "Cyber Tabletop Exercise"];
  var RIVALS = ["Apex Mission Solutions", "Brightline Federal", "Copperleaf IT", "Delta Bridge Consulting", "Ironclad Systems", "Keystone Digital", "Liberty Grid", "Meridian Ops", "Northstar Analytics", "Paragon Federal", "Quantum Pathways", "Redwood Mission IT", "Sentinel Data Group", "Tidewater Tech", "Vanguard Civic", "Willow Creek Federal"];
  var PRIMES = ["Lockridge Dynamics", "Booz Ridgeway", "Leidar Systems", "SAIX Federal", "Northgate Solutions", "Peraton Hill", "CACIQ Group", "ManTek Federal"];
  var FIRST = ["Alex", "Jordan", "Taylor", "Morgan", "Casey", "Riley", "Avery", "Quinn", "Jamie", "Devon", "Priya", "Marcus", "Elena", "Andre", "Mei", "Omar", "Grace", "Diego", "Hannah", "Kwame", "Sofia", "Liam", "Aisha", "Noah", "Chloe", "Raj", "Tessa", "Victor", "Nadia", "Ben", "Leah", "Hector", "Yuki", "Sam", "Imani", "Owen", "Zara", "Caleb", "Rosa", "Ethan"];
  var LAST = ["Nguyen", "Patel", "Johnson", "Okafor", "Garcia", "Kim", "Williams", "Brooks", "Haddad", "Romero", "Chen", "Fischer", "Morales", "Bennett", "Singh", "Walker", "Diaz", "Coleman", "Park", "Murphy", "Alvarez", "Reed", "Shah", "Turner", "Ito", "Price", "Hughes", "Ramos", "Foster", "Barnes"];
  var COMPANY_PREFIX = ["Potomac", "Liberty", "Keystone", "Meridian", "Anacostia", "Capitol", "Ridgeline", "Beacon", "Patriot", "Sentinel", "Bluestone", "Chesapeake", "Granite", "Summit", "Arlington"];
  var COMPANY_SUFFIX = ["Solutions", "Federal", "Group", "Consulting", "Technologies", "Partners", "Analytics", "Systems"];
  var LOOK = {
    skin: ["#f6d7bd", "#eac09c", "#d39b72", "#b07650", "#8a5637", "#5e3a24"],
    hairColor: ["#1c1a19", "#3a2618", "#6b4126", "#a8743f", "#d2b27a", "#9a9a98", "#8a3a22"],
    hair: ["Short", "Buzz", "Side part", "Long", "Bun", "Curly", "Bald"],
    outfit: ["Suit", "Blazer", "Polo", "Hoodie", "Dress"],
    outfitColor: ["#1f2b44", "#2b2f36", "#4a5566", "#6b2d3a", "#2f5d50", "#8a6a3a", "#d9d6ce"]
  };
  var BUYERS = [
    { id: "army.eis", agency: "army", name: "PEO Enterprise Information Systems", short: "PEO EIS" },
    { id: "army.acc", agency: "army", name: "Army Contracting Command, Aberdeen", short: "ACC-APG" },
    { id: "navy.navwar", agency: "navy", name: "Naval Information Warfare Systems Command", short: "NAVWAR" },
    { id: "navy.navsea", agency: "navy", name: "Naval Sea Systems Command", short: "NAVSEA" },
    { id: "usaf.hanscom", agency: "usaf", name: "AFLCMC Hanscom", short: "AFLCMC" },
    { id: "usaf.kessel", agency: "usaf", name: "Kessel Run", short: "Kessel Run" },
    { id: "disa.ditco", agency: "disa", name: "DITCO", short: "DITCO" },
    { id: "dhs.cisa", agency: "dhs", name: "Cybersecurity and Infrastructure Security Agency", short: "CISA" },
    { id: "dhs.uscis", agency: "dhs", name: "USCIS Office of IT", short: "USCIS OIT" },
    { id: "va.tac", agency: "va", name: "VA Technology Acquisition Center", short: "VA TAC" },
    { id: "cms.oagm", agency: "cms", name: "CMS Office of Acquisition and Grants Management", short: "CMS OAGM" },
    { id: "nih.cbiit", agency: "nih", name: "NCI Center for Biomedical Informatics", short: "NCI CBIIT" },
    { id: "nih.cit", agency: "nih", name: "NIH Center for IT", short: "NIH CIT" },
    { id: "irs.itpa", agency: "irs", name: "IRS IT Procurement", short: "IRS IT" },
    { id: "doj.fbi", agency: "doj", name: "FBI IT Acquisition", short: "FBI ITAD" },
    { id: "doj.jmd", agency: "doj", name: "Justice Management Division", short: "DOJ JMD" },
    { id: "state.irm", agency: "state", name: "Bureau of Information Resource Management", short: "State IRM" },
    { id: "nasa.gsfc", agency: "nasa", name: "Goddard Space Flight Center", short: "NASA Goddard" },
    { id: "gsa.tts", agency: "gsa", name: "Technology Transformation Services", short: "GSA TTS" },
    { id: "gsa.fas", agency: "gsa", name: "FAS IT Category", short: "GSA FAS" },
    { id: "faa.ato", agency: "faa", name: "FAA Air Traffic Organization", short: "FAA ATO" },
    // regional offices: you meet these people in their own cities
    { id: "army.redstone", agency: "army", name: "Army Contracting Command, Redstone Arsenal", short: "ACC-Redstone", city: "hsv" },
    { id: "nasa.msfc", agency: "nasa", name: "Marshall Space Flight Center", short: "NASA Marshall", city: "hsv" },
    { id: "usaf.ssc", agency: "usaf", name: "Space Systems Command", short: "SSC", city: "la" },
    { id: "navy.niwcpac", agency: "navy", name: "Naval Information Warfare Center Pacific", short: "NIWC Pacific", city: "sd" },
    { id: "navy.psns", agency: "navy", name: "Puget Sound Naval Shipyard", short: "PSNS", city: "sea" },
    { id: "nasa.grc", agency: "nasa", name: "Glenn Research Center", short: "NASA Glenn", city: "cle" },
    { id: "army.southcom", agency: "army", name: "U.S. Southern Command J6", short: "SOUTHCOM", city: "mia" },
    { id: "dhs.fema2", agency: "dhs", name: "FEMA Region 2", short: "FEMA R2", city: "nyc" },
    { id: "va.nyh", agency: "va", name: "VA New York Harbor Healthcare", short: "VA NY Harbor", city: "nyc" },
    { id: "dla.richmond", agency: "dla", name: "DLA Aviation, Richmond", short: "DLA Aviation", city: "ric" },
    { id: "sled.dcocp", agency: "sled", name: "D.C. Office of Contracting and Procurement", short: "D.C. OCP", state: "DC" },
    { id: "sled.arl", agency: "sled", name: "Arlington County Purchasing", short: "Arlington County", state: "VA" },
    { id: "sled.vita", agency: "sled", name: "Virginia IT Agency (VITA)", short: "VITA", city: "ric", state: "VA" },
    { id: "sled.nycoti", agency: "sled", name: "NYC Office of Technology and Innovation", short: "NYC OTI", city: "nyc", state: "NY" },
    { id: "sled.ohdas", agency: "sled", name: "Ohio Department of Administrative Services", short: "Ohio DAS", city: "cle", state: "OH" },
    { id: "sled.lacounty", agency: "sled", name: "Los Angeles County Internal Services", short: "L.A. County ISD", city: "la", state: "CA" },
    { id: "sled.sdcounty", agency: "sled", name: "San Diego County Purchasing and Contracting", short: "San Diego County", city: "sd", state: "CA" },
    { id: "sled.miamidade", agency: "sled", name: "Miami-Dade County Information Technology", short: "Miami-Dade ITD", city: "mia", state: "FL" },
    { id: "sled.hsv", agency: "sled", name: "City of Huntsville Information Technology", short: "City of Huntsville", city: "hsv", state: "AL" },
    { id: "sled.clark", agency: "sled", name: "Clark County Purchasing", short: "Clark County", city: "las", state: "NV" },
    { id: "sled.king", agency: "sled", name: "King County Information Technology", short: "King County IT", city: "sea", state: "WA" },
    { id: "usaf.nellis", agency: "usaf", name: "Nellis Air Force Base Contracting", short: "Nellis AFB", city: "las" }
  ];
  var CERTS = [
    { id: "8(a)", name: "8(a)", full: "SBA 8(a) Business Development", rule: "Nine-year program. Unlocks 8(a) set-asides and sole-source awards up to $4.5M if an office knows you well." },
    { id: "WOSB", name: "WOSB", full: "Woman-owned small business", rule: "You must own and run the company. Unlocks WOSB set-asides." },
    { id: "SDVOSB", name: "SDVOSB", full: "Service-disabled veteran-owned", rule: "Requires a service-connected disability rating. Unlocks SDVOSB and VA Vets First set-asides." },
    { id: "HUBZone", name: "HUBZone", full: "Historically underutilized business zone", rule: "Headquarters in a HUBZone and 35% of staff living in one. A 10% price edge on full and open bids." }
  ];
  var VEHICLES = [
    {
      id: "mas",
      name: "GSA MAS",
      owner: "GSA",
      agencies: "all",
      how: "apply",
      blurb: "The schedule everyone starts with. Thousands of holders, but agencies use it for quick task orders through eBuy.",
      minPP: 1,
      minRep: 10,
      awardees: 18e3,
      slots: 9999,
      toPerMonth: 1.6,
      toValue: [15e4, 25e5],
      effort: 160,
      reviewDays: 120,
      onrampEvery: 0,
      windowDays: 0
    },
    {
      id: "stars",
      name: "8(a) STARS III",
      owner: "GSA",
      agencies: "all",
      how: "onramp",
      cert: "8(a)",
      blurb: "IT services GWAC reserved for 8(a) firms. Opens periodically.",
      minPP: 2,
      minRep: 15,
      awardees: 1200,
      slots: 300,
      toPerMonth: 1,
      toValue: [5e5, 8e6],
      effort: 220,
      reviewDays: 90,
      onrampEvery: 420,
      windowDays: 45
    },
    {
      id: "seaport",
      name: "SeaPort-NxG",
      owner: "Navy",
      agencies: ["navy"],
      how: "onramp",
      blurb: "The Navy services multiple-award contract. Rolling admissions about once a year.",
      minPP: 2,
      minRep: 20,
      awardees: 2400,
      slots: 400,
      toPerMonth: 0.8,
      toValue: [1e6, 2e7],
      effort: 240,
      reviewDays: 120,
      onrampEvery: 360,
      windowDays: 40
    },
    {
      id: "pacts",
      name: "DHS PACTS III",
      owner: "DHS",
      agencies: ["dhs"],
      how: "onramp",
      blurb: "Homeland Security professional services vehicle for small businesses.",
      minPP: 2,
      minRep: 20,
      awardees: 200,
      slots: 40,
      toPerMonth: 0.5,
      toValue: [8e5, 12e6],
      effort: 220,
      reviewDays: 120,
      onrampEvery: 540,
      windowDays: 40
    },
    {
      id: "ciosp",
      name: "CIO-SP4",
      owner: "NIH NITAAC",
      agencies: "all",
      how: "onramp",
      blurb: "Health IT and general IT GWAC. On-ramps are rare and fiercely protested.",
      minPP: 3,
      minRep: 30,
      awardees: 400,
      slots: 60,
      toPerMonth: 0.8,
      toValue: [1e6, 4e7],
      effort: 300,
      reviewDays: 180,
      onrampEvery: 720,
      windowDays: 50
    },
    {
      id: "oasis",
      name: "OASIS+",
      owner: "GSA",
      agencies: "all",
      how: "onramp",
      blurb: "Points-based professional services vehicle with small business pools. Score high on the self-scoring table or stay out.",
      minPP: 3,
      minRep: 35,
      awardees: 1600,
      slots: 250,
      toPerMonth: 1,
      toValue: [2e6, 6e7],
      effort: 280,
      reviewDays: 150,
      onrampEvery: 300,
      windowDays: 60
    },
    {
      id: "rs3",
      name: "Army RS3",
      owner: "Army",
      agencies: ["army"],
      how: "onramp",
      blurb: "Army engineering and IT services IDIQ. Big task orders, cleared work.",
      minPP: 4,
      minRep: 40,
      awardees: 350,
      slots: 40,
      toPerMonth: 0.5,
      toValue: [3e6, 8e7],
      effort: 320,
      reviewDays: 150,
      onrampEvery: 720,
      windowDays: 45
    },
    {
      id: "sparc",
      name: "CMS SPARC",
      owner: "CMS",
      agencies: ["cms"],
      how: "onramp",
      blurb: "Boutique CMS digital services vehicle. About thirty holders split very large modernization work.",
      minPP: 5,
      minRep: 50,
      awardees: 30,
      slots: 4,
      toPerMonth: 0.35,
      toValue: [8e6, 12e7],
      effort: 360,
      reviewDays: 180,
      onrampEvery: 900,
      windowDays: 45
    },
    {
      id: "t4ng",
      name: "VA T4NG2",
      owner: "VA",
      agencies: ["va"],
      how: "onramp",
      blurb: "Boutique VA technology vehicle. A few dozen holders, the largest task orders at VA.",
      minPP: 6,
      minRep: 55,
      awardees: 30,
      slots: 3,
      toPerMonth: 0.35,
      toValue: [1e7, 15e7],
      effort: 380,
      reviewDays: 180,
      onrampEvery: 1080,
      windowDays: 45
    }
  ];

  // src/sim/ctx.ts
  var G = { S: null, rng: new Rng(1), instant: false };
  function setState(S) {
    G.S = S;
    G.rng = new Rng(S.seed);
  }
  function syncSeed() {
    G.S.seed = G.rng.state;
  }
  function log(text, kind = "") {
    G.S.log.unshift({ day: G.S.day, text, kind });
    if (G.S.log.length > 250) G.S.log.pop();
    bus.emit({ type: "log", text, kind });
  }
  var toast = (text, kind = "") => bus.emit({ type: "toast", text, kind });
  var modal = (title, text, celebrate = false) => bus.emit({ type: "modal", title, text, celebrate });
  var changed = () => bus.emit({ type: "changed" });
  var money = (v) => (v < 0 ? "-" : "") + "$" + Math.round(Math.abs(v)).toLocaleString("en-US");
  var moneyShort = (v) => {
    const a = Math.abs(v), s = v < 0 ? "-" : "";
    if (a >= 1e9) return s + "$" + (a / 1e9).toFixed(1) + "B";
    if (a >= 1e6) return s + "$" + (a / 1e6).toFixed(a >= 1e7 ? 0 : 1) + "M";
    if (a >= 1e3) return s + "$" + Math.round(a / 1e3) + "k";
    return s + "$" + Math.round(a);
  };
  var valueLabel = (annual, months) => months < 12 ? money(annual * months / 12) + " total" : moneyShort(annual) + "/yr";
  function gameDate(day2) {
    const d = new Date(GAME_START);
    d.setDate(d.getDate() + day2 - 1);
    return d;
  }
  var DL = /* @__PURE__ */ new Map();
  function dateLabel(day2, opts) {
    const k = day2 + (opts ? JSON.stringify(opts) : "");
    let v = DL.get(k);
    if (v === void 0) {
      if (DL.size > 4e3) DL.clear();
      v = gameDate(day2).toLocaleDateString("en-US", opts || { weekday: "short", month: "short", day: "numeric", year: "numeric" });
      DL.set(k, v);
    }
    return v;
  }
  function clockLabel(h2) {
    const hh = Math.floor(h2), mm = Math.round((h2 - hh) * 60);
    const h12 = (hh + 11) % 12 + 1;
    return `${h12}:${String(mm).padStart(2, "0")} ${hh % 24 < 12 ? "AM" : "PM"}`;
  }
  function isWeekend(day2) {
    const d = gameDate(day2).getDay();
    return d === 0 || d === 6;
  }

  // src/config/positions.ts
  var LEVEL_IDS = ["intern", "junior", "mid", "senior", "manager", "director", "vp", "svp", "c"];
  var DEPARTMENTS = [
    { id: "eng", name: "Engineering and IT", fns: ["swe", "cyber", "data", "itops"] },
    { id: "delivery", name: "Program delivery", fns: ["pm", "ba"] },
    { id: "growth", name: "Growth", fns: ["bd", "prop", "mkt"] },
    { id: "corp", name: "Corporate", fns: ["contracts", "fin", "legal", "hr", "recruit", "fso", "admin"] }
  ];
  var LADDERS = {
    swe: {
      intern: ["Software Engineering Intern"],
      junior: ["Software Engineer I", "Junior Developer"],
      mid: ["Software Engineer II", "Full-Stack Developer", "DevSecOps Engineer"],
      senior: ["Senior Software Engineer", "Lead Developer", "Solutions Architect"],
      manager: ["Engineering Manager"],
      director: ["Director of Engineering"],
      vp: ["VP of Engineering"],
      svp: ["SVP, Technology"],
      c: ["Chief Technology Officer"]
    },
    cyber: {
      intern: ["Cybersecurity Intern"],
      junior: ["SOC Analyst I"],
      mid: ["Cybersecurity Analyst", "Information System Security Officer"],
      senior: ["Senior Security Engineer", "Penetration Tester", "Information System Security Manager"],
      manager: ["SOC Manager"],
      director: ["Director of Cybersecurity"],
      vp: ["VP of Cyber Operations"],
      svp: ["SVP, Cyber"],
      c: ["Chief Information Security Officer"]
    },
    data: {
      intern: ["Data Science Intern"],
      junior: ["Data Analyst"],
      mid: ["Data Scientist", "Data Engineer"],
      senior: ["Senior Data Scientist", "Machine Learning Engineer"],
      manager: ["Analytics Manager"],
      director: ["Director of Data and AI"],
      vp: ["VP of Data and AI"],
      svp: ["SVP, Data and Analytics"],
      c: ["Chief Data Officer"]
    },
    itops: {
      intern: ["IT Help Desk Intern"],
      junior: ["Help Desk Technician", "IT Specialist"],
      mid: ["Systems Administrator", "Network Engineer"],
      senior: ["Senior Cloud Engineer", "Senior Network Engineer"],
      manager: ["IT Operations Manager"],
      director: ["Director of IT Operations"],
      vp: ["VP of IT Services"],
      svp: ["SVP, Infrastructure"],
      c: ["Chief Information Officer"]
    },
    pm: {
      intern: ["PMO Intern"],
      junior: ["Project Coordinator"],
      mid: ["Project Manager", "Scrum Master"],
      senior: ["Program Manager", "Senior Project Manager"],
      manager: ["Senior Program Manager", "Deputy Program Manager"],
      director: ["Director of Programs"],
      vp: ["VP of Delivery", "VP of Operations"],
      svp: ["SVP, Federal Delivery"],
      c: ["Chief Operating Officer"]
    },
    ba: {
      intern: ["Business Analysis Intern"],
      junior: ["Junior Business Analyst"],
      mid: ["Business Analyst", "Requirements Analyst"],
      senior: ["Senior Business Analyst", "Product Owner"],
      manager: ["Business Analysis Manager"],
      director: ["Director of Mission Strategy"],
      vp: ["VP of Strategy"],
      svp: ["SVP, Strategy"],
      c: ["Chief Strategy Officer"]
    },
    bd: {
      intern: ["Business Development Intern"],
      junior: ["BD Coordinator"],
      mid: ["Capture Manager", "Business Development Manager"],
      senior: ["Senior Capture Manager", "Account Executive"],
      manager: ["Capture Lead"],
      director: ["Director of Business Development", "Capture Director"],
      vp: ["VP of Business Development", "VP of Capture"],
      svp: ["SVP, Growth"],
      c: ["Chief Growth Officer"]
    },
    prop: {
      intern: ["Proposal Intern"],
      junior: ["Proposal Coordinator"],
      mid: ["Proposal Writer", "Proposal Manager"],
      senior: ["Senior Proposal Manager", "Volume Lead"],
      manager: ["Proposal Center Manager"],
      director: ["Director of Proposals"],
      vp: ["VP of Proposal Operations"],
      svp: ["SVP, Capture and Proposals"],
      c: ["Chief Proposal Officer"]
    },
    mkt: {
      intern: ["Marketing Intern"],
      junior: ["Marketing Coordinator"],
      mid: ["Marketing Specialist", "Graphic Designer"],
      senior: ["Senior Marketing Specialist", "Content Strategist"],
      manager: ["Marketing Manager"],
      director: ["Director of Marketing"],
      vp: ["VP of Marketing"],
      svp: ["SVP, Marketing and Communications"],
      c: ["Chief Marketing Officer"]
    },
    contracts: {
      intern: ["Contracts Intern"],
      junior: ["Contracts Specialist I"],
      mid: ["Contracts Administrator", "Subcontracts Administrator"],
      senior: ["Senior Contracts Administrator", "Pricing Analyst"],
      manager: ["Contracts Manager"],
      director: ["Director of Contracts"],
      vp: ["VP of Contracts"],
      svp: ["SVP, Contracts and Pricing"],
      c: ["Chief Contracts Officer"]
    },
    fin: {
      intern: ["Accounting Intern"],
      junior: ["Staff Accountant", "Accounts Payable Specialist"],
      mid: ["Accountant", "Billing Specialist", "Financial Analyst"],
      senior: ["Senior Accountant", "Cost Accountant"],
      manager: ["Controller"],
      director: ["Director of Finance"],
      vp: ["VP of Finance"],
      svp: ["SVP, Finance"],
      c: ["Chief Financial Officer"]
    },
    legal: {
      intern: ["Legal Intern"],
      junior: ["Paralegal"],
      mid: ["Associate Counsel"],
      senior: ["Senior Counsel", "Government Contracts Counsel"],
      manager: ["Managing Counsel"],
      director: ["Deputy General Counsel"],
      vp: ["VP, Legal"],
      svp: ["SVP and Associate General Counsel"],
      c: ["General Counsel"]
    },
    hr: {
      intern: ["HR Intern"],
      junior: ["HR Coordinator"],
      mid: ["HR Generalist", "Benefits Specialist"],
      senior: ["Senior HR Business Partner"],
      manager: ["HR Manager"],
      director: ["Director of People"],
      vp: ["VP of Human Resources"],
      svp: ["SVP, People"],
      c: ["Chief People Officer"]
    },
    recruit: {
      intern: ["Recruiting Intern"],
      junior: ["Recruiting Coordinator", "Sourcer"],
      mid: ["Technical Recruiter", "Cleared Recruiter"],
      senior: ["Senior Technical Recruiter"],
      manager: ["Talent Acquisition Manager"],
      director: ["Director of Talent Acquisition"],
      vp: ["VP of Talent"],
      svp: ["SVP, Talent"],
      c: ["Chief Talent Officer"]
    },
    fso: {
      intern: ["Security Intern"],
      junior: ["Security Assistant"],
      mid: ["Facility Security Officer"],
      senior: ["Senior Facility Security Officer", "Insider Threat Program Lead"],
      manager: ["Security Manager"],
      director: ["Director of Security"],
      vp: ["VP of Security"],
      svp: ["SVP, Security and Compliance"],
      c: ["Chief Security Officer"]
    },
    admin: {
      intern: ["Administrative Intern"],
      junior: ["Receptionist"],
      mid: ["Office Administrator", "Executive Assistant"],
      senior: ["Office Manager"],
      manager: ["Facilities Manager"],
      director: ["Director of Administration"],
      vp: ["VP of Administration"],
      svp: ["SVP, Corporate Services"],
      c: ["Chief Administrative Officer"]
    }
  };
  var POSITIONS = Object.entries(LADDERS).flatMap(([fn, L2]) => LEVEL_IDS.flatMap((lv) => (L2[lv] || []).map((title, i) => ({ id: `${fn}.${lv}.${i}`, title, fn, level: lv }))));
  function defaultTitle(fn, level) {
    return (LADDERS[fn]?.[level] || [])[0] || "";
  }
  function titlesFor(fn, level) {
    return LADDERS[fn]?.[level] || [];
  }
  function nextLevel(level) {
    const i = LEVEL_IDS.indexOf(level);
    return i >= 0 && i < LEVEL_IDS.length - 1 ? LEVEL_IDS[i + 1] : null;
  }

  // src/sim/politics.ts
  var TRAITS = {
    teamPlayer: { name: "Team player", text: "Makes friends easily." },
    ambitious: { name: "Ambitious", text: "Wants a promotion, and will ask for one." },
    gossip: { name: "Gossip", text: "Friendships and feuds both spread fast around them." },
    loner: { name: "Heads-down", text: "Rarely forms close ties, good or bad." },
    hothead: { name: "Hothead", text: "Clashes with coworkers." },
    mentor: { name: "Mentor", text: "Lifts the morale of the people around them." },
    perfectionist: { name: "Perfectionist", text: "Great work, frustrated by sloppy teammates." }
  };
  var KEYS = Object.keys(TRAITS);
  function traitOf(e) {
    const x = e;
    if (x.trait) return x.trait;
    let h2 = 7;
    for (const c of e.id) h2 = h2 * 33 + c.charCodeAt(0) >>> 0;
    return x.trait = KEYS[h2 % KEYS.length];
  }
  var bonds = () => {
    var _a;
    return (_a = G.S).bonds || (_a.bonds = []);
  };
  var idx = null;
  function ties(eid) {
    const S = G.S, bs = bonds();
    if (!idx || idx.day !== S.day || idx.n !== bs.length) {
      const m = /* @__PURE__ */ new Map();
      const add2 = (k, o, f) => {
        const t = m.get(k) || { f: [], r: [] };
        (f ? t.f : t.r).push(o);
        m.set(k, t);
      };
      for (const b of bs) {
        if (b.v >= 40) {
          add2(b.a, b.b, true);
          add2(b.b, b.a, true);
        } else if (b.v <= -40) {
          add2(b.a, b.b, false);
          add2(b.b, b.a, false);
        }
      }
      idx = { day: S.day, n: bs.length, m };
    }
    return idx.m.get(eid) || { f: [], r: [] };
  }
  function politicsMorale(e) {
    const t = ties(e.id), out = [];
    if (t.f.length) out.push([`Friends at work (${t.f.length})`, Math.min(6, t.f.length * 2)]);
    if (t.r.length) out.push([`Rivals at work (${t.r.length})`, -Math.min(9, t.r.length * 3)]);
    return out;
  }
  var nameOf = (id) => G.S.employees.find((x) => x.id === id)?.name || "someone";
  function weeklyPolitics() {
    const S = G.S, rng = G.rng, E = S.employees;
    const alive = new Set(E.map((e) => e.id));
    S.bonds = bonds().filter((b) => alive.has(b.a) && alive.has(b.b));
    if (E.length < 3) return;
    const groups = /* @__PURE__ */ new Map();
    for (const e of E) {
      const g = groups.get(e.assign) || [];
      g.push(e);
      groups.set(e.assign, g);
    }
    const tries = Math.min(60, Math.ceil(E.length / 3));
    for (let k = 0; k < tries; k++) {
      const a = rng.pick(E), g = groups.get(a.assign) || [], b = g.length > 1 && rng.chance(0.8) ? rng.pick(g) : rng.pick(E);
      if (!b || a.id === b.id) continue;
      const ta = traitOf(a), tb = traitOf(b);
      let d = rng.range(-6, 9);
      for (const t of [ta, tb]) {
        if (t === "teamPlayer" || t === "mentor") d += 5;
        if (t === "hothead") d -= 9;
        if (t === "gossip") d *= 1.6;
        if (t === "loner") d *= 0.4;
      }
      if (ta === "perfectionist" && b.skill < a.skill - 2) d -= 6;
      if (ta === "ambitious" && tb === "ambitious") d -= 5;
      let bd = bonds().find((x) => x.a === a.id && x.b === b.id || x.a === b.id && x.b === a.id);
      if (!bd) {
        if (ties(a.id).f.length + ties(a.id).r.length >= 4) continue;
        bd = { a: a.id, b: b.id, v: 0 };
        bonds().push(bd);
      }
      const before = bd.v;
      bd.v = Math.max(-100, Math.min(100, bd.v + d));
      if (before < 40 && bd.v >= 40 && rng.chance(0.4)) log(`${a.name} and ${b.name} have become friends. They lift each other's morale.`);
      if (before > -40 && bd.v <= -40) log(`${a.name} and ${b.name} can't stand each other. It's hurting morale.`, "bad");
    }
    if (bonds().length > 4 * E.length) bonds().sort((x, y) => Math.abs(y.v) - Math.abs(x.v)).length = 4 * E.length;
    if (rng.chance(0.18)) raiseIssue();
  }
  var issues = () => {
    var _a;
    return (_a = G.S).issues || (_a.issues = []);
  };
  var openIssues = () => issues().filter((i) => i.until >= G.S.day);
  function raiseIssue() {
    const S = G.S, rng = G.rng;
    if (openIssues().length >= 2) return;
    const feud = bonds().filter((b) => b.v <= -60)[0];
    if (feud && rng.chance(0.6)) {
      const A3 = nameOf(feud.a), B3 = nameOf(feud.b);
      issues().push({
        id: rng.id(),
        kind: "feud",
        until: S.day + 7,
        data: { a: feud.a, b: feud.b },
        title: `${A3.split(" ")[0]} and ${B3.split(" ")[0]} are feuding`,
        text: `${A3} and ${B3} got into it in front of the team again. People are picking sides.`,
        options: [{ label: "Sit them both down", note: "Takes 2 hours of your day. Usually patches things up." }, { label: "Split them onto different work", note: "Ends the feud, but one of them loses work they liked." }, { label: "Stay out of it", note: "Free, but feuds spread and someone may quit." }]
      });
      log("Office drama: two employees are feuding. Open Team to step in.", "bad");
      toast("Office drama in Team");
      return;
    }
    const amb = S.employees.find((e) => traitOf(e) === "ambitious" && e.skill >= 5 && S.day - (e.askedDay ?? -999) > 240 && S.day - (e.hiredDay || 0) > 120);
    if (amb) {
      amb.askedDay = S.day;
      const raise = Math.round(amb.salary * 0.1 / 1e3) * 1e3;
      issues().push({
        id: rng.id(),
        kind: "promo",
        until: S.day + 7,
        data: { eid: amb.id, raise },
        title: `${amb.name.split(" ")[0]} wants a promotion`,
        text: `${amb.name}, your ${titleOf(amb)}, says they have outgrown the role and asks for a promotion and a ${money(raise)} raise.`,
        options: [{ label: `Promote them (+${money(raise)}/yr)`, note: "Morale +15. Their output rises a little." }, { label: "Not yet", note: "Morale -12. They may start looking elsewhere." }]
      });
      log(`${amb.name} asked for a promotion. Open Team to answer.`);
      toast("A promotion request in Team");
    }
  }
  function counterIssue(e, rival) {
    const S = G.S, raise = Math.round(e.salary * 0.12 / 1e3) * 1e3;
    e.flight = S.day + 5;
    issues().push({
      id: G.rng.id(),
      kind: "counter",
      until: S.day + 5,
      data: { eid: e.id, raise },
      title: `${e.name.split(" ")[0]} has an offer from ${rival}`,
      text: `${e.name}, one of your best ${titleOf(e).toLowerCase()}s (skill ${e.skill}/10), told you ${rival} offered them a job. They leave in five days unless you give them a reason to stay.`,
      options: [{ label: `Counter (+${money(raise)}/yr)`, note: "They stay and morale jumps. Others may hear about it." }, { label: "Wish them well", note: "They leave now on good terms." }]
    });
    log(`${e.name} has a competing offer from ${rival}. Open Team to answer.`, "bad");
    toast("A counteroffer decision in Team");
  }
  function resolveIssue(id, choice) {
    const S = G.S, i = issues().find((x) => x.id === id);
    if (!i) return "That has already blown over.";
    S.issues = issues().filter((x) => x !== i);
    if (i.kind === "feud") {
      const bd = bonds().find((b2) => b2.a === i.data.a && b2.b === i.data.b);
      const a = S.employees.find((e) => e.id === i.data.a), b = S.employees.find((e) => e.id === i.data.b);
      if (!bd || !a || !b) return "";
      if (choice === 0) {
        if (S.energy < 15) return "You need 15 energy to mediate.";
        S.energy -= 15;
        S.hour += 2;
        const ok = G.rng.chance(0.55 + S.player.skills.lead * 0.05);
        bd.v = ok ? 10 : bd.v + 20;
        a.morale += ok ? 5 : 1;
        b.morale += ok ? 5 : 1;
        log(ok ? `You sat down with ${a.name} and ${b.name}. They shook hands.` : `You tried to mediate between ${a.name} and ${b.name}. It cooled things down, a little.`, ok ? "good" : "");
      } else if (choice === 1) {
        bd.v = -20;
        b.morale -= 6;
        log(`You split ${a.name} and ${b.name} onto different work. ${b.name} is not thrilled.`);
      } else {
        bd.v = Math.max(-100, bd.v - 15);
        for (const e of S.employees) if (e.assign === a.assign) e.morale -= 2;
        if (G.rng.chance(0.2)) {
          b.quit = true;
          log(`${b.name} quit over the feud with ${a.name}.`, "bad");
        } else log("You stayed out of the feud. The team is tense.", "bad");
      }
    } else if (i.kind === "counter") {
      const e = S.employees.find((x) => x.id === i.data.eid);
      if (!e) return "";
      delete e.flight;
      if (choice === 0) {
        e.salary += i.data.raise;
        e.morale = Math.min(100, Math.max(e.morale, 45) + 25);
        e.countered = S.day;
        for (const o of S.employees) if (o !== e && o.fn === e.fn) o.morale -= 1;
        log(`You countered and ${e.name} is staying.`, "good");
      } else {
        S.employees = S.employees.filter((x) => x !== e);
        S.stats.quits++;
        (S.exits || (S.exits = [])).push({ d: S.day, why: "Took a competing offer", fn: e.fn });
        log(`${e.name} left for a competitor. You parted on good terms.`);
      }
    } else {
      const e = S.employees.find((x) => x.id === i.data.eid);
      if (!e) return "";
      if (choice === 0) {
        e.salary += i.data.raise;
        e.morale = Math.min(100, e.morale + 15);
        e.skill = Math.min(10, e.skill + (G.rng.chance(0.5) ? 1 : 0));
        const nx = nextLevel(e.level), old = titleOf(e);
        if (nx && nx !== "c") {
          e.level = nx;
          const tl = titlesFor(e.fn, nx);
          e.title = tl.length ? G.rng.pick(tl) : void 0;
          staffChanged();
        }
        log(`You promoted ${e.name} from ${old} to ${titleOf(e)}. They are fired up.`, "good");
      } else {
        e.morale -= 12;
        log(`You told ${e.name} not yet. They took it hard.`, "bad");
      }
    }
    return "";
  }

  // src/sim/culture.ts
  var DRESS = {
    none: { name: "No dress code", text: "Everyone wears what they like. No effect either way.", morale: 0, meet: 1 },
    casual: { name: "Casual", text: "Jeans and hoodies. Morale +3, but customers take your meetings a little less seriously (relationship gains -5%).", morale: 3, meet: 0.95 },
    bizcas: { name: "Business casual", text: "Shirts and slacks. Relationship gains from customer meetings +3%.", morale: 0, meet: 1.03 },
    suits: { name: "Suits", text: "Full suits every day. Customers notice (relationship gains +8%), staff grumble (morale -3).", morale: -3, meet: 1.08 }
  };
  function dressCode() {
    return G.S.dress || "none";
  }
  function setDressCode(c) {
    if (!DRESS[c] || dressCode() === c) return;
    G.S.dress = c;
    log(c === "suits" ? 'New policy: suits every day. Someone printed "casual Friday" on a sign and taped it to the break room door.' : c === "casual" ? "New policy: casual dress. Hoodie sales in Arlington spike." : `New dress code: ${DRESS[c].name.toLowerCase()}.`);
  }
  var dressMeetMult = () => DRESS[dressCode()].meet;
  var dressMorale = () => DRESS[dressCode()].morale;

  // src/sim/capabilities.ts
  var CAP_BRANCHES = ["Delivery", "Growth", "People", "Operations"];
  var CAPS = [
    { id: "qa", branch: "Delivery", name: "Quality program", text: "CPARS score +0.2 on every contract." },
    { id: "pmo", branch: "Delivery", name: "Program management office", text: "Customer complaints, escalations and stop-work orders happen 40% less often." },
    { id: "excel", branch: "Delivery", name: "Delivery excellence", text: "CPARS score +0.2 more, and option years are more likely." },
    { id: "crm", branch: "Growth", name: "Pipeline reviews", text: "Customer meetings and solution workshops build 15% more capture." },
    { id: "library", branch: "Growth", name: "Proposal library", text: "Proposals move 10% faster, yours and your team's." },
    { id: "pricing", branch: "Growth", name: "Pricing desk", text: "+2 win chance on every competitive bid." },
    { id: "onboard", branch: "People", name: "Onboarding program", text: "Your team can onboard 3 more hires a month." },
    { id: "career", branch: "People", name: "Career ladders", text: "Morale +3 for everyone." },
    { id: "brand", branch: "People", name: "Employer brand", text: "20% more applicants on every requisition." },
    { id: "erp", branch: "Operations", name: "ERP system", text: "Per-person overhead 5% lower." },
    { id: "treasury", branch: "Operations", name: "Treasury function", text: "Credit limit 15% higher and factoring fees 30% lower." },
    { id: "shared", branch: "Operations", name: "Shared services", text: "Per-person overhead another 5% lower." }
  ];
  var MILESTONES = [1e6, 5e6, 2e7, 5e7, 1e8];
  var owned = () => {
    var _a;
    return (_a = G.S).caps || (_a.caps = []);
  };
  var hasCap = (id) => owned().includes(id);
  function capPointsEarned() {
    const S = G.S, t = Math.max(ttm(), S.peakTtm || 0);
    if (t > (S.peakTtm || 0)) S.peakTtm = t;
    return Math.floor(S.stats.wins / 3) + S.pastPerf.filter((p) => !p.bad).length + MILESTONES.filter((m) => t >= m).length;
  }
  var capPoints = () => capPointsEarned() - owned().length;
  function capBlock(c) {
    if (hasCap(c.id)) return "Done.";
    const br = CAPS.filter((x) => x.branch === c.branch), i = br.indexOf(c);
    if (i > 0 && !hasCap(br[i - 1].id)) return `Needs ${br[i - 1].name} first.`;
    if (capPoints() < 1) return "No capability points. Win work, finish contracts and grow revenue to earn them.";
    return "";
  }
  function buildCap(id) {
    const c = CAPS.find((x) => x.id === id);
    const why = capBlock(c);
    if (why) return why;
    owned().push(id);
    log(`Your company built a new capability: ${c.name}. ${c.text}`, "good");
    changed();
    return "";
  }
  function capSources() {
    const S = G.S, t = Math.max(ttm(), S.peakTtm || 0);
    return [["Every 3 wins", Math.floor(S.stats.wins / 3)], ["Contracts finished well", S.pastPerf.filter((p) => !p.bad).length], ["Revenue milestones ($1M, $5M, $20M, $50M, $100M)", MILESTONES.filter((m) => t >= m).length]];
  }

  // src/core/ledger.ts
  var ACCOUNT_NAMES = {
    revenue: "Contract revenue",
    directLabor: "Direct labor",
    fringe: "Fringe benefits",
    overhead: "Overhead (IT, insurance, support)",
    bench: "Unbilled bench labor",
    facilities: "Rent and facilities",
    ga: "G&A labor",
    bp: "Bid and proposal",
    bd: "Business development",
    recruiting: "Recruiting and placement fees",
    training: "Training",
    severance: "Severance",
    interest: "Interest",
    collections: "Customer payments received",
    acquisition: "Acquisitions",
    personal: "Founder expenses",
    owner: "Owner distributions",
    bonus: "Employee bonuses",
    equity: "Equity investment",
    fees: "Placement fees received",
    loan: "Loan proceeds and principal"
  };
  var cents = (x) => Math.round(x * 100) / 100;
  function post(S, t) {
    t.pl = cents(t.pl);
    t.cash = cents(t.cash);
    if (!t.pl && !t.cash) return;
    S.ledger.push(t);
    S.cash = cents(S.cash + t.cash);
  }
  function closeDay(S, d) {
    let i = 0, o = 0;
    for (let k = S.ledger.length - 1; k >= 0 && S.ledger[k].d >= d; k--) {
      const t = S.ledger[k];
      if (t.d !== d) continue;
      if (t.cash > 0) i += t.cash;
      else o -= t.cash;
    }
    (S.days || (S.days = [])).push({ d, in: cents(i), out: cents(o), end: cents(S.cash), r: Math.round(S.rep * 10) / 10 });
    if (S.days.length > 400) S.days.splice(0, S.days.length - 400);
  }
  var monthIndex = (day2) => Math.floor((day2 - 1) / 30) + 1;
  function summarize(S, month) {
    var _a, _b;
    const sum = { m: month, pl: {}, cash: {}, byContract: {}, endCash: Math.round(S.cash), ar: Math.round(S.ar), heads: S.employees.length };
    for (const t of S.ledger) {
      if (monthIndex(t.d) !== month) continue;
      sum.pl[t.a] = (sum.pl[t.a] || 0) + t.pl;
      sum.cash[t.a] = (sum.cash[t.a] || 0) + t.cash;
      if (t.c) {
        const k = (_a = sum.byContract)[_b = t.c] || (_a[_b] = { title: t.m || t.c, rev: 0, cost: 0 });
        if (t.a === "revenue") {
          k.rev += t.pl;
          k.title = t.m || k.title;
        } else k.cost -= t.pl;
      }
    }
    return sum;
  }
  function compact(S) {
    const open = monthIndex(S.day), from = S.day - 45;
    const keep = [], merged = /* @__PURE__ */ new Map();
    for (const t of S.ledger) {
      if (monthIndex(t.d) >= open) {
        keep.push(t);
        continue;
      }
      if (!t.cash || t.d <= from) continue;
      const k = t.d + "|" + t.a + "|" + (t.cash > 0 ? 1 : 0);
      const m = merged.get(k);
      if (!m) merged.set(k, { d: t.d, a: t.a, pl: 0, cash: t.cash, m: t.m, n: 1 });
      else {
        m.cash = cents(m.cash + t.cash);
        m.n++;
      }
    }
    const folded = [...merged.values()].map((m) => ({ d: m.d, a: m.a, pl: 0, cash: m.cash, m: m.n > 1 ? `${ACCOUNT_NAMES[m.a]} (${m.n} items)` : m.m }));
    folded.sort((x, y) => x.d - y.d);
    S.ledger = folded.concat(keep);
    const old = S.months.length - 24;
    for (let i = 0; i < old; i++) if (Object.keys(S.months[i].byContract).length) S.months[i].byContract = {};
  }
  function pnl(m) {
    const g = (a) => -(m.pl[a] || 0);
    const revenue = m.pl.revenue || 0;
    const direct = g("directLabor");
    const fringe = g("fringe"), overhead = g("overhead") + g("bench") + g("facilities");
    const ga = g("ga") + g("recruiting") + g("training") + g("severance") + g("personal") + g("bonus");
    const bpbd = g("bp") + g("bd");
    const grossProfit = revenue - direct - fringe * (direct / Math.max(1, direct + g("ga") + g("bp") + g("bd") + g("bench")));
    const operating = revenue - direct - fringe - overhead - ga - bpbd;
    const interest = g("interest");
    return { revenue, direct, fringe, overhead, ga, bpbd, grossProfit, operating, ebitda: operating, interest, net: operating - interest };
  }
  function rates(m) {
    const g = (a) => -(m.pl[a] || 0);
    const labor = g("directLabor") + g("ga") + g("bp") + g("bd") + g("bench");
    const direct = g("directLabor");
    const fringeRate = labor ? g("fringe") / labor : 0;
    const overheadRate = direct ? (g("overhead") + g("bench") + g("facilities") + g("fringe") * (direct / Math.max(1, labor))) / direct - fringeRate : 0;
    const costInput = direct * (1 + fringeRate) + direct * overheadRate;
    const gaRate = costInput ? (g("ga") + g("bp") + g("bd") + g("recruiting") + g("training") + g("severance") + g("personal")) / costInput : 0;
    return { direct, fringeRate, overheadRate: Math.max(0, overheadRate), gaRate, wrap: (1 + fringeRate) * (1 + Math.max(0, overheadRate)) * (1 + gaRate) };
  }

  // src/sim/loans.ts
  var LOAN_TYPES = [
    { id: "sba", name: "SBA 7(a) loan", rate: 0.105, months: 120, text: "Government-backed, ten years, for small businesses with six months of history and some revenue. Up to $5M." },
    { id: "bank", name: "Bank term loan", rate: 0.085, months: 60, text: "Five years at a better rate, once your trailing revenue passes $5M." }
  ];
  var loans = () => {
    var _a;
    return (_a = G.S).loans || (_a.loans = []);
  };
  var loanList = () => loans();
  var loanBalance = () => loans().reduce((a, l) => a + l.bal, 0);
  var loanPayments = () => loans().reduce((a, l) => a + l.pay, 0);
  var pmt = (amt, rate, n) => {
    const r = rate / 12;
    return amt * r / (1 - Math.pow(1 + r, -n));
  };
  function loanOffer(type) {
    const S = G.S, t = ttm(), owed = loanBalance();
    if (type === "sba") {
      if (S.day < 180) return { max: 0, why: "The SBA wants six months of operating history." };
      if (!isSmall()) return { max: 0, why: "Only small businesses qualify." };
      if (t < 25e4) return { max: 0, why: `Lenders want $250k in yearly revenue first (you have ${money(Math.round(t))}).` };
      const max2 = Math.min(5e6, t * 0.4) - loans().filter((l) => l.type === "sba").reduce((a, l) => a + l.bal, 0);
      return max2 >= 25e3 ? { max: Math.floor(max2 / 5e3) * 5e3, why: "" } : { max: 0, why: "You are at your SBA limit." };
    }
    if (t < 5e6) return { max: 0, why: `Needs $5M in yearly revenue (you have ${money(Math.round(t))}).` };
    if (S.debtMonths > 0 || S.cash < 0) return { max: 0, why: "Banks will not lend while you are over your credit line." };
    const max = t * 0.3 - owed;
    return max >= 1e5 ? { max: Math.floor(max / 1e4) * 1e4, why: "" } : { max: 0, why: "Your debt is already high for your size." };
  }
  function takeLoan(type, amt) {
    const S = G.S, d = LOAN_TYPES.find((x) => x.id === type), o = loanOffer(type);
    if (o.why) return o.why;
    amt = Math.min(Math.round(amt), o.max);
    if (amt <= 0) return "Pick an amount.";
    const fee = type === "sba" ? Math.round(amt * 0.02) : Math.round(amt * 0.01);
    const l = { id: "l" + G.rng.id(), type, name: d.name, principal: amt, bal: amt, pay: Math.round(pmt(amt, d.rate, d.months) * 100) / 100, rate: d.rate, day: S.day };
    loans().push(l);
    post(S, { d: S.day, a: "loan", pl: 0, cash: amt, m: `${d.name} proceeds` });
    post(S, { d: S.day, a: "interest", pl: -fee, cash: -fee, m: `${d.name} origination fee` });
    log(`You closed a ${money(amt)} ${d.name}. Payments are ${money(l.pay)} a month for ${d.months / 12} years.`, "good");
    changed();
    return "";
  }
  function monthlyLoans(day2) {
    const S = G.S;
    for (const l of loans()) {
      const interest = Math.round(l.bal * l.rate / 12 * 100) / 100, pay = Math.min(l.pay, l.bal + interest), princ = Math.round((pay - interest) * 100) / 100;
      post(S, { d: day2, a: "interest", pl: -interest, cash: -interest, m: `${l.name} interest` });
      post(S, { d: day2, a: "loan", pl: 0, cash: -princ, m: `${l.name} principal` });
      l.bal = Math.max(0, Math.round((l.bal - princ) * 100) / 100);
      if (l.bal <= 0.01) log(`You paid off your ${l.name}.`, "good");
    }
    S.loans = loans().filter((l) => l.bal > 0.01);
  }
  function payoffLoan(id) {
    const S = G.S, l = loans().find((x) => x.id === id);
    if (!l) return "No such loan.";
    if (S.cash < l.bal) return `You need ${money(l.bal)} in the bank to pay it off.`;
    post(S, { d: S.day, a: "loan", pl: 0, cash: -l.bal, m: `${l.name} payoff` });
    S.loans = loans().filter((x) => x !== l);
    log(`You paid off your ${l.name} early (${money(l.bal)}).`, "good");
    changed();
    return "";
  }

  // src/sim/credentials.ts
  var CREDS = [
    { id: "iso9001", name: "ISO 9001 quality management", cost: 25e3, days: 90, minHeads: 5, minTtm: 0, blurb: "+2 win chance on every prime bid. Evaluators like a documented quality system." },
    { id: "iso27001", name: "ISO 27001 information security", cost: 6e4, days: 120, minHeads: 10, minTtm: 1e6, blurb: "+4 win chance on cybersecurity bids, +1 on everything else." },
    { id: "dcaa", name: "DCAA-compliant accounting system", cost: 4e4, days: 90, minHeads: 8, minTtm: 2e6, needs: "finance", blurb: "+3 win chance on bids of $10M a year or more, where cost-type contracts need an audited system. Needs a Finance team." },
    { id: "cmmc2", name: "CMMC Level 2", cost: 9e4, days: 150, minHeads: 10, minTtm: 2e6, blurb: "Defense customers increasingly require it: without it, defense bids over $1M lose 6 points from your second year on. With it, +2." },
    { id: "cmmi3", name: "CMMI Maturity Level 3", cost: 12e4, days: 180, minHeads: 25, minTtm: 5e6, blurb: "+4 win chance on software, data and IT bids. The mark of a mature delivery shop." }
  ];
  var held = () => {
    var _a;
    return (_a = G.S).creds || (_a.creds = {});
  };
  var hasCred = (id) => held()[id]?.status === "held";
  var credStatus = (id) => held()[id];
  function credBlocker(c) {
    const S = G.S;
    if (held()[c.id]) return "";
    if (S.employees.length < c.minHeads) return `Needs ${c.minHeads} employees`;
    if (ttm() < c.minTtm) return `Needs ${moneyShort(c.minTtm)} in yearly revenue`;
    if (c.needs === "finance" && wsCount("finance") <= 0) return "Needs someone on the Finance team";
    if (S.cash < c.cost) return `Needs ${moneyShort(c.cost)} cash`;
    return "";
  }
  function startCred(id) {
    const S = G.S, c = CREDS.find((x) => x.id === id);
    if (!c) return "Unknown certification.";
    const why = credBlocker(c);
    if (why) return why;
    if (held()[id]) return "Already under way.";
    post(S, { d: S.day, a: "ga", pl: -c.cost, cash: -c.cost, m: `${c.name}: consultants and audit` });
    held()[id] = { status: "pending", done: S.day + c.days };
    log(`You started ${c.name}. The audit is set for ${dateLabel(S.day + c.days, { month: "short", day: "numeric", year: "numeric" })}.`, "good");
    return "";
  }
  function dailyCreds() {
    const S = G.S;
    for (const [id, h2] of Object.entries(held())) if (h2.status === "pending" && S.day >= h2.done) {
      const c = CREDS.find((x) => x.id === id);
      h2.status = "held";
      log(`Audit passed: you now hold ${c.name}.`, "big");
      toast(`Certified: ${c.name}`);
    }
  }
  function credEffects(o) {
    const out = [];
    if (o.tier === "vehicle" || o.tier === "micro") return out;
    const prime = o.tier !== "sub", def = AGENCIES.find((a) => a.id === o.agency)?.defense;
    if (hasCred("iso9001") && prime) out.push(["ISO 9001 certified", 2]);
    if (hasCred("iso27001")) out.push(["ISO 27001 certified", o.domain === "cyber" ? 4 : 1]);
    if (hasCred("dcaa") && o.value >= 1e7) out.push(["DCAA-compliant accounting system", 3]);
    if (def && o.value >= 1e6) {
      if (hasCred("cmmc2")) out.push(["CMMC Level 2", 2]);
      else if (G.S.day > 365) out.push(["No CMMC Level 2 on a defense bid", -6]);
    }
    if (hasCred("cmmi3") && ["swe", "data", "itops"].includes(o.domain)) out.push(["CMMI Maturity Level 3", 4]);
    return out;
  }

  // src/sim/intel.ts
  var PEEVES = {
    turnover: { name: "staff turnover", text: "They were burned when an incumbent swapped out its key people. A retention plan in your proposal lands well." },
    price: { name: "cost overruns", text: "Their budget office reviews every dollar. A clear, defensible price build earns trust." },
    late: { name: "late deliverables", text: "They track schedule above all. A realistic transition plan with milestones scores points." },
    risk: { name: "unproven approaches", text: "They want things that worked somewhere else. Lead with past performance and low-risk methods." },
    buzzwords: { name: "buzzword proposals", text: "Evaluators roll their eyes at hype. Plain, specific writing stands out." }
  };
  var LEAN_NAME = { lpta: "lowest price technically acceptable", tradeoff: "best-value tradeoffs", tech: "technical merit over price" };
  var FACTS = ["lean", "peeve", "vehicle", "sb"];
  var INTEL_FACTS = FACTS.length;
  function hash(s, seed) {
    let h2 = seed;
    for (const c of s) h2 = h2 * 33 + c.charCodeAt(0) >>> 0;
    return h2;
  }
  var cache = {};
  function officeProfile(office5) {
    if (cache[office5]) return cache[office5];
    const b = BUYERS.find((x) => x.id === office5), ag = b?.agency || office5, h2 = hash(office5, 5381), h22 = hash(office5, 977);
    const vs = VEHICLES.filter((v) => v.agencies === "all" || v.agencies.includes(ag));
    const own = vs.filter((v) => v.agencies !== "all");
    const pool = own.length && h22 % 3 ? own : vs;
    const leans = ["lpta", "tradeoff", "tradeoff", "tech"];
    return cache[office5] = {
      lean: ag === "sled" ? h2 % 2 ? "lpta" : "tradeoff" : leans[h2 % leans.length],
      peeve: Object.keys(PEEVES)[(h2 >>> 4) % 5],
      vehicle: pool.length ? pool[(h22 >>> 3) % pool.length].id : "mas",
      sb: ["high", "mid", "mid", "low"][(h2 >>> 9) % 4]
    };
  }
  var store = () => {
    var _a;
    return (_a = G.S).officeIntel || (_a.officeIntel = {});
  };
  var intelKnown = (office5) => store()[office5] || 0;
  var knows = (office5, fact) => intelKnown(office5) > FACTS.indexOf(fact);
  function learnIntel(office5) {
    const n = intelKnown(office5);
    if (n >= FACTS.length) return "";
    store()[office5] = n + 1;
    const p = officeProfile(office5), f = FACTS[n];
    if (f === "lean") return ` You learned they usually buy on ${LEAN_NAME[p.lean]}.`;
    if (f === "peeve") return ` You learned what they hate most: ${PEEVES[p.peeve].name}. ${PEEVES[p.peeve].text}`;
    if (f === "vehicle") return ` You learned their favorite contract vehicle is ${VEHICLES.find((v) => v.id === p.vehicle)?.name}.`;
    return ` You learned they are ${p.sb === "high" ? "very friendly to small businesses" : p.sb === "low" ? "cool toward small businesses" : "neutral on small businesses"}.`;
  }
  function intelLines(office5) {
    const p = officeProfile(office5), v = VEHICLES.find((x) => x.id === p.vehicle);
    return [
      ["Usually buys on", knows(office5, "lean") ? LEAN_NAME[p.lean] : null],
      ["Hates", knows(office5, "peeve") ? PEEVES[p.peeve].name : null],
      ["Favorite vehicle", knows(office5, "vehicle") ? v?.name || "" : null],
      ["Small business", knows(office5, "sb") ? p.sb === "high" ? "very friendly" : p.sb === "low" ? "cool" : "neutral" : null]
    ];
  }
  function intelEffects(o) {
    const out = [], S = G.S, p = officeProfile(o.office);
    if (o.tier === "micro" || o.tier === "vehicle" || o.tier === "sub") return out;
    if (knows(o.office, "peeve") && (o.capture || 0) >= 30) out.push([`Proposal addresses what ${BUYERS.find((b) => b.id === o.office)?.short || "they"} hate: ${PEEVES[p.peeve].name}`, 4]);
    if (knows(o.office, "vehicle") && S.vehicles[p.vehicle]?.status === "held" && o.tier !== "to") out.push([`You hold their favorite vehicle (${VEHICLES.find((v) => v.id === p.vehicle)?.name})`, 2]);
    if (p.sb === "high" && o.setAside !== "F&O") out.push(["Small-business-friendly office", 2]);
    if (p.sb === "low" && o.setAside === "F&O") out.push(["Office favors large, proven firms", -3]);
    return out;
  }
  function monthlyTurnover() {
    const S = G.S;
    for (const b of BUYERS) {
      const r = S.relations[b.id] || 0;
      if (r < 25 || !G.rng.chance(0.03)) continue;
      const kept = Math.round(r * 0.65);
      S.relations[b.id] = kept;
      log(`New contracting officer at ${b.short}: your contact moved to another command. Relationship ${Math.round(r)} \u2192 ${kept}; what you know about how the office buys still holds.`, "bad");
    }
  }

  // src/sim/perks.ts
  var PERKS = [
    { id: "warmIntro", skill: "bd", at: 3, name: "Warm intro", text: "Customer meetings build 25% more capture." },
    { id: "rainmaker", skill: "bd", at: 6, name: "Rainmaker", text: "+3 win chance at buying offices where your relationship is 50 or more." },
    { id: "shaper", skill: "bd", at: 9, name: "Requirement shaper", text: "With a good relationship, your sources-sought answers always convince the CO to set work aside for you." },
    { id: "boilerplate", skill: "prop", at: 3, name: "Boilerplate library", text: "Every proposal starts 3 points of quality higher." },
    { id: "colorTeams", skill: "prop", at: 6, name: "Color team reviews", text: "Writing sessions make 15% more progress." },
    { id: "winThemes", skill: "prop", at: 9, name: "Win themes", text: "+4 win chance on bids judged on technical merit." },
    { id: "architect", skill: "tech", at: 3, name: "Solution architect", text: "Solution workshops build 25% more capture." },
    { id: "founderKP", skill: "tech", at: 6, name: "Founder as key personnel", text: "You stand in as key personnel, so bids never lose points for naming nobody." },
    { id: "ghostwriter", skill: "tech", at: 9, name: "Incumbent ghostwriter", text: "Incumbents defend their work a third less effectively against you." },
    { id: "cleanBooks", skill: "fin", at: 3, name: "Clean books", text: "Factoring companies charge you half their usual fee." },
    { id: "banker", skill: "fin", at: 6, name: "A banker who knows you", text: "Your line of credit is 25% larger." },
    { id: "rates", skill: "fin", at: 9, name: "Rate negotiator", text: "An aggressive price only gives up 1.5% of revenue instead of 3%." },
    { id: "mentor", skill: "lead", at: 3, name: "Mentor", text: "Everyone's morale target is 4 points higher." },
    { id: "magnet", skill: "lead", at: 6, name: "Talent magnet", text: "Job postings attract applicants 20% faster." },
    { id: "delegator", skill: "lead", at: 9, name: "Delegator", text: "People you send to customer meetings are as effective as you are." }
  ];
  var hasPerk = (id) => {
    const p = PERKS.find((x) => x.id === id);
    return !!p && !!G.S && (G.S.player.skills[p.skill] || 0) >= p.at;
  };
  var perksFor = (k) => PERKS.filter((p) => p.skill === k);

  // src/sim/rivals.ts
  var NEW_NAMES = ["Arcadia Federal", "Bluewater Digital", "Cobalt Ridge Partners", "Driftwood Analytics", "Evergreen Mission Group", "Foxhall Systems", "Granite Peak Federal", "Harborline IT", "Juniper Civic", "Lakeshore Data", "Monument Solutions", "Oakmont Federal", "Potomac Signal", "Riverbend Consulting", "Silverline Gov", "Summit Path Federal"];
  var CERTS2 = ["8(a)", "WOSB", "SDVOSB", "HUBZone"];
  var hashf = (s, k) => {
    let h2 = k * 2654435761 >>> 0;
    for (const c of s) h2 = Math.imul(h2 ^ c.charCodeAt(0), 2246822519) >>> 0;
    return h2 % 1e5 / 1e5;
  };
  function make(name, since, small2 = false) {
    const fed = AGENCIES.filter((a) => a.id !== "sled");
    const str = small2 ? 25 + hashf(name, 1) * 25 : 30 + hashf(name, 1) * 50;
    return { name, since, str: Math.round(str), rev: Math.round((small2 ? 15e5 : 2e6 + str * 3e5) * (0.6 + hashf(name, 2) * 0.8)), focus: fed[Math.floor(hashf(name, 3) * fed.length)].id, wins: 0, beatYou: 0, lostToYou: 0, cert: hashf(name, 4) < 0.45 ? CERTS2[Math.floor(hashf(name, 5) * CERTS2.length)] : void 0 };
  }
  function rivals() {
    const S = G.S;
    if (!S.rivals) S.rivals = RIVALS.map((n) => make(n, 0));
    return S.rivals;
  }
  var rivalByName = (n) => n ? rivals().find((r) => r.name === n) : void 0;
  function pickRival(o, h2) {
    const rs = rivals(), w = rs.map((r) => (r.focus === o.agency ? 3 : 1) * (0.5 + r.str / 100));
    let x = h2 * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < rs.length; i++) {
      x -= w[i];
      if (x <= 0) return rs[i].name;
    }
    return rs[rs.length - 1].name;
  }
  function recordLoss(o, value) {
    const rs = rivals();
    let r = rivalByName(o.rival);
    if (!r) {
      const pool = rs.filter((x) => x.focus === o.agency);
      r = G.rng.pick(pool.length && G.rng.chance(0.7) ? pool : rs);
    }
    r.wins++;
    r.beatYou++;
    r.rev += Math.min(value, 3e7) * 0.3;
    r.str = Math.min(95, r.str + 1.5);
    return r;
  }
  function recordWin(o) {
    const r = rivalByName(o.rival);
    if (!r) return;
    r.lostToYou++;
    r.str = Math.max(10, r.str - (o.recompete ? 2 : 4));
    r.rev *= o.recompete ? 0.97 : 0.92;
    log(`${r.name} lost ${o.title} to you${o.recompete ? "" : " and the incumbent revenue that came with it"}.`, "good");
  }
  function rivalsMonth() {
    const S = G.S, rs = rivals();
    for (const r of rs) {
      const g = (r.str - 50) / 3e3 + (G.rng.next() - 0.5) * 0.02;
      r.rev = Math.max(4e5, r.rev * (1 + g));
      if (G.rng.chance(0.08 + r.str / 900)) {
        r.wins++;
        r.str = Math.min(95, r.str + 1);
      }
      r.str += (50 - r.str) * 0.01;
      if (r.cert === "8(a)" && r.rev > 34e6 && G.rng.chance(0.1)) {
        r.cert = void 0;
        r.str -= 6;
        log(`${r.name} outgrew its 8(a) status and has to compete full and open now.`);
      }
    }
    if (G.rng.chance(0.06)) {
      const cands = rs.filter((r) => r.rev > 25e6);
      if (cands.length) {
        const r = G.rng.pick(cands), i = rs.indexOf(r);
        const used = new Set(rs.map((x) => x.name)), nn = NEW_NAMES.find((n) => !used.has(n)) || `${r.name.split(" ")[0]} Spinout`;
        rs[i] = make(nn, S.day, true);
        log(`Market news: a large prime bought ${r.name} for about ${Math.round(r.rev * 1.1 / 1e6)} million dollars. ${nn}, a new small business, is chasing the same customers.`, "big");
      }
    }
  }

  // src/config/balance.ts
  var BALANCE = {
    time: { dayStart: 7, dayEnd: 26, lateHour: 23, latePenalty: 15, passOutPenalty: 35, monthDays: 30, speeds: [0, 1, 5, 20], busyRate: 90 },
    energy: {
      base: 100,
      grad: 120,
      endorphins: 6,
      coffee: 10,
      coffeeCost: 6,
      coffeeMax: 2,
      // fitness points -> extra max energy. One workout is about 1 point, more on a streak; skipping days decays it.
      curve: [[0, 0], [30, 50], [90, 150], [180, 250], [300, 350], [450, 500]],
      perWorkout: 0.6,
      streak3: 0.2,
      streak14: 0.2,
      decayAfterDays: 2,
      decayPerDay: 0.3
    },
    actions: {
      register: { e: 20, h: 3 },
      scan: { e: 10, h: 1 },
      research: { e: 8, h: 1 },
      writeProp: { e: 20, h: 3 },
      review: { e: 12, h: 2 },
      qa: { e: 6, h: 1 },
      deliver: { e: 25, h: 4 },
      course: { e: 15, h: 2, cost: 300 },
      books: { e: 8, h: 1 },
      linkedin: { e: 10, h: 1 },
      workout: { e: 15, h: 1.5 },
      network: { e: 15, h: 2 },
      industryDay: { e: 20, h: 3 },
      talk: { e: 5, h: 0.5 },
      coffee: { e: 0, h: 0.5 },
      meet: { e: 15, h: 2 },
      compIntel: { e: 10, h: 2 },
      teamUp: { e: 5, h: 1 },
      visit: { e: 12, h: 2 },
      zoom: { e: 6, h: 1 },
      lunch: { e: 6, h: 1.5 },
      teaming: { e: 12, h: 2 },
      mixer: { e: 18, h: 3 },
      eat: { e: 0, h: 1 },
      rfi: { e: 15, h: 3 },
      solution: { e: 20, h: 3 },
      interview: { e: 8, h: 1 },
      vehicleProp: { e: 25, h: 4 }
    },
    xp: { perLevel: 30, gradMult: 2 },
    tiers: {
      micro: { name: "Micro-purchase", effort: 40, bonus: 0, reqPP: 0, months: [1, 2], val: [3e3, 1e4], dueDays: [6, 12] },
      sub: { name: "Subcontract", effort: 70, bonus: -6, reqPP: 0, months: [12, 12], val: [6e4, 4e5], dueDays: [10, 20] },
      sb: { name: "Small business set-aside", effort: 140, bonus: -12, reqPP: 1, months: [36, 60], val: [5e5, 8e6], dueDays: [18, 40] },
      socio: { name: "Socioeconomic set-aside", effort: 140, bonus: -8, reqPP: 1, months: [60, 60], val: [5e5, 15e6], dueDays: [18, 40] },
      fo: { name: "Full and open", effort: 300, bonus: -26, reqPP: 3, months: [60, 60], val: [1e7, 12e7], dueDays: [25, 45] },
      to: { name: "Task order", effort: 120, bonus: 6, reqPP: 0, months: [12, 48], val: [0, 0], dueDays: [10, 25] },
      vehicle: { name: "Contract vehicle", effort: 200, bonus: 0, reqPP: 0, months: [0, 0], val: [0, 0], dueDays: [30, 60] }
    },
    // SBA size standard (average annual receipts, NAICS 541512) and life after you outgrow it
    size: { standard: 34e6, midTierPenalty: -14, midTierTop: 12e8, bureaucracyPerDoubling: 0.22, bureaucracyFrom: 80 },
    win: {
      localOffice: 6,
      noLocalSled: -6,
      stateCert: 6,
      fieldPivot: 4,
      fieldEach: -1.2,
      fieldMax: -10,
      rivalIncumbent: -9,
      ghost: 5,
      painPoints: 4,
      teamed: 3,
      keyPersonnel: 4,
      noKeyPersonnel: -5,
      kpMinValue: 5e6,
      repPivot: 20,
      repWeight: 0.2,
      ppEach: 4,
      ppMax: 3,
      ppMissing: -15,
      relWeight: 0.12,
      blueBird: -8,
      captureWeight: 0.3,
      toPerLogAwardee: 3,
      soleSource: 60,
      hubzonePref: 5,
      qualityPivot: 50,
      qualityWeight: 0.3,
      priceAggressive: 6,
      pricePremium: -6,
      setAside: 5,
      noContacts: -10,
      contactEach: 1.5,
      contactMax: 8,
      noClearance: -25,
      coPerk: 6,
      incumbent: 22,
      intelMax: 6,
      min: 1,
      max: 90,
      vehicleApply: 45,
      vehicleSlotsWeight: 10,
      vehicleOffset: -20,
      terminationEach: 6,
      terminationMax: 30,
      recruitFtePerMonth: 2,
      staffingEach: 5,
      staffingMax: 20,
      capacityBase: 2e5,
      capacityTtm: 1,
      capacityPerHead: 35e3,
      capacityBasePenalty: 8,
      capacityLogPenalty: 6,
      capacityMaxPenalty: 25,
      ppSizeFloor: 25e4,
      ppSizeRatio: 5,
      ppSizeEach: 4,
      ppSizeMax: 16
    },
    capture: {
      meetMinRel: 10,
      meetBase: 4,
      meetPerBd: 1,
      meetCooldown: 8,
      meetRel: 2,
      rfiBase: 10,
      rfiShapeMinRel: 25,
      solutionBase: 5,
      solutionPerProp: 1,
      solutionCooldown: 7,
      solutionQuality: 4,
      researchRel: 3,
      researchCap: 40,
      industryCap: 70,
      researchForecast: 0.7,
      industryRel: 8,
      industryCapture: 10,
      warmOfficeRel: 30,
      warmForecastChance: 0.03,
      bdDailyCapture: 2.5,
      bdForecastChance: 0.25,
      soleSourceMinRel: 60,
      soleSourceMax: 45e5,
      eightAYears: 9,
      startQualityPerCapture: 0.2,
      sourcesDaysBeforeRfp: 40,
      forecastLead: [60, 150],
      samSourcesShare: 0.25
    },
    proposal: { sessionPower: 10, skillMult: 0.1, capturePerk: 1.4, qualityBase: 35, qualityPerSkill: 6, qualityNoise: 8, libraryMax: 20, startQuality: 30 },
    pricing: { aggressive: 0.97, balanced: 1, premium: 1.04 },
    delivery: { billPerFte: 235e3, internCredit: 0.5, fteDays: 20, offFunctionCredit: 0.5, altFunctionCredit: 0.85, crossTrainCost: 6e3, crossTrainDays: 45, founderDaysPerSession: 0.5, founderMaxDays: 24, engineerPerk: 2 },
    cpars: { base: 1, coverage: 3, skillPivot: 4, skillWeight: 0.25, contractsWeight: 0.15, pmBonus: 0.3, goodRep: 1, badRep: -2, terminationRep: -8, reprocurementMonths: 2, terminationRel: -25 },
    people: {
      fringe: 0.3,
      otherOverheadPerHead: 180,
      placementFee: 0.2,
      placementFeeWithRecruiter: 0.05,
      clearancePremium: { None: 1, Secret: 1.1, "TS/SCI": 1.25 },
      moraleBase: 68,
      moraleHr: 3,
      moraleBigOffice: 4,
      moraleNoOps: -12,
      moraleBench: -6,
      moraleWrongMode: -6,
      moraleDrift: 0.04,
      reqBaseRate: 0.35,
      reqSalaryExp: 4,
      reqRepDiv: 40,
      reqRecruiter: 0.6,
      reqBoards: 1.8,
      reqAgency: 3,
      reqBoardsMonthly: 400,
      reqAgencyFee: 0.2,
      reqsPerRecruiter: 6,
      onboardFounder: 5,
      onboardRecruiter: 8,
      onboardHr: 3,
      reqClearance: { None: 1, Secret: 0.35, "TS/SCI": 0.15 },
      applicantDays: 14,
      screenDays: 2,
      hubShare: 0.3,
      reqLevel: { intern: 1.5, junior: 1.2, mid: 1, senior: 0.7, manager: 0.5, director: 0.35, vp: 0.27, svp: 0.2, c: 0.12 },
      quitBelow: 30,
      quitChance: 0.03,
      severanceWeeks: 2,
      candidatesBase: 8,
      candidatesPerRecruiter: 3,
      candidatesMax: 16
    },
    finance: {
      baseMonthlyOverhead: 450,
      samUpkeep: 50,
      creditBase: 5e4,
      creditAr: 0.8,
      creditTtm: 0.1,
      creditInterestMonthly: 0.01,
      monthsOverLimitToFail: 3,
      receivableLagMonths: 1,
      paymentDays: 30,
      financeWsDiscount: 0.02,
      financeWsMax: 0.08,
      financePerk: 0.04
    },
    acquisitions: { unlockTtm: 2e6, maxTargets: 4, spawnChance: 0.1, multMin: 0.6, multMax: 1.5, financePerk: 0.85, cfoPerk: 0.9 }
  };
  var LEVELS = [
    { id: "intern", name: "Intern", min: 4e4, max: 4e4, out: 0.35, rep: 0, skill: [1, 2] },
    { id: "junior", name: "Junior", min: 65e3, max: 85e3, out: 0.7, rep: 0, skill: [2, 4] },
    { id: "mid", name: "Mid-level", min: 85e3, max: 115e3, out: 1, rep: 0, skill: [3, 6] },
    { id: "senior", name: "Senior", min: 115e3, max: 15e4, out: 1.4, rep: 10, skill: [5, 8] },
    { id: "manager", name: "Manager", min: 135e3, max: 175e3, out: 1.7, rep: 20, skill: [5, 8] },
    { id: "director", name: "Director", min: 165e3, max: 22e4, out: 2.1, rep: 35, skill: [6, 9] },
    { id: "vp", name: "Vice President", min: 195e3, max: 265e3, out: 2.35, rep: 45, skill: [7, 9] },
    { id: "svp", name: "Senior VP", min: 23e4, max: 32e4, out: 2.6, rep: 55, skill: [7, 10] },
    { id: "c", name: "C-suite", min: 28e4, max: 45e4, out: 3, rep: 70, skill: [8, 10] }
  ];
  var FN_PAY_MULT = {
    swe: 1.15,
    cyber: 1.15,
    data: 1.15,
    pm: 1.05,
    ba: 0.95,
    itops: 0.95,
    bd: 1.1,
    prop: 0.95,
    contracts: 1,
    fin: 1,
    hr: 0.9,
    recruit: 0.85,
    legal: 1.25,
    mkt: 0.9,
    fso: 0.9,
    admin: 0.75
  };
  var OFFICES = [
    { id: "home", name: "Home office", rent: 0, seats: 0, desc: "Your kitchen table. Only remote hires." },
    { id: "cowork", name: "Coworking hot desks", rent: 2700, seats: 6, desc: "Six hot desks and a bookable meeting room." },
    { id: "suite", name: "Small office suite", rent: 9e3, seats: 15, desc: "Your own door, private offices and a conference room." },
    { id: "floor", name: "Corporate floor", rent: 38e3, seats: 60, desc: "A full floor with a break room and training room." },
    { id: "hq", name: "Headquarters building", rent: 16e4, seats: 250, desc: "Your name on the building. Executive suite and SCIF." }
  ];

  // src/config/wardrobe.ts
  var WARDROBE = {
    "outfits": {
      "m_suit": {
        "g": "m",
        "label": "Business suit",
        "kind": "business",
        "colors": {
          "7": "#494f5a",
          "5": "#21282e",
          "6": "#b4b4b4"
        }
      },
      "m_shirt": {
        "g": "m",
        "label": "Shirt and slacks",
        "kind": "business",
        "colors": {
          "6": "#969083",
          "5": "#e7e7e7"
        }
      },
      "m_tee": {
        "g": "m",
        "label": "Tee and jeans",
        "kind": "casual",
        "colors": {
          "5": "#969083",
          "6": "#e7e7e7",
          "7": "#b4b4b4"
        }
      },
      "m_hoodie": {
        "g": "m",
        "label": "Hoodie and jeans",
        "kind": "casual",
        "colors": {
          "5": "#47375b",
          "6": "#e7e7e7",
          "7": "#b4b4b4"
        }
      },
      "m_vest": {
        "g": "m",
        "label": "Vest and jeans",
        "kind": "casual",
        "colors": {
          "6": "#b4b4b4",
          "5": "#242424",
          "7": "#e7e7e7"
        }
      },
      "m_field": {
        "g": "m",
        "label": "Field jacket",
        "kind": "casual",
        "colors": {
          "5": "#464025",
          "6": "#585236",
          "7": "#756440"
        }
      },
      "m_beach": {
        "g": "m",
        "label": "Tank and shorts",
        "kind": "active",
        "colors": {
          "5": "#969083",
          "6": "#7d2734",
          "7": "#b4b4b4"
        }
      },
      "m_gym": {
        "g": "m",
        "label": "Hoodie and shorts",
        "kind": "active",
        "colors": {
          "5": "#47375b",
          "6": "#333f47",
          "7": "#b4b4b4"
        }
      },
      "m_worker": {
        "g": "m",
        "label": "Hi-vis workwear",
        "kind": "casual",
        "colors": {
          "6": "#b49413",
          "5": "#b9642a",
          "7": "#969083"
        }
      },
      "m_overalls": {
        "g": "m",
        "label": "Overalls",
        "kind": "casual",
        "colors": {
          "5": "#333f47",
          "7": "#756440",
          "6": "#9c977c"
        }
      },
      "f_suit": {
        "g": "f",
        "label": "Pantsuit",
        "kind": "business",
        "colors": {
          "5": "#312e2b",
          "6": "#b4b4b4"
        }
      },
      "f_blouse": {
        "g": "f",
        "label": "Blouse and slacks",
        "kind": "business",
        "colors": {
          "6": "#b4b4b4",
          "5": "#312e2b"
        }
      },
      "f_dress": {
        "g": "f",
        "label": "Sundress",
        "kind": "formal",
        "colors": {
          "5": "#466843",
          "7": "#af8749"
        }
      },
      "f_casual": {
        "g": "f",
        "label": "Tee and pants",
        "kind": "casual",
        "colors": {
          "5": "#b4b4b4",
          "6": "#9e6238"
        }
      },
      "f_jeans": {
        "g": "f",
        "label": "Tee and jeans",
        "kind": "casual",
        "colors": {
          "5": "#b4b4b4",
          "6": "#312e2b"
        }
      },
      "f_punk": {
        "g": "f",
        "label": "Crop top",
        "kind": "active",
        "colors": {
          "5": "#681d65",
          "6": "#312e2b"
        }
      },
      "f_field": {
        "g": "f",
        "label": "Field gear",
        "kind": "active",
        "colors": {
          "6": "#b4b4b4",
          "7": "#5c4e32",
          "5": "#585236"
        }
      },
      "f_worker": {
        "g": "f",
        "label": "Hi-vis workwear",
        "kind": "casual",
        "colors": {
          "5": "#b9642a",
          "7": "#b4b4b4",
          "6": "#b49413"
        }
      },
      "f_tactical": {
        "g": "f",
        "label": "Tactical",
        "kind": "casual",
        "colors": {
          "6": "#312e2b",
          "5": "#4f535a",
          "7": "#3f3f3f"
        }
      }
    },
    "hairs": {
      "m_side": {
        "g": "m",
        "label": "Side part"
      },
      "m_tousled": {
        "g": "m",
        "label": "Tousled"
      },
      "m_crop": {
        "g": "m",
        "label": "Short crop"
      },
      "m_beard": {
        "g": "m",
        "label": "Hair and beard"
      },
      "m_surf": {
        "g": "m",
        "label": "Surfer"
      },
      "m_spikes": {
        "g": "m",
        "label": "Spikes"
      },
      "f_bob": {
        "g": "f",
        "label": "Bob"
      },
      "f_bangs": {
        "g": "f",
        "label": "Bangs"
      },
      "f_updo": {
        "g": "f",
        "label": "Updo"
      },
      "f_pony": {
        "g": "f",
        "label": "Ponytail"
      },
      "f_side": {
        "g": "f",
        "label": "Side sweep"
      },
      "f_long": {
        "g": "f",
        "label": "Long"
      },
      "f_sleek": {
        "g": "f",
        "label": "Sleek"
      }
    }
  };

  // src/config/looks.ts
  var BODIES = [
    { id: "m_slim", g: "m", label: "Slim" },
    { id: "m_avg", g: "m", label: "Average" },
    { id: "m_heavy", g: "m", label: "Heavyset" },
    { id: "m_large", g: "m", label: "Big" },
    { id: "f_slim", g: "f", label: "Slim" },
    { id: "f_avg", g: "f", label: "Average" },
    { id: "f_heavy", g: "f", label: "Curvy" },
    { id: "f_large", g: "f", label: "Plus size" }
  ];
  var OUTFITS = Object.fromEntries(
    Object.entries(WARDROBE.outfits).map(([k, o]) => {
      const c = o.colors;
      const c5 = c["5"] || "#3a3f48", c6 = c["6"] || c5, c7 = c["7"] || c6;
      return [k, { label: o.label, kind: o.kind, mf: o.g, colors: [c5, c6, c7] }];
    })
  );
  var HAIRS = {
    ...Object.fromEntries(Object.entries(WARDROBE.hairs).map(([k, h2]) => [k, { label: h2.label, mf: h2.g }]))
  };
  var forG = (rec, g) => Object.keys(rec).filter((k) => rec[k].mf.includes(g));
  function swapGender(L2, g) {
    const o = OUTFITS[L2.outfit];
    const outfit = o && o.mf.includes(g) ? L2.outfit : forG(OUTFITS, g).find((k) => OUTFITS[k].kind === (o?.kind || "business")) || forG(OUTFITS, g)[0];
    const hair = HAIRS[L2.hair] && HAIRS[L2.hair].mf.includes(g) ? L2.hair : forG(HAIRS, g).filter((k) => k !== "none")[0];
    const oc = outfit === L2.outfit ? L2.oc : [L2.oc[0] || OUTFITS[outfit].colors[0], ...OUTFITS[outfit].colors.slice(1)];
    return { ...L2, body: g + L2.body.slice(1), outfit, oc, hair };
  }
  var PALETTE = {
    skin: ["#f8dcc4", "#f0c8a6", "#e2b08a", "#cf9a70", "#b97f56", "#a06a45", "#85543a", "#6d432c", "#553322", "#3f261a"],
    hairColor: ["#151313", "#2b1d14", "#47301f", "#6b4126", "#8e5a32", "#b78450", "#d8b884", "#e8d8b4", "#9a9a98", "#d9d7d2", "#8a3a22", "#7b2840", "#2f4f7a"],
    cloth: ["#1c1d22", "#2b2f36", "#4a5566", "#8a9bb0", "#1f2b44", "#2c4f84", "#3d5677", "#cfe0f0", "#11706f", "#2f5d50", "#5d7a3a", "#8a6a3a", "#b9a37c", "#5a4a36", "#6b2d3a", "#a23b3b", "#c46a3c", "#d9a441", "#7a5c9e", "#d98aa0", "#e9e6df", "#f2f1ec"],
    shoe: ["#1b1b1d", "#3b2a1e", "#6a4a2e", "#8a8f96", "#e9e6df", "#6b2d3a"],
    eye: ["#3b2a1e", "#5a3c22", "#4a6a3a", "#3d6a8a", "#7a8a96"]
  };
  function pickW(r, items) {
    let t = items.reduce((a, [, w]) => a + w, 0) * r();
    for (const [v, w] of items) {
      if ((t -= w) <= 0) return v;
    }
    return items[0][0];
  }
  function makeLook(r, opts = {}) {
    const g = r() < 0.5 ? "m" : "f";
    const build2 = pickW(r, [["slim", 26], ["avg", 40], ["heavy", 22], ["large", 12]]);
    const fits = (mf, w) => mf.includes(g) ? w : 0;
    const outfits = Object.entries(OUTFITS).map(([k, o]) => [k, fits(o.mf, opts.business === false ? o.kind === "casual" ? 3 : 1 : o.kind === "business" ? 4 : o.kind === "casual" ? 1.2 : 0.3)]);
    const outfit = pickW(r, outfits);
    const hair = pickW(r, Object.entries(HAIRS).map(([k, h2]) => [k, h2.mf.includes(g) ? 1 : 0]));
    const pc = (a) => a[Math.floor(r() * a.length)];
    const skin = pc(PALETTE.skin);
    const age = r();
    const hc = age > 0.85 ? pc(["#9a9a98", "#d9d7d2"]) : pc(PALETTE.hairColor.slice(0, 8));
    const base2 = OUTFITS[outfit].colors;
    const oc = base2.map((c, i) => i === 0 && r() < 0.7 && OUTFITS[outfit].kind !== "active" ? pc(PALETTE.cloth) : c);
    return { v: 3, body: `${g}_${build2}`, ht: Math.round((0.92 + r() * 0.16 + (g === "m" ? 0.02 : -0.02)) * 100) / 100, outfit, oc, shoe: base2.length && OUTFITS[outfit].kind === "active" ? "#e9e6df" : pc(PALETTE.shoe.slice(0, 3)), hair, hairColor: hc, skin, eye: pc(PALETTE.eye) };
  }
  function upgradeLook(l, seed = 0.5) {
    if (l && l.v === 3) return l;
    if (l && l.v === 2) {
      const g2 = (l.body || "m")[0], kind = { business: "business", casual: "casual", formal: "formal", active: "active" }[OLD_KIND[l.outfit] || "business"];
      const pool = Object.keys(OUTFITS).filter((k) => OUTFITS[k].mf === g2);
      const same = pool.filter((k) => OUTFITS[k].kind === kind);
      const outfit2 = (same.length ? same : pool)[Math.floor((seed || 0.5) * 997) % (same.length || pool.length)];
      const hairs = Object.keys(HAIRS).filter((k) => k !== "none" && HAIRS[k].mf === g2);
      const hair2 = hairs[Math.floor((seed || 0.5) * 7919) % hairs.length];
      const oc = [l.oc && l.oc[0] || OUTFITS[outfit2].colors[0], ...OUTFITS[outfit2].colors.slice(1)];
      return { ...l, v: 3, outfit: outfit2, oc, hair: hair2 };
    }
    let s = Math.floor((seed || 0.37) * 2147483646) + 1;
    const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    const base2 = makeLook(r);
    if (!l) return base2;
    const fem = l.outfit === "Dress" || l.hair === "Long" || l.hair === "Bun" ? true : l.hair === "Buzz" || l.hair === "Bald" ? false : base2.body.startsWith("f");
    const g = fem ? "f" : "m";
    const hair = { Short: fem ? "bob01" : "short01", Buzz: "short04", "Side part": fem ? "bob02" : "short02", Long: "long01", Bun: "rehmanpolanski_hair_bun_brown", Curly: "afro01", Bald: "none" }[l.hair] || base2.hair;
    const outfit = { Suit: fem ? "toigo_female_suit" : "male_elegantsuit01", Blazer: fem ? "toigo_female_double-breasted_suit" : "toigo_male_double-breasted_suit", Polo: "male_casualsuit06", Hoodie: fem ? "female_casualsuit02" : "male_casualsuit05", Dress: "toigo_halter_dress_midi" }[l.outfit] || base2.outfit;
    const v2 = { ...base2, v: 2, body: g + base2.body.slice(1), outfit, hair, oc: [l.outfitColor || OUTFITS[base2.outfit].colors[0]], hairColor: l.hairColor || base2.hairColor, skin: l.skin || base2.skin };
    return upgradeLook(v2, seed);
  }
  var OLD_KIND = {
    male_elegantsuit01: "business",
    "toigo_male_double-breasted_suit": "business",
    toigo_suit_with_jacket_and_bowtie: "business",
    toigo_suit_with_dinner_jacket: "formal",
    toigo_female_suit: "business",
    "toigo_female_double-breasted_suit": "business",
    female_elegantsuit01: "business",
    male_casualsuit03: "business",
    male_casualsuit05: "casual",
    male_casualsuit06: "casual",
    male_casualsuit01: "casual",
    male_casualsuit02: "casual",
    male_casualsuit04: "active",
    female_casualsuit01: "casual",
    female_casualsuit02: "casual",
    female_sportsuit01: "active",
    toigo_halter_dress_midi: "formal",
    toigo_dress_with_tiered_skirt: "formal",
    toigo_cut_out_dress: "formal",
    male_worksuit01: "casual"
  };

  // src/core/modifiers.ts
  var Breakdown = class {
    constructor(label) {
      this.label = label;
      __publicField(this, "parts", []);
    }
    add(label, value) {
      if (value && isFinite(value)) this.parts.push({ label, value, kind: "add" });
      return this;
    }
    mul(label, factor) {
      if (factor !== 1 && isFinite(factor)) this.parts.push({ label, value: factor, kind: "mul" });
      return this;
    }
    raw() {
      let v = 0;
      for (const p of this.parts) if (p.kind === "add") v += p.value;
      for (const p of this.parts) if (p.kind === "mul") v *= p.value;
      return v;
    }
    clamped(min, max) {
      return Math.max(min, Math.min(max, this.raw()));
    }
  };
  var clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // src/sim/partners.ts
  var EXEC_NAMES = ["Dana Whitcombe", "Marcus Feld", "Priya Natarajan", "Colin Ashby", "Renee Castillo", "Walt Brennan", "Simone Achebe", "Greg Halvorsen"];
  var TITLES = ["SVP, Civilian Growth", "VP, Defense Capture", "Chief Growth Officer", "VP, Strategic Partnerships", "SVP, Health Programs", "VP, Small Business Liaison", "President, Federal Group", "VP, Teaming and Alliances"];
  var FOCUS = ["Army and missile defense", "Civilian IT modernization", "Intelligence community", "Navy and DHS", "Health IT at VA and HHS", "Cyber for DoD", "Space and NASA", "Logistics and DLA"];
  var PRIME_PROFILES = PRIMES.map((co, i) => ({
    co,
    exec: EXEC_NAMES[i % EXEC_NAMES.length],
    title: TITLES[i % TITLES.length],
    likes: ["golf", "dinner", "data"][i % 3],
    focus: FOCUS[i % FOCUS.length],
    size: ["$9B revenue", "$6B revenue", "$14B revenue", "$7B revenue", "$3B revenue", "$5B revenue", "$6B revenue", "$2B revenue"][i % 8],
    seed: 9100 + i * 37
  }));
  var profileOf = (co) => PRIME_PROFILES.find((p) => p.co === co);
  var TIERS = [
    { at: 0, name: "Stranger", perk: "They do not know your company." },
    { at: 15, name: "Acquaintance", perk: "Takes your calls. Occasional teaming invitations." },
    { at: 35, name: "Trusted sub", perk: "Invites you onto their bids with a head start and better win odds." },
    { at: 60, name: "Preferred partner", perk: "Guaranteed work share: you start their pursuits with strong capture." },
    { at: 80, name: "Mentor", perk: "Mentor-protege: they lend past performance on your own prime bids." }
  ];
  function prel(co) {
    const S = G.S;
    return S.partners?.[co]?.rel || 0;
  }
  function tierOf(r) {
    let t = TIERS[0];
    for (const x of TIERS) if (r >= x.at) t = x;
    return t;
  }
  function addPrel(co, amt) {
    const S = G.S;
    S.partners = S.partners || {};
    const p = S.partners[co] = S.partners[co] || { rel: 0, last: S.day, met: 0 };
    const before = tierOf(p.rel);
    p.rel = Math.max(0, Math.min(100, p.rel + amt * (amt > 0 ? 1 - p.rel / 115 : 1)));
    p.last = S.day;
    const after = tierOf(p.rel);
    if (after.at > before.at) {
      log(`${co} now sees you as a ${after.name.toLowerCase()}. ${after.perk}`, "big");
      toast(`${co}: ${after.name}`);
    }
  }
  function mentors() {
    return PRIMES.filter((c) => prel(c) >= 80).length;
  }
  var OUTINGS = {
    call: { label: "Video call", cost: 0, e: 6, h: 1, gain: 3, min: 0, why: "A quick call keeps you on their radar." },
    lunch: { label: "Lunch", cost: 138.6, e: 8, h: 1.5, gain: 8, min: 10, why: "In person lands far better than a call." },
    golf: { label: "Golf outing", cost: 265, e: 20, h: 4, gain: 15, min: 30, why: "Four hours with an executive away from email." },
    dinner: { label: "Dinner at the Wharf", cost: 312.4, e: 12, h: 3, gain: 13, min: 30, why: "Steak and a long talk about where they are going next." },
    casino: { label: "Night at the casino", cost: 850, e: 15, h: 4, gain: 16, min: 15, why: "Blackjack and a late steak. Some executives love it." },
    charter: { label: "Charter a boat", cost: 1240, e: 14, h: 5, gain: 18, min: 30, why: "An afternoon on the water with nobody else to talk to." },
    yacht: { label: "Day on their yacht", cost: 0, e: 12, h: 6, gain: 22, min: 60, why: "They invited you. This is where the real conversations happen." }
  };
  var PARTNER_OUTINGS = OUTINGS;
  function partnerOuting(co, kind, spend3, bdSkill, delegateName) {
    const S = G.S, o = OUTINGS[kind], p = profileOf(co);
    if (!o || !p) return "Unknown.";
    const r = prel(co);
    if (r < o.min) return `${p.exec} does not know you well enough for that yet (relationship ${o.min} needed, you have ${Math.round(r)}).`;
    const last = S.partners?.[co]?.touch;
    if (last === S.day) return `You already saw ${p.exec} today.`;
    if (S.cash < o.cost) return `Not enough cash (${money(o.cost)}).`;
    if (!delegateName) {
      const e = spend3(o.e, o.h);
      if (e) return e;
    }
    if (o.cost) post(S, { d: S.day, a: "bd", pl: -o.cost, cash: -o.cost, m: `${o.label} with ${p.exec} (${co})` });
    const likes = p.likes === "golf" && kind === "golf" || p.likes === "dinner" && (kind === "dinner" || kind === "casino") || p.likes === "data" && kind === "lunch";
    const gain2 = o.gain * (0.7 + bdSkill * 0.06) * (likes ? 1.35 : 1) * (delegateName ? 0.8 : 1);
    addPrel(co, gain2);
    S.partners[co].touch = S.day;
    S.partners[co].met = (S.partners[co].met || 0) + 1;
    let extra = "";
    if (G.rng.chance(0.12 + prel(co) / 250)) {
      invite(co, 21);
      extra = ` ${p.exec.split(" ")[0]} asked you to come by their office to talk about a bid.`;
    }
    log(`${delegateName ? delegateName + " had" : "You had"} ${o.label.toLowerCase()} with ${p.exec}, ${p.title} at ${co}. Relationship +${Math.round(gain2)}${likes ? " (they love this)" : ""}.${extra}`, "good");
    changed();
    return "";
  }
  function dailyPartners() {
    const S = G.S;
    if (!S.partners) return;
    for (const co of PRIMES) {
      const p = S.partners[co];
      if (!p) continue;
      if (S.day - p.last > 21) p.rel = Math.max(0, p.rel - 0.15);
      const r = p.rel;
      if (S.exclusive && S.exclusive.until >= S.day && S.exclusive.co !== co) continue;
      if (r >= 35 && G.rng.chance((r - 25) / 1400)) {
        const o = genOpp({ tier: "sub", seen: "network" });
        o.prime = co;
        o.tracked = true;
        o.capture = r >= 60 ? 55 + r * 0.3 : 30 + r * 0.3;
        o.due = S.day + G.rng.int(14, 24);
        S.opps.push(o);
        log(`${profileOf(co).exec} at ${co} wants you on their team for ${o.title}${r >= 60 ? " with a guaranteed work share" : ""}.`, "good");
        toast(`${co} invited you to a bid`);
      }
    }
  }
  function execLookSeed(co) {
    return profileOf(co)?.seed ?? Math.floor(hash01(co.length) * 1e3);
  }
  function valuation() {
    const S = G.S;
    const ttm3 = (S.months || []).slice(-12).reduce((a, m) => a + (m.pl?.revenue || 0), 0);
    return Math.round(ttm3 * 0.9 + Math.max(0, S.cash));
  }
  var decisions = () => {
    var _a;
    return (_a = G.S).decisions || (_a.decisions = []);
  };
  var openDecisions = () => decisions().filter((d) => d.until >= G.S.day);
  function propose() {
    const S = G.S, rng = G.rng;
    const warm = PRIMES.filter((c) => prel(c) >= 15);
    if (!warm.length) return null;
    const co = rng.pick(warm), r = prel(co), p = profileOf(co), first2 = p.exec.split(" ")[0];
    const kinds = ["poach"];
    const benched = S.employees.filter((x) => x.assign === "bench" && FUNCTIONS[x.fn]?.bill && x.skill >= 4);
    if (benched.length) kinds.push("favor", "favor");
    if (r >= 35) kinds.push("exclusive", "drop");
    if (r >= 60) kinds.push("equity");
    const kind = rng.pick(kinds);
    const base2 = { id: rng.id(), co, kind, until: S.day + 10 };
    if (kind === "poach") {
      const e = [...S.employees].filter((x) => x.skill >= 6).sort((a, b) => b.skill - a.skill)[0];
      if (!e) return null;
      const fee = Math.round(e.salary * 0.25);
      return {
        ...base2,
        title: `${co} wants ${e.name}`,
        data: { eid: e.id, fee },
        text: `${p.exec} calls: "Your ${titleOf(e)}, ${e.name}, would be a great fit on one of our programs. We'd pay you a ${money(fee)} placement fee and owe you one."`,
        options: [{ label: `Let ${e.name.split(" ")[0]} go for ${money(fee)}`, note: `Relationship +12. You lose a skill ${e.skill} employee.` }, { label: "Keep them", note: "Relationship -4. They hear you fought for them: morale +8." }]
      };
    }
    if (kind === "favor") {
      const e = rng.pick(benched), months = rng.pick([2, 3]), annual = Math.round(e.salary * 1.85 / 1e3) * 1e3;
      return {
        ...base2,
        title: `${co} needs a ${FUNCTIONS[e.fn].noun.toLowerCase()}`,
        data: { eid: e.id, months, annual },
        text: `${p.exec} calls: "One of our programs just lost a ${FUNCTIONS[e.fn].noun.toLowerCase()} and the customer is watching. Can we borrow ${e.name} for ${months} months? We'll pay time and materials, about ${money(annual / 12)} a month."`,
        options: [{ label: `Lend ${e.name.split(" ")[0]} for ${months} months`, note: `A short subcontract with ${co}. They come off the bench and bill. Relationship +8.` }, { label: "Not right now", note: "Relationship -3." }]
      };
    }
    if (kind === "exclusive") {
      const rival = rng.pick(PRIMES.filter((c) => c !== co));
      return {
        ...base2,
        title: `${co} asks for exclusivity`,
        data: { rival },
        text: `${p.exec} wants you exclusive on their team for the next year, which means no teaming with ${rival}.`,
        options: [{ label: "Go exclusive", note: `Relationship +14 with ${co}, -20 with ${rival}.` }, { label: "Stay independent", note: "Relationship -5." }]
      };
    }
    if (kind === "drop") {
      const o = S.opps.find((x) => x.tracked && x.tier !== "sub" && x.tier !== "vehicle" && x.tier !== "micro" && x.value >= 1e6);
      if (!o) return null;
      return {
        ...base2,
        title: `${co} wants your seat on ${o.title}`,
        data: { oid: o.id },
        text: `${first2} heard you are chasing ${o.title} as a prime. ${co} is bidding it too and wants you on their team instead, with a guaranteed 30% work share.`,
        options: [{ label: "Team with them", note: "Your prime pursuit becomes a sub role with strong capture, at 30% of the value." }, { label: "Compete as a prime", note: "Relationship -8. They will be your competitor." }]
      };
    }
    const val = Math.max(5e5, valuation()), amt = Math.round(val * 0.2 / 1e3) * 1e3;
    return {
      ...base2,
      title: `${co} offers to invest`,
      data: { amt },
      text: `${p.exec} wants a strategic stake: ${money(amt)} for 20% of your company. Cash in the bank today, a partner who wants you to win, and a smaller slice of the company for you.`,
      options: [{ label: `Take ${money(amt)}`, note: "Cash goes to the company. Your ownership drops to 80% of what it was." }, { label: "Stay independent", note: "No change." }]
    };
  }
  function dailyDecisions() {
    const S = G.S;
    S.decisions = decisions().filter((d2) => d2.until >= S.day);
    if (openDecisions().length >= 2 || !G.rng.chance(1 / 45)) return;
    const d = propose();
    if (!d) return;
    decisions().push(d);
    log(`${d.title}. Open Partners to decide.`, "big");
    toast(d.title);
  }
  function decide(id, choice) {
    const S = G.S, d = decisions().find((x) => x.id === id);
    if (!d) return "That offer expired.";
    S.decisions = decisions().filter((x) => x.id !== id);
    const yes = choice === 0;
    if (d.kind === "poach") {
      const e = S.employees.find((x) => x.id === d.data.eid);
      if (!e) return "They already left.";
      if (yes) {
        S.employees = S.employees.filter((x) => x !== e);
        post(S, { d: S.day, a: "fees", pl: d.data.fee, cash: d.data.fee, m: `Placement fee from ${d.co}: ${e.name}` });
        addPrel(d.co, 12);
        log(`${e.name} joined ${d.co}. They paid ${money(d.data.fee)} and owe you a favor.`, "good");
      } else {
        addPrel(d.co, -4);
        e.morale = Math.min(100, e.morale + 8);
        log(`You kept ${e.name}. Word got around that you fought for them.`);
      }
    } else if (d.kind === "favor") {
      const e = S.employees.find((x) => x.id === d.data.eid);
      if (!yes) {
        addPrel(d.co, -3);
        log(`You told ${d.co} you could not spare anyone right now.`);
      } else if (!e || e.assign !== "bench") return "They are no longer on the bench.";
      else {
        const c = { id: G.rng.id(), title: `Staff support for ${d.co}`, agency: "army", tier: "sub", annual: d.data.annual, months: d.data.months, monthsDone: 0, lcats: [{ fn: e.fn, n: 1 }], selfDays: 0, cpars: [], avgCpars: 0, prime: d.co, setAside: "Sub", startDay: S.day, badMonths: 0, favor: true };
        S.contracts.push(c);
        e.assign = "c:" + c.id;
        staffChanged();
        addPrel(d.co, 8);
        log(`${e.name} is helping ${d.co} for ${d.data.months} months on a time-and-materials subcontract.`, "good");
      }
    } else if (d.kind === "exclusive") {
      if (yes) {
        addPrel(d.co, 14);
        addPrel(d.data.rival, -20);
        S.exclusive = { co: d.co, until: S.day + 365 };
        log(`You are now exclusive with ${d.co} for a year.`, "good");
      } else {
        addPrel(d.co, -5);
        log(`You told ${d.co} you stay independent.`);
      }
    } else if (d.kind === "drop") {
      const o = S.opps.find((x) => x.id === d.data.oid);
      if (!o) return "That pursuit is gone.";
      if (yes) {
        o.tier = "sub";
        o.prime = d.co;
        o.value = Math.round(o.value * 0.3);
        o.capture = Math.max(o.capture, 55);
        o.setAside = "Sub";
        o.lcats = o.lcats.map((l) => ({ ...l, n: Math.max(0.5, Math.round(l.n * 0.3 * 2) / 2) }));
        addPrel(d.co, 8);
        log(`You joined ${d.co}'s team on ${o.title}.`, "good");
      } else {
        addPrel(d.co, -8);
        o.rivalPrime = d.co;
        log(`You will compete with ${d.co} on ${o.title}.`);
      }
    } else if (d.kind === "equity") {
      if (yes) {
        post(S, { d: S.day, a: "equity", pl: 0, cash: d.data.amt, m: `Equity investment from ${d.co} (20%)` });
        S.ownership = (S.ownership ?? 1) * 0.8;
        addPrel(d.co, 10);
        log(`${d.co} invested ${money(d.data.amt)} for 20%. You now own ${Math.round(S.ownership * 100)}% of the company.`, "big");
      } else log(`You turned down ${d.co}'s investment.`);
    }
    changed();
    return "";
  }

  // src/sim/people.ts
  var rivalName = () => {
    const r = G.rng.pick(RIVALS);
    return r.name || r;
  };
  function randomLook() {
    return makeLook(() => G.rng.next());
  }
  var randomName = () => G.rng.pick(FIRST) + " " + G.rng.pick(LAST);
  function salaryFor(fn, level, clearance) {
    const L2 = levelOf(level);
    return Math.round(G.rng.range(L2.min, L2.max) * FN_PAY_MULT[fn] * (BALANCE.people.clearancePremium[clearance] || 1) / 1e3) * 1e3;
  }
  function neededFunctions() {
    return G.S.contracts.flatMap((c) => coverage(c).cov < 1 ? c.lcats.map((l) => l.fn) : []);
  }
  function genCandidate() {
    const S = G.S, rng = G.rng, rq = wsCount("recruit");
    const need = neededFunctions();
    const fn = need.length && rng.chance(0.5 + Math.min(0.3, rq * 0.1)) ? rng.pick(need) : rng.pick(FN_IDS);
    const maxIdx = clamp(2 + Math.floor(S.rep / 11) + Math.floor(rq), 2, LEVELS.length - 1);
    const lvIdx = Math.min(maxIdx, Math.floor(Math.pow(rng.next(), 1.6) * (maxIdx + 1)));
    const L2 = LEVELS[lvIdx];
    const clear = rng.chance(0.25 + rq * 0.05) ? rng.chance(0.35) ? "TS/SCI" : "Secret" : "None";
    const tl = titlesFor(fn, L2.id);
    return {
      id: rng.id(),
      name: randomName(),
      fn,
      level: L2.id,
      title: tl.length ? rng.pick(tl) : void 0,
      skill: clamp(rng.int(L2.skill[0], L2.skill[1]) + (rq > 1 ? 1 : 0), 1, 10),
      salary: salaryFor(fn, L2.id, clear),
      clearance: clear,
      look: randomLook(),
      morale: 70,
      mode: "remote",
      assign: FUNCTIONS[fn].ws,
      wantsMode: rng.pick(["remote", "hybrid", "hybrid", "onsite", "any"])
    };
  }
  function refreshCandidates() {
    const P4 = BALANCE.people, n = Math.min(P4.candidatesMax, P4.candidatesBase + Math.floor(wsCount("recruit") * P4.candidatesPerRecruiter));
    const met = G.S.candidates.filter((c) => c.met);
    G.S.candidates = [...met, ...Array.from({ length: n }, genCandidate)];
  }
  function hireFee(c) {
    return c.level === "intern" ? 0 : Math.round(c.salary * (wsCount("recruit") >= 1 ? BALANCE.people.placementFeeWithRecruiter : BALANCE.people.placementFee));
  }
  function hire(cid, mode) {
    const S = G.S, c = S.candidates.find((x) => x.id === cid);
    if (!c) return;
    const L2 = levelOf(c.level);
    if (S.rep < L2.rep) {
      toast(`${c.name} wants a company with reputation ${L2.rep}+`, "bad");
      return;
    }
    if (mode !== "remote" && seatsUsed() >= totalSeats()) {
      toast("No free seats. Lease a bigger office or hire remote.", "bad");
      return;
    }
    if (c.wantsMode !== "any" && c.wantsMode !== mode && G.rng.chance(0.5)) {
      toast(`${c.name} turned it down. They wanted ${c.wantsMode}.`, "bad");
      S.candidates = S.candidates.filter((x) => x.id !== cid);
      return;
    }
    const fee = hireFee(c);
    if (S.cash < fee) {
      toast(`The placement fee is ${money(fee)}. Not enough cash.`, "bad");
      return;
    }
    if (fee) post(S, { d: S.day, a: "recruiting", pl: -fee, cash: -fee, m: "Placement fee: " + c.name });
    c.mode = mode;
    c.hiredDay = S.day;
    c.morale = c.wantsMode === mode || c.wantsMode === "any" ? 78 : 62;
    S.candidates = S.candidates.filter((x) => x.id !== cid);
    S.employees.push(c);
    S.stats.hires++;
    log(`You hired ${c.name} as ${titleOf(c)} at ${money(c.salary)}${fee ? ` (placement fee ${money(fee)})` : ""}.`, "good");
  }
  function fire(eid) {
    const S = G.S, e = S.employees.find((x) => x.id === eid);
    if (!e) return;
    S.employees = S.employees.filter((x) => x.id !== eid);
    const sev = Math.round(e.salary / 52 * BALANCE.people.severanceWeeks);
    post(S, { d: S.day, a: "severance", pl: -sev, cash: -sev, m: "Severance: " + e.name });
    S.employees.forEach((o) => o.morale = clamp(o.morale - 3, 0, 100));
    log(`You let ${e.name} go with ${BALANCE.people.severanceWeeks} weeks severance.`, "bad");
  }
  function setAssign(eid, a) {
    staffChanged();
    const e = G.S.employees.find((x) => x.id === eid);
    if (e) {
      e.assign = a;
      if (e.split === a.slice(2) || !a.startsWith("c:")) delete e.split;
    }
  }
  function setSplit(eid, cid) {
    const S = G.S, e = S.employees.find((x) => x.id === eid);
    if (!e) return "Gone.";
    if (!cid) {
      delete e.split;
      staffChanged();
      return "";
    }
    if (!e.assign.startsWith("c:")) return "Put them on a contract first.";
    if (e.assign === "c:" + cid) return "That is already their contract.";
    if (!S.contracts.some((c) => c.id === cid && !c.terminated)) return "No such contract.";
    e.split = cid;
    staffChanged();
    return "";
  }
  function setMode(eid, m) {
    const e = G.S.employees.find((x) => x.id === eid);
    if (!e) return;
    if (m !== "remote" && e.mode === "remote" && seatsUsed() >= totalSeats()) {
      toast("No free seats.", "bad");
      return;
    }
    e.mode = m;
    e.morale = clamp(e.morale + (e.wantsMode === m ? 5 : e.wantsMode === "any" ? 0 : -8), 0, 100);
  }
  function dailyPeople() {
    const S = G.S, P4 = BALANCE.people, ctx = { hr: wsCount("hr"), ops: wsCount("ops") };
    for (const e of S.employees) {
      const target = moraleTarget(e, ctx).raw();
      e.morale = clamp(e.morale + (target - e.morale) * P4.moraleDrift + G.rng.range(-1.5, 1.5), 0, 100);
      const ex = e;
      if (ex.flight && S.day > ex.flight) {
        delete ex.flight;
        ex.quit = true;
        S.stats.quits++;
        (S.exits || (S.exits = [])).push({ d: S.day, why: "Took a competing offer", fn: e.fn });
        log(`${e.name} left for a competitor. Nobody countered.`, "bad");
        continue;
      }
      if (ex.flight) continue;
      if (e.morale < P4.quitBelow && e.skill >= 7 && !(ex.countered && S.day - ex.countered < 365) && openIssues().length < 3 && G.rng.chance(P4.quitChance)) {
        counterIssue(e, rivalName());
        continue;
      }
      if (e.morale < P4.quitBelow && G.rng.chance(P4.quitChance)) {
        e.quit = true;
        S.stats.quits++;
        const worst = moraleTarget(e, ctx).parts.filter((p) => p.kind === "add" && p.value < 0).sort((a, b) => a.value - b.value)[0];
        const why = worst ? worst.label : "Pay and growth elsewhere";
        const ex2 = S.exits || (S.exits = []);
        ex2.push({ d: S.day, why, fn: e.fn });
        if (ex2.length > 60) ex2.shift();
        log(`${e.name} (${titleOf(e)}) resigned. Morale was ${Math.round(e.morale)}. Exit interview: ${why.toLowerCase()}.`, "bad");
      }
    }
    S.employees = S.employees.filter((e) => !e.quit);
  }
  function exitReasons() {
    const S = G.S, m = /* @__PURE__ */ new Map();
    for (const x of S.exits || []) if (S.day - x.d <= 365) m.set(x.why, (m.get(x.why) || 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }
  function marketPay(fn, level, clearance) {
    const L2 = levelOf(level);
    return Math.round((L2.min + L2.max) / 2 * FN_PAY_MULT[fn] * (BALANCE.people.clearancePremium[clearance] || 1) / 1e3) * 1e3;
  }
  function reqRate(r) {
    const P4 = BALANCE.people, S = G.S;
    return P4.reqBaseRate * Math.pow(r.salary / marketPay(r.fn, r.level, r.clearance), P4.reqSalaryExp) * (1 + S.rep / P4.reqRepDiv) * (1 + wsCount("recruit") * P4.reqRecruiter) * (hasPerk("magnet") ? 1.2 : 1) * (hasCap("brand") ? 1.2 : 1) * (r.posting === "boards" ? P4.reqBoards : r.posting === "agency" ? P4.reqAgency : 1) * (P4.reqClearance[r.clearance] ?? 1) * (P4.reqLevel[r.level] ?? 1);
  }
  var hiringBandwidth = () => Math.floor((hasCap("onboard") ? 3 : 0) + BALANCE.people.onboardFounder + wsCount("recruit") * BALANCE.people.onboardRecruiter + wsCount("hr") * BALANCE.people.onboardHr);
  var hiringLoad = () => G.S.employees.filter((e) => e.hiredDay != null && e.hiredDay > G.S.day - 30 && !e.viaAgency).length;
  function openReq(spec) {
    const S = G.S, L2 = levelOf(spec.level);
    if (S.rep < L2.rep) {
      toast(`${L2.name} candidates expect a company with reputation ${L2.rep}+`, "bad");
      return null;
    }
    const r = {
      id: G.rng.id(),
      fn: spec.fn,
      level: spec.level,
      clearance: spec.clearance,
      mode: spec.mode,
      salary: spec.salary,
      seats: spec.seats || 1,
      posting: spec.posting || "free",
      opened: S.day,
      applicants: [],
      acc: 0,
      title: spec.title || defaultTitle(spec.fn, spec.level) || void 0
    };
    S.reqs.push(r);
    log(`You posted a requisition for ${titleOf(r)} at ${money(r.salary)}.`);
    return r;
  }
  function closeReq(rid) {
    G.S.reqs = G.S.reqs.filter((r) => r.id !== rid);
  }
  function genApplicant(r) {
    const S = G.S, rng = G.rng, L2 = levelOf(r.level), mid = marketPay(r.fn, r.level, r.clearance);
    const skill = clamp(rng.int(L2.skill[0] - 1, L2.skill[1]) + (S.rep > 50 && rng.chance(0.3) ? 1 : 0), 1, 10);
    return {
      id: rng.id(),
      name: randomName(),
      fn: r.fn,
      level: r.level,
      title: r.title,
      skill,
      salary: r.salary,
      clearance: r.clearance,
      look: randomLook(),
      morale: 72,
      mode: r.mode,
      assign: FUNCTIONS[r.fn].ws,
      wantsMode: rng.pick(["remote", "hybrid", "hybrid", "onsite", "any"]),
      hub: rng.chance(BALANCE.people.hubShare),
      known: false,
      ask: Math.round(mid * rng.range(0.9, 1.15) / 1e3) * 1e3,
      applied: S.day
    };
  }
  function skillGuess(p) {
    return p.known ? String(p.skill) : `${Math.max(1, p.skill - 2)}\u2013${Math.min(10, p.skill + 2)}`;
  }
  function interview(rid, aid) {
    const S = G.S, r = S.reqs.find((x) => x.id === rid), a = r?.applicants.find((x) => x.id === aid);
    if (!a) return "Gone.";
    if (a.known) return "Already interviewed.";
    return "";
  }
  function acceptChance(r, a) {
    const modeOk = a.wantsMode === "any" || a.wantsMode === r.mode;
    return clamp(0.55 + (r.salary - (a.ask || r.salary)) / (a.ask || r.salary) * 3 + (modeOk ? 0.15 : -0.25) + G.S.rep / 400, 0.05, 0.97);
  }
  function offer(rid, aid) {
    const S = G.S, r = S.reqs.find((x) => x.id === rid), a = r?.applicants.find((x) => x.id === aid);
    if (!r || !a) return;
    if (r.mode !== "remote" && seatsUsed() >= totalSeats()) {
      toast("No free seats. Lease a bigger office or make it remote.", "bad");
      return;
    }
    const fee = r.posting === "agency" && r.level !== "intern" ? Math.round(r.salary * BALANCE.people.reqAgencyFee) : 0;
    if (S.cash < fee) {
      toast(`The recruiting firm's fee is ${money(fee)}. Not enough cash.`, "bad");
      return;
    }
    if (r.posting !== "agency" && hiringLoad() >= hiringBandwidth()) {
      toast(`Your team has onboarded ${hiringLoad()} people in 30 days and is at capacity (${hiringBandwidth()}). Hire a recruiter or HR, or use a staffing agency.`, "bad");
      return;
    }
    r.applicants = r.applicants.filter((x) => x.id !== aid);
    if (!G.rng.chance(acceptChance(r, a))) {
      log(`${a.name} declined your offer${(a.ask || 0) > r.salary ? ` (they wanted ${money(a.ask)})` : a.wantsMode !== r.mode && a.wantsMode !== "any" ? ` (they wanted ${a.wantsMode})` : ""}.`, "bad");
      toast(`${a.name} declined`, "bad");
      return;
    }
    if (fee) post(S, { d: S.day, a: "recruiting", pl: -fee, cash: -fee, m: "Recruiting firm fee: " + a.name });
    a.salary = r.salary;
    a.mode = r.mode;
    a.hiredDay = S.day;
    if (r.posting === "agency") a.viaAgency = true;
    a.morale = a.wantsMode === r.mode || a.wantsMode === "any" ? 78 : 64;
    a.known = true;
    if (r.forC && S.contracts.some((c) => c.id === r.forC && !c.terminated)) {
      a.assign = "c:" + r.forC;
      staffChanged();
    }
    S.employees.push(a);
    S.stats.hires++;
    log(`${a.name} accepted: ${titleOf(a)} at ${money(a.salary)}${fee ? ` (firm fee ${money(fee)})` : ""}.`, "good");
    toast(`${a.name} accepted your offer`);
    r.seats--;
    if (r.seats <= 0) closeReq(r.id);
  }
  function dailyReqs() {
    const S = G.S, P4 = BALANCE.people, screen = wsCount("recruit") >= 0.5;
    for (const r of S.reqs) {
      r.acc += reqRate(r);
      while (r.acc >= 1) {
        r.acc -= 1;
        r.applicants.push(genApplicant(r));
      }
      if (G.rng.chance(r.acc)) {
        r.acc = 0;
        r.applicants.push(genApplicant(r));
      }
      for (const a of r.applicants) if (screen && !a.known && S.day - (a.applied || 0) >= P4.screenDays) a.known = true;
      const gone = r.applicants.filter((a) => S.day - (a.applied || 0) > P4.applicantDays);
      if (gone.length) r.applicants = r.applicants.filter((a) => !gone.includes(a));
    }
    if (wsCount("recruit") >= 1) {
      for (const r of [...S.reqs]) {
        if (r.auto === false) continue;
        if (r.posting !== "agency" && hiringLoad() >= hiringBandwidth()) continue;
        const min = r.minSkill || 5;
        const best = r.applicants.filter((a) => a.known && a.skill >= min).sort((a, b) => b.skill - a.skill)[0];
        if (best) {
          log(`Your recruiter made an offer to ${best.name} for the ${FUNCTIONS[r.fn].noun.toLowerCase()} opening.`);
          offer(r.id, best.id);
        }
      }
    }
  }
  function setReqAuto(rid, on) {
    const r = G.S.reqs.find((x) => x.id === rid);
    if (r) r.auto = on;
  }
  function staffingGaps() {
    const S = G.S, out = [];
    for (const c of S.contracts) {
      if (c.terminated) continue;
      if (coverage(c).cov >= 0.999) continue;
      const staff = S.employees.filter((e) => e.assign === "c:" + c.id || e.split === c.id), sh = (e) => timeShare(e);
      const used = /* @__PURE__ */ new Set();
      for (const l of c.lcats) for (const e of staff) if (e.fn === l.fn) used.add(e.id);
      for (const l of c.lcats) {
        let have = staff.filter((e) => e.fn === l.fn).reduce((a, e) => a + sh(e), 0) + (l === c.lcats[0] ? Math.floor(c.selfDays / BALANCE.delivery.fteDays) : 0);
        for (const e of staff) if (have < l.n && !used.has(e.id) && altOf(e) === l.fn) {
          used.add(e.id);
          have += sh(e);
        }
        if (have < l.n - 0.01) out.push({ c, fn: l.fn, short: Math.ceil(l.n - have) });
      }
    }
    return out.sort((x, y) => (y.c.badMonths || 0) - (x.c.badMonths || 0));
  }
  function crossTrain(eid, fn) {
    const S = G.S, e = S.employees.find((x) => x.id === eid), D = BALANCE.delivery;
    if (!e) return "Gone.";
    if (!(ADJACENT[e.fn] || []).includes(fn)) return "Too far from what they do now.";
    if (e.xtrain) return "Already in training.";
    if (S.cash < D.crossTrainCost) return `Training costs ${money(D.crossTrainCost)}.`;
    post(S, { d: S.day, a: "training", pl: -D.crossTrainCost, cash: -D.crossTrainCost, m: `Cross-training: ${e.name}` });
    const days = Math.round(D.crossTrainDays * (hasAmenity("train") ? 0.5 : 1));
    e.xtrain = { fn, done: S.day + days };
    log(`${e.name} started cross-training in ${FUNCTIONS[fn].name.toLowerCase()}. Done in ${days} days.`);
    return "";
  }
  function fieldableFor(fns) {
    const S = G.S, D = BALANCE.delivery;
    const bench = S.employees.filter((e) => e.assign === "bench" && (fns.includes(e.fn) || fns.includes(altOf(e)))).length;
    const used = S.contracts.reduce((a, c) => a + c.selfDays, 0);
    return bench + Math.max(0, D.founderMaxDays - used) / D.fteDays;
  }
  function dailyBench() {
    const S = G.S;
    for (const e of S.employees) {
      if (e.assign === "bench") e.benchSince ?? (e.benchSince = S.day);
      else delete e.benchSince;
    }
  }
  function attention() {
    const S = G.S, out = [];
    for (const c of S.contracts) {
      if (c.terminated) continue;
      const k = coverage(c);
      if (c.badMonths >= 2) out.push({ kind: "bad", text: `Cure notice on ${c.title}: ${Math.round(k.cov * 100)}% staffed. Staff it before the month closes or it is terminated for default.`, app: "contracts" });
      else if (c.badMonths === 1) out.push({ kind: "bad", text: `Letter of concern on ${c.title}: ${Math.round(k.cov * 100)}% staffed. One more bad month brings a cure notice.`, app: "contracts" });
      else if (c.monthsDone >= 1 && k.cov < 0.7) out.push({ kind: "warn", text: `${c.title} is only ${Math.round(k.cov * 100)}% staffed. CPARS will suffer.`, app: "contracts" });
    }
    {
      let extra = 0, cost2 = 0, n = 0;
      for (const c of S.contracts) {
        if (c.terminated) continue;
        const x = extraStaff(c);
        if (x.length) {
          n++;
          extra += x.length;
          cost2 += x.reduce((a, e) => a + e.salary / 12 * (1 + BALANCE.people.fringe), 0);
        }
      }
      if (extra >= 1) out.push({ kind: "warn", text: `${n} contract${n > 1 ? "s are" : " is"} overstaffed by ${extra} ${extra === 1 ? "person" : "people"} in total. Billing stops at 100%, so that costs about ${money(Math.round(cost2))} a month. Use Rebalance staff on the Team page.`, app: "team" });
    }
    const idle = S.employees.filter((e) => e.assign === "bench" && e.benchSince != null && S.day - e.benchSince >= 30);
    if (idle.length) out.push({ kind: "warn", text: `${idle.length} ${idle.length === 1 ? "person has" : "people have"} sat on the bench 30+ days, costing ${money(Math.round(idle.reduce((a, e) => a + e.salary / 12, 0) * (1 + BALANCE.people.fringe)))} a month. Put them on a contract, cross-train them, or let them go.`, app: "team" });
    return out;
  }
  function fillFromBench(c, fn, short, who) {
    const S = G.S;
    let n = 0;
    for (const pass of [0, 1]) for (const e of S.employees) {
      if (n >= short) return n;
      if (e.assign === "bench" && (pass ? altOf(e) === fn : e.fn === fn)) {
        e.assign = "c:" + c.id;
        staffChanged();
        n++;
        log(`${who}: ${e.name} moved from the bench onto ${c.title}${pass ? ", using their second skill" : ""}.`);
      }
    }
    return n;
  }
  function extraStaff(c) {
    const k = coverage(c), fns = c.lcats.map((l) => l.fn), out = [];
    const credit = (e) => timeShare(e) * (e.level === "intern" ? BALANCE.delivery.internCredit : 1) * Math.max(...fns.map((fn) => fnCredit(e, fn)));
    let have = k.have;
    for (const e of k.staff.filter((e2) => !e2.split).sort((a, b) => credit(a) - credit(b) || a.skill - b.skill)) {
      const f = credit(e);
      if (have - f >= k.req - 1e-9) {
        out.push(e);
        have -= f;
      }
    }
    return out;
  }
  function rebalanceStaff(quiet = false) {
    const S = G.S;
    let freed = 0, filled = 0;
    for (const c of S.contracts) {
      if (c.terminated) continue;
      for (const e of extraStaff(c)) {
        e.assign = "bench";
        e.benchSince = S.day;
        freed++;
      }
    }
    if (freed) staffChanged();
    for (const g of staffingGaps()) filled += fillFromBench(g.c, g.fn, g.short, "Rebalance");
    if (filled) {
      let back = 0;
      for (const c of S.contracts) if (!c.terminated) for (const e of extraStaff(c)) {
        e.assign = "bench";
        e.benchSince = S.day;
        back++;
      }
      if (back) {
        staffChanged();
        filled -= Math.min(filled, back);
      }
    }
    if (!quiet || freed || filled) log(freed || filled ? `${quiet ? "Your recruiters r" : "R"}ebalanced staff: ${freed} ${freed === 1 ? "person" : "people"} came off overstaffed contracts, ${filled} open seat${filled === 1 ? "" : "s"} filled from the bench.` : "Rebalance found nothing to move.", freed || filled ? "good" : "");
    return { freed, filled };
  }
  function founderHiring() {
    const S = G.S;
    if (!S.auto?.on || S.auto.hire === false) return;
    if ((S.day - 1) % 30 === 15) rebalanceStaff(true);
    for (const i of openIssues().filter((i2) => i2.kind === "counter")) {
      const e = S.employees.find((x) => x.id === i.data.eid);
      if (e && S.day >= i.until - 1) {
        const keep = e.skill >= 8 && S.cash > i.data.raise * 2;
        log(`Autopilot: ${keep ? "countered to keep" : "let go of"} ${e.name}.`);
        resolveIssue(i.id, keep ? 0 : 1);
      }
    }
    for (const d of openDecisions().filter((d2) => d2.kind === "favor")) {
      const e = S.employees.find((x) => x.id === d.data.eid);
      if (e && e.assign === "bench" && e.benchSince != null && S.day - e.benchSince >= 10) {
        log(`Autopilot: lent ${e.name} to ${d.co}.`);
        decide(d.id, 0);
      }
    }
    if (wsCount("recruit") >= 1) return;
    const headroom = () => S.cash + creditLimit() - burn() * 2;
    for (const g of staffingGaps()) {
      const filled = fillFromBench(g.c, g.fn, g.short, "Autopilot");
      const short = g.short - filled;
      if (short <= 0) continue;
      const seat = g.c.lcats.filter((l) => l.fn === g.fn).reduce((a, l) => a + l.n, 0);
      if (seat < 0.75 || g.c.months - g.c.monthsDone < 3) continue;
      if (S.reqs.some((r) => r.forC === g.c.id && r.fn === g.fn)) continue;
      if (S.reqs.length >= 4) break;
      const clearance = agency(g.c.agency)?.defense && g.c.tier !== "micro" ? "Secret" : "None";
      const salary = Math.round(marketPay(g.fn, "mid", clearance) * 1.05 / 1e3) * 1e3;
      if (headroom() < salary / 4) {
        if (!S._autoCashWarn || S.day - S._autoCashWarn > 30) {
          S._autoCashWarn = S.day;
          log("Autopilot held off hiring: not enough cash or credit to carry another salary.", "bad");
        }
        break;
      }
      S.reqs.push({ id: G.rng.id(), fn: g.fn, level: "mid", clearance, mode: seatsUsed() < totalSeats() ? "hybrid" : "remote", salary, seats: short, posting: "boards", opened: S.day, applicants: [], acc: 0, forC: g.c.id, auto: true, founder: true });
      log(`Autopilot: you posted a job for a ${FUNCTIONS[g.fn].noun.toLowerCase()} to staff ${g.c.title}.`);
    }
    for (const r of [...S.reqs]) {
      if (!r.founder) continue;
      if (!S.contracts.some((c) => c.id === r.forC && !c.terminated)) {
        closeReq(r.id);
        continue;
      }
      if (!staffingGaps().some((g) => g.c.id === r.forC && g.fn === r.fn)) {
        closeReq(r.id);
        continue;
      }
      const ready = r.applicants.filter((a) => S.day - (a.applied || 0) >= 3);
      if (ready.length < Math.min(3, r.applicants.length) && S.day - r.opened < 10) continue;
      const best = [...ready].sort((a, b) => b.skill - a.skill)[0];
      if (r.mode !== "remote" && seatsUsed() >= totalSeats()) r.mode = "remote";
      if (best && hiringLoad() < hiringBandwidth()) {
        log(`Autopilot: you made an offer to ${best.name} for ${S.contracts.find((c) => c.id === r.forC)?.title}.`);
        offer(r.id, best.id);
      }
    }
    if (S.day % 7 === 0) for (const e of [...S.employees]) {
      if (e.assign === "bench" && e.benchSince != null && S.day - e.benchSince >= 45 && FUNCTIONS[e.fn].bill) {
        log(`Autopilot: no contract work for ${e.name} in 45 days.`);
        fire(e.id);
      }
    }
  }
  function dailyCrossTrain() {
    const S = G.S;
    for (const e of S.employees) if (e.xtrain && S.day >= e.xtrain.done) {
      e.alt = e.xtrain.fn;
      delete e.xtrain;
      staffChanged();
      log(`${e.name} finished cross-training: now also a ${FUNCTIONS[e.alt].noun.toLowerCase()}.`, "good");
    }
  }
  var reqCapacity = () => Math.floor(wsCount("recruit") * BALANCE.people.reqsPerRecruiter);
  function weeklyStaffing() {
    const S = G.S;
    if (S.autoStaff === false || wsCount("recruit") < 1) return;
    rebalanceStaff(true);
    for (const g of staffingGaps()) {
      let short = g.short;
      const half = (c, fn) => c.lcats.filter((l) => l.fn === fn).reduce((a, l) => a + l.n, 0) <= 0.5;
      if (half(g.c, g.fn)) {
        const e = S.employees.find((x) => x.fn === g.fn && !x.split && x.assign.startsWith("c:") && (() => {
          const c = S.contracts.find((c2) => "c:" + c2.id === x.assign);
          return c && half(c, g.fn);
        })());
        if (e) {
          e.split = g.c.id;
          staffChanged();
          short--;
          log(`Staffing: ${e.name} now splits their time with ${g.c.title}.`);
        }
      }
      for (const e of S.employees) {
        if (short <= 0) break;
        if (e.assign === "bench" && e.fn === g.fn) {
          e.assign = "c:" + g.c.id;
          staffChanged();
          short--;
          log(`Staffing: ${e.name} moved from the bench onto ${g.c.title}.`);
        }
      }
      for (const e of S.employees) {
        if (short <= 0) break;
        if (e.assign === "bench" && altOf(e) === g.fn) {
          e.assign = "c:" + g.c.id;
          staffChanged();
          short--;
          log(`Staffing: ${e.name} moved from the bench onto ${g.c.title}, using their second skill.`);
        }
      }
      if (short <= 0) continue;
      const open = S.reqs.filter((r2) => r2.forC === g.c.id && r2.fn === g.fn).reduce((a, r2) => a + r2.seats, 0);
      const need = short - open;
      if (need <= 0) continue;
      if (S.reqs.length >= reqCapacity()) {
        if (!S._capWarned || S.day - S._capWarned > 30) {
          S._capWarned = S.day;
          log("Your recruiters are at capacity. Hire another recruiter to open more requisitions.", "bad");
        }
        return;
      }
      const clearance = agency(g.c.agency)?.defense && g.c.tier !== "micro" ? "Secret" : "None";
      const level = "mid", salary = Math.round(marketPay(g.fn, level, clearance) * 1.03 / 1e3) * 1e3;
      const L2 = levelOf(level);
      if (S.rep < L2.rep) continue;
      const r = { id: G.rng.id(), fn: g.fn, level, clearance, mode: "hybrid", salary, seats: need, posting: "boards", opened: S.day, applicants: [], acc: 0, forC: g.c.id, auto: true };
      S.reqs.push(r);
      log(`Your recruiter opened a requisition for ${need} ${FUNCTIONS[g.fn].noun.toLowerCase()}${need > 1 ? "s" : ""} on ${g.c.title}.`);
    }
  }
  function setAutoStaff(on) {
    G.S.autoStaff = on;
  }

  // src/sim/bids.ts
  function proposalSessionPreview(p) {
    const S = G.S, P4 = BALANCE.proposal, sk = S.player.skills.prop;
    const progress = new Breakdown("Progress per session").add("Base effort", P4.sessionPower).mul(`Your Proposals skill (${sk})`, 1 + sk * P4.skillMult);
    if (S.player.bg === "capture") progress.mul("Capture background", P4.capturePerk);
    if (mastery("sprint")) progress.mul(`Proposal sprint mastery ${mastery("sprint")}`, 1 + 0.02 * mastery("sprint"));
    if (buffActive("zone")) progress.mul("In the zone", 1.15);
    if (hasPerk("colorTeams")) progress.mul("Color team reviews perk", 1.15);
    if (hasCap("library")) progress.mul("Proposal library", 1.1);
    progress.mul(`Size of this proposal (${Math.round(p.opp.effort)} effort points)`, 100 / p.opp.effort);
    return { progress };
  }
  function proposalSession(p) {
    const S = G.S, P4 = BALANCE.proposal, sk = S.player.skills.prop;
    const { progress } = proposalSessionPreview(p);
    const quality = new Breakdown("Session quality").add("Base", P4.qualityBase).add("Your Proposals skill", sk * P4.qualityPerSkill).add("Good day or bad day", G.rng.range(-P4.qualityNoise, P4.qualityNoise));
    if (mastery("pitch")) quality.add(`Orals pitch mastery ${mastery("pitch")}`, 0.5 * mastery("pitch"));
    if (buffActive("poised")) quality.add("Poised", 5);
    if (hasAmenity("war")) quality.add("Proposal war room", 3);
    return { progress, quality };
  }
  function addPropWork(p, prog, qual) {
    p.progress = Math.min(100, p.progress + prog);
    p.sessions++;
    qual += G.S.library;
    p.quality = Math.round(clamp(p.quality + (qual - p.quality) / Math.min(p.sessions, 4), 0, 100));
  }
  var REVIEWS = {
    pink: { name: "Pink team", at: 30, win: 2, blurb: "Checks the outline and compliance matrix against Section L and M before the heavy writing." },
    red: { name: "Red team", at: 70, win: 3, blurb: "Scores the draft the way the evaluators will and names its biggest weakness." },
    gold: { name: "Gold team", at: 100, win: 1, blurb: "Final executive read before it goes out." }
  };
  function qaReady(p) {
    return !p.submitted && !p.qa && p.opp.tier !== "micro" && p.opp.tier !== "vehicle" && G.S.day <= p.opp.due - 3;
  }
  function askQuestions(p) {
    p.qa = true;
    const o = p.opp, known = o.evKnown;
    o.evKnown = true;
    log(`You sent questions to the contracting officer on ${o.title}.${known ? " The answers clarified the staffing they expect." : " The answers made the evaluation method clear: " + { lpta: "lowest price, technically acceptable", tradeoff: "best value tradeoff", tech: "technical factors first" }[evalOf(o)] + "."}`, "good");
  }
  function complianceRisk(p) {
    return ["sb", "socio", "fo"].includes(p.opp.tier) && !(p.reviews || []).includes("pink") ? hasCap("library") ? 0.04 : 0.08 : 0;
  }
  function reviewReady(p, kind) {
    const r = REVIEWS[kind];
    return !!r && !p.submitted && p.progress >= r.at && !(p.reviews || []).includes(kind);
  }
  function runReview(p, kind, who = "Your") {
    (p.reviews || (p.reviews = [])).push(kind);
    let note = "";
    if (kind === "red") {
      const worst = winBreakdown(p.opp, p).parts.filter((i) => i.kind === "add" && i.value < 0).sort((a, b) => a.value - b.value)[0];
      note = worst ? ` Biggest weakness: ${worst.label.toLowerCase()} (${Math.round(worst.value)} win chance).` : " No major weaknesses.";
    }
    log(`${who} ${REVIEWS[kind].name.toLowerCase()} review of ${p.opp.title} is done.${note}`, "good");
    return note;
  }
  function pursue(oid) {
    const S = G.S, o = S.opps.find((x) => x.id === oid);
    if (!o) return;
    const why = canBid(o);
    if (why) {
      toast(why, "bad");
      return;
    }
    S.opps = S.opps.filter((x) => x.id !== oid);
    const awardDay = o.tier === "vehicle" ? o.due + vehicle(o.vehicle).reviewDays : o.due + G.rng.int(3, 8);
    const q = Math.round(BALANCE.proposal.startQuality + o.capture * BALANCE.capture.startQualityPerCapture + (o.qualityBoost || 0) + (hasPerk("boilerplate") ? 3 : 0));
    S.props.push({ id: G.rng.id(), opp: o, progress: 0, quality: q, sessions: 0, price: "balanced", submitted: false, awardDay, spent: 0 });
    log(`You decided to bid on ${o.title} for ${buyer(o.office).short}.`);
  }
  function doSubmit(p, how) {
    p.submitted = true;
    if (["sb", "socio", "fo"].includes(p.opp.tier) && p.opp.value >= 3e6) {
      p.orals = { day: p.opp.due + 1 };
      how += ` The panel wants oral presentations on ${dateLabel(p.opp.due + 1, { month: "short", day: "numeric" })}.`;
    }
    if (p.opp.tier === "vehicle") {
      p.awardDay = G.S.day + vehicle(p.opp.vehicle).reviewDays;
      G.S.vehicles[p.opp.vehicle] = { status: "pending", day: G.S.day };
    }
    p.chance = winChance(p.opp, p);
    G.S.stats.bids++;
    log(how, "good");
    checkAchievements();
  }
  function oralsOpen(p) {
    const o = p.orals;
    return !!o && !o.done && G.S.day >= o.day && G.S.day < p.awardDay;
  }
  function oralsPending() {
    return G.S.props.filter(oralsOpen);
  }
  function presentOrals(p, score2, who = "You") {
    const o = p.orals, delta = Math.round((score2 - 0.5) * 16);
    o.done = true;
    o.score = Math.round(score2 * 100);
    o.delta = delta;
    p.chance = Math.round(clamp((p.chance || 0) + delta, 1, 90));
    log(`${who} presented orals on ${p.opp.title}. The panel ${delta >= 4 ? "was impressed" : delta >= 0 ? "nodded along" : "looked unconvinced"} (${delta >= 0 ? "+" : ""}${delta} win chance, now ${p.chance}%).`, delta >= 0 ? "good" : "bad");
  }
  function submitProp(pid) {
    const p = G.S.props.find((x) => x.id === pid);
    if (!p || p.progress < 100 || p.submitted) return;
    doSubmit(p, `You submitted ${p.opp.title}. Award expected ${dateLabel(p.awardDay, { month: "short", day: "numeric" })}.`);
  }
  function dropProp(pid) {
    G.S.props = G.S.props.filter((x) => x.id !== pid);
  }
  function setPrice(pid, v) {
    const p = G.S.props.find((x) => x.id === pid);
    if (p) p.price = v;
  }
  function award(p) {
    const S = G.S, o = p.opp;
    const noncompliant = complianceRisk(p) > 0 && G.rng.chance(complianceRisk(p));
    const win = !noncompliant && G.rng.next() * 100 < (p.chance || 0);
    if (noncompliant) {
      S.stats.losses++;
      log(`${o.title} was rejected as non-compliant before evaluation: a page limit and a missing form in Volume II. A pink team review would have caught it.`, "bad");
      modal("Rejected as non-compliant", `${buyer(o.office).short} set aside your proposal for ${o.title} without scoring it: it broke a Section L instruction. On big bids, a pink team review checks the outline against the RFP before the heavy writing.`);
      return;
    }
    S.library = Math.min(BALANCE.proposal.libraryMax, S.library + 1);
    if (o.tier === "vehicle") {
      const v = vehicle(o.vehicle);
      if (win) {
        S.vehicles[v.id] = { status: "held", day: S.day };
        S.rep = clamp(S.rep + 5, 0, 100);
        log(`You won a seat on ${v.name}. Task orders will start showing up in your pipeline.`, "big");
        modal(`Awarded: ${v.name}`, `You are now a ${v.name} contract holder. ${v.blurb}

Task orders on this vehicle only go to holders, so the competition is far thinner than the open market.`, true);
      } else {
        delete S.vehicles[v.id];
        S.stats.losses++;
        log(`Not selected for ${v.name}. ${v.how === "apply" ? "GSA rejected the offer; fix the gaps and reapply." : "Wait for the next on-ramp."}`, "bad");
        modal("Not selected", `${v.name} did not select you this time. Past performance, CPARS and reputation carry the most weight on vehicles.`);
      }
      return;
    }
    if (!win) {
      S.stats.losses++;
      addRel(o.office, 4);
      if (o.prime) addPrel(o.prime, 2);
      S.intel[o.agency] = Math.min(BALANCE.win.intelMax, (S.intel[o.agency] || 0) + 2);
      const rv = recordLoss(o, o.value);
      const worst = winBreakdown(o, p).parts.filter((i) => i.kind === "add" && i.value < 0).sort((a, b) => a.value - b.value)[0];
      const why = worst ? `the evaluators marked you down most for: ${worst.label.toLowerCase()}` : `your ${G.rng.pick(["price was a little high", "technical approach was generic", "management plan was thin"])}`;
      log(`Lost: ${o.title} went to ${rv.name}. In the debrief, ${why}.`, "bad");
      modal("Not this time", `${buyer(o.office).short} awarded ${o.title} to ${rv.name}${rv.beatYou > 1 ? `, the ${rv.beatYou}${rv.beatYou === 2 ? "nd" : rv.beatYou === 3 ? "rd" : "th"} time they have beaten you` : ""}.

Debrief: ${why}.

It still counts: ${buyer(o.office).short} knows you better (+4 relationship), the debrief gives you +2 win chance on future ${agency(o.agency).name} bids, and the content goes into your proposal library (+1 quality on every future proposal).`);
      return;
    }
    S.stats.wins++;
    recordWin(o);
    const c = {
      id: G.rng.id(),
      title: o.title,
      agency: o.agency,
      tier: o.tier,
      annual: Math.round(o.value * (p.price === "aggressive" && hasPerk("rates") ? 0.985 : BALANCE.pricing[p.price])),
      months: o.months,
      monthsDone: 0,
      lcats: o.lcats,
      selfDays: 0,
      cpars: [],
      avgCpars: 0,
      prime: o.prime,
      setAside: o.setAside,
      startDay: S.day,
      badMonths: 0,
      office: o.office,
      vehicle: o.vehicle
    };
    S.contracts.push(c);
    S.rep = clamp(S.rep + (o.tier === "micro" ? 2 : o.tier === "sub" ? 4 : 8), 0, 100);
    addRel(o.office, 10);
    if (o.prime) addPrel(o.prime, 10);
    log(`WON: ${o.title}, ${valueLabel(c.annual, c.months)} over ${c.months} month${c.months > 1 ? "s" : ""}.`, "big");
    const firstWin = S.stats.wins === 1;
    modal(firstWin ? "Your first contract!" : "You won!", `${firstWin ? `Every firm inside the Beltway started with one award, and this is yours. Frame the award letter. Call your mother. Then staff it.

` : ""}${buyer(o.office).short} awarded you ${o.title}: ${c.months < 12 ? valueLabel(c.annual, c.months) + " over " + c.months + " month" + (c.months > 1 ? "s" : "") : money(c.annual) + " a year for " + c.months + " months"}. It needs ${c.lcats.map((l) => l.n + " FTE " + FUNCTIONS[l.fn].name).join(" and ")}. You bill monthly for the work you staff, and the agency pays a month later. Staff it from the Team app, or deliver it yourself from Contracts.`, true);
  }
  function dailyBids() {
    const S = G.S;
    for (const p of S.props.filter((p2) => !p2.submitted && S.day > p2.opp.due)) {
      if (p.progress >= 100) doSubmit(p, `${p.opp.title} auto-submitted on the due date.`);
      else {
        log(`Missed the deadline on ${p.opp.title}. Proposal was only ${Math.round(p.progress)}% done.`, "bad");
        p.dead = true;
      }
    }
    S.props = S.props.filter((p) => !p.dead);
    for (const p of S.props) if (p.orals && !p.orals.done && !p.orals.told && S.day >= p.orals.day && S.day < p.awardDay) {
      p.orals.told = true;
      modal("Orals today", `The evaluation panel for ${p.opp.title} wants to hear from you before ${dateLabel(p.awardDay - 1, { month: "short", day: "numeric" })}. Open Proposals and choose Present orals to play the Orals pitch: a strong run can add up to 8 points of win chance, a weak one can cost as much. If you skip it, your team presents for you.`);
    }
    for (const p of S.props) if (p.orals && !p.orals.done && S.day >= p.awardDay) {
      const staff = S.employees.length > 0;
      presentOrals(p, staff ? 0.45 + 0.02 * mastery("pitch") + 0.01 * S.player.skills.lead : 0.2, staff ? "Your team (without you)" : "Nobody prepared, so you winged it and");
    }
    for (const p of S.props.filter((p2) => p2.submitted && S.day >= p2.awardDay)) {
      award(p);
      p.done = true;
    }
    S.props = S.props.filter((p) => !p.done);
    const pw = S.employees.filter((e) => e.assign === "prop");
    const open = S.props.filter((p) => !p.submitted);
    if (pw.length && open.length) {
      const out = pw.reduce((a, e) => a + personOutput(e), 0), avgSk = pw.reduce((a, e) => a + e.skill, 0) / pw.length;
      for (const p of open) {
        const war = hasAmenity("war");
        addPropWork(p, out * BALANCE.proposal.sessionPower / open.length / p.opp.effort * 100 * (war ? 1.15 : 1) * (hasCap("library") ? 1.1 : 1), 30 + avgSk * 6.5 + G.rng.range(-5, 5) + (war ? 4 : 0));
        for (const k of ["pink", "red", "gold"]) if (reviewReady(p, k) && (k !== "gold" || pw.length >= 2)) runReview(p, k, "Your proposal team ran the");
        if (p.progress >= 100) doSubmit(p, `Your proposal team submitted ${p.opp.title}.`);
      }
    }
  }
  function priceBuild(o, price) {
    const fte = o.lcats.reduce((a, l) => a + l.n, 0) || 1;
    const clr = o.reqClear ? "Secret" : "None";
    const labor = o.lcats.reduce((a, l) => a + l.n * marketPay(l.fn, "mid", clr), 0);
    const P4 = BALANCE.people, fringe = labor * P4.fringe, ovh = fte * P4.otherOverheadPerHead * 12 * bureaucracy();
    const cost2 = labor + fringe + ovh, bid = o.value * BALANCE.pricing[price];
    return { bid, labor, cost: cost2, fte, wrap: bid / Math.max(1, labor), fee: (bid - cost2) / bid };
  }
  function priceToWin(o) {
    if (!o.lastSolution || o.tier === "vehicle") return null;
    const ev = evalOf(o), f = field(o), rv = rivalByName(f.rival);
    if (ev === "lpta") return "aggressive";
    if (ev === "tech") return rv && rv.str > 70 ? "balanced" : "premium";
    return "balanced";
  }
  var bidRules = () => {
    var _a;
    return (_a = G.S).bidRules || (_a.bidRules = { on: false, minChance: 25, maxOpen: 3, tracked: true, smartPrice: true });
  };
  function setBidRule(k, v) {
    bidRules()[k] = v;
  }
  function dailyBidRules() {
    const S = G.S, r = bidRules();
    if (!r.on || wsCount("prop") <= 0) return;
    const open = S.props.filter((p2) => !p2.submitted).length;
    if (open >= r.maxOpen) return;
    const pick5 = S.opps.filter((o) => o.stage === "rfp" && o.tier !== "vehicle" && (!r.tracked || o.tracked) && !canBid(o) && winChance(o, null) >= r.minChance).sort((a, b) => winChance(b, null) * b.value - winChance(a, null) * a.value)[0];
    if (!pick5) return;
    pursue(pick5.id);
    const p = S.props.find((x) => x.opp.id === pick5.id);
    if (!p) return;
    if (r.smartPrice) {
      const ev = evalOf(pick5);
      p.price = priceToWin(pick5) || (ev === "lpta" ? "aggressive" : ev === "tech" ? "premium" : "balanced");
    }
    log(`Bid rules: your proposal team started ${pick5.title} (${winChance(pick5, p)}% win chance, ${p.price} price).`, "good");
  }

  // src/sim/autopilot.ts
  var AUTO_DEFAULT = { on: false, keep: 25, deliver: true, write: true, capture: true, gym: true, scan: true, hire: true };
  var autopilot = () => {
    var _a;
    return (_a = G.S).auto || (_a.auto = { ...AUTO_DEFAULT });
  };
  function setAutopilot(k, v) {
    autopilot()[k] = v;
  }
  function nextAutoAction() {
    const S = G.S, a = autopilot(), C2 = BALANCE.capture;
    if (!S.registered) return ["register", void 0, "Registering in SAM"];
    if (a.gym && S.lastWorkout !== S.day && S.hour < 9 && S.energy >= 15) return ["workout", void 0, "Morning workout"];
    if (S.energy < a.keep) return null;
    if (a.deliver) {
      const used = S.contracts.reduce((x, c) => x + c.selfDays, 0);
      const short = used < BALANCE.delivery.founderMaxDays ? S.contracts.find((c) => !c.terminated && coverage(c).cov < 1 && c.selfDays < BALANCE.delivery.fteDays * c.lcats.reduce((x, l) => x + l.n, 0)) : void 0;
      if (short) return ["deliver", short.id, "Delivering " + short.title];
    }
    const open = S.props.filter((p) => !p.submitted).sort((x, y) => x.opp.due - y.opp.due);
    if (a.write) {
      for (const p of open) if (qaReady(p)) return ["qa", p.id, "Questions on " + p.opp.title];
    }
    if (a.write) {
      for (const p of open) for (const k of ["red", "pink"]) if (reviewReady(p, k) && p.opp.tier !== "micro") return ["review", p.id + "|" + k, `${REVIEWS[k].name} review of ${p.opp.title}`];
    }
    if (a.write && open[0] && open[0].progress < 100 && open[0].opp.due - S.day < 14) return ["writeProp", open[0].id, "Writing " + open[0].opp.title];
    if (a.capture) {
      const pre = S.opps.filter((o) => (o.tracked || o.seen === "forecast") && o.stage !== "rfp" && o.tier !== "vehicle");
      const rfi = pre.find((o) => o.stage === "sources" && !o.rfiDone);
      if (rfi) return ["rfi", rfi.id, "Answering the RFI for " + rfi.title];
      const meet = pre.filter((o) => rel(o.office) >= C2.meetMinRel && (!o.lastMeet || S.day - o.lastMeet >= C2.meetCooldown) && o.capture < 80).sort((x, y) => y.capture - x.capture)[0];
      if (meet) return ["meet", meet.id, "Meeting " + buyer(meet.office).short];
      if (a.write && open[0] && open[0].progress < 100) return ["writeProp", open[0].id, "Writing " + open[0].opp.title];
      const offices = [...new Set(S.opps.filter((o) => o.tracked).map((o) => o.office))].filter((id) => rel(id) < 25);
      if (offices[0] && S.energy >= 8) return ["research", offices[0], "Researching " + buyer(offices[0]).short];
      const warm = [...BUYERS].filter((b) => !b.city || b.city === (S.city || "dc")).sort((x, y) => rel(y.id) - rel(x.id)).slice(0, 3).find((b) => rel(b.id) < 25);
      if (warm && S.energy >= 8 && pre.length < 3) return ["research", warm.id, "Researching " + warm.short];
    }
    if (a.scan && S.opps.filter((o) => !o.tracked).length < 6 && S.energy >= 10) return ["scan", void 0, "Scanning SAM"];
    if (a.capture && S.energy >= 40) {
      const next = [...BUYERS].filter((b) => !b.city || b.city === (S.city || "dc")).sort((x, y) => rel(y.id) - rel(x.id)).slice(0, 6).find((b) => rel(b.id) < 30);
      if (next) return ["research", next.id, "Researching " + next.short];
      return ["network", void 0, "Networking"];
    }
    return null;
  }
  var failDay = -1;
  var failHour = -1;
  function autopilotTick(doAction4) {
    const S = G.S, a = S.auto;
    if (!a?.on || S.busy || S.gameOver || isWeekend(S.day) || S.hour < 7.5 || S.hour >= 18) return false;
    if (failDay === S.day && S.hour - failHour < 1) return false;
    const nx = nextAutoAction();
    if (!nx) return false;
    const err = doAction4(nx[0], nx[1]);
    if (err) {
      failDay = S.day;
      failHour = S.hour;
      return false;
    }
    const bz = G.S.busy;
    if (bz) bz.label = "Autopilot: " + nx[2];
    return true;
  }

  // src/config/city.ts
  var GRID = { cols: 13, rows: 9, pitch: 90, road: 18, block: 72 };
  var MAP = { w: 18 + 13 * 90, h: 18 + 9 * 90 };
  var RIVER = { x0: 378, x1: 450, bridges: [2, 5, 8] };
  var MEGAS = [
    { id: "pentagon", model: "pentagon", i0: 1, j0: 1, i1: 2, j1: 2, ground: "lot" },
    { id: "capitol", model: "capitol", i0: 11, j0: 3, i1: 12, j1: 4, ground: "park" }
  ];
  var B = [];
  var L = (i, j, lots, extra = {}) => B.push({ i, j, kind: "lots", lots, ...extra });
  var W = (i, j, lots, extra = {}) => B.push({ i, j, kind: "lots", lots, wide: true, ...extra });
  var PK = (i, j, trees = 10, name) => B.push({ i, j, kind: "park", trees, name });
  L(0, 0, ["tower_dark", "tower_blue", "garage", "hotel"]);
  L(1, 0, ["tower_teal", "office_gray", "retail", "tower_blue"]);
  L(2, 0, ["office_stone", "apartments", "tower_dark", "retail"]);
  L(3, 0, ["gov_tower", "garage", "office_gray", "apartments"]);
  L(0, 1, ["apartments", "terminal", "rowhouses", "apartments"]);
  L(0, 2, ["rowhouses", "apartments", "rowhouses", "retail"]);
  L(3, 1, ["garage", null, "office_brick", null], { trees: 4 });
  L(3, 2, ["retail", "office_gray", "apartments", "rowhouses"]);
  L(0, 3, ["apartments", "retail", "rowhouses", "apartments"]);
  L(1, 3, ["retail", "apartments", "office_brick", "retail"]);
  L(2, 3, ["gov_tower", "office_gray", "apartments", "retail"]);
  L(3, 3, ["rowhouses", "rowhouses", "apartments", "rowhouses"]);
  L(0, 4, ["apartments", "retail", "office_gray", "apartments"]);
  L(1, 4, ["apartments", "retail", "retail", "tower_teal"]);
  L(2, 4, ["rowhouses", "office_brick", "apartments", "retail"]);
  PK(3, 4, 12, "Clarendon Park");
  L(0, 5, ["office_stone", "retail", "apartments", "hotel"]);
  L(1, 5, ["apartments", "retail", "tower_blue", "office_gray"]);
  L(2, 5, ["retail", "apartments", "apartments", "rowhouses"]);
  L(3, 5, ["office_brick", "garage", "rowhouses", "apartments"]);
  L(0, 6, ["tower_teal", "apartments", "tower_dark", "office_stone"]);
  L(1, 6, ["tower_blue", "garage", "tower_teal", "hotel"]);
  L(2, 6, ["tower_dark", "retail", "tower_blue", "tower_teal"]);
  L(3, 6, ["tower_blue", "office_gray", "retail", "tower_dark"]);
  L(0, 7, ["apartments", "rowhouses", "apartments", "rowhouses"]);
  L(1, 7, ["tower_dark", "office_stone", "apartments", "retail"]);
  L(2, 7, ["tower_teal", "tower_blue", "garage", "hotel"]);
  L(3, 7, ["office_gray", "tower_dark", null, null], { trees: 6 });
  PK(0, 8, 14, "Arlington Ridge");
  L(1, 8, ["rowhouses", "apartments", "rowhouses", "rowhouses"]);
  L(2, 8, ["apartments", "rowhouses", "apartments", "retail"]);
  PK(3, 8, 10);
  for (let j = 0; j < 9; j++) B.push({ i: 4, j, kind: "water" });
  W(5, 0, ["pavilion", "apartments_w"], { name: "The Wharf" });
  L(6, 0, ["retail", "hotel", "apartments", "retail"]);
  W(7, 0, ["brutalist", "brutalist"]);
  W(8, 0, ["civic_wide", "brutalist"]);
  L(9, 0, ["gov_tower", "office_gray", "apartments", "retail"]);
  L(10, 0, ["apartments", "retail", "office_brick", "apartments"]);
  L(11, 0, ["gov_tower", "office_gray", "retail", "apartments"]);
  L(12, 0, ["gov_tower", "garage", "office_stone", "apartments"]);
  L(5, 1, ["retail", "hotel", "apartments", "rowhouses"]);
  W(6, 1, ["brutalist", "office_stone_w"]);
  W(7, 1, ["civic", "brutalist"]);
  W(8, 1, ["brutalist", "civic"]);
  W(9, 1, ["civic_wide", "office_gray_w"]);
  L(10, 1, ["office_stone", "retail", "rowhouses", "apartments"]);
  L(11, 1, ["apartments", "rowhouses", "rowhouses", "apartments"]);
  L(12, 1, ["retail", "office_brick", "apartments", "rowhouses"]);
  PK(5, 2, 16, "Potomac Links");
  PK(6, 2, 12, "West Potomac Park");
  PK(7, 2, 14, "The Mall");
  PK(8, 2, 8, "The Mall");
  PK(9, 2, 8, "The Mall");
  PK(10, 2, 8, "The Mall");
  W(11, 2, ["civic", "brutalist"]);
  W(12, 2, ["brutalist", "brutalist"]);
  PK(5, 3, 12, "Potomac Links");
  B.push({ i: 6, j: 3, kind: "park", trees: 6, name: "The Monument" });
  PK(7, 3, 6, "The Mall");
  PK(8, 3, 6, "The Mall");
  PK(9, 3, 6, "The Mall");
  PK(10, 3, 6, "The Mall");
  W(5, 4, ["civic_wide", "apartments_w"], { name: "Foggy Bottom" });
  W(6, 4, ["civic", "office_stone_w"]);
  W(7, 4, ["civic", "civic_wide"]);
  W(8, 4, ["civic_wide", "civic"]);
  W(9, 4, ["civic", "brutalist"]);
  W(10, 4, ["civic_wide", "office_gray_w"]);
  L(5, 5, ["apartments", "retail", "office_brick", "apartments"]);
  L(6, 5, ["office_stone", "hotel", "office_gray", "office_stone"]);
  L(7, 5, ["gov_tower", "office_stone", "retail", "office_gray"]);
  L(8, 5, ["office_stone", "retail", "hotel", "office_stone"]);
  L(9, 5, ["office_gray", "office_stone", "office_brick", "retail"]);
  L(10, 5, ["hotel", "retail", "office_stone", "office_gray"]);
  L(11, 5, ["retail", "apartments", "office_brick", "apartments"]);
  L(12, 5, ["rowhouses", "apartments", "rowhouses", "retail"]);
  L(5, 6, ["rowhouses", "retail", "rowhouses", "retail"]);
  L(6, 6, ["office_stone", "office_gray", "retail", "office_stone"]);
  L(7, 6, ["office_gray", "retail", "office_stone", "hotel"]);
  L(8, 6, ["office_stone", "office_brick", "office_gray", "office_stone"]);
  L(9, 6, ["retail", "office_stone", "gov_tower", "office_gray"]);
  L(10, 6, ["office_brick", "apartments", "retail", "office_stone"]);
  L(11, 6, ["apartments", "rowhouses", "apartments", "retail"]);
  L(12, 6, ["rowhouses", "rowhouses", "apartments", "rowhouses"]);
  L(5, 7, ["rowhouses", "retail", "rowhouses", "rowhouses"], { name: "Georgetown" });
  L(6, 7, ["retail", "rowhouses", "apartments", "retail"]);
  L(7, 7, ["apartments", "retail", "rowhouses", "apartments"]);
  PK(8, 7, 9, "Dupont Circle");
  L(9, 7, ["retail", "apartments", "gov_tower", "apartments"]);
  L(10, 7, ["apartments", "retail", "rowhouses", "apartments"]);
  L(11, 7, ["rowhouses", "apartments", "retail", "rowhouses"]);
  L(12, 7, ["apartments", "rowhouses", "rowhouses", "apartments"]);
  L(5, 8, ["rowhouses", "rowhouses", "retail", "rowhouses"]);
  L(6, 8, ["rowhouses", "apartments", "rowhouses", "rowhouses"]);
  L(7, 8, ["apartments", "rowhouses", "apartments", "retail"]);
  L(8, 8, ["retail", "apartments", "rowhouses", "apartments"]);
  L(9, 8, ["apartments", "rowhouses", "apartments", "rowhouses"]);
  PK(10, 8, 12);
  L(11, 8, ["rowhouses", "apartments", "rowhouses", "apartments"]);
  L(12, 8, ["apartments", "rowhouses", "retail", "apartments"]);
  var BLOCKS = B;
  var PLACES = [
    { id: "home", name: "The Ellington", kind: "home", at: [1, 4, 0], scene: "apartment", spot: "apartment_door", blurb: "Your apartment in Clarendon." },
    { id: "irongym", name: "Iron District Gym", kind: "gym", at: [1, 4, 1], scene: "gym", spot: "gym_door", blurb: "Your neighborhood gym. Free with your lease." },
    { id: "coffee", name: "Daily Grind Coffee", kind: "coffee", at: [2, 4, 0], scene: "coffee", spot: "coffee_door", blurb: "Half the Beltway runs on their cold brew. Good for networking." },
    { id: "ballston", name: "Ballston Tower", kind: "office", at: [1, 4, 3], scene: "office", spot: "tower_door", blurb: "Coworking desks and office suites for growing firms.", tenants: ["Your company"] },
    { id: "fedcenter", name: "Federal Center", kind: "fedcenter", at: [2, 3, 0], scene: "agency", spot: "agency_door", blurb: "Hosts industry days for every agency. Open to the public on weekdays." },
    { id: "pentagon", name: "The Pentagon", kind: "agency", at: "pentagon", agencies: ["army", "usaf", "navy"], blurb: "Army, Air Force and Navy program offices. Strictly badged." },
    { id: "disa", name: "DISA Mission Partner Center", kind: "agency", at: [3, 0, 0], agencies: ["disa"], blurb: "Defense Information Systems Agency liaison office in Crystal City." },
    { id: "rosslyn1", name: "Rosslyn Gateway", kind: "tower", at: [1, 6, 0], tenants: [PRIMES[0], PRIMES[1], PRIMES[2], "Arlington Analytics", "Keyport Federal"], blurb: "A glass tower full of defense and IT contractors." },
    { id: "rosslyn2", name: "Potomac Exchange", kind: "tower", at: [2, 6, 0], tenants: [PRIMES[3], PRIMES[4], "Granite Mission Partners", "Bluestone Cyber"], blurb: "Contractor offices with a view of the river." },
    { id: "crystal", name: "Crystal Plaza Two", kind: "tower", at: [1, 0, 0], tenants: [PRIMES[5], PRIMES[6], "Summit Logistics Group", "Liberty Health IT"], blurb: "Crystal City towers full of Navy and DHS contractors." },
    { id: "kstreet", name: "1700 K Street", kind: "tower", at: [8, 6, 0], tenants: [PRIMES[7], "Meridian Advisory", "Capitol Ridge Partners", "Sentinel Federal Law"], blurb: "K Street: consultants, lobbyists and a few big primes." },
    { id: "arlcounty", name: "Arlington County Government", kind: "local", at: [2, 3, 1], offices: ["sled.arl"], blurb: "County procurement. Local governments buy IT and services too, with their own rules and a preference for local firms." },
    { id: "dcocp", name: "D.C. Office of Contracting and Procurement", kind: "local", at: [9, 7, 2], offices: ["sled.dcocp"], blurb: "The District buys from local firms too." },
    { id: "state", name: "Department of State", kind: "agency", at: [5, 4, 0], agencies: ["state"], blurb: "Foggy Bottom headquarters of the State Department." },
    { id: "gsa", name: "GSA Headquarters", kind: "agency", at: [7, 4, 0], agencies: ["gsa"], blurb: "The government's buyer of buyers. Schedules and GWACs start here." },
    { id: "doj", name: "Department of Justice", kind: "agency", at: [8, 4, 0], agencies: ["doj"], blurb: "Main Justice on Pennsylvania Avenue." },
    { id: "irs", name: "IRS Headquarters", kind: "agency", at: [9, 4, 0], agencies: ["irs"], blurb: "Federal Triangle home of the tax collectors and their huge IT budget." },
    { id: "hhs", name: "HHS Headquarters", kind: "agency", at: [7, 0, 0], agencies: ["cms", "nih"], blurb: "Health and Human Services. CMS and NIH program staff visit here." },
    { id: "faa", name: "FAA Headquarters", kind: "agency", at: [8, 1, 1], agencies: ["faa"], blurb: "Air traffic control modernization never ends." },
    { id: "nasa", name: "NASA Headquarters", kind: "agency", at: [8, 0, 0], agencies: ["nasa"], blurb: "Two Independence Square." },
    { id: "dhs", name: "DHS Headquarters", kind: "agency", at: [11, 2, 0], agencies: ["dhs"], blurb: "Homeland Security and its many components." },
    { id: "va", name: "VA Central Office", kind: "agency", at: [7, 5, 0], agencies: ["va"], blurb: "Veterans Affairs headquarters on Vermont Avenue." },
    { id: "navyyard", name: "Washington Navy Yard", kind: "agency", at: [12, 0, 0], agencies: ["navy"], blurb: "NAVSEA and Navy program offices along the Anacostia." },
    { id: "capitol", name: "The Capitol", kind: "landmark", at: "capitol", blurb: "Where your contracts get their money. Tours only." },
    { id: "monument", name: "The Monument", kind: "landmark", at: [6, 3, -1], blurb: "The tallest thing in the city. Nice spot for a walk." },
    { id: "wharf", name: "Wharf Pavilion", kind: "venue", at: [5, 0, 0], blurb: "Waterfront venue. Networking nights Tuesday and Thursday, 5 to 10 PM." },
    { id: "grille", name: "Prime & Potomac Steakhouse", kind: "restaurant", at: [8, 5, 1], blurb: "Where deals get done over a long lunch." },
    { id: "tavern", name: "Ebbitt Row Tavern", kind: "restaurant", at: [9, 5, 3], blurb: "Old Washington tavern two blocks from the Triangle." },
    { id: "georgetown", name: "Canal House Bistro", kind: "restaurant", at: [5, 7, 1], blurb: "Georgetown bistro. Quiet tables, good for lunch." },
    { id: "crystalgrill", name: "Crystal City Sports Grill", kind: "restaurant", at: [1, 0, 2], blurb: "Defense contractors watching the game after work." },
    { id: "capclub", name: "Capitol Athletic Club", kind: "club", at: [10, 5, 1], blurb: "Members-only gym with a sauna. $180 a month. Workouts here count 20% more.", cost: "$180/mo" },
    { id: "links", name: "Potomac Links", kind: "golf", at: [5, 3, -1], blurb: "Nine holes on the river. Play three with a client." },
    { id: "dealer", name: "Beltway Motors", kind: "dealer", at: [2, 5, 0], blurb: "New and used cars. Paid from your company account as a personal expense." },
    { id: "dc_realty", name: "Capitol Hill Realty", kind: "realty", at: [2, 5, 1], blurb: "Rowhouses, condos and small office buildings across the District and Arlington." },
    { id: "hotel", name: "The Mayflower Grand", kind: "hotel", at: [8, 5, 2], blurb: "Hotel ballrooms host conferences. Networking nights Wednesday, 5 to 10 PM." }
  ];
  var CAR_MODELS = {
    hatch: { name: "Hatchback", price: 23900, top: 20, accel: 7.5 },
    sedan: { name: "Sedan", price: 31500, top: 22, accel: 8.5 },
    suv: { name: "SUV", price: 44800, top: 21, accel: 8 },
    pickup: { name: "Pickup", price: 47200, top: 21, accel: 8 },
    van: { name: "Passenger van", price: 39900, top: 18, accel: 6.5 },
    coupe: { name: "Sports coupe", price: 68500, top: 28, accel: 12 },
    lux: { name: "Luxury SUV", price: 86900, top: 24, accel: 9.5 }
  };
  var CAR_COLORS = ["#2f4a6b", "#a33b32", "#d9d6cf", "#1d1f23", "#8a9099", "#2f5d50", "#c9a23a", "#5b3a6b", "#e9e6df", "#3d5677", "#7a2230", "#c46a3c"];

  // src/sim/money.ts
  var S_ = () => G.S;
  var personal = () => S_().personal || 0;
  function payOwner(amt, label = "Owner distribution") {
    const S = S_();
    amt = Math.round(amt * 100) / 100;
    if (amt <= 0) return "Enter an amount.";
    if (S.cash < amt) return `The company only has ${money(S.cash)}.`;
    post(S, { d: S.day, a: "owner", pl: 0, cash: -amt, m: label });
    S.personal = Math.round((personal() + amt) * 100) / 100;
    (S.plog || (S.plog = [])).push({ d: S.day, amt, m: label });
    if (S.plog.length > 200) S.plog.shift();
    log(`${label}: ${money(amt)} moved to your personal account.`);
    changed();
    return "";
  }
  function payPersonal(amt, m) {
    const S = S_();
    if (personal() >= amt) {
      S.personal = Math.round((personal() - amt) * 100) / 100;
      (S.plog || (S.plog = [])).push({ d: S.day, amt: -amt, m });
      if (S.plog.length > 200) S.plog.shift();
      return true;
    }
    if (S.cash < amt) return false;
    post(S, { d: S.day, a: "personal", pl: -amt, cash: -amt, m });
    return true;
  }
  function bonus(eid, amt) {
    const S = S_(), e = S.employees.find((x) => x.id === eid);
    if (!e) return "They no longer work here.";
    if (S.cash < amt) return `The company only has ${money(S.cash)}.`;
    post(S, { d: S.day, a: "bonus", pl: -amt * 1.0765, cash: -amt * 1.0765, m: `Bonus: ${e.name} (incl. payroll tax)` });
    const lift2 = clamp(amt / e.salary * 220, 2, 30);
    e.morale = clamp(e.morale + lift2, 0, 100);
    e.lastBonus = S.day;
    log(`You gave ${e.name} a ${money(amt)} bonus. Morale +${Math.round(lift2)}.`, "good");
    toast(`${e.name.split(" ")[0]} is thrilled`);
    changed();
    return "";
  }
  function bonusEveryone(amt) {
    const S = S_();
    const total2 = amt * S.employees.length * 1.0765;
    if (!S.employees.length) return "You have no employees yet.";
    if (S.cash < total2) return `That would cost ${money(total2)}.`;
    for (const e of S.employees) bonus(e.id, amt);
    return "";
  }
  function factorQuote() {
    const S = S_(), open = (S.arq || []).filter((x) => x.due > S.day);
    let face = 0, fee = 0;
    for (const x of open) {
      face += x.amt;
      fee += x.amt * (0.015 + 0.01 * (x.due - S.day) / 10) * (hasPerk("cleanBooks") ? 0.5 : 1) * (hasCap("treasury") ? 0.7 : 1);
    }
    return { face: Math.round(face * 100) / 100, fee: Math.round(fee * 100) / 100, n: open.length };
  }
  function factorInvoices() {
    const S = S_(), q = factorQuote();
    if (q.face < 1e3) return "There are no unpaid invoices worth factoring.";
    S.arq = (S.arq || []).filter((x) => x.due <= S.day);
    S.ar = Math.round(S.arq.reduce((a, x) => a + x.amt, 0) * 100) / 100;
    post(S, { d: S.day, a: "collections", pl: 0, cash: q.face, m: `Invoices sold to a factor (${q.n})` });
    post(S, { d: S.day, a: "interest", pl: -q.fee, cash: -q.fee, m: "Factoring fee" });
    S.factored = (S.factored || 0) + 1;
    log(`You sold ${money(q.face)} of unpaid invoices to a factor and got ${money(q.face - q.fee)} today. The fee was ${money(q.fee)}.`, "good");
    changed();
    return "";
  }

  // src/sim/capture.ts
  function scheduleOnramps() {
    const S = G.S;
    for (const v of VEHICLES) if (v.how === "onramp" && S.onramps[v.id] == null) S.onramps[v.id] = S.day + G.rng.int(45, Math.max(60, v.onrampEvery));
  }
  function applyForVehicle(vid) {
    const S = G.S, v = vehicle(vid);
    if (v.how !== "apply") return;
    if (S.vehicles[vid] || S.opps.some((o2) => o2.vehicle === vid && o2.tier === "vehicle") || S.props.some((p) => p.opp.vehicle === vid && p.opp.tier === "vehicle")) {
      toast("You already have that offer in progress.", "bad");
      return;
    }
    const o = genVehicleOpp(vid, "rfp");
    o.tracked = true;
    S.opps.push(o);
    log(`You started a ${v.name} offer. Write it from Pipeline when you're ready; GSA takes about ${Math.round(v.reviewDays / 30)} months to review.`);
  }
  function dailyCapture() {
    const S = G.S, C2 = BALANCE.capture, rng = G.rng;
    for (const o of S.opps) {
      if (o.stage === "forecast" && S.day >= o.rfpDay - C2.sourcesDaysBeforeRfp) {
        o.stage = "sources";
        if (o.tracked) log(`${buyer(o.office).short} released a sources sought for ${o.title}. Answer it to shape the RFP.`);
      }
      if (o.stage === "sources" && S.day >= o.rfpDay) {
        o.stage = "rfp";
        if (o.tracked) {
          log(`The RFP for ${o.title} is out. Proposals due ${dateLabel(o.due, { month: "short", day: "numeric" })}.`, "good");
          toast(`RFP released: ${o.title}`);
        }
      }
    }
    for (const b of BUYERS) if (rel(b.id) >= C2.warmOfficeRel && rng.chance(C2.warmForecastChance * rel(b.id) / 50)) {
      const o = genOpp({ office: b.id, stage: "forecast", seen: "forecast" });
      S.opps.push(o);
      log(`Your contact at ${b.short} gave you a heads-up on ${o.title}, expected ${dateLabel(o.rfpDay, { month: "short", year: "numeric" })}.`, "good");
    }
    const bd = wsCount("bd");
    if (bd > 0) {
      if (rng.chance(Math.min(0.9, C2.bdForecastChance * bd))) {
        const o = genOpp({ stage: rng.chance(0.6) ? "forecast" : "sources", seen: "forecast" });
        S.opps.push(o);
        log(`Your BD team found ${o.title} on the ${buyer(o.office).short} forecast.`);
      }
      const tracked = S.opps.filter((o) => o.tracked && o.stage !== "rfp" && o.tier !== "vehicle");
      for (const o of tracked) {
        o.capture = Math.min(100, o.capture + C2.bdDailyCapture * bd / tracked.length * (1 - o.capture / 110));
      }
      if (tracked.length) addRel(rng.pick(tracked).office, 0.3 * bd);
      else addRel(rng.pick(BUYERS).id, 0.6 * bd);
    }
    for (const v of VEHICLES) {
      if (v.how === "onramp" && S.onramps[v.id] != null && S.day >= S.onramps[v.id]) {
        S.onramps[v.id] = S.day + v.onrampEvery + rng.int(-30, 60);
        if (S.vehicles[v.id]) continue;
        const o = genVehicleOpp(v.id, "sources");
        S.opps.push(o);
        const ok = pastPerfCount() >= v.minPP && S.rep >= v.minRep;
        log(`${v.name} announced an on-ramp. Final RFP ${dateLabel(o.rfpDay, { month: "short", day: "numeric" })}.${ok ? "" : ` You need ${v.minPP} past performances and reputation ${v.minRep} to compete.`}`, ok ? "big" : "");
        if (ok) toast(`${v.name} on-ramp announced`);
      }
      const hold = S.vehicles[v.id];
      if (hold?.status === "held" && rng.chance(v.toPerMonth / 30)) {
        const warm = v.agencies === "all" ? BUYERS.filter((b) => rel(b.id) >= 15) : BUYERS.filter((b) => v.agencies.includes(b.agency) && rel(b.id) >= 15);
        const office5 = warm.length && rng.chance(0.6) ? rng.pick(warm).id : void 0;
        const o = genOpp({ vehicle: v.id, office: office5, stage: office5 ? "forecast" : "rfp", seen: "vehicle" });
        if (office5) {
          o.rfpDay = S.day + rng.int(20, 50);
          o.due = o.rfpDay + rng.int(10, 25);
        }
        S.opps.push(o);
        log(`${v.name} task order ${office5 ? "coming" : "released"}: ${o.title} for ${buyer(o.office).short}.`, "good");
      }
    }
    const p = S.player;
    if (p.certs.includes("8(a)") && p.eightAEnds && S.day === p.eightAEnds) log("Your nine years in the 8(a) program are over. No more 8(a) set-asides or sole-source awards.", "bad");
    S.opps = S.opps.filter((o) => o.due > S.day);
    const untracked = S.opps.filter((o) => !o.tracked);
    if (untracked.length > 40) {
      const drop = new Set(untracked.slice(0, untracked.length - 40).map((o) => o.id));
      S.opps = S.opps.filter((o) => !drop.has(o.id));
    }
  }
  function dailyFiscal() {
    const S = G.S, d = gameDate(S.day), m = d.getMonth();
    if (m === 8 && d.getDate() === 1 && S.registered) {
      log("Fiscal year-end: agencies are spending what is left of their budgets. Expect quick awards with short deadlines from offices that know you, all through September.", "big");
      toast("Fiscal year-end spending is on");
    }
    if (m === 9 && d.getDate() === 1) {
      let n = 0;
      for (const o2 of S.opps) if ((o2.stage === "forecast" || o2.stage === "sources") && !o2.recompete && o2.tier !== "vehicle" && o2.rfpDay - S.day < 75 && G.rng.chance(0.5)) {
        const slip = G.rng.int(14, 40);
        o2.rfpDay += slip;
        o2.due += slip;
        n++;
      }
      if (S.registered) log(`New fiscal year under a continuing resolution: agencies cannot start new programs yet.${n ? ` ${n} RFP${n > 1 ? "s" : ""} you were watching slipped by two to six weeks.` : ""} Recompetes and option years carry on.`, n ? "bad" : "");
    }
    if (m !== 8 || !S.registered || !G.rng.chance(0.22)) return;
    const warm = BUYERS.filter((b2) => rel(b2.id) >= 15 && b2.agency !== "sled");
    if (!warm.length) return;
    const b = G.rng.pick(warm), o = genOpp({ office: b.id, tier: G.rng.chance(0.65) ? "micro" : "sb", stage: "rfp", seen: "forecast" });
    o.due = S.day + (o.tier === "micro" ? G.rng.int(5, 9) : G.rng.int(10, 14));
    if (o.tier !== "micro") {
      o.value = Math.min(o.value, 15e5);
      o.months = Math.min(o.months, 12);
    }
    o.capture = Math.max(o.capture, 25);
    o.tracked = true;
    o.yearEnd = true;
    o.title += " (year-end)";
    S.opps.push(o);
    log(`${b.short} has year-end money for ${o.title}. Proposals due ${dateLabel(o.due, { month: "short", day: "numeric" })}.`, "good");
  }

  // src/sim/office.ts
  function leaseOffice(id) {
    const S = G.S, o = OFFICES.find((x) => x.id === id);
    if (seatsUsed() > o.seats + branchSeats()) {
      toast("Too many people in seats for that office.", "bad");
      return;
    }
    const deposit = o.rent * 2;
    if (S.cash < deposit) {
      toast(`You need ${money(deposit)} for the deposit.`, "bad");
      return;
    }
    if (deposit) post(S, { d: S.day, a: "facilities", pl: -deposit, cash: -deposit, m: "Deposit: " + o.name });
    S.office = id;
    if (clearAmenities()) log("Your old build-out stays with the old lease. The new space starts bare.");
    log(`You moved into a ${o.name.toLowerCase()} for ${money(o.rent)} a month.`, "big");
    checkAchievements();
  }
  function genAcqTarget() {
    const S = G.S, A3 = BALANCE.acquisitions, rng = G.rng;
    const size = rng.int(4, 40), rev = size * rng.range(16e4, 23e4);
    const mult = rng.range(A3.multMin, A3.multMax) * (S.player.bg === "finance" ? A3.financePerk : 1) * (S.employees.some((e) => e.fn === "fin" && e.level === "c") ? A3.cfoPerk : 1);
    return {
      id: rng.id(),
      name: rng.pick(COMPANY_PREFIX) + " " + rng.pick(COMPANY_SUFFIX),
      size,
      rev: Math.round(rev),
      price: Math.round(rev * mult / 1e3) * 1e3,
      domain: rng.pick(Object.keys(SERVICES)),
      agency: rng.pick(AGENCIES).id,
      cert: rng.chance(0.3) ? rng.pick(["8(a)", "HUBZone"]) : null
    };
  }
  function dailyAcq() {
    const S = G.S, A3 = BALANCE.acquisitions;
    if (ttm() >= A3.unlockTtm && S.acqTargets.length < A3.maxTargets && G.rng.chance(A3.spawnChance)) S.acqTargets.push(genAcqTarget());
  }
  function acquire(tid) {
    const S = G.S, t = S.acqTargets.find((x) => x.id === tid);
    if (!t) return;
    if (S.cash < t.price) {
      toast("Not enough cash.", "bad");
      return;
    }
    post(S, { d: S.day, a: "acquisition", pl: 0, cash: -t.price, m: "Acquired " + t.name });
    const fte = Math.max(1, Math.round(t.size * 0.85));
    const c = {
      id: G.rng.id(),
      title: `${SERVICES[t.domain][0]} (acquired)`,
      agency: t.agency,
      tier: "sb",
      annual: t.rev,
      months: 36,
      monthsDone: 6,
      lcats: [{ fn: t.domain, n: fte }],
      selfDays: 0,
      cpars: [4, 4, 3],
      avgCpars: 3.7,
      prime: null,
      setAside: "SB",
      startDay: S.day,
      badMonths: 0
    };
    S.contracts.push(c);
    for (let i = 0; i < t.size; i++) {
      const p = genCandidate();
      p.fn = i === 0 ? "pm" : t.domain;
      p.salary = salaryFor(p.fn, p.level, p.clearance);
      p.mode = "remote";
      p.morale = 55;
      p.hiredDay = S.day;
      p.assign = i < fte ? "c:" + c.id : FUNCTIONS[p.fn].ws;
      S.employees.push(p);
    }
    S.pastPerf.push({ title: t.name + " legacy work", agency: t.agency, rating: 4 });
    S.acqTargets = S.acqTargets.filter((x) => x.id !== tid);
    S.stats.acquisitions++;
    S.rep = clamp(S.rep + 6, 0, 100);
    log(`You acquired ${t.name}: ${t.size} people and ${money(t.rev)} in revenue.`, "big");
    checkAchievements();
  }

  // src/sim/delivery.ts
  var cevents = () => {
    var _a;
    return (_a = G.S).cevents || (_a.cevents = []);
  };
  var openCEvents = () => cevents().filter((e) => e.until >= G.S.day && G.S.contracts.some((c) => c.id === e.cid));
  var isStopped = (c) => (c.stopUntil || 0) > G.S.day;
  function monthlyDelivery(c) {
    const S = G.S, rng = G.rng, x = c, off = c.office || c.agency;
    if (c.months >= 24 && c.monthsDone > 0 && c.monthsDone % 12 === 0 && c.monthsDone < c.months) {
      const p = Math.min(0.99, (c.avgCpars >= 4 ? 0.97 : c.avgCpars >= 3 ? 0.85 : 0.45) + (hasCap("excel") ? 0.05 : 0));
      if (rng.chance(p)) log(`${agency(c.agency).name} exercised option year ${c.monthsDone / 12} on ${c.title}.`, "good");
      else {
        c.months = c.monthsDone;
        log(`${agency(c.agency).name} declined the next option on ${c.title}. It ends this month${c.avgCpars < 3 ? "; performance was the reason" : ", budget priorities changed"}.`, "bad");
        toast(`Option not exercised: ${c.title}`);
        return;
      }
    }
    x.stopDays = 0;
    if (c.tier === "micro" || c.monthsDone >= c.months || rng.next() > 0.05 * (hasCap("pmo") ? 0.6 : 1)) return;
    const kind = rng.pick(["mod", "mod", "escalation", "escalation", "stop"]);
    if (kind === "stop") {
      if (isStopped(c)) return;
      x.stopUntil = S.day + rng.int(10, 25);
      log(`Stop-work order on ${c.title}: ${rng.pick(["a bid protest on the follow-on", "a continuing resolution froze new funding", "the program office is re-scoping"])}. No billing until it lifts; your staff still get paid.`, "bad");
      toast(`Stop-work: ${c.title}`);
      return;
    }
    if (openCEvents().some((e) => e.cid === c.id)) return;
    if (kind === "mod") {
      const add2 = Math.max(1, Math.round(c.lcats.reduce((a, l) => a + l.n, 0) * 0.15)), val = Math.round(c.annual * 0.15);
      cevents().push({
        id: rng.id(),
        cid: c.id,
        kind,
        until: S.day + 10,
        data: { add: add2, val },
        title: `Scope growth on ${c.title}`,
        text: `The COR wants to add work: ${add2} more FTE for about ${money(val)} a year more. You'd have to staff it.`,
        options: [{ label: `Accept the modification (+${valueLabel(val, 12)})`, note: `Revenue grows, and you need ${add2} more people on it.` }, { label: "Decline", note: "No new staffing burden. The customer is a little disappointed." }]
      });
      log(`The customer on ${c.title} wants to grow the scope. Open Contracts to answer.`);
      toast("Scope growth offer in Contracts");
    } else {
      const staff = S.employees.filter((e2) => e2.assign === "c:" + c.id);
      if (!staff.length) return;
      const e = staff.slice().sort((a, b) => a.skill - b.skill)[0];
      cevents().push({
        id: rng.id(),
        cid: c.id,
        kind,
        until: S.day + 7,
        data: { eid: e.id },
        title: `Customer complaint on ${c.title}`,
        text: `The COR says ${e.name} is missing deadlines and wants someone else on the contract.`,
        options: [{ label: `Pull ${e.name.split(" ")[0]} off the contract`, note: "The customer is happy. They go to the bench and their morale drops." }, { label: `Stand behind ${e.name.split(" ")[0]}`, note: "Relationship with the customer drops. Their morale and loyalty go up." }]
      });
      log(`A customer complaint came in on ${c.title}. Open Contracts to respond.`, "bad");
      toast("Customer complaint in Contracts");
    }
  }
  function resolveCEvent(id, choice) {
    const S = G.S, ev = cevents().find((e) => e.id === id);
    if (!ev) return "That has passed.";
    S.cevents = cevents().filter((e) => e !== ev);
    const c = S.contracts.find((x) => x.id === ev.cid);
    if (!c) return "";
    const off = c.office || c.agency;
    if (ev.kind === "mod") {
      if (choice === 0) {
        c.annual += ev.data.val;
        const l = c.lcats.slice().sort((a, b) => b.n - a.n)[0];
        if (l) l.n += ev.data.add;
        staffChanged();
        addRel(off, 4);
        log(`Modification signed: ${c.title} grew by ${money(ev.data.val)} a year. Staff the new seats.`, "good");
      } else {
        addRel(off, -3);
        log(`You declined the added scope on ${c.title}.`);
      }
    } else {
      const e = S.employees.find((x) => x.id === ev.data.eid);
      if (choice === 0) {
        if (e) {
          e.assign = "bench";
          e.morale -= 12;
          staffChanged();
        }
        addRel(off, 3);
        log(`You moved ${e?.name || "them"} off ${c.title}. The COR is satisfied. Backfill the seat.`);
      } else {
        if (e) e.morale = Math.min(100, e.morale + 10);
        addRel(off, -6);
        log(`You stood behind ${e?.name || "your employee"} on ${c.title}. The COR is not pleased.`, "bad");
      }
    }
    return "";
  }

  // src/sim/quarter.ts
  var qs = () => {
    var _a;
    return (_a = G.S).quarters || (_a.quarters = []);
  };
  var quarters = () => qs();
  function quarterClose(month) {
    if (month % 3 !== 0) return;
    const S = G.S, ms = S.months.slice(-3), prev = qs()[qs().length - 1];
    const tot = ms.reduce((a, m) => {
      const p = pnl(m);
      return { rev: a.rev + p.revenue, op: a.op + p.operating };
    }, { rev: 0, op: 0 });
    const st2 = S.stats, base2 = prev?.snap || {};
    const d = (k) => prev || S.day < 100 ? (st2[k] || 0) - (base2[k] || 0) : -1;
    const q = {
      q: month / 3,
      rev: Math.round(tot.rev),
      op: Math.round(tot.op),
      wins: d("wins"),
      bids: prev && base2.losses == null ? -1 : d("wins") < 0 ? -1 : d("wins") + d("losses"),
      hires: d("hires"),
      quits: d("quits"),
      heads: S.employees.length,
      cash: Math.round(S.cash),
      snap: { wins: st2.wins || 0, losses: st2.losses || 0, bids: st2.bids || 0, hires: st2.hires || 0, quits: st2.quits || 0 }
    };
    qs().push(q);
    if (qs().length > 16) qs().shift();
    const g = prev && prev.rev > 0 ? Math.round((q.rev / prev.rev - 1) * 100) : null;
    log(`Quarter ${q.q} review: revenue ${money(q.rev)}${g != null ? ` (${g >= 0 ? "+" : ""}${g}% on last quarter)` : ""}, operating ${q.rev ? Math.round(q.op / q.rev * 100) : 0}% margin${q.bids >= 0 ? `, won ${q.wins} of ${q.bids} bids decided` : ""}.`, q.op >= 0 ? "good" : "bad");
  }

  // src/config/cities.ts
  var NO_RIVER = { x0: -9999, x1: -9998, bridges: [] };
  var h = (n) => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  var pick = (arr, n) => arr[Math.floor(h(n) * arr.length) % arr.length];
  var FILL = {
    down: ["tower_blue", "tower_teal", "tower_dark", "office_stone", "office_gray", "hotel", "garage"],
    gov: ["civic", "brutalist", "gov_tower", "office_stone", "office_gray"],
    mid: ["office_brick", "office_gray", "retail", "apartments", "garage", "hotel"],
    res: ["rowhouses", "apartments", "rowhouses", "retail", "apartments"],
    base: ["hangar", "brutalist", "hangar", "gov_tower_w", null],
    strip: ["hotel", "tower_dark", "hotel", "tower_teal", "retail"]
  };
  var PALMS = ["palm_a", "palm_b", "palm_a", "tree_a"];
  var PINES = ["pine_a", "pine_b", "tree_c"];
  var STYLES = {
    nyc: {
      down: ["deco_tower", "deco_tower_b", "tower_dark", "tower_blue", "deco_tower", "office_stone"],
      gov: ["civic", "gov_tower", "deco_tower_b", "office_stone"],
      mid: ["brownstones", "office_brick", "deco_tower_b", "apartments", "retail"],
      res: ["brownstones", "brownstones", "apartments", "retail", "brownstones"],
      models: { nyc_tower: "deco_tower", nyc_fed: "tower_dark" }
    },
    la: {
      down: ["tower_blue", "tower_teal", "glass_mid_b", "hotel", "stucco_b"],
      mid: ["stucco", "stucco_b", "retail", "glass_mid", "stucco"],
      res: ["stucco", "stucco", "retail", "stucco_b", "apartments"],
      trees: PALMS,
      models: { la_beach: "pier", la_tower: "glass_mid_b", la_county: "gov_tower" }
    },
    sd: {
      down: ["tower_teal", "tower_blue", "hotel", "stucco_b", "glass_mid"],
      mid: ["stucco", "stucco_b", "retail", "glass_mid"],
      res: ["stucco", "stucco", "stucco_b", "retail"],
      trees: PALMS,
      models: { sd_marina: "marina", sd_tower: "glass_mid", sd_county: "stucco_b" }
    },
    mia: {
      down: ["tower_teal", "tower_blue", "deco_yellow", "hotel", "tower_teal"],
      mid: ["deco_pink", "deco_mint", "deco_yellow", "retail", "stucco"],
      res: ["deco_mint", "deco_pink", "stucco", "deco_yellow", "retail"],
      trees: PALMS,
      models: { mia_marina: "marina", mia_beach: "pier", mia_tower: "tower_teal", mia_county: "gov_tower" }
    },
    hsv: {
      down: ["glass_mid_b", "office_gray", "tower_teal", "hotel"],
      mid: ["glass_mid", "office_gray", "retail", "apartments", "glass_mid"],
      res: ["rowhouses", "apartments", "retail", "stucco"],
      monuments: { "8,0": "rocket" },
      models: { hsv_park: "glass_mid_b", hsv_city: "gov_tower" }
    },
    ric: {
      mid: ["office_brick", "rowhouses", "retail", "brownstones", "office_stone"],
      res: ["rowhouses", "brownstones", "rowhouses", "retail", "apartments"],
      models: { ric_state: "state_capitol" }
    },
    las: {
      down: ["casino_tower", "tower_dark", "hotel", "tower_teal"],
      strip: ["hotel", "deco_yellow", "tower_dark", "hotel", "tower_teal", "stucco_b"],
      mid: ["stucco", "stucco_b", "retail", "garage"],
      res: ["stucco", "stucco", "stucco_b", "retail"],
      trees: PALMS,
      models: { las_casino: "casino_tower", las_county: "glass_mid" }
    },
    sea: {
      down: ["tower_dark", "tower_blue", "glass_mid_b", "tower_teal", "glass_mid_b"],
      mid: ["glass_mid", "glass_mid_b", "office_brick", "apartments", "retail"],
      res: ["apartments", "rowhouses", "glass_mid", "apartments"],
      trees: PINES,
      monuments: { "5,3": "obs_tower" },
      models: { sea_marina: "marina", sea_tower: "glass_mid_b", sea_county: "office_gray" }
    },
    cle: {
      down: ["deco_tower_b", "tower_dark", "office_stone", "office_brick"],
      mid: ["office_brick", "brownstones", "retail", "garage", "apartments"],
      res: ["rowhouses", "brownstones", "apartments", "retail"],
      models: { cle_ohio: "gov_tower" }
    }
  };
  var WIDE = /* @__PURE__ */ new Set(["hangar", "brutalist", "civic", "civic_wide", "state_capitol"]);
  function layout(id, rows, places, river = NO_RIVER) {
    const st2 = STYLES[id] || {}, fill = (t) => st2[t] || FILL[t];
    const cols = rows[0].length, nrows = rows.length, blocks = [];
    const placeAt = new Set(places.filter((p) => Array.isArray(p.at)).map((p) => p.at.slice(0, 2).join(",")));
    rows.forEach((row2, j) => [...row2].forEach((c, i) => {
      const seed = id.length * 1e3 + i * 37 + j * 101;
      const forced = placeAt.has(i + "," + j);
      if (c === "W") {
        blocks.push({ i, j, kind: "water" });
        return;
      }
      if (c === "L") {
        const lm = places.find((p) => Array.isArray(p.at) && p.at[0] === i && p.at[1] === j && p.at[2] < 0);
        if (!forced || lm) {
          blocks.push({ i, j, kind: "beach", monument: lm ? st2.models?.[lm.id] : void 0 });
          return;
        }
      }
      if (c === "P" && !forced) {
        const mon = st2.monuments?.[i + "," + j];
        blocks.push({ i, j, kind: "park", trees: mon ? 6 : 6 + Math.floor(h(seed) * 10), monument: mon });
        return;
      }
      const type = { D: "down", G: "gov", M: "mid", R: "res", B: "base", S: "strip", P: "mid", L: "res" }[c] || "mid";
      if (type === "base" || type === "gov") {
        const wide = (m) => !m ? null : WIDE.has(m) ? m : m.endsWith("_w") ? m : m + "_w";
        const src = type === "base" ? FILL.base : ["civic", "brutalist", "civic_wide", ...fill("gov")];
        blocks.push({ i, j, kind: "lots", wide: true, lots: [0, 1].map((k) => wide(pick(src, seed + k * 7) ?? null)), trees: type === "base" ? 6 : void 0 });
        return;
      }
      const lots = [0, 1, 2, 3].map((k) => pick(fill(type), seed + k * 7) ?? null);
      blocks.push({ i, j, kind: "lots", lots: lots.map((m, k) => m === "casino_tower" && lots.indexOf(m) !== k ? "hotel" : m), trees: type === "base" ? 6 : void 0 });
    }));
    for (const p of places) if (Array.isArray(p.at) && p.at[2] >= 0) {
      const b = blocks.find((q) => q.i === p.at[0] && q.j === p.at[1]);
      if (!b || !b.lots) continue;
      const k = p.at[2], want = p.kind === "airport" ? "terminal" : st2.models?.[p.id];
      if (want) b.lots[k] = b.wide && !WIDE.has(want) && !want.endsWith("_w") ? want + "_w" : !b.wide && want.endsWith("_w") ? want.slice(0, -2) : want;
      else if (!b.lots[k]) b.lots[k] = b.wide ? "office_gray_w" : "office_gray";
    }
    return { grid: { cols, rows: nrows, pitch: 90, road: 18, block: 72 }, map: { w: 18 + cols * 90, h: 18 + nrows * 90 }, blocks, river };
  }
  var colRiver = (col, bridges) => ({ x0: 18 + col * 90, x1: 90 + col * 90, bridges });
  var common = (id, at, names) => [
    { id: id + "_airport", name: names.airport, kind: "airport", at: at.airport, blurb: "Flights to every contracting hub. Rental counters closed: taxis wait outside." },
    { id: id + "_hotel", name: names.hotel, kind: "hotel", at: at.hotel, blurb: "Your room is booked whenever you are in town without a place of your own." },
    { id: id + "_gym", name: names.gym, kind: "club", at: at.gym, blurb: "Day passes for travelers, monthly memberships for locals.", cost: "$35 day pass" },
    { id: id + "_food", name: names.food, kind: "restaurant", at: at.food, blurb: "The local favorite for business lunches." },
    { id: id + "_realty", name: names.realty, kind: "realty", at: at.realty, blurb: "Condos for executives who come to town often." }
  ];
  var CITY_LIST = [];
  function add(c) {
    const L2 = layout(c.id, c.rows, c.places, c.riverCol != null ? colRiver(c.riverCol, c.bridges || []) : NO_RIVER);
    CITY_LIST.push({ ...c, ...L2, megas: [], trees: STYLES[c.id]?.trees });
  }
  CITY_LIST.push({
    id: "dc",
    name: "Washington, D.C.",
    state: "DC",
    label: "Washington, D.C.",
    blurb: "Home. Every agency headquarters, every prime, every networking night.",
    perks: "Agency headquarters, the primes, the Pentagon.",
    flightH: 0,
    fare: 0,
    hotel: 0,
    condo: 0,
    grid: GRID,
    map: MAP,
    river: RIVER,
    megas: MEGAS,
    blocks: BLOCKS,
    places: [...PLACES, { id: "dc_airport", name: "Reagan National Airport", kind: "airport", at: [0, 1, 1], blurb: "Flights to every contracting hub." }]
  });
  add({
    id: "nyc",
    name: "New York City",
    state: "NY",
    label: "New York",
    blurb: "The biggest market in the country, finance and federal both.",
    perks: "FEMA Region 2, VA New York Harbor, rooftop bars full of bankers.",
    flightH: 1.5,
    fare: 289,
    hotel: 459,
    condo: 145e4,
    rows: ["WRRMMDDDW", "WRMMDDDDW", "WRMGGDDDW", "WRMMPPDMW", "WRMMPPMRW", "WRRMMMRRW", "WRRRMRRRW", "WRRRRRRRW"],
    places: [
      ...common("nyc", { airport: [7, 7, 0], hotel: [5, 1, 1], gym: [3, 1, 0], food: [6, 0, 2], realty: [3, 5, 0] }, { airport: "LaGuardia Airport", hotel: "The Hudson Grand", gym: "Midtown Athletic Club", food: "Delmonico Row", realty: "Manhattan Residential" }),
      { id: "nyc_fed", name: "26 Federal Plaza", kind: "agency", at: [3, 2, 1], agencies: ["dhs", "va"], offices: ["dhs.fema2", "va.nyh"], blurb: "The federal tower downtown: FEMA Region 2 and the VA." },
      { id: "nyc_tower", name: "One Liberty Tower", kind: "tower", at: [6, 1, 0], tenants: [PRIMES[1], PRIMES[4], "Hudson Analytics", "Empire Federal"], blurb: "Financial district tower. Two primes run their civilian groups from here." },
      { id: "nyc_city", name: "NYC Office of Technology and Innovation", kind: "local", at: [4, 2, 0], offices: ["sled.nycoti"], blurb: "The city buys software and services by the billion." },
      { id: "nyc_roof", name: "Skyline Rooftop", kind: "venue", at: [6, 2, 3], blurb: "Networking nights Tuesday and Thursday, 5 to 10 PM. Bring business cards." }
    ]
  });
  add({
    id: "la",
    name: "Los Angeles",
    state: "CA",
    label: "Los Angeles",
    blurb: "Space country. Space Systems Command buys satellites and ground systems here.",
    perks: "Space Systems Command at Los Angeles AFB, beaches, the space primes.",
    flightH: 5.5,
    fare: 412,
    hotel: 329,
    condo: 118e4,
    rows: ["LLMMRRRRM", "LLMBBMRRM", "LLMBBMDDM", "LLRMMMDDM", "LLRRMPMMR", "LLRRRRRRR", "LLRRPRRRR"],
    places: [
      ...common("la", { airport: [2, 0, 0], hotel: [6, 2, 1], gym: [2, 4, 0], food: [7, 3, 0], realty: [5, 5, 0] }, { airport: "LAX", hotel: "The Bonaventure", gym: "Muscle Beach Club", food: "Sunset Grill", realty: "Westside Properties" }),
      { id: "la_ssc", name: "Los Angeles Air Force Base", kind: "agency", at: [3, 1, 0], agencies: ["usaf"], offices: ["usaf.ssc"], blurb: "Home of Space Systems Command. Badge or escort required." },
      { id: "la_tower", name: "El Segundo Aerospace Center", kind: "tower", at: [5, 2, 0], tenants: [PRIMES[0], PRIMES[6], "Pacific Orbital", "Mesa Ground Systems"], blurb: "The space primes, a block from the base." },
      { id: "la_beach", name: "Manhattan Beach Pier", kind: "landmark", at: [1, 3, -1], blurb: "Surfers at dawn, satellite engineers at lunch." },
      { id: "la_county", name: "L.A. County Hall of Administration", kind: "local", at: [6, 3, 1], offices: ["sled.lacounty"], blurb: "The largest county government in the country buys IT, health systems and help desks." }
    ]
  });
  add({
    id: "sd",
    name: "San Diego",
    state: "CA",
    label: "San Diego",
    blurb: "A Navy town. NIWC Pacific and the fleet buy IT, cyber and ships here.",
    perks: "Naval Base San Diego, NIWC Pacific, the marina and CEO yachts.",
    flightH: 5.5,
    fare: 398,
    hotel: 289,
    condo: 98e4,
    rows: ["WWBBBMRRR", "WWBBBMRRR", "WWMMDDMRR", "WWLMDDMRR", "WWLLMMPRR", "WWLLRRRRR"],
    places: [
      ...common("sd", { airport: [5, 3, 1], hotel: [4, 2, 0], gym: [6, 2, 0], food: [5, 2, 2], realty: [6, 5, 0] }, { airport: "San Diego International", hotel: "The Gaslamp Grand", gym: "Coronado Fitness", food: "Harborside Fish House", realty: "Bay Point Realty" }),
      { id: "sd_navy", name: "Naval Base San Diego", kind: "agency", at: [3, 0, 0], agencies: ["navy"], offices: ["navy.niwcpac", "navy.navwar"], blurb: "The Navy's Pacific fleet and its IT buyers. Badge or escort required." },
      { id: "sd_tower", name: "Point Loma Tech Park", kind: "tower", at: [5, 1, 0], tenants: [PRIMES[5], PRIMES[2], "Harbor Cyber", "Pacific Fleet Services"], blurb: "Navy IT contractors around the corner from the base." },
      { id: "sd_marina", name: "Harbor Island Marina", kind: "marina", at: [3, 3, 2], blurb: "Yachts, sailboats, and executives who invite their partners out on the bay." },
      { id: "sd_county", name: "San Diego County Operations Center", kind: "local", at: [4, 3, 0], offices: ["sled.sdcounty"], blurb: "County purchasing. California small business rules apply." }
    ]
  });
  add({
    id: "mia",
    name: "Miami",
    state: "FL",
    label: "Miami",
    blurb: "SOUTHCOM, the Coast Guard, and deals done on boats.",
    perks: "U.S. Southern Command in Doral, beaches, yachts.",
    flightH: 2.5,
    fare: 268,
    hotel: 349,
    condo: 89e4,
    rows: ["RRMMDDLWW", "RBBMDDLWW", "RBBMDMLWW", "RRMMMMLWW", "RRRPRRLWW"],
    places: [
      ...common("mia", { airport: [0, 0, 0], hotel: [4, 1, 1], gym: [5, 2, 0], food: [5, 0, 1], realty: [5, 3, 0] }, { airport: "Miami International", hotel: "The Brickell Palm", gym: "South Beach Iron", food: "Calle Ocho Cafe", realty: "Biscayne Realty" }),
      { id: "mia_southcom", name: "U.S. Southern Command", kind: "agency", at: [1, 1, 0], agencies: ["army"], offices: ["army.southcom"], blurb: "SOUTHCOM headquarters in Doral. Badge or escort required." },
      { id: "mia_tower", name: "Brickell Financial Center", kind: "tower", at: [4, 0, 0], tenants: [PRIMES[3], PRIMES[7], "Caribe Logistics", "Sunrise Federal"], blurb: "Primes chasing SOUTHCOM and Coast Guard work." },
      { id: "mia_marina", name: "Biscayne Bay Marina", kind: "marina", at: [5, 4, 3], blurb: "Superyachts. If an executive likes you, they will take you out." },
      { id: "mia_beach", name: "South Beach", kind: "landmark", at: [6, 2, -1], blurb: "Art deco, sand and sunburn." },
      { id: "mia_county", name: "Stephen P. Clark Government Center", kind: "local", at: [4, 2, 0], offices: ["sled.miamidade"], blurb: "Miami-Dade County IT. Payments come through MyFloridaMarketPlace." }
    ]
  });
  add({
    id: "hsv",
    name: "Huntsville",
    state: "AL",
    label: "Huntsville, Alabama",
    blurb: "Rocket City. Redstone Arsenal and NASA Marshall buy billions in engineering and IT.",
    perks: "Redstone Arsenal, NASA Marshall, Cummings Research Park.",
    flightH: 2,
    fare: 236,
    hotel: 169,
    condo: 34e4,
    rows: ["RRMMBBBBP", "RRMMBBBBP", "RMDDMBBBP", "RMDDMMMRR", "RRMPMRRRR"],
    places: [
      ...common("hsv", { airport: [0, 0, 0], hotel: [2, 2, 1], gym: [3, 3, 0], food: [3, 2, 2], realty: [6, 4, 0] }, { airport: "Huntsville International", hotel: "The Rocket City Inn", gym: "Redstone Fitness", food: "Big Spring Smokehouse", realty: "Tennessee Valley Homes" }),
      { id: "hsv_redstone", name: "Redstone Arsenal", kind: "agency", at: [5, 1, 0], agencies: ["army", "nasa"], offices: ["army.redstone", "nasa.msfc"], blurb: "Army Contracting Command and NASA Marshall behind one gate. Badge or escort required." },
      { id: "hsv_park", name: "Cummings Research Park Tower", kind: "tower", at: [2, 1, 0], tenants: [PRIMES[0], PRIMES[2], PRIMES[3], "Rocket City Engineering", "Tennessee Valley Systems"], blurb: "The second largest research park in the country. Every defense prime has an office." },
      { id: "hsv_venue", name: "Space Camp Hall", kind: "venue", at: [4, 3, 1], blurb: "Defense industry mixers Tuesday and Thursday, 5 to 10 PM." },
      { id: "hsv_city", name: "Huntsville City Hall", kind: "local", at: [2, 3, 2], offices: ["sled.hsv"], blurb: "The city runs its own IT shop and buys locally when it can." }
    ]
  });
  add({
    id: "ric",
    name: "Richmond",
    state: "VA",
    label: "Richmond, Virginia",
    blurb: "The state capital. Virginia buys IT, and DLA Aviation runs out of Defense Supply Center Richmond.",
    perks: "Virginia state government, DLA Aviation.",
    flightH: 0.75,
    fare: 0,
    hotel: 159,
    condo: 41e4,
    riverCol: 3,
    bridges: [1, 3, 5],
    rows: ["RRMWMBBP", "RMDWDMBB", "RMGWGDMR", "RRMWMMRR", "RRPWRRRR"],
    places: [
      ...common("ric", { airport: [6, 3, 0], hotel: [4, 1, 1], gym: [2, 1, 0], food: [5, 2, 2], realty: [1, 3, 0] }, { airport: "Richmond International", hotel: "The Jefferson House", gym: "River City Gym", food: "Shockoe Slip Grill", realty: "James River Realty" }),
      { id: "ric_state", name: "Virginia State Capitol", kind: "local", at: [4, 2, 0], offices: ["sled.vita"], blurb: "The Commonwealth's IT agency and procurement office. State contracting runs on its own rules." },
      { id: "ric_dla", name: "Defense Supply Center Richmond", kind: "agency", at: [6, 0, 0], agencies: ["dla"], offices: ["dla.richmond"], blurb: "DLA Aviation. Badge or escort required." }
    ]
  });
  add({
    id: "las",
    name: "Las Vegas",
    state: "NV",
    label: "Las Vegas",
    blurb: "Nellis Air Force Base, trade shows, and casinos where partners blow off steam.",
    perks: "Nellis AFB, casinos, the biggest trade shows of the year.",
    flightH: 5,
    fare: 219,
    hotel: 189,
    condo: 52e4,
    rows: ["RRMSSMRRB", "RRMSSMRBB", "RMDSSMRBB", "RMMSSMRRR", "RRMSSRRPR"],
    places: [
      ...common("las", { airport: [5, 0, 0], hotel: [3, 3, 1], gym: [2, 2, 0], food: [4, 1, 0], realty: [1, 4, 0] }, { airport: "Harry Reid International", hotel: "The Desert Palms", gym: "Strip Fitness", food: "Neon Steakhouse", realty: "Summerlin Realty" }),
      { id: "las_casino", name: "The Golden Mirage Casino", kind: "casino", at: [3, 2, 0], blurb: "Blackjack tables, high-roller rooms, and a few executives who love a game." },
      { id: "las_nellis", name: "Nellis Air Force Base", kind: "agency", at: [7, 1, 0], agencies: ["usaf"], offices: ["usaf.nellis"], blurb: "Air Force Warfare Center. Badge or escort required." },
      { id: "las_conv", name: "Convention Center", kind: "venue", at: [4, 3, 3], blurb: "Trade show receptions Tuesday and Thursday, 5 to 10 PM." },
      { id: "las_county", name: "Clark County Government Center", kind: "local", at: [2, 1, 1], offices: ["sled.clark"], blurb: "Clark County buys for the Strip, the airport and two million residents." }
    ]
  });
  add({
    id: "sea",
    name: "Seattle",
    state: "WA",
    label: "Seattle",
    blurb: "Cloud giants and the Navy's Puget Sound shipyard.",
    perks: "Puget Sound Naval Shipyard, cloud partners.",
    flightH: 5.5,
    fare: 359,
    hotel: 309,
    condo: 86e4,
    rows: ["WWMMDDRR", "WWMDDDRR", "WWBBMMRR", "WWBBMPRR", "WWRRRRRR"],
    places: [
      ...common("sea", { airport: [6, 0, 0], hotel: [4, 1, 1], gym: [5, 2, 0], food: [3, 0, 2], realty: [6, 4, 0] }, { airport: "Sea-Tac Airport", hotel: "The Sound Hotel", gym: "Capitol Hill Climbing Gym", food: "Pike Place Chowder", realty: "Emerald City Homes" }),
      { id: "sea_psns", name: "Puget Sound Naval Shipyard", kind: "agency", at: [2, 2, 0], agencies: ["navy"], offices: ["navy.psns"], blurb: "Ship maintenance and a huge IT footprint. Badge or escort required." },
      { id: "sea_tower", name: "Cloud Partners Tower", kind: "tower", at: [4, 0, 0], tenants: [PRIMES[4], "Cascade Cloud Federal", "Rainier Data"], blurb: "Where cloud resellers and federal partners meet." },
      { id: "sea_marina", name: "Elliott Bay Marina", kind: "marina", at: [2, 4, 0], blurb: "Sailboats and the odd tech billionaire." },
      { id: "sea_county", name: "King County Chinook Building", kind: "local", at: [3, 1, 0], offices: ["sled.king"], blurb: "King County IT: cloud, data and a lot of help desk work." }
    ]
  });
  add({
    id: "cle",
    name: "Cleveland",
    state: "OH",
    label: "Cleveland",
    blurb: "NASA Glenn, a low cost of living, and a growing defense finance hub.",
    perks: "NASA Glenn Research Center, cheap office space.",
    flightH: 1.5,
    fare: 198,
    hotel: 149,
    condo: 26e4,
    rows: ["RRMMMRRB", "RMDDMRBB", "RMDGMMRR", "RRMPMRRR", "WWWWWWWW"],
    places: [
      ...common("cle", { airport: [7, 3, 0], hotel: [2, 1, 1], gym: [4, 2, 0], food: [3, 1, 2], realty: [1, 3, 0] }, { airport: "Cleveland Hopkins", hotel: "The Terminal Tower Hotel", gym: "Lakefront Gym", food: "West Side Market Grill", realty: "Lake Erie Realty" }),
      { id: "cle_glenn", name: "NASA Glenn Research Center", kind: "agency", at: [6, 1, 0], agencies: ["nasa"], offices: ["nasa.grc"], blurb: "Propulsion and power research. Badge or escort required." },
      { id: "cle_ohio", name: "Ohio Department of Administrative Services", kind: "local", at: [3, 2, 1], offices: ["sled.ohdas"], blurb: "Ohio's state IT buyers." }
    ]
  });
  var CITIES = Object.fromEntries(CITY_LIST.map((c) => [c.id, c]));
  var CITY_IDS = CITY_LIST.map((c) => c.id);
  var cityOf = (id) => CITIES[id || "dc"] || CITIES.dc;

  // src/sim/realestate.ts
  var S_2 = () => G.S;
  var PROP_TYPES = [
    { id: "rental", name: "Rental condo", mult: 0.85, yield: 0.07, upkeep: 0.014, vacancy: 0.05, units: "1 unit", blurb: "A one-bedroom near the metro. Easy to rent to young consultants." },
    { id: "town", name: "Townhouse", mult: 1.5, yield: 0.066, upkeep: 0.016, vacancy: 0.05, units: "1 family", blurb: "Three floors and a patio. Families sign long leases." },
    { id: "fourplex", name: "Fourplex", mult: 2.6, yield: 0.082, upkeep: 0.022, vacancy: 0.04, units: "4 units", blurb: "Four apartments under one roof. One empty unit is only a quarter of the rent." },
    { id: "retail", name: "Retail strip", mult: 4.2, yield: 0.092, upkeep: 0.02, vacancy: 0.08, units: "5 shops", blurb: "A coffee shop, a dry cleaner, a sandwich place and two more storefronts." },
    { id: "officebldg", name: "Small office building", mult: 9, yield: 0.097, upkeep: 0.024, vacancy: 0.1, units: "12 suites", blurb: "Twelve suites, mostly small contractors. Your kind of tenant." }
  ];
  var DOWN = 0.25;
  var RATE = 0.0699;
  var TERM_MONTHS = 360;
  var SELL_FEE = 0.06;
  var base = (city) => cityOf(city).condo || 64e4;
  var TREND = { dc: 0.032, nyc: 0.035, la: 0.045, sd: 0.042, mia: 0.05, hsv: 0.055, ric: 0.04, las: 0.045, sea: 0.04, cle: 0.025 };
  function h01(n) {
    const x = Math.sin(n * 91.7 + 13.1) * 43758.5453;
    return x - Math.floor(x);
  }
  function listPrice(city, type) {
    const t = PROP_TYPES.find((p) => p.id === type);
    const m = Math.floor((S_2().day || 1) / 30), wob = 1 + (h01(m * 7 + city.length * 3 + t.mult) - 0.5) * 0.06;
    return Math.round(base(city) * t.mult * wob / 1e3) * 1e3;
  }
  var listings = (city) => PROP_TYPES.map((t) => ({ ...t, price: listPrice(city, t.id), rentMo: Math.round(listPrice(city, t.id) * t.yield / 12) }));
  function payment(loan) {
    const r = RATE / 12;
    return loan > 0 ? loan * r / (1 - Math.pow(1 + r, -TERM_MONTHS)) : 0;
  }
  var holdings = () => S_2().holdings || [];
  function buyProperty(city, type, cash = false) {
    const S = S_2(), t = PROP_TYPES.find((p) => p.id === type);
    if (!t) return "Unknown property.";
    const price = listPrice(city, type), closing = Math.round(price * 0.02), down = cash ? price : Math.round(price * DOWN);
    const need = down + closing;
    if (personal() < need) return `You need ${money(need)} in your personal account (${cash ? "the full price" : "25% down"} plus 2% closing). You have ${money(personal())}. Pay yourself from the company first.`;
    S.personal = Math.round((personal() - need) * 100) / 100;
    (S.plog || (S.plog = [])).push({ d: S.day, amt: -need, m: `${cash ? "Bought" : "Down payment on"} ${t.name.toLowerCase()} in ${cityOf(city).name}` });
    const loan = price - down;
    (S.holdings || (S.holdings = [])).push({ id: "h" + G.rng.id(), city, type, price, value: price, day: S.day, loan, pay: Math.round(payment(loan) * 100) / 100, occ: 1, rentMo: Math.round(price * t.yield / 12), name: `${t.name}, ${cityOf(city).name}` });
    log(`You bought a ${t.name.toLowerCase()} in ${cityOf(city).name} for ${money(price)}${loan ? ` with a ${money(loan)} mortgage` : " in cash"}.`, "big");
    changed();
    return "";
  }
  function sellProperty(hid) {
    const S = S_2(), h2 = holdings().find((x) => x.id === hid);
    if (!h2) return "You do not own that.";
    const fee = Math.round(h2.value * SELL_FEE), net = Math.round((h2.value - fee - h2.loan) * 100) / 100;
    S.holdings = holdings().filter((x) => x.id !== hid);
    S.personal = Math.round((personal() + net) * 100) / 100;
    (S.plog || (S.plog = [])).push({ d: S.day, amt: net, m: `Sold ${h2.name} (after the mortgage and 6% fees)` });
    log(`You sold the ${h2.name} for ${money(h2.value)}. After paying off ${money(h2.loan)} and ${money(fee)} in fees, ${money(net)} went to your account.`, net >= 0 ? "good" : "bad");
    changed();
    return "";
  }
  function equity() {
    return holdings().reduce((a, h2) => a + h2.value - h2.loan, 0);
  }
  function realEstateMonth() {
    const S = S_2();
    if (!holdings().length) return;
    let net = 0;
    const notes = [];
    for (const h2 of holdings()) {
      const t = PROP_TYPES.find((p) => p.id === h2.type);
      if (h2.occ >= 1 && G.rng.next() < t.vacancy) {
        h2.occ = t.id === "fourplex" ? 0.75 : t.id === "retail" ? 0.8 : t.id === "officebldg" ? 0.83 : 0;
        notes.push(`a tenant moved out of your ${h2.name}`);
      } else if (h2.occ < 1 && G.rng.next() < 0.45) h2.occ = 1;
      const rent = Math.round(h2.rentMo * h2.occ * 100) / 100;
      const upkeep = Math.round(h2.value * t.upkeep / 12 * 100) / 100;
      let repair = 0;
      if (G.rng.next() < 0.04) {
        repair = Math.round(h2.value * (4e-3 + G.rng.next() * 0.012));
        notes.push(`a ${pick2(["roof", "HVAC", "water heater", "parking lot", "elevator"])} repair at your ${h2.name} cost ${money(repair)}`);
      }
      let pay = 0;
      if (h2.loan > 0) {
        const interest = h2.loan * RATE / 12;
        pay = Math.min(h2.pay, h2.loan + interest);
        h2.loan = Math.max(0, Math.round((h2.loan - (pay - interest)) * 100) / 100);
      }
      net += rent - upkeep - repair - pay;
      const drift = (TREND[h2.city] ?? 0.035) / 12 + (G.rng.next() - 0.5) * 0.02;
      h2.value = Math.round(h2.value * (1 + drift));
      h2.rentMo = Math.round(h2.rentMo * (1 + (TREND[h2.city] ?? 0.035) / 24));
    }
    net = Math.round(net * 100) / 100;
    S.personal = Math.round((personal() + net) * 100) / 100;
    (S.plog || (S.plog = [])).push({ d: S.day, amt: net, m: `Real estate: rent less mortgage and upkeep` });
    if (S.personal < 0) {
      const short = -S.personal;
      if (S.cash > short) {
        post(S, { d: S.day, a: "owner", pl: 0, cash: -short, m: "Owner draw to cover mortgages" });
        S.personal = 0;
        log(`Your properties ran ${money(short)} short this month; the company covered it as an owner draw.`, "bad");
      } else {
        const h2 = holdings().slice().sort((a, b) => a.value - b.value)[0];
        if (h2) {
          h2.value = Math.round(h2.value * 0.85);
          sellProperty(h2.id);
          log(`Foreclosure: the bank sold your ${h2.name} at a discount.`, "bad");
        }
      }
    }
    log(`Real estate this month: ${net >= 0 ? "+" : ""}${money(net)} after mortgages and upkeep.${notes.length ? " " + notes.map((n) => n[0].toUpperCase() + n.slice(1)).join(". ") + "." : ""}`, net >= 0 ? "good" : "bad");
  }
  var pick2 = (a) => G.rng.pick(a);

  // src/config/states.ts
  var small = () => true;
  var STATES = {
    DC: {
      id: "DC",
      name: "District of Columbia",
      portal: "the D.C. supplier portal",
      regDays: 5,
      regFee: 0,
      netDays: 30,
      cert: { id: "CBE", name: "Certified Business Enterprise (CBE)", days: 30, who: "Firms with their principal office in D.C.", ok: () => true },
      note: "D.C. sets aside a large share of its spending for Certified Business Enterprises."
    },
    VA: {
      id: "VA",
      name: "Virginia",
      portal: "eVA",
      regDays: 3,
      regFee: 0,
      netDays: 30,
      cert: { id: "SWaM", name: "SWaM (Small, Women- and Minority-owned)", days: 20, who: "Any small business", ok: small },
      note: "Virginia agencies have SWaM spending goals, and small purchases often go straight to SWaM firms."
    },
    NY: {
      id: "NY",
      name: "New York",
      portal: "PASSPort",
      regDays: 10,
      regFee: 0,
      netDays: 45,
      cert: { id: "MWBE", name: "M/WBE certification", days: 60, who: "Woman-owned or 8(a) firms", ok: (S) => S.player.wosb || S.player.certs.includes("8(a)") },
      note: "New York City pays slower than the federal government: count on 45 days."
    },
    OH: {
      id: "OH",
      name: "Ohio",
      portal: "OhioBuys",
      regDays: 5,
      regFee: 0,
      netDays: 30,
      cert: { id: "EDGE", name: "EDGE (Encouraging Diversity, Growth and Equity)", days: 30, who: "Any small business", ok: small },
      note: "EDGE firms get evaluation credit on state contracts."
    },
    CA: {
      id: "CA",
      name: "California",
      portal: "Cal eProcure",
      regDays: 7,
      regFee: 0,
      netDays: 45,
      cert: { id: "SBDVBE", name: "Small Business / DVBE", days: 30, who: "Any small business (DVBE for disabled veterans)", ok: small },
      note: "California gives certified small businesses a 5% bid preference."
    },
    FL: {
      id: "FL",
      name: "Florida",
      portal: "MyFloridaMarketPlace",
      regDays: 3,
      regFee: 0,
      netDays: 40,
      txFee: 0.01,
      cert: { id: "OSD", name: "Florida Certified Business Enterprise", days: 30, who: "Woman-owned or veteran-owned firms", ok: (S) => S.player.wosb || S.player.sdvosb },
      note: "MyFloridaMarketPlace keeps a 1% transaction fee on every payment."
    },
    AL: { id: "AL", name: "Alabama", portal: "STAARS Vendor Self Service", regDays: 3, regFee: 0, netDays: 30, note: "No state certification program for most IT buys. Relationships decide." },
    NV: { id: "NV", name: "Nevada", portal: "NevadaEPro", regDays: 3, regFee: 0, netDays: 30, note: "Clark County buys on its own, apart from the state." },
    WA: {
      id: "WA",
      name: "Washington",
      portal: "WEBS",
      regDays: 3,
      regFee: 0,
      netDays: 30,
      cert: { id: "VOB", name: "Veteran-Owned Business", days: 20, who: "Veteran-owned firms", ok: (S) => S.player.sdvosb },
      note: "Washington tracks spend with veteran-owned firms on every agency scorecard."
    }
  };
  var STATE_IDS = Object.keys(STATES);

  // src/sim/sled.ts
  var regs = () => {
    var _a;
    return (_a = G.S).stateReg || (_a.stateReg = {});
  };
  var stateOf = (office5) => BUYERS.find((b) => b.id === office5)?.state;
  var stateReg = (st2) => regs()[st2];
  var stateActive = (st2) => !!st2 && regs()[st2]?.status === "active";
  var stateCert = (st2) => !!st2 && regs()[st2]?.cert === "active";
  function registerState(st2) {
    const S = G.S, R2 = STATES[st2];
    if (!R2) return "Unknown state.";
    if (regs()[st2]) return regs()[st2].status === "active" ? "Already registered." : "Registration is in review.";
    if (!S.registered) return "Register in SAM first: every state portal asks for your UEI.";
    if (S.cash < R2.regFee) return "Not enough cash.";
    regs()[st2] = { status: "pending", day: S.day + R2.regDays };
    log(`You submitted your vendor registration on ${R2.portal} (${R2.name}). Approval in about ${R2.regDays} days.`);
    changed();
    return "";
  }
  function applyStateCert(st2) {
    const S = G.S, R2 = STATES[st2], r = regs()[st2];
    if (!R2?.cert) return "This state has no certification program.";
    if (!r || r.status !== "active") return `Finish your ${R2.portal} registration first.`;
    if (r.cert) return r.cert === "active" ? "Already certified." : "Your application is in review.";
    if (!R2.cert.ok(S)) return `${R2.cert.name} is only for: ${R2.cert.who}.`;
    r.cert = "pending";
    r.certDay = S.day + R2.cert.days;
    log(`You applied for ${R2.cert.name} in ${R2.name}. A decision in about ${R2.cert.days} days.`);
    changed();
    return "";
  }
  function dailySled() {
    const S = G.S;
    for (const [st2, r] of Object.entries(regs())) {
      const R2 = STATES[st2];
      if (r.status === "pending" && S.day >= r.day) {
        r.status = "active";
        log(`Your ${R2.portal} registration is approved. You can bid on ${R2.name} work.`, "good");
        toast(`${R2.name} vendor registration approved`);
      }
      if (r.cert === "pending" && S.day >= (r.certDay || 0)) {
        r.cert = "active";
        log(`You are now certified: ${R2.cert.name}.`, "good");
        toast(`${R2.cert.name} granted`);
      }
    }
  }
  function sledBlock(o) {
    if (o.agency !== "sled") return "";
    const st2 = stateOf(o.office);
    if (!st2 || stateActive(st2)) return "";
    const R2 = STATES[st2];
    return regs()[st2] ? `Your ${R2.portal} registration is still in review.` : `Register on ${R2.portal} to bid ${R2.name} work (State and local app).`;
  }
  var netDaysFor = (office5) => {
    const st2 = stateOf(office5);
    return st2 ? STATES[st2].netDays : 0;
  };
  var txFeeFor = (office5) => {
    const st2 = stateOf(office5);
    return st2 ? STATES[st2].txFee || 0 : 0;
  };

  // src/sim/finance.ts
  var CPARS = ["", "Unsatisfactory", "Marginal", "Satisfactory", "Very Good", "Exceptional"];
  function cparsBreakdown(c) {
    const k = coverage(c), C2 = BALANCE.cpars;
    const b = new Breakdown("CPARS score").add("Floor", C2.base).add(`Staffing ${Math.round(k.cov * 100)}%`, k.cov * C2.coverage);
    if (k.have > 0) b.add(`Team skill ${k.skill.toFixed(1)} vs. expected ${C2.skillPivot}`, (k.skill - C2.skillPivot) * C2.skillWeight);
    b.add("Contracts and compliance team", wsCount("contracts") * C2.contractsWeight);
    if (k.staff.some((e) => e.fn === "pm")) b.add("Program manager on the contract", C2.pmBonus);
    if (hasCap("qa")) b.add("Quality program", 0.2);
    if (hasCap("excel")) b.add("Delivery excellence", 0.2);
    const S = G.S, n = S.employees.length;
    if (n >= 10) {
      const fresh = S.employees.filter((e) => S.day - (e.hiredDay || 0) < 120).length / n;
      if (fresh > 0.35) b.add(`Growing fast: ${Math.round(fresh * 100)}% of staff joined in the last four months`, -Math.min(1.5, (fresh - 0.35) * 3));
    }
    return b;
  }
  function processContracts(day2) {
    const S = G.S, C2 = BALANCE.cpars;
    let billed = 0;
    const byC = staffByContract();
    for (const c of S.contracts) {
      const k = coverage(c, byC);
      const owed = cents(c.annual / 12 * k.cov * (1 - Math.min(30, c.stopDays || 0) / 30)), adj = cents(owed - (c.billedMonth || 0));
      if (adj > 5e-3) {
        post(S, { d: day2, a: "revenue", pl: adj, cash: 0, c: c.id, m: "Month-end billing adjustment: " + c.title });
        (S.arq || (S.arq = [])).push({ due: day2 + BALANCE.finance.paymentDays, amt: adj, c: c.id, m: c.title });
        S.ar = cents(S.ar + adj);
      }
      billed += Math.max(owed, c.billedMonth || 0);
      c.billedMonth = 0;
      if (c.monthsDone === 0 && c.months > 2) {
        c.monthsDone++;
        c.selfDays = 0;
        continue;
      }
      const score2 = Math.round(cparsBreakdown(c).clamped(1, 5));
      c.cpars.push(score2);
      c.monthsDone++;
      c.selfDays = 0;
      c.avgCpars = c.cpars.reduce((a, b) => a + b, 0) / c.cpars.length;
      if (score2 === 5) S.stats.exceptional++;
      if (score2 >= 4) S.rep = clamp(S.rep + C2.goodRep, 0, 100);
      if (score2 <= 2) {
        S.rep = clamp(S.rep + C2.badRep, 0, 100);
        log(`${c.title} rated ${CPARS[score2]}. The CO is unhappy with staffing.`, "bad");
      }
      if (score2 <= 1) {
        c.badMonths++;
        if (c.badMonths >= 3) {
          const excess = Math.round(c.annual / 12 * BALANCE.cpars.reprocurementMonths);
          post(S, { d: day2, a: "overhead", pl: -excess, cash: -excess, c: c.id, m: "Excess reprocurement costs: " + c.title });
          c.terminated = true;
          S.stats.terminations++;
          S.rep = clamp(S.rep + C2.terminationRep, 0, 100);
          S.pastPerf.push({ title: c.title + " (terminated)", agency: c.agency, rating: 1, bad: true });
          addRel(c.office || c.agency, C2.terminationRel);
          log(`${agency(c.agency).name} terminated ${c.title} for default. That will follow you.`, "bad");
          modal("Contract terminated", `${agency(c.agency).name} terminated ${c.title} after three months of unacceptable performance and billed you ${money(Math.round(c.annual / 12 * BALANCE.cpars.reprocurementMonths))} in excess reprocurement costs. Your reputation and relationship with them took a serious hit.`);
        } else if (c.badMonths === 2) modal("Cure notice", `${agency(c.agency).name} sent a cure notice on ${c.title}: it is still badly understaffed. Fix staffing this month or the contract will be terminated for default.`);
        else {
          log(`${agency(c.agency).name} sent a letter of concern about staffing on ${c.title}.`, "bad");
          modal("Letter of concern", `The contracting officer on ${c.title} wrote to say the work is badly understaffed. It is a warning, not yet a cure notice. Staff it from Team or Hiring, or deliver some of it yourself from Contracts.`);
        }
      } else c.badMonths = 0;
      if (!c.terminated) monthlyDelivery(c);
    }
    for (const c of S.contracts.filter((c2) => !c2.terminated && c2.monthsDone >= c2.months)) {
      S.pastPerf.push({ title: c.title, agency: c.agency, rating: Math.round(c.avgCpars) || 3, annual: c.annual });
      log(`${c.title} completed with an average ${CPARS[Math.round(c.avgCpars) || 3]} rating. It now counts as past performance.`, "good");
      if (c.tier !== "micro" && c.avgCpars >= 3 && !c.favor) {
        const o = genOpp({ tier: c.tier === "to" ? "sb" : c.tier, office: c.office || buyer(c.agency).id, stage: "sources", seen: "recompete" });
        Object.assign(o, { title: c.title + " (recompete)", value: c.annual, lcats: c.lcats, recompete: true, tracked: true, capture: 40, incCpars: c.avgCpars, incStaff: S.employees.filter((e) => e.assign === "c:" + c.id).length });
        S.opps.push(o);
      }
      c.ended = true;
    }
    for (const c of S.contracts.filter((c2) => c2.terminated || c2.ended)) S.employees.forEach((e) => {
      const x = e;
      if (x.split === c.id) {
        delete x.split;
        staffChanged();
      }
      if (e.assign === "c:" + c.id) {
        e.assign = x.split ? "c:" + x.split : "bench";
        delete x.split;
        staffChanged();
      }
    });
    S.contracts = S.contracts.filter((c) => !c.terminated && !c.ended);
    return billed;
  }
  function dailyFinance(day2) {
    const S = G.S, P4 = BALANCE.people, F = BALANCE.finance;
    const perDay = 1 / (12 * BALANCE.time.monthDays);
    for (const c of S.contracts) {
      if (isStopped(c)) {
        c.stopDays = (c.stopDays || 0) + 1;
        continue;
      }
      const k = coverage(c);
      const rev = cents(c.annual * perDay * k.cov);
      if (!rev) continue;
      post(S, { d: day2, a: "revenue", pl: rev, cash: 0, c: c.id, m: c.title });
      c.billedMonth = cents((c.billedMonth || 0) + rev);
      (S.arq || (S.arq = [])).push({ due: day2 + (netDaysFor(c.office) || F.paymentDays), amt: rev, c: c.id, m: c.title });
      const fee = cents(rev * txFeeFor(c.office));
      if (fee) post(S, { d: day2, a: "fees", pl: -fee, cash: -fee, c: c.id, m: "State e-procurement fee, " + c.title });
    }
    const pay = {};
    for (const e of S.employees) for (const [ci, share] of e.split && e.assign.startsWith("c:") ? [[e.assign.slice(2), 0.5], [e.split, 0.5]] : [[null, 1]]) {
      let a = "ga", c;
      if (e.assign.startsWith("c:")) {
        a = "directLabor";
        c = ci || e.assign.slice(2);
      } else if (e.assign === "bench") a = "bench";
      else if (e.assign === "prop") a = "bp";
      else if (e.assign === "bd") a = "bd";
      else if (FUNCTIONS[e.fn].pool === "overhead" || e.assign === "ops") a = "overhead";
      const k = a + "|" + (c || "");
      const g = pay[k] || (pay[k] = { a, c, m: c ? S.contracts.find((x) => x.id === c)?.title || "Contract" : { ga: "Overhead staff", bench: "Bench (unbilled)", bp: "Proposal team", bd: "Business development", overhead: "Operations staff" }[a], sal: 0, fr: 0, n: 0 });
      const sal = e.salary * perDay * share;
      g.sal += sal;
      g.fr += sal * P4.fringe;
      g.n += share;
    }
    for (const g of Object.values(pay)) {
      post(S, { d: day2, a: g.a, pl: -g.sal, cash: -g.sal, c: g.c, m: `Payroll, ${g.m} (${g.n})` });
      post(S, { d: day2, a: "fringe", pl: -g.fr, cash: -g.fr, c: g.c, m: `Benefits, ${g.m} (${g.n})` });
    }
    const due = (S.arq || []).filter((x) => x.due <= day2);
    if (due.length) {
      S.arq = (S.arq || []).filter((x) => x.due > day2);
      const by = {};
      for (const x of due) {
        const k = x.c || "x";
        (by[k] || (by[k] = { amt: 0, m: x.m || "Invoice" })).amt += x.amt;
      }
      for (const [k, v] of Object.entries(by)) post(S, { d: day2, a: "collections", pl: 0, cash: v.amt, c: k === "x" ? void 0 : k, m: "Payment received: " + v.m });
    }
    S.ar = cents((S.arq || []).reduce((a, x) => a + x.amt, 0));
    if (S.cash < 0) {
      const interest = cents(-S.cash * F.creditInterestMonthly / BALANCE.time.monthDays);
      post(S, { d: day2, a: "interest", pl: -interest, cash: -interest, m: "Line of credit interest" });
    }
    closeDay(S, day2);
  }
  function postCosts(day2) {
    const S = G.S, P4 = BALANCE.people;
    const rent = office2().rent;
    if (rent) post(S, { d: day2, a: "facilities", pl: -rent, cash: -rent, m: office2().name + " rent" });
    for (const b of branchList()) post(S, { d: day2, a: "facilities", pl: -b.rent, cash: -b.rent, m: `${cityOf(b.city).name} branch rent` });
    amenityUpkeep(day2);
    monthlyLoans(day2);
    const oh = Math.round(BALANCE.finance.baseMonthlyOverhead + (S.registered ? BALANCE.finance.samUpkeep : 0) + S.employees.length * P4.otherOverheadPerHead * bureaucracy() * (1 - overheadSavings()));
    post(S, { d: day2, a: "overhead", pl: -oh, cash: -oh, m: "Insurance, software, IT, phones" });
  }
  var B_size = () => BALANCE.size.standard;
  function hubzoneCheck() {
    const S = G.S, p = S.player;
    if (!p.certs.includes("HUBZone") || S.employees.length < 4) return;
    const share = S.employees.filter((e) => e.hub).length / S.employees.length;
    if (share >= 0.35) {
      p.hubMonths = 0;
      return;
    }
    p.hubMonths = (p.hubMonths || 0) + 1;
    if (p.hubMonths >= 3) {
      p.certs = p.certs.filter((c) => c !== "HUBZone");
      log("SBA decertified you from HUBZone: under 35% of staff have lived in a HUBZone for three months.", "bad");
      modal("HUBZone lost", "Only " + Math.round(share * 100) + "% of your staff live in a HUBZone. SBA removed your certification.");
    } else log(`HUBZone warning: only ${Math.round(share * 100)}% of staff live in a HUBZone (35% required). ${3 - p.hubMonths} month(s) to fix it.`, "bad");
  }
  function monthClose() {
    const S = G.S, day2 = S.day - 1, month = monthIndex(day2);
    const collected = S.ledger.filter((t) => monthIndex(t.d) === month && t.a === "collections").reduce((a, t) => a + t.cash, 0);
    const billed = processContracts(day2);
    postCosts(day2 + 1);
    for (const r of S.reqs.filter((r2) => r2.posting === "boards")) post(S, { d: day2, a: "recruiting", pl: -BALANCE.people.reqBoardsMonthly, cash: -BALANCE.people.reqBoardsMonthly, m: "Job boards: " + r.fn });
    hubzoneCheck();
    realEstateMonth();
    rivalsMonth();
    monthlyTurnover();
    {
      const small2 = isSmall(), was = S.wasSmall ?? true;
      if (was && !small2) {
        log(`Your three-year average revenue passed ${money(B_size())}: you are no longer a small business. Set-asides and 8(a) sole-source awards are closed; from here you compete full and open against the large primes. Your current contracts continue.`, "big");
        S.sizeDay = S.day;
      }
      if (!was && small2) log("Revenue dipped under the size standard again: you qualify as a small business once more.", "good");
      S.wasSmall = small2;
    }
    if (S.cash < 0) log(`Line of credit: ${money(-S.cash)} drawn of ${money(creditLimit())}.`, "bad");
    const sum = summarize(S, month);
    S.months.push(sum);
    compact(S);
    quarterClose(month);
    const costs = -Object.entries(sum.pl).filter(([k]) => k !== "revenue").reduce((a, [, v]) => a + (v || 0), 0);
    log(`Month ${month} closed: billed ${money(billed)} (each day's work is paid 30 days later), collected ${money(collected)}, costs ${money(costs)}. Cash ${money(S.cash)}.`, collected - costs >= 0 ? "good" : "bad");
    if (S.cash < -creditLimit()) {
      S.debtMonths++;
      if (S.debtMonths >= BALANCE.finance.monthsOverLimitToFail) {
        S.gameOver = true;
        modal("Out of business", `After ${month} months, ${S.player.company} stayed over its credit line for three months in a row and the bank called the loan. Start a new game from the menu.`);
        return;
      }
      modal("Credit line maxed", `You owe ${money(-S.cash)}, over your ${money(creditLimit())} limit. Three months over the limit and the bank calls the loan. Cut payroll, move to a cheaper office, or win work.`);
    } else S.debtMonths = 0;
  }

  // src/sim/travel.ts
  var S_3 = () => G.S;
  var curCity = () => S_3().city || "dc";
  var away = () => curCity() !== "dc";
  var ownsIn = (id) => !!S_3().property?.[id];
  function fly(to, spend3) {
    const S = S_3(), from = curCity();
    if (to === from) return "You are already here.";
    const a = cityOf(from), b = cityOf(to);
    const hours = Math.max(a.flightH, b.flightH) + 1, fare = to === "dc" ? a.fare : b.fare;
    if (S.cash < fare) return `Not enough cash for the fare (${money(fare)}).`;
    const e = spend3(10, hours);
    if (e) return e;
    if (fare) post(S, { d: S.day, a: "bd", pl: -fare, cash: -fare, m: `Airfare to ${b.name}` });
    S.city = to;
    S.cx = null;
    S.cy = null;
    (S.visited || (S.visited = {}))[to] = (S.visited[to] || 0) + 1;
    log(`${fare ? "You flew" : "You drove"} to ${b.name}.${to !== "dc" && !ownsIn(to) ? ` Your room at the hotel is ${money(b.hotel)} a night.` : ""}`, "good");
    changed();
    return "";
  }
  function nightAway() {
    const S = S_3();
    if (!away() || ownsIn(curCity()) || S.branches?.[curCity()]) return;
    const c = cityOf(curCity());
    post(S, { d: S.day, a: "bd", pl: -c.hotel, cash: -c.hotel, m: `Hotel night in ${c.name}` });
  }
  function taxiFare(meters) {
    return Math.round((3.5 + meters / 1e3 * 2.35 * 6) * 100) / 100;
  }
  function payTaxi(meters) {
    if (!away() || meters < 30) return 0;
    const f = taxiFare(meters);
    payPersonal(f, `Taxi in ${cityOf(curCity()).name}`);
    return f;
  }
  var APPRECIATION = 0.035;
  function condoValue(id) {
    const S = S_3(), p = S.property?.[id];
    if (!p) return cityOf(id).condo;
    return Math.round(p.price * Math.pow(1 + APPRECIATION, (S.day - p.day) / 365));
  }
  function buyCondo(id) {
    const S = S_3(), c = cityOf(id);
    if (ownsIn(id)) return "You already own a place here.";
    if (personal() + S.cash < c.condo) return `A condo in ${c.name} is ${money(c.condo)}. You have ${money(personal())} personally and ${money(S.cash)} in the company.`;
    const fromMe = Math.min(personal(), c.condo), fromCo = c.condo - fromMe;
    S.personal = Math.round((personal() - fromMe) * 100) / 100;
    if (fromCo > 0) post(S, { d: S.day, a: "owner", pl: 0, cash: -fromCo, m: `Owner draw for a condo in ${c.name}` });
    (S.plog || (S.plog = [])).push({ d: S.day, amt: -c.condo, m: `Condo in ${c.name}` });
    (S.property || (S.property = {}))[id] = { price: c.condo, day: S.day };
    log(`You bought a condo in ${c.name} for ${money(c.condo)}. No more hotel bills here.`, "big");
    toast("Keys in hand");
    changed();
    return "";
  }
  function sellCondo(id) {
    const S = S_3();
    if (!ownsIn(id)) return "You do not own a place here.";
    const v = condoValue(id), fee = Math.round(v * 0.06);
    delete S.property[id];
    S.personal = Math.round((personal() + v - fee) * 100) / 100;
    (S.plog || (S.plog = [])).push({ d: S.day, amt: v - fee, m: `Sold condo in ${cityOf(id).name}` });
    log(`You sold your ${cityOf(id).name} condo for ${money(v)} (${money(fee)} in fees).`, "good");
    changed();
    return "";
  }
  function portfolio() {
    const S = S_3();
    return Object.keys(S.property || {}).map((id) => ({ id, name: cityOf(id).name, paid: S.property[id].price, value: condoValue(id) }));
  }
  function casinoSettle(net) {
    const S = S_3();
    S.personal = Math.round((personal() + net) * 100) / 100;
    (S.plog || (S.plog = [])).push({ d: S.day, amt: net, m: net >= 0 ? "Blackjack winnings" : "Blackjack losses" });
    S.casinoNet = (S.casinoNet || 0) + net;
    changed();
  }
  var ALL_CITIES = () => Object.values(CITIES);

  // src/sim/quirks.ts
  var S_4 = () => G.S;
  var first = (p) => (p?.name || "").split(" ")[0];
  var spend = (amt, m) => {
    const S = S_4();
    post(S, { d: S.day, a: "personal", pl: -amt, cash: -amt, m });
  };
  var moraleAll = (d) => {
    for (const e of G.S.employees) e.morale = Math.max(0, Math.min(100, e.morale + d));
  };
  var moraleOf = (e, d) => {
    if (e) e.morale = Math.max(0, Math.min(100, e.morale + d));
  };
  var rep = (d) => {
    G.S.rep = Math.max(0, Math.min(100, G.S.rep + d));
  };
  var officeName = (id) => BUYERS.find((b) => b.id === id)?.short || "an agency";
  var coin = (p) => G.rng.chance(p);
  var QUIRKS = [
    {
      id: "replyall",
      need: "emp",
      title: (c) => `${first(c.e)} replied all`,
      text: (c) => `${c.e.name}, your ${titleOf(c.e)}, replied all to a 4,000-person agency distribution list. The entire message was "lol". Three program managers have already replied all asking people to stop replying all.`,
      choices: [
        { label: "Call the CO and apologize", note: "An awkward 20 minutes. Customers respect owning it.", go: () => {
          rep(1);
          return 'The CO laughed. "You should see what our deputy sent last week." Reputation +1.';
        } },
        { label: "Blame the email server", note: "Bold. Might work.", go: () => coin(0.5) ? "Nobody questioned it. The email server has taken the fall for worse." : (rep(-2), "IT at the agency checked. The email server was fine. Reputation -2.") },
        { label: "Frame it in the break room", note: "Team morale up, dignity down.", go: (c) => {
          moraleAll(3);
          moraleOf(c.e, -4);
          return `The team loves it. ${first(c.e)} is mortified but will survive. Morale +3.`;
        } }
      ]
    },
    {
      id: "covisit",
      need: "office",
      title: () => "A CO is in the lobby",
      text: (c) => `A contracting officer from ${officeName(c.office)} is in your lobby. They were "just in the neighborhood" and "not here officially." They are eyeing the coffee machine.`,
      choices: [
        { label: "Give them the grand tour", note: "Costs you an hour. Relationships are built on tours.", go: (c) => {
          addRel(c.office, 6);
          S_4().energy = Math.max(0, S_4().energy - 8);
          return `They loved the whiteboard full of acronyms. Relationship with ${officeName(c.office)} +6.`;
        } },
        { label: "Offer the good coffee", note: "$40 of single-origin beans well spent.", go: (c) => {
          spend(40, "Coffee for a visiting CO");
          addRel(c.office, 3);
          return "They said it was the best coffee they have had since the last continuing resolution. Relationship +3.";
        } },
        { label: "Hide in the supply closet", note: "You are very busy. With toner.", go: (c) => {
          addRel(c.office, -2);
          S_4().energy = Math.min(S_4().maxEnergy, S_4().energy + 5);
          return 'They left a sticky note: "Stopped by!" The closet was surprisingly restful. Relationship -2, energy +5.';
        } }
      ]
    },
    {
      id: "shutdown",
      need: "staff",
      title: () => "Shutdown watch",
      text: () => "Congress is six hours from a government shutdown. Half your staff are refreshing news sites, the other half are explaining to their families what a continuing resolution is.",
      choices: [
        { label: "Write a furlough contingency plan", note: "Calms people down. Costs you an evening.", go: () => {
          moraleAll(3);
          S_4().energy = Math.max(0, S_4().energy - 10);
          return "They passed a CR at 11:58 PM, as is tradition. Your plan made everyone feel better. Morale +3.";
        } },
        { label: "Order pizza and watch C-SPAN", note: "About $25 a head of democracy.", go: () => {
          const n = Math.min(G.S.employees.length, 60);
          spend(25 * n + 40, "Shutdown watch party");
          moraleAll(5);
          return "A CR passed during the second pizza. It was the most exciting C-SPAN has ever been. Morale +5.";
        } },
        { label: "Tell everyone it will be fine", note: "Statistically true.", go: () => coin(0.7) ? (moraleAll(1), "It was fine. Morale +1.") : (moraleAll(-3), "It was fine, technically, but only after a weekend of nobody knowing. Morale -3.") }
      ]
    },
    {
      id: "fridge",
      need: "staff",
      title: () => "Something is alive in the fridge",
      text: () => 'Something in the office fridge has achieved sentience. Nobody will admit ownership. A label on it says "DO NOT EAT - K." There is no K on staff.',
      choices: [
        { label: "Throw everything out", note: "Scorched earth. Someone loses their lunch.", go: () => {
          moraleAll(1);
          return "The fridge is clean. One person mourns their yogurt. Morale +1 overall.";
        } },
        { label: "Assign it a CAGE code", note: "It is a vendor now.", go: () => {
          moraleAll(3);
          return "It is registered in SAM and has better past performance than some of your competitors. Morale +3.";
        } },
        { label: "Call the cleaning service", note: "$150, and someone else deals with it.", go: () => {
          spend(150, "Deep clean of the office fridge");
          moraleAll(2);
          return "The cleaners wore masks. Morale +2.";
        } }
      ]
    },
    {
      id: "phish",
      need: "emp",
      title: (c) => `${first(c.e)} clicked the phishing test`,
      text: (c) => `${c.e.name} clicked the quarterly phishing test, entered their password, and then forwarded it to 30 colleagues with "is this legit?" Your security officer is breathing into a paper bag.`,
      choices: [
        { label: "Mandatory retraining", note: "Two hours of slides. Effective, joyless.", go: (c) => {
          moraleOf(c.e, -3);
          return `${first(c.e)} now hovers over every link for a full minute. Their morale -3.`;
        } },
        { label: "Award the Golden Hook trophy", note: "A spray-painted fishing lure, passed on each quarter.", go: (c) => {
          moraleAll(2);
          moraleOf(c.e, 2);
          return `${first(c.e)} accepts the trophy with grace. Nobody will click a link again. Morale +2.`;
        } },
        { label: "Pretend you did not see it", note: "Your CMMC assessor would like a word.", go: () => coin(0.75) ? "Nothing came of it this time." : (rep(-2), "It came up in a customer security review. Reputation -2.") }
      ]
    },
    {
      id: "deck",
      need: "partner",
      title: (c) => `${c.co} sent a teaming deck`,
      text: (c) => `${profileOf(c.co)?.exec || "An executive"} at ${c.co} sent you a 96-slide teaming deck for review by end of day. Slide 71 is just their logo, larger.`,
      choices: [
        { label: "Read all 96 slides", note: "Two hours you will not get back.", go: (c) => {
          addPrel(c.co, 5);
          S_4().energy = Math.max(0, S_4().energy - 12);
          return `You found a typo on slide 44 and they were thrilled. Relationship with ${c.co} +5.`;
        } },
        { label: "Skim it and send a thumbs up", note: "The universal sign of partnership.", go: (c) => {
          addPrel(c.co, 1);
          return "They replied with a thumbs up to your thumbs up. Relationship +1.";
        } },
        { label: 'Reply "per my last email"', note: "Satisfying. Possibly career-limiting.", go: (c) => {
          addPrel(c.co, -3);
          return `They noticed. Relationship with ${c.co} -3. It felt great, though.`;
        } }
      ]
    },
    {
      id: "cake",
      need: "emp",
      title: (c) => `It is ${first(c.e)}'s birthday`,
      text: (c) => `It is ${c.e.name}'s birthday and nobody got a cake. They have walked past the break room four times, casually.`,
      choices: [
        { label: "Buy a sheet cake", note: "$60. Grocery store, extra frosting.", go: (c) => {
          spend(60, "Birthday cake");
          moraleOf(c.e, 8);
          moraleAll(1);
          return `${first(c.e)} pretended to be surprised. Everyone got a corner piece. Their morale +8.`;
        } },
        { label: "Lead the team in song", note: "Free, loud, off-key.", go: (c) => {
          moraleOf(c.e, 4);
          return "It was not good singing. It was good, though. Their morale +4.";
        } },
        { label: "Next week, promise", note: "You will forget.", go: (c) => {
          moraleOf(c.e, -5);
          return `You forgot. ${first(c.e)} noticed. Their morale -5.`;
        } }
      ]
    },
    {
      id: "swag",
      need: "staff",
      title: () => "The stress balls are here",
      text: (c) => `Five thousand stress balls with your logo just arrived for the next industry day. Your company name is spelled "${misspell(G.S.player.company)}."`,
      choices: [
        { label: "Hand them out anyway", note: "Collector's items, really.", go: () => {
          rep(-1);
          moraleAll(2);
          return "People loved them, mostly ironically. Reputation -1, morale +2.";
        } },
        { label: "Reorder them", note: "$1,800 for a second batch, spelled right.", go: () => {
          spend(1800, "Reprinted industry day swag");
          return "The new batch is perfect. The old ones live in a closet, waiting.";
        } },
        { label: "Sell them as a limited edition", note: "Marketing genius or crime?", go: () => {
          const S = S_4();
          post(S, { d: S.day, a: "fees", pl: 320, cash: 320, m: "Limited-edition misprint stress balls" });
          return `You sold 64 of them online for ${money(320)}. One buyer was a competitor.`;
        } }
      ]
    },
    {
      id: "linkedin",
      need: void 0,
      title: () => "Your post went viral",
      text: () => 'Your LinkedIn post "Humbled and honored to announce..." went viral. Among 14 contracting officers. Three of them commented "Congrats!" and one commented "Who is this?"',
      choices: [
        { label: "Post another one right away", note: "Ride the wave.", go: () => coin(0.5) ? (rep(2), "The sequel did even better. Reputation +2.") : (rep(-1), "The sequel was too much. Someone screenshotted it for a group chat. Reputation -1.") },
        { label: "Quit while you are ahead", note: "Mysterious. Strategic.", go: () => {
          rep(1);
          return "Your silence was interpreted as confidence. Reputation +1.";
        } }
      ]
    },
    {
      id: "feuddesk",
      need: "two",
      title: (c) => `${first(c.e)} vs. ${first(c.e2)}: the thermostat`,
      text: (c) => `${c.e.name} keeps setting the thermostat to 68. ${c.e2.name} keeps setting it to 74. There are now passive-aggressive sticky notes. One of them cites a FAR clause.`,
      choices: [
        { label: "Split the difference at 71", note: "Nobody is happy, which is fair.", go: (c) => {
          moraleOf(c.e, -1);
          moraleOf(c.e2, -1);
          return "Both are equally unhappy. Peace, of a kind.";
        } },
        { label: "Buy a space heater for one desk", note: "$45 diplomacy.", go: (c) => {
          spend(45, "Space heater");
          moraleOf(c.e, 2);
          moraleOf(c.e2, 3);
          return "Treaty signed. The thermostat stays at 68 and the space heater hums. Both happier.";
        } },
        { label: "Install a thermostat lock", note: "You control the climate now.", go: () => {
          moraleAll(-1);
          return "Your power is absolute. Everyone is slightly annoyed. Morale -1.";
        } }
      ]
    }
  ];
  var MORE = [
    {
      id: "protest",
      need: "win",
      title: (c) => `Protest filed on ${c.c.title}`,
      text: (c) => `A losing bidder filed a GAO protest on ${c.c.title}. Their filing is 40 pages long. Twelve of those pages are about your font choice.`,
      choices: [
        { label: "Hire outside counsel", note: "$18,000. They bill in six-minute increments, and they use all six.", go: () => {
          spend(18e3, "Outside counsel: GAO protest");
          rep(1);
          return 'GAO dismissed the protest in 41 days. Your font was found to be "reasonable." Reputation +1.';
        } },
        { label: "Let the agency defend it", note: "Free. The agency lawyers are very busy.", go: (c) => coin(0.75) ? "GAO denied the protest. The agency lawyer sent you a single thumbs-up emoji." : (c.c.office && addRel(c.c.office, -3), rep(-1), "The agency took corrective action and re-evaluated. You kept the work, barely. Relationship -3, reputation -1.") },
        { label: "Send the protester a fruit basket", note: "Psychological warfare.", go: () => coin(0.5) ? (rep(1), "They withdrew the protest and asked to team on the next one. Reputation +1.") : "They ate the fruit and kept the protest going. GAO denied it anyway." }
      ]
    },
    {
      id: "igaudit",
      need: "big",
      title: () => "The Inspector General would like a word",
      text: () => 'The Office of Inspector General wants three years of timesheets, travel receipts and "any documents relating to the pizza" by Friday.',
      choices: [
        { label: "All hands on deck", note: "Everyone pitches in. It will not be fun.", go: () => {
          moraleAll(-2);
          rep(2);
          S_4().energy = Math.max(0, S_4().energy - 20);
          return 'Every receipt found, including the pizza. The IG called your records "unusually boring," which is the highest praise. Reputation +2.';
        } },
        { label: "Let finance handle it", note: "That is what they are for.", go: () => G.S.employees.some((e) => e.fn === "fin") ? (rep(1), "Finance had it in a binder before you asked. Reputation +1.") : (spend(6500, "Questioned costs: IG audit"), "You do not have a finance team. Some costs were questioned. $6,500 repaid.") },
        { label: "Hope for the best", note: "A classic strategy.", go: () => coin(0.65) ? "The audit found nothing. You will never know how close it was." : (spend(9e3, "Questioned costs: IG audit"), rep(-3), "The pizza was not allowable. Neither were a few other things. $9,000 repaid, reputation -3.") }
      ]
    },
    {
      id: "badge",
      need: "emp",
      title: (c) => `${first(c.e)} is stuck at the badge office`,
      text: (c) => `${c.e.name} has been in line at the badge office for six hours. They have made friends. They have seen things. The sign says "Back in 15 minutes" and has said so since lunch.`,
      choices: [
        { label: "Send snacks", note: "$20 of trail mix and moral support.", go: (c) => {
          spend(20, "Snacks for the badge line");
          moraleOf(c.e, 4);
          return `${first(c.e)} shared the trail mix and is now beloved by the whole line. Their morale +4.`;
        } },
        { label: "Escalate to your security officer", note: "They know a guy.", go: (c) => G.S.employees.some((e) => e.fn === "fso") ? (moraleOf(c.e, 2), "Your security officer made one call. Badge issued in eleven minutes.") : (moraleOf(c.e, -2), "You do not have a security officer. The sign still says 15 minutes.") },
        { label: "Tell them to watch training videos while they wait", note: "Efficient. Heartless.", go: (c) => {
          moraleOf(c.e, -3);
          return `${first(c.e)} finished all twelve annual trainings in the line. Their morale -3, compliance 100%.`;
        } }
      ]
    },
    {
      id: "hackathon",
      need: "staff",
      title: () => "The engineers want a hackathon",
      text: () => 'Your engineers want to run a weekend hackathon. The pitch deck promises "AI-powered synergy for the warfighter" and unlimited energy drinks.',
      choices: [
        { label: "Fund it", note: "$2,500 for pizza, prizes and a questionable amount of caffeine.", go: () => {
          spend(2500, "Hackathon");
          moraleAll(4);
          S_4().library = Math.min(20, (S_4().library || 0) + 2);
          return "The winning team built a demo you can put in proposals. Morale +4, proposal library +2.";
        } },
        { label: "Make it mandatory", note: "Fun, by order.", go: () => {
          moraleAll(-4);
          return "Mandatory fun was had. Nobody had fun. Morale -4.";
        } },
        { label: "Not this quarter", note: "Maybe next quarter. (It will not be next quarter.)", go: () => {
          moraleAll(-1);
          return "The engineers held it anyway, on Discord. Morale -1.";
        } }
      ]
    },
    {
      id: "emoji",
      need: "contract",
      title: (c) => `Emoji concerns on ${c.c.title}`,
      text: (c) => `The government program manager on ${c.c.title} asked, in writing, why your weekly status report has 31 emojis. One of them is a rocket. Another is a skull.`,
      choices: [
        { label: "Remove the emojis", note: "Professional. Grey. Correct.", go: () => "The next report had zero emojis. The program manager seemed almost disappointed." },
        { label: "Send an emoji legend", note: 'A one-page guide. The skull means "risk".', go: (c) => coin(0.5) ? (c.c.office && addRel(c.c.office, 3), "They loved the legend and now use it themselves. Relationship +3.") : (c.c.office && addRel(c.c.office, -2), "They forwarded it to their branch chief. Relationship -2.") },
        { label: "Add more emojis", note: "Commit to the bit.", go: (c) => {
          c.c.office && addRel(c.c.office, -2);
          moraleAll(2);
          return "The team is delighted. The customer is not. Relationship -2, morale +2.";
        } }
      ]
    },
    {
      id: "dog",
      need: "emp",
      title: (c) => `${first(c.e)} wants to bring their dog`,
      text: (c) => `${c.e.name} asks if their dog, Major General Biscuit, can come to the office. Biscuit has a resume. It is better formatted than most.`,
      choices: [
        { label: "Yes, welcome Biscuit", note: "Morale up. Risk to proposal drafts: real.", go: (c) => {
          moraleAll(3);
          moraleOf(c.e, 5);
          if (coin(0.2)) {
            S_4().library = Math.max(0, (S_4().library || 0) - 1);
            return "Biscuit is a hit. Biscuit also ate part of the proposal library. Morale +3, library -1.";
          }
          return "Biscuit is a hit. Attendance at the office is up. Morale +3.";
        } },
        { label: "Fridays only", note: "A compromise everyone can live with.", go: (c) => {
          moraleAll(1);
          moraleOf(c.e, 3);
          return "Fridays are now the most popular day of the week. Morale +1.";
        } },
        { label: "No dogs", note: "Somebody is allergic, probably.", go: (c) => {
          moraleOf(c.e, -4);
          return `${first(c.e)} understands. Biscuit does not. Their morale -4.`;
        } }
      ]
    },
    {
      id: "poach",
      need: "rival",
      title: (c) => `${c.rival} is messaging your team`,
      text: (c) => `A recruiter from ${c.rival} sent LinkedIn messages to everyone on your team. Each one starts "Exciting opportunity!!" and uses the wrong first name.`,
      choices: [
        { label: "Give everyone a $500 thank-you bonus", note: "Loyalty, bought at retail.", go: () => {
          const n = G.S.employees.length;
          spend(Math.round(500 * Math.min(n, 400) * 1.0765), "Retention thank-you bonuses");
          moraleAll(5);
          return "Your people felt appreciated. Morale +5. The recruiter got zero replies.";
        } },
        { label: 'Post a team photo with "Not going anywhere"', note: "Free, smug, effective.", go: () => {
          moraleAll(2);
          rep(1);
          return "It got 600 likes. The recruiter liked it too. Morale +2, reputation +1.";
        } },
        { label: "Ignore it", note: "Most people ignore recruiters.", go: () => {
          const e = G.rng.pick(G.S.employees);
          moraleOf(e, -6);
          return `Most people ignored it. ${e.name} replied. Their morale -6.`;
        } }
      ]
    },
    {
      id: "conference",
      need: "staff",
      title: () => "Conference season",
      text: () => "A big defense IT conference is next week. A booth costs $6,000. The free tote bags are, by all accounts, excellent.",
      choices: [
        { label: "Get a booth", note: "$6,000 and two days of standing.", go: () => {
          spend(6e3, "Conference booth");
          rep(2);
          S_4().contacts = (S_4().contacts || 0) + 6;
          return "You met six real buyers and one man who only wanted pens. Reputation +2, contacts +6.";
        } },
        { label: "Walk the floor for free", note: "Bring a big bag.", go: () => {
          S_4().contacts = (S_4().contacts || 0) + 2;
          return "You came back with two contacts and eleven tote bags. Contacts +2.";
        } },
        { label: "Skip it", note: "There is always next year.", go: () => "Your competitors posted booth photos all week. You enjoyed a quiet office." }
      ]
    },
    {
      id: "typo",
      need: "prop",
      title: (c) => `A typo in ${c.p.opp.title}`,
      text: (c) => `Someone just noticed that your submitted proposal for ${c.p.opp.title} calls the agency by a different agency's name. Twice. In bold.`,
      choices: [
        { label: "Send the CO a correction letter", note: "Honest. Might help, might draw attention.", go: (c) => coin(0.6) ? 'The CO wrote back "Noted." That is all. It is fine.' : (c.p.chance = Math.max(1, (c.p.chance || 30) - 2), "The letter made the evaluators reread that page. Win chance -2.") },
        { label: "Say nothing and pray", note: "Evaluators are tired. Maybe they missed it.", go: (c) => coin(0.5) ? "They missed it. Nobody will ever know. Except you." : (c.p.chance = Math.max(1, (c.p.chance || 30) - 4), "They did not miss it. Win chance -4.") },
        { label: "Start a pink team checklist item", note: '"Check the agency name." Item 1 forever.', go: () => {
          S_4().library = Math.min(20, (S_4().library || 0) + 1);
          return "It will never happen again. Proposal library +1.";
        } }
      ]
    },
    {
      id: "winparty",
      need: "win",
      title: (c) => `Celebrating ${c.c.title}`,
      text: (c) => `The team wants to celebrate winning ${c.c.title}. Someone already put "WE WON" in the company chat in 72-point font.`,
      choices: [
        { label: "Happy hour on the company", note: "About $35 a head.", go: () => {
          const n = Math.min(G.S.employees.length, 80);
          spend(35 * n + 50, "Win celebration");
          moraleAll(5);
          return "Toasts were made. Someone did karaoke. Morale +5.";
        } },
        { label: "Ring a gong in the office", note: "Buy the gong once, ring it forever.", go: () => {
          spend(180, "Office gong");
          moraleAll(3);
          return "The gong is now a tradition. Every win, one ring. Morale +3.";
        } },
        { label: "Send an email with lots of exclamation points", note: "Free!!!", go: () => {
          moraleAll(1);
          return 'Twelve people replied all with "Congrats!!!" Morale +1.';
        } }
      ]
    }
  ];
  var ROAD = [
    {
      id: "parking",
      need: "home",
      title: () => "A ticket at the Pentagon",
      text: () => 'You parked in a spot marked "Reserved: Deputy Assistant Secretary (Acting)". There is now a ticket on your windshield and a handwritten note that just says "Really?"',
      choices: [
        { label: "Pay it", note: "$85. Lesson learned.", go: () => {
          spend(85, "Parking ticket, Pentagon");
          return "Paid. You now park in the far lot like everyone else.";
        } },
        { label: "Write a polite apology note", note: "Leave it on their windshield tomorrow.", go: () => {
          spend(85, "Parking ticket, Pentagon");
          if (coin(0.4)) {
            rep(1);
            return "The Deputy Assistant Secretary (Acting) wrote back. You now have a contact in the E-Ring. Reputation +1.";
          }
          return "No reply. The ticket still had to be paid.";
        } },
        { label: "Contest it", note: "Forms in triplicate.", go: () => coin(0.3) ? "Somehow, it worked. The form was 14 pages but you won." : (spend(125, "Parking ticket with late fee"), S_4().energy = Math.max(0, S_4().energy - 6), "You lost, and now there is a late fee. $125.") }
      ]
    },
    {
      id: "beltway",
      need: "home",
      title: () => "The Beltway has stopped moving",
      text: () => "There is a jackknifed truck on the inner loop, a funnel cloud over Tysons and a motorcade on the GW Parkway. Your 9 AM is in 40 minutes and 26 miles away.",
      choices: [
        { label: "Switch to a video call", note: "Your camera angle will be bad.", go: () => "You joined from the car, angled at your chin. Nobody minded. It is the Beltway." },
        { label: "Take the Metro", note: "Two transfers and a mystery delay.", go: () => {
          S_4().energy = Math.max(0, S_4().energy - 8);
          return "You made it with four minutes to spare, smelling faintly of the Silver Line.";
        } },
        { label: "Push through", note: "Faith in traffic. Bold.", go: () => coin(0.35) ? "The road cleared like the Red Sea. You were early." : (rep(-1), "You were 30 minutes late. Everyone understood, but still. Reputation -1.") }
      ]
    },
    {
      id: "flight",
      need: "away",
      title: () => "Your flight home is delayed",
      text: () => 'Your flight is delayed four hours "due to the late arrival of the aircraft," which is currently in a different time zone. The gate agent has stopped making eye contact.',
      choices: [
        { label: "Work from the airport lounge", note: "$60 day pass and real coffee.", go: () => {
          spend(60, "Airport lounge pass");
          S_4().energy = Math.min(S_4().maxEnergy, S_4().energy + 10);
          return "You cleared your inbox and ate four free cookies. Energy +10.";
        } },
        { label: "Network at the gate", note: "Half the plane works in contracting.", go: () => {
          S_4().contacts = (S_4().contacts || 0) + 2;
          return "Two of the people at the gate were BD managers from primes. Contacts +2.";
        } },
        { label: "Sleep on the floor", note: "Free. Your back will remember.", go: () => {
          S_4().energy = Math.max(0, S_4().energy - 10);
          return "You slept, technically. Energy -10.";
        } }
      ]
    },
    {
      id: "hotel",
      need: "away",
      title: () => "The hotel lost your reservation",
      text: () => 'The hotel has no record of you. They do, however, have the "Presidential Suite," which they will offer at the government per diem rate if you agree not to look too closely at it.',
      choices: [
        { label: "Take the suite", note: "Per diem, baby.", go: () => {
          S_4().energy = Math.min(S_4().maxEnergy, S_4().energy + 15);
          return "The suite had a hot tub and a slightly concerning smell. You slept great. Energy +15.";
        } },
        { label: "Find another hotel", note: "Twenty minutes in a taxi.", go: () => {
          spend(45, "Taxi between hotels");
          return "The other hotel was fine. You will be writing a review.";
        } }
      ]
    }
  ];
  var DC = () => G.S.dress || "none";
  var CULTURE = [
    {
      id: "cargo",
      need: "emp",
      when: () => DC() === "suits",
      title: (c) => `${first(c.e)} wore cargo shorts`,
      text: (c) => `${c.e.name} came in wearing cargo shorts under a suit jacket. "It's a suit on top," they explain. "Zoom only sees the top."`,
      choices: [
        { label: "Send them home to change", note: "Policy is policy.", go: (c) => {
          moraleOf(c.e, -5);
          return `${first(c.e)} came back in slacks and a mood. Their morale -5.`;
        } },
        { label: "Let it slide this once", note: "Everyone saw it, though.", go: (c) => {
          moraleAll(1);
          return "The legend of the Zoom suit spreads. Morale +1, standards slightly lower.";
        } },
        { label: "Declare Shorts Friday", note: "Suits Monday to Thursday.", go: () => {
          moraleAll(3);
          return "Shorts Friday is born. The office has never been more productive on a Friday. Morale +3.";
        } }
      ]
    },
    {
      id: "tie",
      need: "staff",
      when: () => DC() === "suits",
      title: () => "A tie shortage",
      text: () => "A CO is visiting at 2 PM and three people forgot their ties. Someone suggests cutting up the break room tablecloth.",
      choices: [
        { label: "Buy ties for the office", note: '$240 for a "tie library".', go: () => {
          spend(240, "Office tie library");
          moraleAll(1);
          return "The tie library is a hit. People now borrow ties like library books. Morale +1.";
        } },
        { label: "Tablecloth it is", note: "It is a nice tablecloth.", go: () => coin(0.5) ? (rep(1), 'The CO complimented the "bold pattern choice". Reputation +1.') : "The CO did a double take. Nobody mentioned it. Everybody noticed." }
      ]
    },
    {
      id: "hoodie",
      need: "office",
      when: () => DC() === "casual",
      title: () => "A CO saw the hoodies",
      text: (c) => `A contracting officer from ${c.office ? BUYERS.find((b) => b.id === c.office)?.name || "a customer" : "a customer"} stopped by unannounced. Half your team was in hoodies, one in a hoodie that says "I PASSED MY CMMC AUDIT (MOSTLY)".`,
      choices: [
        { label: 'Own it: "We are a modern shop"', note: "Some offices love that.", go: (c) => {
          if (coin(0.5)) {
            addRel(c.office, 3);
            return 'They loved it. "Finally, a contractor that looks like the startups." Relationship +3.';
          }
          addRel(c.office, -2);
          return "They smiled politely and wrote something down. Relationship -2.";
        } },
        { label: "Apologize and offer coffee", note: "Safe.", go: () => "They took the coffee. Nobody mentioned the hoodie. It was mentioned later, in the car." }
      ]
    },
    {
      id: "swaghoodie",
      need: "staff",
      when: () => DC() !== "suits",
      title: () => "Company hoodies?",
      text: () => 'Someone mocked up a company hoodie. The logo is good. The slogan, "Compliant by Design", is either great or a liability.',
      choices: [
        { label: "Order them for everyone", note: `About $45 a person.`, go: () => {
          spend(45 * G.S.employees.length, "Company hoodies");
          moraleAll(3);
          return "Everyone wears them. Even the people who said they would not. Morale +3.";
        } },
        { label: "Only for the softball team", note: "You have a softball team now.", go: () => {
          spend(400, "Softball hoodies");
          moraleAll(1);
          return "You have a softball team now. They are 0 and 3. Morale +1.";
        } },
        { label: "Pass", note: "Hoodies are not a strategy.", go: () => "The mockup lives on as everyone's desktop background." }
      ]
    }
  ];
  QUIRKS.push(...MORE, ...ROAD, ...CULTURE);
  function misspell(name) {
    const w = name.split("");
    const i = Math.max(1, Math.min(w.length - 2, Math.floor(w.length / 2)));
    [w[i], w[i + 1]] = [w[i + 1], w[i]];
    return w.join("");
  }
  var pendingQuirk = () => S_4().quirk || null;
  function ctxOf(q) {
    const S = G.S, E = S.employees;
    return { e: E.find((x) => x.id === q.ctx.e), e2: E.find((x) => x.id === q.ctx.e2), office: q.ctx.office, co: q.ctx.co, rival: q.ctx.rival, c: S.contracts.find((x) => x.id === q.ctx.cid), p: S.props.find((x) => x.id === q.ctx.pid) };
  }
  function quirkView() {
    const q = pendingQuirk();
    if (!q) return null;
    const d = QUIRKS.find((x) => x.id === q.id);
    if (!d) return null;
    const c = ctxOf(q);
    if (!valid(d, c)) {
      S_4().quirk = null;
      return null;
    }
    return { title: d.title(c), text: d.text(c), look: c.e?.look, role: c.e ? titleOf(c.e) : c.co || "", choices: d.choices.map((x) => ({ label: x.label, note: x.note })) };
  }
  var valid = (d, c) => !(d.need === "emp" && !c.e || d.need === "two" && (!c.e || !c.e2) || (d.need === "contract" || d.need === "win") && !c.c || d.need === "prop" && (!c.p || c.p.done || c.p.submitted === false));
  function answerQuirk(i) {
    const q = pendingQuirk();
    if (!q) return "";
    const d = QUIRKS.find((x) => x.id === q.id);
    S_4().quirk = null;
    if (!d || !valid(d, ctxOf(q))) return "";
    const ci = Math.max(0, Math.min(d.choices.length - 1, i)), ch = d.choices[ci], r = ch.go(ctxOf(q));
    if (i !== 99) {
      markFun("q:" + d.id);
      markFun(`c:${d.id}:${ci}`);
    }
    log(`${d.title(ctxOf(q))}: ${r}`);
    if (i === 99) toast(`${d.title(ctxOf(q))}: sorted itself out`);
    bus.emit({ type: "changed" });
    return r;
  }
  function dailyQuirks() {
    const S = S_4(), rng = G.rng;
    const q = pendingQuirk();
    if (q && S.day > q.day) answerQuirk(99);
    if (pendingQuirk() || isWeekend(S.day) || S.day < 10 || S.day - (S.quirkLast || -99) < 5 || !rng.chance(0.2)) return;
    const E = G.S.employees, warm = BUYERS.filter((b) => (S.relations[b.id] || 0) >= 5), parts = PRIMES.filter((p) => (S.partners?.[p]?.rel || 0) >= 5);
    const recent = S.quirkSeen || [];
    const live2 = G.S.contracts.filter((c) => !c.terminated), wins = live2.filter((c) => S.day - c.startDay <= 45 && c.tier !== "micro"), subs2 = G.S.props.filter((p) => p.submitted && !p.done && S.day < p.awardDay), rv = rivals().filter((r) => r.str > 30);
    const ok = QUIRKS.filter((d2) => !recent.includes(d2.id) && (!d2.when || d2.when()) && (!d2.need || d2.need === "emp" && E.length >= 1 || d2.need === "staff" && E.length >= 3 || d2.need === "two" && E.length >= 4 || d2.need === "office" && warm.length || d2.need === "partner" && parts.length || d2.need === "contract" && live2.length || d2.need === "win" && wins.length || d2.need === "big" && E.length >= 40 || d2.need === "prop" && subs2.length || d2.need === "rival" && E.length >= 6 && rv.length || d2.need === "away" && away() || d2.need === "home" && !away() && S.day > 20));
    if (!ok.length) return;
    const d = rng.pick(ok), ctx = {};
    if (d.need === "emp" || d.need === "two") {
      const a = rng.pick(E);
      ctx.e = a.id;
      if (d.need === "two") ctx.e2 = rng.pick(E.filter((x) => x !== a)).id;
    }
    if (d.need === "office") ctx.office = rng.pick(warm).id;
    if (d.need === "partner") ctx.co = rng.pick(parts);
    if (d.need === "contract") ctx.cid = rng.pick(live2).id;
    if (d.need === "win") ctx.cid = rng.pick(wins).id;
    if (d.need === "prop") ctx.pid = rng.pick(subs2).id;
    if (d.need === "rival") ctx.rival = rng.pick(rv).name;
    S.quirk = { id: d.id, day: S.day, ctx };
    S.quirkLast = S.day;
    S.quirkSeen = [d.id, ...recent].slice(0, 12);
    bus.emit({ type: "quirk" });
  }

  // src/sim/time.ts
  function dailyTick() {
    const S = G.S, E = BALANCE.energy;
    dailyFinance(S.day - 1);
    dailyBids();
    dailyCapture();
    dailyFiscal();
    dailyBidRules();
    dailyQuirks();
    dailyPartners();
    dailyDecisions();
    dailyReqs();
    dailyCrossTrain();
    dailyBench();
    founderHiring();
    dailySled();
    if (S.day % 7 === 1) {
      weeklyStaffing();
      weeklyPolitics();
    }
    dailyPeople();
    dailyCreds();
    dailyAcq();
    if (S.lastWorkout == null || S.day - S.lastWorkout > E.decayAfterDays) S.fitness = Math.max(0, +(S.fitness - E.decayPerDay).toFixed(2));
    if (S.lastWorkout != null && S.day - S.lastWorkout > 1) S.streak = 0;
    updateMaxEnergy();
  }
  function sleep(passedOut = false) {
    const S = G.S, T = BALANCE.time;
    if (S.gameOver) return;
    const late = S.hour > T.lateHour;
    S.busy = void 0;
    nightAway();
    S.day++;
    S.hour = T.dayStart;
    dailyTick();
    S.energy = Math.max(10, S.maxEnergy - (passedOut ? T.passOutPenalty : late ? T.latePenalty : 0));
    if (passedOut) log("You fell asleep at your desk at 2 AM. You wake up wrecked.", "bad");
    if ((S.day - 1) % T.monthDays === 0) monthClose();
    checkAchievements();
    syncSeed();
    changed();
  }

  // src/sim/actions.ts
  var quizMult = () => (1 + 0.02 * mastery("quiz")) * (buffActive("sharp") ? 1.2 : 1);
  var meetMult = () => quizMult() * dressMeetMult();
  var pendingHours = 0;
  function spend2(energy, hours) {
    const S = G.S;
    if (S.busy) return `You are busy (${S.busy.label}) until ${clockLabel(S.busy.until)}.`;
    if (S.energy < energy) return `Not enough energy (need ${energy}). Hit the gym, grab a coffee, or sleep.`;
    if (S.hour + hours > BALANCE.time.dayEnd + 0.01) return "Not enough hours left tonight. Time to sleep.";
    S.energy -= energy;
    pendingHours += hours;
    return "";
  }
  function gainXP(skill, amt) {
    const p = G.S.player;
    amt *= p.bg === "grad" ? BALANCE.xp.gradMult : 1;
    p.xp[skill] += amt;
    const need = p.skills[skill] * BALANCE.xp.perLevel;
    if (p.xp[skill] >= need && p.skills[skill] < 10) {
      p.xp[skill] -= need;
      p.skills[skill]++;
      log(`Your ${SKILL_NAMES[skill]} skill rose to ${p.skills[skill]}.`, "good");
      toast(`${SKILL_NAMES[skill]} up to ${p.skills[skill]}`);
      const pk = PERKS.find((x) => x.skill === skill && x.at === p.skills[skill]);
      if (pk) {
        log(`New perk unlocked: ${pk.name}. ${pk.text}`, "big");
        toast(`Perk unlocked: ${pk.name}`);
      }
    }
  }
  function updateMaxEnergy() {
    const S = G.S, before = S.maxEnergy;
    S.maxEnergy = baseEnergy() + fitnessBonus(S.fitness);
    if (S.energy > S.maxEnergy) S.energy = S.maxEnergy;
    return S.maxEnergy - before;
  }
  var A = BALANCE.actions;
  function clubUntil(c) {
    const S = G.S;
    return S.clubs?.[c] ?? (c === "dc" ? S.clubUntil : void 0) ?? -1;
  }
  function invite(co, days) {
    const S = G.S;
    S.invites = (S.invites || []).filter((i) => i.co !== co && i.until >= S.day);
    S.invites.push({ co, until: S.day + days });
  }
  function hasInvite(co) {
    const S = G.S;
    return (S.invites || []).some((i) => i.co === co && i.until >= S.day);
  }
  function badgeFor(agency3) {
    const S = G.S;
    if (agency3 === "sled") return { ok: true, why: "A public building: sign in at the front desk." };
    if (S.contracts.some((c) => c.agency === agency3)) return { ok: true, why: "Contractor badge: you have work here." };
    const best = BUYERS.filter((b) => b.agency === agency3).reduce((m, b) => Math.max(m, rel(b.id)), 0);
    if (best >= BALANCE.capture.meetMinRel) return { ok: true, why: "A program office you know is escorting you in." };
    return { ok: false, why: `Security needs a badge or an escort. Win work here, or build a relationship of ${BALANCE.capture.meetMinRel}+ with one of its buying offices (your best is ${Math.round(best)}).` };
  }
  var charge = (amt, m, a = "bd") => {
    if (a === "personal") {
      payPersonal(amt, m);
      return;
    }
    post(G.S, { d: G.S.day, a, pl: -amt, cash: -amt, m });
  };
  var ACTIONS = {
    clubJoin: (city) => {
      const S = G.S, c = city || curCity(), price = c === "dc" ? 180 : 95;
      if (S.cash + personal() < price) return `Membership is ${money(price)}.`;
      charge(price, `Gym membership, ${cityOf(c).name}`, "personal");
      (S.clubs || (S.clubs = {}))[c] = S.day + 30;
      if (c === "dc") S.clubUntil = S.day + 30;
      log(`You joined the gym in ${cityOf(c).name} for 30 days.`, "good");
      return "";
    },
    dayPass: () => {
      const S = G.S;
      if (S.cash + personal() < 35) return "A day pass is $35.";
      charge(35, `Gym day pass, ${cityOf(curCity()).name}`, "personal");
      (S.passes || (S.passes = {}))[curCity()] = S.day;
      return "";
    },
    clubWorkout: () => {
      const S = G.S, c = curCity();
      if (!(clubUntil(c) >= S.day) && S.passes?.[c] !== S.day) return "Members and day-pass holders only.";
      const f0 = S.fitness, err = ACTIONS.workout();
      if (err) return err;
      if (c === "dc") S.fitness = f0 + (S.fitness - f0) * 1.2;
      return "";
    },
    fly: (to) => fly(to, spend2),
    buyCar: (arg) => {
      const S = G.S, [model, color] = String(arg).split("|"), m = CAR_MODELS[model];
      if (!m) return "Unknown car.";
      if (personal() < m.price && S.cash < m.price) return `You need ${money(m.price)} for the ${m.name}.`;
      charge(m.price, `Bought a ${m.name}`, "personal");
      S.garage = [...S.garage || [], { model, color }];
      S.car = { model, color };
      log(`You drove a new ${m.name} off the lot at Beltway Motors.`, "good");
      return "";
    },
    visit: (office5) => {
      const S = G.S, b = buyer(office5);
      const bd = badgeFor(b.agency);
      if (!bd.ok) return bd.why;
      const e = spend2(A.visit.e, A.visit.h);
      if (e) return e;
      addRel(b.id, (BALANCE.capture.researchRel * 1.6 + S.player.skills.bd * 0.6) * Math.max(0, 1 - rel(b.id) / 90));
      let found = "";
      if (G.rng.chance(BALANCE.capture.researchForecast * 1.4)) {
        const o = genOpp({ office: b.id, stage: "forecast", seen: "forecast" });
        S.opps.push(o);
        o.capture = 10;
        found = ` They mentioned ${o.title} is coming.`;
      }
      gainXP("bd", 7);
      log(`You walked the halls at ${b.short} and met the program staff in person.${found}`, "good");
      return "";
    },
    lunch: (office5) => {
      const S = G.S, b = buyer(office5), cost2 = 92.4;
      if (rel(b.id) < 15) return `Nobody at ${b.short} knows you well enough for lunch yet (relationship 15 needed).`;
      if (S.cash < cost2) return "Not enough cash for lunch.";
      const e = spend2(A.lunch.e, A.lunch.h);
      if (e) return e;
      charge(cost2, `Lunch with ${b.short}`);
      addRel(b.id, 5 + S.player.skills.bd * 0.5);
      S.energy = Math.min(S.maxEnergy, S.energy + 8);
      gainXP("bd", 6);
      log(`Lunch with a ${b.short} program manager. You learned what keeps them up at night.`, "good");
      return "";
    },
    eat: () => {
      const S = G.S, cost2 = 18.75;
      if (S.cash < cost2) return "Not enough cash.";
      const e = spend2(0, A.eat.h);
      if (e) return e;
      charge(cost2, "Meal", "personal");
      S.energy = Math.min(S.maxEnergy, S.energy + 18);
      return "";
    },
    teaming: (co) => {
      const S = G.S;
      if (S.exclusive && S.exclusive.until >= S.day && S.exclusive.co !== co) return `You promised ${S.exclusive.co} exclusivity until ${dateLabel(S.exclusive.until, { month: "short", day: "numeric" })}.`;
      if (!hasInvite(co)) return `The front desk at ${co} does not have you on the list. Meet their BD people while networking and they will invite you.`;
      const e = spend2(A.teaming.e, A.teaming.h);
      if (e) return e;
      S.invites = S.invites.filter((i) => i.co !== co);
      const o = genOpp({ tier: "sub", seen: "network" });
      o.prime = co;
      o.capture = 30;
      o.tracked = true;
      o.due = S.day + G.rng.int(14, 24);
      S.opps.push(o);
      S.rep = Math.min(100, S.rep + 1);
      gainXP("bd", 10);
      addPrel(co, 6);
      log(`Teaming meeting at ${co}. They want you on ${o.title} as a subcontractor, with a strong head start.`, "good");
      return "";
    },
    mixer: () => {
      const S = G.S, cost2 = 45;
      if (S.cash < cost2) return "Tickets are $45.";
      const e = spend2(A.mixer.e, A.mixer.h);
      if (e) return e;
      charge(cost2, "Networking night ticket");
      let met = 0;
      for (let i = 0; i < 2; i++) {
        if (G.rng.next() < 0.35 + S.player.skills.bd * 0.04) {
          const o = genOpp({ tier: "sub", seen: "network" });
          o.capture = 15;
          o.tracked = true;
          o.due = S.day + G.rng.int(12, 20);
          S.opps.push(o);
          invite(o.prime, 21);
          addPrel(o.prime, 4);
          met++;
        }
      }
      S.contacts += 3;
      gainXP("bd", 10);
      log(met ? `Networking night: ${met} prime${met > 1 ? "s" : ""} invited you to their offices to talk teaming.` : "Networking night: three new cards in your pocket, no teaming leads yet.", met ? "good" : "");
      return "";
    },
    partner: (arg) => {
      const [co, kind] = String(arg).split("|");
      const r = partnerOuting(co, kind, spend2, G.S.player.skills.bd);
      if (!r) gainXP("bd", 5);
      return r;
    },
    minigame: (id) => {
      const d = MINIGAMES[id || ""];
      if (!d) return "Unknown game.";
      return spend2(d.e, d.h);
    },
    register: () => {
      const S = G.S;
      if (S.registered) return "Already registered.";
      const e = spend2(A.register.e, A.register.h);
      if (e) return e;
      S.registered = true;
      log("You registered in SAM and got your UEI and CAGE code. You can now bid as a prime.", "good");
      return "";
    },
    scan: () => {
      const S = G.S, e = spend2(A.scan.e, A.scan.h);
      if (e) return e;
      const n = 1 + (G.rng.chance(0.3 + S.player.skills.bd * 0.07) ? 1 : 0) + (G.rng.chance(0.15) ? 1 : 0);
      for (let i = 0; i < n; i++) S.opps.push(genOpp({ stage: G.rng.chance(BALANCE.capture.samSourcesShare) ? "sources" : "rfp", seen: "sam" }));
      gainXP("bd", 6);
      log(`You scanned SAM and found ${n} new opportunit${n > 1 ? "ies" : "y"}.`);
      return "";
    },
    research: (office5) => {
      const S = G.S, C2 = BALANCE.capture, e = spend2(A.research.e, A.research.h);
      if (e) return e;
      const b = buyer(office5);
      addRel(b.id, (C2.researchRel + S.player.skills.bd * 0.5) * Math.max(0, 1 - rel(b.id) / C2.researchCap));
      let found = "";
      if (G.rng.chance(C2.researchForecast)) {
        const o = genOpp({ office: b.id, stage: "forecast", seen: "forecast" });
        S.opps.push(o);
        found = ` Their forecast lists ${o.title}, RFP expected around ${dateLabel(o.rfpDay, { month: "short", day: "numeric" })}.`;
      }
      const intel = G.rng.chance(0.5) ? learnIntel(b.id) : "";
      gainXP("bd", 4);
      log(`You studied ${b.short}: budget justifications, org chart, procurement forecast.${found}${intel}`, found || intel ? "good" : "");
      return "";
    },
    writeProp: (pid) => {
      const S = G.S, p = S.props.find((x) => x.id === pid);
      if (!p) return "No proposal.";
      if (p.submitted) return "Already submitted.";
      const e = spend2(A.writeProp.e, A.writeProp.h);
      if (e) return e;
      const s = proposalSession(p);
      addPropWork(p, s.progress.raw(), s.quality.raw());
      gainXP("prop", 8);
      return "";
    },
    qa: (pid) => {
      const p = G.S.props.find((x) => x.id === pid);
      if (!p || !qaReady(p)) return "The questions period is closed.";
      const e = spend2(A.qa.e, A.qa.h);
      if (e) return e;
      askQuestions(p);
      gainXP("prop", 3);
      return "";
    },
    review: (arg) => {
      const S = G.S, [pid, kind] = String(arg).split("|"), p = S.props.find((x) => x.id === pid);
      if (!p) return "No proposal.";
      if (!reviewReady(p, kind)) return `Not ready for a ${REVIEWS[kind]?.name.toLowerCase() || "review"}.`;
      const half = hasPerk("colorTeams") ? 0.5 : 1;
      const e = spend2(Math.round(A.review.e * half), A.review.h);
      if (e) return e;
      runReview(p, kind);
      gainXP("prop", 5);
      return "";
    },
    deliver: (cid) => {
      const S = G.S, c = S.contracts.find((x) => x.id === cid);
      if (!c) return "No contract.";
      const used = S.contracts.reduce((a, x) => a + x.selfDays, 0);
      if (used >= BALANCE.delivery.founderMaxDays) return `You have already billed ${used} days this month. Hire help.`;
      const e = spend2(A.deliver.e, A.deliver.h);
      if (e) return e;
      const tech = ["swe", "cyber", "data", "itops"].includes(c.lcats[0].fn);
      c.selfDays += BALANCE.delivery.founderDaysPerSession * (S.player.bg === "engineer" && tech ? BALANCE.delivery.engineerPerk : 1);
      gainXP(tech ? "tech" : "lead", 7);
      log(`You put in a day of delivery on ${c.title}.`);
      return "";
    },
    course: (skill) => {
      const S = G.S;
      if (S.cash < A.course.cost) return `Courses cost $${A.course.cost}.`;
      const e = spend2(A.course.e, A.course.h);
      if (e) return e;
      post(S, { d: S.day, a: "training", pl: -A.course.cost, cash: -A.course.cost, m: "Course: " + SKILL_NAMES[skill] });
      gainXP(skill, 18);
      log(`You took an online course in ${SKILL_NAMES[skill]}.`);
      return "";
    },
    books: () => {
      const e = spend2(A.books.e, A.books.h);
      if (e) return e;
      gainXP("fin", 6);
      log("You reconciled the books. The DCAA auditor in your head is satisfied.");
      return "";
    },
    linkedin: () => {
      const S = G.S, e = spend2(A.linkedin.e, A.linkedin.h);
      if (e) return e;
      if (G.rng.chance(0.35 + S.player.skills.bd * 0.05)) {
        S.contacts++;
        log("A LinkedIn connection turned into a real conversation. +1 contact.", "good");
      } else log('You posted about "mission-focused solutions." Crickets.');
      gainXP("bd", 3);
      return "";
    },
    workout: () => {
      const S = G.S, E = BALANCE.energy;
      if (S.lastWorkout === S.day) return "You already worked out today. Rest is part of training.";
      const e = spend2(A.workout.e, A.workout.h);
      if (e) return e;
      S.streak = S.lastWorkout === S.day - 1 ? (S.streak || 0) + 1 : 1;
      S.lastWorkout = S.day;
      S.stats.workouts++;
      S.fitness = +(S.fitness + (E.perWorkout + (S.streak >= 3 ? E.streak3 : 0) + (S.streak >= 14 ? E.streak14 : 0)) * (1 + 0.04 * mastery("lift")) * (buffActive("pumped") ? 1.3 : 1) * (hasAmenity("gym") ? 1.1 : 1)).toFixed(2);
      const up = updateMaxEnergy(), nx = nextEnergyTier(S.fitness);
      if (up > 0) {
        log(`Workout streak ${S.streak}. Max energy is now ${S.maxEnergy}.`, "good");
        if (up >= 5 || S.maxEnergy % 50 === 0) toast(`Max energy ${S.maxEnergy}`);
      } else log(`Solid workout. Streak ${S.streak} day${S.streak > 1 ? "s" : ""}.${nx ? ` Keep going: ${nx.energy} max energy at fitness ${nx.at}.` : ""}`);
      S.energy = Math.min(S.maxEnergy, S.energy + E.endorphins);
      return "";
    },
    coffee: () => {
      const S = G.S, E = BALANCE.energy;
      const bar = hasAmenity("coffee");
      if (!bar && S.cash < E.coffeeCost) return `Not even $${E.coffeeCost}? Ouch.`;
      if (S.coffeeDay !== S.day) {
        S.coffeeDay = S.day;
        S.coffees = 0;
      }
      if ((S.coffees || 0) >= E.coffeeMax) return "Two coffees is your limit. Your hands are shaking.";
      const e = spend2(0, A.coffee.h);
      if (e) return e;
      S.coffees = (S.coffees || 0) + 1;
      if (!bar) payPersonal(E.coffeeCost, "Coffee");
      S.energy = Math.min(S.maxEnergy, S.energy + E.coffee + (bar ? 4 : 0));
      return "";
    },
    network: () => {
      const S = G.S, e = spend2(A.network.e, A.network.h);
      if (e) return e;
      const r = G.rng.next();
      if (r < 0.25 + S.player.skills.bd * 0.04) {
        S.contacts++;
        const o = genOpp({ tier: "sub", seen: "network" });
        o.capture = 15;
        o.tracked = true;
        o.due = S.day + G.rng.int(12, 20);
        S.opps.push(o);
        invite(o.prime, 21);
        addPrel(o.prime, 4);
        log(`You met a BD lead from ${o.prime}. They want a small business teammate for ${o.title}, and invited you to drop by their office.`, "good");
      } else if (r < 0.6) {
        S.contacts++;
        log("You traded cards with a program manager. +1 contact.", "good");
      } else log("Lots of small talk, nothing concrete. That is networking.");
      gainXP("bd", 5);
      return "";
    },
    industryDay: (arg) => {
      const S = G.S, C2 = BALANCE.capture, e = spend2(A.industryDay.e, A.industryDay.h);
      if (e) return e;
      const b = BUYERS.find((x) => x.id === arg) || G.rng.pick(officesOf(arg));
      addRel(b.id, (C2.industryRel + S.player.skills.bd * 0.5) * Math.max(0.1, 1 - rel(b.id) / C2.industryCap));
      const o = genOpp({ office: b.id, stage: "sources", seen: "forecast" });
      o.capture = C2.industryCapture;
      o.tracked = true;
      S.opps.push(o);
      const intel = G.rng.chance(0.3) ? learnIntel(b.id) : "";
      gainXP("bd", 8);
      log(`At the ${b.short} industry day you met the program team behind ${o.title}. It is in your pipeline with a head start.${intel}`, "good");
      return "";
    },
    meet: (oid) => {
      const S = G.S, C2 = BALANCE.capture, o = S.opps.find((x) => x.id === oid);
      if (!o) return "That pursuit is gone.";
      if (rel(o.office) < C2.meetMinRel) return `${buyer(o.office).short} won't take a meeting yet (relationship ${Math.round(rel(o.office))} of ${C2.meetMinRel} needed). Research them or go to an industry day first.`;
      if (o.lastMeet && S.day - o.lastMeet < C2.meetCooldown) return `You met them ${S.day - o.lastMeet} day(s) ago. Give it until ${dateLabel(o.lastMeet + C2.meetCooldown, { month: "short", day: "numeric" })}.`;
      const e = spend2(A.meet.e, A.meet.h);
      if (e) return e;
      const gain2 = (C2.meetBase + S.player.skills.bd * C2.meetPerBd) * (1 - o.capture / 120) * (hasPerk("warmIntro") ? 1.25 : 1) * (hasCap("crm") ? 1.15 : 1) * meetMult();
      o.capture = Math.min(100, o.capture + gain2);
      o.lastMeet = S.day;
      o.tracked = true;
      o.meets = (o.meets || 0) + 1;
      addRel(o.office, C2.meetRel);
      let learned = "";
      if (!o.evKnown && o.stage !== "rfp") {
        o.evKnown = true;
        const ev = evalOf(o);
        learned = ev === "lpta" ? " They plan to buy on lowest price technically acceptable, so sharpen your rates." : ev === "tech" ? " They care most about the technical approach and the team, more than price." : " They will trade off price against technical quality.";
      } else if (o.meets === 2) learned = " You now know their pain points.";
      learned += learnIntel(o.office);
      gainXP("bd", 6);
      log(`You met the ${buyer(o.office).short} program team about ${o.title}. Capture +${Math.round(gain2)}.${learned}`, "good");
      return "";
    },
    compIntel: (oid) => {
      const S = G.S, o = S.opps.find((x) => x.id === oid);
      if (!o) return "That pursuit is gone.";
      if (o.compKnown) return "You already mapped the competition.";
      const e = spend2(A.compIntel.e, A.compIntel.h);
      if (e) return e;
      const f = field(o);
      o.compKnown = true;
      o.tracked = true;
      o.capture = Math.min(100, o.capture + 3);
      gainXP("bd", 4);
      log(`Competitive research on ${o.title}: about ${f.n} firms will bid${f.rival ? `, and ${f.rival} holds the work today. A solution workshop can ghost their weak spots` : ", with no incumbent"}.`, "good");
      return "";
    },
    teamUp: (arg) => {
      const S = G.S, [oid, co] = (arg || "").split("|"), o = S.opps.find((x) => x.id === oid);
      if (!o) return "That pursuit is gone.";
      if (o.team === co) return `${co} is already on your team.`;
      if (prel(co) < 35) return `${co} won't team with you yet (relationship ${Math.round(prel(co))} of 35). Take their people to lunch first.`;
      if (o.prime === co) return `${co} is the prime on this one.`;
      const e = spend2(A.teamUp.e, A.teamUp.h);
      if (e) return e;
      o.team = co;
      o.tracked = true;
      addPrel(co, 2);
      log(`${co} signed a teaming agreement with you for ${o.title}. Their past performance now backs your bid.`, "good");
      return "";
    },
    keyPerson: (arg) => {
      const S = G.S, [oid, eid] = (arg || "").split("|"), o = S.opps.find((x) => x.id === oid);
      if (!o) return "That pursuit is gone.";
      if (!eid) {
        delete o.kp;
        return "";
      }
      const e = S.employees.find((x) => x.id === eid);
      if (!e) return "They no longer work here.";
      o.kp = eid;
      o.tracked = true;
      log(`${e.name} is named as key personnel on ${o.title}.`);
      return "";
    },
    zoom: (oid) => {
      const S = G.S, C2 = BALANCE.capture, o = S.opps.find((x) => x.id === oid);
      if (!o) return "That pursuit is gone.";
      if (rel(o.office) < C2.meetMinRel) return `${buyer(o.office).short} won't take a call yet (relationship ${Math.round(rel(o.office))} of ${C2.meetMinRel} needed).`;
      if (o.lastMeet && S.day - o.lastMeet < C2.meetCooldown) return `You talked ${S.day - o.lastMeet} day(s) ago. Give it until ${dateLabel(o.lastMeet + C2.meetCooldown, { month: "short", day: "numeric" })}.`;
      const e = spend2(A.zoom.e, A.zoom.h);
      if (e) return e;
      const gain2 = (C2.meetBase + S.player.skills.bd * C2.meetPerBd) * (1 - o.capture / 120) * 0.5;
      o.capture = Math.min(100, o.capture + gain2);
      o.lastMeet = S.day;
      o.tracked = true;
      o.meets = (o.meets || 0) + 0.5;
      addRel(o.office, C2.meetRel * 0.4);
      gainXP("bd", 3);
      log(`Video call with ${buyer(o.office).short} about ${o.title}. Capture +${Math.round(gain2)}. In person would have landed better.`);
      return "";
    },
    rfi: (oid) => {
      const S = G.S, C2 = BALANCE.capture, o = S.opps.find((x) => x.id === oid);
      if (!o) return "That pursuit is gone.";
      if (o.stage !== "sources") return "There is no RFI or sources sought open on this one.";
      if (o.rfiDone) return "You already answered this sources sought.";
      const e = spend2(A.rfi.e, A.rfi.h);
      if (e) return e;
      o.rfiDone = true;
      o.tracked = true;
      o.capture = Math.min(100, o.capture + (C2.rfiBase + S.player.skills.prop) * quizMult());
      let shaped = "";
      const mine = S.player.certs.filter((c) => c !== "SB" && hasCert(c));
      if ((o.setAside === "F&O" || o.setAside === "SB") && o.tier !== "micro" && o.tier !== "sub" && mine.length && rel(o.office) >= C2.rfiShapeMinRel && (hasPerk("shaper") || G.rng.chance(rel(o.office) / 100))) {
        o.setAside = G.rng.pick(mine);
        if (o.tier === "fo" || o.tier === "sb") o.tier = "socio";
        shaped = ` Your capability statement convinced the CO to set it aside for ${o.setAside} firms.`;
      }
      gainXP("prop", 6);
      log(`You answered the sources sought for ${o.title}.${shaped}`, shaped ? "big" : "good");
      return "";
    },
    solution: (oid) => {
      const S = G.S, C2 = BALANCE.capture, o = S.opps.find((x) => x.id === oid);
      if (!o) return "That pursuit is gone.";
      if (o.lastSolution && S.day - o.lastSolution < C2.solutionCooldown) return "You workshopped this solution recently. Let it breathe.";
      const e = spend2(A.solution.e, A.solution.h);
      if (e) return e;
      const gain2 = (C2.solutionBase + S.player.skills.prop * C2.solutionPerProp) * (1 - o.capture / 120) * (hasPerk("architect") ? 1.25 : 1) * (hasCap("crm") ? 1.15 : 1);
      o.capture = Math.min(100, o.capture + gain2);
      o.lastSolution = S.day;
      o.tracked = true;
      o.qualityBoost = (o.qualityBoost || 0) + C2.solutionQuality;
      gainXP("prop", 5);
      log(`You built win themes and a price-to-win for ${o.title}. Capture +${Math.round(gain2)}, proposal head start.`);
      return "";
    },
    soleSource: (oid) => {
      const S = G.S, C2 = BALANCE.capture, o = S.opps.find((x) => x.id === oid);
      if (!o) return "That pursuit is gone.";
      if (!hasCert("8(a)")) return "Sole-source awards need an active 8(a) certification.";
      if (o.stage === "rfp") return "Too late: the RFP is already out.";
      if (o.value > C2.soleSourceMax || o.tier === "micro" || o.tier === "sub" || o.tier === "vehicle") return "Only 8(a) awards up to $4.5M can be sole-sourced.";
      if (rel(o.office) < C2.soleSourceMinRel) return `${buyer(o.office).short} needs to trust you first (relationship ${C2.soleSourceMinRel}+).`;
      const e = spend2(A.solution.e, A.solution.h);
      if (e) return e;
      o.sole = true;
      o.setAside = "8(a)";
      o.tracked = true;
      log(`${buyer(o.office).short} agreed to offer ${o.title} to SBA as an 8(a) sole-source award. No competition.`, "big");
      return "";
    },
    vehicleProp: (oid) => ACTIONS.writeProp(oid),
    interview: (key) => {
      const S = G.S, [rid, aid] = (key || "").split(":"), r = S.reqs.find((x) => x.id === rid), a = r?.applicants.find((x) => x.id === aid);
      if (!a) return "That applicant moved on.";
      if (a.known) return "You already interviewed them.";
      const e = spend2(A.interview.e, A.interview.h);
      if (e) return e;
      a.known = true;
      gainXP("lead", 3);
      log(`You interviewed ${a.name}. Real skill: ${a.skill}/10. They are asking ${money(a.ask || a.salary)}.`);
      return "";
    },
    talk: (eid) => {
      const S = G.S, em = S.employees.find((x) => x.id === eid);
      if (!em) return "";
      const e = spend2(A.talk.e, A.talk.h);
      if (e) return e;
      em.morale = clamp(em.morale + 6 + S.player.skills.lead, 0, 100);
      gainXP("lead", 3);
      return "";
    }
  };
  var ACTION_LABELS = {
    register: "Registering in SAM",
    scan: "Scanning SAM",
    research: "Researching an office",
    writeProp: "Writing a proposal",
    review: "Running a color team review",
    qa: "Writing questions for the CO",
    deliver: "Delivering contract work",
    course: "Taking a course",
    books: "Doing the books",
    linkedin: "On LinkedIn",
    workout: "Working out",
    coffee: "Coffee break",
    network: "Networking",
    partner: "With a partner executive",
    fly: "Traveling",
    clubWorkout: "Working out",
    industryDay: "At an industry day",
    compIntel: "Researching the competition",
    teamUp: "Negotiating a teaming agreement",
    talk: "One-on-one",
    meet: "Customer meeting",
    rfi: "Writing an RFI response",
    solution: "Solutioning",
    soleSource: "Pitching a sole source",
    interview: "Interviewing",
    minigame: "Taking a break",
    visit: "Visiting an agency",
    zoom: "On a video call",
    lunch: "At lunch",
    eat: "Eating",
    teaming: "Teaming meeting",
    mixer: "At a networking night",
    vehicleProp: "Writing a vehicle proposal"
  };
  function doAction(name, arg) {
    const S = G.S;
    if (S.gameOver) return "Game over.";
    pendingHours = 0;
    const err = ACTIONS[name](arg);
    if (err) {
      toast(err, "bad");
      return err;
    }
    if (pendingHours > 0) {
      if (G.instant) S.hour += pendingHours;
      else S.busy = { label: ACTION_LABELS[name] || "Working", from: S.hour, until: S.hour + pendingHours };
    }
    checkAchievements();
    changed();
    return "";
  }
  function advance(mins) {
    const S = G.S;
    if (S.gameOver) return;
    S.hour += mins / 60;
    if (S.busy && S.hour >= S.busy.until) {
      S.hour = Math.max(S.hour, S.busy.until);
      S.busy = void 0;
      changed();
    }
    if (S.hour >= BALANCE.time.dayEnd) sleep(true);
    else if (!S.busy && G.deskMode) {
      if (S.auto?.on && S.hour >= 22.5) sleep();
      else autopilotTick((n, a) => doActionQuiet(n, a));
    }
  }
  function doActionQuiet(name, arg) {
    const S = G.S;
    pendingHours = 0;
    const err = ACTIONS[name](arg);
    if (err) return err;
    if (pendingHours > 0) S.busy = { label: ACTION_LABELS[name] || "Working", from: S.hour, until: S.hour + pendingHours };
    checkAchievements();
    changed();
    return "";
  }

  // src/sim/minigames.ts
  var MINIGAMES = {
    sprint: {
      id: "sprint",
      name: "Proposal sprint",
      where: "At your desk",
      skill: "prop",
      e: 6,
      h: 0.5,
      perk: "Each mastery level makes proposal writing 2% faster (up to 20%).",
      buff: { id: "zone", label: "In the zone", days: 2, text: "Proposal sessions 15% faster" }
    },
    golf: {
      id: "golf",
      name: "Three-hole golf",
      where: "Potomac Links",
      skill: "bd",
      e: 10,
      h: 1.5,
      perk: "Each mastery level adds 3% to relationship gains (up to 30%).",
      buff: { id: "rapport", label: "Good rapport", days: 3, text: "Relationship gains 25% higher" }
    },
    lift: {
      id: "lift",
      name: "Power lift",
      where: "At the gym",
      skill: "lead",
      e: 8,
      h: 0.5,
      perk: "Each mastery level adds 4% to fitness gained per workout (up to 40%).",
      buff: { id: "pumped", label: "Pumped", days: 1, text: "+20 energy now, workouts count 30% more today" }
    },
    quiz: {
      id: "quiz",
      name: "Q&A lightning round",
      where: "At your desk",
      skill: "bd",
      e: 5,
      h: 0.5,
      perk: "Each mastery level adds 2% to capture from customer meetings and RFI answers (up to 20%).",
      buff: { id: "sharp", label: "Sharp", days: 2, text: "Customer meetings and RFI answers build 20% more capture" }
    },
    pitch: {
      id: "pitch",
      name: "Orals pitch",
      where: "At your desk",
      skill: "lead",
      e: 6,
      h: 0.5,
      perk: "Each mastery level adds 0.5 to the quality of every proposal session (up to 5).",
      buff: { id: "poised", label: "Poised", days: 2, text: "Proposal sessions +5 quality" }
    }
  };
  function st(id) {
    var _a;
    const S = G.S;
    S.mg || (S.mg = {});
    return (_a = S.mg)[id] || (_a[id] = { best: 0, plays: 0, xp: 0, level: 0, day: 0, today: 0 });
  }
  var mastery = (id) => st(id).level;
  var mgState = (id) => st(id);
  function buffActive(id) {
    return (G.S.buffs || []).some((b) => b.id === id && b.until >= G.S.day);
  }
  function activeBuffs() {
    return (G.S.buffs || []).filter((b) => b.until >= G.S.day);
  }
  var levelNeed = (lvl) => 100 + lvl * 60;
  function startMinigame(id) {
    return doAction("minigame", id);
  }
  function finishMinigame(id, score2, raw2) {
    const S = G.S, d = MINIGAMES[id], s = st(id);
    if (s.day !== S.day) {
      s.day = S.day;
      s.today = 0;
    }
    s.today++;
    s.plays++;
    const fresh = s.today <= 3 ? 1 : 0.3;
    const gain2 = Math.round((20 + 80 * score2) * fresh);
    s.xp += gain2;
    s.best = Math.max(s.best, raw2);
    let up = false;
    while (s.level < 10 && s.xp >= levelNeed(s.level)) {
      s.xp -= levelNeed(s.level);
      s.level++;
      up = true;
    }
    gainXP(d.skill, Math.round(gain2 / 4));
    let buff = false;
    if (score2 >= 0.7) {
      S.buffs = (S.buffs || []).filter((b) => b.id !== d.buff.id && b.until >= S.day);
      S.buffs.push({ id: d.buff.id, label: d.buff.label, until: S.day + d.buff.days - 1, text: d.buff.text });
      buff = true;
      if (id === "lift") S.energy = Math.min(S.maxEnergy, S.energy + 20);
    }
    if (id === "pitch") {
      const pr = oralsPending()[0];
      if (pr) presentOrals(pr, score2);
    }
    if (up) {
      log(`${d.name} mastery ${s.level}. ${d.perk}`, "good");
      toast(`${d.name} mastery ${s.level}`);
    }
    changed();
    return { gain: gain2, up, level: s.level, buff, fresh: fresh === 1 };
  }

  // src/sim/opps.ts
  var agency = (id) => AGENCIES.find((a) => a.id === id);
  var buyer = (id) => BUYERS.find((b) => b.id === id) || BUYERS.find((b) => b.agency === id);
  var vehicle = (id) => VEHICLES.find((v) => v.id === id);
  var officesOf = (ag) => BUYERS.filter((b) => b.agency === ag);
  var rel = (office5) => G.S.relations[office5] || 0;
  function addRel(office5, d) {
    if (d > 0) d *= (1 + 0.03 * mastery("golf")) * (buffActive("rapport") ? 1.25 : 1);
    G.S.relations[office5] = clamp(rel(office5) + d, 0, 100);
  }
  var agencyRel = (ag) => Math.max(0, ...officesOf(ag).map((b) => rel(b.id)));
  function chooseTier() {
    const pp = pastPerfCount(), r = G.rng.next();
    if (pp === 0) return r < 0.45 ? "micro" : r < 0.7 ? "sub" : "sb";
    if (pp < 3) return r < 0.15 ? "micro" : r < 0.35 ? "sub" : r < 0.75 ? "sb" : r < 0.9 ? "socio" : "fo";
    return r < 0.12 ? "sub" : r < 0.5 ? "sb" : r < 0.72 ? "socio" : "fo";
  }
  function genOpp(opts = {}) {
    if (typeof opts === "string") opts = { tier: opts };
    const S = G.S, rng = G.rng, C2 = BALANCE.capture;
    const veh = opts.vehicle ? vehicle(opts.vehicle) : null;
    const tier = opts.tier || (veh ? "to" : chooseTier());
    const T = BALANCE.tiers[tier];
    const domain = rng.pick(Object.keys(SERVICES));
    const agId = opts.office ? buyer(opts.office).agency : opts.agency || (veh && veh.agencies !== "all" ? rng.pick(veh.agencies) : rng.pick(AGENCIES).id);
    const office5 = opts.office || rng.pick(officesOf(agId)).id;
    let value = veh ? Math.round(Math.exp(rng.range(Math.log(veh.toValue[0]), Math.log(veh.toValue[1]))) / 1e3) * 1e3 : Math.round(rng.range(T.val[0], T.val[1]) / 1e3) * 1e3;
    if (tier === "fo" && S.rep > 60) value *= 3;
    const months = rng.int(T.months[0], T.months[1]);
    let setAside = { micro: "Micro", sub: "Sub", sb: "SB", fo: "F&O" }[tier] || rng.pick(["8(a)", "SDVOSB", "WOSB", "HUBZone", "SDVOSB", "WOSB", "8(a)"]);
    if (tier === "to") setAside = veh.cert || (rng.chance(0.5) ? "SB" : "F&O");
    if (agId === "sled" && !["micro", "sub"].includes(tier)) setAside = tier === "fo" ? "F&O" : "SB";
    const title = tier === "micro" ? rng.pick(MICRO_TASKS) : rng.pick(SERVICES[domain]) + (tier === "fo" ? " (Enterprise)" : "");
    const annual = tier === "micro" ? value * 12 / months : value;
    const fte = Math.max(0.3, Math.round(annual / BALANCE.delivery.billPerFte * 2) / 2);
    const lcats = [{ fn: domain, n: tier === "micro" ? 0.3 : Math.max(0.5, Math.round(fte * (fte > 3 ? 0.8 : 1) * 2) / 2) }];
    if (fte > 3) lcats.push({ fn: "pm", n: Math.max(1, Math.round(fte * 0.2)) });
    const stage = opts.stage || "rfp";
    const rfpDay = stage === "rfp" ? S.day : stage === "sources" ? S.day + rng.int(15, C2.sourcesDaysBeforeRfp) : S.day + rng.int(C2.forecastLead[0], C2.forecastLead[1]);
    return {
      id: rng.id(),
      tier,
      title,
      agency: agId,
      office: office5,
      domain,
      value: annual,
      months,
      setAside,
      lcats,
      prime: tier === "sub" ? rng.pick(PRIMES) : null,
      due: rfpDay + rng.int(T.dueDays[0], T.dueDays[1]),
      reqPP: T.reqPP + (tier === "fo" && value > 5e7 ? 2 : 0),
      reqClear: !!agency(agId).defense && tier !== "micro" && rng.chance(0.4),
      naics: NAICS[domain],
      effort: T.effort * (tier === "fo" || tier === "to" ? 1 + value / 1e8 : 1),
      stage,
      rfpDay,
      capture: 0,
      seen: opts.seen || "sam",
      vehicle: opts.vehicle
    };
  }
  function genVehicleOpp(vid, stage) {
    const S = G.S, v = vehicle(vid), rng = G.rng;
    const owner = BUYERS.find((b) => b.short.includes(v.owner) || b.name.includes(v.owner)) || BUYERS.find((b) => b.agency === "gsa");
    const rfpDay = stage === "rfp" ? S.day : S.day + 30;
    return {
      id: rng.id(),
      tier: "vehicle",
      title: v.how === "apply" ? `${v.name} offer` : `${v.name} on-ramp`,
      agency: owner.agency,
      office: owner.id,
      domain: "pm",
      value: 0,
      months: 0,
      setAside: v.cert || "Open",
      lcats: [],
      prime: null,
      due: rfpDay + (v.how === "apply" ? 90 : v.windowDays),
      reqPP: v.minPP,
      reqClear: false,
      naics: "541611",
      effort: v.effort,
      stage,
      rfpDay,
      capture: 0,
      seen: "vehicle",
      vehicle: vid
    };
  }
  function field(o) {
    if (o.comp == null) {
      const h2 = (k) => {
        const s = Math.sin([...o.id].reduce((a, c) => a * 31 + c.charCodeAt(0), k) * 12.9898) * 43758.5453;
        return s - Math.floor(s);
      };
      const range = { micro: [3, 8], sb: [4, 10], socio: [2, 5], fo: [6, 15], to: [3, 8], sub: [1, 3], vehicle: [20, 60] };
      const [lo, hi] = range[o.tier] || [3, 8];
      o.comp = lo + Math.floor(h2(1) * (hi - lo + 1));
      if (!o.recompete && !["micro", "sub", "vehicle"].includes(o.tier) && h2(2) < 0.45) {
        o.rival = o.tier === "fo" && o.value > 2e7 ? PRIMES[Math.floor(h2(3) * PRIMES.length)] : pickRival(o, h2(3));
      }
    }
    return { n: o.comp, rival: o.rival };
  }
  var isBlueBird = (o) => o.capture < 1 && !o.recompete && !o.sole && o.tier !== "vehicle";
  var EVAL_NAME = { lpta: "Lowest price technically acceptable", tradeoff: "Best value tradeoff", tech: "Technical factors most important" };
  function evalOf(o) {
    if (o.tier === "micro") return "lpta";
    let h2 = 0;
    for (const ch of o.id) h2 = h2 * 31 + ch.charCodeAt(0) >>> 0;
    const r = h2 % 1e3 / 1e3, big = o.value >= 5e6;
    if (o.office && (h2 >>> 12) % 100 < 45) return officeProfile(o.office).lean;
    return r < (big ? 0.18 : 0.32) ? "lpta" : r < (big ? 0.72 : 0.86) ? "tradeoff" : "tech";
  }
  function evalVisible(o) {
    return o.stage === "rfp" || !!o.evKnown || o.tier === "micro";
  }
  function winBreakdown(opp, prop) {
    const S = G.S, W3 = BALANCE.win, T = BALANCE.tiers[opp.tier], pp = pastPerfCount();
    const b = new Breakdown("Win chance");
    const quality = prop ? prop.quality : BALANCE.proposal.startQuality + opp.capture * BALANCE.capture.startQualityPerCapture + 15;
    if (opp.tier === "vehicle") {
      const v = vehicle(opp.vehicle);
      if (v.how === "apply") b.add("GSA reviews your offer against its requirements", W3.vehicleApply);
      else b.add(`${v.slots} new awards expected among many bidders`, W3.vehicleOffset + W3.vehicleSlotsWeight * Math.log10(v.slots));
      b.add("Past performance you can cite", Math.min(5, pp) * W3.ppEach);
      if (pp < v.minPP) b.add(`Below the minimum past performance (${pp} of ${v.minPP})`, -40);
      b.add("Company reputation", (S.rep - W3.repPivot) * W3.repWeight);
      const avgC = S.pastPerf.filter((p) => !p.bad).reduce((a, p, _, arr) => a + p.rating / arr.length, 0);
      if (avgC) b.add(`Average CPARS ${avgC.toFixed(1)}`, (avgC - 3) * 6);
      b.add("Proposal quality", (quality - W3.qualityPivot) * W3.qualityWeight);
      b.add("Relationship with " + buyer(opp.office).short, rel(opp.office) * 0.05);
      return b;
    }
    if (opp.tier === "to") b.add(`Task order among ${vehicle(opp.vehicle).name} holders`, T.bonus - W3.toPerLogAwardee * Math.log10(vehicle(opp.vehicle).awardees));
    else b.add(T.name + " competition", T.bonus);
    if (opp.sole) b.add("8(a) sole-source award, no competition", W3.soleSource);
    if (!isSmall() && (opp.tier === "fo" || opp.tier === "to")) {
      const Z = BALANCE.size, r = sizeReceipts2(), t = Math.min(1, Math.max(0, (r - Z.standard) / (Z.midTierTop - Z.standard)));
      b.add(t < 1 ? "Mid-tier: too big for set-asides, too small to beat the giants" : "Large business, competing with the giants", Z.midTierPenalty * (1 - 0.6 * t));
    }
    if (isBlueBird(opp)) b.add("Blue bird: you never met this customer", W3.blueBird);
    else if (opp.capture > 0) b.add(`Capture work on this pursuit (${Math.round(opp.capture)} of 100)`, opp.capture * W3.captureWeight);
    b.add("Relationship with " + buyer(opp.office).short, rel(opp.office) * W3.relWeight);
    const bc = buyer(opp.office)?.city;
    if (bc && bc !== "dc") {
      if (S.branches?.[bc]) b.add(`Local office in ${cityOf(bc).name}`, W3.localOffice);
      else if (opp.agency === "sled") b.add(`No office in ${cityOf(bc).state}: state buyers favor local firms`, W3.noLocalSled);
    }
    if (opp.tier !== "vehicle" && !opp.sole) {
      const f = field(opp);
      if (f.n > W3.fieldPivot) b.add(opp.compKnown ? `${f.n} firms are bidding` : `A crowded field (you have not researched the competition)`, Math.max(W3.fieldMax, (f.n - W3.fieldPivot) * W3.fieldEach));
      if (f.rival) {
        const rv = rivalByName(f.rival), m = (rv ? 0.6 + rv.str / 100 : 1) * (hasPerk("ghostwriter") ? 0.67 : 1);
        b.add(opp.compKnown ? `${f.rival} is the incumbent${rv ? ` (strength ${Math.round(rv.str)})` : ""}` : "An incumbent is defending this work", W3.rivalIncumbent * m);
      }
      if (f.rival && opp.compKnown && opp.lastSolution) b.add(`Your solution ghosts ${f.rival}'s weak spots`, W3.ghost);
      if ((opp.meets || 0) >= 2) b.add("You know the customer's pain points", W3.painPoints);
      if (opp.team) b.add(`Teamed with ${opp.team}`, W3.teamed + (pp < opp.reqPP ? W3.ppEach : 0));
      const kp = opp.kp && S.employees.find((e) => e.id === opp.kp);
      if (kp) b.add(`Key personnel: ${kp.name} (skill ${kp.skill})`, kp.skill >= 6 ? W3.keyPersonnel : W3.keyPersonnel / 2);
      else if (opp.value >= W3.kpMinValue && opp.tier !== "micro" && opp.tier !== "sub" && !hasPerk("founderKP")) b.add("No key personnel named", W3.noKeyPersonnel);
    }
    const st2 = opp.agency === "sled" ? stateOf(opp.office) : void 0;
    if (st2 && stateCert(st2)) b.add(STATES[st2].cert.name, W3.stateCert);
    b.add("Company reputation", (S.rep - W3.repPivot) * W3.repWeight);
    b.add("Relevant past performance", Math.min(W3.ppMax, pp) * W3.ppEach);
    if (pp < opp.reqPP) b.add(`Missing required past performance (${pp} of ${opp.reqPP})`, W3.ppMissing);
    const ev = opp.tier === "vehicle" ? "tradeoff" : evalOf(opp);
    const qw = ev === "lpta" ? 0.5 : ev === "tech" ? 1.4 : 1;
    b.add(ev === "lpta" ? "Proposal quality (LPTA: only has to be acceptable)" : "Proposal quality vs. competitors", (quality - W3.qualityPivot) * W3.qualityWeight * (quality < W3.qualityPivot ? 1 : qw));
    if (prop?.qa) b.add("Asked the CO good questions during Q&A", 1);
    for (const k of prop?.reviews || []) b.add(k === "pink" ? "Pink team review: compliant outline" : k === "red" ? "Red team review: fixed what evaluators would mark down" : "Gold team review: final polish", k === "pink" ? 2 : k === "red" ? ev === "tech" ? 4 : 3 : 1);
    const price = prop ? prop.price : "balanced";
    if (ev === "lpta") b.add(price === "aggressive" ? "Low price on an LPTA buy" : price === "premium" ? "Premium price on an LPTA buy: lowest price wins" : "Middle-of-the-pack price on an LPTA buy", price === "aggressive" ? W3.priceAggressive + 4 : price === "premium" ? -16 : -4);
    else if (ev === "tech") {
      if (price !== "balanced") b.add(price === "aggressive" ? "Low price on a technical buy reads as risky" : "Premium price buys a stronger team on a technical buy", price === "aggressive" ? -2 : 3);
    } else if (price !== "balanced") b.add("Price strategy", price === "aggressive" ? W3.priceAggressive : W3.pricePremium);
    if (opp.evKnown && opp.lastSolution && opp.tier !== "vehicle") b.add("Solution written to the evaluation criteria before the RFP", 3);
    if (ev === "tech" && hasPerk("winThemes")) b.add("Win themes (founder perk)", 4);
    for (const [l, v] of credEffects(opp)) b.add(l, v);
    for (const [l, v] of intelEffects(opp)) b.add(l, v);
    if (hasCap("pricing") && !["micro", "vehicle", "sub"].includes(opp.tier)) b.add("Pricing desk", 2);
    if (hasPerk("rainmaker") && rel(opp.office) >= 50 && opp.tier !== "vehicle") b.add("Rainmaker (founder perk)", 3);
    if (!["F&O", "Micro", "Sub", "SB", "Open"].includes(opp.setAside) && eligibleSetAside(opp.setAside)) b.add(opp.setAside + " set-aside you qualify for", W3.setAside);
    if (opp.setAside === "SB") b.add("Small business set-aside", W3.setAside);
    if (opp.setAside === "F&O" && hasCert("HUBZone")) b.add("HUBZone price evaluation preference", W3.hubzonePref);
    if (opp.tier === "sub" && opp.prime) {
      const pr = prel(opp.prime);
      b.add(pr >= 1 ? `Relationship with ${opp.prime} (${tierOf(pr).name.toLowerCase()})` : `Nobody at ${opp.prime} knows you`, pr >= 1 ? pr * 0.22 : -6);
    }
    if (opp.rivalPrime) b.add(`Competing against ${opp.rivalPrime}`, -6);
    if (opp.tier === "sub" && opp.prime) {
      const n = S.contracts.filter((c) => c.prime === opp.prime).length;
      if (n >= 2) b.add(`You already sub on ${n} ${opp.prime} contracts; they spread work across small firms`, -Math.min(40, (n - 1) * 7));
    }
    if (opp.tier !== "micro" && opp.tier !== "vehicle") {
      const n = S.contracts.filter((c) => S.day - c.startDay < 180 && c.tier !== "micro").length;
      if (n > 5) b.add(`${n} new contracts in six months: evaluators doubt you can staff another`, -Math.min(20, (n - 5) * 1.5));
    }
    if (opp.tier !== "sub" && opp.tier !== "micro") {
      const n = S.contracts.filter((c) => c.office === opp.office && c.tier !== "sub" && c.tier !== "micro").length;
      if (n >= 3) b.add(`You already hold ${n} contracts with ${buyer(opp.office).short}; contracting officers spread awards`, -Math.min(18, (n - 2) * 3));
    }
    if (opp.tier !== "sub" && opp.tier !== "micro" && mentors()) b.add("Mentor-protege past performance from a partner prime", Math.min(2, mentors()) * W3.ppEach);
    if (opp.tier === "sub") b.add(S.contacts ? `People you know at primes (${S.contacts})` : "No contacts at the prime", S.contacts ? Math.min(W3.contactMax, S.contacts * W3.contactEach) : W3.noContacts);
    if (opp.reqClear && hasAmenity("scif")) b.add("Your accredited SCIF", 5);
    if (opp.reqClear && S.player.clearance === "None" && !S.employees.some((e) => e.clearance !== "None")) b.add("No cleared staff", W3.noClearance);
    if (S.player.bg === "co") b.add("You know the FAR (background)", W3.coPerk);
    if (opp.recompete) {
      b.add("Incumbent advantage", W3.incumbent);
      const cp = opp.incCpars;
      if (cp) b.add(`Your CPARS as the incumbent (${cp.toFixed(1)})`, Math.round((cp - 3) * 5));
      const st3 = opp.incStaff;
      if (st3 != null && st3 >= 3) b.add(`${st3} people ready to stay on the work`, Math.min(4, Math.floor(st3 / 3)));
    }
    if (S.intel[opp.agency]) b.add("Lessons from past debriefs", Math.min(W3.intelMax, S.intel[opp.agency] || 0));
    const bad = S.pastPerf.filter((p) => p.bad).length;
    if (bad) b.add(`Terminations for default on record (${bad})`, -Math.min(W3.terminationMax, bad * W3.terminationEach));
    const need = opp.lcats.reduce((a, l) => a + l.n, 0);
    const ready = S.employees.filter((e) => e.assign === "bench" && opp.lcats.some((l) => l.fn === e.fn)).length + 1 + wsCount("recruit") * W3.recruitFtePerMonth * 3;
    if (need > ready * 2) b.add(`Staffing plan is thin (${need} FTE needed, about ${Math.round(ready)} you can field quickly)`, -Math.min(W3.staffingMax, W3.staffingEach * Math.log2(need / ready)));
    if (!["micro", "sub", "vehicle"].includes(opp.tier) && !opp.sole) {
      const oa = opp.value * 12 / Math.max(12, opp.months), ref = largestReference(), r = oa / ref;
      if (r > W3.ppSizeRatio) b.add(`Past performance is smaller than this job (biggest reference ${moneyShort(ref)}/yr vs ${moneyShort(oa)}/yr)`, -Math.min(W3.ppSizeMax, W3.ppSizeEach * Math.log2(r / W3.ppSizeRatio)) * (opp.team ? 0.5 : 1));
    }
    const cap = capacity();
    if (opp.value > cap) b.add("Agency doubts you can handle a job this size", -Math.min(W3.capacityMaxPenalty, W3.capacityBasePenalty + W3.capacityLogPenalty * Math.log2(opp.value / cap)));
    return b;
  }
  function largestReference() {
    const S = G.S;
    let m = BALANCE.win.ppSizeFloor;
    for (const p of S.pastPerf) if (!p.bad && p.annual) m = Math.max(m, p.annual);
    for (const c of S.contracts) if (!c.terminated && c.monthsDone >= 6 && c.avgCpars >= 3) m = Math.max(m, c.annual);
    return m;
  }
  var winChance = (opp, prop) => Math.round(winBreakdown(opp, prop).clamped(BALANCE.win.min, BALANCE.win.max));
  function canBid(opp) {
    const S = G.S;
    if (opp.stage !== "rfp") return opp.stage === "forecast" ? "Still a forecast. Do capture work until the RFP drops." : "Sources sought stage. Answer the RFI; the RFP comes later.";
    const sb = sledBlock(opp);
    if (sb) return sb;
    if (opp.tier === "vehicle") {
      const v = vehicle(opp.vehicle);
      if (S.vehicles[v.id]) return S.vehicles[v.id].status === "held" ? "You already hold this vehicle." : "Your offer is under review.";
      if (v.cert && !hasCert(v.cert)) return `Only ${v.cert} firms can hold ${v.name}.`;
      if (!S.registered) return "Register in SAM first";
      return "";
    }
    if (opp.tier === "to" && !(S.vehicles[opp.vehicle]?.status === "held")) return `Only ${vehicle(opp.vehicle).name} holders can bid.`;
    if (opp.tier !== "sub" && opp.tier !== "micro" && !S.registered) return "Register in SAM first";
    if (opp.sole && !isSmall()) return "You outgrew the small business size standard: no more 8(a) sole-source awards";
    if (!opp.sole && !eligibleSetAside(opp.setAside)) return isSmall() ? `Not eligible for ${opp.setAside}` : `You are no longer a small business, so ${opp.setAside} set-asides are closed to you`;
    return "";
  }

  // src/sim/goals.ts
  var GOALS = [
    { id: "sam", name: "Register in SAM", how: "From the Dashboard or your Founder screen. Nothing federal happens without it.", done: () => G.S.registered, reward: { rep: 2 } },
    { id: "office", name: "Get to know a buying office", how: "Customers, then research an office until your relationship reaches 15.", done: () => BUYERS.some((b) => rel(b.id) >= 15), reward: { contacts: 3 } },
    { id: "track", name: "Track a pursuit before its RFP", how: "In the Pipeline, track a forecast or sources-sought lead.", done: () => G.S.opps.some((o) => o.tracked && o.stage !== "rfp") || G.S.stats.bids > 0, reward: { rep: 2 } },
    { id: "bid", name: "Submit your first proposal", how: "Start a proposal on an RFP, write it to 100% and submit before the due date.", done: () => G.S.stats.bids > 0, reward: { cash: 2500 } },
    { id: "win", name: "Win your first contract", how: "Micro-purchases and subcontracts are the easiest first wins.", done: () => G.S.stats.wins > 0, reward: { cash: 5e3, rep: 3 } },
    { id: "hire", name: "Hire your first employee", how: "Open a requisition in Hiring once you have work to staff.", done: () => G.S.stats.hires > 0 || G.S.employees.length > 0, reward: { rep: 2 } },
    { id: "gym", name: "Work out three days in a row", how: "Drive to the gym. A streak raises your max energy faster.", done: () => (G.S.streak || 0) >= 3, reward: { contacts: 2 } }
  ];
  var doneSet = () => {
    var _a;
    return (_a = G.S).goalsDone || (_a.goalsDone = []);
  };
  var goalsLeft = () => GOALS.filter((g) => !doneSet().includes(g.id));
  var goalsDone = () => doneSet().length;
  function checkGoals() {
    const S = G.S;
    if (!S || S.day > 400) return;
    for (const g of goalsLeft()) if (g.done()) {
      doneSet().push(g.id);
      const r = g.reward, bits = [];
      if (r.cash) {
        post(S, { d: S.day, a: "equity", pl: 0, cash: r.cash, m: `Small business grant: ${g.name}` });
        bits.push(money(r.cash) + " grant");
      }
      if (r.rep) {
        S.rep = Math.min(100, S.rep + r.rep);
        bits.push(`+${r.rep} reputation`);
      }
      if (r.contacts) {
        S.contacts += r.contacts;
        bits.push(`+${r.contacts} contacts`);
      }
      log(`Goal complete: ${g.name}. ${bits.join(", ")}.`, "big");
      toast(`Goal complete: ${g.name}`);
    }
  }

  // src/sim/achievements.ts
  var ACHIEVEMENTS = [
    { id: "sam", name: "Open for business", how: "Register your company in SAM", test: (s) => s.registered },
    { id: "firstbid", name: "First bid", how: "Submit your first proposal", test: (s) => s.stats.bids >= 1 },
    { id: "firstwin", name: "Ink on paper", how: "Win your first contract", test: (s) => s.stats.wins >= 1 },
    { id: "gymrat", name: "Gym rat", how: "Work out 10 times", test: (s) => s.stats.workouts >= 10 },
    { id: "payroll", name: "Payroll", how: "Make your first hire", test: (s) => s.employees.length >= 1 },
    { id: "office", name: "Corner office", how: "Lease a real office", test: (s) => ["suite", "floor", "hq"].includes(s.office) },
    { id: "six", name: "Six figures", how: "Reach $100k trailing revenue", test: () => ttm() >= 1e5 },
    { id: "exc", name: "Exceptional", how: "Earn an Exceptional CPARS", test: (s) => s.stats.exceptional >= 1 },
    { id: "seven", name: "Seven figures", how: "Reach $1M trailing revenue", test: () => ttm() >= 1e6 },
    { id: "deal", name: "Deal maker", how: "Acquire a company", test: (s) => s.stats.acquisitions >= 1 },
    { id: "hundred", name: "Hundred club", how: "Reach 100 employees", test: (s) => s.employees.length >= 100 },
    // the silly ones
    { id: "dull", name: "Never a dull day", how: "Handle 10 office moments", test: (s) => Object.keys(fun(s)).filter((k) => k.startsWith("q:")).reduce((a, k) => a + fun(s)[k], 0) >= 10 },
    { id: "hook", name: "The Golden Hook", how: "Hand out the phishing trophy", test: (s) => !!fun(s)["c:phish:1"] },
    { id: "fridge", name: "Registered vendor", how: "Give the fridge creature a CAGE code", test: (s) => !!fun(s)["c:fridge:1"] },
    { id: "biscuit", name: "Good boy, General", how: "Welcome a dog to the office", test: (s) => !!fun(s)["c:dog:0"] },
    { id: "closet", name: "Strategic retreat", how: "Hide from a contracting officer", test: (s) => !!fun(s)["c:covisit:2"] },
    { id: "perdiem", name: "Per diem royalty", how: "Take the suite", test: (s) => !!fun(s)["c:hotel:0"] },
    { id: "gong", name: "Bang the gong", how: "Celebrate a win with a gong", test: (s) => !!fun(s)["c:winparty:1"] },
    { id: "dad", name: "Leadership by pun", how: "Land 10 dad jokes", test: (s) => (fun(s).dadHits || 0) >= 10 },
    { id: "pr", name: "New PR", how: "Hit the bonus rep in the power lift", test: (s) => !!fun(s).pr },
    { id: "ace", name: "Ace", how: "Make a hole in one", test: (s) => !!fun(s).ace },
    { id: "ovation", name: "Standing ovation", how: "Reach a \xD74 multiplier in an orals pitch", test: (s) => !!fun(s).x4 }
  ];
  var fun = (s) => s.fun || (s.fun = {});
  function markFun(k, n = 1) {
    const f = fun(G.S);
    f[k] = (f[k] || 0) + n;
    checkAchievements();
  }
  function checkAchievements() {
    checkGoals();
    const S = G.S;
    for (const a of ACHIEVEMENTS) if (!S.achievements[a.id] && a.test(S)) {
      S.achievements[a.id] = S.day;
      S.rep = clamp(S.rep + 1, 0, 100);
      log(`Achievement unlocked: ${a.name}.`, "big");
      toast(`Achievement: ${a.name}`, "trophy");
    }
  }

  // src/sim/amenities.ts
  var SIZE = ["home", "cowork", "suite", "floor", "hq"];
  var AMENITIES = [
    { id: "coffee", name: "Espresso bar", cost: 6e3, upkeep: 350, min: "suite", text: "Morale +2 for people who come in. Your coffee is free and gives +4 more energy." },
    { id: "lounge", name: "Break room and game lounge", cost: 18e3, upkeep: 500, min: "suite", text: "Morale +3 for people who come in. A place to unwind." },
    { id: "pods", name: "Focus pods", cost: 24e3, upkeep: 400, min: "suite", text: "Quiet rooms for deep work. Contract delivery counts 5% more staff on site." },
    { id: "war", name: "Proposal war room", cost: 3e4, upkeep: 600, min: "suite", text: "Your proposal team writes 15% faster with +4 quality. Your own sessions get +3 quality." },
    { id: "gym", name: "Fitness center", cost: 55e3, upkeep: 1200, min: "floor", text: "Morale +3 for people who come in. Your own workouts build 10% more fitness." },
    { id: "train", name: "Training classroom", cost: 4e4, upkeep: 700, min: "floor", text: "Cross-training takes half as long. Morale +1 for everyone." },
    { id: "scif", name: "Accredited SCIF", cost: 35e4, upkeep: 6e3, min: "floor", text: "A secure room for classified work. +5 on bids that need cleared staff." }
  ];
  var amenity = (id) => AMENITIES.find((a) => a.id === id);
  var list = () => {
    var _a;
    return (_a = G.S).amen || (_a.amen = []);
  };
  var hasAmenity = (id) => list().includes(id);
  var amenityList = () => list().map(amenity);
  function amenityBlock(a) {
    const S = G.S;
    if (hasAmenity(a.id)) return "Installed.";
    if (SIZE.indexOf(S.office) < SIZE.indexOf(a.min)) return `Needs a ${a.min === "suite" ? "small office suite" : "corporate floor"} or bigger.`;
    if (S.cash < a.cost) return `Costs ${money(a.cost)}.`;
    return "";
  }
  function buyAmenity(id) {
    const S = G.S, a = amenity(id), why = amenityBlock(a);
    if (why) {
      toast(why, "bad");
      return why;
    }
    post(S, { d: S.day, a: "facilities", pl: -a.cost, cash: -a.cost, m: "Office build-out: " + a.name });
    list().push(id);
    log(`Contractors finished the ${a.name.toLowerCase()}. ${a.text}`, "good");
    checkAchievements();
    return "";
  }
  function amenityUpkeep(day2) {
    const S = G.S, total2 = amenityList().reduce((s, a) => s + a.upkeep, 0);
    if (total2) post(S, { d: day2, a: "facilities", pl: -total2, cash: -total2, m: "Office amenities upkeep" });
  }
  function clearAmenities() {
    const n = list().length;
    G.S.amen = [];
    return n;
  }

  // src/sim/derived.ts
  var levelOf = (id) => LEVELS.find((l) => l.id === id);
  var office2 = () => OFFICES.find((o) => o.id === G.S.office);
  var branchList = () => Object.entries(G.S.branches || {}).map(([city, b]) => ({ city, ...b }));
  var branchSeats = () => branchList().reduce((a, b) => a + b.seats, 0);
  var branchRent = () => branchList().reduce((a, b) => a + b.rent, 0);
  var totalSeats = () => office2().seats + branchSeats();
  function ttm() {
    return G.S.months.slice(-12).reduce((a, m) => a + (m.pl.revenue || 0), 0);
  }
  function pastPerfCount() {
    const S = G.S;
    return S.pastPerf.filter((p) => !p.bad).length + S.contracts.filter((c) => c.monthsDone >= 3 && c.avgCpars >= 3).length;
  }
  function hasCert(c) {
    const p = G.S.player;
    if (!p.certs.includes(c)) return false;
    if (c === "8(a)" && p.eightAEnds && G.S.day > p.eightAEnds) return false;
    return true;
  }
  function sizeReceipts2() {
    const m = G.S.months.slice(-36);
    if (!m.length) return 0;
    return m.reduce((a, x) => a + (x.pl.revenue || 0), 0) / Math.max(1, m.length / 12);
  }
  function isSmall() {
    return sizeReceipts2() < BALANCE.size.standard;
  }
  function bureaucracy() {
    const n = G.S.employees.length, Z = BALANCE.size;
    return n > Z.bureaucracyFrom ? 1 + Z.bureaucracyPerDoubling * Math.log2(n / Z.bureaucracyFrom) : 1;
  }
  function eligibleSetAside(sa) {
    if (["SDVOSB", "WOSB", "HUBZone", "8(a)", "SB"].includes(sa) && !isSmall()) return false;
    if (["SDVOSB", "WOSB", "HUBZone", "8(a)"].includes(sa)) return hasCert(sa);
    return true;
  }
  function fitnessBonus(f) {
    const c = BALANCE.energy.curve;
    for (let i = 1; i < c.length; i++) if (f <= c[i][0]) {
      const [x0, y0] = c[i - 1], [x1, y1] = c[i];
      return Math.round(y0 + (y1 - y0) * (f - x0) / (x1 - x0));
    }
    return c[c.length - 1][1];
  }
  function baseEnergy() {
    return G.S.player.bg === "grad" ? BALANCE.energy.grad : BALANCE.energy.base;
  }
  function nextEnergyTier(f) {
    const c = BALANCE.energy.curve;
    const n = c.find((p) => p[0] > f);
    return n ? { at: n[0], energy: baseEnergy() + n[1] } : null;
  }
  function personOutput(e) {
    return levelOf(e.level).out * (0.6 + e.skill * 0.08);
  }
  function altOf(e) {
    const x = e;
    if (x.alt !== void 0) return x.alt;
    let h2 = 11;
    for (const c of e.id) h2 = h2 * 31 + c.charCodeAt(0) >>> 0;
    const adj = ADJACENT[e.fn] || [];
    return x.alt = h2 % 100 < 50 && adj.length ? adj[(h2 >>> 8) % adj.length] : null;
  }
  function fnCredit(e, fn) {
    return e.fn === fn ? 1 : altOf(e) === fn ? BALANCE.delivery.altFunctionCredit : BALANCE.delivery.offFunctionCredit;
  }
  var wsFnCredit = (e, ws) => FUNCTIONS[e.fn].ws === ws ? 1 : (() => {
    const a = altOf(e);
    return a && FUNCTIONS[a].ws === ws ? BALANCE.delivery.altFunctionCredit : 0.6;
  })();
  function wsCount(ws) {
    return G.S.employees.filter((e) => e.assign === ws).reduce((a, e) => a + personOutput(e) * wsFnCredit(e, ws), 0);
  }
  function seatsUsed() {
    return G.S.employees.filter((e) => e.mode !== "remote").length;
  }
  function creditLimit() {
    return (BALANCE.finance.creditBase + G.S.ar * BALANCE.finance.creditAr + ttm() * BALANCE.finance.creditTtm) * (hasPerk("banker") ? 1.25 : 1) * (hasCap("treasury") ? 1.15 : 1);
  }
  function capacity() {
    return BALANCE.win.capacityBase + ttm() * BALANCE.win.capacityTtm + G.S.employees.length * BALANCE.win.capacityPerHead;
  }
  function overheadSavings() {
    const f = BALANCE.finance;
    return (hasCap("erp") ? 0.05 : 0) + (hasCap("shared") ? 0.05 : 0) + Math.min(f.financeWsMax + (G.S.player.bg === "finance" ? f.financePerk : 0), wsCount("finance") * f.financeWsDiscount + (G.S.player.bg === "finance" ? f.financePerk : 0));
  }
  function titleOf(e) {
    if (e.title) return e.title;
    const dt = defaultTitle(e.fn, e.level);
    if (dt) return dt;
    const F = FUNCTIONS[e.fn];
    switch (e.level) {
      case "c":
        return F.c;
      case "svp":
        return "SVP, " + F.name;
      case "director":
        return "Director of " + F.name;
      case "manager":
        return F.name + " Manager";
      case "senior":
        return "Senior " + F.noun;
      case "junior":
        return "Junior " + F.noun;
      case "intern":
        return F.noun + " Intern";
      default:
        return F.noun;
    }
  }
  var staffVer = 0;
  var staffKey = "";
  var staffMap = null;
  var staffArr = null;
  function staffChanged() {
    staffVer++;
  }
  function staffIndex() {
    const S = G.S, k = `${S.day}|${S.employees.length}|${staffVer}`;
    if (k !== staffKey || !staffMap || staffArr !== S.employees) {
      staffMap = staffByContract();
      staffKey = k;
      staffArr = S.employees;
    }
    return staffMap;
  }
  function staffByContract() {
    const m = /* @__PURE__ */ new Map();
    const put = (k, e) => {
      let a = m.get(k);
      if (!a) m.set(k, a = []);
      a.push(e);
    };
    for (const e of G.S.employees) if (e.assign.startsWith("c:")) {
      put(e.assign.slice(2), e);
      const sp = e.split;
      if (sp) put(sp, e);
    }
    return m;
  }
  var timeShare = (e) => e.split && e.assign.startsWith("c:") ? 0.5 : 1;
  function coverage(c, byC) {
    const S = G.S, D = BALANCE.delivery;
    const req = c.lcats.reduce((a, l) => a + l.n, 0);
    const fns = c.lcats.map((l) => l.fn);
    let have = c.selfDays / D.fteDays;
    let skill = c.selfDays ? (S.player.skills.tech + S.player.skills.lead) / 2 * have : 0, w = have;
    const staff = (byC || staffIndex()).get(c.id) || [];
    const pods = hasAmenity("pods");
    for (const e of staff) {
      const f = timeShare(e) * (pods && e.mode !== "remote" ? 1.05 : 1) * (e.level === "intern" ? D.internCredit : 1) * Math.max(...fns.map((fn) => fnCredit(e, fn)));
      have += f;
      skill += e.skill * f;
      w += f;
    }
    return { req, have, cov: Math.min(1, have / req), skill: w ? skill / w : 0, staff };
  }
  function burn() {
    const S = G.S, P4 = BALANCE.people;
    return S.employees.reduce((a, e) => a + e.salary / 12, 0) * (1 + P4.fringe) + office2().rent + branchRent() + loanPayments() + amenityList().reduce((a, x) => a + x.upkeep, 0) + BALANCE.finance.baseMonthlyOverhead + S.employees.length * P4.otherOverheadPerHead * bureaucracy() * (1 - overheadSavings());
  }
  function monthlyBilling() {
    return G.S.contracts.reduce((a, c) => a + c.annual / 12 * coverage(c).cov, 0);
  }
  function moraleTarget(e, ctx) {
    const S = G.S, P4 = BALANCE.people, hr = ctx ? ctx.hr : wsCount("hr"), ops = ctx ? ctx.ops : wsCount("ops");
    const b = new Breakdown("Morale target").add("Baseline", P4.moraleBase).add("HR team", hr * P4.moraleHr);
    if (hasPerk("mentor")) b.add("Your leadership (Mentor perk)", 4);
    {
      const dm = dressMorale();
      if (dm) b.add("Dress code", dm);
    }
    for (const [l, v] of politicsMorale(e)) b.add(l, v);
    if (traitOf(e) === "mentor") b.add("Mentor: enjoys helping others", 2);
    if (S.office === "floor" || S.office === "hq") b.add("Nice office", P4.moraleBigOffice);
    if (e.mode !== "remote") {
      if (hasAmenity("coffee")) b.add("Espresso bar", 2);
      if (hasAmenity("lounge")) b.add("Break room and lounge", 3);
      if (hasAmenity("gym")) b.add("Fitness center", 3);
    }
    if (hasAmenity("train")) b.add("Training classroom", 1);
    if (hasCap("career")) b.add("Career ladders", 3);
    if (S.employees.length > 25 && ops < S.employees.length / 40) b.add("No operations support", P4.moraleNoOps);
    if (e.assign === "bench") b.add("Sitting on the bench", P4.moraleBench);
    if (e.mode === "remote" && e.wantsMode === "onsite") b.add("Wants to be in the office", P4.moraleWrongMode);
    if (e.wantsMode !== "any" && e.wantsMode !== e.mode && !(e.mode === "remote" && e.wantsMode === "onsite")) b.add("Not their preferred work mode", -4);
    return b;
  }

  // src/sim/news.ts
  var QUIPS = [
    (w) => w > 5 ? "Industry watchers say the firm keeps building momentum." : "Industry watchers call it one to watch.",
    () => "Rivals had expected the incumbent to hold on.",
    () => "The program office praised the team's transition plan.",
    (w) => `It is the company's ${w}${w % 10 === 1 && w !== 11 ? "st" : w % 10 === 2 && w !== 12 ? "nd" : w % 10 === 3 && w !== 13 ? "rd" : "th"} win.`,
    () => "Recruiters are already calling around for cleared talent."
  ];
  var FLUFF = [
    ['Agency declares "Year of Zero Trust" for fifth straight year', "The CIO said this year it is really happening. Industry nodded politely."],
    ["GSA renames a schedule again", "Contractors across the region spent the week updating slide decks and email signatures."],
    ["Continuing resolution expected to keep continuing", 'Budget analysts say the government will be funded through roughly "a while."'],
    ["Pentagon unveils new acronym to replace old acronym", "The new term means the same thing but takes up two more characters on a proposal page."],
    ["Local proposal manager finds font requirement on page 212", "Colleagues say she has not blinked since. The volume is now compliant."],
    ["Industry day draws record crowd, record number of tote bags", 'Attendees report the questions were answered with "please see the RFP."'],
    ["Q&A period produces 400 questions, 12 answers", 'Most answers read "The Government will not provide further guidance at this time."'],
    ['Survey: 9 in 10 contractors have said "synergy" in a cap statement', "The tenth was writing a cap statement at the time of the survey."],
    ['Beltway traffic named a "key personnel" risk', "Several program managers cited the Mixing Bowl in their staffing plans."],
    ['Office coffee at {co} rated "acceptable" by an LPTA panel', "The panel noted the coffee was technically acceptable and the lowest price."],
    ["SAM.gov down for maintenance, contractors briefly experience peace", "Service was restored and the peace ended Tuesday morning."],
    ["Teaming agreement signed in under a month, sources stunned", 'Lawyers on both sides are reportedly "fine with it," which experts call unprecedented.'],
    ["Cyber training click rate hits new low", 'One employee at {co} admits they clicked the phishing test "just to see."'],
    ["Region's supply of TS/SCI engineers unchanged: zero", "Recruiters say they will keep checking LinkedIn just in case."]
  ];
  var agencyName = (id) => AGENCIES.find((a) => a.id === id)?.name || id;
  var office3 = (id) => BUYERS.find((b) => b.id === id)?.short || "";
  function weeklyNews() {
    const S = G.S, from = S.day - 7, co = S.player.company;
    const recent = S.log.filter((l) => l.day > from);
    const out = [];
    const wins = S.contracts.filter((c) => c.startDay > from && c.tier !== "micro").sort((a, b) => b.annual - a.annual);
    for (const c of wins.slice(0, 2)) out.push({
      kind: "you",
      head: `${co} lands ${c.title} at ${office3(c.office) || agencyName(c.agency)}`,
      body: `The ${c.months}-month award is worth about ${moneyShort(c.annual)} a year${c.prime ? `, as a subcontractor to ${c.prime}` : ""}. ${QUIPS[(c.id.charCodeAt(c.id.length - 1) + c.id.length) % QUIPS.length](S.stats.wins)}`
    });
    for (const l of recent.filter((l2) => /terminated .* for default/.test(l2.text)).slice(0, 1)) out.push({ kind: "bad", head: `Contract pulled from ${co}`, body: l.text.replace("That will follow you.", "Sources say the agency had lost patience with staffing.") });
    for (const l of recent.filter((l2) => l2.text.startsWith("Market news:")).slice(0, 2)) out.push({ kind: "market", head: "Consolidation continues in the mid-tier", body: l.text.replace("Market news: ", "") });
    const top = [...rivals()].sort((a, b) => b.str - a.str)[0];
    if (top && S.day % 14 < 7) out.push({ kind: "market", head: `${top.name} tightens its grip on ${agencyName(top.focus)}`, body: `With roughly ${moneyShort(top.rev)} in revenue and ${top.wins} recent awards, ${top.name} is the firm to beat at ${agencyName(top.focus)}.${top.beatYou ? ` It has beaten ${co} ${top.beatYou} time${top.beatYou === 1 ? "" : "s"}.` : ""}` });
    for (const l of recent.filter((l2) => /resigned|can't stand each other|asked for a promotion|feuding|became friends|have become friends/.test(l2.text)).slice(0, 2))
      out.push({ kind: "people", head: /resigned/.test(l.text) ? `Departure at ${co}` : /friends/.test(l.text) ? `Team spirit at ${co}` : `Tension inside ${co}`, body: l.text.replace("Open Team to step in.", "").replace("Open Team to answer.", "Leadership has not said how it will respond.") });
    const t = ttm(), n = S.employees.length;
    if (n >= 10 && S.day % 30 < 7) out.push({ kind: "you", head: `${co} now ${n} strong`, body: `The firm has grown to ${n} employees and about ${moneyShort(t)} in trailing revenue${S.office === "hq" ? ", run from its own headquarters building" : ""}.` });
    const wk = Math.floor((S.day - 1) / 7);
    const F = FLUFF[(wk * 7 + 3) % FLUFF.length];
    out.push({ kind: "people", head: F[0], body: F[1].replace("{co}", co) });
    if (!out.length) out.push({ kind: "market", head: "A quiet week inside the Beltway", body: `Contracting officers are working through the forecast. Firms that put in capture work now will see it when the RFPs drop.` });
    const rank = { bad: 0, you: 1, market: 2, people: 3 };
    out.sort((a, b) => rank[a.kind] - rank[b.kind]);
    return { week: Math.floor((S.day - 1) / 7) + 1, lead: out[0], briefs: out.slice(1, 5) };
  }

  // src/sim/branches.ts
  var BRANCH = { seats: 12, baseRent: 4e3, rentPerCondoDollar: 6e-3, setupMonths: 1.5 };
  var branchCost = (city) => Math.round((BRANCH.baseRent + cityOf(city).condo * BRANCH.rentPerCondoDollar) / 100) * 100;
  var hasBranch = (city) => !!city && !!G.S.branches?.[city];
  function leaseBranch(city) {
    const S = G.S;
    if (city === "dc") return "Your headquarters is in D.C.";
    if (hasBranch(city)) return "You already have a branch here.";
    const rent = branchCost(city), setup2 = Math.round(rent * BRANCH.setupMonths);
    if (S.cash < setup2) return `Furniture, IT and the deposit come to ${money(setup2)}. Not enough cash.`;
    post(S, { d: S.day, a: "facilities", pl: -setup2, cash: -setup2, m: `${cityOf(city).name} branch setup and deposit` });
    (S.branches || (S.branches = {}))[city] = { seats: BRANCH.seats, rent, opened: S.day };
    log(`You opened a ${cityOf(city).name} branch: ${BRANCH.seats} seats at ${money(rent)} a month. Local buyers take you more seriously now.`, "good");
    toast(`${cityOf(city).name} branch open`);
    changed();
    return "";
  }
  function closeBranch(city) {
    const S = G.S;
    if (!hasBranch(city)) return "No branch there.";
    if (seatsUsed() > office2().seats + branchSeats() - S.branches[city].seats) return "Move people to remote work first: there would not be enough seats.";
    delete S.branches[city];
    log(`You closed the ${cityOf(city).name} branch.`);
    changed();
    return "";
  }

  // src/sim/delegate.ts
  var SENIOR = ["manager", "director", "svp", "c"];
  var FIELD_FNS = ["bd", "mkt", "pm", "ba"];
  var TRIP_COST = { visit: 34.5, meet: 34.5, lunch: 126.9, teaming: 41.2 };
  var TRIP_LABEL = { visit: "Office visit", meet: "Customer meeting", lunch: "Client lunch", teaming: "Teaming meeting" };
  function delegates() {
    return G.S.employees.filter((e) => FIELD_FNS.includes(e.fn) || SENIOR.includes(e.level));
  }
  function busyToday(e) {
    return e.tripDay === G.S.day;
  }
  function fieldSkill(e) {
    const fnFit = e.fn === "bd" ? 1 : e.fn === "mkt" ? 0.8 : FIELD_FNS.includes(e.fn) ? 0.7 : 0.6;
    return Math.min(10, e.skill * fnFit + (SENIOR.includes(e.level) ? levelOf(e.level).out * 0.8 : 0));
  }
  function sendDelegate(eid, kind, target) {
    const S = G.S, C2 = BALANCE.capture, e = S.employees.find((x) => x.id === eid);
    if (!e) return "They no longer work here.";
    if (busyToday(e)) return `${e.name} is already out today.`;
    const tb = ["visit", "lunch"].includes(kind) ? buyer(target) : kind === "meet" ? buyer(S.opps.find((x) => x.id === target)?.office || "gsa.tts") : null;
    const far = tb?.city && tb.city !== "dc" ? cityOf(tb.city) : null;
    const cost2 = (TRIP_COST[kind] || 0) + (far ? far.fare * 2 + far.hotel : 0);
    if (S.cash < cost2) return `Not enough cash for the trip (${money(cost2)}).`;
    const sk = fieldSkill(e);
    let msg = "";
    if (kind === "meet") {
      const o = S.opps.find((x) => x.id === target);
      if (!o) return "That pursuit is gone.";
      if (rel(o.office) < C2.meetMinRel) return `${buyer(o.office).short} won't take a meeting yet.`;
      if (o.lastMeet && S.day - o.lastMeet < C2.meetCooldown) return "Someone met them recently. Give it a few days.";
      const gain2 = (C2.meetBase + sk * C2.meetPerBd) * (1 - o.capture / 120) * (hasPerk("delegator") ? 1 : 0.9);
      o.capture = Math.min(100, o.capture + gain2);
      o.lastMeet = S.day;
      o.tracked = true;
      addRel(o.office, C2.meetRel * 0.8);
      if (o.stage !== "rfp") o.evKnown = true;
      msg = `${e.name} met the ${buyer(o.office).short} team about ${o.title}. Capture +${Math.round(gain2)}.`;
    } else if (kind === "visit") {
      const b = buyer(target);
      const bd = badgeFor(b.agency);
      if (!bd.ok) return bd.why;
      addRel(b.id, (C2.researchRel * 1.6 + sk * 0.6) * 0.85 * Math.max(0, 1 - rel(b.id) / 90));
      let found = "";
      if (G.rng.chance(C2.researchForecast * 1.2)) {
        const o = genOpp({ office: b.id, stage: "forecast", seen: "forecast" });
        o.capture = 8;
        S.opps.push(o);
        found = ` They heard ${o.title} is coming.`;
      }
      msg = `${e.name} walked the halls at ${b.short}.${found}`;
    } else if (kind === "lunch") {
      const b = buyer(target);
      if (rel(b.id) < 15) return `Nobody at ${b.short} knows your company well enough for lunch yet.`;
      addRel(b.id, (5 + sk * 0.5) * 0.85);
      msg = `${e.name} took a ${b.short} program manager to lunch.`;
    } else if (kind === "teaming") {
      if (!hasInvite(target)) return `${target} has not invited your company in.`;
      S.invites = S.invites.filter((i) => i.co !== target);
      const o = genOpp({ tier: "sub", seen: "network" });
      o.prime = target;
      o.capture = 20 + sk * 1.2;
      o.tracked = true;
      o.due = S.day + G.rng.int(14, 24);
      S.opps.push(o);
      msg = `${e.name} pitched your team at ${target}. They want you on ${o.title} as a subcontractor.`;
    } else if (kind.startsWith("p:")) {
      const err = partnerOuting(target, kind.slice(2), () => "", sk, e.name);
      if (err) return err;
      e.tripDay = S.day;
      changed();
      return "";
    } else return "Unknown trip.";
    post(S, { d: S.day, a: "bd", pl: -cost2, cash: -cost2, m: `${TRIP_LABEL[kind]}${far ? " in " + far.name : ""}: ${e.name} (${titleOf(e)}), incl. travel` });
    e.tripDay = S.day;
    e.morale = Math.min(100, e.morale + (e.fn === "bd" ? 1 : -1));
    log(msg, "good");
    toast(`${e.name} is on it`);
    changed();
    return "";
  }

  // src/core/state.ts
  var SAVE_VERSION = 5;

  // src/sim/game.ts
  var SAVE_KEY = "govcon-tycoon-save";
  var OLD_KEY = "govcon-tycoon-save-v1";
  function newGame(bgId, player, seed) {
    const bg = BACKGROUNDS.find((b) => b.id === bgId);
    const energy = bgId === "grad" ? BALANCE.energy.grad : BALANCE.energy.base;
    const S = {
      version: SAVE_VERSION,
      seed: seed ?? (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0,
      day: 1,
      hour: BALANCE.time.dayStart,
      energy,
      maxEnergy: energy,
      fitness: 0,
      player: { ...player, wosb: false, sdvosb: false, certs: ["SB", ...player.certs || []], eightAEnds: 1 + BALANCE.capture.eightAYears * 360, bg: bgId, clearance: bgId === "military" ? "Secret" : "None", skills: { ...bg.skills }, xp: { bd: 0, prop: 0, tech: 0, fin: 0, lead: 0 } },
      cash: bg.cash,
      ar: 0,
      arq: [],
      days: [],
      rep: bg.rep,
      contacts: bg.contacts,
      relations: {},
      intel: {},
      library: 0,
      registered: false,
      opps: [],
      props: [],
      reqs: [],
      vehicles: {},
      onramps: {},
      contracts: [],
      pastPerf: [],
      employees: [],
      candidates: [],
      acqTargets: [],
      office: "home",
      achievements: {},
      log: [],
      ledger: [],
      months: [],
      debtMonths: 0,
      stats: { bids: 0, wins: 0, losses: 0, workouts: 0, exceptional: 0, acquisitions: 0, terminations: 0, hires: 0, quits: 0 },
      scene: "apartment",
      px: 5.5,
      py: 5.5,
      gameOver: false
    };
    setState(S);
    for (let i = 0; i < 4; i++) S.opps.push(genOpp({ tier: i < 2 ? "micro" : void 0 }));
    S.opps.push(genOpp({ tier: "micro", stage: "forecast", seen: "forecast" }));
    scheduleOnramps();
    log(`${player.company} is founded. You have ${money(S.cash)} in the bank and a lot to prove.`, "big");
    log("Tip: blue-bird bids you find cold on SAM almost never win. Research buying offices, read their forecasts, and work capture before the RFP drops.");
    syncSeed();
    return S;
  }
  function migrate(raw2) {
    if (!raw2.version || raw2.version < 2) {
      raw2.version = 2;
      raw2.seed = Date.now() >>> 0;
      raw2.ledger = [];
      raw2.months = (raw2.revHistory || []).map((m) => ({ m: m.m, pl: { revenue: m.rev, overhead: -m.cost }, cash: {}, byContract: {}, endCash: m.cash, ar: 0, heads: m.heads }));
      delete raw2.revHistory;
      raw2.ar = raw2.ar || 0;
      raw2.intel = raw2.intel || {};
      raw2.library = raw2.library || 0;
      raw2.debtMonths = raw2.debtMonths || 0;
      raw2.stats = { terminations: 0, hires: raw2.employees?.length || 0, quits: 0, ...raw2.stats };
      for (const c of raw2.contracts || []) c.badMonths = c.badMonths || 0;
      for (const p of raw2.props || []) p.spent = p.spent || 0;
      delete raw2.monthCosts;
      delete raw2.booksDone;
      delete raw2.lateNight;
    }
    if (raw2.version < 3) {
      raw2.version = 3;
      const p = raw2.player;
      p.certs = ["SB", ...p.wosb ? ["WOSB"] : [], ...p.sdvosb ? ["SDVOSB"] : []];
      p.eightAEnds = 1 + BALANCE.capture.eightAYears * 360;
      const old = raw2.relations || {};
      raw2.relations = {};
      for (const b of BUYERS) raw2.relations[b.id] = old[b.agency] || 0;
      for (const o of raw2.opps || []) Object.assign(o, { office: BUYERS.find((b) => b.agency === o.agency).id, stage: "rfp", rfpDay: raw2.day, capture: 0, seen: "sam" });
      for (const pr of raw2.props || []) Object.assign(pr.opp, { office: BUYERS.find((b) => b.agency === pr.opp.agency).id, stage: "rfp", rfpDay: raw2.day, capture: 0, seen: "sam" });
      for (const c of raw2.contracts || []) c.office = BUYERS.find((b) => b.agency === c.agency).id;
      raw2.reqs = [];
      raw2.vehicles = {};
      raw2.onramps = {};
      raw2.streak = 0;
      for (const c of raw2.candidates || []) {
        c.known = true;
        c.met = true;
        c.ask = c.salary;
      }
      raw2.candidates = (raw2.candidates || []).filter((c) => c.met);
      raw2.fitness = Math.min(raw2.fitness || 0, 60);
    }
    if (raw2.version < 4) {
      raw2.version = 4;
      raw2.arq = raw2.ar ? [{ due: raw2.day + 15, amt: raw2.ar, m: "Invoices from last month" }] : [];
      raw2.days = [];
    }
    if (raw2.version < 5) {
      raw2.version = 5;
      raw2.personal = raw2.personal || 0;
      let i = 0;
      const up = (p) => {
        if (p) p.look = upgradeLook(p.look, i++ * 0.6180339 % 1 || 0.5);
      };
      up(raw2.player);
      (raw2.employees || []).forEach(up);
      (raw2.candidates || []).forEach(up);
      (raw2.reqs || []).forEach((r) => (r.applicants || []).forEach(up));
    }
    return raw2;
  }
  var saveWarned = 0;
  function save() {
    try {
      syncSeed();
      localStorage.setItem(SAVE_KEY, JSON.stringify(G.S));
      return true;
    } catch {
      if (G.S && G.S.day - saveWarned > 30) {
        saveWarned = G.S.day;
        toast("Autosave failed: browser storage is full. Clear an old save slot from the menu.", "bad");
      }
      return false;
    }
  }
  function hasSave() {
    try {
      return !!(localStorage.getItem(SAVE_KEY) || localStorage.getItem(OLD_KEY));
    } catch {
      return false;
    }
  }
  function load() {
    try {
      const t = localStorage.getItem(SAVE_KEY) || localStorage.getItem(OLD_KEY);
      if (!t) return false;
      setState(migrate(JSON.parse(t)));
      scheduleOnramps();
      G.S.busy = void 0;
      return true;
    } catch {
      return false;
    }
  }
  function deleteSlot(n) {
    try {
      localStorage.removeItem(slotKey(n));
      localStorage.removeItem(slotKey(n) + "-meta");
      return true;
    } catch {
      return false;
    }
  }
  var slotKey = (n) => `govcon-tycoon-slot-${n}`;
  function slotInfo(n) {
    try {
      const m = localStorage.getItem(slotKey(n) + "-meta");
      if (m) return JSON.parse(m);
      const t = localStorage.getItem(slotKey(n));
      if (!t) return null;
      const d = JSON.parse(t);
      if (d.meta) localStorage.setItem(slotKey(n) + "-meta", JSON.stringify(d.meta));
      return d.meta || null;
    } catch {
      return null;
    }
  }
  function saveSlot(n) {
    try {
      syncSeed();
      const S = G.S, meta = { company: S.player.company, day: S.day, cash: S.cash, at: Date.now() };
      localStorage.removeItem(slotKey(n) + "-meta");
      localStorage.setItem(slotKey(n), JSON.stringify({ meta, state: S }));
      localStorage.setItem(slotKey(n) + "-meta", JSON.stringify(meta));
      return true;
    } catch {
      return false;
    }
  }
  function loadSlot(n) {
    try {
      const t = localStorage.getItem(slotKey(n));
      if (!t) return false;
      setState(migrate(JSON.parse(t).state));
      scheduleOnramps();
      G.S.busy = void 0;
      save();
      return true;
    } catch {
      return false;
    }
  }

  // src/ui/audio.ts
  var KEY = "govcon-sound";
  var A2 = { ctx: null, master: null, on: localStorage.getItem(KEY) !== "off", vol: 0.55, scene: "", layers: {}, noise: null };
  function ensure() {
    if (A2.ctx || !A2.on) return A2.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    A2.ctx = new AC();
    A2.master = A2.ctx.createGain();
    A2.master.gain.value = A2.vol;
    const comp2 = A2.ctx.createDynamicsCompressor();
    A2.master.connect(comp2);
    comp2.connect(A2.ctx.destination);
    const len = A2.ctx.sampleRate * 3, buf = A2.ctx.createBuffer(1, len, A2.ctx.sampleRate), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    }
    A2.noise = buf;
    return A2.ctx;
  }
  function soundOn() {
    return A2.on;
  }
  function setSound(on) {
    A2.on = on;
    localStorage.setItem(KEY, on ? "on" : "off");
    if (!on && A2.ctx) {
      A2.master.gain.setTargetAtTime(0, A2.ctx.currentTime, 0.05);
    }
    if (on) {
      ensure();
      if (A2.ctx) {
        A2.ctx.resume();
        A2.master.gain.setTargetAtTime(A2.vol, A2.ctx.currentTime, 0.05);
      }
    }
  }
  function unlockAudio() {
    if (!A2.on) return;
    ensure();
    if (A2.ctx && A2.ctx.state === "suspended") A2.ctx.resume();
  }
  function noiseSrc() {
    const s = A2.ctx.createBufferSource();
    s.buffer = A2.noise;
    s.loop = true;
    s.loopStart = Math.random();
    s.start(0, Math.random() * 2);
    return s;
  }
  function gain(v, to) {
    const g = A2.ctx.createGain();
    g.gain.value = v;
    g.connect(to || A2.master);
    return g;
  }
  function filt(type, f, q = 0.7) {
    const b = A2.ctx.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    return b;
  }
  function tone(freq, t0, dur, type = "sine", vol = 0.15, to) {
    const o = A2.ctx.createOscillator(), g = gain(0, to);
    o.type = type;
    o.frequency.value = freq;
    o.connect(g);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(8e-4, t0 + dur);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }
  function sfx(name) {
    if (!A2.on || !ensure() || A2.ctx.state !== "running") return;
    const t = A2.ctx.currentTime;
    if (name === "click") {
      tone(1800, t, 0.035, "triangle", 0.035);
    } else if (name === "good") {
      tone(784, t, 0.35, "sine", 0.09);
      tone(1175, t + 0.09, 0.45, "sine", 0.08);
    } else if (name === "win") {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.09, 0.6, "triangle", 0.08));
    } else if (name === "bad") {
      tone(330, t, 0.25, "sine", 0.09);
      tone(262, t + 0.12, 0.35, "sine", 0.08);
    } else if (name === "door") {
      const s = noiseSrc(), f = filt("lowpass", 500), g = gain(0);
      s.connect(f);
      f.connect(g);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.35, t + 0.02);
      g.gain.exponentialRampToValueAtTime(1e-3, t + 0.4);
      s.stop(t + 0.5);
      tone(140, t + 0.02, 0.18, "sine", 0.12);
    } else if (name === "bump") {
      tone(70, t, 0.3, "sine", 0.3);
      const s = noiseSrc(), f = filt("lowpass", 900), g = gain(0);
      s.connect(f);
      f.connect(g);
      g.gain.setValueAtTime(0.4, t);
      g.gain.exponentialRampToValueAtTime(1e-3, t + 0.25);
      s.stop(t + 0.3);
    } else if (name === "cash") {
      tone(2093, t, 0.12, "square", 0.025);
      tone(2637, t + 0.06, 0.25, "square", 0.022);
    } else if (name === "horn") {
      const o1 = A2.ctx.createOscillator(), o2 = A2.ctx.createOscillator(), f = filt("lowpass", 1400), g = gain(0);
      o1.type = o2.type = "sawtooth";
      o1.frequency.value = 392;
      o2.frequency.value = 494;
      o1.connect(f);
      o2.connect(f);
      f.connect(g);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.05, t + 0.02);
      g.gain.setValueAtTime(0.05, t + 0.32);
      g.gain.linearRampToValueAtTime(0, t + 0.38);
      o1.start(t);
      o2.start(t);
      o1.stop(t + 0.4);
      o2.stop(t + 0.4);
    }
  }
  var PENTA = [392, 440, 523.25, 587.33, 659.25, 783.99, 880];
  function live() {
    return A2.on && ensure() && A2.ctx.state === "running";
  }
  function mgNote(lane, perfect, step = 0) {
    if (!live()) return;
    const t = A2.ctx.currentTime, f = PENTA[(lane + step) % PENTA.length] * (step % 14 >= 7 ? 2 : 1);
    tone(f, t, perfect ? 0.5 : 0.32, "triangle", perfect ? 0.08 : 0.055);
    if (perfect) tone(f * 2, t, 0.25, "sine", 0.025);
  }
  function mgKick(accent) {
    if (!live()) return;
    const t = A2.ctx.currentTime, o = A2.ctx.createOscillator(), g = gain(0);
    o.type = "sine";
    o.frequency.setValueAtTime(accent ? 120 : 95, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    o.connect(g);
    g.gain.setValueAtTime(accent ? 0.22 : 0.13, t);
    g.gain.exponentialRampToValueAtTime(1e-3, t + 0.18);
    o.start(t);
    o.stop(t + 0.2);
  }
  function mgHat() {
    if (!live()) return;
    const t = A2.ctx.currentTime, s = noiseSrc(), f = filt("highpass", 7e3), g = gain(0);
    s.connect(f);
    f.connect(g);
    g.gain.setValueAtTime(0.06, t);
    g.gain.exponentialRampToValueAtTime(1e-3, t + 0.05);
    s.stop(t + 0.07);
  }
  function mgTick(bad) {
    if (!live()) return;
    const t = A2.ctx.currentTime;
    if (bad) tone(180, t, 0.09, "square", 0.03);
    else tone(2400 + Math.random() * 600, t, 0.025, "triangle", 0.02);
  }
  function mgThud() {
    if (!live()) return;
    const t = A2.ctx.currentTime;
    tone(60, t, 0.35, "sine", 0.28);
    tone(90, t, 0.2, "triangle", 0.08);
  }
  function bed(name, build2) {
    if (A2.layers[name]) return A2.layers[name];
    const out = gain(0);
    const L2 = { out, ...build2(out) };
    A2.layers[name] = L2;
    return L2;
  }
  function cityBed() {
    return bed("city", (out) => {
      const s = noiseSrc(), lp = filt("lowpass", 420);
      s.connect(lp);
      lp.connect(out);
      const s2 = noiseSrc(), bp = filt("bandpass", 1400, 0.4), g2 = gain(0.12, out);
      s2.connect(bp);
      bp.connect(g2);
      return { next: 0 };
    });
  }
  function officeBed() {
    return bed("office", (out) => {
      const s = noiseSrc(), lp = filt("lowpass", 220);
      s.connect(lp);
      lp.connect(gain(0.5, out));
      const v = noiseSrc(), bp = filt("bandpass", 520, 1.8), vg = gain(0, out);
      v.connect(bp);
      bp.connect(vg);
      const lfo = A2.ctx.createOscillator(), lg = A2.ctx.createGain();
      lfo.frequency.value = 0.37;
      lg.gain.value = 0.16;
      lfo.connect(lg);
      lg.connect(vg.gain);
      lfo.start();
      vg.gain.value = 0.22;
      return { next: 0 };
    });
  }
  function rainBed() {
    return bed("rain", (out) => {
      const s = noiseSrc(), hp = filt("highpass", 900), lp = filt("lowpass", 6e3);
      s.connect(hp);
      hp.connect(lp);
      lp.connect(out);
      return {};
    });
  }
  function engine() {
    return bed("engine", (out) => {
      const o = A2.ctx.createOscillator(), o2 = A2.ctx.createOscillator();
      o.type = "sawtooth";
      o2.type = "square";
      const lp = filt("lowpass", 380, 1.2), g = gain(0.5, out), g2 = gain(0.18, out);
      o.connect(lp);
      lp.connect(g);
      o2.connect(g2);
      o.start();
      o2.start();
      const sq = noiseSrc(), sbp = filt("bandpass", 2600, 6), sg = gain(0, A2.master);
      sq.connect(sbp);
      sbp.connect(sg);
      return { o, o2, lp, sg };
    });
  }
  function setLevel(L2, v, tc = 0.4) {
    if (L2) L2.out.gain.setTargetAtTime(v, A2.ctx.currentTime, tc);
  }
  function audioTick(where, info) {
    if (!A2.on || !A2.ctx || A2.ctx.state !== "running") return;
    const t = A2.ctx.currentTime, hour = info.hour ?? 12;
    const inCity = where === "city", inOffice = where === "office" || where === "agency" || where === "coffee";
    const cityVol = inCity ? hour >= 7 && hour < 20 ? 0.22 : 0.1 : where === "street" ? 0.16 : 0;
    if (cityVol || A2.layers.city) setLevel(cityBed(), cityVol);
    if (inOffice || A2.layers.office) setLevel(officeBed(), inOffice ? info.people ? Math.min(0.34, 0.08 + info.people * 0.02) : 0.06 : 0);
    if (inCity && A2.layers.city) {
      const L2 = A2.layers.city;
      if (t > L2.next) {
        L2.next = t + 6 + Math.random() * 14;
        if (hour >= 7 && hour < 22 && Math.random() < 0.45) setTimeout(() => sfx("horn"), Math.random() * 400);
      }
    }
    if (inOffice && A2.layers.office && info.people) {
      const L2 = A2.layers.office;
      if (t > L2.next) {
        L2.next = t + 0.08 + Math.random() * 0.25;
        const n = 1 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) tone(2400 + Math.random() * 1200, t + i * 0.07, 0.025, "square", 6e-3 + Math.random() * 6e-3);
      }
    }
    if (info.rain || A2.layers.rain) setLevel(rainBed(), inCity && info.rain ? 0.12 + info.rain * 0.22 : 0, 0.8);
    if (inCity && info.car) {
      const E = engine(), sp = Math.abs(info.car.v), top = info.top || 30;
      const r = sp / top, gear = Math.min(4, Math.floor(r * 4.2)), inGear = r * 4.2 - gear;
      const f = 38 + 30 * gear * 0.35 + inGear * 55 + (info.gas ? 12 : 0);
      E.o.frequency.setTargetAtTime(f, t, 0.08);
      E.o2.frequency.setTargetAtTime(f / 2, t, 0.08);
      E.lp.frequency.setTargetAtTime(260 + r * 900 + (info.gas ? 300 : 0), t, 0.1);
      setLevel(E, 0.07 + r * 0.09 + (info.gas ? 0.04 : 0), 0.15);
      E.sg.gain.setTargetAtTime(info.skid && sp > 5 ? 0.05 : 0, t, 0.05);
    } else if (A2.layers.engine) {
      setLevel(A2.layers.engine, 0, 0.2);
      A2.layers.engine.sg.gain.setTargetAtTime(0, t, 0.05);
    }
  }

  // src/ui/weather.ts
  var CLIMATE = {
    dc: { rain: [0.18, 0.18, 0.22, 0.24, 0.26, 0.22, 0.22, 0.2, 0.18, 0.18, 0.18, 0.18], snow: [0.16, 0.14, 0.05, 0, 0, 0, 0, 0, 0, 0, 0.02, 0.08], cloud: 0.25 },
    nyc: { rain: [0.2, 0.2, 0.24, 0.26, 0.26, 0.22, 0.22, 0.2, 0.2, 0.2, 0.22, 0.22], snow: [0.2, 0.18, 0.08, 0.01, 0, 0, 0, 0, 0, 0, 0.03, 0.12], cloud: 0.3 },
    la: { rain: [0.12, 0.14, 0.1, 0.04, 0.01, 0, 0, 0, 0.01, 0.03, 0.06, 0.1], snow: [], cloud: 0.12 },
    sd: { rain: [0.12, 0.14, 0.1, 0.05, 0.02, 0.01, 0, 0, 0.01, 0.03, 0.06, 0.1], snow: [], cloud: 0.2 },
    mia: { rain: [0.12, 0.1, 0.12, 0.14, 0.28, 0.45, 0.45, 0.48, 0.45, 0.3, 0.15, 0.12], snow: [], cloud: 0.2, storms: true },
    hsv: { rain: [0.25, 0.24, 0.26, 0.24, 0.24, 0.24, 0.26, 0.22, 0.18, 0.18, 0.22, 0.25], snow: [0.04, 0.03, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.02], cloud: 0.25, storms: true },
    ric: { rain: [0.2, 0.2, 0.22, 0.22, 0.24, 0.24, 0.26, 0.22, 0.18, 0.18, 0.18, 0.2], snow: [0.1, 0.08, 0.03, 0, 0, 0, 0, 0, 0, 0, 0.01, 0.05], cloud: 0.25 },
    las: { rain: [0.06, 0.06, 0.05, 0.02, 0.01, 0.01, 0.05, 0.06, 0.03, 0.02, 0.02, 0.04], snow: [], cloud: 0.08 },
    sea: { rain: [0.55, 0.5, 0.5, 0.42, 0.32, 0.25, 0.1, 0.12, 0.22, 0.4, 0.55, 0.55], snow: [0.06, 0.04, 0.02, 0, 0, 0, 0, 0, 0, 0, 0.02, 0.05], cloud: 0.4 },
    cle: { rain: [0.22, 0.2, 0.26, 0.3, 0.3, 0.26, 0.26, 0.24, 0.24, 0.26, 0.28, 0.26], snow: [0.32, 0.28, 0.16, 0.04, 0, 0, 0, 0, 0, 0, 0.1, 0.26], cloud: 0.4 }
  };
  var LABEL = { clear: "Clear", cloudy: "Overcast", rain: "Rain", storm: "Thunderstorm", snow: "Snow" };
  function h012(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }
  function weatherFor(day2, city = "dc", hour = 12) {
    const c = CLIMATE[city] || CLIMATE.dc, m = gameDate(day2).getMonth();
    const seed = day2 * 31 + (city.charCodeAt(0) + city.charCodeAt(city.length - 1) * 7);
    const r = h012(seed), half = hour < 13 ? 0 : 1, r2 = h012(seed * 3 + half);
    const snow = c.snow[m] || 0, rain = c.rain[m] || 0;
    const wetNow = r2 < 0.7;
    if (r < snow) return { kind: wetNow ? "snow" : "cloudy", amt: 0.4 + h012(seed + 5) * 0.6 };
    if (r < snow + rain) {
      const storm = c.storms && m >= 4 && m <= 8 && h012(seed + 9) < 0.4;
      return { kind: wetNow ? storm ? "storm" : "rain" : "cloudy", amt: 0.35 + h012(seed + 5) * 0.65 };
    }
    if (r < snow + rain + c.cloud) return { kind: "cloudy", amt: 0.6 };
    return { kind: "clear", amt: 0 };
  }
  function weatherLabel(w) {
    return w.kind === "rain" && w.amt < 0.55 ? "Light rain" : w.kind === "snow" && w.amt < 0.55 ? "Light snow" : LABEL[w.kind];
  }
  function currentWeather() {
    const S = G.S;
    return S ? weatherFor(S.day, S.city || "dc", S.hour) : { kind: "clear", amt: 0 };
  }
  var P = { list: [], kind: "", flash: 0, nextBolt: 0 };
  function drawWeather(ctx, cw, ch, dt, vx = 0, vy = 0) {
    const w = currentWeather();
    if (w.kind === "clear") {
      P.list.length = 0;
      return w;
    }
    if (w.kind === "cloudy") {
      ctx.fillStyle = "rgba(96,108,124,0.16)";
      ctx.fillRect(0, 0, cw, ch);
    }
    if (w.kind === "rain" || w.kind === "storm") {
      ctx.fillStyle = `rgba(40,56,80,${0.16 + w.amt * 0.14})`;
      ctx.fillRect(0, 0, cw, ch);
    }
    if (w.kind === "snow") {
      ctx.fillStyle = `rgba(225,232,242,${0.08 + w.amt * 0.1})`;
      ctx.fillRect(0, 0, cw, ch);
    }
    if (w.kind === "cloudy") return w;
    const want = Math.round((w.kind === "snow" ? 520 : 420) * w.amt * (cw * ch) / (1360 * 860));
    if (P.kind !== w.kind) {
      P.list.length = 0;
      P.kind = w.kind;
    }
    while (P.list.length < want) P.list.push({ x: Math.random() * cw, y: Math.random() * ch, z: 0.4 + Math.random() * 0.6, ph: Math.random() * 6.28 });
    if (P.list.length > want) P.list.length = want;
    ctx.save();
    if (w.kind === "snow") {
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      for (const p of P.list) {
        p.ph += dt * 1.3;
        p.y += (28 + 40 * p.z) * dt - vy * p.z;
        p.x += Math.sin(p.ph) * 14 * dt - vx * p.z + 6 * dt;
        if (p.y > ch + 4) {
          p.y = -4;
          p.x = Math.random() * cw;
        }
        if (p.y < -6) p.y = ch + 2;
        if (p.x > cw + 4) p.x = -4;
        if (p.x < -6) p.x = cw + 2;
        ctx.globalAlpha = 0.5 + p.z * 0.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1 + p.z * 2.2, 0, 6.29);
        ctx.fill();
      }
    } else {
      ctx.strokeStyle = "rgba(200,215,235,0.55)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const p of P.list) {
        const sp = 700 + 500 * p.z;
        p.y += sp * dt - vy * p.z;
        p.x += -sp * 0.18 * dt - vx * p.z;
        if (p.y > ch + 20) {
          p.y = -20;
          p.x = Math.random() * (cw + 100);
        }
        if (p.y < -30) p.y = ch;
        if (p.x < -20) p.x = cw + 10;
        if (p.x > cw + 30) p.x = -10;
        const L2 = 10 + 12 * p.z;
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + L2 * 0.18, p.y - L2);
      }
      ctx.stroke();
      if (w.kind === "storm") {
        P.nextBolt -= dt;
        if (P.nextBolt <= 0) {
          P.nextBolt = 6 + Math.random() * 14;
          P.flash = 1;
        }
        if (P.flash > 0) {
          ctx.globalAlpha = P.flash * 0.5;
          ctx.fillStyle = "#eef2ff";
          ctx.fillRect(0, 0, cw, ch);
          P.flash = Math.max(0, P.flash - dt * 4);
        }
      }
    }
    ctx.restore();
    return w;
  }

  // src/ui/hooks.ts
  var UI = { afterAction() {
  }, setMode() {
  }, confirmSleep() {
  }, showDialog() {
  } };

  // src/ui/sprites.ts
  var META = { w: 176, h: 344, anchor: 304, ppm: 156, perDir: 8, pw: 300, ph: 600, panchor: 572, px: 176 * 16 };
  var ROOT = "assets/people/";
  var REF = 196;
  var raw = /* @__PURE__ */ new Map();
  var comp = /* @__PURE__ */ new Map();
  var tops = /* @__PURE__ */ new Map();
  var waiters = /* @__PURE__ */ new Set();
  function onSpritesReady(fn) {
    waiters.add(fn);
  }
  function hex(h2) {
    h2 = String(h2 || "#888").replace("#", "");
    if (h2.length === 3) h2 = h2.split("").map((c) => c + c).join("");
    return [parseInt(h2.slice(0, 2), 16), parseInt(h2.slice(2, 4), 16), parseInt(h2.slice(4, 6), 16)];
  }
  var mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  var normLook = (l) => l && l.v === 3 ? l : upgradeLook(l, l ? hashLook(l) : 0.5);
  function hashLook(l) {
    const s = JSON.stringify(l);
    let h2 = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h2 ^= s.charCodeAt(i);
      h2 = Math.imul(h2, 16777619);
    }
    return (h2 >>> 0) % 1e5 / 1e5;
  }
  function load2(file) {
    if (raw.has(file)) return raw.get(file);
    raw.set(file, "loading");
    const img3 = new Image();
    img3.onload = () => {
      const c = document.createElement("canvas");
      c.width = img3.width;
      c.height = img3.height;
      const x = c.getContext("2d", { willReadFrequently: true });
      x.drawImage(img3, 0, 0);
      raw.set(file, x.getImageData(0, 0, img3.width, img3.height));
      const fns = [...waiters];
      waiters.clear();
      fns.forEach((f) => f());
    };
    img3.onerror = () => {
      raw.set(file, "missing");
    };
    img3.src = ROOT + file;
    return "loading";
  }
  var files = (L2) => [`${L2.body}__o_${L2.outfit}.webp`, L2.hair && L2.hair !== "none" ? `${L2.body}__h_${L2.hair}.webp` : null];
  var keyOf = (L2) => [L2.body, L2.outfit, L2.hair, L2.skin, L2.hairColor, L2.eye, L2.shoe, ...L2.oc || []].join("|");
  function lutFor(L2) {
    const skin = hex(L2.skin), hair = hex(L2.hairColor);
    const P4 = [];
    P4[1] = skin;
    P4[2] = mix(hair, [20, 16, 14], 0.25);
    P4[3] = hex(L2.eye || "#4a3a2a");
    (L2.oc || []).forEach((c, i) => P4[5 + i] = hex(c));
    P4[6] || (P4[6] = P4[5]);
    P4[7] || (P4[7] = P4[6]);
    P4[8] = hex(L2.shoe || "#1b1b1d");
    P4[9] = hair;
    for (let i = 0; i < 13; i++) P4[i] || (P4[i] = [128, 128, 128]);
    return P4;
  }
  function compose(L2) {
    const key = keyOf(L2);
    const hit = comp.get(key);
    if (hit) return hit;
    const [fb, fh] = files(L2);
    const b = load2(fb), h2 = fh ? load2(fh) : null;
    if (typeof b === "string" || h2 && typeof h2 === "string" && h2 !== "missing") return null;
    const W3 = b.width, H = b.height, out = new ImageData(W3, H), d = out.data, P4 = lutFor(L2);
    const paint = (src) => {
      const s = src.data;
      for (let i = 0; i < s.length; i += 4) {
        const a = s[i + 3];
        if (!a) continue;
        const col = P4[Math.round(s[i + 1] / 20)] || P4[0], k = s[i] / REF;
        const r = Math.min(255, col[0] * k), g = Math.min(255, col[1] * k), bl = Math.min(255, col[2] * k);
        if (a === 255 || !d[i + 3]) {
          d[i] = r;
          d[i + 1] = g;
          d[i + 2] = bl;
          d[i + 3] = a;
        } else {
          const t = a / 255;
          d[i] = d[i] * (1 - t) + r * t;
          d[i + 1] = d[i + 1] * (1 - t) + g * t;
          d[i + 2] = d[i + 2] * (1 - t) + bl * t;
          d[i + 3] = Math.max(d[i + 3], a);
        }
      }
    };
    paint(b);
    if (h2 && typeof h2 !== "string" && h2.width === W3) paint(h2);
    const c = document.createElement("canvas");
    c.width = W3;
    c.height = H;
    c.getContext("2d").putImageData(out, 0, 0);
    let top = 40;
    outer: for (let y = 0; y < META.ph; y++) for (let x = META.px; x < META.px + META.pw; x += 2) if (d[(y * W3 + x) * 4 + 3] > 40) {
      top = y;
      break outer;
    }
    tops.set(key, top);
    if (comp.size > 90) comp.delete(comp.keys().next().value);
    comp.set(key, c);
    return c;
  }
  function drawChar(ctx, look, dir, frame, x, y, scale, breathe = 0) {
    const L2 = normLook(look), sheet = compose(L2);
    const s = scale, w = META.w, h2 = META.h, ht = L2.ht || 1, wide = L2.body.endsWith("large") ? 1.08 : L2.body.endsWith("heavy") ? 1.04 : 1;
    ctx.save();
    ctx.fillStyle = "rgba(20,24,32,0.22)";
    ctx.beginPath();
    ctx.ellipse(x, y, 26 * s * wide, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (!sheet) return false;
    const flip = dir === "sw" || dir === "nw", row2 = dir === "ne" || dir === "nw" ? 1 : 0;
    const sx = (row2 * META.perDir + Math.min(7, frame)) * w;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(flip ? -1 : 1, 1);
    const sxs = s * (1 + (ht - 1) * 0.35), sys = s * ht * (1 + breathe * 0.011);
    ctx.drawImage(sheet, sx, 0, w, h2, -w / 2 * sxs, -META.anchor * sys, w * sxs, h2 * sys);
    ctx.restore();
    return true;
  }
  function portrait(cv, look, opts = {}) {
    if (!cv) return;
    const L2 = normLook(look);
    const ctx = cv.getContext("2d"), W3 = cv.width, H = cv.height;
    const sheet = compose(L2);
    ctx.clearRect(0, 0, W3, H);
    if (opts.bg) {
      ctx.fillStyle = opts.bg;
      ctx.fillRect(0, 0, W3, H);
    }
    if (!sheet) {
      if (raw.get(files(L2)[0]) !== "missing") onSpritesReady(() => {
        if (cv.isConnected) portrait(cv, look, opts);
      });
      return;
    }
    const top = tops.get(keyOf(L2)) || 40;
    if (opts.full) {
      const ht = L2.ht || 1, span = META.panchor - 30;
      const s = Math.min(W3 / META.pw, (H - 24) / (span * 1.1));
      const dw = META.pw * s * (1 + (ht - 1) * 0.35), foot = H - 22;
      ctx.save();
      ctx.fillStyle = "rgba(20,24,32,0.18)";
      ctx.beginPath();
      ctx.ellipse(W3 / 2, foot + 4, 90 * s, 18 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.drawImage(sheet, META.px, 0, META.pw, META.ph, (W3 - dw) / 2, foot - META.panchor * s * ht, dw, META.ph * s * ht);
      return;
    }
    const cw = 150, ch = cw * (H / W3), cx = META.px + (META.pw - cw) / 2, cy = Math.max(0, top - 14);
    ctx.drawImage(sheet, cx, cy, cw, ch, 0, 0, W3, H);
  }
  function preload(looks) {
    looks.forEach((l) => {
      if (!l) return;
      const L2 = normLook(l);
      files(L2).forEach((f) => f && load2(f));
    });
  }

  // src/ui/officelife.ts
  var CELL = 0.25;
  var LOUNGE_KINDS = { coffee_bar: 1, sofa: 0.8, water_cooler: 0.6, printer: 0.5, conf_table: 0.4, whiteboard: 0.3 };
  function inRect(x, y, r, pad = 0) {
    return x >= r[0] - pad && x <= r[2] + pad && y >= r[1] - pad && y <= r[3] + pad;
  }
  function buildGrid(d) {
    const gw = Math.ceil(d.w / CELL), gh = Math.ceil(d.d / CELL);
    const g = new Uint8Array(gw * gh);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const x = (i + 0.5) * CELL, y = (j + 0.5) * CELL;
      let bad = x < 0.3 || y < 0.3 || x > d.w - 0.3 || y > d.d - 0.3;
      if (!bad) {
        for (const b of d.blocks) if (inRect(x, y, b, 0.15)) {
          bad = true;
          break;
        }
      }
      if (!bad) {
        for (const p of d.props) if (p.solid && inRect(x, y, p.foot, 0.15)) {
          bad = true;
          break;
        }
      }
      g[j * gw + i] = bad ? 1 : 0;
    }
    return { g, gw, gh };
  }
  var cellOf = (v) => Math.floor(v / CELL);
  var free = (G8, i, j) => i >= 0 && j >= 0 && i < G8.gw && j < G8.gh && !G8.g[j * G8.gw + i];
  function nearestFree(G8, x, y) {
    const ci = cellOf(x), cj = cellOf(y);
    if (free(G8, ci, cj)) return [ci, cj];
    for (let r = 1; r < 8; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
      if (free(G8, ci + di, cj + dj)) return [ci + di, cj + dj];
    }
    return null;
  }
  function los(G8, a, b) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (CELL / 2));
    for (let k = 1; k < n; k++) {
      const t = k / n;
      if (!free(G8, cellOf(a.x + (b.x - a.x) * t), cellOf(a.y + (b.y - a.y) * t))) return false;
    }
    return true;
  }
  function findPath(G8, sx, sy, tx, ty) {
    const s = nearestFree(G8, sx, sy), t = nearestFree(G8, tx, ty);
    if (!s || !t) return null;
    const N = G8.gw * G8.gh, si = s[1] * G8.gw + s[0], ti = t[1] * G8.gw + t[0];
    const gs = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), done = new Uint8Array(N);
    const open = [si];
    gs[si] = 0;
    const h2 = (k) => Math.hypot(k % G8.gw - t[0], Math.floor(k / G8.gw) - t[1]);
    let found = false, guard = 0;
    while (open.length && guard++ < 6e3) {
      let bi = 0, bf = Infinity;
      for (let q = 0; q < open.length; q++) {
        const f = gs[open[q]] + h2(open[q]);
        if (f < bf) {
          bf = f;
          bi = q;
        }
      }
      const cur2 = open.splice(bi, 1)[0];
      if (cur2 === ti) {
        found = true;
        break;
      }
      done[cur2] = 1;
      const ci = cur2 % G8.gw, cj = Math.floor(cur2 / G8.gw);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = ci + di, nj = cj + dj;
        if (!free(G8, ni, nj)) continue;
        if (di && dj && (!free(G8, ci + di, cj) || !free(G8, ci, cj + dj))) continue;
        const nk = nj * G8.gw + ni;
        if (done[nk]) continue;
        const ng = gs[cur2] + (di && dj ? 1.414 : 1);
        if (ng < gs[nk]) {
          gs[nk] = ng;
          from[nk] = cur2;
          if (!open.includes(nk)) open.push(nk);
        }
      }
    }
    if (!found) return null;
    const cells = [];
    for (let k = ti; k !== -1; k = from[k]) cells.push({ x: (k % G8.gw + 0.5) * CELL, y: (Math.floor(k / G8.gw) + 0.5) * CELL });
    cells.reverse();
    const pts = [{ x: sx, y: sy }, ...cells, { x: tx, y: ty }];
    const out = [pts[0]];
    let a = 0;
    while (a < pts.length - 1) {
      let b = pts.length - 1;
      while (b > a + 1 && !los(G8, pts[a], pts[b])) b--;
      out.push(pts[b]);
      a = b;
    }
    return out;
  }
  function loungeSpots(d, G8) {
    const spots = [];
    for (const p of d.props) {
      const w = LOUNGE_KINDS[p.kind];
      if (!w) continue;
      const f = p.foot, cx = (f[0] + f[2]) / 2, cy = (f[1] + f[3]) / 2;
      const cands = [[cx, f[1] - 0.45], [cx, f[3] + 0.45], [f[0] - 0.45, cy], [f[2] + 0.45, cy], [cx - 0.6, f[1] - 0.45], [cx + 0.6, f[1] - 0.45]];
      for (const [x, y] of cands) if (free(G8, cellOf(x), cellOf(y))) spots.push({ x, y, kind: p.kind, fx: cx, fy: cy, w });
    }
    return spots.sort((a, b) => b.w - a.w);
  }
  function dirOf(vx, vy) {
    return Math.abs(vx) >= Math.abs(vy) ? vx > 0 ? "se" : "nw" : vy > 0 ? "ne" : "sw";
  }
  var ACTIVITIES = {
    typing: { w: 5 },
    call: { w: 2 },
    think: { w: 1.5 },
    coffee: { w: 1 },
    idea: { w: 0.6 }
  };
  function pickActivity(seed) {
    let tot = 0;
    for (const k in ACTIVITIES) tot += ACTIVITIES[k].w;
    let r = seed * tot;
    for (const k in ACTIVITIES) {
      r -= ACTIVITIES[k].w;
      if (r <= 0) return k;
    }
    return "typing";
  }
  function initOfficeLife(sc) {
    const d = sc.d;
    if (!d.spots || !d.spots.seats) return;
    sc.grid = buildGrid(d);
    sc.lounge = loungeSpots(d, sc.grid);
    sc.loungeUsed = /* @__PURE__ */ new Set();
    for (const n of sc.npcs) {
      if (!n.office) continue;
      n.state = n.sit ? "seat" : "lounge";
      n.timer = 6 + Math.random() * 40;
      n.act = pickActivity(Math.random());
      n.actT = 4 + Math.random() * 10;
      if (!n.sit) claimLounge(sc, n, true);
    }
  }
  function claimLounge(sc, n, place) {
    const opts = sc.lounge.filter((s2, i) => !sc.loungeUsed.has(i));
    if (!opts.length) return false;
    const pickI = sc.lounge.indexOf(opts[Math.floor(Math.random() * Math.min(opts.length, 4))]);
    sc.loungeUsed.add(pickI);
    n.loungeI = pickI;
    const s = sc.lounge[pickI];
    if (place) {
      n.x = s.x;
      n.y = s.y;
      n.dir = dirOf(s.fx - s.x, s.fy - s.y);
    }
    return s;
  }
  function releaseLounge(sc, n) {
    if (n.loungeI != null) sc.loungeUsed.delete(n.loungeI);
    n.loungeI = null;
  }
  var QUIPS_ALL = [
    "Who moved my CAC reader?",
    "Someone replied-all to the whole agency. Again.",
    "SharePoint is down. SharePoint is always down.",
    "Is it LPTA or best value? Asking for a friend.",
    "Mandatory fun is at 3. Attendance is mandatory.",
    "Timesheets are due by noon, people.",
    "Shutdown betting pool is open.",
    "This RFP has 47 amendments.",
    "I clicked the phishing test on purpose. For science.",
    "Who brought donuts? Is there a win?",
    'The CO said "soon." That was in March.',
    "My badge stopped working. Again.",
    "Can we take this offline?",
    "Per my last email...",
    "The coffee machine needs a CPARS.",
    "Let's circle back after the CR."
  ];
  var QUIPS_FN = {
    swe: ["It works on my machine.", "Who approved a Java 6 baseline?", "The ATO takes how long?", "Deploying on a Friday. Pray for me."],
    cyber: ["Please stop plugging in found USB sticks.", "Zero trust. Including you, Kevin.", "Another STIG. Living the dream."],
    data: ["The dashboard is green, so it must be fine.", 'Who named this column "final_FINAL_v3"?', "I made a pivot table. Hold your applause."],
    itops: ["Have you tried turning it off and on?", "The printer is possessed.", "Your password expired. All of them did."],
    pm: ["Let's add it to the risk register.", "Who owns this action item? Not me.", "This meeting could have been an email."],
    ba: ['The requirement is "make it better."', "Fourteen stakeholders, fourteen opinions."],
    bd: ["I had coffee with a CO. Basically a sole source.", "That RFP is wired. For us, obviously.", "Golf counts as capture, right?"],
    prop: ["Section L says 10-point font. Section M says 11.", "We are three lines over. Shrink the margins.", "Compliance matrix is my love language.", "Pink team is in an hour. Nothing is pink."],
    mkt: ['Can we say "synergy" in the cap statement?', "New booth banner just dropped."],
    contracts: ["FAR 52-something says no.", "Who signed this NDA in crayon?", "Mods. So many mods."],
    fin: ["Indirect rates are not a feeling.", "DCAA is coming. Act natural.", "Who expensed a jet ski?"],
    legal: ["Technically, it depends.", "Do not put that in writing."],
    hr: ["Please stop microwaving fish.", "Open enrollment closes Friday!", "That is a conversation for HR. I am HR."],
    recruit: ["TS/SCI with a full-scope poly? Let me summon one.", "Three offers out, three counteroffers back."],
    fso: ["Phones go in the lockbox.", "Who propped the SCIF door open?!"],
    admin: ["Who keeps taking the good stapler?", "The fridge gets cleaned Friday. Everything goes."]
  };
  function pickQuip(n) {
    const own = QUIPS_FN[n.fn] || [];
    const L2 = own.length && Math.random() < 0.55 ? own : QUIPS_ALL;
    return L2[Math.floor(Math.random() * L2.length)];
  }
  function tickOfficeLife(sc, dt, hour) {
    if (!sc.grid) return;
    for (const n of sc.npcs) {
      if (!n.office) continue;
      n.t += dt;
      if (n.quipT > 0) n.quipT -= dt;
      else if (!n.walking && Math.random() < dt * (n.state === "lounge" ? 0.05 : 8e-3) && !sc.npcs.some((o) => o !== n && o.quipT > 0 && Math.hypot(o.x - n.x, o.y - n.y) < 3)) {
        n.quip = pickQuip(n);
        n.quipT = 4.5;
      }
      if (n.state === "seat") {
        n.actT -= dt;
        if (n.actT <= 0) {
          n.act = pickActivity(Math.random());
          n.actT = 5 + Math.random() * 12;
        }
        n.timer -= dt;
        const lunch = hour >= 12 && hour < 13;
        if (n.timer <= 0) {
          n.timer = 25 + Math.random() * 60;
          if (Math.random() < (lunch ? 0.5 : 0.22)) {
            const s = claimLounge(sc, n, false);
            const path = s && findPath(sc.grid, n.x, n.y, s.x, s.y);
            if (path) {
              n.path = path;
              n.pi = 1;
              n.state = "walk";
              n.sit = false;
              n.next = "lounge";
              n.walking = true;
            } else releaseLounge(sc, n);
          }
        }
      } else if (n.state === "walk") {
        const p = n.path[n.pi];
        const dx = p.x - n.x, dy = p.y - n.y, dist = Math.hypot(dx, dy), sp = 1.25 * dt;
        if (dist <= sp) {
          n.x = p.x;
          n.y = p.y;
          n.pi++;
          if (n.pi >= n.path.length) arrive(sc, n);
        } else {
          n.x += dx / dist * sp;
          n.y += dy / dist * sp;
          n.dir = dirOf(dx, dy);
        }
        n.moving = n.state === "walk";
      } else if (n.state === "lounge") {
        n.moving = false;
        n.timer -= dt;
        if (n.timer <= 0 && n.seat) {
          releaseLounge(sc, n);
          const path = findPath(sc.grid, n.x, n.y, n.seat.x, n.seat.y);
          if (path) {
            n.path = path;
            n.pi = 1;
            n.state = "walk";
            n.next = "seat";
            n.walking = true;
          } else {
            n.x = n.seat.x;
            n.y = n.seat.y;
            n.state = "seat";
            n.sit = true;
            n.dir = n.seat.face || "se";
          }
        } else if (n.timer <= 0) n.timer = 20 + Math.random() * 30;
      }
    }
  }
  function arrive(sc, n) {
    n.walking = false;
    n.moving = false;
    n.path = null;
    if (n.next === "lounge") {
      const s = sc.lounge[n.loungeI];
      n.state = "lounge";
      n.timer = 10 + Math.random() * 18;
      if (s) n.dir = dirOf(s.fx - s.x, s.fy - s.y);
      n.act = Math.random() < 0.6 ? "coffee" : "chat";
    } else {
      n.state = "seat";
      n.sit = true;
      n.dir = n.seat.face || "se";
      n.timer = 30 + Math.random() * 60;
      n.act = pickActivity(Math.random());
      n.actT = 6 + Math.random() * 10;
    }
  }
  function drawActivity(ctx, n, x, y, t) {
    if (!n.office) return;
    if (n.quipT > 0 && n.quip) {
      ctx.save();
      ctx.font = '600 12px "Public Sans", sans-serif';
      const tw = Math.min(220, ctx.measureText(n.quip).width), w2 = tw + 18, h3 = 24, bx2 = x + 10, by2 = y - 24, a2 = Math.min(1, n.quipT / 0.4, (4.5 - n.quipT) / 0.2);
      ctx.globalAlpha = Math.max(0, a2);
      ctx.fillStyle = "rgba(255,255,255,0.97)";
      ctx.strokeStyle = "rgba(19,40,74,0.3)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bx2 - w2 / 2, by2 - h3 / 2, w2, h3, 12);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx2 - 10, by2 + h3 / 2 - 1);
      ctx.lineTo(bx2 - 16, by2 + h3 / 2 + 7);
      ctx.lineTo(bx2 - 3, by2 + h3 / 2 - 1);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#13284a";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(n.quip, bx2, by2 + 1, 220);
      ctx.restore();
      return;
    }
    if (n.walking) return;
    const vis = n.state === "lounge" || (Math.sin(n.t * 0.5 + (n.x * 7 + n.y * 3)) + 1) / 2 > 0.62;
    if (!vis) return;
    const a = n.act || "typing";
    ctx.save();
    const bx = x + 16, by = y - 10, w = 34, h2 = 20;
    ctx.fillStyle = "rgba(255,255,255,0.94)";
    ctx.strokeStyle = "rgba(19,40,74,0.25)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx - w / 2, by - h2 / 2, w, h2, 10);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx - 8, by + h2 / 2 - 1);
    ctx.lineTo(bx - 13, by + h2 / 2 + 6);
    ctx.lineTo(bx - 2, by + h2 / 2 - 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#1d3557";
    ctx.strokeStyle = "#1d3557";
    ctx.lineWidth = 1.8;
    ctx.lineCap = "round";
    if (a === "typing" || a === "chat") {
      for (let k = 0; k < 3; k++) {
        const ph = (t * 3 - k * 0.35) % 1.2;
        const up = ph < 0.4 ? Math.sin(ph / 0.4 * Math.PI) * 3 : 0;
        ctx.beginPath();
        ctx.arc(bx - 8 + k * 8, by - up, 2.3, 0, 7);
        ctx.fill();
      }
    } else if (a === "call") {
      ctx.beginPath();
      ctx.moveTo(bx - 6, by - 4);
      ctx.quadraticCurveTo(bx - 7, by + 5, bx + 2, by + 6);
      ctx.stroke();
      const r = 4 + t * 2 % 1 * 4;
      ctx.globalAlpha = 1 - t * 2 % 1;
      ctx.beginPath();
      ctx.arc(bx + 2, by - 2, r, -1.2, 0.2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (a === "think") {
      ctx.font = '700 13px "Public Sans", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("?", bx, by + 5);
    } else if (a === "idea") {
      ctx.fillStyle = "#e0a526";
      ctx.beginPath();
      ctx.arc(bx, by - 2, 5, 0, 7);
      ctx.fill();
      ctx.fillRect(bx - 2.5, by + 3, 5, 3);
    } else if (a === "coffee") {
      ctx.strokeRect(bx - 6, by - 4, 9, 9);
      ctx.beginPath();
      ctx.arc(bx + 4, by + 0.5, 3, -1.4, 1.4);
      ctx.stroke();
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.moveTo(bx - 3, by - 6);
      ctx.quadraticCurveTo(bx - 1 + Math.sin(t * 3) * 2, by - 9, bx - 2, by - 12);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  // src/ui/city.ts
  var { G: G2, CAR_MODELS: CAR_MODELS2, CAR_COLORS: CAR_COLORS2, BUYERS: BUYERS2, AGENCIES: AGENCIES2 } = api_exports;
  var BLOCKS2;
  var MEGAS2;
  var PLACES2;
  var GRID2;
  var MAP2;
  var RIVER2;
  var CUR = null;
  function useCity(id) {
    const c = cityOf(id);
    if (CUR === c && C.places) return c;
    CUR = c;
    ({ blocks: BLOCKS2, megas: MEGAS2, places: PLACES2, grid: GRID2, map: MAP2, river: RIVER2 } = c);
    C.chunks.clear();
    C.ai = [];
    C.peds = [];
    if (C.meta) build();
    return c;
  }
  var ROOT2 = "assets/city/";
  var C = { meta: null, imgs: /* @__PURE__ */ new Map(), cars: /* @__PURE__ */ new Map(), chunks: /* @__PURE__ */ new Map(), zoom: 0.4, keys: {}, t: 0 };
  var CITY = C;
  var S2 = Math.SQRT1_2;
  var KX = S2;
  var KY = 0.35355;
  var KZ = 0.866;
  var PPM = 20;
  var P2 = (x, y, z = 0) => [(x + y) * KX * PPM, (x - y) * KY * PPM - z * KZ * PPM];
  var hash2 = (n) => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  async function loadCity() {
    if (C.meta) return C.meta;
    try {
      C.meta = await (await fetch(ROOT2 + "city.json")).json();
    } catch {
      C.meta = { ppm: 20, buildings: {}, cars: {} };
    }
    PPM = C.meta.ppm || 20;
    useCity(G2.S?.city);
    if (!C.places) build();
    return C.meta;
  }
  function img(name) {
    let im = C.imgs.get(name);
    if (!im) {
      im = new Image();
      im.src = ROOT2 + name + ".webp";
      C.imgs.set(name, im);
    }
    return im.complete && im.naturalWidth ? im : null;
  }
  var bx0 = (i) => 18 + i * GRID2.pitch;
  var by0 = (j) => 18 + j * GRID2.pitch;
  var node = (i, j) => [i * GRID2.pitch + 9, j * GRID2.pitch + 9];
  function megaRect(m) {
    return [bx0(m.i0), by0(m.j0), bx0(m.i1) + 72, by0(m.j1) + 72];
  }
  function lotRect(b, k) {
    const x0 = bx0(b.i), y0 = by0(b.j);
    if (k < 0) return [x0, y0, x0 + 72, y0 + 72];
    if (b.wide) return [x0, y0 + k * 36, x0 + 72, y0 + k * 36 + 36];
    return [x0 + (k & 1) * 36, y0 + (k >> 1) * 36, x0 + (k & 1) * 36 + 36, y0 + (k >> 1) * 36 + 36];
  }
  var blockAt = (i, j) => BLOCKS2.find((b) => b.i === i && b.j === j);
  var inR = (x, y, r, pad = 0) => x >= r[0] - pad && x <= r[2] + pad && y >= r[1] - pad && y <= r[3] + pad;
  function build() {
    const wet = (i, j) => i < 0 || j < 0 || i >= GRID2.cols || j >= GRID2.rows || blockAt(i, j)?.kind === "water";
    C.water = [];
    for (const b of BLOCKS2) if (b.kind === "water") {
      const r = lotRect(b, -1), ext = (i, j) => wet(i, j) ? i < 0 || j < 0 || i >= GRID2.cols || j >= GRID2.rows ? 80 : 18 : 0;
      C.water.push([r[0] - ext(b.i - 1, b.j), r[1] - ext(b.i, b.j - 1), r[2] + ext(b.i + 1, b.j), r[3] + ext(b.i, b.j + 1)]);
    }
    for (let i = 0; i <= GRID2.cols; i++) for (let j = 0; j <= GRID2.rows; j++) if (wet(i - 1, j - 1) && wet(i, j - 1) && wet(i - 1, j) && wet(i, j) && [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]].some(([a, b]) => blockAt(a, b)?.kind === "water")) {
      const [x, y] = node(i, j);
      C.water.push([x - 10, y - 10, x + 10, y + 10]);
    }
    const edges = /* @__PURE__ */ new Map(), adj = /* @__PURE__ */ new Map();
    const key = (a, b) => a + "|" + b;
    const blocked = (x, y) => MEGAS2.some((m) => inR(x, y, megaRect(m), -1));
    for (let i = 0; i <= GRID2.cols; i++) for (let j = 0; j <= GRID2.rows; j++) {
      const [x, y] = node(i, j);
      const tryEdge = (i2, j2) => {
        if (i2 > GRID2.cols || j2 > GRID2.rows) return;
        const [x2, y2] = node(i2, j2), mx = (x + x2) / 2, my = (y + y2) / 2;
        if (blocked(mx, my)) return;
        const river = mx > RIVER2.x0 && mx < RIVER2.x1;
        if (river && (j2 !== j || !RIVER2.bridges.includes(j))) return;
        if ([x, x2].some((xx) => xx > RIVER2.x0 && xx < RIVER2.x1) && !river) return;
        if (!(river && RIVER2.bridges.includes(j)) && C.water.some((r) => inR(mx, my, r, -0.5))) return;
        const a = i + "," + j, b = i2 + "," + j2;
        edges.set(key(a, b), { a, b, x, y, x2, y2, bridge: river });
        (adj.get(a) || adj.set(a, []).get(a)).push(b);
        (adj.get(b) || adj.set(b, []).get(b)).push(a);
      };
      tryEdge(i + 1, j);
      tryEdge(i, j + 1);
    }
    C.edges = [...edges.values()];
    C.adj = adj;
    const solids = [], sprites = [];
    const addB = (model, r, inset = 2) => {
      const cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2;
      sprites.push({ model, x: cx, y: cy, foot: [r[0] + inset, r[1] + inset, r[2] - inset, r[3] - inset] });
      solids.push([r[0] + inset + 1, r[1] + inset + 1, r[2] - inset - 1, r[3] - inset - 1]);
    };
    const TREES = CUR && CUR.trees || ["tree_a", "tree_b", "tree_c"];
    const addTree = (x, y, n) => sprites.push({ model: TREES[Math.abs(n) % TREES.length], x, y, foot: [x - 1, y - 1, x + 1, y + 1], tree: true });
    for (const b of BLOCKS2) {
      if (b.kind === "water") continue;
      if (b.kind === "beach") {
        if (b.monument) {
          const r2 = lotRect(b, -1);
          addB(b.monument, [r2[0] + 18, r2[1] + 4, r2[2] - 18, r2[3] - 4], 2);
        }
        continue;
      }
      if (b.kind === "park") {
        const n = b.trees || 8, r2 = lotRect(b, -1);
        for (let t = 0; t < n; t++) {
          if (b.monument) {
            const h12 = hash2(b.i * 97 + b.j * 13 + t), h22 = hash2(b.i * 31 + b.j * 71 + t * 7), x2 = r2[0] + 6 + h12 * 60, y2 = r2[1] + 6 + h22 * 60;
            if (Math.hypot(x2 - r2[0] - 36, y2 - r2[1] - 36) < 24) continue;
          }
          const h1 = hash2(b.i * 97 + b.j * 13 + t), h2 = hash2(b.i * 31 + b.j * 71 + t * 7);
          const x = r2[0] + 6 + h1 * 60, y = r2[1] + 6 + h2 * 60;
          if (Math.abs(x - (r2[0] + 36)) < 5 || Math.abs(y - (r2[1] + 36)) < 5) continue;
          if (b.name === "The Monument" && Math.hypot(x - r2[0] - 36, y - r2[1] - 36) < 24) continue;
          if (b.name === "Potomac Links" && b.j === 3 && Math.hypot(x - r2[0] - 36, y - r2[1] - 36) < 22) continue;
          addTree(x, y, t);
        }
        if (b.name === "The Monument") addB("obelisk", [r2[0] + 16, r2[1] + 16, r2[2] - 16, r2[3] - 16], 12);
        if (b.monument) addB(b.monument, [r2[0] + 18, r2[1] + 18, r2[2] - 18, r2[3] - 18], 4);
        if (b.name === "Potomac Links" && b.j === 3) addB("clubhouse", [r2[0] + 18, r2[1] + 18, r2[2] - 18, r2[3] - 18], 2);
        continue;
      }
      (b.lots || []).forEach((m, k) => {
        const r2 = lotRect(b, k);
        if (!m) {
          for (let t = 0; t < 3; t++) addTree(r2[0] + 8 + hash2(b.i + k * 5 + t) * 20, r2[1] + 8 + hash2(b.j + k * 3 + t * 9) * 20, t + k);
          return;
        }
        if (m.endsWith("_w")) {
          addB(m.slice(0, -2), [r2[0], r2[1], r2[0] + 36, r2[3]]);
          addTree(r2[0] + 50, r2[1] + 12, k);
          addTree(r2[0] + 62, r2[1] + 24, k + 1);
          return;
        }
        addB(m, r2);
      });
      const r = lotRect(b, -1);
      for (let t = 0; t < 4; t++) addTree(r[0] + 6 + t * 20, r[1] + 1.2, t + b.i);
    }
    for (const m of MEGAS2) {
      const r = megaRect(m), cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2, bd = C.meta.buildings[m.model] || { fw: 120, fd: 80 };
      addB(m.model, [cx - bd.fw / 2, cy - bd.fd / 2, cx + bd.fw / 2, cy + bd.fd / 2], m.id === "pentagon" ? 22 : 12);
      if (m.id === "capitol") for (let t = 0; t < 14; t++) addTree(r[0] + 4 + hash2(t) * 154, r[1] + (t % 2 ? 4 : 158), t);
    }
    C.solids = solids;
    C.sprites = sprites.sort((a, b) => a.x - a.y - (b.x - b.y));
    C.places = PLACES2.map((p) => {
      let r, side = "S";
      if (typeof p.at === "string") {
        const m = MEGAS2.find((q) => q.id === p.at);
        r = megaRect(m);
      } else {
        const [i, j, k] = p.at, b = blockAt(i, j);
        r = lotRect(b, k);
        if (k >= 0) side = b.wide ? k === 0 ? "S" : "E" : k < 2 ? "S" : k === 3 ? "E" : "W";
      }
      const cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2;
      const e = side === "S" ? [cx, r[1] - 6] : side === "E" ? [r[2] + 6, cy] : [r[0] - 6, cy];
      return { ...p, ex: e[0], ey: e[1], cx, cy, side };
    });
    buildMinimap();
  }
  function solidAt(x, y) {
    if (x < 1 || y < 1 || x > MAP2.w - 1 || y > MAP2.h - 1) return true;
    const onBridge = RIVER2.bridges.some((j) => y > j * GRID2.pitch + 1 && y < j * GRID2.pitch + 17) && x > RIVER2.x0 - 20 && x < RIVER2.x1 + 20;
    if (x > RIVER2.x0 && x < RIVER2.x1 && !onBridge) return true;
    if (!onBridge && C.water.some((r) => inR(x, y, r))) return true;
    for (const r of C.solids) if (inR(x, y, r)) return true;
    return false;
  }
  var COL = { grass: "#6f8d55", park: "#78a35b", road: "#4a4e54", walk: "#cbc5b8", pad: "#b9b3a6", water: "#3d6f91", bank: "#a59d86", lane: "#e9e3cf", yellow: "#d9b545", plaza: "#d4cdbd", lot: "#5d6168", bridge: "#8a8f96" };
  function poly(ctx, pts, fill) {
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      const [sx, sy] = P2(x, y);
      i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
  var rect = (ctx, r, fill) => poly(ctx, [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]], fill);
  function paintGround(ctx, view) {
    const vis = (r) => {
      const c = [P2(r[0], r[1]), P2(r[2], r[1]), P2(r[2], r[3]), P2(r[0], r[3])];
      const xs = c.map((q) => q[0]), ys = c.map((q) => q[1]);
      return Math.max(...xs) >= view[0] && Math.min(...xs) <= view[2] && Math.max(...ys) >= view[1] && Math.min(...ys) <= view[3];
    };
    rect(ctx, [-60, -60, MAP2.w + 60, MAP2.h + 60], COL.grass);
    const rv = [RIVER2.x0, -60, RIVER2.x1, MAP2.h + 60];
    if (vis(rv)) {
      rect(ctx, [RIVER2.x0 - 2, -60, RIVER2.x1 + 2, MAP2.h + 60], COL.bank);
      rect(ctx, rv, COL.water);
      ctx.globalAlpha = 0.16;
      for (let k = 0; k < 40; k++) {
        const y = k * 37 % (MAP2.h + 100) - 50, x = RIVER2.x0 + 8 + hash2(k) * 56;
        rect(ctx, [x, y, x + 9, y + 1.2], "#d6e6f0");
      }
      ctx.globalAlpha = 1;
    }
    for (const r of C.water) if (vis(r)) rect(ctx, [r[0] - 2, r[1] - 2, r[2] + 2, r[3] + 2], COL.bank);
    for (const r of C.water) if (vis(r)) rect(ctx, r, COL.water);
    ctx.globalAlpha = 0.14;
    for (const r of C.water) if (vis(r) && r[2] - r[0] > 40) for (let k = 0; k < 6; k++) {
      const x = r[0] + 6 + hash2(r[0] + k) * (r[2] - r[0] - 20), y = r[1] + 6 + hash2(r[1] + k * 3) * (r[3] - r[1] - 12);
      rect(ctx, [x, y, x + 9, y + 1.2], "#d6e6f0");
    }
    ctx.globalAlpha = 1;
    for (const b of BLOCKS2) {
      if (b.kind === "water") continue;
      if (b.kind === "beach") {
        const r2 = lotRect(b, -1);
        if (!vis(r2)) continue;
        rect(ctx, [r2[0] - 9, r2[1] - 9, r2[2] + 9, r2[3] + 9], "#e6d6a8");
        ctx.globalAlpha = 0.25;
        for (let k = 0; k < 8; k++) {
          const x = r2[0] + hash2(b.i * 7 + k) * 66, y = r2[1] + hash2(b.j * 11 + k) * 66;
          rect(ctx, [x, y, x + 2.5, y + 2.5], k % 2 ? "#d9583d" : "#3f7fb5");
        }
        ctx.globalAlpha = 1;
        continue;
      }
      const r = lotRect(b, -1);
      if (!vis(r)) continue;
      rect(ctx, r, COL.walk);
      const inner = [r[0] + 3, r[1] + 3, r[2] - 3, r[3] - 3];
      if (b.kind === "park") {
        rect(ctx, inner, b.name === "Potomac Links" ? "#83b062" : COL.park);
        if (b.name === "Potomac Links") {
          ctx.globalAlpha = 0.18;
          for (let s = 0; s < 6; s++) rect(ctx, [inner[0], inner[1] + s * 11, inner[2], inner[1] + s * 11 + 5.5], "#ffffff");
          ctx.globalAlpha = 1;
        } else {
          rect(ctx, [r[0] + 34, inner[1], r[0] + 38, inner[3]], COL.plaza);
          rect(ctx, [inner[0], r[1] + 34, inner[2], r[1] + 38], COL.plaza);
        }
        if (b.name === "The Monument") {
          ctx.beginPath();
          for (let a = 0; a <= 24; a++) {
            const [sx, sy] = P2(r[0] + 36 + Math.cos(a / 24 * 6.283) * 22, r[1] + 36 + Math.sin(a / 24 * 6.283) * 22);
            a ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy);
          }
          ctx.fillStyle = COL.plaza;
          ctx.fill();
        }
      } else {
        rect(ctx, inner, COL.pad);
        (b.lots || []).forEach((m, k) => {
          if (!m) {
            const q = lotRect(b, k);
            rect(ctx, [q[0] + 4, q[1] + 4, q[2] - 4, q[3] - 4], COL.park);
          } else if (m.endsWith("_w")) {
            const q = lotRect(b, k);
            rect(ctx, [q[0] + 38, q[1] + 3, q[2] - 3, q[3] - 3], COL.plaza);
          }
        });
      }
    }
    for (const m of MEGAS2) {
      const r = megaRect(m);
      if (!vis(r)) continue;
      rect(ctx, r, COL.walk);
      rect(ctx, [r[0] + 3, r[1] + 3, r[2] - 3, r[3] - 3], m.ground === "lot" ? COL.lot : COL.park);
      if (m.ground === "lot") {
        ctx.globalAlpha = 0.35;
        for (let s = 0; s < 30; s++) rect(ctx, [r[0] + 6 + s * 5.4, r[1] + 6, r[0] + 6.25 + s * 5.4, r[1] + 16], "#e9e3cf");
        ctx.globalAlpha = 1;
      } else {
        rect(ctx, [r[0] + 70, r[1] + 3, r[0] + 92, r[3] - 3], COL.plaza);
      }
    }
    for (const e of C.edges) {
      const h2 = e.y === e.y2, r = h2 ? [e.x - 9, e.y - 9, e.x2 + 9, e.y + 9] : [e.x - 9, e.y - 9, e.x + 9, e.y2 + 9];
      if (!vis(r)) continue;
      if (e.bridge) {
        rect(ctx, [r[0], r[1] - 1.5, r[2], r[3] + 1.5], COL.bridge);
      }
      rect(ctx, r, COL.road);
    }
    for (const e of C.edges) {
      const h2 = e.y === e.y2, r = h2 ? [e.x - 9, e.y - 9, e.x2 + 9, e.y + 9] : [e.x - 9, e.y - 9, e.x + 9, e.y2 + 9];
      if (!vis(r)) continue;
      if (h2) {
        rect(ctx, [e.x + 11, e.y - 0.35, e.x2 - 11, e.y - 0.1], COL.yellow);
        rect(ctx, [e.x + 11, e.y + 0.1, e.x2 - 11, e.y + 0.35], COL.yellow);
        for (let x = e.x + 13; x < e.x2 - 13; x += 9) {
          rect(ctx, [x, e.y - 4.6, x + 3, e.y - 4.4], COL.lane);
          rect(ctx, [x, e.y + 4.4, x + 3, e.y + 4.6], COL.lane);
        }
        for (const xx of [e.x + 10, e.x2 - 13]) for (let s = 0; s < 7; s++) rect(ctx, [xx, e.y - 8 + s * 2.4, xx + 3, e.y - 7 + s * 2.4], COL.lane);
      } else {
        rect(ctx, [e.x - 0.35, e.y + 11, e.x - 0.1, e.y2 - 11], COL.yellow);
        rect(ctx, [e.x + 0.1, e.y + 11, e.x + 0.35, e.y2 - 11], COL.yellow);
        for (let y = e.y + 13; y < e.y2 - 13; y += 9) {
          rect(ctx, [e.x - 4.6, y, e.x - 4.4, y + 3], COL.lane);
          rect(ctx, [e.x + 4.4, y, e.x + 4.6, y + 3], COL.lane);
        }
        for (const yy of [e.y + 10, e.y2 - 13]) for (let s = 0; s < 7; s++) rect(ctx, [e.x - 8 + s * 2.4, yy, e.x - 7 + s * 2.4, yy + 3], COL.lane);
      }
    }
  }
  var CH = 512;
  function chunk(cx, cy, z) {
    const k = cx + "," + cy + "," + z;
    let c = C.chunks.get(k);
    if (c) {
      C.chunks.delete(k);
      C.chunks.set(k, c);
      return c;
    }
    c = document.createElement("canvas");
    c.width = CH;
    c.height = CH;
    const ctx = c.getContext("2d"), s = z;
    ctx.setTransform(s, 0, 0, s, -cx * CH, -cy * CH);
    paintGround(ctx, [cx * CH / s - 20, cy * CH / s - 20, (cx + 1) * CH / s + 20, (cy + 1) * CH / s + 20]);
    C.chunks.set(k, c);
    while (C.chunks.size > 90) C.chunks.delete(C.chunks.keys().next().value);
    return c;
  }
  function hexc(h2) {
    h2 = h2.replace("#", "");
    return [parseInt(h2.slice(0, 2), 16), parseInt(h2.slice(2, 4), 16), parseInt(h2.slice(4, 6), 16)];
  }
  function carSheet(model, color) {
    const k = model + color;
    let c = C.cars.get(k);
    if (c) return c === "loading" ? null : c;
    const im = img("car_" + model);
    if (!im) return null;
    const cv = document.createElement("canvas");
    cv.width = im.width;
    cv.height = im.height;
    const x = cv.getContext("2d", { willReadFrequently: true });
    x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, im.width, im.height), p = d.data, body = hexc(color);
    const pal = { 5: body, 3: [70, 92, 112], 8: [34, 35, 38], 2: [255, 248, 228], 7: [196, 44, 36], 9: [246, 243, 236] };
    for (let i = 0; i < p.length; i += 4) {
      if (!p[i + 3]) continue;
      const id = Math.round(p[i + 1] / 20);
      if (!id) {
        p[i] = 18;
        p[i + 1] = 22;
        p[i + 2] = 30;
        continue;
      }
      const col = pal[id] || [128, 128, 128], k2 = p[i] / 196;
      p[i] = Math.min(255, col[0] * k2);
      p[i + 1] = Math.min(255, col[1] * k2);
      p[i + 2] = Math.min(255, col[2] * k2);
    }
    x.putImageData(d, 0, 0);
    C.cars.set(k, cv);
    return cv;
  }
  var kitFrames = /* @__PURE__ */ new Map();
  var kitRef = /* @__PURE__ */ new Map();
  function kitFrame(im, m, model, color, i) {
    if (!m.tint) return { src: im, sx: i * m.w };
    const key = model + color + i;
    let f = kitFrames.get(key);
    if (f) {
      kitFrames.delete(key);
      kitFrames.set(key, f);
      return f;
    }
    const w = m.w, h2 = m.h;
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h2 * 2;
    const x = cv.getContext("2d", { willReadFrequently: true });
    x.drawImage(im, i * w, 0, w, h2 * 2, 0, 0, w, h2 * 2);
    const all = x.getImageData(0, 0, w, h2 * 2).data, d = x.getImageData(0, 0, w, h2), p = d.data, off = w * h2 * 4, body = hexc(color);
    let ref = kitRef.get(model);
    if (!ref) {
      const ls = [];
      for (let j = 0; j < off; j += 16) if (all[off + j] > 128 && p[j + 3] > 200) ls.push(Math.max(p[j], p[j + 1], p[j + 2]));
      ls.sort((a, b) => a - b);
      ref = ls.length ? ls[Math.floor(ls.length * 0.8)] : 220;
      kitRef.set(model, ref);
    }
    for (let j = 0; j < off; j += 4) {
      const t = all[off + j] / 255;
      if (!t || !p[j + 3]) continue;
      const k2 = Math.max(p[j], p[j + 1], p[j + 2]) / ref;
      for (let c = 0; c < 3; c++) p[j + c] = p[j + c] * (1 - t) + Math.min(255, body[c] * k2 * 1.04) * t;
    }
    cv.height = h2;
    x.putImageData(d, 0, 0);
    f = { src: cv, sx: 0 };
    kitFrames.set(key, f);
    while (kitFrames.size > 140) kitFrames.delete(kitFrames.keys().next().value);
    return f;
  }
  function inHull(pts, x, y, pad = 0) {
    const P4 = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const p of P4) {
      while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop();
      lo.push(p);
    }
    for (let i = P4.length - 1; i >= 0; i--) {
      const p = P4[i];
      while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop();
      up.push(p);
    }
    const H = lo.slice(0, -1).concat(up.slice(0, -1));
    for (let i = 0; i < H.length; i++) {
      const a = H[i], b = H[(i + 1) % H.length], L2 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      if (cr(a, b, [x, y]) / L2 < -pad) return false;
    }
    return true;
  }
  var CAR_SCALE = 1.45;
  function drawCar(ctx, car, sx, sy, z, d = 0) {
    const m = C.meta.cars[car.model];
    if (!m) return;
    const deg = car.a * 180 / Math.PI;
    const i = (Math.round((-90 - deg) / 22.5) % 16 + 16) % 16;
    const s = z * PPM / m.ppm * CAR_SCALE;
    let src, fx;
    if (m.kit) {
      const im = img("car_" + car.model);
      if (!im) return;
      const f = kitFrame(im, m, car.model, car.color, i);
      src = f.src;
      fx = f.sx;
      if (d) {
        src = dimmed("c" + car.model + (m.tint ? car.color : "") + i, m.w, m.h, d, (c) => c.drawImage(f.src, f.sx, 0, m.w, m.h, 0, 0, m.w, m.h));
        fx = 0;
      }
    } else {
      src = carSheet(car.model, car.color);
      if (!src) return;
      fx = i * m.w;
    }
    ctx.drawImage(src, fx, 0, m.w, m.h, sx - m.ox * s, sy - m.oy * s, m.w * s, m.h * s);
  }
  var TRAFFIC = ["sedan", "sedan", "sedan", "suv", "suv", "lux", "hatch", "pickup", "van", "coupe", "taxi", "taxi", "delivery", "police", "sedan", "suv", "delivery", "hatch", "sedan", "lux", "van", "suv", "garbage", "ambulance", "fire"];
  function spawnTraffic(n) {
    C.ai = [];
    for (let k = 0; k < n; k++) newAI(true);
  }
  function newAI(anywhere) {
    const near = C.edges.filter((e2) => {
      const d = Math.hypot((e2.x + e2.x2) / 2 - C.car.x, (e2.y + e2.y2) / 2 - C.car.y);
      const dp = Math.hypot((e2.x + e2.x2) / 2 - C.car.x, (e2.y + e2.y2) / 2 - C.car.y);
      return dp > 30 && (anywhere ? d < 240 : d > 170 && d < 260);
    });
    const e = near[Math.floor(Math.random() * near.length)];
    if (!e) return;
    const fwd = Math.random() < 0.5, model = TRAFFIC[Math.floor(Math.random() * TRAFFIC.length)];
    C.ai.push({ from: fwd ? e.a : e.b, to: fwd ? e.b : e.a, t: Math.random() * 60, v: 0, vmax: ["garbage", "fire", "delivery"].includes(model) ? 8 : 9 + Math.random() * 4, model, color: model === "taxi" ? "#e0b62e" : CAR_COLORS2[Math.floor(Math.random() * CAR_COLORS2.length)] });
  }
  var nodeXY = (k) => {
    const [i, j] = k.split(",").map(Number);
    return node(i, j);
  };
  function aiPos(c) {
    const [x0, y0] = nodeXY(c.from), [x1, y1] = nodeXY(c.to), L2 = Math.hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / L2, dy = (y1 - y0) / L2;
    return { x: x0 + dx * c.t + dy * 4.5, y: y0 + dy * c.t - dx * 4.5, a: Math.atan2(dy, dx), L: L2, dx, dy };
  }
  function updateAI(dt) {
    for (const c of C.ai) {
      const p = aiPos(c);
      let blocked = false;
      const ahead = (x, y) => {
        const rx = x - p.x, ry = y - p.y, f = rx * p.dx + ry * p.dy, side = Math.abs(rx * p.dy - ry * p.dx);
        return f > 0 && f < (["garbage", "fire", "delivery"].includes(c.model) ? 16 : 12) && side < 2.6;
      };
      if (ahead(C.car.x, C.car.y)) blocked = true;
      else if (C.peds.some((q) => q.cross && ahead(q.x, q.y))) blocked = true;
      else for (const o of C.ai) {
        if (o === c) continue;
        const q = o.p || aiPos(o);
        if (ahead(q.x, q.y)) {
          blocked = true;
          break;
        }
      }
      c.wait = blocked ? (c.wait || 0) + dt : 0;
      if (c.wait > 5) {
        blocked = false;
        c.ghost = 2.5;
      }
      if (c.ghost > 0) c.ghost -= dt;
      c.v = blocked ? Math.max(0, c.v - 14 * dt) : Math.min(c.vmax, c.v + 4 * dt);
      c.t += c.v * dt;
      if (c.t >= p.L) {
        const opts = (C.adj.get(c.to) || []).filter((n) => n !== c.from);
        const next = opts.length ? opts[Math.floor(Math.random() * opts.length)] : c.from;
        c.from = c.to;
        c.to = next;
        c.t = 0;
      }
      c.p = aiPos(c);
      if (Math.hypot(c.p.x - C.car.x, c.p.y - C.car.y) > 290) {
        c.dead = true;
      }
    }
    const before = C.ai.length;
    C.ai = C.ai.filter((c) => !c.dead);
    for (let k = C.ai.length; k < before; k++) newAI(false);
  }
  function crowdTarget() {
    const h2 = G2.S.hour, wx = currentWeather();
    let f = h2 < 6 ? 0.12 : h2 < 7.5 ? 0.45 : h2 < 9.5 ? 1.25 : h2 < 11.5 ? 0.85 : h2 < 13.5 ? 1.2 : h2 < 16.5 ? 0.85 : h2 < 18.5 ? 1.3 : h2 < 21 ? 0.75 : h2 < 23 ? 0.4 : 0.18;
    if (wx.kind === "rain" || wx.kind === "snow") f *= 0.6;
    else if (wx.kind === "storm") f *= 0.35;
    return Math.round(90 * f);
  }
  function spawnPeds(n) {
    C.looks = C.looks || Array.from({ length: 28 }, (_, k) => makeLook(() => hash2(k * 13.1 + (C.lk = (C.lk || 0) + 1))));
    preload(C.looks);
    C.peds = [];
    const t = Math.min(n, crowdTarget());
    for (let k = 0; k < t; k++) newPed(true);
  }
  function newPed(anywhere) {
    const bs = BLOCKS2.filter((b2) => b2.kind !== "water" && Math.hypot(bx0(b2.i) + 36 - C.car.x, by0(b2.j) + 36 - C.car.y) < (anywhere ? 170 : 220));
    const b = bs[Math.floor(Math.random() * bs.length)];
    if (!b) return;
    const r = lotRect(b, -1), side = Math.floor(Math.random() * 4), t = Math.random() * 72;
    const pts = [[r[0] + t, r[1] + 1.3, 1, 0], [r[2] - 1.3, r[1] + t, 0, 1], [r[0] + t, r[3] - 1.3, -1, 0], [r[0] + 1.3, r[1] + t, 0, -1]][side];
    const sgn = Math.random() < 0.5 ? 1 : -1, sp = 1 + Math.random() * 0.7;
    const look = C.looks[Math.floor(Math.random() * C.looks.length)];
    C.peds.push({ x: pts[0], y: pts[1], vx: pts[2] * sgn * sp, vy: pts[3] * sgn * sp, r, bi: b.i, bj: b.j, look, wt: Math.random() * 3, stop: 0, next: 4 + Math.random() * 20 });
    if (Math.random() < 0.18) {
      const q = C.peds[C.peds.length - 1];
      C.peds.push({ ...q, x: q.x - Math.sign(q.vx) * 0.9 + Math.abs(Math.sign(q.vy)) * 0.7, y: q.y - Math.sign(q.vy) * 0.9 + Math.abs(Math.sign(q.vx)) * 0.7, look: C.looks[Math.floor(Math.random() * C.looks.length)], wt: q.wt + 0.4, buddy: true });
    }
  }
  function updatePeds(dt) {
    for (const p of C.peds) {
      if (p.stop > 0) {
        p.stop -= dt;
        continue;
      }
      p.next -= dt;
      if (p.next <= 0) {
        p.next = 8 + Math.random() * 25;
        if (!p.buddy && Math.random() < 0.5) {
          p.stop = 1.5 + Math.random() * 4;
          continue;
        }
      }
      const dc = Math.hypot(p.x - C.car.x, p.y - C.car.y);
      if (dc < 4 && Math.abs(C.car.v) > 2) {
        p.stop = 0.8;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.wt += dt;
      if (p.cross) {
        if (inR(p.x, p.y, p.r)) {
          p.cross = false;
          p.vx /= 1.15;
          p.vy /= 1.15;
        }
      } else if (p.x < p.r[0] || p.x > p.r[2] || p.y < p.r[1] || p.y > p.r[3]) {
        const di = Math.sign(p.vx), dj = Math.sign(p.vy), nb = p.bi != null ? blockAt(p.bi + di, p.bj + dj) : null;
        if (nb && nb.kind !== "water" && hash2(p.bi * 7.3 + p.bj * 13.1 + di * 3.7 + dj * 1.9 + Math.floor(G2.S.hour * 4)) < 0.6) {
          p.cross = true;
          p.bi = nb.i;
          p.bj = nb.j;
          p.r = lotRect(nb, -1);
          p.vx *= 1.15;
          p.vy *= 1.15;
        } else {
          p.vx *= -1;
          p.vy *= -1;
          p.x = Math.max(p.r[0], Math.min(p.r[2], p.x));
          p.y = Math.max(p.r[1], Math.min(p.r[3], p.y));
        }
      }
      if (dc > 240) p.dead = true;
    }
    C.peds = C.peds.filter((p) => !p.dead);
    const want = crowdTarget();
    if (C.peds.length < want) for (let k = 0; k < Math.min(3, want - C.peds.length); k++) newPed(false);
    else if (C.peds.length > want + 4) {
      const far = C.peds.reduce((m, p, i) => {
        const d = Math.hypot(p.x - C.car.x, p.y - C.car.y);
        return d > m[0] ? [d, i] : m;
      }, [0, -1]);
      if (far[0] > 120) C.peds.splice(far[1], 1);
    }
  }
  var pedDir = (p) => Math.abs(p.vx) >= Math.abs(p.vy) ? p.vx > 0 ? "se" : "nw" : p.vy > 0 ? "ne" : "sw";
  function enterCity(spot) {
    const S = G2.S;
    S.car || (S.car = { model: "sedan", color: "#2f4a6b" });
    S.garage || (S.garage = [{ ...S.car }]);
    const city = useCity(S.city);
    const p = (C.places || []).find((q) => q.spot === spot || q.id === spot);
    if (p) {
      S.cx = p.ex;
      S.cy = p.ey;
      S.ca = p.side === "S" ? Math.PI / 2 * -1 + Math.PI : p.side === "E" ? 0 : Math.PI;
    }
    if (S.cx == null) {
      const h2 = C.places.find((q) => q.id === "home") || C.places.find((q) => q.kind === "airport");
      S.cx = h2.ex;
      S.cy = h2.ey;
      S.ca = 0;
    }
    if (p) S.ca = p.side === "S" ? 0 : Math.PI / 2;
    const away2 = (S.city || "dc") !== "dc";
    C.car = { x: S.cx, y: S.cy, a: S.ca, v: 0, model: away2 ? "taxi" : S.car.model, color: away2 ? "#e0b62e" : S.car.color };
    C.meter = 0;
    S.scene = "city";
    spawnTraffic(70);
    spawnPeds(80);
    startLoading(city.label);
    const pn = document.getElementById("placeName");
    if (pn) {
      pn.textContent = city.label + (away2 ? ", by taxi" : "");
      pn.dataset.base = pn.textContent;
    }
  }
  function startLoading(label) {
    const names = /* @__PURE__ */ new Set();
    for (const sp of C.sprites || []) if (sp.model) {
      names.add("b_" + sp.model);
      if (C.meta.buildings[sp.model]?.night && (G2.S.hour >= sunTimes().set - 1 || G2.S.hour < sunTimes().rise + 0.5)) names.add("b_" + sp.model + "_n");
    }
    for (const c of [C.car, ...C.ai]) names.add("car_" + c.model);
    const list2 = [...names], L2 = { label, total: list2.length, done: 0, t0: performance.now() };
    C.loading = L2;
    for (const n of list2) {
      let im = C.imgs.get(n);
      if (!im) {
        im = new Image();
        im.src = ROOT2 + n + ".webp";
        C.imgs.set(n, im);
      }
      const fin = () => {
        L2.done++;
        if (L2.done >= L2.total && C.loading === L2) C.loading = null;
      };
      if (im.complete) fin();
      else {
        im.addEventListener("load", fin, { once: true });
        im.addEventListener("error", fin, { once: true });
      }
    }
    preload(C.looks || []);
    setTimeout(() => {
      if (C.loading === L2) C.loading = null;
    }, 25e3);
  }
  function drawLoading(ctx, cw, ch) {
    const L2 = C.loading, f = L2.total ? L2.done / L2.total : 1;
    ctx.fillStyle = "#121a2a";
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = "#e9e6df";
    ctx.font = '600 22px "Source Serif 4", Georgia, serif';
    ctx.textAlign = "center";
    ctx.fillText(L2.label, cw / 2, ch / 2 - 26);
    ctx.font = "14px Inter, system-ui, sans-serif";
    ctx.fillStyle = "#9aa6b8";
    ctx.fillText(`Loading the streets  ${Math.round(f * 100)}%`, cw / 2, ch / 2 + 2);
    const w = Math.min(320, cw * 0.5);
    ctx.fillStyle = "#263247";
    ctx.fillRect(cw / 2 - w / 2, ch / 2 + 18, w, 6);
    ctx.fillStyle = "#d9a441";
    ctx.fillRect(cw / 2 - w / 2, ch / 2 + 18, w * f, 6);
    ctx.textAlign = "start";
  }
  var cityLoading = () => !!C.loading;
  function openPlace(p) {
    const S = G2.S, doA = (n, a) => {
      const r = doAction(n, a);
      UI.afterAction();
      return r;
    };
    const dlg = (text, choices = [], role) => UI.showDialog({ name: p.name, role: role || ({ agency: "Federal agency", tower: "Office tower", restaurant: "Restaurant", venue: "Event venue", hotel: "Hotel", golf: "Golf course", club: "Private gym", local: "Local government", landmark: "Landmark", dealer: "Car dealership", fedcenter: "Federal building" }[p.kind] || ""), text, choices });
    const dow = gameDate(S.day).getDay(), h2 = S.hour;
    const fare = payTaxi(C.meter || 0);
    C.meter = 0;
    if (fare) toast(`Taxi fare ${money(fare)}`);
    if (p.scene) {
      UI.enterScene(p.scene, "spawn");
      return;
    }
    const execs = (min) => PRIME_PROFILES.filter((x) => prel(x.co) >= min).sort((a, b) => prel(b.co) - prel(a.co)).slice(0, 3);
    if (p.kind === "airport") {
      const here = curCity();
      return dlg(
        `${p.blurb}

Where to? Fares are a company travel expense. Away from home you pay for a hotel each night unless you own a place.`,
        ALL_CITIES().filter((c) => c.id !== here).map((c) => ({ label: `${c.name}: ${c.id === "ric" || here === "ric" && c.id === "dc" ? "drive" : money(c.id === "dc" ? cityOf(here).fare : c.fare)}, ${Math.max(cityOf(here).flightH, c.flightH) + 1}h${ownsIn(c.id) ? ", you own a condo" : ""}  \xB7  ${c.perks}`, fn: () => {
          if (!doA("fly", c.id)) {
            UI.enterScene("city", c.id + "_airport");
          }
        } })),
        "Departures"
      );
    }
    if (p.kind === "realty") {
      const id = curCity(), c = cityOf(id), own = ownsIn(id), br = hasBranch(id), rent = branchCost(id);
      const condoTxt = own ? `You own a condo here, worth about ${money(condoValue(id))} today. You sleep here for free.` : `A two-bedroom condo lists at ${money(c.condo)}. Paid from your personal account first, then as an owner draw from the company. You would stop paying ${money(c.hotel)} a night for hotels here, and the condo gains value over time.`;
      const branchTxt = id === "dc" ? "" : br ? `Your ${c.name} branch has ${BRANCH.seats} seats at ${money(rent)} a month.` : `Commercial space: a ${BRANCH.seats}-seat branch office for ${money(rent)} a month, plus ${money(Math.round(rent * BRANCH.setupMonths))} up front. Local buyers score firms with an office in town higher, state agencies much higher, and you can sleep at the office instead of a hotel.`;
      const run = (f) => () => {
        const r = f();
        if (r) toast(r, "bad");
        UI.afterAction();
      };
      if (id === "dc") return dlg(`${p.blurb}

You already live here. Rentals and small office buildings pay rent every month and grow in value; a mortgage covers 75% of the price.`, [{ label: "Look at investment properties", fn: () => investDialog(p, id) }], "Real estate");
      const ch = [own ? { label: "Sell the condo (6% fees)", fn: run(() => sellCondo(id)) } : { label: `Buy the condo for ${money(c.condo)}`, fn: run(() => buyCondo(id)) }];
      ch.push({ label: "Look at investment properties", fn: () => investDialog(p, id) });
      if (id !== "dc") ch.push(br ? { label: "Close the branch office", fn: run(() => closeBranch(id)) } : { label: `Lease a branch office, ${money(rent)}/month`, fn: run(() => leaseBranch(id)) });
      return dlg(`${p.blurb}

${condoTxt}${branchTxt ? "\n\n" + branchTxt : ""}`, ch);
    }
    if (p.kind === "casino") {
      return dlg(
        `${p.blurb}

You have ${money(personal())} in your personal account. The company's money stays out of this.`,
        [{ label: "Play blackjack", fn: () => UI.openMinigame("blackjack") }, ...execs(15).map((x) => ({ label: `Host ${x.exec} (${x.co}) for a night out, $850`, fn: () => doA("partner", x.co + "|casino") }))]
      );
    }
    if (p.kind === "marina") {
      const yachts = execs(60), charter = execs(30).filter((x) => !yachts.includes(x));
      return dlg(
        `${p.blurb}${yachts.length || charter.length ? "" : "\n\nExecutives bring partners out here once they trust them (relationship 30+ to charter together, 60+ and they invite you on their own yacht)."}`,
        [...yachts.map((x) => ({ label: `${x.exec} invited you aboard (${x.co})`, fn: () => doA("partner", x.co + "|yacht") })), ...charter.map((x) => ({ label: `Charter a boat with ${x.exec}, ${x.co}: $1,240`, fn: () => doA("partner", x.co + "|charter") }))]
      );
    }
    if (p.kind === "agency") {
      const offices = p.offices ? BUYERS2.filter((b) => p.offices.includes(b.id)) : BUYERS2.filter((b) => p.agencies.includes(b.agency) && !b.city);
      const ok = p.agencies.map((a) => badgeFor(a)).find((x) => x.ok);
      if (dow === 0 || dow === 6) return dlg("The building is closed for the weekend. A guard waves you off.");
      if (!ok) return dlg(`${p.blurb}

${badgeFor(p.agencies[0]).why}`, [], "Security checkpoint");
      return dlg(`${p.blurb}

${ok.why} Who are you here to see?`, offices.map((b) => ({ label: `${b.short} (relationship ${Math.round(rel(b.id))})`, fn: () => doA("visit", b.id) })), "Security checkpoint");
    }
    if (p.kind === "tower") {
      return dlg(
        `${p.blurb}

The lobby directory lists every tenant. The front desk only sends you up if someone expects you.`,
        p.tenants.map((t) => ({ label: t + (hasInvite(t) ? "  \xB7  you are invited" : ""), fn: () => {
          if (hasInvite(t)) doA("teaming", t);
          else UI.showDialog({ name: "Front desk", role: p.name, text: `I don't have you on the list for ${t}. If you meet their people at a networking night or the coffee shop, they can invite you up.` });
        } })),
        "Lobby directory"
      );
    }
    if (p.kind === "restaurant") {
      if (h2 < 11 || h2 > 22) return dlg("Closed. Lunch starts at 11.");
      const known = BUYERS2.filter((b) => rel(b.id) >= 15).sort((a, b) => rel(b.id) - rel(a.id)).slice(0, 4);
      return dlg(
        `${p.blurb}${known.length ? "" : "\n\nNobody in government knows you well enough for lunch yet. Build relationships (15+) first."}`,
        [
          ...known.map((b) => ({ label: `Take ${b.short} to lunch ($92.40)`, fn: () => doA("lunch", b.id) })),
          ...PRIME_PROFILES.filter((x) => prel(x.co) >= 10).slice(0, 3).map((x) => ({ label: `Lunch with ${x.exec}, ${x.co} ($138.60)`, fn: () => doA("partner", x.co + "|lunch") })),
          { label: "Eat here ($18.75)", fn: () => doA("eat") }
        ]
      );
    }
    if (p.kind === "venue" || p.kind === "hotel") {
      if (p.kind === "hotel" && away()) return dlg(ownsIn(curCity()) ? "You own a condo in town, so you sleep there instead." : `${p.blurb}

Tonight costs ${money(cityOf(curCity()).hotel)}, charged when you sleep.`, [{ label: "Go to your room and sleep", fn: () => UI.confirmSleep() }]);
      const nights = p.kind === "venue" ? [2, 4] : [3];
      const on = nights.includes(dow) && h2 >= 17 && h2 < 22;
      return dlg(on ? `${p.blurb}

The networking night is on. Primes, program managers and recruiters, all with name tags.` : `${p.blurb}

Nothing on right now.`, [
        ...on ? [{ label: "Join the networking night ($45)", fn: () => doA("mixer") }] : [],
        ...p.kind === "venue" && h2 >= 17 ? PRIME_PROFILES.filter((x) => prel(x.co) >= 30).slice(0, 3).map((x) => ({ label: `Dinner with ${x.exec}, ${x.co} ($312.40)`, fn: () => doA("partner", x.co + "|dinner") })) : []
      ]);
    }
    if (p.kind === "golf") {
      const execs2 = PRIME_PROFILES.filter((x) => prel(x.co) >= PARTNER_OUTINGS.golf.min).slice(0, 4);
      return dlg(
        `${p.blurb}${execs2.length ? "" : "\n\nPartner executives come out here once they trust you (relationship 30+)."}`,
        [{ label: "Play three holes", fn: () => UI.openMinigame("golf") }, ...execs2.map((x) => ({ label: `Golf with ${x.exec}, ${x.co} ($265)`, fn: () => doA("partner", x.co + "|golf") }))]
      );
    }
    if (p.kind === "club") {
      const id = curCity(), until = clubUntil(id), member = until >= S.day, pass = S.passes?.[id] === S.day, price = id === "dc" ? 180 : 95;
      const ok = member || pass;
      return dlg(
        member ? `Membership active until ${dateLabel(until, { month: "short", day: "numeric" })}.` : pass ? "Day pass active." : p.blurb,
        ok ? [{ label: "Work out (90 min)", fn: () => doA("clubWorkout") }, { label: "Power lift challenge", fn: () => UI.openMinigame("lift") }] : [{ label: `Join for 30 days (${money(price)})`, fn: () => doA("clubJoin", id) }, ...id === "dc" ? [] : [{ label: "Day pass ($35)", fn: () => doA("dayPass") }]]
      );
    }
    if (p.kind === "local") {
      const offs = BUYERS2.filter((b) => (p.offices || []).includes(b.id));
      return dlg(`${p.blurb}

Public building: sign in at the front desk.`, [...offs.map((b) => ({ label: `Meet ${b.short} procurement staff (relationship ${Math.round(rel(b.id))})`, fn: () => doA("visit", b.id) })), { label: "Network in the lobby", fn: () => doA("network") }]);
    }
    if (p.kind === "dealer") {
      return dlg(
        `${p.blurb}

You drive the ${CAR_MODELS2[S.car.model]?.name || "car"}. Pick one and it is yours today.`,
        [
          ...Object.entries(CAR_MODELS2).filter(([k]) => !(S.garage || []).some((g) => g.model === k)).map(([k, m]) => ({ label: `${m.name}, ${money(m.price)}`, fn: () => {
            if (!doA("buyCar", k + "|" + CAR_COLORS2[Math.floor(Math.random() * CAR_COLORS2.length)])) {
              C.car.model = S.car.model;
              C.car.color = S.car.color;
            }
          } })),
          ...(S.garage || []).length > 1 ? [{ label: "Switch cars", fn: () => {
            const g = S.garage, i = g.findIndex((x) => x.model === S.car.model);
            S.car = { ...g[(i + 1) % g.length] };
            C.car.model = S.car.model;
            C.car.color = S.car.color;
          } }] : []
        ]
      );
    }
    if (p.kind === "landmark") return dlg(p.blurb);
    if (p.kind === "fedcenter") {
      UI.enterScene("agency", "spawn");
      return;
    }
  }
  function updateCity(dt) {
    const S = G2.S, car = C.car, k = UI.keys || {};
    if (C.loading) {
      car.v = 0;
      return;
    }
    if (UI.dialogOpen()) {
      car.v *= 0.9;
      return;
    }
    const m = CAR_MODELS2[car.model] || CAR_MODELS2.sedan;
    const up = k.ArrowUp || k.w || k.up, dn = k.ArrowDown || k.s || k.down, lf = k.ArrowLeft || k.a || k.left, rt = k.ArrowRight || k.d || k.right;
    const steer = (lf ? 1 : 0) - (rt ? 1 : 0);
    if (up) car.v += (car.v < 0 ? 22 : m.accel) * dt;
    else if (dn) car.v -= (car.v > 0.5 ? 22 : m.accel * 0.6) * dt;
    else car.v *= Math.pow(0.5, dt);
    if (steer) {
      const sp = Math.abs(car.v), grip = Math.min(1, sp / 4) * (1 - 0.45 * Math.min(1, sp / m.top));
      car.a += steer * 2.4 * grip * Math.sign(car.v || 1) * dt;
    }
    if (k[" "] || k.Shift) car.v *= Math.pow(0.05, dt);
    car.v = Math.max(-7, Math.min(m.top, car.v));
    const nx = car.x + Math.cos(car.a) * car.v * dt, ny = car.y + Math.sin(car.a) * car.v * dt;
    const hit = (x, y) => [[2.1, 0], [-2.1, 0], [0, 0.9], [0, -0.9]].some(([f, s]) => solidAt(x + Math.cos(car.a) * f - Math.sin(car.a) * s, y + Math.sin(car.a) * f + Math.cos(car.a) * s));
    if (!hit(nx, ny)) {
      C.meter = (C.meter || 0) + Math.hypot(nx - car.x, ny - car.y);
      car.x = nx;
      car.y = ny;
    } else if (!hit(nx, car.y)) {
      car.x = nx;
      car.v *= Math.pow(0.4, dt * 4);
    } else if (!hit(car.x, ny)) {
      car.y = ny;
      car.v *= Math.pow(0.4, dt * 4);
    } else {
      if (Math.abs(car.v) > 12) bump();
      car.v *= -0.15;
    }
    for (const c of C.ai) {
      const p = c.p;
      if (!p || c.ghost > 0) continue;
      const d = Math.hypot(p.x - car.x, p.y - car.y);
      if (d < 3.6) {
        const ux = (car.x - p.x) / (d || 1), uy = (car.y - p.y) / (d || 1);
        car.x += ux * (3.6 - d);
        car.y += uy * (3.6 - d);
        if (Math.abs(car.v) > 7) bump();
        car.v *= 0.4;
      }
    }
    S.cx = car.x;
    S.cy = car.y;
    S.ca = car.a;
    const wx = currentWeather();
    audioTick("city", { hour: S.hour, car, top: m.top, gas: !!up, skid: !!(k[" "] || k.Shift), rain: wx.kind === "rain" || wx.kind === "storm" ? wx.amt : 0 });
    updateAI(dt);
    updatePeds(dt);
    let best = null;
    for (const p of C.places) {
      const d = Math.hypot(p.ex - car.x, p.ey - car.y);
      if (d < 11 && (!best || d < best.d)) best = { p, d };
    }
    C.near = best ? best.p : null;
    const pr = document.getElementById("prompt");
    if (pr) {
      if (C.near) {
        pr.hidden = false;
        pr.querySelector("span").textContent = Math.abs(car.v) > 4 ? `Slow down to stop at ${C.near.name}` : `Go to ${C.near.name}`;
      } else pr.hidden = true;
    }
  }
  var lastBump = 0;
  function bump() {
    const t = performance.now();
    if (t - lastBump < 1500) return;
    lastBump = t;
    sfx("bump");
    UI.toast && UI.toast("Bump. Careful out there.", "bad");
  }
  function investDialog(p, id) {
    const c = cityOf(id), mine = holdings().filter((h2) => h2.city === id);
    const run = (f) => () => {
      const r = f();
      if (r) toast(r, "bad");
      UI.afterAction();
    };
    const L2 = listings(id);
    const lines = L2.map((t) => `${t.name} (${t.units}): ${money(t.price)}, rents for about ${money(t.rentMo)} a month. ${t.blurb}`).join("\n");
    const ch = [];
    for (const t of L2) {
      const down = Math.round(t.price * DOWN + t.price * 0.02), mort = payment(t.price * (1 - DOWN));
      ch.push({ label: `Buy the ${t.name.toLowerCase()}: ${money(down)} down, ${money(Math.round(mort))}/mo mortgage`, fn: run(() => buyProperty(id, t.id)) });
    }
    for (const h2 of mine) ch.push({ label: `Sell your ${h2.name.split(",")[0].toLowerCase()} (worth ${money(h2.value)}, owe ${money(h2.loan)})`, fn: run(() => sellProperty(h2.id)) });
    UI.showDialog({ name: `${c.name} listings`, role: "Commercial and residential real estate", text: `Mortgages are 25% down at ${(RATE * 100).toFixed(2)}% for 30 years, paid from your personal account. Rent comes in monthly; tenants come and go.

${lines}`, choices: ch });
  }
  function cityInteract() {
    if (C.near && Math.abs(C.car.v) <= 4) {
      C.car.v = 0;
      openPlace(C.near);
    }
  }
  function cityTarget(id) {
    C.target = id ? C.places.find((p) => p.id === id) : null;
  }
  function cityZoom(d) {
    C.zoom = Math.max(0.26, Math.min(1.1, C.zoom * (d > 0 ? 1.12 : 1 / 1.12)));
  }
  function inFront(c, f) {
    const ahead = c.x >= f[2] - 0.05 || c.y <= f[1] + 0.05, behind = c.x <= f[0] + 0.05 || c.y >= f[3] - 0.05;
    if (ahead && !behind) return true;
    if (behind && !ahead) return false;
    return c.x - c.y >= (f[0] + f[2]) / 2 - (f[1] + f[3]) / 2;
  }
  function drawCity(ctx, cw, ch, dpr) {
    if (C.loading) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawLoading(ctx, cw, ch);
      return;
    }
    const z = C.zoom, car = C.car;
    const [px, py] = P2(car.x, car.y);
    const lead = Math.max(-1, Math.min(1, car.v / 18));
    const [lx, ly] = P2(car.x + Math.cos(car.a) * 40 * lead, car.y + Math.sin(car.a) * 40 * lead);
    C.camX = C.camX == null ? lx : C.camX + (lx - C.camX) * 0.08;
    C.camY = C.camY == null ? ly : C.camY + (ly - C.camY) * 0.08;
    const ox = Math.round(cw / 2 - C.camX * z), oy = Math.round(ch / 2 - C.camY * z);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = COL.grass;
    ctx.fillRect(0, 0, cw, ch);
    const zk = Math.round(z * 100) / 100;
    const c0 = Math.floor(-ox / CH), c1 = Math.floor((cw - ox) / CH), r0 = Math.floor(-oy / CH), r1 = Math.floor((ch - oy) / CH);
    for (let cx = c0; cx <= c1; cx++) for (let cy = r0; cy <= r1; cy++) ctx.drawImage(chunk(cx, cy, zk), ox + cx * CH, oy + cy * CH);
    const dark = darkness(G2.S.hour);
    C.dark = dark;
    if (dark > 0) {
      ctx.fillStyle = `rgba(10,16,44,${0.62 * dark})`;
      ctx.fillRect(0, 0, cw, ch);
    }
    const toS = (x, y, zz = 0) => {
      const [sx, sy] = P2(x, y, zz);
      return [ox + sx * z, oy + sy * z];
    };
    C.ox = ox;
    C.oy = oy;
    C.cw = cw;
    C.ch = ch;
    if (dark > 0) groundLights(ctx, cw, ch, dark, ox, oy, z);
    for (const p of C.places) {
      const [sx, sy] = toS(p.ex, p.ey);
      if (sx < -60 || sy < -60 || sx > cw + 60 || sy > ch + 60) continue;
      const on = C.near === p, pulse = 0.5 + Math.sin(C.t * 3) * 0.2;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(1, 0.5);
      ctx.strokeStyle = on ? `rgba(240,200,90,${0.6 + pulse * 0.4})` : "rgba(240,200,90,0.55)";
      ctx.lineWidth = 3 / 0.5 * Math.min(1, z + 0.2);
      ctx.beginPath();
      ctx.arc(0, 0, 6 * PPM * z * 0.5, 0, 7);
      ctx.stroke();
      ctx.restore();
    }
    const view = [-ox / z - 1400, -oy / z - 900, (cw - ox) / z + 1400, (ch - oy) / z + 1800];
    const items = [];
    for (const s of C.sprites) {
      const [sx, sy] = P2(s.x, s.y);
      if (sx < view[0] || sx > view[2] || sy < view[1] || sy > view[3]) continue;
      items.push(s);
    }
    const movers = [{ car, x: car.x, y: car.y, me: true }];
    for (const c of C.ai) if (c.p) movers.push({ car: { ...c.p, model: c.model, color: c.color }, x: c.p.x, y: c.p.y });
    for (const p of C.peds) movers.push({ ped: p, x: p.x, y: p.y });
    const list2 = items.slice();
    for (const mv of movers) {
      const [sx, sy] = P2(mv.x, mv.y);
      if (sx < view[0] || sx > view[2] || sy < view[1] || sy > view[3]) continue;
      const X = mv.x + mv.y;
      let at = 0;
      for (let i = 0; i < list2.length; i++) {
        const it = list2[i];
        if (!it.foot) {
          if (it.x - it.y < mv.x - mv.y) at = i + 1;
          continue;
        }
        const f = it.foot;
        if (X < f[0] + f[1] - 3 || X > f[2] + f[3] + 3) continue;
        if (inFront(mv, f)) at = i + 1;
      }
      list2.splice(at, 0, mv);
    }
    const pscale = z * PPM / 144;
    const [csx, csy] = toS(car.x, car.y);
    let passed = false, hidden = false;
    for (const it of list2) {
      if (it.me) passed = true;
      if (it.model) {
        const b = C.meta.buildings[it.model], im = b && img("b_" + it.model);
        if (!im) continue;
        const [sx, sy] = toS(it.x, it.y), x0 = sx - b.ox * z, y0 = sy - b.oy * z;
        if (x0 > cw || y0 > ch || x0 + b.w * z < 0 || y0 + b.h * z < 0) continue;
        let want = 1;
        if (passed) {
          const f = it.foot, top = it.tree ? 9 : b.top || 20;
          const pts = [[f[0], f[1]], [f[2], f[1]], [f[2], f[3]], [f[0], f[3]]].flatMap(([x, y]) => [toS(x, y, 0), toS(x, y, top)]);
          const X0 = Math.min(...pts.map((q) => q[0])), X1 = Math.max(...pts.map((q) => q[0])), Y0 = Math.min(...pts.map((q) => q[1])), Y1 = Math.max(...pts.map((q) => q[1]));
          if (csx > X0 - 6 && csx < X1 + 6 && csy - 12 > Y0 && csy - 12 < Y1 && inHull(pts, csx, csy - 12, 6)) {
            want = it.tree ? 0.45 : 0.2;
            hidden = true;
          }
        }
        it.fa = it.fa == null ? want : it.fa + (want - it.fa) * Math.min(1, C.dt * 10 || 0.2);
        const fade = it.fa;
        if (fade < 0.99) ctx.globalAlpha = fade;
        const nim = dark > 0.02 && b.night ? img("b_" + it.model + "_n") : null;
        if (nim) {
          if (dark < 0.98) {
            ctx.globalAlpha = fade;
            ctx.drawImage(im, x0, y0, b.w * z, b.h * z);
          }
          ctx.globalAlpha = fade * dark;
          ctx.drawImage(nim, x0, y0, b.w * z, b.h * z);
        } else if (dark > 0.1) {
          const d = dstep(dark);
          ctx.drawImage(dimmed("b" + it.model, im.width, im.height, d, (c) => c.drawImage(im, 0, 0)), x0, y0, b.w * z, b.h * z);
        } else ctx.drawImage(im, x0, y0, b.w * z, b.h * z);
        ctx.globalAlpha = 1;
      } else if (it.car) {
        const [sx, sy] = toS(it.x, it.y);
        if (!it.me && (sx < -120 || sx > cw + 120 || sy < -120 || sy > ch + 120)) continue;
        if (it.me) {
          ctx.save();
          ctx.translate(sx, sy);
          ctx.scale(1, 0.5);
          ctx.strokeStyle = "rgba(240,200,90,0.85)";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 3.6 * PPM * z, 0, 7);
          ctx.stroke();
          ctx.restore();
        }
        drawCar(ctx, it.car, sx, sy, z, dark > 0.1 ? dstep(dark) : 0);
      } else if (it.ped) {
        const [sx, sy] = toS(it.x, it.y);
        if (sx < -60 || sx > cw + 60 || sy < -10 || sy > ch + 140) continue;
        const fr = it.ped.stop > 0 ? 0 : 1 + Math.floor(it.ped.wt * 8) % 6;
        if (dark > 0.1) {
          const d = dstep(dark), L2 = it.ped.look, dir = pedDir(it.ped);
          if (!it.ped.key) it.ped.key = JSON.stringify(L2);
          try {
            const cv = dimmed("p" + it.ped.key + dir + fr, 240, 420, d, (c) => {
              if (!drawChar(c, L2, dir, fr, 120, 380, 1)) throw 0;
            });
            ctx.drawImage(cv, sx - 120 * pscale, sy - 380 * pscale, 240 * pscale, 420 * pscale);
          } catch (e) {
          }
        } else drawChar(ctx, it.ped.look, pedDir(it.ped), fr, sx, sy, pscale);
      }
    }
    if (hidden) {
      ctx.globalAlpha = 0.5;
      drawCar(ctx, car, csx, csy, z, dark > 0.1 ? dstep(dark) : 0);
      ctx.globalAlpha = 1;
    }
    if (C.dark < 0.05) {
      ctx.save();
      for (let k = 0; k < 5; k++) {
        const wx = (hash2(k * 7.3) * 2200 + C.t * 6 * (1 + hash2(k) * 0.6)) % 2400 - 300, wy = hash2(k * 3.1) * 1600 - 200;
        const [sx, sy] = [ox + (wx - 900) * z + (C.camX || 0) * z * 0, oy + wy * z];
        const R2 = (380 + hash2(k * 5.7) * 420) * z, g = ctx.createRadialGradient(sx, sy, R2 * 0.15, sx, sy, R2);
        g.addColorStop(0, "rgba(28,38,60,0.13)");
        g.addColorStop(1, "rgba(28,38,60,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(sx, sy, R2, R2 * 0.55, 0, 0, 7);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.font = '600 12px "Public Sans", sans-serif';
    ctx.textAlign = "center";
    for (const p of C.places) {
      const [sx, sy] = toS(p.ex, p.ey, 7);
      if (sx < -80 || sy < -80 || sx > cw + 80 || sy > ch + 80) continue;
      const d = Math.hypot(p.ex - car.x, p.ey - car.y), on = C.near === p, show = on || d < 70 || z < 0.55 || C.target === p;
      ctx.fillStyle = on || C.target === p ? "#c9a23a" : "rgba(19,40,74,0.88)";
      ctx.beginPath();
      ctx.arc(sx, sy, 7, 0, 7);
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.stroke();
      if (show) {
        const t = p.name, tw = ctx.measureText(t).width + 14;
        ctx.fillStyle = "rgba(19,40,74,0.88)";
        ctx.beginPath();
        ctx.roundRect(sx - tw / 2, sy - 32, tw, 20, 4);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.fillText(t, sx, sy - 18);
      }
    }
    if (C.target) {
      const [tx, ty] = toS(C.target.ex, C.target.ey), [cx, cy] = toS(car.x, car.y);
      const dx = tx - cx, dy = ty - cy, dist = Math.hypot(C.target.ex - car.x, C.target.ey - car.y);
      if (dist < 12) C.target = null;
      else {
        const a = Math.atan2(dy, dx);
        ctx.save();
        ctx.translate(cx + Math.cos(a) * 60, cy - 20 + Math.sin(a) * 60);
        ctx.rotate(a);
        ctx.fillStyle = "#c9a23a";
        ctx.strokeStyle = "#13284a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(-8, -10);
        ctx.lineTo(-3, 0);
        ctx.lineTo(-8, 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = "rgba(19,40,74,0.88)";
        const t = `${C.target.name} \xB7 ${Math.round(dist)} m`, tw = ctx.measureText(t).width + 16;
        ctx.beginPath();
        ctx.roundRect(cw / 2 - tw / 2, 14, tw, 24, 5);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.fillText(t, cw / 2, 30);
      }
    }
    drawMinimap(ctx, cw, ch);
    ctx.textAlign = "left";
    ctx.font = '700 22px "Public Sans", sans-serif';
    ctx.fillStyle = "rgba(19,40,74,0.85)";
    ctx.beginPath();
    ctx.roundRect(16, ch - 58, 112, 42, 8);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillText(`${Math.round(Math.abs(car.v) * 2.237)}`, 28, ch - 29);
    ctx.font = '600 12px "Public Sans", sans-serif';
    ctx.fillText("mph", 72, ch - 29);
  }
  function buildMinimap() {
    const s = 0.15, W22 = (MAP2.w + MAP2.h) * KX * s + 8, H2 = (MAP2.w + MAP2.h) * KY * s + 8;
    const c = document.createElement("canvas");
    c.width = Math.ceil(W22);
    c.height = Math.ceil(H2);
    const x = c.getContext("2d");
    const o = [4, MAP2.h * KY * s + 4];
    const q = (wx, wy) => [o[0] + (wx + wy) * KX * s, o[1] + (wx - wy) * KY * s];
    const rr = (r, f) => {
      x.beginPath();
      [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]].forEach(([a, b], i) => {
        const [u, v] = q(a, b);
        i ? x.lineTo(u, v) : x.moveTo(u, v);
      });
      x.closePath();
      x.fillStyle = f;
      x.fill();
    };
    rr([0, 0, MAP2.w, MAP2.h], "#5d7a48");
    rr([RIVER2.x0, 0, RIVER2.x1, MAP2.h], "#3d6f91");
    for (const r of C.water) rr([Math.max(0, r[0]), Math.max(0, r[1]), Math.min(MAP2.w, r[2]), Math.min(MAP2.h, r[3])], "#3d6f91");
    for (const b of BLOCKS2) if (b.kind !== "water") rr(lotRect(b, -1), b.kind === "park" ? "#7aa55c" : b.kind === "beach" ? "#e6d6a8" : "#b9b3a6");
    for (const m of MEGAS2) rr(megaRect(m), m.ground === "lot" ? "#8a8f96" : "#7aa55c");
    for (const e of C.edges) rr(e.y === e.y2 ? [e.x - 9, e.y - 9, e.x2 + 9, e.y + 9] : [e.x - 9, e.y - 9, e.x + 9, e.y2 + 9], "#3d4147");
    C.mini = { c, q, s };
  }
  function drawMinimap(ctx, cw, ch) {
    const M = C.mini;
    if (!M) return;
    const w = Math.min(260, cw * 0.3), sc = w / M.c.width, h2 = M.c.height * sc, x0 = cw - w - 14, y0 = ch - h2 - 14;
    ctx.save();
    ctx.fillStyle = "rgba(19,40,74,0.85)";
    ctx.beginPath();
    ctx.roundRect(x0 - 6, y0 - 6, w + 12, h2 + 12, 10);
    ctx.fill();
    ctx.drawImage(M.c, x0, y0, w, h2);
    for (const p of C.places) {
      const [u2, v2] = M.q(p.ex, p.ey);
      ctx.fillStyle = p === C.target ? "#ffd76a" : p.kind === "agency" ? "#f2f1ec" : "#c9a23a";
      ctx.fillRect(x0 + u2 * sc - 1.5, y0 + v2 * sc - 1.5, 3, 3);
    }
    const [u, v] = M.q(C.car.x, C.car.y);
    ctx.fillStyle = "#ef7d72";
    ctx.beginPath();
    ctx.arc(x0 + u * sc, y0 + v * sc, 4, 0, 7);
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
    C.miniRect = [x0, y0, w, h2];
  }
  function tickCity(dt) {
    C.t += dt;
    C.dt = dt;
  }
  function unreachablePlaces() {
    const st2 = 2, W3 = Math.ceil(MAP2.w / st2), H = Math.ceil(MAP2.h / st2), seen = new Uint8Array(W3 * H);
    const start = C.places.find((p) => !solidAt(p.ex, p.ey));
    if (!start) return C.places.map((p) => p.id);
    const q = [[Math.round(start.ex / st2), Math.round(start.ey / st2)]];
    seen[q[0][1] * W3 + q[0][0]] = 1;
    while (q.length) {
      const [x, y] = q.pop();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W3 || ny >= H || seen[ny * W3 + nx]) continue;
        if (solidAt(nx * st2, ny * st2)) continue;
        seen[ny * W3 + nx] = 1;
        q.push([nx, ny]);
      }
    }
    return C.places.filter((p) => {
      const x = Math.round(p.ex / st2), y = Math.round(p.ey / st2);
      for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) if (seen[(y + dy) * W3 + x + dx]) return false;
      return true;
    }).map((p) => p.id + (solidAt(p.ex, p.ey) ? " (solid)" : ""));
  }
  var SUN = { day: -1, rise: 6.6, set: 18.7 };
  function sunTimes() {
    const S = G2.S;
    if (S && SUN.day !== S.day) {
      const d = gameDate(S.day), doy = (d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 864e5, k = Math.cos((doy - 172) / 365.25 * 2 * Math.PI);
      SUN = { day: S.day, rise: 6.6 - 0.85 * k, set: 18.7 + 1.9 * k };
    }
    return SUN;
  }
  var darkness = (h2) => {
    const { rise, set } = sunTimes();
    return h2 >= set + 0.2 ? Math.min(1, (h2 - set - 0.2) / 1.2) : h2 < rise - 1 ? 1 : h2 < rise + 0.2 ? (rise + 0.2 - h2) / 1.2 : 0;
  };
  var dimC = /* @__PURE__ */ new Map();
  var dstep = (d) => Math.round(d * 4) / 4;
  function dimmed(key, w, h2, d, paint) {
    const k = key + "@" + d;
    let c = dimC.get(k);
    if (c) {
      dimC.delete(k);
      dimC.set(k, c);
      return c;
    }
    c = document.createElement("canvas");
    c.width = Math.ceil(w);
    c.height = Math.ceil(h2);
    const x = c.getContext("2d");
    paint(x);
    x.globalCompositeOperation = "source-atop";
    x.fillStyle = `rgba(14,20,46,${(0.55 * d).toFixed(3)})`;
    x.fillRect(0, 0, c.width, c.height);
    dimC.set(k, c);
    while (dimC.size > 420) dimC.delete(dimC.keys().next().value);
    return c;
  }
  var poolImg = null;
  function poolSprite() {
    if (poolImg) return poolImg;
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.45, "rgba(255,255,255,0.45)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return poolImg = c;
  }
  var tinted = /* @__PURE__ */ new Map();
  function poolTint(col) {
    let c = tinted.get(col);
    if (c) return c;
    c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d");
    x.drawImage(poolSprite(), 0, 0);
    x.globalCompositeOperation = "source-in";
    x.fillStyle = `rgb(${col})`;
    x.fillRect(0, 0, 128, 128);
    tinted.set(col, c);
    return c;
  }
  function groundLights(ctx, cw, ch, dark, ox, oy, z) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const lamp = poolTint("255,178,96"), head = poolTint("255,238,200");
    const pool = (spr, x, y, r, a) => {
      const [sx, sy] = P2(x, y);
      const X = ox + sx * z, Y = oy + sy * z, R2 = r * PPM * z;
      if (X < -R2 || Y < -R2 || X > cw + R2 || Y > ch + R2) return;
      ctx.globalAlpha = a;
      ctx.drawImage(spr, X - R2, Y - R2 / 2, R2 * 2, R2);
    };
    for (let i = 0; i <= GRID2.cols; i++) for (let j = 0; j <= GRID2.rows; j++) {
      const [x, y] = node(i, j);
      for (const [dx, dy] of [[9, 9], [-9, -9], [9, -9], [-9, 9]]) pool(lamp, x + dx, y + dy, 7, 0.34 * dark);
    }
    for (const c of [C.car, ...C.ai.map((c2) => c2.p).filter(Boolean)]) {
      for (const d of [5, 9, 13]) pool(head, c.x + Math.cos(c.a) * d, c.y + Math.sin(c.a) * d, 2.2 + d * 0.22, 0.16 * dark);
    }
    ctx.restore();
  }
  function drawCityLights(ctx, cw, ch) {
    const h2 = G2.S.hour, z = C.zoom, ox = C.ox, oy = C.oy;
    if (ox == null) return;
    const dark = darkness(h2);
    if (dark < 1) {
      ctx.save();
      ctx.globalCompositeOperation = "soft-light";
      ctx.fillStyle = `rgba(255,196,140,${0.35 * (1 - dark)})`;
      ctx.fillRect(0, 0, cw, ch);
      ctx.restore();
    }
    const g = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.45, cw / 2, ch / 2, Math.max(cw, ch) * 0.75);
    g.addColorStop(0, "rgba(10,16,30,0)");
    g.addColorStop(1, `rgba(10,16,30,${0.28 + dark * 0.2})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cw, ch);
  }

  // src/ui/world.ts
  var { G: G3, gameDate: gameDate2, isWeekend: isWeekend2, FIRST: FIRST2, LAST: LAST2, PRIMES: PRIMES2, LOOK: LOOK2, WORKSTREAMS: WORKSTREAMS2, BUYERS: BUYERS3, AGENCIES: AGENCIES3, genCandidate: genCandidate2, titleOf: titleOf2, clamp: clamp2, hash01: hash012 } = api_exports;
  var doAction2 = (n, arg) => {
    const r = doAction(n, arg);
    UI.afterAction();
    return r;
  };
  var pick3 = (a) => a[Math.floor(Math.random() * a.length)];
  var toast2 = (t, k) => toast(t, k);
  var setMode2 = (m) => UI.setMode(m);
  var confirmSleep = () => UI.confirmSleep();
  var showDialog = (d) => UI.showDialog(d);
  var W2 = { scene: null, def: null, keys: {}, t: 0, dir: "se", moving: false, walkT: 0, running: false, last: 0, near: null, dialogOpen: false, fade: 0, data: null, imgs: /* @__PURE__ */ new Map(), ready: false };
  var SCENE_ROOT = "assets/scenes/";
  function loadWorldData() {
    if (W2.data) return Promise.resolve(W2.data);
    return Promise.all([fetch(SCENE_ROOT + "scenes.json").then((r) => r.json()), loadCity()]).then(([d]) => {
      W2.data = d;
      W2.ready = true;
      return d;
    });
  }
  function img2(name) {
    let i = W2.imgs.get(name);
    if (!i) {
      i = new Image();
      i.src = SCENE_ROOT + name + ".webp";
      W2.imgs.set(name, i);
    }
    return i;
  }
  function preloadScene(d) {
    img2(d.img);
    img2(d.atlas);
    if (d.keep) {
      img2(d.bare);
      img2(d.shadows);
    }
  }
  var hashStr = hash012;
  function randomNameSeed(n) {
    return FIRST2[Math.floor(hashStr(n) * FIRST2.length)] + " " + LAST2[Math.floor(hashStr(n + 0.5) * LAST2.length)];
  }
  function randomLookSeed(n) {
    let k = 0;
    return makeLook(() => hashStr(n + k++ * 7.31));
  }
  var weekend = () => isWeekend2(G3.S.day);
  function todaysOffice() {
    return BUYERS3[G3.S.day * 7 % BUYERS3.length];
  }
  var agencyName2 = (b) => (AGENCIES3.find((a) => a.id === b.agency) || {}).name || b.agency;
  var workout = { label: "Work out (90 min)", fn: () => doAction2("workout") };
  var LOGIC = {
    apartment: () => ({
      acts: { bed: { label: "Sleep until morning", fn: () => confirmSleep() }, desk: { label: "Open your laptop", fn: () => setMode2("desk") }, chair: { label: "Open your laptop", fn: () => setMode2("desk") }, shelf: { label: "Change clothes", fn: () => UI.openWardrobe() } },
      npcs: []
    }),
    gym: (d) => {
      const npcs = [{
        name: "Coach Dre",
        role: "Trainer",
        spot: "coach",
        look: { skin: "#5e3a24", hair: "Buzz", hairColor: "#1c1a19", outfit: "Polo", outfitColor: "#6b2d3a" },
        talk: () => ({ text: pick3(["Energy is a muscle. Train it every day and your ceiling keeps rising. Skip two days and it starts to slip.", "Founders who skip the gym burn out by year two. Do not be that founder.", "Consistency beats intensity. Show up tomorrow."]) })
      }];
      {
        const h2 = G3.S.hour, n = h2 < 5.5 || h2 >= 22 ? 0 : h2 < 9 || h2 >= 17 && h2 < 20 ? 3 : h2 >= 11.5 && h2 < 13.5 ? 2 : 1;
        ["tm1", "tm3", "tm0", "tm2"].slice(0, n).forEach((id, k) => {
          const t = (d.props || []).find((p) => p.id === id);
          if (!t) return;
          const sd = G3.S.day * 11 + k * 5 + 3;
          npcs.push({ name: randomNameSeed(sd), role: "Member", at: { x: t.x + 0.3, y: t.y - 0.1 }, face: "nw", treadmill: true, look: randomLookSeed(sd), talk: () => ({ text: pick3(["Can not talk, interval set.", "Mile four. Ask me after.", "Morning. Big pitch today?"]) }) });
        });
      }
      if (G3.S.day % 3 === 0) npcs.push({
        name: randomNameSeed(G3.S.day * 5),
        role: "VP of Growth, " + PRIMES2[G3.S.day % PRIMES2.length],
        spot: "npc",
        look: randomLookSeed(G3.S.day),
        talk: () => ({ text: "You run a small business? We always need small business partners for our subcontracting goals. Let us talk.", choices: [{ label: "Pitch your company", fn: () => doAction2("network") }] })
      });
      return { acts: { tm0: workout, tm1: workout, tm2: workout, tm3: workout, rack: { label: "Squat rack", fn: () => UI.showDialog({ name: "Squat rack", role: "Free weights", text: "A full workout builds fitness. The power lift challenge is a quick timing game that builds lift mastery and can leave you pumped.", choices: [{ label: "Work out (90 min)", fn: () => doAction2("workout") }, { label: "Power lift challenge (30 min)", fn: () => UI.openMinigame("lift") }] }) }, bench: { label: "Bench press (90 min)", fn: () => doAction2("workout") } }, npcs };
    },
    coffee: (d) => {
      const npcs = [
        {
          name: "Mo",
          role: "Barista",
          spot: "barista",
          r: 1.9,
          look: { skin: "#d39b72", hair: "Bun", hairColor: "#4a2f1d", outfit: "Polo", outfitColor: "#2f5d50" },
          talk: () => ({ text: "The usual? Half the Beltway runs on our cold brew.", choices: [{ label: "Buy a coffee ($6)", fn: () => doAction2("coffee") }] })
        },
        {
          name: randomNameSeed(G3.S.day + 1),
          role: "Industry BD lead",
          spot: "npc",
          sit: true,
          look: randomLookSeed(G3.S.day + 1),
          talk: () => ({ text: "Half of this coffee shop is cleared and the other half is trying to be. Who are you with?", choices: [{ label: "Network", fn: () => doAction2("network") }] })
        }
      ];
      const h2 = G3.S.hour, busy = h2 >= 7 && h2 < 10 || h2 >= 11.5 && h2 < 14, seats = ["c2", "c5", "c4"].map((id) => (d.props || []).find((p) => p.id === id)).filter(Boolean);
      const LINES = ["Do not tell anyone, but the RFP slipped again.", "Third coffee today. Orals at two.", "My clearance came through last week. Finally.", "Our recompete is next spring. Nobody is sleeping.", "I hear the Navy is moving everything to the cloud. Again."];
      seats.slice(0, h2 < 6 || h2 >= 20 ? 0 : busy ? 3 : 1).forEach((c, k) => {
        const sd = G3.S.day * 7 + k * 3 + 11;
        npcs.push({ name: randomNameSeed(sd), role: "Regular", at: { x: c.x, y: c.y }, sit: true, look: randomLookSeed(sd), talk: () => ({ text: LINES[(G3.S.day + k) % LINES.length], choices: [] }) });
      });
      if (G3.S.day % 2 === 1) npcs.push({
        name: randomNameSeed(G3.S.day + 2),
        role: "Job seeker",
        spot: "seeker",
        sit: true,
        look: randomLookSeed(G3.S.day + 2),
        talk: () => ({ text: "I am looking for my next role. Are you hiring?", choices: [{ label: "Take their resume", fn: () => {
          if (G3.S.candidates.some((c2) => c2.name === randomNameSeed(G3.S.day + 2))) {
            toast2("You already have their resume.");
            return;
          }
          const c = genCandidate2();
          c.name = randomNameSeed(G3.S.day + 2);
          c.look = randomLookSeed(G3.S.day + 2);
          c.met = true;
          c.known = true;
          G3.S.candidates.unshift(c);
          toast2(`${c.name} is under People you have met in Hiring`);
          UI.afterAction();
        } }] })
      });
      return { acts: {}, npcs };
    },
    agency: (d) => {
      const b = todaysOffice(), closed = weekend();
      const npcs = [{
        name: "Officer Hale",
        role: "Federal Protective Service",
        spot: "guard",
        look: { skin: "#b07650", hair: "Buzz", hairColor: "#1c1a19", outfit: "Suit", outfitColor: "#20242c" },
        talk: () => ({ text: closed ? "Building is closed on weekends. Come back Monday." : `Visitor badge? ${b.short} is hosting today's industry day. Main hall, straight ahead.` })
      }];
      if (!closed) npcs.push({
        name: randomNameSeed(G3.S.day * 3),
        role: `Contracting Officer, ${b.short}`,
        spot: "co",
        look: randomLookSeed(G3.S.day * 3),
        talk: () => ({
          text: `I can't talk about active solicitations. What I can tell you is what ${b.name} at ${agencyName2(b)} cares about. Read our forecast and come to industry days. Our relationship today: ${Math.round(rel(b.id))}/100.`,
          choices: [{ label: "Ask about their priorities", fn: () => doAction2("research", b.id) }]
        })
      });
      if (!closed && G3.S.hour >= 9 && G3.S.hour < 15 && d) {
        const pod = d.spots.podium;
        if (pod) npcs.push({
          name: randomNameSeed(G3.S.day * 9 + 1),
          role: `Program Manager, ${b.short}`,
          at: { x: pod.x, y: pod.y - 0.5 },
          face: "sw",
          look: randomLookSeed(G3.S.day * 9 + 1),
          talk: () => ({ text: "Slides will be posted to SAM. Questions in writing, please, by the deadline." })
        });
        let k = 0;
        for (const r of (d.props || []).filter((p) => p.kind === "chair_row")) for (let i = 0; i < 5; i++) {
          const sd = G3.S.day * 31 + k++ * 7;
          if (hashStr(sd) > 0.45) continue;
          npcs.push({
            name: randomNameSeed(sd),
            role: "Contractor",
            at: { x: r.foot[0] + 0.26 + i * 0.53, y: (r.foot[1] + r.foot[3]) / 2 },
            sit: true,
            face: "ne",
            look: randomLookSeed(sd),
            talk: () => ({ text: pick3(["Do you know if this one is a set-aside?", "We are teaming with a large prime on this. You?", "Here for the free coffee and the attendee list.", "This is the third industry day for the same requirement."]) })
          });
        }
      }
      return {
        acts: closed ? {} : { podium: { label: `Attend ${b.short} industry day (3h)`, fn: () => {
          if (G3.S.hour < 9 || G3.S.hour > 15) {
            toast2("Industry days run 9 AM to 3 PM.", "bad");
            return;
          }
          doAction2("industryDay", b.id);
        } } },
        npcs
      };
    },
    office: (d) => {
      const seats = d.spots.seats || [];
      const day2 = gameDate2(G3.S.day).getDay();
      const present = weekend() ? [] : G3.S.employees.filter((e) => e.mode === "onsite" || e.mode === "hybrid" && [2, 3, 4].includes(day2));
      const npcs = present.slice(0, seats.length + 6).map((e, i) => ({ emp: e.id, fn: e.fn, name: e.name, role: titleOf2(e), office: true, seat: seats[i] || null, at: seats[i] || d.spots.spawn, sit: i < seats.length, look: dressFor(e.look, e.id), talk: () => empDialog(e) }));
      return { acts: { mydesk: { label: "Sit at your desk", fn: () => setMode2("desk") }, mychair: { label: "Sit at your desk", fn: () => setMode2("desk") }, bar: { label: "Grab a coffee ($6)", fn: () => doAction2("coffee") } }, npcs };
    },
    street: () => {
      const npcs = [];
      for (let i = 0; i < 6; i++) {
        const sd = G3.S.day * 10 + i, far = i % 2 === 1;
        npcs.push({
          name: randomNameSeed(sd),
          role: "Commuter",
          at: { x: 2 + hashStr(sd) * 30, y: far ? 1.6 + hashStr(sd + 4) * 1.6 : 9.6 + hashStr(sd + 4) * 1.4 },
          look: randomLookSeed(sd),
          wander: true,
          vx: (hashStr(sd + 3) < 0.5 ? -1 : 1) * (0.7 + hashStr(sd + 5) * 0.6),
          talk: () => ({ text: pick3(["Is it just me, or is every building around here a contractor?", "Did you see the new forecast? Everyone is chasing the same cyber recompete.", "I am on my way to an orals presentation. Wish me luck.", "Continuing resolution again. Nobody is awarding anything until spring."]) })
        });
      }
      return { acts: {}, npcs };
    }
  };
  function empDialog(e) {
    const mood = e.morale > 75 ? "happy" : e.morale > 50 ? "steady" : e.morale > 30 ? "frustrated" : "about to quit";
    const lines = {
      happy: ["Honestly, best job I have had. The team is great.", "Things are moving. I like that you are building something real."],
      steady: ["Busy week, but it is fine.", "Could use a little more direction on priorities, but I am good."],
      frustrated: ["I feel like I am on the bench more than I am working.", "I was promised a hybrid schedule, and it is not working for me."],
      "about to quit": ["Can we talk? I have been getting a lot of recruiter calls.", "I am not sure this is working out."]
    };
    const asg = e.assign.startsWith("c:") ? (G3.S.contracts.find((c) => "c:" + c.id === e.assign) || {}).title : WORKSTREAMS2[e.assign]?.name;
    const tr = traitOf(e), TL = {
      teamPlayer: ["I organized a lunch for the team on Thursday. You should come.", "Whatever the team needs, I am in."],
      ambitious: ["I have been thinking about where I want to be in two years. Hint: your office.", "Any chance I can lead the next proposal?"],
      gossip: ["Did you hear who is feuding in accounting? Never mind. You will hear.", "I am not saying anything. But I am saying something."],
      loner: ["Headphones on means I am in the zone.", "Mm-hm."],
      hothead: ["If one more person schedules a 4:30 PM meeting, I swear...", "I am calm. I am very calm."],
      mentor: ["I have been helping the new folks get up to speed. They are good.", "Remember to take a real lunch break sometimes."],
      perfectionist: ["I rewrote the status report. Twice. It needed it.", "Someone used Comic Sans in a deliverable. I handled it."]
    }[tr] || [];
    const say = Math.random() < 0.35 ? pickQuip({ fn: e.fn }) : Math.random() < 0.5 && TL.length ? pick3(TL) : pick3(lines[mood]);
    const tk = G3.S.day + ":" + e.id, joked = (W2.joked || (W2.joked = {}))[tk];
    const choices = [{ label: "Check in", fn: () => doAction2("talk", e.id) }];
    if (!joked) choices.push({ label: "Tell a dad joke", fn: () => {
      W2.joked[tk] = 1;
      const J = ["Why did the contracting officer bring a ladder? To reach the ceiling price.", "I would tell you a joke about the FAR, but it has 53 parts.", "What do you call a proposal with no win themes? A Tuesday.", "Why do program managers love trains? Critical path."];
      const j = pick3(J), hit = Math.random() < (tr === "hothead" ? 0.35 : tr === "teamPlayer" || tr === "mentor" ? 0.85 : 0.6);
      e.morale = clamp2(e.morale + (hit ? 2 : -1), 0, 100);
      if (hit) markFun("dadHits");
      UI.showDialog({ name: e.name, role: titleOf2(e), look: e.look, text: `You: "${j}"

${hit ? pick3(["They laughed. A real laugh, not a polite one. Morale +2.", "They groaned, then laughed anyway. Morale +2."]) : pick3(["They stared at you for a long time. Morale -1.", 'A single "ha." Morale -1.'])}` });
    } });
    return { text: `"${say}"

${TRAITS[tr]?.name || ""} \xB7 morale ${Math.round(e.morale)} (${mood}) \xB7 working on ${asg || "nothing yet"}.`, choices };
  }
  function sceneKey(id) {
    return id === "office" ? "office_" + G3.S.office : id;
  }
  function staffedOffice(d) {
    const all = (d.spots.seats || []).length;
    if (!all) return d;
    const keep = Math.min(all, Math.max(3, G3.S.employees.length + 2));
    const gone = /* @__PURE__ */ new Set();
    for (let i = keep; i < all; i++) {
      gone.add("ws" + i);
      gone.add("ch" + i);
    }
    if (!d.bare) return d;
    return { ...d, keep, props: d.props.filter((p) => !gone.has(p.id)), spots: { ...d.spots, seats: d.spots.seats.slice(0, keep) } };
  }
  function buildScene(id) {
    let d = W2.data[sceneKey(id)];
    if (id === "office") d = staffedOffice(d);
    const logic = (LOGIC[id] || (() => ({ acts: {}, npcs: [] })))(d);
    const npcs = logic.npcs.map((n) => {
      const at = n.at || d.spots[n.spot] || { x: d.w / 2, y: d.d / 2 };
      let dir = n.face || at.face || "se";
      if (n.sit && !n.face) {
        const t = (d.props || []).filter((p) => /table/.test(p.kind || "")).sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y))[0];
        if (t && Math.hypot(t.x - at.x, t.y - at.y) < 1.5) dir = dirOf(t.x - at.x, t.y - at.y);
      }
      return { ...n, x: at.x, y: at.y, dir, moving: false, t: Math.random() * 3 };
    });
    preload([G3.S.player.look, ...npcs.map((n) => n.look)]);
    preloadScene(d);
    const sc = { id, d, acts: logic.acts, npcs };
    if (id === "office") initOfficeLife(sc);
    return sc;
  }
  function enterScene(id, sx, sy) {
    sfx("door");
    if (id === "street" || id === "city") {
      if (!CITY.meta) {
        if (!W2.cityLoading) {
          W2.cityLoading = true;
          loadCity().then(() => {
            W2.cityLoading = false;
            enterScene(id, sx, sy);
          });
        }
        return;
      }
      W2.scene = null;
      enterCity(typeof sx === "string" ? sx : null);
      W2.fade = 1;
      return;
    }
    if (!W2.data) {
      loadWorldData().then(() => enterScene(id, sx, sy));
      return;
    }
    if (id === "office" && (G3.S.office === "home" || !W2.data["office_" + G3.S.office])) {
      showDialog({ name: "Ballston Tower", role: "Leasing office", text: "Office space is available here. Lease coworking desks or a suite from the Office screen on your laptop, then come back." });
      return;
    }
    G3.S.scene = id;
    W2.scene = buildScene(id);
    const d = W2.scene.d;
    let spot = typeof sx === "string" ? d.spots[sx] : null;
    if (spot) {
      G3.S.px = spot.x;
      G3.S.py = spot.y;
      W2.dir = spot.face || "se";
    } else if (typeof sx === "number" && canStand(sx, sy)) {
      G3.S.px = sx;
      G3.S.py = sy;
    } else {
      const s = d.spots.spawn || d.spots[Object.keys(d.spots)[0]];
      G3.S.px = s.x;
      G3.S.py = s.y;
      W2.dir = s.face || "se";
    }
    W2.fade = 1;
    const pn = document.getElementById("placeName");
    if (pn) delete pn.dataset.base;
    if (pn) pn.textContent = id === "office" ? `${G3.S.player.company}, ${d.name}` : d.name;
  }
  function refreshScene() {
    if (W2.scene && W2.data) {
      const id = W2.scene.id;
      const keep = [G3.S.px, G3.S.py];
      W2.scene = buildScene(id);
      G3.S.px = keep[0];
      G3.S.py = keep[1];
    }
  }
  var R = 0.2;
  function inRect2(x, y, r, pad = 0) {
    return x >= r[0] - pad && x <= r[2] + pad && y >= r[1] - pad && y <= r[3] + pad;
  }
  function solidAt2(x, y) {
    const sc = W2.scene, d = sc.d;
    const inExit = d.exits.some((e) => inRect2(x, y, e.rect));
    if (!d.exterior) {
      if (!inExit && (x < 0.25 || y < 0.25 || x > d.w - 0.25 || y > d.d - 0.25)) return true;
    } else if (x < 0.2 || y < 0.2 || x > d.w - 0.2 || y > d.d - 0.05) return true;
    for (const b of d.blocks) if (!inExit && inRect2(x, y, b)) return true;
    for (const p of d.props) if (p.solid && inRect2(x, y, p.foot, 0.02)) return true;
    for (const n of sc.npcs) if (!n.wander && !n.walking && Math.hypot(n.x - x, n.y - y) < 0.32) return true;
    return false;
  }
  function canStand(x, y) {
    if (!W2.scene) return false;
    return !solidAt2(x, y) && !solidAt2(x - R, y) && !solidAt2(x + R, y) && !solidAt2(x, y - R) && !solidAt2(x, y + R);
  }
  function interactables() {
    const out = [], sc = W2.scene;
    for (const p of sc.d.props) {
      const a = sc.acts[p.id];
      if (!a) continue;
      const f = p.foot, cx = clamp2(G3.S.px, f[0], f[2]), cy = clamp2(G3.S.py, f[1], f[3]);
      out.push({ dist: Math.hypot(cx - G3.S.px, cy - G3.S.py), r: 0.75, label: a.label, fn: a.fn });
    }
    sc.npcs.forEach((n) => out.push({ dist: Math.hypot(n.x - G3.S.px, n.y - G3.S.py), r: n.r || 1.1, label: "Talk to " + n.name.split(" ")[0], fn: () => {
      const dd = n.talk();
      showDialog({ name: n.name, role: n.role, text: dd.text, choices: dd.choices, look: n.look });
    } }));
    return out;
  }
  function interact() {
    if (W2.dialogOpen) return;
    if (G3.S.scene === "city") {
      cityInteract();
      return;
    }
    if (W2.near) W2.near.fn();
  }
  var S22 = Math.SQRT1_2;
  function updateWorld(dt) {
    if (W2.dialogOpen || !W2.scene) return;
    const k = W2.keys;
    let sx = 0, sy = 0;
    if (k.ArrowLeft || k.a || k.left) sx -= 1;
    if (k.ArrowRight || k.d || k.right) sx += 1;
    if (k.ArrowUp || k.w || k.up) sy -= 1;
    if (k.ArrowDown || k.s || k.down) sy += 1;
    W2.moving = !!(sx || sy);
    if (W2.moving) {
      let vx = sx * S22 + sy * S22 * 1.4, vy = sx * S22 - sy * S22 * 1.4;
      const len = Math.hypot(vx, vy), sp = 3.2 * dt;
      vx = vx / len * sp;
      vy = vy / len * sp;
      W2.dir = Math.abs(vx) >= Math.abs(vy) ? vx > 0 ? "se" : "nw" : vy > 0 ? "ne" : "sw";
      if (canStand(G3.S.px + vx, G3.S.py)) G3.S.px += vx;
      if (canStand(G3.S.px, G3.S.py + vy)) G3.S.py += vy;
      W2.walkT += dt;
      const ex = W2.scene.d.exits.find((e) => inRect2(G3.S.px, G3.S.py, e.rect));
      if (ex) {
        if (W2.scene.d.exterior) {
          enterScene(ex.to, "spawn");
        } else {
          enterScene(ex.to, ex.spawn);
        }
        return;
      }
    }
    tickOfficeLife(W2.scene, dt, G3.S.hour);
    audioTick(W2.scene.id, { hour: G3.S.hour, people: W2.scene.npcs.filter((n) => n.office).length });
    for (const n of W2.scene.npcs) {
      if (n.treadmill) {
        n.moving = true;
        n.t += dt * 1.6;
        continue;
      }
      if (!n.wander) continue;
      const nx = n.x + n.vx * dt;
      if (nx < 1 || nx > W2.scene.d.w - 1) n.vx *= -1;
      else n.x = nx;
      n.dir = n.vx > 0 ? "se" : "nw";
      n.moving = true;
      n.t += dt;
    }
    let best = null;
    interactables().forEach((i) => {
      if (i.dist < i.r && (!best || i.dist < best.dist)) best = i;
    });
    W2.near = best;
    const pr = document.getElementById("prompt");
    if (pr) {
      if (best) {
        pr.hidden = false;
        pr.querySelector("span").textContent = best.label;
      } else pr.hidden = true;
    }
  }
  function P3(d, x, y, z = 0) {
    const m = d.proj;
    return [m[0][0] * x + m[0][1] * y + m[0][2] * z + m[0][3], m[1][0] * x + m[1][1] * y + m[1][2] * z + m[1][3]];
  }
  function inFront2(c, p) {
    const f = p.foot;
    const ahead = c.x >= f[2] - 0.05 || c.y <= f[1] + 0.05;
    const behind = c.x <= f[0] + 0.05 || c.y >= f[3] - 0.05;
    if (ahead && !behind) return true;
    if (behind && !ahead) return false;
    return c.x - c.y >= (f[0] + f[2]) / 2 - (f[1] + f[3]) / 2;
  }
  var DRESS_SETS = { casual: { m: ["m_tee", "m_hoodie", "m_vest"], f: ["f_casual", "f_jeans"] }, bizcas: { m: ["m_shirt"], f: ["f_blouse"] }, suits: { m: ["m_suit"], f: ["f_suit"] } };
  function dressFor(look, id) {
    const set = DRESS_SETS[dressCode()];
    if (!set || !look || !look.body) return look;
    const opts = set[look.body[0]];
    if (!opts || opts.includes(look.outfit)) return look;
    let h2 = 0;
    for (const ch of String(id)) h2 = h2 * 31 + ch.charCodeAt(0) >>> 0;
    const outfit = opts[h2 % opts.length], base2 = OUTFITS[outfit];
    if (!base2) return look;
    const oc = [...base2.colors];
    if (dressCode() !== "suits" && look.oc && look.oc[0] && oc.length) oc[0] = look.oc[0];
    return { ...look, outfit, oc };
  }
  function frameOf(moving, t, sit) {
    return sit ? 7 : moving ? 1 + Math.floor(t * 8) % 6 : 0;
  }
  function drawWorld(ctx, cw, ch, dpr) {
    const sc = W2.scene, d = sc.d;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = d.exterior ? "#9aaab6" : "#17202b";
    ctx.fillRect(0, 0, cw, ch);
    const bg = img2(d.img);
    const fit = Math.min(cw / d.size[0], ch / d.size[1]);
    const z = clamp2(Math.max(fit, Math.min(d.exterior ? 0.72 : 1.1, ch / (d.exterior ? 1250 : 900))), 0.4, 1.4);
    const [ppx, ppy] = P3(d, G3.S.px, G3.S.py, 1);
    const vw = cw / z, vh = ch / z;
    let cx = ppx - vw / 2, cy = ppy - vh / 2;
    if (d.size[0] > vw) cx = clamp2(cx, 0, d.size[0] - vw);
    else cx = (d.size[0] - vw) / 2;
    if (d.size[1] > vh) cy = clamp2(cy, 0, d.size[1] - vh);
    else cy = (d.size[1] - vh) / 2;
    ctx.setTransform(z * dpr, 0, 0, z * dpr, -cx * z * dpr, -cy * z * dpr);
    ctx.imageSmoothingQuality = "high";
    if (d.keep != null) {
      const bare = img2(d.bare), sh = img2(d.shadows);
      if (bare.complete && bare.naturalWidth && sh.complete && sh.naturalWidth) {
        ctx.drawImage(bare, 0, 0);
        for (const r of d.shadowRects) if (r.i < d.keep) ctx.drawImage(sh, r.a[0], r.a[1], r.a[2], r.a[3], r.px[0], r.px[1], r.a[2], r.a[3]);
      } else if (bg.complete && bg.naturalWidth) ctx.drawImage(bg, 0, 0);
    } else if (bg.complete && bg.naturalWidth) ctx.drawImage(bg, 0, 0);
    const labels = [];
    const pulse = 0.55 + 0.25 * Math.sin(W2.t * 2.4);
    for (const e of d.exits) {
      const r = e.rect, y0 = d.exterior ? r[1] : 0, y1 = d.exterior ? r[3] : 0.55;
      const q = [P3(d, r[0], y0), P3(d, r[2], y0), P3(d, r[2], y1), P3(d, r[0], y1)];
      ctx.fillStyle = `rgba(201,162,58,${(d.exterior ? 0.28 : 0.38) * pulse})`;
      ctx.beginPath();
      q.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.closePath();
      ctx.fill();
      if (Math.hypot((r[0] + r[2]) / 2 - G3.S.px, (y0 + y1) / 2 - G3.S.py) < 2.2) labels.push([P3(d, (r[0] + r[2]) / 2, (y0 + y1) / 2, 0.1), e.label]);
    }
    const chars = sc.npcs.map((n, i) => ({ c: true, x: n.x, y: n.y, look: n.look, dir: n.dir, fr: frameOf(n.moving, n.t, n.sit), br: n.moving ? 0 : Math.sin(W2.t * 1.7 + i * 2.39) }));
    chars.push({ c: true, me: true, x: G3.S.px, y: G3.S.py, look: G3.S.player.look, dir: W2.dir, fr: frameOf(W2.moving, W2.walkT, false), br: W2.moving ? 0 : Math.sin(W2.t * 1.6) });
    const props = d.props.slice().sort((a, b) => a.foot[0] + a.foot[2] - (a.foot[1] + a.foot[3]) - (b.foot[0] + b.foot[2] - (b.foot[1] + b.foot[3])));
    chars.sort((a, b) => a.x - a.y - (b.x - b.y));
    const list2 = props.map((p) => ({ p }));
    for (const c of chars) {
      let at = 0;
      for (let i = 0; i < list2.length; i++) {
        const it = list2[i];
        if (it.p ? inFront2(c, it.p) : true) at = i + 1;
      }
      list2.splice(at, 0, c);
    }
    const s = d.ppm / 144;
    for (const it of list2) {
      if (it.p) {
        const im = img2(d.atlas), a = it.p.a;
        if (im.complete && im.naturalWidth) ctx.drawImage(im, a[0], a[1], a[2], a[3], it.p.px[0], it.p.px[1], a[2], a[3]);
        continue;
      }
      const [x, y] = P3(d, it.x, it.y, 0);
      drawChar(ctx, it.look, it.dir, it.fr, x, y, s, it.br || 0);
    }
    for (const [[lx, ly], label] of labels) {
      ctx.font = '600 13px "Public Sans", sans-serif';
      ctx.textAlign = "center";
      const tw = ctx.measureText(label).width + 16;
      ctx.fillStyle = "rgba(19,40,74,0.86)";
      ctx.beginPath();
      ctx.roundRect(lx - tw / 2, ly + 8, tw, 22, 4);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.fillText(label, lx, ly + 23);
    }
    for (const n of sc.npcs) {
      const [x, y] = P3(d, n.x, n.y, n.sit ? 1.45 : 1.85);
      drawActivity(ctx, n, x, y, W2.t);
    }
    ctx.font = '600 13px "Public Sans", sans-serif';
    ctx.textAlign = "center";
    sc.npcs.forEach((n) => {
      if (Math.hypot(n.x - G3.S.px, n.y - G3.S.py) > 2.6) return;
      const [x, y] = P3(d, n.x, n.y, 1.95);
      const t = n.name, tw = ctx.measureText(t).width + 14;
      ctx.fillStyle = "rgba(19,40,74,0.86)";
      ctx.beginPath();
      ctx.roundRect(x - tw / 2, y - 22, tw, 20, 4);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.fillText(t, x, y - 8);
    });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dayTint(ctx, cw, ch, d.exterior);
  }
  function cityWeather(ctx, cw, ch, dt) {
    const vx = W2.wox == null ? 0 : CITY.ox - W2.wox, vy = W2.woy == null ? 0 : CITY.oy - W2.woy;
    W2.wox = CITY.ox;
    W2.woy = CITY.oy;
    const big = Math.abs(vx) > 200 || Math.abs(vy) > 200;
    const w = drawWeather(ctx, cw, ch, dt, big ? 0 : vx, big ? 0 : vy);
    W2.weather = w;
    const pn = document.getElementById("placeName");
    if (pn) {
      const base2 = pn.dataset.base || pn.textContent;
      pn.dataset.base = base2;
      const t = w.kind === "clear" ? base2 : `${base2}, ${weatherLabel(w).toLowerCase()}`;
      if (pn.textContent !== t) pn.textContent = t;
    }
  }
  var RL = null;
  function roomLight(cw, ch, h2) {
    const w = Math.max(64, Math.round(cw / 4)), hh = Math.max(64, Math.round(ch / 4)), k = `${w}x${hh}@${Math.round(h2 * 2)}`;
    if (RL && RL.k === k) return RL.cv;
    const cv = RL?.cv || document.createElement("canvas");
    cv.width = w;
    cv.height = hh;
    const g = cv.getContext("2d");
    g.clearRect(0, 0, w, hh);
    const day2 = h2 >= 7 && h2 < 19, eve = h2 >= 16 && h2 < 20;
    if (day2 || eve) {
      const a = eve ? 0.16 * (1 - Math.max(0, h2 - 19)) : 0.09;
      const lg = g.createLinearGradient(0, 0, w * 0.35, hh * 0.9);
      lg.addColorStop(0, eve ? `rgba(255,170,90,${a})` : `rgba(255,246,225,${a})`);
      lg.addColorStop(1, "rgba(255,240,220,0)");
      g.fillStyle = lg;
      g.fillRect(0, 0, w, hh);
    }
    const rg = g.createRadialGradient(w / 2, hh * 0.55, Math.min(w, hh) * 0.35, w / 2, hh * 0.55, Math.hypot(w, hh) * 0.62);
    const night = h2 >= 20 || h2 < 6;
    rg.addColorStop(0, "rgba(8,12,28,0)");
    rg.addColorStop(1, `rgba(8,12,28,${night ? 0.5 : 0.32})`);
    g.fillStyle = rg;
    g.fillRect(0, 0, w, hh);
    RL = { k, cv };
    return cv;
  }
  function dayTint(ctx, cw, ch, exterior) {
    const h2 = G3.S.hour;
    let tint = null;
    if (exterior) {
      if (exterior === "city") {
        if (h2 >= 16.5 && h2 < 20) tint = `rgba(255,130,50,${Math.sin((h2 - 16.5) / 3.5 * Math.PI) * 0.14})`;
      } else if (h2 >= 17 && h2 < 19.5) tint = `rgba(255,140,60,${(h2 - 17) / 2.5 * 0.16})`;
      else if (h2 >= 19.5) tint = `rgba(12,20,58,${Math.min(0.62, 0.3 + (h2 - 19.5) * 0.12)})`;
      else if (h2 < 6) tint = "rgba(12,20,58,0.55)";
      else if (h2 < 8) tint = "rgba(255,190,140,0.10)";
    } else if (h2 >= 21) tint = `rgba(16,26,70,${Math.min(0.25, (h2 - 21) * 0.06)})`;
    if (tint) {
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, cw, ch);
    }
    if (!exterior) ctx.drawImage(roomLight(cw, ch, h2), 0, 0, cw, ch);
    if (W2.fade > 0) {
      ctx.fillStyle = `rgba(14,20,30,${W2.fade})`;
      ctx.fillRect(0, 0, cw, ch);
    }
  }
  function worldLoop(ts) {
    if (!W2.running) return;
    requestAnimationFrame(worldLoop);
    try {
      worldFrame(ts);
    } catch (e) {
      console.error(e);
    }
  }
  function worldFrame(ts) {
    const dt = Math.min(0.05, (ts - (W2.last || ts)) / 1e3);
    W2.last = ts;
    W2.t += dt;
    if (W2.fade > 0) W2.fade = Math.max(0, W2.fade - dt * 3);
    const cv = document.getElementById("world"), ctx = cv.getContext("2d");
    const dpr = window.devicePixelRatio || 1, cw = cv.clientWidth, ch = cv.clientHeight;
    if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) {
      cv.width = Math.round(cw * dpr);
      cv.height = Math.round(ch * dpr);
    }
    const kh = document.getElementById("keysHint");
    if (kh) {
      const t = G3.S && G3.S.scene === "city" ? "W gas \xB7 S brake/reverse \xB7 A/D steer \xB7 Space handbrake \xB7 E stop at a place \xB7 G GPS \xB7 ? all keys" : "WASD to walk \xB7 E to interact \xB7 Tab for desk \xB7 P to pause \xB7 ? all keys";
      if (kh.textContent !== t) kh.textContent = t;
    }
    if (G3.S && G3.S.scene === "city" && CITY.car) {
      tickCity(dt);
      updateCity(dt);
      drawCity(ctx, cw, ch, dpr);
      dayTint(ctx, cw, ch, "city");
      drawCityLights(ctx, cw, ch);
      cityWeather(ctx, cw, ch, dt);
    } else if (W2.scene) {
      updateWorld(dt);
      if (W2.scene) drawWorld(ctx, cw, ch, dpr);
    } else {
      ctx.fillStyle = "#17202b";
      ctx.fillRect(0, 0, cv.width, cv.height);
    }
  }

  // src/ui/minigames.ts
  function makeFx(cv) {
    const P4 = [], T = [];
    let shake = 0;
    return {
      burst(x, y, c, n = 16, sp = 260) {
        for (let i = 0; i < n; i++) {
          const a = Math.random() * 6.283, v = sp * (0.35 + Math.random() * 0.65);
          P4.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 0.3, life: 0.5 + Math.random() * 0.5, t: 0, c, r: 2 + Math.random() * 3 });
        }
      },
      pop(x, y, txt, c, size = 30) {
        T.push({ x, y, txt, c, size, t: 0 });
      },
      shake(v) {
        shake = Math.max(shake, v);
      },
      draw(ctx, dt) {
        for (let i = P4.length - 1; i >= 0; i--) {
          const p = P4[i];
          p.t += dt;
          if (p.t >= p.life) {
            P4.splice(i, 1);
            continue;
          }
          p.vy += 520 * dt;
          p.vx *= 0.985;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          ctx.globalAlpha = 1 - p.t / p.life;
          ctx.fillStyle = p.c;
          ctx.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r);
        }
        ctx.textAlign = "center";
        for (let i = T.length - 1; i >= 0; i--) {
          const q = T[i];
          q.t += dt;
          if (q.t > 1.1) {
            T.splice(i, 1);
            continue;
          }
          const k = Math.min(1, q.t / 0.12), sc = 0.6 + 0.4 * k + (q.t < 0.2 ? 0.15 * Math.sin(q.t / 0.2 * Math.PI) : 0);
          ctx.globalAlpha = q.t > 0.7 ? 1 - (q.t - 0.7) / 0.4 : 1;
          ctx.font = `800 ${Math.round(q.size * sc)}px "Source Serif 4", Georgia, serif`;
          ctx.lineWidth = 5;
          ctx.strokeStyle = "rgba(8,14,26,.75)";
          ctx.strokeText(q.txt, q.x, q.y - q.t * 24);
          ctx.fillStyle = q.c;
          ctx.fillText(q.txt, q.x, q.y - q.t * 24);
        }
        ctx.globalAlpha = 1;
        ctx.textAlign = "left";
        if (shake > 0.3) {
          cv.style.transform = `translate(${(Math.random() - 0.5) * shake}px,${(Math.random() - 0.5) * shake}px)`;
          shake *= Math.pow(0.02, dt);
        } else if (shake) {
          shake = 0;
          cv.style.transform = "";
        }
      }
    };
  }
  function confetti(host, n = 46) {
    if (!host || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = document.createElement("div");
    box.className = "confetti";
    const cs = ["#c9a23a", "#5cc995", "#1f5fae", "#ef7d72", "#f6f3ea"];
    for (let i = 0; i < n; i++) {
      const b = document.createElement("i");
      b.style.cssText = `left:${Math.random() * 100}%;background:${cs[i % 5]};animation-delay:${Math.random() * 0.4}s;--dx:${(Math.random() - 0.5) * 160}px;--r:${Math.random() * 720 - 360}deg`;
      box.appendChild(b);
    }
    host.appendChild(box);
    setTimeout(() => box.remove(), 2600);
  }
  var { G: G4, MINIGAMES: MINIGAMES2 } = api_exports;
  var $ = (s) => document.querySelector(s);
  var esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var clamp3 = (v, a, b) => Math.max(a, Math.min(b, v));
  var reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  var MG = { open: false };
  var cur = null;
  var stopFn = null;
  function root() {
    let el = $("#mg");
    if (!el) {
      el = document.createElement("div");
      el.id = "mg";
      el.hidden = true;
      el.innerHTML = `<div class="mgbox" role="dialog" aria-modal="true" aria-labelledby="mgTitle"><header><div><h2 id="mgTitle"></h2><p id="mgSub"></p></div><button class="mgx" id="mgClose" aria-label="Close">\xD7</button></header><div id="mgBody"></div></div>`;
      document.body.appendChild(el);
      $("#mgClose").onclick = closeMinigame;
    }
    return el;
  }
  function closeMinigame() {
    if (stopFn) {
      stopFn();
      stopFn = null;
    }
    root().hidden = true;
    MG.open = false;
    cur = null;
    UI.afterAction && UI.afterAction();
  }
  function masteryBar(id) {
    const s = mgState(id), need = levelNeed(s.level);
    return `<div class="mgmast"><span>Mastery ${s.level}/10</span><i><b style="width:${s.level >= 10 ? 100 : Math.round(s.xp / need * 100)}%"></b></i></div>`;
  }
  function openMinigame(id) {
    if (id === "blackjack") return openBlackjack();
    const d = MINIGAMES2[id];
    if (!d) return;
    cur = id;
    MG.open = true;
    const el = root();
    el.hidden = false;
    el.dataset.game = id;
    $("#mgTitle").textContent = d.name;
    $("#mgSub").textContent = `${d.where} \xB7 ${d.e} energy \xB7 ${d.h < 1 ? d.h * 60 + " min" : d.h + " h"}`;
    const s = mgState(id), played = s.day === G4.S.day ? s.today : 0;
    const best = s.plays ? id === "sprint" ? `${s.best} WPM` : id === "golf" ? `${30 - s.best} strokes` : id === "pitch" ? `${s.best} best streak` : id === "quiz" ? `${s.best} of 10 right` : `${s.best} clean reps` : "Not played yet";
    $("#mgBody").innerHTML = `<div class="mgintro">
    <div class="mghero" data-g="${id}">${HERO[id]}</div>
    <div class="mgtext">
      <p class="lead">${HOWTO[id]}</p>
      ${id === "pitch" && oralsPending()[0] ? `<p class="buff"><b>This run is your real orals</b> for ${esc(oralsPending()[0].opp.title)}. Your score moves its win chance by up to 8 points either way.</p>` : ""}
      ${masteryBar(id)}
      <dl><div><dt>Permanent perk</dt><dd>${esc(d.perk)}</dd></div><div><dt>Great run (70%+)</dt><dd>${esc(d.buff.label)}: ${esc(d.buff.text)} for ${d.buff.days === 1 ? "the rest of today" : d.buff.days + " days"}.</dd></div><div><dt>Personal best</dt><dd>${best}</dd></div></dl>
      ${played >= 3 ? '<p class="warn">You have played this 3 times today. More runs still count, but earn less mastery.</p>' : ""}
      <button class="btn gold big" id="mgPlay">Play</button>
    </div></div>`;
    $("#mgPlay").onclick = () => play(id);
    $("#mgPlay").focus();
  }
  function play(id) {
    const err = startMinigame(id);
    if (err) return;
    UI.afterAction && UI.afterAction();
    const body = $("#mgBody");
    body.innerHTML = "";
    const run = { sprint, golf, lift, pitch, quiz }[id];
    stopFn = run(body, (score2, raw2, lines) => {
      stopFn = null;
      results(id, score2, raw2, lines);
    });
  }
  function results(id, score2, raw2, lines) {
    const prevBest = mgState(id).bestRun || 0;
    const r = finishMinigame(id, clamp3(score2, 0, 1), raw2), d = MINIGAMES2[id];
    const pct = Math.round(clamp3(score2, 0, 1) * 100), pb = pct > prevBest && mgState(id).plays > 1;
    mgState(id).bestRun = Math.max(prevBest, pct);
    sfx(pct >= 70 ? "win" : pct >= 40 ? "good" : "bad");
    $("#mgBody").innerHTML = `<div class="mgres">
    <div class="ring" style="--p:${pct}"><strong>${pct}</strong><span>run score</span></div>
    <div class="mgtext">
      <h3>${pct >= 90 ? "Outstanding." : pct >= 70 ? "Strong run." : pct >= 40 ? "Decent." : "Rough one."}</h3>
      ${pb ? `<p class="pb">New personal best, up from ${prevBest}.</p>` : prevBest ? `<p class="sub">Personal best ${Math.max(prevBest, pct)}.</p>` : ""}
      <ul class="mglines">${lines.map((l) => `<li>${l}</li>`).join("")}</ul>
      <p>+${r.gain} mastery${r.fresh ? "" : " (reduced, played a lot today)"}${r.up ? ` \xB7 <b>Mastery ${r.level}!</b>` : ""}</p>
      ${masteryBar(id)}
      ${r.buff ? `<p class="buff"><b>${esc(d.buff.label)}</b> ${esc(d.buff.text)}.</p>` : `<p class="sub">Score 70 or more for ${esc(d.buff.label.toLowerCase())}.</p>`}
      <div class="row"><button class="btn gold" id="mgAgain">Play again</button><button class="btn" id="mgDone">Done</button></div>
    </div></div>`;
    if (pb || pct >= 90) confetti($("#mgBody .mgres"));
    $("#mgAgain").onclick = () => play(id);
    $("#mgDone").onclick = closeMinigame;
    $("#mgDone").focus();
  }
  var QUIZ = [
    ["What does LPTA stand for?", "Lowest Price Technically Acceptable", "Least Pain, Then Award", "Lowest Price, Totally Awesome", "Long Proposal, Tiny Award"],
    ["Which part of an RFP tells you how to write the proposal?", "Section L", "Section M", "Section K", "The cover letter"],
    ["Which section explains how proposals are evaluated?", "Section M", "Section L", "Section C", "Section Z"],
    ["When does the federal fiscal year start?", "October 1", "January 1", "July 1", "Whenever Congress feels like it"],
    ["What is a CPARS?", "A contractor performance report card", "A Pentagon parking permit", "A small business set-aside", "A cyber standard"],
    ["What does a continuing resolution do?", "Keeps the government funded at last year's levels", "Ends a GAO protest", "Settles an invoice dispute", "Continues your lunch meeting"],
    ["Outside the agency, who usually decides bid protests?", "GAO", "GSA", "SBA", "Your mom"],
    ['What does "set-aside" mean?', "Only certain kinds of businesses may bid", "Money saved for lunch", "A delayed RFP", "A cancelled contract"],
    ["What does SAM.gov registration give you?", "A Unique Entity ID", "A security clearance", "A free tote bag", "A contract"],
    ["Who does the 8(a) program help?", "Socially and economically disadvantaged small businesses", "Companies with exactly 8 employees", "Firms bidding on 8 contracts", "Section 8 landlords"],
    ["A HUBZone certification is about...", "Where your business and staff are located", "Wi-Fi hubs", "Airline hubs", "Bike-share hubs"],
    ['What is a "sources sought" notice?', "Market research before an RFP", "A lost and found", "A recruiter's job post", "A protest filing"],
    ["In color team reviews, what does red team do?", "Scores the draft like an evaluator", "Checks the fonts only", "Attacks your network", "Orders lunch"],
    ["What does an IDIQ contract fix in advance?", "The terms, not the exact quantity", "Every order and price", "Only the font", "The weather"],
    ["Who can legally commit the government to a contract?", "A contracting officer", "The program manager", "Any federal employee with a pen", "The receptionist"],
    ['What does a "wrap rate" measure?', "Total cost per dollar of direct labor", "How fast you wrap gifts", "Win rate on recompetes", "Proposal page count"],
    ["What is a teaming agreement?", "A prime and a sub agreeing to pursue work together", "A softball league", "A non-compete", "A union contract"],
    ["Which agency runs the Multiple Award Schedule?", "GSA", "NASA", "DOJ", "The DMV"],
    ["What is FedRAMP about?", "Security authorization for cloud services", "A highway on-ramp", "Wheelchair ramps in federal buildings", "Proposal formatting"],
    ["What does CMMC assess?", "Cybersecurity of defense contractors", "Coffee machine maintenance", "Contract margins", "Clearance levels"],
    ['What is "past performance" in a proposal?', "Proof you have done similar work well", "Your high school GPA", "Last year's revenue", "A pension plan"],
    ["What is a recompete?", "A new competition for work that has an incumbent", "A sports rematch", "A second proposal for the same RFP", "A protest"],
    ["On a firm-fixed-price contract, who eats cost overruns?", "The contractor", "The government", "Nobody, prices never move", "The intern"],
    ["T&M stands for...", "Time and Materials", "Talk and Meet", "Tests and Measures", "Tired and Miserable"],
    ["Who is the incumbent?", "The contractor doing the work today", "A government employee", "A type of vegetable", "The lowest bidder"],
    ["GAO generally decides a protest within how many days?", "100", "10", "365", "Until the heat death of the universe"],
    ["What is the RFP Q&A period for?", "Asking the CO to clarify the solicitation", "Trivia night", "Asking about salaries", "Pitching your product"],
    ['What are "key personnel" in a proposal?', "Named people the government requires on the team", "Staff with office keys", "The receptionist", "Anyone in a suit"],
    ["What is an option year?", "An extra year the government may choose to buy", "A gap year", "A leap year", "A year with no work"],
    ["SDVOSB stands for...", "Service-Disabled Veteran-Owned Small Business", "Small Defense Vendor Of Software Builds", "Super Duper Very Official Small Business", "Some Dudes' Very Old Software Business"]
  ];
  function quiz(body, done) {
    const lvl = mastery("quiz"), LIM = 8 + lvl * 0.3;
    const order = QUIZ.map((q, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).slice(0, 10).map((x) => QUIZ[x[1]]);
    let qi = 0, right = 0, streak = 0, best = 0, points = 0, t0 = 0, raf = 0, over = false, locked = false;
    body.innerHTML = `<div class="quiz"><div class="ghud"><span id="qzN"></span><span id="qzStreak">Streak 0</span><span id="qzPts">0 points</span></div>
    <div class="qztimer"><i id="qzBar"></i></div><h3 id="qzQ" class="qzq"></h3><div class="qzopts" id="qzOpts"></div><p class="sub">Click an answer or press 1 to 4. Faster answers and streaks score more.</p></div>`;
    function show() {
      const q = order[qi], opts = [q[1], q[2], q[3], q[4]].map((o) => [Math.random(), o]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
      $("#qzN").textContent = `Question ${qi + 1} of 10`;
      $("#qzQ").textContent = q[0];
      $("#qzOpts").innerHTML = opts.map((o, i) => `<button class="qzo" data-v="${esc(o)}"><b>${i + 1}</b>${esc(o)}</button>`).join("");
      t0 = performance.now();
      locked = false;
    }
    function answer(v) {
      if (locked || over) return;
      locked = true;
      const q = order[qi], ok = v === q[1], dt = (performance.now() - t0) / 1e3;
      $("#qzOpts").querySelectorAll(".qzo").forEach((b) => {
        if (b.dataset.v === q[1]) b.classList.add("right");
        else if (b.dataset.v === v) b.classList.add("wrong");
      });
      if (ok) {
        right++;
        streak++;
        best = Math.max(best, streak);
        const m = streak >= 6 ? 3 : streak >= 3 ? 2 : 1;
        points += Math.round((100 + Math.max(0, LIM - dt) * 25) * m);
        mgNote(streak % 5, dt < 3, streak);
        if (streak === 3 || streak === 6) sfx("good");
      } else {
        streak = 0;
        mgTick(true);
      }
      $("#qzStreak").textContent = `Streak ${streak}${streak >= 6 ? " \xB7 \xD73" : streak >= 3 ? " \xB7 \xD72" : ""}`;
      $("#qzPts").textContent = `${points.toLocaleString()} points`;
      setTimeout(() => {
        if (over) return;
        qi++;
        if (qi >= 10) finish();
        else show();
      }, ok ? 650 : 1300);
    }
    $("#qzOpts").onclick = (e) => {
      const b = e.target.closest(".qzo");
      if (b) answer(b.dataset.v);
    };
    const onKey = (e) => {
      const n = +e.key;
      if (n >= 1 && n <= 4) {
        const b = $("#qzOpts").querySelectorAll(".qzo")[n - 1];
        if (b) {
          e.preventDefault();
          answer(b.dataset.v);
        }
      }
    };
    addEventListener("keydown", onKey);
    function tick() {
      if (over) return;
      const left = Math.max(0, 1 - (performance.now() - t0) / 1e3 / LIM), bar = $("#qzBar");
      if (bar) {
        bar.style.width = locked ? bar.style.width : left * 100 + "%";
        bar.className = left < 0.3 ? "low" : "";
      }
      if (!locked && left <= 0) answer("");
      raf = requestAnimationFrame(tick);
    }
    function finish() {
      over = true;
      cancelAnimationFrame(raf);
      removeEventListener("keydown", onKey);
      const score2 = clamp3(right / 10 * 0.8 + Math.min(1, points / 3600) * 0.2, 0, 1);
      done(score2, right, [`${right} of 10 right, ${points.toLocaleString()} points, best streak ${best}.`, right >= 9 ? "The CO asked if you wanted to write the next RFP." : right >= 6 ? "Solid. You know your Section L from your Section M." : "Some of those answers were technically creative."]);
    }
    show();
    raf = requestAnimationFrame(tick);
    return () => {
      over = true;
      cancelAnimationFrame(raf);
      removeEventListener("keydown", onKey);
    };
  }
  var HOWTO = {
    sprint: "A rival shop is racing you to the submission portal. Type the passage exactly. Mistakes turn red and must be fixed before you move on.",
    golf: "Three short holes with a client. Drag back from the ball to aim and set power, release to swing. Watch the wind, stay out of the water.",
    pitch: "You are presenting orals to the evaluation panel. Beats slide down four lanes; hit D, F, J or K (or tap the lane) as each one crosses the line. Keep the streak going and the panel leans in.",
    quiz: "Ten GovCon questions, eight seconds each. Answer fast and keep a streak going for bonus points. Wrong answers are sometimes funnier than right ones.",
    lift: "Eight reps. A marker sweeps the bar; press Space or tap when it is inside the green band. The band tightens each rep. Three misses and you rack it."
  };
  var HERO = {
    quiz: `<svg viewBox="0 0 200 120"><rect x="30" y="18" width="140" height="84" rx="10" fill="#f6f3ea"/><text x="100" y="78" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="56" fill="#13284a">Q&amp;A</text><circle cx="160" cy="26" r="16" fill="#c9a23a"/><path d="M160 17v9l6 4" stroke="#13284a" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
    sprint: `<svg viewBox="0 0 200 120"><rect x="28" y="14" width="144" height="92" rx="6" fill="#f6f3ea"/><path d="M44 36h96M44 50h112M44 64h80M44 78h104" stroke="#13284a" stroke-width="5" stroke-linecap="round" opacity=".18"/><path d="M44 36h60" stroke="#1f5fae" stroke-width="5" stroke-linecap="round"/><rect x="106" y="29" width="3" height="14" fill="#c9a23a"/></svg>`,
    golf: `<svg viewBox="0 0 200 120"><ellipse cx="100" cy="92" rx="88" ry="22" fill="#3f8a4f"/><ellipse cx="128" cy="88" rx="38" ry="11" fill="#6fbf6a"/><ellipse cx="128" cy="88" rx="4" ry="2" fill="#13284a"/><path d="M128 88V34" stroke="#f6f3ea" stroke-width="3"/><path d="M128 34l26 8-26 8z" fill="#c9a23a"/><circle cx="54" cy="96" r="5" fill="#fff"/></svg>`,
    pitch: `<svg viewBox="0 0 200 120"><rect x="40" y="16" width="120" height="70" rx="5" fill="#f6f3ea"/><rect x="52" y="52" width="14" height="22" fill="#1f5fae"/><rect x="72" y="42" width="14" height="32" fill="#1f5fae"/><rect x="92" y="32" width="14" height="42" fill="#c9a23a"/><path d="M52 28h48" stroke="#13284a" stroke-width="5" stroke-linecap="round"/><circle cx="30" cy="98" r="9" fill="#13284a"/><rect x="22" y="106" width="16" height="14" rx="4" fill="#13284a"/><circle cx="150" cy="100" r="7" fill="#9aa5b4"/><circle cx="170" cy="100" r="7" fill="#9aa5b4"/><circle cx="130" cy="100" r="7" fill="#9aa5b4"/></svg>`,
    lift: `<svg viewBox="0 0 200 120"><rect x="20" y="56" width="160" height="8" rx="4" fill="#9aa5b4"/><rect x="34" y="34" width="14" height="52" rx="3" fill="#13284a"/><rect x="50" y="40" width="10" height="40" rx="3" fill="#1f5fae"/><rect x="152" y="34" width="14" height="52" rx="3" fill="#13284a"/><rect x="140" y="40" width="10" height="40" rx="3" fill="#1f5fae"/></svg>`
  };
  var PASSAGES = [
    "Our team will stand up the new case management system in ninety days, migrate every record without downtime, and train each regional office in person.",
    "We have run this help desk before. Calls get answered in under a minute, tickets close the same day, and the dashboard shows it all in real time.",
    "The transition plan is simple: our people shadow the incumbent for two weeks, take the keys on day fifteen, and nothing the users see will break.",
    "Every analyst we propose already holds the clearance, knows the mission, and can start the Monday after award. No ramp, no excuses.",
    "Our approach puts one accountable lead on site, a small senior team behind them, and a weekly status the program office can read in five minutes.",
    "We modernized a nearly identical portal for another agency last year. It went live early, came in under budget, and the customer asked us back.",
    "Security is not a phase at the end. It is built into each sprint, scanned every night, and signed off by the same engineer who wrote the code.",
    "If the requirement changes, we change with it. Our pricing holds, our staffing flexes, and the contracting officer never hears the word scope creep.",
    "The data center move happens over one long weekend. Friday at six we start, Monday at six the agency logs in, and nobody notices a thing.",
    "We are small enough that the founder answers the phone and large enough that the work never stops when someone takes a vacation.",
    "Quality control is a named person with real authority, a checklist the government can audit, and a habit of catching problems before they ship.",
    "Our training team turns a thick manual into short videos, quick guides, and a help line staffed by people who have actually used the system."
  ];
  var RIVALS3 = ["Beltway Dynamics", "Capital Sigma Group", "Pentagon Row Partners", "Ironbridge Federal", "Meridian Mission Systems"];
  function sprint(body, done) {
    const lvl = mastery("sprint");
    const text = PASSAGES[Math.floor(Math.random() * PASSAGES.length)];
    const rival = RIVALS3[Math.floor(Math.random() * RIVALS3.length)];
    const rivalWpm = 34 + lvl * 2.2 + G4.S.player.skills.prop * 1.6 + Math.random() * 8;
    body.innerHTML = `<div class="spr">
    <div class="lanes">
      <div class="lane you"><span>${esc(G4.S.player.company)}</span><i><b id="sprYou"></b></i><em id="sprWpm">0 WPM</em></div>
      <div class="lane rival"><span>${esc(rival)}</span><i><b id="sprRiv"></b></i><em>${Math.round(rivalWpm)} WPM</em></div>
    </div>
    <div class="spcount" id="sprCount">3</div>
    <p class="sptext" id="sprText" aria-live="off"></p>
    <input id="sprIn" class="spin" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Type the passage here">
    <div class="spstreak" id="sprStreak" aria-live="polite"></div>
    <p class="sub" id="sprHint">Start typing when the count hits zero. Click the passage if typing stops working.</p>
  </div>`;
    let pos = 0, typedWrong = "", keys = 0, errs = 0, t0 = 0, raf = 0, over = false, started = false, rivalAt = 0, clean = 0, bestClean = 0, taunted = 0;
    const TAUNTS_AHEAD = [`${rival} is still on their cover letter.`, `${rival}'s pink team just found a compliance gap.`, `${rival} is waiting on a teammate's resume.`];
    const TAUNTS_BEHIND = [`${rival} is formatting the price volume already.`, `${rival} just uploaded volume one.`, `${rival}'s capture manager is smiling.`];
    const streakEl = () => $("#sprStreak");
    const showStreak = () => {
      const e = streakEl();
      if (!e) return;
      e.textContent = clean >= 20 ? `${clean} clean keys${clean >= 60 ? ": unstoppable" : clean >= 40 ? ": on fire" : ""}` : "";
      e.className = "spstreak" + (clean >= 60 ? " hot3" : clean >= 40 ? " hot2" : clean >= 20 ? " hot1" : "");
      textEl.classList.toggle("flow", clean >= 40);
    };
    const inp = $("#sprIn"), textEl = $("#sprText");
    const render = () => {
      const ok = esc(text.slice(0, pos)), bad = esc(text.slice(pos, pos + typedWrong.length)), rest = text.slice(pos + typedWrong.length);
      textEl.innerHTML = `<span class="ok">${ok}</span><span class="bad">${bad || ""}</span><span class="cur">${esc(rest[0] || "")}</span>${esc(rest.slice(1))}`;
    };
    render();
    textEl.onclick = () => inp.focus();
    let n = 3;
    const cd = setInterval(() => {
      n--;
      $("#sprCount").textContent = n > 0 ? n : "Go";
      if (n <= 0) {
        clearInterval(cd);
        started = true;
        t0 = performance.now();
        inp.focus();
        setTimeout(() => {
          const c = $("#sprCount");
          if (c) c.classList.add("gone");
        }, 500);
        raf = requestAnimationFrame(tick);
      }
    }, 650);
    inp.focus();
    inp.addEventListener("keydown", (e) => {
      if (!started || over) {
        e.preventDefault();
        return;
      }
      if (e.key === "Backspace") {
        e.preventDefault();
        if (typedWrong) typedWrong = typedWrong.slice(0, -1);
        render();
        return;
      }
      if (e.key.length !== 1) return;
      e.preventDefault();
      keys++;
      if (!typedWrong && e.key === text[pos]) {
        pos++;
        clean++;
        bestClean = Math.max(bestClean, clean);
        mgTick(false);
        if (pos >= text.length) finish();
      } else {
        errs++;
        if (clean >= 20) {
          textEl.classList.remove("shake");
          void textEl.offsetWidth;
          textEl.classList.add("shake");
        }
        clean = 0;
        mgTick(true);
        if (typedWrong.length < 8) typedWrong += text[pos + typedWrong.length] || " ";
      }
      render();
      showStreak();
    });
    inp.addEventListener("input", () => {
      inp.value = "";
    });
    const wpm = () => {
      const m = (performance.now() - t0) / 6e4;
      return m > 0.02 ? pos / 5 / m : 0;
    };
    function tick() {
      if (over) return;
      const m = (performance.now() - t0) / 6e4;
      rivalAt = Math.min(1, rivalWpm * 5 * m / text.length);
      $("#sprRiv").style.width = rivalAt * 100 + "%";
      $("#sprYou").style.width = pos / text.length * 100 + "%";
      $("#sprWpm").textContent = Math.round(wpm()) + " WPM";
      const prog = pos / text.length;
      for (const mark of [0.33, 0.66]) if (taunted < mark && prog >= mark) {
        taunted = mark;
        const ahead = prog > rivalAt, L2 = ahead ? TAUNTS_AHEAD : TAUNTS_BEHIND;
        $("#sprHint").textContent = L2[Math.floor(Math.random() * L2.length)];
        $("#sprHint").className = "sub " + (ahead ? "good" : "bad");
      }
      if (m > 1.5) {
        finish();
        return;
      }
      raf = requestAnimationFrame(tick);
    }
    function finish() {
      if (over) return;
      over = true;
      cancelAnimationFrame(raf);
      const w = Math.round(wpm()), acc = keys ? (keys - errs) / keys : 0, prog = pos / text.length;
      const beat = prog >= 1 && rivalAt < 1;
      const score2 = clamp3(prog * (0.35 + 0.5 * clamp3(w / (rivalWpm * 1.1), 0, 1.2)) * (acc * acc) + (beat ? 0.15 : 0), 0, 1);
      if (beat) sfx("win");
      setTimeout(() => done(score2, w, [
        beat ? `You hit submit before ${esc(rival)}.` : prog >= 1 ? `${esc(rival)} submitted first.` : "Time ran out before you finished.",
        `${w} words per minute, ${Math.round(acc * 100)}% accuracy, longest clean run ${bestClean} keys.`
      ]), 500);
    }
    return () => {
      over = true;
      clearInterval(cd);
      cancelAnimationFrame(raf);
    };
  }
  var HOLES = [
    {
      par: 2,
      tee: [130, 400],
      cup: [780, 210],
      wind: [0.6, -0.2],
      fair: [[[90, 440], [300, 330], [560, 260], [820, 160], [880, 250], [620, 330], [340, 430], [140, 480]]],
      green: [[780, 210, 80, 56]],
      sand: [[650, 300, 54, 26]],
      water: []
    },
    {
      par: 3,
      tee: [120, 120],
      cup: [820, 430],
      wind: [-0.4, 0.5],
      fair: [[[80, 80], [380, 70], [520, 180], [560, 320], [760, 380], [900, 470], [780, 520], [520, 420], [400, 260], [110, 170]]],
      green: [[820, 430, 84, 58]],
      sand: [[700, 350, 40, 22], [900, 390, 30, 40]],
      water: [[[400, 330], [520, 300], [560, 380], [520, 500], [380, 520], [330, 430]]]
    },
    {
      par: 3,
      tee: [480, 500],
      cup: [470, 90],
      wind: [0.8, 0.1],
      fair: [[[400, 540], [560, 540], [610, 380], [560, 230], [560, 120], [400, 110], [360, 260], [420, 400]]],
      green: [[470, 92, 90, 54]],
      sand: [[360, 120, 34, 26], [590, 140, 30, 30]],
      water: [[[180, 220], [330, 200], [380, 300], [330, 400], [200, 410], [140, 320]]]
    }
  ];
  function inPoly(p, poly2) {
    let c = false;
    for (let i = 0, j = poly2.length - 1; i < poly2.length; j = i++) {
      const [xi, yi] = poly2[i], [xj, yj] = poly2[j];
      if (yi > p[1] !== yj > p[1] && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  var inEll = (p, e) => ((p[0] - e[0]) / e[2]) ** 2 + ((p[1] - e[1]) / e[3]) ** 2 <= 1;
  function surface(h2, p) {
    if (p[0] < 10 || p[1] < 10 || p[0] > 950 || p[1] > 550) return "out";
    if (h2.water.some((w) => inPoly(p, w))) return "water";
    if (h2.green.some((g) => inEll(p, g))) return "green";
    if (h2.sand.some((s) => inEll(p, s))) return "sand";
    if (h2.fair.some((f) => inPoly(p, f))) return "fair";
    return "rough";
  }
  var FRICTION = { green: 0.985, fair: 0.972, rough: 0.94, sand: 0.86, water: 0.9, out: 0.9 };
  function golf(body, done) {
    const lvl = mastery("golf");
    body.innerHTML = `<div class="golf"><div class="ghud"><span id="gHole"></span><span id="gStrokes"></span><span id="gWind"></span><span id="gLie"></span></div><canvas id="gCv" width="960" height="560" aria-label="Golf hole. Drag back from the ball to aim, release to swing."></canvas><p class="sub" id="gMsg">Drag back from the ball. The dotted line shows where you are aiming.</p></div>`;
    const cv = $("#gCv"), ctx = cv.getContext("2d");
    let hi = 0, h2 = HOLES[0], ball, last, vel = [0, 0], z = 0, vz = 0, strokes = 0, total2 = 0, perHole = [], drag = null, moving = false, raf = 0, over = false, sunk = 0, msgT = 0, acc = 0, lastTs2 = 0, wasAir = false;
    const fxg = makeFx(cv), trail = [];
    const wind = () => {
      const s = 1 - lvl * 0.04;
      return [h2.wind[0] * s, h2.wind[1] * s];
    };
    const bg = document.createElement("canvas");
    bg.width = 960;
    bg.height = 560;
    const bx = bg.getContext("2d");
    function paintHole() {
      bx.fillStyle = "#2f6b3c";
      bx.fillRect(0, 0, 960, 560);
      let seed = hi * 977 + 13;
      const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      for (let i = 0; i < 260; i++) {
        bx.fillStyle = rnd() > 0.5 ? "rgba(20,60,30,.18)" : "rgba(90,150,80,.12)";
        bx.beginPath();
        bx.arc(rnd() * 960, rnd() * 560, 6 + rnd() * 18, 0, 7);
        bx.fill();
      }
      for (let i = 0; i < 34; i++) {
        const x = rnd() * 960, y = rnd() * 560;
        if (surface(h2, [x, y]) !== "rough") continue;
        const r = 14 + rnd() * 12;
        bx.fillStyle = "rgba(0,0,0,.18)";
        bx.beginPath();
        bx.ellipse(x + 6, y + 8, r, r * 0.7, 0, 0, 7);
        bx.fill();
        const g = bx.createRadialGradient(x - r * 0.3, y - r * 0.4, 2, x, y, r);
        g.addColorStop(0, "#5f9a4c");
        g.addColorStop(1, "#1f4f2a");
        bx.fillStyle = g;
        bx.beginPath();
        bx.arc(x, y, r, 0, 7);
        bx.fill();
      }
      const poly2 = (pts, fill) => {
        bx.beginPath();
        pts.forEach(([x, y], i) => {
          const [px, py] = pts[(i - 1 + pts.length) % pts.length];
          if (!i) bx.moveTo((x + px) / 2, (y + py) / 2);
          bx.quadraticCurveTo(x, y, (x + pts[(i + 1) % pts.length][0]) / 2, (y + pts[(i + 1) % pts.length][1]) / 2);
        });
        bx.closePath();
        bx.fillStyle = fill;
        bx.fill();
      };
      h2.fair.forEach((f) => {
        poly2(f, "#4f9a4f");
        bx.save();
        bx.clip();
        bx.globalAlpha = 0.12;
        bx.fillStyle = "#fff";
        for (let x = -560; x < 960; x += 44) {
          bx.beginPath();
          bx.moveTo(x, 0);
          bx.lineTo(x + 22, 0);
          bx.lineTo(x + 22 + 560, 560);
          bx.lineTo(x + 560, 560);
          bx.fill();
        }
        bx.restore();
      });
      h2.water.forEach((w) => {
        poly2(w, "#2a6f9e");
        bx.save();
        bx.clip();
        const g = bx.createLinearGradient(0, 0, 0, 560);
        g.addColorStop(0, "rgba(255,255,255,.18)");
        g.addColorStop(1, "rgba(0,30,60,.25)");
        bx.fillStyle = g;
        bx.fillRect(0, 0, 960, 560);
        bx.restore();
      });
      h2.sand.forEach((s) => {
        bx.fillStyle = "#e2cf9a";
        bx.beginPath();
        bx.ellipse(s[0], s[1], s[2], s[3], 0.2, 0, 7);
        bx.fill();
        bx.strokeStyle = "rgba(120,90,40,.35)";
        bx.lineWidth = 2;
        bx.stroke();
      });
      h2.green.forEach((g) => {
        bx.fillStyle = "#7cc671";
        bx.beginPath();
        bx.ellipse(g[0], g[1], g[2], g[3], 0, 0, 7);
        bx.fill();
        bx.strokeStyle = "rgba(255,255,255,.25)";
        bx.lineWidth = 2;
        bx.stroke();
      });
      bx.fillStyle = "#6fb365";
      bx.fillRect(h2.tee[0] - 22, h2.tee[1] - 14, 44, 28);
      bx.fillStyle = "#fff";
      [[-16, 0], [16, 0]].forEach(([dx]) => {
        bx.beginPath();
        bx.arc(h2.tee[0] + dx, h2.tee[1] - 10, 3, 0, 7);
        bx.fill();
      });
      bx.fillStyle = "#10202e";
      bx.beginPath();
      bx.ellipse(h2.cup[0], h2.cup[1], 7, 5, 0, 0, 7);
      bx.fill();
    }
    function startHole() {
      h2 = HOLES[hi];
      ball = [...h2.tee];
      last = [...ball];
      vel = [0, 0];
      z = 0;
      vz = 0;
      strokes = 0;
      moving = false;
      paintHole();
      hud();
    }
    function hud() {
      const w = wind(), sp = Math.hypot(...w);
      $("#gHole").textContent = `Hole ${hi + 1} of 3 \xB7 par ${h2.par}`;
      $("#gStrokes").textContent = `Strokes ${strokes} \xB7 round ${total2 + strokes}`;
      $("#gWind").innerHTML = `Wind <svg viewBox="-10 -10 20 20" width="18" height="18" style="vertical-align:-4px"><path transform="rotate(${Math.atan2(w[1], w[0]) * 57.3})" d="M-7 0h12M2-4l4 4-4 4" stroke="currentColor" stroke-width="2.2" fill="none"/></svg> ${Math.round(sp * 10)} mph`;
      $("#gLie").textContent = { fair: "Fairway", rough: "Rough", sand: "Bunker", green: "Green", water: "Water", out: "Out" }[surface(h2, ball)];
    }
    const msg = (t) => {
      $("#gMsg").textContent = t;
      msgT = performance.now();
    };
    const toLocal = (e) => {
      const r = cv.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width * 960, (e.clientY - r.top) / r.height * 560];
    };
    cv.addEventListener("pointerdown", (e) => {
      if (moving || over) return;
      const p = toLocal(e);
      if (Math.hypot(p[0] - ball[0], p[1] - ball[1]) > 60) return;
      drag = { from: p, to: p };
      cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener("pointermove", (e) => {
      if (drag) drag.to = toLocal(e);
    });
    cv.addEventListener("pointerup", () => {
      if (!drag) return;
      const dx = drag.from[0] - drag.to[0], dy = drag.from[1] - drag.to[1];
      drag = null;
      const pull = Math.min(160, Math.hypot(dx, dy));
      if (pull < 8) return;
      const lie = surface(h2, ball), putt = lie === "green";
      let power = pull / 160 * (putt ? 9 : 17) * (lie === "sand" ? 0.6 : lie === "rough" ? 0.82 : 1);
      const ang = Math.atan2(dy, dx) + (Math.random() - 0.5) * (putt ? 0.02 : 0.09) * (1 - lvl * 0.06);
      vel = [Math.cos(ang) * power, Math.sin(ang) * power];
      vz = putt ? 0 : power * 0.55;
      z = 0.01;
      last = [...ball];
      strokes++;
      moving = true;
      hud();
      trail.length = 0;
      if (putt) mgTick(false);
      else {
        mgThud();
        if (lie === "sand") fxg.burst(ball[0], ball[1], "#e2cf9a", 22, 200);
        else fxg.burst(ball[0], ball[1], "#6fb365", 8, 140);
      }
    });
    function step() {
      if (!moving) return;
      if (z > 0) {
        const w = wind();
        vel[0] += w[0] * 0.04;
        vel[1] += w[1] * 0.04;
        z += vz * 0.3;
        vz -= 0.55;
        if (z <= 0) {
          z = 0;
          vz = 0;
          vel[0] *= 0.6;
          vel[1] *= 0.6;
          const s = surface(h2, ball);
          if (s === "sand") fxg.burst(ball[0], ball[1], "#e2cf9a", 14, 120);
          else if (s !== "water") fxg.burst(ball[0], ball[1], "rgba(120,200,110,.8)", 5, 80);
        }
      } else {
        const s = surface(h2, ball);
        const f = FRICTION[s] - (s === "rough" ? 0 : 0);
        vel[0] *= f;
        vel[1] *= f;
        const dc = Math.hypot(ball[0] - h2.cup[0], ball[1] - h2.cup[1]), sp = Math.hypot(vel[0], vel[1]);
        if (dc < 9 && sp < 5.5) {
          moving = false;
          ball = [...h2.cup];
          holeDone();
          return;
        }
        if (dc < 7 && sp < 8) {
          vel[0] *= 0.7;
          vel[1] *= 0.7;
        }
        if (s === "water" || s === "out") {
          if (s === "water") {
            fxg.burst(ball[0], ball[1], "#bfe3ff", 26, 240);
            fxg.shake(4);
            sfx("bad");
          }
          moving = false;
          strokes++;
          ball = [...last];
          vel = [0, 0];
          msg(s === "water" ? "Splash. One stroke penalty, playing from where you were." : "Out of bounds. One stroke penalty.");
          hud();
          return;
        }
      }
      ball[0] += vel[0];
      ball[1] += vel[1];
      trail.push([ball[0], ball[1] - z]);
      if (trail.length > 26) trail.shift();
      if (z === 0 && Math.hypot(vel[0], vel[1]) < 0.08) {
        moving = false;
        vel = [0, 0];
        hud();
        if (strokes >= h2.par + 4) {
          msg("Picking up. Max strokes for this hole.");
          holeDone();
        }
      }
    }
    function holeDone() {
      total2 += strokes;
      perHole.push(strokes);
      sunk = performance.now();
      const d = strokes - h2.par;
      msg(strokes === 1 ? "Hole in one!" : d <= -2 ? "Eagle!" : d === -1 ? "Birdie!" : d === 0 ? "Par. Solid." : d === 1 ? "Bogey." : `${d} over on that one.`);
      mgNote(2, true, 0);
      setTimeout(() => mgNote(4, true, 0), 120);
      if (strokes === 1) markFun("ace");
      if (d <= -1) {
        sfx("win");
        fxg.burst(h2.cup[0], h2.cup[1] - 20, "#c9a23a", strokes === 1 ? 70 : 36, 380);
        fxg.burst(h2.cup[0], h2.cup[1] - 20, "#f6f3ea", 24, 300);
        fxg.shake(strokes === 1 ? 12 : 6);
      }
      setTimeout(() => {
        if (over) return;
        if (hi < 2) {
          hi++;
          startHole();
        } else finish();
      }, 1300);
    }
    function finish() {
      over = true;
      cancelAnimationFrame(raf);
      const par = HOLES.reduce((a, x) => a + x.par, 0), d = total2 - par;
      const score2 = clamp3((5 - d) / 6, 0, 1);
      done(score2, 30 - total2, [`${total2} strokes on a par ${par} (${d === 0 ? "even" : d > 0 ? "+" + d : d}).`, `Holes: ${perHole.map((s, i) => `${s}/${HOLES[i].par}`).join(", ")}.`, score2 >= 0.7 ? "Your guest is still talking about that round." : "Good conversation, at least."]);
    }
    function draw2(ts) {
      const dt = lastTs2 ? Math.min(0.1, (ts - lastTs2) / 1e3) : 1 / 60;
      lastTs2 = ts;
      acc += dt;
      while (acc >= 1 / 60) {
        step();
        acc -= 1 / 60;
      }
      ctx.drawImage(bg, 0, 0);
      if (trail.length > 1) {
        for (let i = 1; i < trail.length; i++) {
          ctx.strokeStyle = `rgba(255,255,255,${i / trail.length * 0.45})`;
          ctx.lineWidth = 1 + i / trail.length * 3;
          ctx.beginPath();
          ctx.moveTo(trail[i - 1][0], trail[i - 1][1]);
          ctx.lineTo(trail[i][0], trail[i][1]);
          ctx.stroke();
        }
        if (!moving && trail.length) trail.shift();
      }
      const fx = h2.cup[0], fy = h2.cup[1], wv = reduced() ? 0 : Math.sin(ts / 260) * 3;
      ctx.strokeStyle = "#f6f3ea";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx, fy - 56);
      ctx.stroke();
      const w = wind(), dir = Math.sign(w[0]) || 1;
      ctx.fillStyle = "#c9a23a";
      ctx.beginPath();
      ctx.moveTo(fx, fy - 56);
      ctx.quadraticCurveTo(fx + dir * 14, fy - 52 + wv, fx + dir * 28, fy - 47 + wv);
      ctx.lineTo(fx, fy - 38);
      ctx.fill();
      if (drag) {
        const dx = drag.from[0] - drag.to[0], dy = drag.from[1] - drag.to[1], pull = Math.min(160, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
        const putt = surface(h2, ball) === "green", reach = pull / 160 * (putt ? 150 : 420);
        ctx.setLineDash([6, 8]);
        ctx.strokeStyle = "rgba(255,255,255,.85)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ball[0], ball[1]);
        ctx.lineTo(ball[0] + Math.cos(a) * reach, ball[1] + Math.sin(a) * reach);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = pull > 140 ? "#ef7d72" : "#c9a23a";
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(ball[0], ball[1]);
        ctx.lineTo(ball[0] - Math.cos(a) * pull * 0.4, ball[1] - Math.sin(a) * pull * 0.4);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(0,0,0,.28)";
      ctx.beginPath();
      ctx.ellipse(ball[0] + z * 0.5, ball[1] + 3 + z * 0.3, 6, 3.5, 0, 0, 7);
      ctx.fill();
      const r = 6 + z * 0.05;
      const g = ctx.createRadialGradient(ball[0] - 2, ball[1] - z - 2, 1, ball[0], ball[1] - z, r);
      g.addColorStop(0, "#fff");
      g.addColorStop(1, "#cfd6de");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ball[0], ball[1] - z, r, 0, 7);
      ctx.fill();
      if (!moving && !drag && !over && !reduced()) {
        ctx.strokeStyle = `rgba(255,255,255,${0.35 + Math.sin(ts / 300) * 0.25})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ball[0], ball[1], 16, 0, 7);
        ctx.stroke();
      }
      fxg.draw(ctx, dt);
      if (sunk && ts - sunk < 1200) {
        ctx.globalAlpha = 1 - (ts - sunk) / 1200;
        ctx.font = '700 44px "Source Serif 4", Georgia, serif';
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.fillText($("#gMsg").textContent, 480, 290);
        ctx.globalAlpha = 1;
        ctx.textAlign = "left";
      }
      if (!over) raf = requestAnimationFrame(draw2);
    }
    startHole();
    raf = requestAnimationFrame(draw2);
    return () => {
      over = true;
      cancelAnimationFrame(raf);
    };
  }
  function lift(body, done) {
    const lvl = mastery("lift");
    body.innerHTML = `<div class="lift"><div class="ghud"><span id="lRep">Rep 1 of 8</span><span id="lMiss">Misses 0 of 3</span><span id="lWeight"></span></div><canvas id="lCv" width="960" height="460" aria-label="Lift meter. Press Space or tap when the marker is in the green band."></canvas><button class="btn gold big" id="lBtn">Lift (Space)</button></div>`;
    const cv = $("#lCv"), ctx = cv.getContext("2d");
    const weight = 135 + Math.round(Math.min(450, G4.S.fitness || 0) / 2 / 5) * 5 + lvl * 10;
    $("#lWeight").textContent = `${weight} lb`;
    let rep2 = 0, hits = 0, perfect = 0, miss = 0, t = 0, lastTs2 = 0, raf = 0, over = false, flash = null, lifted = 0, liftT = -9, chain = 0, goal = 8, pr = 0;
    const fx = makeFx(cv);
    const band = () => ({ c: 0.5 + Math.sin(rep2 * 2.3) * 0.25, w: pr === 1 ? 0.045 : Math.max(0.05, (0.2 - rep2 * 0.018) * (1 + lvl * 0.05)) });
    const speed = () => 0.55 + rep2 * 0.09;
    const marker = () => (Math.sin(t * speed() * Math.PI) + 1) / 2;
    function press() {
      if (over || performance.now() - liftT < 380) return;
      const m = marker(), b = band(), d = Math.abs(m - b.c);
      if (d <= b.w / 2) {
        hits++;
        rep2++;
        const p = d <= b.w * 0.15;
        if (p) {
          perfect++;
          chain++;
        } else chain = 0;
        flash = { ok: true, p, at: performance.now() };
        liftT = performance.now();
        setTimeout(mgThud, 420);
        fx.burst(480, 250, p ? "#f6f3ea" : "rgba(246,243,234,.6)", p ? 26 : 10, p ? 320 : 200);
        fx.shake(p ? 10 : 5);
        if (p) mgNote(rep2 % 5, true, rep2 * 2);
        if (chain >= 2) fx.pop(480, 170, `Perfect \xD7${chain}`, "#c9a23a", 30);
        if (pr === 1 && rep2 >= 9) {
          pr = 2;
          markFun("pr");
          fx.pop(480, 130, "New PR!", "#c9a23a", 48);
          fx.burst(480, 200, "#c9a23a", 40, 420);
          sfx("win");
        }
      } else if (pr === 1) {
        pr = 3;
        flash = { ok: false, at: performance.now() };
        fx.shake(16);
        sfx("bad");
      } else {
        miss++;
        chain = 0;
        flash = { ok: false, at: performance.now() };
        fx.shake(12);
        mgTick(true);
      }
      if (rep2 === 8 && miss <= 1 && !pr) {
        pr = 1;
        goal = 9;
        $("#lWeight").textContent = `${weight + 25} lb \xB7 PR attempt`;
        fx.pop(480, 130, "PR attempt: +25 lb", "#ef7d72", 36);
      }
      $("#lRep").textContent = pr ? "PR attempt" : `Rep ${Math.min(8, rep2 + 1)} of 8`;
      $("#lMiss").textContent = `Misses ${miss} of 3`;
      if (rep2 >= goal || miss >= 3 || pr >= 2) {
        over = true;
        setTimeout(finish, pr >= 2 ? 1100 : 700);
      }
    }
    const onKey = (e) => {
      if (e.code === "Space" || e.key === "Enter") {
        e.preventDefault();
        press();
      }
    };
    addEventListener("keydown", onKey);
    $("#lBtn").onclick = press;
    cv.onpointerdown = press;
    function finish() {
      cancelAnimationFrame(raf);
      removeEventListener("keydown", onKey);
      const clean = Math.min(8, hits), score2 = clamp3(clean / 8 * 0.85 + Math.min(8, perfect) / 8 * 0.15 - miss * 0.04 + (pr === 2 ? 0.06 : 0), 0, 1);
      done(score2, hits, [`${clean} clean reps at ${weight} lb${perfect ? `, ${perfect} perfect` : ""}.`, ...pr === 2 ? [`Then you hit a personal record at ${weight + 25} lb.`] : pr === 3 ? [`The PR attempt at ${weight + 25} lb did not go up. Next time.`] : [], miss >= 3 ? "You racked it after three misses." : miss ? `${miss} missed timing.` : "Not a single missed rep."]);
    }
    function draw2(ts) {
      const dt = lastTs2 ? Math.min(0.05, (ts - lastTs2) / 1e3) : 0;
      lastTs2 = ts;
      if (!over) t += dt;
      ctx.clearRect(0, 0, 960, 460);
      const g = ctx.createRadialGradient(480, 240, 40, 480, 240, 520);
      g.addColorStop(0, "#22324a");
      g.addColorStop(1, "#0e1726");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 960, 460);
      ctx.fillStyle = "#18263b";
      ctx.fillRect(0, 340, 960, 120);
      const since = (performance.now() - liftT) / 1e3, up = since < 0.9 ? Math.sin(Math.min(1, since / 0.9) * Math.PI) : 0;
      const by = 250 - up * 120;
      ctx.fillStyle = "rgba(0,0,0,.35)";
      ctx.beginPath();
      ctx.ellipse(480, 352, 300 - up * 40, 14, 0, 0, 7);
      ctx.fill();
      ctx.fillStyle = "#b8c1cc";
      ctx.fillRect(150, by - 5, 660, 10);
      const plate = (x, h2, w, c) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.roundRect(x - w / 2, by - h2 / 2, w, h2, 4);
        ctx.fill();
      };
      [[205, 150, 26, "#13284a"], [235, 124, 22, "#1f5fae"], [262, 96, 18, "#c9a23a"]].forEach(([x, h2, w, c]) => {
        plate(x, h2, w, c);
        plate(960 - x, h2, w, c);
      });
      ctx.fillStyle = "#8c96a3";
      ctx.fillRect(176, by - 9, 10, 18);
      ctx.fillRect(774, by - 9, 10, 18);
      const mx = 180, mw = 600, my = 400, b = band();
      ctx.fillStyle = "rgba(255,255,255,.1)";
      ctx.beginPath();
      ctx.roundRect(mx, my, mw, 22, 11);
      ctx.fill();
      ctx.fillStyle = "#5cc995";
      ctx.beginPath();
      ctx.roundRect(mx + (b.c - b.w / 2) * mw, my, b.w * mw, 22, 11);
      ctx.fill();
      ctx.fillStyle = "#c9f2dc";
      ctx.fillRect(mx + (b.c - b.w * 0.075) * mw, my, b.w * 0.15 * mw, 22);
      const m = marker();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.roundRect(mx + m * mw - 4, my - 8, 8, 38, 4);
      ctx.fill();
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i < hits ? "#c9a23a" : "rgba(255,255,255,.18)";
        ctx.beginPath();
        ctx.arc(480 - 7 * 18 / 2 * 2 + i * 36, 40, 9, 0, 7);
        ctx.fill();
      }
      fx.draw(ctx, dt);
      if (flash && performance.now() - flash.at < 700) {
        const a = 1 - (performance.now() - flash.at) / 700;
        ctx.globalAlpha = a;
        ctx.font = '700 40px "Source Serif 4", Georgia, serif';
        ctx.textAlign = "center";
        ctx.fillStyle = flash.ok ? flash.p ? "#c9a23a" : "#5cc995" : "#ef7d72";
        ctx.fillText(flash.ok ? flash.p ? "Perfect" : "Good" : "Miss", 480, 110);
        ctx.globalAlpha = 1;
        ctx.textAlign = "left";
      }
      raf = requestAnimationFrame(draw2);
    }
    raf = requestAnimationFrame(draw2);
    cv.tabIndex = 0;
    setTimeout(() => cv.focus(), 0);
    return () => {
      over = true;
      cancelAnimationFrame(raf);
      removeEventListener("keydown", onKey);
    };
  }
  function pitch(body, done) {
    const lvl = mastery("pitch");
    body.innerHTML = `<div class="lift"><div class="ghud"><span id="pStreak">Streak 0</span><span id="pPanel">Panel interest 50%</span><span id="pLeft"></span></div><canvas id="pCv" width="960" height="460" aria-label="Rhythm lanes. Press D, F, J or K as each beat crosses the line."></canvas></div>`;
    const cv = $("#pCv"), ctx = cv.getContext("2d");
    const KEYS3 = ["d", "f", "j", "k"], COLORS = ["#1f5fae", "#5cc995", "#c9a23a", "#ef7d72"];
    const BPM = 96 + lvl * 4, beat = 60 / BPM, LEN = 44, travel = 1.5 - lvl * 0.03;
    const notes = [];
    let tb = 2, rnd = Math.random() * 1e3;
    const r = () => {
      rnd = (rnd * 9301 + 49297) % 233280;
      return rnd / 233280;
    };
    while (notes.length < LEN) {
      const lane = Math.floor(r() * 4);
      notes.push({ t: tb * beat, lane, hit: 0 });
      if (r() < 0.12 + lvl * 0.012) notes.push({ t: tb * beat, lane: (lane + 1 + Math.floor(r() * 3)) % 4, hit: 0 });
      tb += r() < 0.25 ? 0.5 : r() < 0.15 ? 2 : 1;
    }
    const total2 = notes.length;
    let t = -0.6, lastTs2 = 0, raf = 0, over = false, streak = 0, best = 0, perfect = 0, good = 0, miss = 0, panel = 0.5, points = 0, hitN = 0, lastBeat = -1;
    const flashes = [], press = [0, 0, 0, 0], fx = makeFx(cv);
    const mult = () => streak >= 24 ? 4 : streak >= 16 ? 3 : streak >= 8 ? 2 : 1;
    const MILESTONES2 = { 8: "The panel leans in", 16: "Evaluators taking notes", 24: "They stopped checking email", 36: "Standing ovation territory" };
    let k = 0;
    const panelLooks = [0, 1, 2].map((i) => makeLook(() => {
      const x = Math.sin((G4.S.day * 13 + i * 101 + k++ * 7.31) * 12.9898) * 43758.5453;
      return x - Math.floor(x);
    }));
    preload([G4.S.player.look, ...panelLooks]);
    const LX = (i) => 300 + i * 90, HIT = 380;
    function judge(lane) {
      if (over) return;
      press[lane] = performance.now();
      let bi = -1, bd = 1;
      for (let i = 0; i < notes.length; i++) {
        const n2 = notes[i];
        if (n2.hit || n2.lane !== lane) continue;
        const d = Math.abs(n2.t - t);
        if (d < bd) {
          bd = d;
          bi = i;
        }
        if (n2.t - t > 0.3) break;
      }
      if (bi < 0 || bd > 0.17) {
        if (streak >= 8) fx.shake(8);
        streak = 0;
        panel = Math.max(0, panel - 0.03);
        flashes.push({ lane, txt: "Off beat", c: "#ef7d72", at: performance.now() });
        mgTick(true);
        return;
      }
      const n = notes[bi];
      n.hit = bd <= 0.07 ? 2 : 1;
      if (n.hit === 2) {
        perfect++;
        panel = Math.min(1, panel + 0.03);
      } else {
        good++;
        panel = Math.min(1, panel + 0.015);
      }
      streak++;
      best = Math.max(best, streak);
      points += (n.hit === 2 ? 100 : 60) * mult();
      mgNote(lane, n.hit === 2, hitN++);
      fx.burst(LX(lane), HIT, COLORS[lane], n.hit === 2 ? 18 : 8, n.hit === 2 ? 300 : 180);
      if (streak === 24) markFun("x4");
      if (MILESTONES2[streak]) {
        fx.pop(480, 150, MILESTONES2[streak], "#f6f3ea", 34);
        fx.shake(5);
        sfx("good");
      }
      flashes.push({ lane, txt: n.hit === 2 ? "Perfect" : "Good", c: n.hit === 2 ? "#c9a23a" : "#5cc995", at: performance.now() });
    }
    const onKey = (e) => {
      const i = KEYS3.indexOf(e.key.toLowerCase());
      const j = ["ArrowLeft", "ArrowDown", "ArrowUp", "ArrowRight"].indexOf(e.key);
      const L2 = i >= 0 ? i : j;
      if (L2 >= 0) {
        e.preventDefault();
        if (!e.repeat) judge(L2);
      }
    };
    addEventListener("keydown", onKey);
    cv.onpointerdown = (e) => {
      const rc = cv.getBoundingClientRect(), x = (e.clientX - rc.left) / rc.width * 960;
      const L2 = Math.round((x - 300) / 90);
      if (L2 >= 0 && L2 < 4) judge(L2);
    };
    function finish() {
      over = true;
      cancelAnimationFrame(raf);
      removeEventListener("keydown", onKey);
      const acc = (perfect + good * 0.6) / total2;
      const score2 = clamp3(acc * 0.8 + best / total2 * 0.2, 0, 1);
      done(score2, best, [`${points.toLocaleString()} points. ${perfect} perfect, ${good} good, ${miss} missed out of ${total2} beats.`, `Longest streak ${best}. The panel ended ${Math.round(panel * 100)}% engaged.`, panel > 0.8 ? "Two evaluators were nodding along by the end." : panel < 0.35 ? "Someone on the panel checked their phone." : "Polite interest from the panel."]);
    }
    function draw2(ts) {
      const dt = lastTs2 ? Math.min(0.05, (ts - lastTs2) / 1e3) : 0;
      lastTs2 = ts;
      if (!over) t += dt;
      for (const n of notes) if (!n.hit && n.t < t - 0.17) {
        n.hit = -1;
        miss++;
        if (streak >= 8) fx.shake(8);
        streak = 0;
        panel = Math.max(0, panel - 0.05);
      }
      const bt = Math.floor(t / (beat / 2));
      if (!over && t >= 0 && bt !== lastBeat) {
        lastBeat = bt;
        if (bt % 2 === 0) mgKick(bt % 8 === 0);
        else if (streak >= 8) mgHat();
      }
      const pulse = t >= 0 ? Math.pow(1 - t / beat % 1, 3) : 0;
      const g = ctx.createLinearGradient(0, 0, 0, 460);
      g.addColorStop(0, "#1a2a42");
      g.addColorStop(1, "#0d1524");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 960, 460);
      ctx.fillStyle = `rgba(246,243,234,${0.05 + pulse * (0.03 + mult() * 0.012)})`;
      ctx.beginPath();
      ctx.roundRect(260, 20, 440, 420, 14);
      ctx.fill();
      if (mult() > 1) {
        const gl = ctx.createLinearGradient(0, HIT, 0, 30);
        gl.addColorStop(0, `rgba(201,162,58,${0.08 * mult() * (0.6 + pulse * 0.4)})`);
        gl.addColorStop(1, "rgba(201,162,58,0)");
        ctx.fillStyle = gl;
        ctx.fillRect(264, 30, 432, HIT - 30);
      }
      const spot = ctx.createRadialGradient(150, 400, 10, 150, 400, 170);
      spot.addColorStop(0, "rgba(255,226,170,0.22)");
      spot.addColorStop(1, "rgba(255,226,170,0)");
      ctx.fillStyle = spot;
      ctx.fillRect(0, 200, 330, 260);
      for (let i = 0; i < 3; i++) drawChar(ctx, panelLooks[i], "sw", 7, 800 + i * 55, 384 - (panel > 0.7 ? 3 : 0), 0.42);
      ctx.fillStyle = "#3a4e6d";
      ctx.fillRect(748, 372, 208, 8);
      ctx.fillStyle = "#24344d";
      ctx.fillRect(756, 380, 192, 34);
      ctx.fillStyle = "rgba(201,162,58,0.8)";
      ctx.fillRect(830, 388, 44, 10);
      const walking = streak > 4, fr = walking ? 1 + Math.floor(t * 8) % 6 : 0, px = 150 + (walking ? Math.sin(t * 0.9) * 30 : 0);
      drawChar(ctx, G4.S.player.look, walking && Math.cos(t * 0.9) < 0 ? "sw" : "se", fr, px, 420, 0.5);
      for (let i = 0; i < 4; i++) {
        const x = LX(i), lit = performance.now() - press[i] < 120;
        ctx.fillStyle = lit ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.04)";
        ctx.fillRect(x - 36, 30, 72, 400);
        ctx.strokeStyle = COLORS[i];
        ctx.lineWidth = lit ? 5 : 3;
        ctx.beginPath();
        ctx.roundRect(x - 32, HIT - 14, 64, 28, 14);
        ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        ctx.font = '600 15px "Public Sans", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText(KEYS3[i].toUpperCase(), x, HIT + 46);
      }
      for (const n of notes) {
        if (n.hit > 0) continue;
        const y = HIT - (n.t - t) / travel * 340;
        if (y < 10 || y > 470) continue;
        ctx.globalAlpha = n.hit === -1 ? 0.25 : 1;
        ctx.fillStyle = COLORS[n.lane];
        ctx.beginPath();
        ctx.roundRect(LX(n.lane) - 30, y - 11, 60, 22, 11);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      const now = performance.now();
      for (const f of flashes) {
        const a = 1 - (now - f.at) / 600;
        if (a <= 0) continue;
        ctx.globalAlpha = a;
        ctx.fillStyle = f.c;
        ctx.font = '700 22px "Source Serif 4", Georgia, serif';
        ctx.fillText(f.txt, LX(f.lane), HIT - 30 - (1 - a) * 20);
        ctx.globalAlpha = 1;
      }
      while (flashes.length && now - flashes[0].at > 600) flashes.shift();
      ctx.textAlign = "left";
      ctx.fillStyle = "#f6f3ea";
      ctx.font = '700 26px "Source Serif 4", Georgia, serif';
      ctx.fillText(points.toLocaleString(), 24, 44);
      if (mult() > 1) {
        ctx.fillStyle = "#c9a23a";
        ctx.font = `800 ${Math.round(30 + pulse * 6)}px "Source Serif 4", Georgia, serif`;
        ctx.fillText("\xD7" + mult(), 24, 84);
      }
      fx.draw(ctx, dt);
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      ctx.fillRect(760, 428, 190, 10);
      ctx.fillStyle = panel > 0.7 ? "#5cc995" : panel > 0.35 ? "#c9a23a" : "#ef7d72";
      ctx.fillRect(760, 428, 190 * panel, 10);
      $("#pStreak").textContent = `Streak ${streak}`;
      $("#pPanel").textContent = `Panel interest ${Math.round(panel * 100)}%`;
      const left = notes.filter((n) => !n.hit).length;
      $("#pLeft").textContent = `${left} beats left`;
      if (!over && left === 0 && t > notes[notes.length - 1].t + 0.4) {
        finish();
        return;
      }
      raf = requestAnimationFrame(draw2);
    }
    raf = requestAnimationFrame(draw2);
    cv.tabIndex = 0;
    setTimeout(() => cv.focus(), 0);
    return () => {
      over = true;
      cancelAnimationFrame(raf);
      removeEventListener("keydown", onKey);
    };
  }
  function minigameCards() {
    const buffs = activeBuffs();
    return `<section class="mgcards">${Object.values(MINIGAMES2).map((d) => {
      const s = mgState(d.id), on = buffs.find((b) => b.id === d.buff.id);
      return `<article class="mgcard" data-g="${d.id}"><div class="mghero sm">${HERO[d.id]}</div><div><h3>${d.name}</h3><p class="sub">${d.where} \xB7 ${d.e} energy \xB7 ${d.h < 1 ? d.h * 60 + " min" : d.h + " h"}</p>${masteryBar(d.id)}<p class="sub">${esc(d.perk)}</p>${on ? `<p class="buff on">${esc(on.label)} active</p>` : ""}<button class="btn pri" data-act="mg" data-id="${d.id}">Play</button></div></article>`;
    }).join("")}</section>`;
  }
  var SUITS = ["\u2660", "\u2665", "\u2666", "\u2663"];
  var RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  var BJ = { shoe: [], player: [], dealer: [], bet: 0, state: "bet", msg: "", seenP: 0, seenD: 0, streak: 0, busy: false, net: 0 };
  var cardVal = (c) => c.r === "A" ? 11 : ["J", "Q", "K"].includes(c.r) ? 10 : +c.r;
  function total(h2) {
    let t = h2.reduce((a, c) => a + cardVal(c), 0), aces = h2.filter((c) => c.r === "A").length;
    while (t > 21 && aces--) t -= 10;
    return t;
  }
  function draw() {
    if (BJ.shoe.length < 15) {
      BJ.shoe = [];
      for (let d = 0; d < 6; d++) for (const s of SUITS) for (const r of RANKS) BJ.shoe.push({ s, r });
      for (let i = BJ.shoe.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [BJ.shoe[i], BJ.shoe[j]] = [BJ.shoe[j], BJ.shoe[i]];
      }
    }
    return BJ.shoe.pop();
  }
  var cardHTML = (c, hide, i, fresh = true, flip = false) => hide ? `<div class="pcard back ${fresh ? "" : "old"}" style="--i:${i}"></div>` : `<div class="pcard ${"\u2665\u2666".includes(c.s) ? "red" : ""} ${fresh ? "" : "old"} ${flip ? "flip" : ""}" style="--i:${i}"><b>${c.r}</b><span>${c.s}</span><em>${c.r}</em></div>`;
  function bjRender() {
    const bank = personal(), hideHole = BJ.state === "play";
    const flipHole = !hideHole && BJ.hidWas;
    BJ.hidWas = hideHole && BJ.dealer.length > 1;
    const seenD = BJ.seenD, seenP = BJ.seenP;
    BJ.seenD = BJ.dealer.length;
    BJ.seenP = BJ.player.length;
    const dTot = hideHole ? cardVal(BJ.dealer[0] || { r: "2" }) : total(BJ.dealer), pTot = total(BJ.player);
    const bets = [100, 500, 2500, 1e4].filter((b) => b <= bank);
    $("#mgBody").innerHTML = `<div class="bj">
    <div class="felt">
      <div class="bjrow"><span class="bjlab">Dealer${BJ.dealer.length ? ` \xB7 ${dTot}${hideHole ? "+" : ""}` : ""}</span><div class="hand">${BJ.dealer.map((c, i) => cardHTML(c, hideHole && i === 1, i - seenD, i >= seenD, flipHole && i === 1)).join("")}</div></div>
      ${BJ.net ? `<div class="bjchips ${BJ.net > 0 ? "in" : "out"}" aria-hidden="true">${"<i></i>".repeat(Math.min(8, 2 + Math.round(Math.log10(Math.abs(BJ.net)))))}</div>` : ""}
      <div class="bjmsg ${BJ.msg.startsWith("You win") || BJ.msg.startsWith("Blackjack") ? "win" : BJ.msg.startsWith("Dealer wins") || BJ.msg.startsWith("Bust") ? "lose" : ""}">${esc(BJ.msg || "Blackjack pays 3 to 2. Dealer stands on 17.")}</div>
      <div class="bjrow"><span class="bjlab">You${BJ.player.length ? ` \xB7 ${pTot}` : ""}${BJ.bet ? ` \xB7 bet ${money(BJ.bet)}` : ""}</span><div class="hand">${BJ.player.map((c, i) => cardHTML(c, false, i - seenP, i >= seenP)).join("")}</div></div>
    </div>
    <div class="bjside"><p class="bjbank">Personal account<strong>${money(bank)}</strong></p>
      ${BJ.streak >= 2 ? `<p class="bjhot">${BJ.streak} wins in a row${BJ.streak >= 4 ? ". The pit boss is watching." : "."}</p>` : BJ.streak <= -3 ? `<p class="sub">${-BJ.streak} losses in a row. Maybe call it a night.</p>` : ""}
      <p class="sub">Tonight: <b class="${(G4.S.casinoTonight || 0) >= 0 ? "pos" : "neg"}">${(G4.S.casinoTonight || 0) >= 0 ? "+" : ""}${money(G4.S.casinoTonight || 0)}</b></p>
      ${BJ.busy ? '<p class="sub">Dealer is drawing\u2026</p>' : BJ.state === "play" ? `<div class="bjact"><button class="btn gold big" data-bj="hit">Hit</button><button class="btn big" data-bj="stand">Stand</button>${BJ.player.length === 2 && bank >= BJ.bet ? '<button class="btn big" data-bj="double">Double</button>' : ""}</div>` : bets.length ? `<p class="sub">Place a bet</p><div class="bjact">${bets.map((b) => `<button class="btn ${b >= 2500 ? "gold" : "pri"}" data-bj="bet" data-v="${b}">${money(b)}</button>`).join("")}</div>` : '<p class="warn">Your personal account is empty. Pay yourself from the Founder screen if you want to keep playing.</p>'}
      <button class="btn ghost" data-bj="leave">Cash out and leave</button></div></div>`;
    $("#mgBody").onclick = (e) => {
      const b = e.target.closest("[data-bj]");
      if (b) bjAct(b.dataset.bj, +b.dataset.v);
    };
  }
  function bjSettle(mult, msg) {
    const net = BJ.bet * mult;
    casinoSettle(net);
    G4.S.casinoTonight = (G4.S.casinoTonight || 0) + net;
    BJ.msg = msg;
    BJ.state = "bet";
    BJ.net = net;
    if (net > 0) {
      BJ.streak = Math.max(0, BJ.streak) + 1;
      sfx(mult >= 1.5 ? "win" : "cash");
    } else if (net < 0) {
      BJ.streak = Math.min(0, BJ.streak) - 1;
      sfx("bad");
    }
  }
  function dealerPlay() {
    BJ.state = "reveal";
    BJ.busy = true;
    BJ.net = 0;
    bjRender();
    mgTick(false);
    const stepD = () => {
      if (MG.open === false || cur !== "blackjack") return;
      if (total(BJ.dealer) < 17) {
        BJ.dealer.push(draw());
        mgTick(false);
        bjRender();
        setTimeout(stepD, 650);
        return;
      }
      BJ.busy = false;
      const d = total(BJ.dealer), p = total(BJ.player);
      if (d > 21 || p > d) bjSettle(1, `You win ${money(BJ.bet)}. Dealer ${d > 21 ? "busts" : "has " + d}.`);
      else if (p === d) bjSettle(0, `Push at ${p}. Your bet comes back.`);
      else bjSettle(-1, `Dealer wins with ${d}.`);
      bjRender();
    };
    setTimeout(stepD, 700);
  }
  function bjAct(a, v) {
    if (a === "leave") {
      closeMinigame();
      return;
    }
    if (BJ.busy) return;
    if (a === "bet") {
      BJ.seenP = BJ.seenD = 0;
      BJ.net = 0;
      mgTick(false);
    }
    if (a === "hit" || a === "double") mgTick(false);
    if (a === "bet") {
      if (v > personal()) return;
      BJ.bet = v;
      BJ.player = [draw(), draw()];
      BJ.dealer = [draw(), draw()];
      BJ.msg = "";
      BJ.state = "play";
      const pb = total(BJ.player) === 21, db = total(BJ.dealer) === 21;
      if (pb || db) {
        BJ.state = "done";
        if (pb && db) bjSettle(0, "Both blackjack. Push.");
        else if (pb) bjSettle(1.5, `Blackjack! You win ${money(BJ.bet * 1.5)}.`);
        else bjSettle(-1, "Dealer wins with blackjack.");
      }
    }
    if (a === "hit") {
      BJ.player.push(draw());
      if (total(BJ.player) > 21) bjSettle(-1, `Bust at ${total(BJ.player)}.`);
      else if (total(BJ.player) === 21) {
        dealerPlay();
        return;
      }
    }
    if (a === "stand") {
      dealerPlay();
      return;
    }
    if (a === "double") {
      BJ.bet *= 2;
      BJ.player.push(draw());
      if (total(BJ.player) > 21) bjSettle(-1, `Bust at ${total(BJ.player)}.`);
      else {
        dealerPlay();
        return;
      }
    }
    bjRender();
  }
  function openBlackjack() {
    cur = "blackjack";
    MG.open = true;
    const el = root();
    el.hidden = false;
    el.dataset.game = "blackjack";
    $("#mgTitle").textContent = "Blackjack";
    $("#mgSub").textContent = "The Golden Mirage \xB7 your personal money only";
    if (G4.S.casinoDay !== G4.S.day) {
      G4.S.casinoDay = G4.S.day;
      G4.S.casinoTonight = 0;
    }
    BJ.player = [];
    BJ.dealer = [];
    BJ.bet = 0;
    BJ.state = "bet";
    BJ.msg = "";
    BJ.busy = false;
    BJ.net = 0;
    BJ.streak = 0;
    BJ.seenP = BJ.seenD = 0;
    bjRender();
  }

  // src/ui/desk.ts
  var {
    G: G5,
    money: money4,
    moneyShort: moneyShort2,
    valueLabel: valueLabel2,
    dateLabel: dateLabel2,
    clockLabel: clockLabel2,
    agency: agency2,
    buyer: buyer2,
    vehicle: vehicle2,
    rel: rel2,
    winChance: winChance2,
    winBreakdown: winBreakdown2,
    canBid: canBid2,
    eligibleSetAside: eligibleSetAside2,
    pastPerfCount: pastPerfCount2,
    seatsUsed: seatsUsed2,
    office: office4,
    levelOf: levelOf2,
    titleOf: titleOf3,
    coverage: contractCoverage,
    burn: burn2,
    monthlyBilling: monthlyRev,
    creditLimit: creditLimit2,
    ttm: ttm2,
    ACHIEVEMENTS: ACHIEVEMENTS2,
    CPARS: CPARS2,
    FUNCTIONS: FUNCTIONS2,
    FN_IDS: FN_IDS2,
    WORKSTREAMS: WORKSTREAMS3,
    OFFICES: OFFICES2,
    LEVELS: LEVELS2,
    SKILL_NAMES: SKILL_NAMES2,
    BACKGROUNDS: BACKGROUNDS2,
    AGENCIES: AGENCIES4,
    BUYERS: BUYERS4,
    VEHICLES: VEHICLES2,
    CERTS: CERTS3,
    BALANCE: BALANCE2,
    doAction: doAction3,
    pursue: pursue2,
    submitProp: submitProp2,
    dropProp: dropProp2,
    setPrice: setPrice2,
    hire: hire2,
    fire: fire2,
    setAssign: setAssign2,
    setMode: setMode3,
    leaseOffice: leaseOffice2,
    acquire: acquire2,
    isBlueBird: isBlueBird2,
    hasCert: hasCert2,
    marketPay: marketPay2,
    reqRate: reqRate2,
    openReq: openReq2,
    closeReq: closeReq2,
    offer: offer2,
    acceptChance: acceptChance2,
    skillGuess: skillGuess2,
    applyForVehicle: applyForVehicle2,
    fitnessBonus: fitnessBonus2,
    nextEnergyTier: nextEnergyTier2,
    baseEnergy: baseEnergy2,
    evalOf: evalOf2,
    evalVisible: evalVisible2,
    EVAL_NAME: EVAL_NAME2
  } = api_exports;
  var TIERS2 = BALANCE.tiers;
  var esc2 = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var afterAction = () => UI.afterAction();
  var ACT = BALANCE2.actions;
  var cost = (k, extra) => `<small>${ACT[k].e} energy \xB7 ${ACT[k].h}h${extra ? " \xB7 " + extra : ""}</small>`;
  var day = (d) => dateLabel2(d, { month: "short", day: "numeric" });
  var APPS = [
    { g: "Company" },
    { id: "dash", name: "Dashboard", ic: "M3 13h8V3H3zm0 8h8v-6H3zm10 0h8V11h-8zm0-18v6h8V3z" },
    { id: "fin", name: "Finance", ic: "M4 20V10m6 10V4m6 16v-7m4 7H2" },
    { id: "caps", name: "Capabilities", ic: "M12 2v6m0 0l-6 5m6-5l6 5M6 13v4m12-4v4M4 17h4v4H4zm12 0h4v4h-4zM10 2h4" },
    { g: "Growth" },
    { id: "pipe", name: "Pipeline", ic: "M3 5h18l-7 8v6l-4 2v-8z" },
    { id: "props", name: "Proposals", ic: "M6 2h9l5 5v15H6zm8 1.5V8h4.5M9 12h8M9 16h8" },
    { id: "partners", name: "Partners", ic: "M8 12l3 3 5-6M2 12l5-5 4 2 4-2 5 5-9 9z" },
    { id: "rivals", name: "Competitors", ic: "M4 20l5-9 4 5 3-4 4 8zM7 6a2 2 0 104 0 2 2 0 00-4 0z" },
    { id: "offices", name: "Customers", ic: "M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6M9 11h.01M15 11h.01" },
    { id: "sled", name: "State and local", ic: "M4 21V10l8-6 8 6v11M9 21v-6h6v6M2 21h20" },
    { id: "vehicles", name: "Vehicles", ic: "M4 6h16v12H4zM4 10h16M8 14h3" },
    { id: "creds", name: "Certifications", ic: "M12 2l7 3v6c0 5-3 9-7 11-4-2-7-6-7-11V5zm-3 10l2 2 4-4" },
    { id: "contracts", name: "Contracts", ic: "M4 4h16v16H4zM8 9h8M8 13h8M8 17h5" },
    { g: "People" },
    { id: "team", name: "Team", ic: "M9 11a4 4 0 100-8 4 4 0 000 8zm8 0a3 3 0 100-6 3 3 0 000 6zM1 21c0-4 4-7 8-7s8 3 8 7zm16 0c0-2-1-4-2.5-5.5C19 15 23 17 23 21z" },
    { id: "org", name: "Org chart", ic: "M10 3h4v4h-4zM4 17h4v4H4zm12 0h4v4h-4zm-6 0h4v4h-4zM12 7v5M6 17v-3h12v3M12 12v5" },
    { id: "hire", name: "Hiring", ic: "M15 12a4 4 0 100-8 4 4 0 000 8zM7 21c0-4 4-7 8-7s8 3 8 7zM5 8V5H3v3H0v2h3v3h2v-3h3V8z" },
    { id: "office", name: "Office", ic: "M3 21V5l9-3 9 3v16h-7v-5h-4v5zM7 8h2v2H7zm4 0h2v2h-2zm4 0h2v2h-2zM7 12h2v2H7zm8 0h2v2h-2z" },
    { id: "acq", name: "Acquisitions", ic: "M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" },
    { g: "You" },
    { id: "me", name: "Founder", ic: "M12 12a5 5 0 100-10 5 5 0 000 10zm-9 10c0-5 4-8 9-8s9 3 9 8z" },
    { id: "breaks", name: "Breaks", ic: "M12 2a10 10 0 100 20 10 10 0 000-20zm-1 5h2v6h-2zm0 8h2v2h-2z" },
    { id: "ach", name: "Achievements", ic: "M7 2h10v3h4c0 4-2 7-5 7.5A5 5 0 0113 15v3h4v3H7v-3h4v-3a5 5 0 01-3-2.5C5 12 3 9 3 5h4z" },
    { id: "guide", name: "Guide", ic: "M4 4h7a3 3 0 013 3v14a2 2 0 00-2-2H4zm16 0h-7a3 3 0 00-3 3v14a2 2 0 012-2h8z" },
    { id: "log", name: "Activity log", ic: "M4 4h16v2H4zm0 5h16v2H4zm0 5h10v2H4zm0 5h16v2H4z" }
  ];
  var APP = "dash";
  var TEAM_F = "all";
  var TEAM_P = 0;
  var JUMP_FOCUS = "";
  var TEAM_PAGE_SIZE = 40;
  var svgIc = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  function renderDock() {
    const S = G5.S;
    const rfps = S.opps.filter((o) => o.tracked && o.stage === "rfp").length;
    const apps = S.reqs.reduce((a, r) => a + r.applicants.length, 0);
    document.getElementById("dock").innerHTML = APPS.map((a) => {
      if (a.g) return `<div class="dockgrp">${a.g}</div>`;
      let badge = "", hot = false;
      if (a.id === "pipe") {
        badge = S.opps.filter((o) => o.tracked).length || "";
        hot = rfps > 0;
      }
      if (a.id === "props") badge = S.props.filter((p) => !p.submitted).length || "";
      if (a.id === "hire") {
        badge = apps || "";
        hot = apps > 0;
      }
      if (a.id === "caps") {
        const n = capPoints();
        badge = n > 0 ? n : "";
        hot = n > 0;
      }
      if (a.id === "partners") {
        const n = openDecisions().length;
        badge = n || "";
        hot = n > 0;
      }
      if (a.id === "contracts") {
        const bad = S.contracts.filter((c) => contractCoverage(c).cov < 0.9).length + openCEvents().length;
        badge = bad || "";
        hot = bad > 0;
      }
      if (a.id === "team") {
        const n = openIssues().length;
        badge = n || "";
        hot = n > 0;
      }
      if (a.id === "acq" && ttm2() < BALANCE2.acquisitions.unlockTtm) return `<button class="app locked" data-act="app" data-id="${a.id}" title="Unlocks at $2M trailing revenue">${svgIc(a.ic)}<span>${a.name}</span></button>`;
      return `<button class="app${APP === a.id ? " on" : ""}" data-act="app" data-id="${a.id}">${svgIc(a.ic)}<span>${a.name}</span>${badge ? `<b class="${hot ? "hot" : ""}">${badge}</b>` : ""}</button>`;
    }).join("").replace("", `<button class="app jumpbtn" data-act="jump" title="Quick jump (Ctrl+K or /)">${svgIc("M10 4a6 6 0 104.5 10l5 5 1.5-1.5-5-5A6 6 0 0010 4zm0 2a4 4 0 110 8 4 4 0 010-8z")}<span>Jump to\u2026</span><kbd>/</kbd></button>`);
  }
  var LAST_HTML = "";
  var LAST_APP = "";
  var LAZY = [];
  function lazySelects(html) {
    LAZY = [];
    return html.replace(/<select([^>]*)>([\s\S]*?)<\/select>/g, (m, attrs, inner) => {
      const n = inner.split("<option").length - 1;
      if (n <= 6) return m;
      const sel = inner.match(/<option[^>]*\sselected[^>]*>[\s\S]*?<\/option>/) || inner.match(/<option[\s\S]*?<\/option>/);
      LAZY.push(inner);
      return `<select${attrs} data-lz="${LAZY.length - 1}">${sel ? sel[0] : ""}</select>`;
    });
  }
  function fillLazy(ev) {
    const t = ev.target;
    if (!t || t.tagName !== "SELECT" || t.dataset.lz === void 0) return;
    const inner = LAZY[+t.dataset.lz];
    delete t.dataset.lz;
    if (inner !== void 0) {
      const v = t.value;
      t.innerHTML = inner;
      if ([...t.options].some((o) => o.selected && o.hasAttribute("selected"))) return;
      t.value = v;
    }
  }
  function renderDesk(soft = false) {
    const el = document.getElementById("pane");
    if (soft) {
      const f = document.activeElement;
      if (f && el.contains(f) && /^(INPUT|SELECT|TEXTAREA)$/.test(f.tagName)) return;
    }
    renderDock();
    const y = el.scrollTop;
    SEND_OPTS = null;
    const html = (VIEWS[APP] || VIEWS.dash)();
    if (soft && html === LAST_HTML && APP === LAST_APP) return;
    LAST_HTML = html;
    LAST_APP = APP;
    el.innerHTML = lazySelects(html);
    el.scrollTop = y;
    if (JUMP_FOCUS) {
      const f = JUMP_FOCUS;
      JUMP_FOCUS = "";
      const hit = [...el.querySelectorAll("[data-id]")].find((n) => n.dataset.id === f || n.dataset.id.split("|")[0] === f);
      const box = hit && (hit.closest("tr, .card, .opp, .ctr, li") || hit);
      if (box) {
        box.scrollIntoView({ block: "center" });
        box.classList.add("jumpflash");
        setTimeout(() => box.classList.remove("jumpflash"), 1600);
      }
    }
    if (!el.dataset.dnd) {
      el.dataset.dnd = "1";
      for (const k of ["pointerdown", "mousedown", "focusin", "keydown", "touchstart"]) el.addEventListener(k, fillLazy, true);
      el.addEventListener("dragstart", (ev) => {
        const c = ev.target.closest && ev.target.closest("[data-eid]");
        if (c) {
          ev.dataTransfer.setData("text/plain", c.dataset.eid);
          c.classList.add("dragging");
        }
      });
      el.addEventListener("dragover", (ev) => {
        const z = ev.target.closest && ev.target.closest("[data-drop]");
        if (z) {
          ev.preventDefault();
          z.classList.add("over");
        }
      });
      el.addEventListener("dragleave", (ev) => {
        const z = ev.target.closest && ev.target.closest("[data-drop]");
        if (z) z.classList.remove("over");
      });
      el.addEventListener("drop", (ev) => {
        const z = ev.target.closest && ev.target.closest("[data-drop]");
        if (!z) return;
        ev.preventDefault();
        const id = ev.dataTransfer.getData("text/plain");
        if (id) {
          setAssign2(id, z.dataset.drop);
          afterAction();
        }
      });
    }
    const S0 = G5.S, byId = new Map(S0.employees.map((e) => [e.id, e]));
    const paintCv = (cv) => {
      const id = cv.dataset.look, S = G5.S;
      if (id.startsWith("exec:")) {
        const pr = profileOf(id.slice(5));
        let x = pr.seed;
        portrait(cv, makeLook(() => (x = x * 16807 % 2147483647) / 2147483647, { business: true }));
        return;
      }
      const p = id === "me" ? { look: S.player.look } : byId.get(id) || S.candidates.find((x) => x.id === id) || S.reqs.flatMap((r) => r.applicants).find((x) => x.id === id);
      if (p) portrait(cv, p.look);
    };
    const cvs = el.querySelectorAll("canvas[data-look]");
    if (cvs.length <= 30 || typeof IntersectionObserver === "undefined") {
      cvs.forEach(paintCv);
      return;
    }
    if (PORTRAIT_OBS) PORTRAIT_OBS.disconnect();
    PORTRAIT_OBS = new IntersectionObserver((es) => {
      for (const en of es) if (en.isIntersecting) {
        PORTRAIT_OBS.unobserve(en.target);
        paintCv(en.target);
      }
    }, { rootMargin: "200px" });
    cvs.forEach((cv) => PORTRAIT_OBS.observe(cv));
  }
  var PORTRAIT_OBS = null;
  var GUIDE_T = "win";
  var GUIDE = {
    win: { name: "How a win happens", intro: "Most awards are decided before the RFP comes out. Each step below adds to your win chance, and every number shows up in the win breakdown when you hover a chance badge.", steps: [
      ["Forecast", "An agency posts what it plans to buy. Track it in Pipeline, research the office, and book a customer meeting. The first meeting reveals how the buy will be evaluated (LPTA, tradeoff or technical)."],
      ["Sources sought (RFI)", "Answer the RFI. It raises capture, tells the CO you exist, and can push a small business set-aside. A solution workshop written to the evaluation criteria adds +3 later."],
      ["RFP released", "Pursue it to open a proposal. Ask the CO questions during Q&A (+1, and it reveals the evaluation method if you missed it). Bids need a proposal team or your own hours."],
      ["Write and review", "Writing sessions raise quality. Pink team at 30% checks compliance (+2, and big set-aside bids without one risk being thrown out unscored). Red team at 70% fixes what evaluators would mark down (+3, +4 on technical buys). Gold team at 100% is final polish (+1)."],
      ["Price", "Aggressive wins LPTA buys and squeezes margin. Premium buys a stronger team on technical buys and loses LPTA ones outright. Balanced is safe on tradeoff buys."],
      ["Orals", "Set-aside and full-and-open bids of $3M or more call you in the day after the due date. Play the pitch game to present yourself, or your team presents at award."],
      ["Award", "Win and the contract starts billing once you staff it. Lose and the debrief names the weakest line in your breakdown so you know what to fix next time."],
      ["Deliver and recompete", "Staff every seat. Coverage and skill drive your monthly CPARS; three bad months bring a letter of concern, a cure notice, then termination. Good CPARS earns option years and a strong position when the recompete comes."]
    ] },
    money: { name: "Money", intro: "Revenue arrives 30 to 60 days after you bill, but payroll is every two weeks. Watch the daily cash card in Finance.", steps: [
      ["Line of credit", "Negative cash draws on your line. Interest is charged monthly and the limit grows with your backlog."],
      ["Factoring", "Sell unpaid invoices for cash now, at a fee. Good for a payroll crunch, expensive as a habit."],
      ["Term loans", "SBA 7(a) is cheaper and longer; a bank loan is faster to qualify for. Both add a fixed monthly payment."],
      ["Size standard", "Set-asides close when your three-year average revenue passes $34M. Plan to win full-and-open and vehicle work before you graduate."]
    ] },
    people: { name: "People", intro: "Every person bills against a seat. Benched staff cost salary and earn nothing.", steps: [
      ["Hiring", "Open a requisition, wait for applicants, interview, offer. Founders can onboard 5 people a month; recruiters and HR raise that cap."],
      ["Morale", "Pay, workload, bonds with coworkers and the office drive morale. Skilled unhappy people bring you a rival offer: counter it or wish them well."],
      ["Delegation", "Send staff to meetings, let the proposal team run reviews, and turn on the founder autopilot to handle routine work."],
      ["Exit interviews", "The Team app lists why people left. Fix the top reason first."]
    ] },
    calendar: { name: "The federal calendar", intro: "The government buys on a fiscal year that starts October 1.", steps: [
      ["September surge", "Offices you are warm with (relationship 15+) rush out small, quick awards to spend their budget. Watch for year-end tags."],
      ["Continuing resolution", "On October 1 Congress usually passes a CR, and about half of upcoming new starts slip two to six weeks."],
      ["CO turnover", "Contracting officers rotate. A close office can lose a third of its relationship when a new CO arrives."],
      ["Quarterly review", "Every three months the Dashboard closes the quarter so you can compare revenue, wins and headcount."]
    ] }
  };
  function guideLive(t) {
    const S = G5.S;
    if (t !== "win") return [];
    const tr = S.opps.filter((o) => o.tracked), open = S.props.filter((p) => !p.submitted), sub = S.props.filter((p) => p.submitted);
    return [tr.filter((o) => o.stage === "forecast").length, tr.filter((o) => o.stage === "sources").length, tr.filter((o) => o.stage === "rfp").length, open.length, 0, sub.filter((p) => p.orals).length, sub.length, S.contracts.length];
  }
  var kpi = (label, val, note, cls) => `<div class="fig ${cls || ""}"><span>${label}</span><strong>${val}</strong>${note ? `<small>${note}</small>` : ""}</div>`;
  var tag = (t, cls, attr = "") => `<i class="tag ${cls || ""}" ${attr}>${esc2(t)}</i>`;
  var SEND_OPTS = null;
  function sendSel(kind, target, dis) {
    if (SEND_OPTS == null) {
      const ds = delegates().map((e) => [e, fieldSkill(e)]).sort((a, b) => b[1] - a[1]).slice(0, 30);
      SEND_OPTS = ds.map(([e, f]) => `<option value="${e.id}" ${busyToday(e) ? "disabled" : ""}>${esc2(e.name)}, ${esc2(titleOf3(e))} (field ${f.toFixed(1)})${busyToday(e) ? ", out today" : ""}</option>`).join("");
    }
    if (!SEND_OPTS) return "";
    return `<select class="send" data-act="send" data-id="${kind}|${target}" ${dis ? "disabled" : ""} title="Send someone in your place. Costs them the day and ${money4(TRIP_COST[kind] ?? PARTNER_OUTINGS[kind.slice(2)]?.cost ?? 0)}, not your energy."><option value="">Send someone\u2026</option>${SEND_OPTS}</select>`;
  }
  var GOAL_GO = { sam: ["Register now", "do", "register"], office: ["Open Customers", "app", "offices"], track: ["Open the pipeline", "app", "pipe"], bid: ["Open the pipeline", "app", "pipe"], win: ["See proposals", "app", "props"], hire: ["Open Hiring", "app", "hire"] };
  var btn = (label, act, id, cls, dis, extra = "") => `<button class="btn ${cls || ""}" data-act="${act}" ${id !== void 0 ? `data-id="${id}"` : ""} ${dis ? "disabled" : ""} ${extra}>${label}</button>`;
  function chanceCls(c) {
    return c >= 40 ? "good" : c >= 15 ? "mid" : "bad";
  }
  function stageLine(o) {
    if (o.stage === "forecast") return `Forecast \xB7 RFP expected ${dateLabel2(o.rfpDay, { month: "short", year: "numeric" })}`;
    if (o.stage === "sources") return `Sources sought \xB7 RFP around ${day(o.rfpDay)}`;
    return `RFP open \xB7 due ${day(o.due)} (${o.due - G5.S.day} days)`;
  }
  function staffTag(o) {
    if (o.tier === "vehicle" || !o.lcats || !o.lcats.length) return "";
    const need = o.lcats.reduce((a, l) => a + l.n, 0), can = fieldableFor(o.lcats.map((l) => l.fn));
    return need > can + 0.01 ? tag(`Needs ${need} FTE, you can field ${Math.round(can * 10) / 10}`, "warn", `title="If you win, you must staff it within about a month or get a cure notice. Hire first, or plan requisitions now."`) : "";
  }
  function oppTags(o) {
    const sa = o.sole ? "8(a) sole source" : o.setAside === "F&O" ? "Full and open" : o.setAside;
    const tn = o.vehicle && o.tier === "to" ? vehicle2(o.vehicle).name + " task order" : TIERS2[o.tier].name;
    return `${tag(tn)} ${staffTag(o)} ${o.tier !== "vehicle" && sa !== tn ? tag(sa, o.sole ? "gold" : eligibleSetAside2(o.setAside) || o.sole ? "" : "bad") : ""} ${o.reqClear ? tag("Clearance", G5.S.player.clearance === "None" ? "bad" : "") : ""} ${o.recompete ? tag("Recompete", "good") : ""} ${o.tier !== "vehicle" && evalVisible2(o) ? tag(evalOf2(o) === "lpta" ? "LPTA" : evalOf2(o) === "tech" ? "Technical first" : "Best value", evalOf2(o) === "lpta" ? "warn" : "", `title="${EVAL_NAME2[evalOf2(o)]}"`) : o.tier !== "vehicle" ? tag("Eval method unknown: meet them", "ghost") : ""} ${isBlueBird2(o) && o.stage === "rfp" ? tag("Blue bird", "bad") : ""}`;
  }
  function bdHTML(b, summary, total2, totalLabel) {
    const fmt = (p) => p.kind === "mul" ? "\xD7" + p.value.toFixed(2) : (p.value > 0 ? "+" : "") + (Math.abs(p.value) < 10 ? p.value.toFixed(1).replace(/\.0$/, "") : Math.round(p.value));
    return `<details class="bd"><summary>${summary}</summary>${b.parts.map((p) => `<div><span>${esc2(p.label)}</span><b>${fmt(p)}</b></div>`).join("")}<div class="tot"><span>${totalLabel}</span><b>${total2}</b></div></details>`;
  }
  var valOf = (o) => o.tier === "vehicle" ? "Vehicle" : valueLabel2(o.value, o.months);
  var FIN = "daily";
  var FIN_DAY = null;
  var usd = (v) => (v < 0 ? "-$" : "$") + Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var ACC = ACCOUNT_NAMES;
  function finView() {
    const S = G5.S, months = S.months, last = months[months.length - 1];
    const tabs = [["daily", "Daily cash"], ["overview", "Overview"], ["pnl", "Income statement"], ["contracts", "By contract"], ["ledger", "Transactions"]];
    const head = `<header class="ph"><div><h1>Finance</h1><p>Every cent is a tagged transaction. Contract work is billed every day and the agency pays each day's invoice 30 days later. Payroll goes out daily; rent and insurance on the 1st.</p></div></header>
    <div class="seg fin-tabs">${tabs.map(([k, n]) => `<button class="${FIN === k ? "on" : ""}" data-act="fin" data-id="${k}">${n}</button>`).join("")}</div>`;
    if (FIN === "daily") {
      const today = S.ledger.filter((t) => t.d === S.day && t.cash);
      const tin = today.filter((t) => t.cash > 0).reduce((a, t) => a + t.cash, 0), tout = -today.filter((t) => t.cash < 0).reduce((a, t) => a + t.cash, 0);
      const days = (S.days || []).slice(-30).reverse();
      const dueSoon = (S.arq || []).filter((x) => x.due <= S.day + 7).reduce((a, x) => a + x.amt, 0);
      const txRows = (list2) => list2.map((t) => `<tr class="sub"><td></td><td>${esc2(t.m || ACC[t.a])}</td><td class="num">${t.cash > 0 ? usd(t.cash) : ""}</td><td class="num">${t.cash < 0 ? usd(-t.cash) : ""}</td><td></td></tr>`).join("");
      return head + `<section class="figs">
      ${kpi("Cash right now", usd(S.cash), S.cash < 0 ? "Drawing on the credit line" : "In the bank", S.cash < 0 ? "neg" : "")}
      ${kpi("In today", usd(tin), today.length + " transactions so far")}
      ${kpi("Out today", usd(tout), "Payroll posts when the day closes")}
      ${kpi("Invoices outstanding", usd(S.ar), usd(dueSoon) + " due in the next 7 days")}
    </section>
    ${(() => {
        const q = factorQuote();
        return q.face >= 1e3 ? `<section class="card factor"><div><h2>Need cash before the government pays?</h2><p class="sub">Sell your ${q.n} unpaid invoice${q.n > 1 ? "s" : ""} (${usd(q.face)}) to a factoring company and get ${usd(q.face - q.fee)} today. The fee is ${usd(q.fee)}, ${(q.fee / q.face * 100).toFixed(1)}% of face value. Cheaper than missing payroll, more expensive than your credit line.</p></div>${btn("Factor invoices for " + usd(q.face - q.fee), "factor", "", "gold")}</section>` : "";
      })()}
    <section class="card loans"><h2>Term loans</h2><p class="sub">Borrow for growth instead of riding the credit line. Payments come out on the first of each month.</p>
      ${loanList().length ? `<table class="fin"><thead><tr><th>Loan</th><th>Borrowed</th><th>Still owed</th><th>Monthly payment</th><th></th></tr></thead><tbody>${loanList().map((l) => `<tr><td>${esc2(l.name)} <small class="sub">${(l.rate * 100).toFixed(1)}%</small></td><td class="num">${usd(l.principal)}</td><td class="num">${usd(l.bal)}</td><td class="num">${usd(l.pay)}</td><td>${btn("Pay off", "payoff", l.id, "ghost sm", S.cash < l.bal)}</td></tr>`).join("")}</tbody></table>` : ""}
      <div class="loanoffers">${LOAN_TYPES.map((t) => {
        const o = loanOffer(t.id);
        return `<div class="loanoffer"><b>${esc2(t.name)}</b> <small class="sub">${(t.rate * 100).toFixed(1)}% \xB7 ${t.months / 12} years</small><p class="sub">${esc2(t.text)}</p>${o.why ? `<em class="why">${esc2(o.why)}</em>` : `<div class="acts">${[0.25, 0.5, 1].map((f) => Math.floor(o.max * f / 5e3) * 5e3).filter((v, i, a) => v >= 25e3 && a.indexOf(v) === i).map((v) => btn("Borrow " + moneyShort2(v), "loan", t.id + "|" + v, "sm")).join("")}</div>`}</div>`;
      }).join("")}</div></section>
    <section class="card scroll"><h2>Cash by day</h2><table class="fin daily"><thead><tr><th>Day</th><th>Biggest item</th><th class="num">In</th><th class="num">Out</th><th class="num">Ending balance</th></tr></thead><tbody>
      ${days.map((d) => {
        const tx2 = S.ledger.filter((t) => t.d === d.d && t.cash);
        const big = tx2.slice().sort((a, b) => Math.abs(b.cash) - Math.abs(a.cash))[0];
        const open = FIN_DAY === d.d;
        return `<tr class="dayrow ${open ? "open" : ""}" data-act="finday" data-id="${d.d}"><td>${dateLabel2(d.d, { weekday: "short", month: "short", day: "numeric" })}</td><td>${big ? esc2(big.m || ACC[big.a]) : "No cash movement"}</td><td class="num good">${d.in ? usd(d.in) : ""}</td><td class="num">${d.out ? usd(d.out) : ""}</td><td class="num ${d.end < 0 ? "bad" : ""}">${usd(d.end)}</td></tr>${open ? txRows(tx2) : ""}`;
      }).join("") || '<tr><td colspan="5">Your first day closes when you sleep tonight.</td></tr>'}
    </tbody></table><p class="sub">Click a day to see every transaction.${S.days && S.days.length > 30 ? " Older days roll into the monthly statements." : ""}</p></section>`;
    }
    if (!last) return head + `<p class="empty big">Your first month closes on ${dateLabel2(31, { month: "short", day: "numeric" })}. Financial statements start then.</p>`;
    const P4 = pnl(last), R2 = rates(last);
    const t12 = months.slice(-12).map(pnl);
    const sum = (k) => t12.reduce((a, p) => a + p[k], 0);
    const pctf = (v) => (v * 100).toFixed(1) + "%";
    if (FIN === "overview") {
      const max = Math.max(1, ...t12.map((p) => Math.max(p.revenue, p.revenue - p.net)));
      return head + `<section class="figs">
      ${kpi("Cash", moneyShort2(S.cash), S.cash < 0 ? "Drawing on the credit line" : "In the bank", S.cash < 0 ? "neg" : "")}
      ${kpi("Invoices outstanding", moneyShort2(S.ar), "Paid at next month end")}
      ${kpi("Credit line available", moneyShort2(Math.max(0, creditLimit2() + Math.min(0, S.cash))), "Limit " + moneyShort2(creditLimit2()) + ", grows with receivables")}
      ${kpi("Revenue, month " + last.m, moneyShort2(P4.revenue), "Trailing 12 months " + moneyShort2(sum("revenue")))}
      ${kpi("Operating income", moneyShort2(P4.operating), P4.revenue ? pctf(P4.operating / P4.revenue) + " margin" : "No revenue yet", P4.operating < 0 ? "neg" : "")}
      ${R2.direct ? kpi("Wrap rate", R2.wrap.toFixed(2) + "x", "Fringe " + pctf(R2.fringeRate) + ", overhead " + pctf(R2.overheadRate) + ", G&A " + pctf(R2.gaRate)) : kpi("Wrap rate", "\u2013", "Needs billable labor on a contract to calculate")}
    </section>
    <section class="card"><h2>Revenue and total costs by month</h2><div class="bars">${t12.map((p, i) => `<div class="bar" title="Month ${months.slice(-12)[i].m}: revenue ${money4(p.revenue)}, net ${money4(p.net)}"><i class="rev" style="height:${p.revenue / max * 100}%"></i><i class="cost" style="height:${(p.revenue - p.net) / max * 100}%"></i><em>M${months.slice(-12)[i].m}</em></div>`).join("")}</div><p class="legend"><i class="sw rev"></i>Revenue <i class="sw cost"></i>Total costs</p></section>
    <section class="card"><h2>What the wrap rate means</h2><p class="sub">For every $1 of salary on a contract you carry ${"$"}${R2.wrap.toFixed(2)} of total cost once fringe, overhead and G&A are spread over it. Corporate hires and a nicer office raise it; billable growth spreads it thinner. Phase 4 pricing will use these rates to build your bid prices.</p></section>`;
    }
    if (FIN === "pnl") {
      const prev = months.length > 1 ? pnl(months[months.length - 2]) : null;
      const rows = [["Revenue", "revenue"], ["Direct labor", "direct"], ["Fringe benefits", "fringe"], ["Overhead, rent and bench", "overhead"], ["G&A", "ga"], ["Bid, proposal and BD", "bpbd"], ["Operating income (EBITDA)", "operating"], ["Interest", "interest"], ["Net income", "net"]];
      const neg = /* @__PURE__ */ new Set(["direct", "fringe", "overhead", "ga", "bpbd", "interest"]);
      const cell = (v, k) => `<td class="num ${["operating", "net"].includes(k) && v < 0 ? "bad" : ""}">${neg.has(k) && v ? "(" + money4(v) + ")" : money4(v)}</td>`;
      return head + `<section class="card scroll"><table class="fin"><thead><tr><th>Line</th><th class="num">Month ${last.m}</th><th class="num">${prev ? "Month " + months[months.length - 2].m : "Prior"}</th><th class="num">Last 12 months</th></tr></thead><tbody>
      ${rows.map(([n, k]) => `<tr class="${["operating", "net", "revenue"].includes(k) ? "strong" : ""}"><td>${n}</td>${cell(P4[k], k)}${cell(prev ? prev[k] : 0, k)}${cell(sum(k), k)}</tr>`).join("")}
      <tr><td>Operating margin</td><td class="num">${P4.revenue ? pctf(P4.operating / P4.revenue) : "\u2013"}</td><td class="num">${prev && prev.revenue ? pctf(prev.operating / prev.revenue) : "\u2013"}</td><td class="num">${sum("revenue") ? pctf(sum("operating") / sum("revenue")) : "\u2013"}</td></tr>
    </tbody></table></section>`;
    }
    if (FIN === "contracts") {
      const agg = {};
      months.slice(-12).forEach((m) => Object.entries(m.byContract).forEach(([id, v]) => {
        const a = agg[id] || (agg[id] = { title: v.title, rev: 0, cost: 0, lastRev: 0, lastCost: 0 });
        a.rev += v.rev;
        a.cost += v.cost;
        if (m === last) {
          a.lastRev = v.rev;
          a.lastCost = v.cost;
        }
        if (v.rev) a.title = v.title;
      }));
      const list2 = Object.values(agg).sort((a, b) => b.rev - a.rev);
      return head + `<section class="card scroll"><p class="sub">Direct cost is the salary and fringe of the people you assigned. Overhead and G&A are not spread here yet.</p><table class="fin"><thead><tr><th>Contract</th><th class="num">Revenue, month ${last.m}</th><th class="num">Direct cost</th><th class="num">Revenue, 12 months</th><th class="num">Direct margin</th></tr></thead><tbody>
      ${list2.map((a) => `<tr><td>${esc2(a.title)}</td><td class="num">${money4(a.lastRev)}</td><td class="num">${money4(a.lastCost)}</td><td class="num">${money4(a.rev)}</td><td class="num ${a.rev - a.cost < 0 ? "bad" : ""}">${a.rev ? pctf((a.rev - a.cost) / a.rev) : "\u2013"}</td></tr>`).join("") || '<tr><td colspan="5">No contract activity yet.</td></tr>'}
    </tbody></table></section>`;
    }
    const tx = S.ledger.slice(-80).reverse();
    return head + `<section class="card scroll"><table class="fin"><thead><tr><th>Date</th><th>Account</th><th>Description</th><th class="num">Income statement</th><th class="num">Cash</th></tr></thead><tbody>
    ${tx.map((t) => `<tr><td>${dateLabel2(t.d, { month: "short", day: "numeric" })}</td><td>${ACC[t.a]}</td><td>${esc2(t.m || "")}</td><td class="num">${t.pl ? usd(t.pl) : ""}</td><td class="num">${t.cash ? usd(t.cash) : ""}</td></tr>`).join("")}
  </tbody></table></section>`;
  }
  var PIPE = "tracked";
  var HIRE_FORM = null;
  var HIRE_DEPT = "";
  var PIPE_VIEW = (() => {
    try {
      return localStorage.getItem("govcon-pipeview") || "board";
    } catch {
      return "board";
    }
  })();
  function pipeToggle() {
    return `<div class="pvt" role="group" aria-label="Pipeline view"><button class="${PIPE_VIEW === "board" ? "on" : ""}" data-act="pipeview" data-id="board">Board</button><button class="${PIPE_VIEW === "table" ? "on" : ""}" data-act="pipeview" data-id="table">Table</button></div>`;
  }
  function pipelineTable() {
    const S = G5.S, saOf = (o) => o.sole ? "8(a) sole source" : o.setAside === "F&O" ? "Full and open" : o.setAside;
    const rows = [
      ...S.opps.filter((o) => o.tracked && !S.props.some((p) => p.opp.id === o.id)).map((o) => ({ o, p: null, stage: o.stage === "forecast" ? "Forecast" : o.stage === "sources" ? "Sources sought" : "RFP open", next: o.stage === "rfp" ? ["Proposal due", o.due] : ["RFP release", o.rfpDay] })),
      ...S.props.map((p) => ({ o: p.opp, p, stage: p.submitted ? "Submitted" : "Writing", next: p.submitted ? p.orals && !p.orals.done && S.day <= p.orals.day ? ["Orals", p.orals.day] : ["Award", p.awardDay] : ["Proposal due", p.opp.due] }))
    ].sort((a, b) => a.next[1] - b.next[1]);
    if (!rows.length) return "";
    const order = ["Forecast", "Sources sought", "RFP open", "Writing", "Submitted"];
    const tot = rows.reduce((a, r) => a + (r.o.tier === "vehicle" ? 0 : r.o.value), 0);
    const wtd = rows.reduce((a, r) => {
      const ch = r.p ? r.p.submitted ? r.p.chance : winChance2(r.o, r.p) : winChance2(r.o, null);
      return a + (r.o.tier === "vehicle" ? 0 : r.o.value * (ch || 0) / 100);
    }, 0);
    return `<section class="card ptab"><header class="soonh"><h2>Pipeline</h2><p class="sub">${rows.length} pursuits \xB7 ${moneyShort2(tot)} total \xB7 ${moneyShort2(wtd)} weighted by Pwin</p>${pipeToggle()}</header>
    <div class="soonw"><table class="fin soont"><thead><tr><th>Opportunity / buyer</th><th class="num">Value</th><th>Set-aside</th><th>Vehicle / prime</th><th>Stage</th><th>Next milestone</th><th class="num">Capture</th><th class="num">Pwin</th></tr></thead><tbody>
    ${rows.map(({ o, p, stage, next }) => {
      const ch = p ? p.submitted ? p.chance : winChance2(o, p) : winChance2(o, null);
      const d = next[1];
      return `<tr data-act="app" data-id="${p ? "props" : "pipe"}" class="${d - S.day <= 3 && stage !== "Submitted" && stage !== "Forecast" ? "hot" : ""}"><td class="sopp"><span>${esc2(o.title)}</span><small>${esc2(buyer2(o.office)?.name || "")}</small></td>
      <td class="num">${o.tier === "vehicle" ? "IDIQ" : moneyShort2(o.value)}</td><td>${esc2(saOf(o) || "\u2013")}</td><td>${o.vehicle ? esc2(vehicle2(o.vehicle).name) : o.prime ? "Sub to " + esc2(o.prime) : o.team ? "Teamed: " + esc2(o.team) : "Prime"}</td>
      <td><i class="sstage s-${stage.split(" ")[0].toLowerCase()}">${stage}</i></td><td class="dt">${esc2(next[0])}<small>${d === S.day ? "today" : d < S.day ? "passed" : dateLabel2(d, { month: "short", day: "numeric" }) + " \xB7 " + (d - S.day) + "d"}</small></td>
      <td class="num">${p ? Math.round(p.progress) + "% written" : Math.round(o.capture) + "%"}</td><td class="num">${ch != null ? `<span class="${chanceCls(ch)}">${ch}%</span>` : "\u2013"}</td></tr>`;
    }).join("")}
    </tbody></table></div></section>`;
  }
  function pipelineBand() {
    const S = G5.S;
    if (PIPE_VIEW === "table") {
      const t = pipelineTable();
      if (t) return t;
    }
    const cols = [
      { k: "forecast", name: "Forecast", c: "color-mix(in srgb,var(--teal) 45%,transparent)", items: S.opps.filter((o) => o.tracked && o.stage === "forecast") },
      { k: "sources", name: "Sources sought", c: "color-mix(in srgb,var(--teal) 70%,transparent)", items: S.opps.filter((o) => o.tracked && o.stage === "sources") },
      { k: "rfp", name: "RFP open", c: "var(--teal)", items: S.opps.filter((o) => o.tracked && o.stage === "rfp") },
      { k: "writing", name: "Writing", c: "var(--gold)", items: S.props.filter((p) => !p.submitted).map((p) => ({ ...p.opp, _p: p })) },
      { k: "sub", name: "Submitted", c: "var(--blue)", items: S.props.filter((p) => p.submitted).map((p) => ({ ...p.opp, _p: p })) }
    ];
    return `<div class="pipehd">${pipeToggle()}</div><section class="pipe" aria-label="Capture pipeline">${cols.map((col) => {
      const total2 = col.items.reduce((a, o) => a + (o.tier === "vehicle" ? 0 : o.value * Math.min(5, o.months / 12 || 1)), 0);
      const show = col.items.slice(0, 4);
      return `<div class="stg" style="--c:${col.c}"><header><h3>${col.name}</h3><span>${col.items.length}</span></header>
      <div class="val">${total2 ? moneyShort2(total2) : "\u2013"}<small>${total2 ? "total value" : ""}</small></div>
      ${show.map((o) => {
        const p = o._p, ch = p ? p.submitted ? p.chance : winChance2(o, p) : winChance2(o, null);
        const meta = col.k === "writing" ? `${Math.round(p.progress)}% \xB7 due ${day(o.due)}` : col.k === "sub" ? `award ~${day(p.awardDay)}` : col.k === "rfp" ? `due ${day(o.due)}` : `RFP ${day(o.rfpDay)}`;
        return `<button class="pc" data-act="app" data-id="${p ? "props" : "pipe"}"><b>${esc2(o.title)}</b><small><span>${esc2(buyer2(o.office).short)} \xB7 ${meta}</span><span class="${chanceCls(ch)}">${ch}%</span></small>${p ? "" : `<div class="cap"><i style="width:${o.capture}%"></i></div>`}</button>`;
      }).join("") || `<p class="empty" style="font-size:12.5px">${col.k === "forecast" ? "Research buying offices to find forecasts." : col.k === "rfp" ? "Worked pursuits land here when the RFP drops." : "Nothing here yet."}</p>`}
      ${col.items.length > 4 ? `<button class="more" data-act="app" data-id="${col.k === "writing" || col.k === "sub" ? "props" : "pipe"}">+${col.items.length - 4} more</button>` : ""}</div>`;
    }).join("")}</section>`;
  }
  function comingUp() {
    const S = G5.S, until = S.day + 14, ev = [];
    const saOf = (o) => o.sole ? "8(a) sole source" : o.setAside === "F&O" ? "Full and open" : o.setAside;
    const tcv = (o) => o.tier === "vehicle" ? 0 : o.value;
    for (const o of S.opps) if (o.tracked) {
      const p = S.props.find((x) => x.opp.id === o.id);
      const base2 = { title: o.title, office: o.office, value: tcv(o), sa: saOf(o) };
      if (o.stage !== "rfp" && o.rfpDay >= S.day && o.rfpDay <= until) ev.push({ ...base2, d: o.rfpDay, k: "RFP release", stage: o.stage === "forecast" ? "Forecast" : "Sources sought", pwin: winChance2(o, null), app: "pipe" });
      if (o.stage === "rfp" && o.due >= S.day && o.due <= until && (!p || !p.submitted)) ev.push({ ...base2, d: o.due, k: p ? `Proposal due \xB7 ${Math.round(p.progress)}% written` : "Proposal due \xB7 not started", stage: p ? "Writing" : "RFP open", pwin: winChance2(o, p || null), app: p ? "props" : "pipe", hot: !p || p.progress < 100 && o.due - S.day <= 3 });
    }
    for (const p of S.props) if (p.submitted) {
      const o = p.opp, base2 = { title: o.title, office: o.office, value: tcv(o), sa: saOf(o), stage: "Submitted", pwin: p.chance ?? null, app: "props" };
      const or = p.orals;
      if (or && !or.done && or.day >= S.day && or.day <= until) ev.push({ ...base2, d: or.day, k: "Oral presentation", hot: true });
      if (p.awardDay >= S.day && p.awardDay <= until) ev.push({ ...base2, d: p.awardDay, k: "Award decision" });
    }
    const close = S.day + (30 - (S.day - 1) % 30);
    if (close <= until) {
      ev.push({ d: close, k: "Month close", title: "Statements, collections and loan payments", stage: "Finance", app: "fin" });
      for (const c of S.contracts) if (!c.terminated) {
        const left = c.months - c.monthsDone, base2 = { title: c.title, office: c.office || c.agency, value: c.annual * c.months / 12, sa: c.setAside === "F&O" ? "Full and open" : c.setAside, stage: "Active contract", pwin: null, app: "contracts" };
        if (left <= 1) ev.push({ ...base2, d: close, k: "Period of performance ends", hot: true });
        else if ((c.monthsDone + 1) % 12 === 0) ev.push({ ...base2, d: close, k: "Option year exercise" });
      }
    }
    if (ev.length <= 1) return "";
    ev.sort((a, b) => a.d - b.d || (b.value || 0) - (a.value || 0));
    const when = (d) => d === S.day ? "Today" : d === S.day + 1 ? "Tomorrow" : dateLabel2(d, { weekday: "short", month: "short", day: "numeric" });
    const total2 = ev.reduce((a, e) => a + (e.stage !== "Active contract" && e.stage !== "Finance" ? e.value || 0 : 0), 0);
    const rows = ev.slice(0, 10).map((e) => `<tr data-act="app" data-id="${e.app}" class="${e.hot ? "hot" : ""}">
      <td class="dt">${when(e.d)}<small>${e.d === S.day ? "" : `in ${e.d - S.day}d`}</small></td>
      <td><b>${esc2(e.k)}</b></td>
      <td class="sopp"><span>${esc2(e.title)}</span>${e.office ? `<small>${esc2(buyer2(e.office)?.name || "")}</small>` : ""}</td>
      <td class="num">${e.value ? moneyShort2(e.value) : "\u2013"}</td>
      <td>${e.sa ? esc2(e.sa) : "\u2013"}</td>
      <td><i class="sstage s-${e.stage.split(" ")[0].toLowerCase()}">${esc2(e.stage)}</i></td>
      <td class="num">${e.pwin != null ? `<span class="${chanceCls(e.pwin)}">${e.pwin}%</span>` : "\u2013"}</td></tr>`).join("");
    return `<section class="card soon"><header class="soonh"><h2>Coming up</h2><p class="sub">Next 14 days \xB7 ${ev.length} milestone${ev.length > 1 ? "s" : ""}${total2 ? ` \xB7 ${moneyShort2(total2)} in pursuits` : ""}</p></header>
    <div class="soonw"><table class="fin soont"><thead><tr><th>Date</th><th>Milestone</th><th>Opportunity / buyer</th><th class="num">Value</th><th>Set-aside</th><th>Stage</th><th class="num">Pwin</th></tr></thead><tbody>${rows}</tbody></table></div>
    ${ev.length > 10 ? `<p class="sub">And ${ev.length - 10} more. Open the Pipeline for everything.</p>` : ""}</section>`;
  }
  function todayStrip() {
    const S = G5.S;
    const tips = [];
    if (!S.registered) tips.push(["Register in SAM", "do", "register"]);
    const rfp = S.opps.filter((o) => o.tracked && o.stage === "rfp" && !canBid2(o)).sort((a, b) => winChance2(b, null) - winChance2(a, null))[0];
    if (rfp) tips.push([`Bid on ${rfp.title}`, "pursue", rfp.id]);
    const writing = S.props.filter((p) => !p.submitted).sort((a, b) => a.opp.due - b.opp.due)[0];
    if (writing) tips.push([writing.progress >= 100 ? `Submit ${writing.opp.title}` : `Write ${writing.opp.title}`, writing.progress >= 100 ? "submit" : "write", writing.id]);
    const meet = S.opps.find((o) => o.tracked && o.stage !== "rfp" && rel2(o.office) >= BALANCE2.capture.meetMinRel && (!o.lastMeet || S.day - o.lastMeet >= BALANCE2.capture.meetCooldown));
    if (meet) tips.push([`Meet ${buyer2(meet.office).short}`, "meet", meet.id]);
    if (S.lastWorkout !== S.day) tips.push(["Work out", "do", "workout"]);
    const msg = S.busy ? `<b>${esc2(S.busy.label)}</b> until ${clockLabel2(S.busy.until)}.` : `<b>${Math.round(S.energy)} energy</b> and <b>${Math.max(0, Math.floor(24 - S.hour))} hours</b> before midnight.`;
    return `<div class="today"><p>${msg}</p>${tips.slice(0, 3).map(([l, a, id], i) => btn(esc2(l), a, id, i === 0 ? "gold sm" : "sm", !!S.busy)).join("")}</div>`;
  }
  var VIEWS = {
    fin: finView,
    breaks() {
      const b = activeBuffs();
      return `<header class="ph"><div><h1>Breaks</h1><p>Short games that sharpen you. Each run builds permanent mastery, and a great run gives a buff for a day or two. The first three plays each day earn full mastery.</p></div></header>
      ${b.length ? `<section class="buffs">${b.map((x) => `<span class="buff on"><b>${esc2(x.label)}</b> ${esc2(x.text)} \xB7 until ${day(x.until)}</span>`).join("")}</section>` : ""}
      ${minigameCards()}`;
    },
    dash() {
      const S = G5.S;
      const hist = S.months.slice(-12).map((m) => {
        const p = pnl(m);
        return { m: m.m, rev: p.revenue, cost: p.revenue - p.net };
      });
      const max = Math.max(1, ...hist.map((m) => Math.max(m.rev, m.cost)));
      const chart = hist.length ? `<div class="bars">${hist.map((m) => `<div class="bar" title="Month ${m.m}: revenue ${money4(m.rev)}, costs ${money4(m.cost)}"><i class="rev" style="height:${m.rev / max * 100}%"></i><i class="cost" style="height:${m.cost / max * 100}%"></i><em>M${m.m}</em></div>`).join("")}</div><p class="legend"><i class="sw rev"></i>Revenue <i class="sw cost"></i>Costs</p>` : `<p class="empty">Your first month closes on ${day(31)}. Revenue and costs will chart here.</p>`;
      const runway = burn2() > monthlyRev() ? Math.max(0, S.cash / (burn2() - monthlyRev())) : null;
      const backlog = S.contracts.reduce((a, c) => a + c.annual / 12 * (c.months - c.monthsDone), 0);
      const wr = S.stats.bids ? Math.round(S.stats.wins / Math.max(1, S.stats.wins + S.stats.losses) * 100) : null;
      const fig = (l, v, n, cls) => `<div class="fig ${cls || ""}"><span>${l}</span><strong>${v}</strong><small>${n}</small></div>`;
      const held2 = Object.entries(S.vehicles).filter(([, v]) => v.status === "held").map(([k]) => vehicle2(k).name);
      return `
      <header class="ph"><div><h1>${esc2(S.player.company)}</h1><p>${dateLabel2(S.day)} \xB7 ${office4().name} \xB7 ${isSmall() ? S.player.certs.filter((c) => hasCert2(c)).join(", ") : "Other than small business"}${held2.length ? " \xB7 holds " + held2.join(", ") : " \xB7 open market only"}</p></div>
        <div class="ph-act">${btn("Scan SAM " + cost("scan"), "do", "scan")} ${btn("Open the pipeline", "app", "pipe", "pri")}</div></header>
      ${todayStrip()}
      ${(() => {
        const q = quirkView();
        return q ? `<section class="card quirkc"><div><h2>${esc2(q.title)}</h2><p class="sub">Something came up at the office. Decide by tomorrow or it sorts itself out.</p></div>${btn("See what happened", "quirk", "", "sm pri")}</section>` : "";
      })()}
      ${autoCard()}
      ${(() => {
        const a = attention();
        return a.length ? `<section class="card attn"><h2>Needs your attention</h2><ul>${a.slice(0, 5).map((x) => `<li class="${x.kind}"><span>${esc2(x.text)}</span>${btn("Open", "app", x.app, "sm ghost")}</li>`).join("")}</ul></section>` : "";
      })()}
      ${(() => {
        const left = goalsLeft();
        if (!left.length || S.day > 400) return "";
        const g = left[0];
        return `<section class="card goals"><div><h2>Getting started: ${goalsDone()} of ${GOALS.length}</h2><p><b>Next: ${esc2(g.name)}.</b> ${esc2(g.how)}</p>${GOAL_GO[g.id] ? `<p>${btn(GOAL_GO[g.id][0], GOAL_GO[g.id][1], GOAL_GO[g.id][2], "sm pri")}</p>` : ""}</div><ol>${GOALS.map((x) => `<li class="${left.includes(x) ? "" : "ok"}${x === g ? " now" : ""}">${esc2(x.name)}</li>`).join("")}</ol></section>`;
      })()}
      ${comingUp()}
      ${pipelineBand()}
      ${newsCard()}
      ${quarterCard()}
      <section class="figs">
        ${fig("Cash", moneyShort2(S.cash), S.cash < 0 ? `Credit line ${moneyShort2(-S.cash)} of ${moneyShort2(creditLimit2())}` : runway === null ? "Cash positive" : `${runway.toFixed(1)} months runway`, S.cash < 0 ? "neg" : "")}
        ${fig("Backlog", moneyShort2(backlog), `${S.contracts.length} active contract${S.contracts.length === 1 ? "" : "s"}`)}
        ${fig("Revenue, 12 months", moneyShort2(ttm2()), isSmall() ? `${moneyShort2(monthlyRev())} now, ${Math.round(sizeReceipts2() / BALANCE.size.standard * 100)}% of SB cap` : `${moneyShort2(monthlyRev())} now, other than small`)}
        ${fig("Win rate", wr === null ? "\u2013" : wr + "%", `${S.stats.wins} won, ${S.stats.losses} lost`)}
        ${fig("Reputation", Math.round(S.rep), `${pastPerfCount2()} past performance`)}
        ${fig("People", S.employees.length + 1, `${moneyShort2(burn2())} monthly burn`)}
      </section>
      <div class="cols">
        <section class="card"><h2>Contracts</h2>${S.contracts.length ? S.contracts.map((c) => {
        const k = contractCoverage(c);
        return `<div class="row"><div><b>${esc2(c.title)}</b><small>${esc2(buyer2(c.office || c.agency).short)} \xB7 ${valueLabel2(c.annual, c.months)} \xB7 ${c.months - c.monthsDone} months left</small></div><span class="pill ${k.cov >= 0.9 ? "good" : k.cov >= 0.5 ? "mid" : "bad"}">${Math.round(k.cov * 100)}% staffed</span></div>`;
      }).join("") : `<p class="empty">No contracts yet. Cold bids almost never win: pick a buying office in Customers, research its forecast, and work capture before the RFP drops.</p>`}
          <h2 class="mt">Revenue and costs</h2>${chart}</section>
        <section class="card"><h2>Recent activity</h2>${S.log.slice(0, 9).map(logRow).join("")}</section>
      </div>`;
    },
    pipe() {
      const S = G5.S;
      const tracked = S.opps.filter((o) => o.tracked), leads = S.opps.filter((o) => !o.tracked);
      const list2 = (PIPE === "tracked" ? tracked : leads).sort((a, b) => (a.stage === "rfp" ? a.due : a.rfpDay) - (b.stage === "rfp" ? b.due : b.rfpDay));
      const C2 = BALANCE2.capture;
      return `<header class="ph"><div><h1>Pipeline</h1><p>Win chance comes from capture work done before the RFP: meetings with the program office, answering the sources sought, solutioning. A bid you first see when the RFP drops is a blue bird and almost never wins.</p></div>
      <div class="ph-act">${btn("Scan SAM " + cost("scan"), "do", "scan")} ${btn("Research offices", "app", "offices", "pri")}</div></header>
      ${(() => {
        const inv = (S.invites || []).filter((i) => i.until >= S.day);
        return inv.length ? `<section class="card invites"><h2>Teaming invitations</h2>${inv.map((i) => `<div class="invrow"><span><b>${esc2(i.co)}</b> invited you in, until ${day(i.until)}. Drive to their tower, or</span>${sendSel("teaming", i.co)}</div>`).join("")}</section>` : "";
      })()}
      ${(() => {
        const r = bidRules(), team = wsCount("prop") > 0;
        return `<section class="card rules"><div><h2>Bid rules</h2><p class="sub">${team ? "Let your capture and proposals team start bids on their own. They pick the best RFPs that clear your bar and price them to the evaluation method." : "Put someone on the Capture and proposals team to let them start bids on their own."}</p></div>
        <div class="rulectl"><label><input type="checkbox" data-act="rule" data-id="on" ${r.on ? "checked" : ""} ${team ? "" : "disabled"}> Auto-bid</label>
        <label>Minimum win chance <select data-act="rule" data-id="minChance">${[10, 15, 25, 35, 50].map((v) => `<option value="${v}" ${r.minChance === v ? "selected" : ""}>${v}%</option>`).join("")}</select></label>
        <label>At most <select data-act="rule" data-id="maxOpen">${[1, 2, 3, 5, 8].map((v) => `<option value="${v}" ${r.maxOpen === v ? "selected" : ""}>${v}</option>`).join("")}</select> open proposals</label>
        <label><input type="checkbox" data-act="rule" data-id="tracked" ${r.tracked ? "checked" : ""}> Only pursuits you track</label></div></section>`;
      })()}
      <div class="tabs"><button class="${PIPE === "tracked" ? "on" : ""}" data-act="pipetab" data-id="tracked">Pursuits<b>${tracked.length}</b></button><button class="${PIPE === "leads" ? "on" : ""}" data-act="pipetab" data-id="leads">New leads<b>${leads.length}</b></button></div>
      ${list2.length ? `<div class="list">${list2.map((o) => {
        const ch = winChance2(o, null), why = canBid2(o), r = Math.round(rel2(o.office)), v = o.vehicle ? vehicle2(o.vehicle) : null;
        const meetWhy = r < C2.meetMinRel ? `needs relationship ${C2.meetMinRel}` : o.lastMeet && S.day - o.lastMeet < C2.meetCooldown ? `again ${day(o.lastMeet + C2.meetCooldown)}` : "";
        const acts = [];
        if (!o.tracked) acts.push(btn("Track", "track", o.id, "pri sm"));
        if (o.stage === "rfp" && o.tier !== "vehicle") acts.push(why ? `<em class="why bad">${why}</em>` : btn("Start the proposal", "pursue", o.id, o.tracked ? "gold sm" : "sm"));
        if (o.tier === "vehicle") {
          const short = pastPerfCount2() < v.minPP || S.rep < v.minRep;
          acts.push(o.stage === "rfp" ? why ? `<em class="why bad">${why}</em>` : btn("Start the vehicle proposal", "pursue", o.id, short ? "sm" : "gold sm") : `<em class="why">Final RFP ${day(o.rfpDay)}</em>`);
        } else if (o.stage !== "rfp") {
          acts.push(btn("Meet in person " + cost("meet"), "meet", o.id, "sm", !!meetWhy, meetWhy ? `title="${meetWhy}"` : ""));
          acts.push(btn("Video call " + cost("zoom", "half the effect"), "zoom", o.id, "sm ghost", !!meetWhy, meetWhy ? `title="${meetWhy}"` : ""));
          acts.push(sendSel("meet", o.id, !!meetWhy));
          if (o.stage === "sources") acts.push(btn(o.rfiDone ? "RFI answered" : "Answer the sources sought " + cost("rfi"), "rfi", o.id, "sm", o.rfiDone));
          acts.push(btn("Solution workshop " + cost("solution"), "solution", o.id, "sm"));
          if (hasCert2("8(a)") && !o.sole && o.value <= C2.soleSourceMax && !["micro", "sub"].includes(o.tier)) acts.push(btn("Pitch 8(a) sole source", "sole", o.id, "sm", r < C2.soleSourceMinRel, `title="Needs relationship ${C2.soleSourceMinRel}+"`));
        }
        const stIdx = { forecast: 0, sources: 1, rfp: 2 }[o.stage];
        return `<article class="opp"><div><h3>${esc2(o.title)}</h3>
          <p class="sub">${esc2(buyer2(o.office).name)} (${agency2(o.agency).name})${o.prime ? ` \xB7 teaming with ${esc2(o.prime)}` : ""} \xB7 ${stageLine(o)}</p>
          <p>${oppTags(o)}</p>
          <div class="stagebar">${[0, 1, 2].map((i) => `<i class="${i <= stIdx ? "on" : ""}"></i>`).join("")}</div>
          ${o.tier === "vehicle" ? `<p class="sub">${esc2(v.blurb)} Needs ${v.minPP} past performance and reputation ${v.minRep}${v.cert ? ", " + v.cert + " only" : ""}.</p>` : `<p class="sub">Needs ${o.lcats.map((l) => `${l.n} FTE ${FUNCTIONS2[l.fn].name.toLowerCase()}`).join(", ")}${o.reqPP ? ` \xB7 ${o.reqPP}+ past performance` : ""} \xB7 relationship with ${esc2(buyer2(o.office).short)}: ${r}</p>`}
          <div class="acts">${acts.join(" ")}</div>${o.tier === "vehicle" || !o.tracked ? "" : capPlan(o)}</div>
          <div class="opp-side"><strong>${o.tier === "vehicle" ? "Vehicle" : valueLabel2(o.value, o.months).replace(/(\/yr| total)/, "<small>$1</small>")}${o.months ? `<small> \xB7 ${o.months} mo</small>` : ""}</strong>
          ${o.tier === "vehicle" ? "" : `<label class="lbl" style="text-align:right">Capture ${Math.round(o.capture)}/100</label><div class="meter big c"><i style="width:${o.capture}%"></i></div>`}
          ${bdHTML(winBreakdown2(o, null), `<span class="chance ${chanceCls(ch)}">${ch}% win chance</span>`, ch + "%", "Total, if you bid today")}</div></article>`;
      }).join("")}</div>` : `<p class="empty big">${PIPE === "tracked" ? "No pursuits yet. Track a lead, or research a buying office in Customers to read its forecast." : "No new leads. Scan SAM, research offices, or go to an industry day at the Federal Center."}</p>`}`;
    },
    props() {
      const S = G5.S;
      return `<header class="ph"><div><h1>Proposals</h1><p>Get each proposal to 100% before its due date, then submit. Capture work gives you a head start on quality.</p></div></header>
      ${S.props.length ? `<div class="list">${S.props.map((p) => {
        const o = p.opp, ch = winChance2(o, p), pv = proposalSessionPreview(p).progress;
        return `<article class="prop ${p.submitted ? "done" : ""}">${oppTags(o)}<h3>${esc2(o.title)}</h3><p class="sub">${esc2(buyer2(o.office).name)} \xB7 ${valOf(o)} \xB7 due ${day(o.due)}</p>
          ${p.submitted ? `<p class="stamp">Submitted</p><p class="sub">Decision around ${day(p.awardDay)}. Evaluated win chance ${p.chance}%.</p>${p.orals ? p.orals.done ? `<p class="sub">Orals presented: ${p.orals.delta >= 0 ? "+" : ""}${p.orals.delta} win chance.</p>` : oralsOpen(p) ? `<p class="orals"><b>Orals are open.</b> Present before ${day(p.awardDay - 1)}. ${btn("Present orals", "mg", "pitch", "gold sm")}</p>` : `<p class="sub">Oral presentation on ${day(p.orals.day)}.</p>` : ""}` : `
          <label class="lbl">Progress ${Math.round(p.progress)}%</label><div class="meter big"><i style="width:${p.progress}%"></i></div>
          <label class="lbl">Quality ${p.quality}/100</label><div class="meter big q"><i style="width:${p.quality}%"></i></div>
          ${o.tier === "vehicle" ? "" : (() => {
          const ptw = priceToWin(o);
          const pb = priceBuild(o, p.price);
          return `<div class="seg price3">${["aggressive", "balanced", "premium"].map((x) => {
            const q = priceBuild(o, x);
            return `<button class="${p.price === x ? "on" : ""}" data-act="price" data-id="${p.id}" data-v="${x}"><b>${x[0].toUpperCase() + x.slice(1)}${ptw === x ? ' <i class="ptw">Price to win</i>' : ""}</b><small>${o.months < 12 ? moneyShort2(q.bid * o.months / 12) + " total" : moneyShort2(q.bid) + "/yr"}${o.tier === "micro" ? "" : ` \xB7 ${Math.round(q.fee * 100)}% before G&amp;A`}</small></button>`;
          }).join("")}</div>
          <p class="sub pricebuild">${o.tier === "micro" ? "" : `Direct labor ${moneyShort2(pb.labor)} for ${+pb.fte.toFixed(1)} FTE, fringe and overhead bring cost to ${moneyShort2(pb.cost)}. Wrap rate ${pb.wrap.toFixed(2)}, before G&amp;A (rent, corporate staff, BD). ${pb.fee < 0 ? '<b class="bad">This price loses money on every hour.</b>' : pb.fee < 0.12 ? "Thin once G&amp;A comes out." : ""}`} ${evalVisible2(o) ? EVAL_NAME2[evalOf2(o)] + "." : ""} ${ptw ? "" : "Run a solution workshop during capture to learn the price to win."}</p>`;
        })()}
          ${bdHTML(winBreakdown2(o, p), `Win chance now <b class="${chanceCls(ch)}">${ch}%</b>. See why`, ch + "%", "Total (kept between 1 and 90)")}
          ${bdHTML(pv, "Each writing session adds about " + Math.round(pv.raw()) + "% progress", Math.round(pv.raw()) + "%", "Per session")}
          <div class="reviews">${p.opp.tier === "micro" || p.opp.tier === "vehicle" ? "" : `<button class="rv qa ${p.qa ? "done" : ""}" data-act="qa" data-id="${p.id}" ${!qaReady(p) || S.busy ? "disabled" : ""} title="Ask the contracting officer questions about the RFP. Reveals how it will be evaluated."><b>RFP questions</b><small>${p.qa ? "Asked" : qaReady(p) ? cost("qa") : "Closed"}</small></button>`}${Object.entries(REVIEWS).map(([k, r]) => {
          const done = (p.reviews || []).includes(k);
          return `<button class="rv ${k} ${done ? "done" : ""}" data-act="review" data-id="${p.id}|${k}" ${done || !reviewReady(p, k) || S.busy ? "disabled" : ""} title="${esc2(r.blurb)}"><b>${r.name}</b><small>${done ? "Done" : p.progress < r.at ? `At ${r.at}%` : cost("review")}</small></button>`;
        }).join("")}</div>
          ${complianceRisk(p) ? `<p class="sub warnline">No pink team yet: about ${Math.round(complianceRisk(p) * 100)}% of big bids without one get rejected as non-compliant.</p>` : ""}
          <div class="acts">${btn("Write " + cost("writeProp"), "write", p.id, "pri", !!S.busy)} ${btn("Submit", "submit", p.id, "gold", p.progress < 100)} ${btn("Drop", "drop", p.id, "ghost")}</div>`}</article>`;
      }).join("")}</div>` : `<p class="empty big">No proposals in progress. Start one from a pursuit in the Pipeline once its RFP is out.</p>`}`;
    },
    offices() {
      const S = G5.S, C2 = BALANCE2.capture;
      return `<header class="ph"><div><h1>Customers</h1><p>Relationships are with buying offices, not whole departments. At ${C2.meetMinRel} they take meetings. At ${C2.warmOfficeRel} they start telling you about work before it is public. At ${C2.soleSourceMinRel} an 8(a) firm can ask for a sole-source award. Each office also has habits worth learning: how it likes to evaluate, what it hates, its favorite vehicle and how it treats small firms.</p></div></header>
      <div class="agencies">${AGENCIES4.map((a) => `<article class="agency" style="--c:${a.color}"><h3>${a.name}</h3>${BUYERS4.filter((b) => b.agency === a.id).map((b) => {
        const r = Math.round(rel2(b.id)), n = S.opps.filter((o) => o.office === b.id && o.tracked).length;
        return `<div class="office"><div><b>${esc2(b.short)} <span class="relnum">${r}</span></b><small>${esc2(b.name)}${b.city ? ` \xB7 in ${cityOf(b.city).name}` : ""}${n ? ` \xB7 ${n} pursuit${n > 1 ? "s" : ""}` : ""}</small><div class="meter" style="width:100%;margin-top:5px"><i style="width:${r}%;background:${r >= C2.warmOfficeRel ? "var(--teal)" : "var(--blue)"}"></i></div>${(() => {
          const ls = intelLines(b.id), k = ls.filter((l) => l[1] != null);
          return `<ul class="intel">${k.map(([l, v]) => `<li><span>${l}</span> ${esc2(v)}</li>`).join("")}${k.length < ls.length ? `<li class="unk">${ls.length - k.length} of ${ls.length} habits unknown</li>` : ""}</ul>`;
        })()}</div>
          <div class="acts" style="margin:0">${btn("Research", "research", b.id, "sm", !!S.busy, `title="${ACT.research.e} energy, ${ACT.research.h}h: read their forecast and org chart"`)}${btn("Industry day", "industry", b.id, "sm", !!S.busy || isWeekend(S.day) || S.hour < 8 || S.hour > 15, `title="${ACT.industryDay.e} energy, ${ACT.industryDay.h}h, weekdays 8 AM to 3 PM"`)}${sendSel("visit", b.id, !badgeFor(b.agency).ok)}${rel2(b.id) >= 15 ? sendSel("lunch", b.id) : ""}</div></div>`;
      }).join("")}</article>`).join("")}</div>`;
    },
    sled() {
      const S = G5.S;
      const rows = STATE_IDS.map((id) => {
        const R2 = STATES[id], r = stateReg(id), offs = BUYERS.filter((b) => b.state === id);
        const opps = S.opps.filter((o) => o.agency === "sled" && offs.some((b) => b.id === o.office)).length;
        const local = branchList().some((b) => cityOf(b.city).state === id) || id === "DC";
        const status = !r ? '<span class="pill">Not registered</span>' : r.status === "pending" ? `<span class="pill">In review until ${day(r.day)}</span>` : '<span class="pill good">Registered</span>';
        const cert = !R2.cert ? '<p class="sub">No state certification program.</p>' : r?.cert === "active" ? `<p class="sub"><b>${esc2(R2.cert.name)}</b>: certified. +win chance on ${esc2(R2.name)} bids.</p>` : r?.cert === "pending" ? `<p class="sub"><b>${esc2(R2.cert.name)}</b>: decision by ${day(r.certDay)}.</p>` : `<p class="sub"><b>${esc2(R2.cert.name)}</b>. Eligible: ${esc2(R2.cert.who)}.</p>`;
        const acts = !r ? btn(`Register on ${esc2(R2.portal)}`, "stReg", id, "pri sm", !S.registered) : r.status === "active" && R2.cert && !r.cert ? btn("Apply for certification", "stCert", id, "sm", !R2.cert.ok(S)) : "";
        return `<article class="card st"><div class="req-head"><div><h3>${esc2(R2.name)}</h3><p class="sub">${esc2(offs.map((b) => b.short).join(", "))} \xB7 paid in ${R2.netDays} days${R2.txFee ? `, ${Math.round(R2.txFee * 100)}% portal fee` : ""} \xB7 ${opps} open ${opps === 1 ? "bid" : "bids"}${local ? " \xB7 you have a local office" : ""}</p></div><span>${status}</span></div>
        ${cert}<p class="sub">${esc2(R2.note)}</p>${acts ? `<div class="acts">${acts}</div>` : ""}</article>`;
      }).join("");
      return `<header class="ph"><div><h1>State and local</h1><p>States and counties buy billions in IT, but every state runs its own vendor portal, small business program and payment terms. Register state by state before you bid there. A local branch office and a state certification both raise your odds.${S.registered ? "" : " <b>Register in SAM first: every state portal asks for your UEI.</b>"}</p></div></header>
      <div class="stgrid">${rows}</div>`;
    },
    vehicles() {
      const S = G5.S, pp = pastPerfCount2();
      return `<header class="ph"><div><h1>Contract vehicles</h1><p>You start on the open market, bidding through SAM against everyone. Vehicles are contracts to compete for task orders: fewer rivals and bigger work. GSA MAS takes applications any time. The others open on-ramps every year or few, and the boutique ones admit only a handful of firms.</p></div></header>
      <div class="vehs">${VEHICLES2.map((v) => {
        const h2 = S.vehicles[v.id], ok = pp >= v.minPP, okR = S.rep >= v.minRep, okC = !v.cert || hasCert2(v.cert);
        const open = S.opps.find((o) => o.vehicle === v.id && o.tier === "vehicle") || S.props.find((p) => p.opp.vehicle === v.id && p.opp.tier === "vehicle");
        const next = S.onramps[v.id];
        let status;
        if (h2?.status === "held") status = `<span class="pill good">Holder since ${dateLabel2(h2.day, { month: "short", year: "numeric" })}</span>`;
        else if (h2?.status === "pending") status = `<span class="pill mid">Offer under review</span>`;
        else if (open) status = `<span class="pill teal">${open.opp ? "Proposal in progress" : "Competition open, see Pipeline"}</span>`;
        else if (v.how === "apply") status = btn("Start an offer", "applyveh", v.id, ok && okR && okC ? "gold" : "", !(okC && S.registered));
        else status = `<span class="pill">Next on-ramp expected ${next ? dateLabel2(next, { month: "short", year: "numeric" }) : "unknown"}</span>`;
        return `<article class="veh ${h2?.status === "held" ? "held" : ""}"><h3>${v.name}</h3><p class="sub">${esc2(v.owner)} \xB7 ${v.awardees.toLocaleString()} holders${v.how === "onramp" ? ` \xB7 about ${v.slots} new seats per on-ramp` : ""}</p><p style="margin:2px 0;font-size:13.5px">${esc2(v.blurb)}</p>
          <dl><dt>Past performance</dt><dd class="${ok ? "req-ok" : "req-no"}">${v.minPP}+ (you have ${pp})</dd><dt>Reputation</dt><dd class="${okR ? "req-ok" : "req-no"}">${v.minRep}+ (you have ${Math.round(S.rep)})</dd>${v.cert ? `<dt>Certification</dt><dd class="${okC ? "req-ok" : "req-no"}">${v.cert}</dd>` : ""}<dt>Task orders</dt><dd>${moneyShort2(v.toValue[0])}\u2013${moneyShort2(v.toValue[1])}, ${v.agencies === "all" ? "any agency" : v.agencies.map((a) => agency2(a).name).join(", ")}</dd></dl>
          <div>${status}</div></article>`;
      }).join("")}</div>`;
    },
    contracts() {
      const S = G5.S;
      return `<header class="ph"><div><h1>Contracts</h1><p>Monthly revenue is the annual value divided by 12, times how well the contract is staffed. Staffing and skill set your CPARS rating. Contracts of two years or more are a base year plus option years: strong CPARS keep the options coming.</p></div></header>
      ${openCEvents().map((d) => `<section class="card decision"><h2>${esc2(d.title)}</h2><p>${esc2(d.text)}</p><div class="dopts">${d.options.map((o, i) => `<button class="btn ${i ? "" : "gold"}" data-act="cevent" data-id="${d.id}|${i}"><b>${esc2(o.label)}</b><small>${esc2(o.note)}</small></button>`).join("")}</div><p class="sub">Answer by ${day(d.until)}.</p></section>`).join("")}
      ${S.contracts.length ? `<div class="list">${S.contracts.map((c) => {
        const k = contractCoverage(c), staff = k.staff, cp = cparsBreakdown(c);
        return `<article class="ctr"><div class="ctr-head"><div><h3>${esc2(c.title)}</h3><p class="sub">${esc2(buyer2(c.office || c.agency).name)}${c.prime ? ` via ${esc2(c.prime)}` : ""}${c.vehicle ? ` \xB7 ${vehicle2(c.vehicle).name} task order` : ""} \xB7 ${valueLabel2(c.annual, c.months)} \xB7 month ${c.monthsDone + 1} of ${c.months}</p></div>
          <div>${isStopped(c) ? `<span class="pill bad">Stop-work until ${day(c.stopUntil)}</span> ` : ""}${c.months >= 24 ? `<span class="pill">${c.monthsDone < 12 ? `Base year, ${Math.ceil(c.months / 12) - 1} option years` : `Option year ${Math.floor(c.monthsDone / 12)} of ${Math.ceil(c.months / 12) - 1}`}</span> ` : ""}${c.cpars.length ? `<span class="pill ${c.avgCpars >= 4 ? "good" : c.avgCpars >= 3 ? "mid" : "bad"}">CPARS ${CPARS2[Math.round(c.avgCpars)]}</span>` : '<span class="pill">First rating after transition</span>'}</div></div>
          <div class="cov"><div><label class="lbl">Staffing ${k.have.toFixed(1)} of ${k.req} FTE</label><div class="meter big"><i style="width:${k.cov * 100}%"></i></div></div><strong>${money4(c.annual / 12 * k.cov)}<small> this month</small></strong></div>
          <p class="sub">Needs ${c.lcats.map((l) => `${l.n} ${FUNCTIONS2[l.fn].name.toLowerCase()}`).join(" and ")}. You have delivered ${c.selfDays} founder day${c.selfDays === 1 ? "" : "s"} this month (20 days = 1 FTE).</p>
          ${bdHTML(cp, `Projected CPARS this month: <b>${CPARS2[Math.round(cp.clamped(1, 5))]}</b>. See why`, Math.round(cp.clamped(1, 5)) + " of 5", "Score (rounded, 1 to 5)")}
          <div class="chips">${staff.map((e) => `<span class="chip">${esc2(e.name)} \xB7 ${esc2(titleOf3(e))}${e.split ? " \xB7 half-time" : ""}</span>`).join("") || '<span class="sub">No employees assigned. Assign people from Team or open a requisition in Hiring.</span>'}</div>
          <div class="acts">${btn("Deliver work yourself " + cost("deliver"), "deliver", c.id, "pri", !!S.busy)}</div></article>`;
      }).join("")}</div>` : `<p class="empty big">No contracts yet.</p>`}
      ${S.pastPerf.length ? `<section class="card"><h2>Past performance</h2>${S.pastPerf.map((p) => `<div class="row"><div><b>${esc2(p.title)}</b><small>${agency2(p.agency).name}</small></div><span class="pill ${p.bad ? "bad" : ""}">${CPARS2[p.rating]}</span></div>`).join("")}</section>` : ""}`;
    },
    team() {
      const S = G5.S;
      const opts = (e) => Object.entries(WORKSTREAMS3).map(([k, v]) => `<option value="${k}" ${e.assign === k ? "selected" : ""}>${v.name}</option>`).join("") + S.contracts.map((c) => `<option value="c:${c.id}" ${e.assign === "c:" + c.id ? "selected" : ""}>Contract: ${esc2(c.title)}</option>`).join("");
      const counts = Object.keys(WORKSTREAMS3).map((k) => ({ k, n: S.employees.filter((e) => e.assign === k).length })).filter((x) => x.n);
      const nC = S.employees.filter((e) => e.assign.startsWith("c:")).length;
      const covOk = new Map(S.contracts.map((c) => [c.id, contractCoverage(c).cov < 1]));
      const pool = TEAM_F.startsWith("one:") ? S.employees.filter((e) => e.id === TEAM_F.slice(4)) : TEAM_F === "all" ? S.employees : TEAM_F === "contracts" ? S.employees.filter((e) => e.assign.startsWith("c:")) : S.employees.filter((e) => e.assign === TEAM_F);
      const pages = Math.max(1, Math.ceil(pool.length / TEAM_PAGE_SIZE));
      if (TEAM_P >= pages) TEAM_P = pages - 1;
      const shown = pool.slice(TEAM_P * TEAM_PAGE_SIZE, (TEAM_P + 1) * TEAM_PAGE_SIZE);
      const chip = (k, label, n) => `<button class="${TEAM_F === k ? "on" : ""}" data-act="teamf" data-id="${k}"><b>${n}</b> ${label}</button>`;
      const pager = pages > 1 ? `<div class="pager">${btn("Previous", "teamp", String(TEAM_P - 1), "sm ghost", TEAM_P === 0)}<span>Page ${TEAM_P + 1} of ${pages}</span>${btn("Next", "teamp", String(TEAM_P + 1), "sm ghost", TEAM_P >= pages - 1)}</div>` : "";
      return `<header class="ph"><div><h1>Team</h1><p>${S.employees.length} employees \xB7 payroll ${money4(S.employees.reduce((a, e) => a + e.salary, 0))} a year before fringe.${hasCert2("HUBZone") ? ` \xB7 ${S.employees.filter((e) => e.hub).length} of ${S.employees.length} live in a HUBZone (35% required)` : ""}</p></div><div class="ph-act">${S.contracts.length && S.employees.length > 2 ? `<button class="btn" data-act="rebalance" title="Take people off contracts that have more staff than seats (billing stops at 100%) and put bench people into open seats.">Rebalance staff</button>` : ""} ${S.employees.length ? btn("Bonus everyone $1,000", "bonusall", 1e3) : ""} ${btn("Open a requisition", "app", "hire", "pri")}</div></header>
      ${(() => {
        const r = exitReasons(), n = r.reduce((a, x) => a + x[1], 0);
        return n >= 2 ? `<section class="card exits"><h2>Why people left</h2><p class="sub">${n} resignation${n > 1 ? "s" : ""} in the last 12 months. From exit interviews:</p><ul>${r.slice(0, 4).map(([w, k]) => `<li><b>${k}</b> ${esc2(w)}</li>`).join("")}</ul></section>` : "";
      })()}
      ${openIssues().map((d) => `<section class="card decision"><h2>${esc2(d.title)}</h2><p>${esc2(d.text)}</p><div class="dopts">${d.options.map((o, i) => `<button class="btn ${i ? "" : "gold"}" data-act="issue" data-id="${d.id}|${i}"><b>${esc2(o.label)}</b><small>${esc2(o.note)}</small></button>`).join("")}</div><p class="sub">Answer by ${day(d.until)}.</p></section>`).join("")}
      ${TEAM_F.startsWith("one:") ? `<p class="sub jumpnote">Showing one person. <button class="linkbtn" data-act="teamf" data-id="all">Show everyone</button></p>` : ""}${S.employees.length ? `<div class="wsum teamf">${chip("all", "Everyone", S.employees.length)}${nC ? chip("contracts", "On contracts", nC) : ""}${counts.map((x) => chip(x.k, WORKSTREAMS3[x.k].name, x.n)).join("")}</div>` : ""}${pager}
      ${S.employees.length ? `<div class="table"><div class="tr th"><span></span><span>Person</span><span>Skill</span><span>Morale</span><span>Work mode</span><span>Assignment</span><span></span></div>
      ${shown.map((e) => {
        const mt = moraleTarget(e);
        return `<div class="tr"><canvas width="88" height="88" data-look="${e.id}" class="av"></canvas>
        <span><b>${esc2(e.name)}</b> <i class="tag" title="${esc2(TRAITS[traitOf(e)].text)}">${TRAITS[traitOf(e)].name}</i><small>${esc2(titleOf3(e))} \xB7 ${money4(e.salary)}${e.clearance !== "None" ? " \xB7 " + e.clearance : ""}${e.hub ? " \xB7 HUBZone" : ""}</small>${(() => {
          const t = ties(e.id), nm = (id) => esc2((S.employees.find((x) => x.id === id) || {}).name || "");
          return t.f.length || t.r.length ? `<small class="ties">${t.f.length ? `Friends: ${t.f.map(nm).join(", ")}` : ""}${t.f.length && t.r.length ? " \xB7 " : ""}${t.r.length ? `<b class="bad">Rivals: ${t.r.map(nm).join(", ")}</b>` : ""}</small>` : "";
        })()}</span>
        <span>${e.skill}/10${(() => {
          const a = altOf(e), x = e.xtrain, adj = (ADJACENT[e.fn] || []).filter((f) => f !== a);
          return (a ? `<small class="alt" title="Counts as ${Math.round(BALANCE2.delivery.altFunctionCredit * 100)}% of a full ${esc2(FUNCTIONS2[a].noun.toLowerCase())}">Also ${esc2(FUNCTIONS2[a].name.toLowerCase())}</small>` : "") + (x ? `<small class="alt">Training in ${esc2(FUNCTIONS2[x.fn].name.toLowerCase())} until ${day(x.done)}</small>` : adj.length ? `<select class="xtrain" data-act="xtrain" data-id="${e.id}" title="Cross-training costs ${money4(BALANCE2.delivery.crossTrainCost)} and takes ${BALANCE2.delivery.crossTrainDays} days"><option value="">Train\u2026</option>${adj.map((f) => `<option value="${f}">${esc2(FUNCTIONS2[f].name)}</option>`).join("")}</select>` : "");
        })()}</span><span title="${esc2(mt.parts.map((p) => p.label + " " + (p.value > 0 ? "+" : "") + Math.round(p.value)).join(", "))}"><i class="mood" style="--m:${e.morale}"></i>${Math.round(e.morale)} ${Math.round(mt.clamped(0, 100)) !== Math.round(e.morale) ? `<small>\u2192 ${Math.round(mt.clamped(0, 100))}</small>` : ""}</span>
        <span><select data-act="mode" data-id="${e.id}">${["remote", "hybrid", "onsite"].map((m) => `<option ${e.mode === m ? "selected" : ""} value="${m}">${m === "onsite" ? "On-site" : m[0].toUpperCase() + m.slice(1)}</option>`).join("")}</select></span>
        <span><select data-act="assign" data-id="${e.id}">${opts(e)}</select>${e.assign.startsWith("c:") ? (() => {
          const others = S.contracts.filter((c) => !c.terminated && "c:" + c.id !== e.assign && (e.split === c.id || covOk.get(c.id)));
          return others.length || e.split ? `<select class="xtrain" data-act="split" data-id="${e.id}" title="Split their time 50/50 with a second contract. Good for small jobs that need half a person."><option value="">${e.split ? "Stop splitting" : "Also half-time on\u2026"}</option>${others.map((c) => `<option value="${c.id}" ${e.split === c.id ? "selected" : ""}>${esc2(c.title)}</option>`).join("")}</select>` : "";
        })() : ""}</span>
        <span>${btn("Bonus $2,500", "bonus", e.id + "|2500", "sm")} ${btn("Let go", "fire", e.id, "ghost sm")}</span></div>`;
      }).join("")}</div>${pager}` : `<p class="empty big">It is just you for now. Open a requisition when you have work to staff.</p>`}
      <section class="card"><h2>Workstreams</h2><div class="wsgrid">${Object.entries(WORKSTREAMS3).map(([k, v]) => `<div><b>${v.name}</b><small>${v.desc}</small></div>`).join("")}</div></section>`;
    },
    org() {
      const S = G5.S, LV = LEVELS2.map((l) => l.id);
      const rank = (e) => LV.indexOf(e.level) * 10 + e.skill;
      const groups = [
        ...Object.keys(WORKSTREAMS3).filter((k) => k !== "bench").map((k) => ({ id: k, name: WORKSTREAMS3[k].name, sub: "Corporate", kind: "corp" })),
        ...S.contracts.map((c) => ({ id: "c:" + c.id, name: c.title, sub: `${agency2(c.agency).name} \xB7 ${Math.round(contractCoverage(c).cov * 100)}% staffed`, kind: "contract", cov: contractCoverage(c).cov })),
        { id: "bench", name: WORKSTREAMS3.bench.name, sub: "Not billing", kind: "bench" }
      ];
      const by = /* @__PURE__ */ new Map();
      for (const e of S.employees) {
        const g = by.get(e.assign) || [];
        g.push(e);
        by.set(e.assign, g);
      }
      const card = (e, lead) => `<div class="oc ${lead ? "lead" : ""}" draggable="true" data-eid="${e.id}" title="${esc2(TRAITS[traitOf(e)].name)} \xB7 morale ${Math.round(e.morale)} \xB7 drag to reassign"><canvas width="56" height="56" data-look="${e.id}" class="av"></canvas><span><b>${esc2(e.name)}</b><small>${esc2(titleOf3(e))}</small></span><i class="mood" style="--m:${e.morale}"></i></div>`;
      const col = (g) => {
        const ps = (by.get(g.id) || []).sort((a, b) => rank(b) - rank(a));
        const shown = ps.slice(0, 14);
        return `<section class="ocol ${g.kind}${g.cov != null && g.cov < 0.9 ? " short" : ""}" data-drop="${g.id}"><header><b>${esc2(g.name)}</b><small>${esc2(g.sub)} \xB7 ${ps.length} ${ps.length === 1 ? "person" : "people"}</small></header>
        ${shown.length ? shown.map((e, i) => card(e, i === 0 && ps.length > 1)).join("") : '<p class="sub drop">Drop someone here</p>'}${ps.length > shown.length ? `<p class="sub">and ${ps.length - shown.length} more</p>` : ""}</section>`;
      };
      return `<header class="ph"><div><h1>Org chart</h1><p>Your whole company at a glance. The most senior person on each team leads it. Drag a person onto another team to reassign them. Contracts under 90% staffed are outlined in red.</p></div></header>
      <div class="ceo"><canvas width="72" height="72" data-look="me" class="av"></canvas><span><b>${esc2(S.player.name)}</b><small>Founder and CEO \xB7 ${S.employees.length} people</small></span></div>
      ${S.employees.length ? `<div class="orgrid">${groups.filter((g) => g.kind !== "corp" || by.get(g.id)).map(col).join("")}</div><h3 class="mini">Corporate teams you have not staffed</h3><div class="orgrid small">${groups.filter((g) => g.kind === "corp" && !by.get(g.id)).map(col).join("")}</div>` : '<p class="empty big">No one to organize yet. Hire someone first.</p>'}`;
    },
    caps() {
      const pts = capPoints();
      return `<header class="ph"><div><h1>Capabilities</h1><p>Your company's own skill tree. Each branch unlocks in order, and every capability shows up by name in the numbers it changes.</p></div><div class="ptsbox"><b>${pts}</b><small>point${pts === 1 ? "" : "s"} to spend</small></div></header>
      <section class="card"><h2>Earning points</h2><ul class="gaps">${capSources().map(([l, n]) => `<li>${esc2(l)}: <b>${n}</b></li>`).join("")}</ul></section>
      <div class="captree">${CAP_BRANCHES.map((br) => `<section class="card capcol"><h2>${br}</h2>${CAPS.filter((c) => c.branch === br).map((c, i) => {
        const own = hasCap(c.id), why = capBlock(c);
        return `<article class="capnode ${own ? "own" : why && !why.startsWith("No capability") ? "locked" : ""}"><i>${i + 1}</i><div><h3>${esc2(c.name)}</h3><p class="sub">${esc2(c.text)}</p>${own ? '<span class="pill good">Built</span>' : why ? `<em class="why">${esc2(why)}</em>` : btn("Build", "cap", c.id, "sm gold")}</div></article>`;
      }).join("")}</section>`).join("")}</div>`;
    },
    creds() {
      const S = G5.S;
      return `<header class="ph"><div><h1>Certifications</h1><p>Quality and security credentials cost real money and months of work, and evaluators reward them on the bids where they matter. Each one shows up by name in a bid's win-chance breakdown.</p></div></header>
      <div class="list">${CREDS.map((c) => {
        const st2 = credStatus(c.id), why = credBlocker(c);
        return `<article class="opp"><div><h3>${esc2(c.name)}</h3><p class="sub">${esc2(c.blurb)}</p><p class="sub">${money4(c.cost)} for consultants and the audit \xB7 about ${Math.round(c.days / 30)} months \xB7 needs ${c.minHeads}+ employees${c.minTtm ? ` and ${moneyShort2(c.minTtm)} yearly revenue` : ""}.</p>
          <div class="acts">${st2 ? st2.status === "held" ? '<i class="tag good">Certified</i>' : `<i class="tag gold">Audit ${day(st2.done)}</i>` : why ? `<em class="why bad">${esc2(why)}</em>` : btn("Start for " + money4(c.cost), "cred", c.id, "gold sm")}</div></div></article>`;
      }).join("")}</div>`;
    },
    hire() {
      const S = G5.S, o = { ...office4(), seats: totalSeats() }, free2 = o.seats - seatsUsed2();
      const f = HIRE_FORM || (HIRE_FORM = { fn: S.contracts.find((c) => contractCoverage(c).cov < 1)?.lcats[0].fn || "swe", level: "mid", clearance: "None", mode: "remote", posting: "boards", salary: 0 });
      if (!f.title) f.title = defaultTitle(f.fn, f.level);
      const dept = HIRE_DEPT || (DEPARTMENTS.find((d) => d.fns.includes(f.fn)) || DEPARTMENTS[0]).id;
      const D = DEPARTMENTS.find((d) => d.id === dept);
      const lvName = (id) => levelOf2(id).name;
      const catalog = `<section class="card"><h2>Position catalog</h2><p class="sub">Pick a role to post. Pay is the market midpoint with no clearance. Senior roles only apply to companies with enough reputation.</p>
      <div class="tabs">${DEPARTMENTS.map((d) => `<button class="${d.id === dept ? "on" : ""}" data-act="hiredept" data-id="${d.id}">${d.name}</button>`).join("")}</div>
      <div class="poscat">${D.fns.map((fn) => `<div class="posfn"><h3>${FUNCTIONS2[fn].name}</h3><ul>${POSITIONS.filter((p) => p.fn === fn).map((p) => {
        const L3 = levelOf2(p.level), lock = S.rep < L3.rep, on = f.title === p.title && f.fn === p.fn;
        return `<li class="${on ? "on" : ""} ${lock ? "lock" : ""}"><button data-act="pickpos" data-id="${p.id}" ${lock ? `title="Needs reputation ${L3.rep}"` : ""}><span>${esc2(p.title)}</span><small>${lvName(p.level)} \xB7 ${moneyShort2(marketPay2(p.fn, p.level, "None"))}${lock ? ` \xB7 rep ${L3.rep}` : ""}</small></button></li>`;
      }).join("")}</ul></div>`).join("")}</div></section>`;
      const mkt = marketPay2(f.fn, f.level, f.clearance);
      if (!f.salary || f._k !== f.fn + f.level + f.clearance) {
        f.salary = mkt;
        f._k = f.fn + f.level + f.clearance;
      }
      const rate = reqRate2({ ...f, applicants: [] });
      const sel = (k, opts) => `<select data-act="reqf" data-id="${k}">${opts.map(([v, l]) => `<option value="${v}" ${f[k] === v ? "selected" : ""}>${l}</option>`).join("")}</select>`;
      const L2 = levelOf2(f.level), locked = S.rep < L2.rep;
      return `<header class="ph"><div><h1>Hiring</h1><p>Post a requisition and applicants trickle in. Pay above market, a better reputation, job boards and recruiters on staff all bring more of them. Resumes only hint at skill until you interview, or until a recruiter screens them. Seats free: ${free2} of ${o.seats}${o.seats === 0 ? " (home office, remote only)" : ""}.</p></div></header>
      ${staffPlan()}
      ${catalog}
      <section class="card" id="reqform"><h2>New requisition: ${esc2(f.title)}</h2><p class="sub">${esc2(FUNCTIONS2[f.fn].name)} \xB7 ${lvName(f.level)}</p><div class="reqform">
        <label>Clearance${sel("clearance", [["None", "None"], ["Secret", "Secret"], ["TS/SCI", "TS/SCI"]])}</label>
        <label>Work mode${sel("mode", [["remote", "Remote"], ["hybrid", "Hybrid"], ["onsite", "On-site"]])}</label>
        <label>Posting${sel("posting", [["free", "Company site and LinkedIn"], ["boards", "Job boards, $400/month"], ["agency", "Recruiting firm, 20% fee"]])}</label>
        <label>Salary offered<input type="number" step="1000" min="20000" value="${f.salary}" data-act="reqf" data-id="salary"></label>
        <div class="wide"><p class="payhint">Market for this role: ${money4(mkt)}. About ${(rate * 7).toFixed(1)} applicants a week at this offer.${locked ? ` <b class="bad">${L2.name} candidates want a company with reputation ${L2.rep}+.</b>` : ""}</p></div>
        <div>${btn("Post requisition", "reqopen", "", "pri", locked)}</div></div></section>
      ${S.reqs.map((r) => `<article class="req"><div class="req-head"><div><h3>${esc2(titleOf3(r))}</h3><p class="sub">${money4(r.salary)} \xB7 ${r.mode} \xB7 ${r.clearance === "None" ? "no clearance" : r.clearance} \xB7 ${{ free: "company site", boards: "job boards", agency: "recruiting firm" }[r.posting]} \xB7 open since ${day(r.opened)} \xB7 about ${(reqRate2(r) * 7).toFixed(1)} applicants a week</p>${wsCount && wsCount("recruit") >= 1 ? `<p class="sub">${r.auto === false ? "You are running this one yourself." : "Your recruiter screens applicants and makes offers to anyone rated 5 or better."}</p>` : '<p class="sub">Hire a full-time recruiter and they will run requisitions for you.</p>'}</div><span>${wsCount && wsCount("recruit") >= 1 ? btn(r.auto === false ? "Let recruiter run it" : "Run it myself", "reqauto", r.id, "ghost sm") : ""} ${btn("Close", "reqclose", r.id, "ghost sm")}</span></div>
        ${r.applicants.length ? `<div class="apps">${r.applicants.map((a) => {
        const ac = Math.round(acceptChance2(r, a) * 100);
        return `<div class="appl"><canvas width="112" height="112" data-look="${a.id}" class="av big"></canvas><div><h4>${esc2(a.name)}</h4>
            <p>Skill ${skillGuess2(a)}${a.known ? "" : " (from resume)"} \xB7 asks ${money4(a.ask)} \xB7 wants ${a.wantsMode === "any" ? "any mode" : a.wantsMode}${a.hub ? " \xB7 lives in a HUBZone" : ""}</p>
            <p class="sub">Applied ${day(a.applied)}, moves on ${day(a.applied + BALANCE2.people.applicantDays)}</p>
            <div class="acts" style="margin-top:6px">${a.known ? "" : btn("Interview " + cost("interview"), "interview", r.id + ":" + a.id, "sm", !!S.busy)} ${btn(`Offer (${ac}% yes)`, "offer", r.id + ":" + a.id, "pri sm")}</div></div></div>`;
      }).join("")}</div>` : `<p class="empty">No applicants yet.</p>`}</article>`).join("")}
      ${S.candidates.length ? `<section class="card"><h2>People you have met</h2>${S.candidates.map((c) => `<div class="row"><div><b>${esc2(c.name)}</b><small>${esc2(titleOf3(c))} \xB7 skill ${c.skill} \xB7 ${money4(c.salary)}</small></div><div class="acts" style="margin:0">${btn("Hire remote", "hire", c.id + "|remote", "sm")}${btn("On-site", "hire", c.id + "|onsite", "sm", free2 <= 0)}</div></div>`).join("")}</section>` : ""}
      <section class="card"><h2>Pay bands by level</h2><p class="sub">Before the function multiplier (engineering and cyber 1.15x, legal 1.25x, admin 0.75x) and clearance premium (Secret +10%, TS/SCI +25%).</p>
      <div class="bands">${LEVELS2.map((l) => `<div><span>${l.name}</span><i style="margin-left:${l.min / 4500}%;width:${Math.max(1.2, (l.max - l.min) / 4500)}%"></i><small>${moneyShort2(l.min)}${l.max !== l.min ? "\u2013" + moneyShort2(l.max) : ""}</small></div>`).join("")}</div></section>`;
    },
    office() {
      const S = G5.S;
      return `<header class="ph"><div><h1>Office</h1><p>On-site and hybrid employees need a seat. Moving costs two months of rent as a deposit. Walk to your office in World mode.</p></div></header>
      <div class="offices">${OFFICES2.map((o) => `<article class="off ${S.office === o.id ? "on" : ""}"><img alt="" class="offthumb" src="assets/scenes/${o.id === "home" ? "apartment" : "office_" + o.id}.webp" onerror="this.remove()"><h3>${o.name}</h3><p class="sub">${o.desc}</p><p><b>${o.rent ? money4(o.rent) + "/month" : "Free"}</b> \xB7 ${o.seats} seats</p>
        ${S.office === o.id ? '<span class="pill good">Current office</span>' : btn(o.rent ? `Lease (${money4(o.rent * 2)} deposit)` : "Move back home", "lease", o.id, "pri")}</article>`).join("")}</div>
      <section class="card dress"><h2>Dress code</h2><p class="sub">Sets what your staff wear at the office and in front of customers.</p><div class="dopts">${Object.entries(DRESS).map(([k, d]) => `<button class="btn ${dressCode() === k ? "gold" : ""}" data-act="dress" data-id="${k}"><b>${d.name}</b><small>${d.text}</small></button>`).join("")}</div></section>
      <section class="card"><h2>Build-out</h2><p class="sub">Upgrades for your current office. They stay behind if you move.${amenityList().length ? ` Upkeep now ${money4(amenityList().reduce((a, x) => a + x.upkeep, 0))} a month.` : ""}</p>
        <div class="amens">${AMENITIES.map((a) => {
        const why = amenityBlock(a), own = hasAmenity(a.id);
        return `<article class="amen ${own ? "own" : ""}"><h3>${esc2(a.name)}</h3><p class="sub">${esc2(a.text)}</p><p class="price"><b>${money4(a.cost)}</b> + ${money4(a.upkeep)}/mo</p>${own ? '<span class="pill good">Installed</span>' : why && !why.startsWith("Costs") ? `<em class="why">${esc2(why)}</em>` : btn("Build it", "amen", a.id, "sm", !!why)}</article>`;
      }).join("")}</div></section>
      <section class="card"><h2>Branch offices</h2>${branchList().length ? `<ul class="gaps">${branchList().map((b) => `<li><b>${esc2(cityOf(b.city).name)}</b>: ${b.seats} seats, ${money4(b.rent)} a month, open since ${day(b.opened)}</li>`).join("")}</ul>` : '<p class="empty">No branches yet. Fly to another city and visit its commercial realty office to lease one. A branch adds seats, helps you win with local buyers, and saves hotel bills.</p>'}</section>`;
    },
    acq() {
      const S = G5.S;
      if (ttm2() < BALANCE2.acquisitions.unlockTtm) return `<header class="ph"><div><h1>Acquisitions</h1><p>Locked until your trailing 12-month revenue reaches $2M. You are at ${moneyShort2(ttm2())}.</p></div></header>`;
      return `<header class="ph"><div><h1>Acquisitions</h1><p>Buying a firm brings its people, a contract and past performance at once.</p></div></header>
      ${S.acqTargets.length ? `<div class="list">${S.acqTargets.map((t) => `<article class="opp"><div><h3>${esc2(t.name)}</h3><p class="sub">${t.size} employees \xB7 ${FUNCTIONS2[t.domain].name} \xB7 mostly ${agency2(t.agency).name}</p><p>${t.cert ? tag(t.cert, "good") : ""}</p></div>
        <div class="opp-side"><strong>${moneyShort2(t.price)}<small> asking</small></strong><span class="sub">${moneyShort2(t.rev)} revenue \xB7 ${(t.price / t.rev).toFixed(2)}x</span>${btn("Acquire", "acquire", t.id, "gold", S.cash < t.price)}</div></article>`).join("")}</div>` : '<p class="empty big">No firms for sale right now. Brokers call every couple of weeks.</p>'}`;
    },
    me() {
      const S = G5.S, p = S.player, bg = BACKGROUNDS2.find((b) => b.id === p.bg), nx = nextEnergyTier2(S.fitness);
      const curve = BALANCE2.energy.curve;
      return `<header class="ph"><div><h1>${esc2(p.name)}</h1><p>Founder and CEO \xB7 ${bg.name} background \xB7 clearance ${p.clearance} \xB7 ${p.certs.map((c) => hasCert2(c) ? c : c + " (expired)").join(", ")}</p></div><div class="ph-act">${btn("Change your look", "wardrobe", "")}</div></header>
      <section class="card money"><h2>Your money</h2><div class="figs">${kpi("Personal account", usd(personal()), "Yours, separate from the company")}${kpi("Company cash", usd(S.cash), "What the business can spend")}${kpi("Your ownership", Math.round((S.ownership ?? 1) * 100) + "%", S.ownership < 1 ? "Partners own the rest" : "All yours")}</div>
      ${portfolio().length || holdings().length ? `<h3 class="mini">Real estate${holdings().length ? `, ${usd(equity())} equity in rentals` : ""}</h3>${portfolio().map((r) => `<div class="re"><span>Condo in ${esc2(r.name)}</span><span>Paid ${usd(r.paid)}</span><b>Worth ${usd(r.value)}</b></div>`).join("")}${holdings().map((h2) => `<div class="re"><span>${esc2(h2.name)}<small class="sub"> ${h2.occ >= 1 ? "fully leased" : h2.occ > 0 ? Math.round(h2.occ * 100) + "% leased" : "vacant"}, ${usd(h2.rentMo)}/mo rent</small></span><span>Owe ${usd(h2.loan)}</span><b>Worth ${usd(h2.value)}</b>${btn("Sell", "sellprop", h2.id)}</div>`).join("")}` : ""}
        ${holdings().length ? "" : '<p class="sub">Investment property: visit a realty office in any city to buy rentals or a small office building with a mortgage.</p>'}
        <p class="sub">Pay yourself whenever you like. It is an owner distribution: no effect on profit, but the cash leaves the company. Coffee, meals, cars and club dues come out of your personal account first.</p>
        <div class="row">${[1e3, 5e3, 25e3, 1e5].map((v) => btn("Pay yourself " + moneyShort2(v), "payme", v, "", S.cash < v)).join(" ")}</div>
        ${(S.plog || []).length ? `<table class="fin"><tbody>${S.plog.slice(-6).reverse().map((t) => `<tr><td>${day(t.d)}</td><td>${esc2(t.m)}</td><td class="num ${t.amt < 0 ? "" : "good"}">${usd(t.amt)}</td></tr>`).join("")}</tbody></table>` : ""}</section>
      <div class="cols"><section class="card me"><canvas width="340" height="440" data-look="me" class="portrait"></canvas>
        <div><h2>Skills</h2>${Object.keys(SKILL_NAMES2).map((k) => `<div class="skill"><span>${SKILL_NAMES2[k]}</span><div class="pips">${Array.from({ length: 10 }, (_, i) => `<i class="${i < p.skills[k] ? "on" : ""}"></i>`).join("")}</div><small>${Math.round(p.xp[k])}/${p.skills[k] * 30} XP</small></div><div class="perks">${perksFor(k).map((pk) => `<span class="perk ${p.skills[k] >= pk.at ? "on" : ""}" title="${esc2(pk.text)}"><b>${pk.at}</b>${esc2(pk.name)}</span>`).join("")}</div>`).join("")}
        <p class="sub">Skills grow with practice and courses. Each one unlocks a perk at levels 3, 6 and 9: hover a perk to see what it does.</p>
        <p class="sub">Perk: ${bg.perk}.</p>
        <h2 class="mt">Fitness</h2><p class="sub">Max energy ${S.maxEnergy}. Fitness ${S.fitness.toFixed(1)}, workout streak ${S.streak || 0} day${S.streak === 1 ? "" : "s"}. ${nx ? `Reach fitness ${nx.at} for ${nx.energy} max energy.` : "Peak conditioning."} Streaks of 3 and 14 days count extra; two days off and fitness starts to slip.</p>
        <div class="fitline" aria-hidden="true">${curve.slice(1).map(([f, e]) => `<i class="${S.fitness >= f ? "on" : ""}" style="height:${20 + e / 6}%" title="Fitness ${f}: ${baseEnergy2() + e} energy"></i>`).join("")}</div></div></section>
      <section class="card"><h2>Things you can do from your desk</h2>
        <div class="acts col">
        ${S.registered ? "" : btn("Register in SAM " + cost("register"), "do", "register", "gold")}
        ${btn("Post on LinkedIn " + cost("linkedin"), "do", "linkedin")}
        ${btn("Do the bookkeeping " + cost("books"), "do", "books")}
        ${Object.keys(SKILL_NAMES2).map((k) => btn(`Course: ${SKILL_NAMES2[k]} ` + cost("course", "$300"), "course", k)).join("")}
        </div><p class="sub">Out in the world: the gym builds max energy, the coffee shop is for networking, the Federal Center hosts industry days on weekdays.</p></section></div>`;
    },
    ach() {
      const S = G5.S, n = Object.keys(S.achievements).length;
      return `<header class="ph"><div><h1>Achievements</h1><p>${n} of ${ACHIEVEMENTS2.length} unlocked. Each one adds a point of reputation.</p></div></header>
      <div class="achs">${ACHIEVEMENTS2.map((a) => `<article class="ach ${S.achievements[a.id] ? "on" : ""}"><div class="medal">${svgIc(APPS.find((x) => x.id === "ach").ic)}</div><div><h3>${a.name}</h3><p class="sub">${a.how}${S.achievements[a.id] ? ` \xB7 unlocked ${dateLabel2(S.achievements[a.id], { month: "short", day: "numeric", year: "numeric" })}` : ""}</p></div></article>`).join("")}</div>`;
    },
    partners() {
      const S = G5.S, O = PARTNER_OUTINGS;
      const rows = PRIME_PROFILES.map((p) => ({ p, r: prel(p.co) })).sort((a, b) => b.r - a.r);
      return `<header class="ph"><div><h1>Partners</h1><p>The big primes win the large contracts and need small businesses on their teams. Their growth executives decide who gets the work share. Spend time with them: a call keeps you on their radar, a lunch or a round of golf builds real trust. Relationships cool off after three quiet weeks.</p></div></header>
      ${openDecisions().map((d) => `<section class="card decision"><h2>${esc2(d.title)}</h2><p>${esc2(d.text)}</p><div class="dopts">${d.options.map((o, i) => `<button class="btn ${i ? "" : "gold"}" data-act="decide" data-id="${d.id}|${i}"><b>${esc2(o.label)}</b><small>${esc2(o.note)}</small></button>`).join("")}</div><p class="sub">Answer by ${day(d.until)}.</p></section>`).join("")}
      <div class="tiers">${TIERS.map((t) => `<div><b>${t.at}+ ${t.name}</b><span>${t.perk}</span></div>`).join("")}</div>
      <div class="partners">${rows.map(({ p, r }) => {
        const t = tierOf(r), met = S.partners?.[p.co]?.met || 0, seen = S.partners?.[p.co]?.touch === S.day;
        const acts = Object.entries(O).filter(([k]) => ["call", "lunch", "golf", "dinner"].includes(k)).map(([k, o]) => btn(`${o.label}${o.cost ? " " + money4(o.cost) : ""}`, "partner", p.co + "|" + k, k === "call" ? "sm ghost" : "sm", r < o.min || seen || !!S.busy, `title="${o.why} ${o.e} energy, ${o.h}h.${r < o.min ? " Needs relationship " + o.min + "." : ""}"`)).join("");
        return `<article class="partner"><canvas width="96" height="96" data-look="exec:${esc2(p.co)}" class="av big"></canvas>
          <div class="pinfo"><h3>${esc2(p.exec)}</h3><p class="sub">${esc2(p.title)}, <b>${esc2(p.co)}</b> \xB7 ${p.size}</p><p class="sub">Focus: ${p.focus}${met >= 2 ? `. Loves ${p.likes === "golf" ? "golf" : p.likes === "dinner" ? "a long dinner" : "a working lunch with real data"}.` : met ? ". Meet once more to learn what they enjoy." : ""}</p>
          <div class="pbar"><i style="width:${r}%"></i></div><p class="sub"><b>${t.name}</b> \xB7 relationship ${Math.round(r)}${seen ? " \xB7 seen today" : ""}</p>
          <div class="acts">${acts}${["call", "lunch", "golf", "dinner"].filter((k) => r >= O[k].min).length ? sendSel("p:" + (r >= 10 ? "lunch" : "call"), p.co, seen) : ""}</div></div></article>`;
      }).join("")}</div>`;
    },
    rivals() {
      const S = G5.S, rs = rivals().slice().sort((a, b) => b.rev - a.rev);
      const mine = ttm2();
      const rows = rs.map((r) => {
        const vs = r.beatYou || r.lostToYou ? `${r.lostToYou}\u2013${r.beatYou}` : "";
        const bucket = r.rev >= 1e8 ? "Over $100M" : r.rev >= 3e7 ? "$30M\u2013$100M" : r.rev >= 1e7 ? "$10M\u2013$30M" : r.rev >= 3e6 ? "$3M\u2013$10M" : "Under $3M";
        return `<tr><td><b>${esc2(r.name)}</b>${r.since ? ' <i class="tag good">New</i>' : ""}${r.cert ? ` <i class="tag">${esc2(r.cert)}</i>` : ""}</td><td>${esc2(agency2(r.focus).name)}</td><td>${bucket}</td>
        <td><div class="meter"><i style="width:${Math.round(r.str)}%"></i></div><small>${Math.round(r.str)}</small></td><td>${r.wins}</td><td>${vs ? `<b class="${r.lostToYou >= r.beatYou ? "good" : "bad"}">${vs}</b>` : "<small>never met</small>"}</td></tr>`;
      }).join("");
      const nem = rs.filter((r) => r.beatYou).sort((a, b) => b.beatYou - a.beatYou)[0];
      return `<header class="ph"><div><h1>Competitors</h1><p>The firms you keep running into. Strong ones defend their incumbent work harder, and they get stronger every time they beat you. Beating an incumbent takes its revenue and knocks its strength down. Revenue is an estimate from public award data.</p></div></header>
      ${nem ? `<section class="card"><h2>Your nemesis: ${esc2(nem.name)}</h2><p>They have beaten you ${nem.beatYou} time${nem.beatYou > 1 ? "s" : ""}${nem.lostToYou ? ` and lost to you ${nem.lostToYou}` : ""}. They mostly work ${esc2(agency2(nem.focus).name)}. Map the competition on a pursuit and do a solution workshop to ghost them.</p></section>` : ""}
      <section class="card"><table class="fin rivals"><thead><tr><th>Firm</th><th>Main customer</th><th>Revenue</th><th>Strength</th><th>Awards</th><th>You vs. them</th></tr></thead><tbody>
      <tr class="you"><td><b>${esc2(S.player.company)}</b> (you)</td><td>\u2013</td><td>${moneyShort2(mine)}</td><td></td><td>${S.stats.wins}</td><td></td></tr>${rows}</tbody></table></section>`;
    },
    guide() {
      const g = GUIDE[GUIDE_T] || GUIDE.win, live2 = guideLive(GUIDE_T);
      const tabs = Object.entries(GUIDE).map(([k, v]) => `<button class="tab ${k === GUIDE_T ? "on" : ""}" data-act="guidetab" data-id="${k}">${v.name}</button>`).join("");
      const ordered = GUIDE_T === "win";
      const steps = g.steps.map(([h2, p], i) => `<li class="gstep">${ordered ? `<span class="gn">${i + 1}</span>` : ""}<div><h3>${h2}${live2[i] ? ` <i class="tag">${live2[i]} now</i>` : ""}</h3><p>${p}</p></div></li>`).join("");
      return `<header class="ph"><div><h1>Guide</h1><p>${g.intro}</p></div></header><div class="tabs">${tabs}</div><section class="card"><${ordered ? "ol" : "ul"} class="guide ${ordered ? "seq" : ""}">${steps}</${ordered ? "ol" : "ul"}></section>`;
    },
    log() {
      return `<header class="ph"><div><h1>Activity log</h1></div></header><section class="card">${G5.S.log.map(logRow).join("")}</section>`;
    }
  };
  function logRow(l) {
    return `<div class="log ${l.kind}"><time>${day(l.day)}</time><p>${esc2(l.text)}</p></div>`;
  }
  function onDeskClick(ev) {
    const b = ev.target.closest("[data-act]");
    if (!b || b.tagName === "SELECT" || b.tagName === "INPUT") return;
    const id = b.dataset.id, a = b.dataset.act, S = G5.S;
    switch (a) {
      case "app":
        APP = id;
        document.getElementById("pane").scrollTop = 0;
        if (id === "team" && TEAM_F.startsWith("one:")) TEAM_F = "all";
        break;
      case "jump":
        openJump();
        return;
      case "do":
        doAction3(id);
        break;
      case "research":
        doAction3("research", id);
        break;
      case "industry":
        doAction3("industryDay", id);
        break;
      case "track": {
        const o = S.opps.find((x) => x.id === id);
        if (o) {
          o.tracked = true;
          log(`You added ${o.title} to your pursuits.`);
        }
        break;
      }
      case "pipetab":
        PIPE = id;
        break;
      case "guidetab":
        GUIDE_T = id;
        document.getElementById("pane").scrollTop = 0;
        break;
      case "meet":
        doAction3("meet", id);
        break;
      case "zoom":
        doAction3("zoom", id);
        break;
      case "partner":
        doAction3("partner", id);
        break;
      case "decide": {
        const [i, c] = id.split("|");
        const r = decide(i, +c);
        if (r) toast(r, "bad");
        break;
      }
      case "rfi":
        doAction3("rfi", id);
        break;
      case "solution":
        doAction3("solution", id);
        break;
      case "sole":
        doAction3("soleSource", id);
        break;
      case "pursue":
        pursue2(id);
        if (S.props.some((p) => p.opp.id === id)) APP = "props";
        break;
      case "write":
        doAction3("writeProp", id);
        break;
      case "review":
        doAction3("review", id);
        break;
      case "qa":
        doAction3("qa", id);
        break;
      case "submit":
        submitProp2(id);
        break;
      case "drop":
        dropProp2(id);
        break;
      case "price":
        setPrice2(id, b.dataset.v);
        break;
      case "deliver":
        doAction3("deliver", id);
        break;
      case "hire": {
        const [cid, m] = id.split("|");
        hire2(cid, m);
        break;
      }
      case "fire":
        fire2(id);
        break;
      case "bonus": {
        const [eid, amt] = id.split("|");
        bonus(eid, +amt);
        break;
      }
      case "payme":
        payOwner(+id);
        break;
      case "sellprop": {
        const r = sellProperty(id);
        if (r) toast(r, "bad");
        break;
      }
      case "bonusall":
        bonusEveryone(+id);
        break;
      case "rebalance": {
        const r = rebalanceStaff();
        UI.toast && UI.toast(r.freed || r.filled ? `Moved ${r.freed} off overstaffed contracts, filled ${r.filled} seats` : "Staffing already balanced");
        break;
      }
      case "lease":
        leaseOffice2(id);
        break;
      case "stReg": {
        const r = registerState(id);
        if (r) toast(r, "bad");
        break;
      }
      case "stCert": {
        const r = applyStateCert(id);
        if (r) toast(r, "bad");
        break;
      }
      case "acquire":
        acquire2(id);
        break;
      case "course":
        doAction3("course", id);
        break;
      case "fin":
        FIN = id;
        break;
      case "cevent": {
        const [i, c] = id.split("|");
        const r = resolveCEvent(i, +c);
        if (r) toast(r, "bad");
        break;
      }
      case "cred": {
        const r = startCred(id);
        if (r) toast(r, "bad");
        break;
      }
      case "amen":
        buyAmenity(id);
        break;
      case "autoon":
        setAutopilot("on", !autopilot().on);
        break;
      case "teamf":
        TEAM_F = id;
        TEAM_P = 0;
        break;
      case "teamp":
        TEAM_P = Math.max(0, +id);
        break;
      case "cap": {
        const r = buildCap(id);
        if (r) toast(r, "bad");
        break;
      }
      case "loan": {
        const [t, v] = id.split("|");
        const r = takeLoan(t, +v);
        if (r) toast(r, "bad");
        break;
      }
      case "payoff": {
        const r = payoffLoan(id);
        if (r) toast(r, "bad");
        break;
      }
      case "issue": {
        const [i, c] = id.split("|");
        const r = resolveIssue(i, +c);
        if (r) toast(r, "bad");
        break;
      }
      case "factor": {
        const m = factorInvoices();
        if (m) toast(m, "bad");
        break;
      }
      case "mg":
        openMinigame(id);
        return;
      case "finday":
        FIN_DAY = FIN_DAY === +id ? null : +id;
        break;
      case "applyveh":
        applyForVehicle2(id);
        APP = "pipe";
        break;
      case "reqopen":
        if (HIRE_FORM) openReq2({ ...HIRE_FORM, salary: Math.max(2e4, +HIRE_FORM.salary || 0) });
        break;
      case "reqclose":
        closeReq2(id);
        break;
      case "hiredept":
        HIRE_DEPT = id;
        break;
      case "quirk":
        UI.showQuirk && UI.showQuirk();
        return;
      case "dress":
        setDressCode(id);
        break;
      case "pipeview":
        PIPE_VIEW = id;
        try {
          localStorage.setItem("govcon-pipeview", id);
        } catch {
        }
        break;
      case "wardrobe":
        UI.openWardrobe && UI.openWardrobe();
        return;
      case "pickpos": {
        const P4 = POSITIONS.find((x) => x.id === id);
        if (P4 && HIRE_FORM) {
          Object.assign(HIRE_FORM, { fn: P4.fn, level: P4.level, title: P4.title, salary: 0 });
          HIRE_DEPT = (DEPARTMENTS.find((d) => d.fns.includes(P4.fn)) || {}).id || HIRE_DEPT;
          setTimeout(() => document.getElementById("reqform")?.scrollIntoView({ behavior: "smooth", block: "center" }), 30);
        }
        break;
      }
      case "compIntel":
        doAction3("compIntel", id);
        break;
      case "autostaff":
        setAutoStaff(S.autoStaff === false);
        break;
      case "reqauto": {
        const r = S.reqs.find((x) => x.id === id);
        if (r) setReqAuto(id, r.auto === false);
        break;
      }
      case "interview":
        doAction3("interview", id);
        break;
      case "offer": {
        const [rid, aid] = id.split(":");
        offer2(rid, aid);
        break;
      }
    }
    afterAction();
  }
  function onDeskChange(ev) {
    const s = ev.target;
    if (!s.dataset.act) return;
    if (s.dataset.act === "assign") setAssign2(s.dataset.id, s.value);
    if (s.dataset.act === "mode") setMode3(s.dataset.id, s.value);
    if (s.dataset.act === "send" && s.value) {
      const [k, t] = s.dataset.id.split("|");
      const err = sendDelegate(s.value, k, t);
      if (err) toast(err, "bad");
    }
    if (s.dataset.act === "auto") setAutopilot(s.dataset.id, s.type === "checkbox" ? s.checked : +s.value);
    if (s.dataset.act === "split") {
      const err = setSplit(s.dataset.id, s.value);
      if (err) toast(err, "bad");
    }
    if (s.dataset.act === "xtrain" && s.value) {
      const err = crossTrain(s.dataset.id, s.value);
      if (err) toast(err, "bad");
    }
    if ((s.dataset.act === "teamUp" || s.dataset.act === "keyPerson") && s.value) doAction3(s.dataset.act, s.dataset.id + "|" + s.value);
    if (s.dataset.act === "reqf") {
      HIRE_FORM[s.dataset.id] = s.dataset.id === "salary" ? +s.value : s.value;
    }
    if (s.dataset.act === "rule") setBidRule(s.dataset.id, s.type === "checkbox" ? s.checked : +s.value);
    afterAction();
  }
  function capPlan(o) {
    const S = G5.S, f = field(o), C2 = BALANCE2.capture, step = (done, label, act = "") => `<li class="${done ? "ok" : ""}"><i>${done ? "\u2713" : ""}</i><span>${label}</span>${done ? "" : act}</li>`;
    const partners = PRIMES.filter((co) => prel(co) >= 35 && co !== o.prime);
    const teamSel = partners.length ? `<select data-act="teamUp" data-id="${o.id}"><option value="">${o.team ? esc2(o.team) : "Pick a partner"}</option>${partners.filter((co) => co !== o.team).map((co) => `<option value="${esc2(co)}">${esc2(co)} (${Math.round(prel(co))})</option>`).join("")}</select>` : '<em class="why">Needs a partner at relationship 35+ (Partners app)</em>';
    const staff = S.employees.filter((e) => !["admin", "hr", "fin", "legal"].includes(e.fn)).sort((a, b) => b.skill - a.skill).slice(0, 12);
    const kp = o.kp && S.employees.find((e) => e.id === o.kp);
    const kpSel = staff.length ? `<select data-act="keyPerson" data-id="${o.id}"><option value="">${kp ? esc2(kp.name) : "Name someone"}</option>${staff.map((e) => `<option value="${e.id}">${esc2(e.name)}, ${esc2(FUNCTIONS2[e.fn].noun)} (skill ${e.skill})</option>`).join("")}</select>` : '<em class="why">Hire someone to name</em>';
    const rfp = o.stage === "rfp";
    return `<ul class="capplan">
    ${step((o.meets || 0) >= 2, `Learn the customer's pain points: ${Math.min(2, o.meets || 0)} of 2 meetings`)}
    ${o.tier === "micro" ? "" : step(evalVisible2(o), evalVisible2(o) ? `Evaluation: ${EVAL_NAME2[evalOf2(o)].toLowerCase()}${evalOf2(o) === "lpta" ? ", so price aggressively" : evalOf2(o) === "tech" ? ", so a premium price is fine" : ""}` : "Learn how they will evaluate (one meeting)")}
    ${o.stage === "sources" || o.rfiDone ? step(o.rfiDone, "Answer the sources sought") : ""}
    ${step(o.compKnown, o.compKnown ? `Competition mapped: ${f.n} bidders${f.rival ? `, ${esc2(f.rival)} is the incumbent` : ", no incumbent"}` : "Map the competition", btn("Research " + cost("compIntel"), "compIntel", o.id, "sm ghost"))}
    ${step(!!o.lastSolution, f.rival && o.compKnown ? "Solution and price-to-win that ghosts the incumbent" : "Solution and price-to-win")}
    ${step(!!o.team, o.team ? `Teamed with ${esc2(o.team)}` : "Line up a teaming partner", teamSel)}
    ${step(!!kp, kp ? `Key personnel: ${esc2(kp.name)}` : "Name key personnel", kpSel)}
  </ul>`;
  }
  function quarterCard() {
    const qs2 = quarters().slice(-4);
    if (!qs2.length) return "";
    const yr = (q) => `Q${(q.q - 1) % 4 + 1} year ${Math.floor((q.q - 1) / 4) + 1}`;
    return `<section class="card qbr"><h2>Quarterly business review</h2><div class="qtable"><div class="qr qh"><span>Quarter</span><span>Revenue</span><span>Operating margin</span><span>Bids won of decided</span><span>Hired / left</span><span>People</span></div>
    ${qs2.map((q, i) => {
      const p = qs2[i - 1], g = p && p.rev > 0 ? Math.round((q.rev / p.rev - 1) * 100) : null, m = q.rev ? Math.round(q.op / q.rev * 1e3) / 10 : 0;
      return `<div class="qr"><span>${yr(q)}</span><span>${moneyShort2(q.rev)}${g != null ? ` <small class="${g >= 0 ? "up" : "down"}">${g >= 0 ? "+" : ""}${g}%</small>` : ""}</span><span class="${m < 0 ? "down" : ""}">${m}%</span><span>${q.bids >= 0 ? `${q.wins} of ${q.bids}` : "\u2013"}</span><span>${q.hires >= 0 ? `${q.hires} / ${q.quits}` : "\u2013"}</span><span>${q.heads}</span></div>`;
    }).reverse().join("")}</div></section>`;
  }
  function newsCard() {
    if (G5.S.day < 8) return "";
    const n = weeklyNews();
    if (!n.lead) return "";
    return `<section class="card paper"><header><b>The Beltway Ledger</b><small>Week ${n.week} \xB7 ${dateLabel2(G5.S.day, { month: "long", day: "numeric", year: "numeric" })}</small></header>
    <article class="lead ${n.lead.kind}"><h2>${esc2(n.lead.head)}</h2><p>${esc2(n.lead.body)}</p></article>
    ${n.briefs.length ? `<div class="briefs">${n.briefs.map((s) => `<article class="${s.kind}"><h3>${esc2(s.head)}</h3><p>${esc2(s.body)}</p></article>`).join("")}</div>` : ""}</section>`;
  }
  function autoCard() {
    const a = autopilot(), nx = nextAutoAction();
    const box = (k, l) => `<label><input type="checkbox" data-act="auto" data-id="${k}" ${a[k] ? "checked" : ""}> ${l}</label>`;
    return `<section class="card autop ${a.on ? "on" : ""}"><div><h2>Autopilot ${a.on ? "is on" : "is off"}</h2><p class="sub">${a.on ? `While you sit at your desk on weekdays from 7:30 AM to 6 PM, your day runs itself and stops at ${a.keep} energy. You go to bed at 10:30 PM. ${G5.S.busy ? "" : nx ? `Next: ${esc2(nx[2])}.` : "Nothing to do right now."} Deciding which RFPs to bid stays with you, or with your bid rules in Pipeline.` : "Let the founder work through the day without clicking: deliver short contracts, write proposals, answer RFIs, meet customers and scan SAM. Pause any time."}</p>
    ${a.on ? `<div class="autobox">${box("deliver", "Deliver contract work")}${box("write", "Write proposals")}${box("capture", "Capture work")}${box("gym", "Morning workout")}${box("scan", "Scan SAM")}<label><input type="checkbox" data-act="auto" data-id="hire" ${a.hire !== false ? "checked" : ""}> Hire for unstaffed contracts</label><label>Stop at <select data-act="auto" data-id="keep">${[10, 25, 40, 60].map((v) => `<option ${a.keep === v ? "selected" : ""}>${v}</option>`).join("")}</select> energy</label></div>` : ""}</div>
    ${btn(a.on ? "Turn off" : "Turn on autopilot", "autoon", "", a.on ? "ghost" : "pri")}</section>`;
  }
  function staffPlan() {
    const S = G5.S, gaps = staffingGaps(), rec = wsCount("recruit"), cap = reqCapacity(), on = S.autoStaff !== false;
    const rows = gaps.map((g) => `<li><b>${esc2(g.c.title)}</b> needs ${g.short} more ${FUNCTIONS2[g.fn].noun.toLowerCase()}${g.short > 1 ? "s" : ""}${S.reqs.some((r) => r.forC === g.c.id && r.fn === g.fn) ? ' <span class="tag">requisition open</span>' : ""}</li>`).join("");
    const lead = rec < 1 ? "Hire a full-time recruiter and they will keep your contracts staffed: they move people off the bench, open requisitions for the gaps, screen applicants and make offers." : on ? `Your recruiting team checks every Monday. They fill gaps from the bench first, then open requisitions. They can run ${cap} requisitions at once (${S.reqs.length} open).` : "The staffing plan is off. Your recruiters only work requisitions you open.";
    const load3 = hiringLoad(), bw = hiringBandwidth();
    const bwLine = `<p class="sub ${load3 >= bw ? "warnline" : ""}">Onboarding: ${load3} of ${bw} new hires in the last 30 days (you 5, each recruiter about 8 and each HR person about 3, more for senior people).${load3 >= bw ? " Your team is at capacity: offers wait until someone frees up, unless you post through a staffing agency." : ""}</p>`;
    return `<section class="card staffplan"><div class="req-head"><div><h2>Staffing plan</h2><p class="sub">${lead}</p>${bwLine}</div>${rec >= 1 ? `<span>${btn(on ? "Turn off" : "Turn on", "autostaff", "", "ghost sm")}</span>` : ""}</div>
    ${gaps.length ? `<ul class="gaps">${rows}</ul>` : '<p class="empty">Every contract seat is filled.</p>'}</section>`;
  }
  function jumpItems() {
    const S = G5.S, out = [];
    const open = (app, focus = "") => () => {
      APP = app;
      JUMP_FOCUS = focus;
      document.getElementById("pane").scrollTop = 0;
      renderDesk();
    };
    for (const a of APPS) if (a.id) out.push({ k: "App", label: a.name, sub: "", go: open(a.id) });
    for (const e of S.employees) out.push({ k: "Person", label: e.name, sub: titleOf3(e), go: () => {
      TEAM_F = "one:" + e.id;
      TEAM_P = 0;
      open("team")();
    } });
    for (const c of S.contracts) if (!c.terminated) out.push({ k: "Contract", label: c.title, sub: agency2(c.agency)?.name || "", go: open("contracts", c.id) });
    for (const o of S.opps) if (o.tracked) out.push({ k: "Bid", label: o.title, sub: o.stage === "rfp" ? "RFP out" : o.stage, go: open("pipe", o.id) });
    for (const p of S.props) if (!p.submitted) out.push({ k: "Proposal", label: p.opp.title, sub: "writing", go: open("props", p.id) });
    for (const co of Object.keys(S.partners || {})) out.push({ k: "Partner", label: co, sub: "", go: open("partners") });
    return out;
  }
  function score(q, t) {
    t = t.toLowerCase();
    const i = t.indexOf(q);
    if (i === 0) return 3;
    if (i > 0) return t[i - 1] === " " ? 2 : 1;
    let j = 0;
    for (const ch of t) if (ch === q[j]) j++;
    return j === q.length ? 0.5 : 0;
  }
  function openJump() {
    let box = document.getElementById("jump");
    if (!box) {
      box = document.createElement("div");
      box.id = "jump";
      box.innerHTML = `<div class="jbox" role="dialog" aria-label="Quick jump"><input id="jumpq" placeholder="Jump to an app, person, contract or bid" autocomplete="off" spellcheck="false"><ul id="jumpl"></ul><p class="jhint"><kbd>\u2191</kbd><kbd>\u2193</kbd> move \xB7 <kbd>Enter</kbd> open \xB7 <kbd>Esc</kbd> close</p></div>`;
      document.body.appendChild(box);
      box.addEventListener("mousedown", (ev) => {
        if (ev.target === box) closeJump();
      });
    }
    const items = jumpItems(), q = box.querySelector("#jumpq"), ul = box.querySelector("#jumpl");
    let sel = 0, hits = [];
    const draw2 = () => {
      const t = q.value.trim().toLowerCase();
      hits = !t ? items.filter((i) => i.k === "App") : items.map((i) => [i, score(t, i.label) + score(t, i.sub) * 0.3]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 12).map((x) => x[0]);
      sel = Math.min(sel, Math.max(0, hits.length - 1));
      ul.innerHTML = hits.length ? hits.map((h2, i) => `<li class="${i === sel ? "on" : ""}" data-i="${i}"><i>${h2.k}</i><b>${esc2(h2.label)}</b>${h2.sub ? `<small>${esc2(h2.sub)}</small>` : ""}</li>`).join("") : '<li class="none">Nothing matches. Try part of a name or a contract title.</li>';
      const on = ul.querySelector("li.on");
      if (on) on.scrollIntoView({ block: "nearest" });
    };
    const go = (i) => {
      const h2 = hits[i];
      if (!h2) return;
      closeJump();
      h2.go();
    };
    q.oninput = () => {
      sel = 0;
      draw2();
    };
    q.onkeydown = (ev) => {
      if (ev.key === "ArrowDown") {
        sel = Math.min(hits.length - 1, sel + 1);
        draw2();
        ev.preventDefault();
      } else if (ev.key === "ArrowUp") {
        sel = Math.max(0, sel - 1);
        draw2();
        ev.preventDefault();
      } else if (ev.key === "Enter") {
        go(sel);
        ev.preventDefault();
      } else if (ev.key === "Escape" || (ev.key === "k" || ev.key === "K") && (ev.ctrlKey || ev.metaKey)) {
        closeJump();
        ev.preventDefault();
      }
      ev.stopPropagation();
    };
    ul.onclick = (ev) => {
      const li = ev.target.closest("li[data-i]");
      if (li) go(+li.dataset.i);
    };
    box.hidden = false;
    q.value = "";
    draw2();
    q.focus();
  }
  function deskOpen(app) {
    APP = app;
    document.getElementById("pane").scrollTop = 0;
    renderDesk();
  }
  function closeJump() {
    const b = document.getElementById("jump");
    if (b) {
      b.hidden = true;
      b.querySelector("#jumpq").blur();
    }
  }
  function jumpOpen() {
    const b = document.getElementById("jump");
    return !!b && !b.hidden;
  }

  // src/ui/hudtips.ts
  var { G: G6, money: money5, moneyShort: moneyShort3, BALANCE: B2, LEVELS: LEVELS3, ACCOUNT_NAMES: ACCOUNT_NAMES2, fitnessBonus: fitnessBonus3, baseEnergy: baseEnergy3, nextEnergyTier: nextEnergyTier3 } = api_exports;
  var esc3 = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var row = (l, v, cls = "") => `<li class="${cls}"><span>${esc3(l)}</span><b>${v}</b></li>`;
  var signed = (v) => (v >= 0 ? "+" : "-") + moneyShort3(Math.abs(v));
  function cashTip() {
    const S = G6.S, from = S.day - 30, by = {};
    for (const t of S.ledger) if (t.d > from && t.cash) by[t.a] = (by[t.a] || 0) + t.cash;
    const ks = Object.keys(by).sort((a, b) => by[b] - by[a]);
    const net = ks.reduce((a, k) => a + by[k], 0);
    const line = creditLimit ? creditLimit() : 0;
    return `<h4>Cash, last 30 days</h4><ul>${ks.length ? ks.map((k) => row(ACCOUNT_NAMES2[k] || k, signed(by[k]), by[k] < 0 ? "neg" : "pos")).join("") : "<li><span>No money moved yet</span></li>"}
    ${row("Net change", signed(net), "total")}</ul>
    <p>Receivables owed to you: <b>${moneyShort3(S.ar || 0)}</b>${S.loc ? ` \xB7 Credit line drawn: <b>${moneyShort3(S.loc)}</b>` : ""}${line ? ` \xB7 Credit limit about <b>${moneyShort3(line)}</b>` : ""}</p>
    <p class="hint">Finance \u2192 Daily cash has every day to the cent.</p>`;
  }
  function repTip() {
    const S = G6.S, W3 = B2.win, P4 = B2.people, d = S.days || [];
    const ago = (n) => {
      const x = [...d].reverse().find((x2) => x2.d <= S.day - n && x2.r != null);
      return x ? x.r : null;
    };
    const trend = (n) => {
      const r = ago(n);
      if (r == null) return "\u2014";
      const v = S.rep - r;
      return (v >= 0 ? "+" : "") + v.toFixed(1);
    };
    const winPts = (S.rep - W3.repPivot) * W3.repWeight;
    const next = LEVELS3.find((l) => l.rep > S.rep);
    return `<h4>Reputation ${Math.round(S.rep)} of 100</h4><ul>
    ${row("Change in 30 days", trend(30))}${row("Change in 90 days", trend(90))}</ul>
    <h5>What it does</h5><ul>
    ${row("Points on every bid", (winPts >= 0 ? "+" : "") + winPts.toFixed(1), winPts >= 0 ? "pos" : "neg")}
    ${row("Applicants per requisition", "+" + Math.round(S.rep / P4.reqRepDiv * 100) + "%", "pos")}
    ${row("Offer acceptance", "+" + Math.round(S.rep / 4) + " pts", "pos")}</ul>
    <p>${next ? `${next.name} candidates apply once you reach ${next.rep}.` : "Every seniority level will apply to you."}</p>
    <p class="hint">Wins, strong CPARS and finished contracts raise it. Terminations, cure notices and missed payroll cut it hard.</p>`;
  }
  function energyTip() {
    const S = G6.S, fb = fitnessBonus3(S.fitness || 0), n = nextEnergyTier3(S.fitness || 0);
    const last = S.lastWorkout != null ? S.day - S.lastWorkout : null;
    return `<h4>Energy ${Math.round(S.energy)} of ${S.maxEnergy}</h4><ul>
    ${row("Base" + (S.player.bg === "grad" ? " (fresh graduate)" : ""), baseEnergy3())}
    ${row(`Fitness (${(S.fitness || 0).toFixed(1)} points)`, "+" + fb, fb ? "pos" : "")}
    ${row("Max energy", S.maxEnergy, "total")}</ul>
    <p>${n ? `Next tier: ${n.energy} max energy at ${n.at} fitness points.` : "You are at the top fitness tier."} Gym streak: <b>${S.streak || 0} day${S.streak === 1 ? "" : "s"}</b>${last != null ? `, last workout ${last === 0 ? "today" : last + " day" + (last === 1 ? "" : "s") + " ago"}` : ""}.</p>
    <p class="hint">Fitness fades after ${B2.energy.decayAfterDays} days without a workout. Sleep refills energy; coffee gives +${B2.energy.coffee} up to ${B2.energy.coffeeMax} a day.</p>`;
  }
  var TIPS = { cash: cashTip, rep: repTip, energy: energyTip };
  function initHudTips() {
    const pop = document.createElement("div");
    pop.id = "hudTip";
    pop.setAttribute("role", "tooltip");
    pop.hidden = true;
    document.body.appendChild(pop);
    let cur2 = null;
    const show = (el) => {
      cur2 = el;
      pop.innerHTML = TIPS[el.dataset.tip]();
      pop.hidden = false;
      const r = el.getBoundingClientRect(), w = pop.offsetWidth;
      pop.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + "px";
      pop.style.top = r.bottom + 8 + "px";
    };
    const hide = () => {
      cur2 = null;
      pop.hidden = true;
    };
    for (const el of document.querySelectorAll("[data-tip]")) {
      el.tabIndex = 0;
      el.addEventListener("mouseenter", () => show(el));
      el.addEventListener("mouseleave", hide);
      el.addEventListener("focus", () => show(el));
      el.addEventListener("blur", hide);
    }
    setInterval(() => {
      if (cur2 && !pop.hidden) pop.innerHTML = TIPS[cur2.dataset.tip]();
    }, 1e3);
  }

  // src/ui/main.ts
  var { G: G7, BACKGROUNDS: BACKGROUNDS3, COMPANY_PREFIX: COMPANY_PREFIX2, COMPANY_SUFFIX: COMPANY_SUFFIX2, money: money6, moneyShort: moneyShort4, dateLabel: dateLabel3, clockLabel: clockLabel3 } = api_exports;
  var pick4 = (a) => a[Math.floor(Math.random() * a.length)];
  var esc4 = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var $2 = (s) => document.querySelector(s);
  var MODE = "desk";
  var setup = { bg: null, look: makeLook(Math.random, { business: true }), name: "", company: "", wosb: false };
  var titleRun = true;
  var titleImg = new Image();
  titleImg.src = "assets/scenes/title.webp";
  function titleLoop(ts) {
    if (!titleRun) return;
    const cv = $2("#titleArt"), ctx = cv.getContext("2d"), dpr = window.devicePixelRatio || 1;
    const w = cv.clientWidth, h2 = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h2 * dpr)) {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h2 * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#13284a";
    ctx.fillRect(0, 0, w, h2);
    if (titleImg.complete && titleImg.naturalWidth) {
      const iw = titleImg.naturalWidth, ih = titleImg.naturalHeight;
      const sc = Math.max(w / iw, h2 / ih) * 1.12;
      const t = ts / 1e3 * 0.012, ph = (Math.sin(t) + 1) / 2;
      const ox = -(iw * sc - w) * ph, oy = -(ih * sc - h2) * 0.5;
      ctx.drawImage(titleImg, ox, oy, iw * sc, ih * sc);
    }
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "rgba(19,40,74,0.92)");
    g.addColorStop(0.45, "rgba(19,40,74,0.55)");
    g.addColorStop(1, "rgba(19,40,74,0.05)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h2);
    requestAnimationFrame(titleLoop);
  }
  function showScreen(id) {
    document.querySelectorAll(".screen").forEach((s) => s.hidden = s.id !== id);
  }
  function renderBgCards() {
    $2("#bgCards").innerHTML = BACKGROUNDS3.map((b) => `<button class="bgcard ${setup.bg === b.id ? "on" : ""}" data-bg="${b.id}">
    <h3>${b.name}</h3><p class="sub">${b.sub}</p><p class="blurb">${b.blurb}</p>
    <dl><div><dt>Cash</dt><dd>${moneyShort4(b.cash)}</dd></div><div><dt>Reputation</dt><dd>${b.rep}</dd></div><div><dt>Contacts</dt><dd>${b.contacts}</dd></div></dl>
    <p class="perk">${b.perk}</p></button>`).join("");
  }
  var CT = "body";
  var WARD = "business";
  var spinRaf = 0;
  var gOf = () => setup.look.body[0];
  function renderCreator() {
    const L2 = setup.look;
    const sw = (key, vals, cur2, idx2) => `<div class="sws">${vals.map((v) => `<button type="button" class="sw ${cur2 === v ? "on" : ""}" style="--c:${v}" data-k="${key}" data-v="${v}" ${idx2 !== void 0 ? `data-i="${idx2}"` : ""} aria-label="${key} colour ${v}"></button>`).join("")}</div>`;
    const chip = (key, v, label, on) => `<button type="button" class="txt ${on ? "on" : ""}" data-k="${key}" data-v="${v}">${label}</button>`;
    const tabs = [["body", "Body"], ["hair", "Hair"], ["wardrobe", "Wardrobe"]];
    let body = "";
    if (CT === "body") {
      body = `<div class="opt"><span>Body</span><div class="sws">${chip("g", "m", "Man", gOf() === "m")}${chip("g", "f", "Woman", gOf() === "f")}</div></div>
      <div class="opt"><span>Build</span><div class="sws">${BODIES.filter((b) => b.g === gOf()).map((b) => chip("body", b.id, b.label, L2.body === b.id)).join("")}</div></div>
      <div class="opt"><span>Height <em class="mut">${heightLabel(L2)}</em></span><input type="range" id="htR" min="0.9" max="1.1" step="0.01" value="${L2.ht}" aria-label="Height"></div>
      <div class="opt"><span>Skin tone</span>${sw("skin", PALETTE.skin, L2.skin)}</div>
      <div class="opt"><span>Eyes</span>${sw("eye", PALETTE.eye, L2.eye)}</div>`;
    } else if (CT === "hair") {
      body = `<div class="opt"><span>Style</span><div class="sws">${Object.entries(HAIRS).filter(([, h2]) => h2.mf.includes(gOf())).map(([k, h2]) => chip("hair", k, h2.label, L2.hair === k)).join("")}</div></div>
      <div class="opt"><span>Colour</span>${sw("hairColor", PALETTE.hairColor, L2.hairColor)}</div>`;
    } else {
      const mine = Object.entries(OUTFITS).filter(([, x]) => x.mf.includes(gOf()));
      const kinds = [["business", "Business"], ["casual", "Casual"], ["formal", "Evening"], ["active", "Active"]].filter(([k]) => mine.some(([, x]) => x.kind === k));
      if (!kinds.some(([k]) => k === WARD)) WARD = kinds[0][0];
      const o = OUTFITS[L2.outfit];
      body = `<div class="opt"><div class="seg small">${kinds.map(([k, n]) => `<button type="button" class="${WARD === k ? "on" : ""}" data-k="ward" data-v="${k}">${n}</button>`).join("")}</div>
      <div class="sws ward">${mine.filter(([, x]) => x.kind === WARD).map(([k, x]) => chip("outfit", k, x.label, L2.outfit === k)).join("")}</div></div>
      ${L2.oc.slice(0, regionCount(L2.outfit)).map((c, i) => `<div class="opt"><span>${regionCount(L2.outfit) === 1 ? "Colour" : ["Main colour", "Second colour", "Accent"][i]}</span>${sw("oc", PALETTE.cloth, c, i)}</div>`).join("")}
      <div class="opt"><span>Shoes</span>${sw("shoe", PALETTE.shoe, L2.shoe)}</div>`;
    }
    $2("#creatorOpts").innerHTML = `<div class="seg ctabs">${tabs.map(([k, n]) => `<button type="button" class="${CT === k ? "on" : ""}" data-k="tab" data-v="${k}">${n}</button>`).join("")}</div><div class="ctbody">${body}</div>`;
    const r = $2("#htR");
    if (r) r.oninput = () => {
      setup.look.ht = +r.value;
      r.previousElementSibling.querySelector("em").textContent = heightLabel(setup.look);
      previewLoop();
    };
    if (!$2("#certOpts").dataset.done) {
      $2("#certOpts").dataset.done = "1";
      $2("#certOpts").innerHTML = CERTS.map((c) => `<label class="cert"><input type="checkbox" value="${c.id}" ${c.id === "SDVOSB" && setup.bg === "military" ? "checked" : ""}><span><b>${c.full}</b>${c.rule}</span></label>`).join("");
    }
    const bg = BACKGROUNDS3.find((b) => b.id === setup.bg);
    $2("#creatorBg").textContent = bg ? `${bg.name} \xB7 ${moneyShort4(bg.cash)} starting cash` : "";
  }
  function regionCount(o) {
    const c = (WARDROBE.outfits[o] || {}).colors || {};
    return Math.max(1, Object.keys(c).length);
  }
  function heightLabel(L2) {
    const base2 = L2.body[0] === "m" ? 70 : 64.5, inch = Math.round(base2 * L2.ht);
    return `${Math.floor(inch / 12)}\u2032${inch % 12}\u2033`;
  }
  function pickLookOpt(k, v, i) {
    const L2 = setup.look;
    if (k === "tab") {
      CT = v;
      return;
    }
    if (k === "ward") {
      WARD = v;
      return;
    }
    if (k === "g") {
      setup.look = swapGender(L2, v);
      return;
    }
    if (k === "outfit") {
      const prev = L2.oc[0];
      L2.outfit = v;
      L2.oc = [...OUTFITS[v].colors];
      if (prev && L2.oc.length) L2.oc[0] = prev;
      return;
    }
    if (k === "oc") {
      L2.oc[+i] = v;
      return;
    }
    L2[k] = v;
  }
  var DIRS4 = ["se", "sw", "nw", "ne"];
  function previewLoop() {
    if ($2("#s-look").hidden) return;
    portrait($2("#preview"), setup.look, { full: true });
    const cv = $2("#turn");
    if (!cv) return;
    cancelAnimationFrame(spinRaf);
    const step = (ts) => {
      if ($2("#s-look").hidden) return;
      const ctx = cv.getContext("2d");
      ctx.clearRect(0, 0, cv.width, cv.height);
      const t = ts / 1e3, dir = DIRS4[Math.floor(t / 1.6) % 4], fr = 1 + Math.floor(t * 8) % 6;
      drawChar(ctx, setup.look, dir, fr, cv.width / 2, cv.height - 14, 0.62);
      spinRaf = requestAnimationFrame(step);
    };
    spinRaf = requestAnimationFrame(step);
  }
  onSpritesReady(() => {
    if (!$2("#s-look").hidden) portrait($2("#preview"), setup.look, { full: true });
  });
  $2("#btnNew").onclick = () => {
    showScreen("s-bg");
    renderBgCards();
  };
  $2("#btnContinue").onclick = () => {
    if (load()) startGame();
    else toast3("That save could not be loaded", "bad");
  };
  $2("#bgCards").onclick = (e) => {
    const b = e.target.closest("[data-bg]");
    if (!b) return;
    setup.bg = b.dataset.bg;
    renderBgCards();
    $2("#bgNext").disabled = false;
  };
  $2("#bgNext").onclick = () => {
    showScreen("s-look");
    renderCreator();
    if (!$2("#company").value) $2("#company").value = pick4(COMPANY_PREFIX2) + " " + pick4(COMPANY_SUFFIX2);
    previewLoop();
  };
  var EDIT_LOOK = false;
  function setEditLook(on) {
    EDIT_LOOK = on;
    const sc = $2("#s-look");
    sc.classList.toggle("editlook", on);
    sc.querySelector(".step").textContent = on ? "Wardrobe" : "Step 2 of 2";
    sc.querySelector("h1").textContent = on ? "Change your look" : "Your founder and company";
    for (const el of [$2("#creatorBg"), $2(".creator .fields"), $2("#certOpts").parentElement]) el.style.display = on ? "none" : "";
    $2("#founderForm button[type=submit]").textContent = on ? "Save look" : "Start the company";
    $2("#lookBack").textContent = on ? "Cancel" : "Back";
  }
  function openWardrobe() {
    if (!G7.S) return;
    const cur2 = G7.S.player.look;
    setup.look = cur2 && cur2.body ? JSON.parse(JSON.stringify(cur2)) : makeLook(Math.random);
    setEditLook(true);
    CT = "wardrobe";
    showScreen("s-look");
    renderCreator();
    previewLoop();
    onSpritesReady(previewLoop);
  }
  function closeWardrobe(save2) {
    if (save2) {
      G7.S.player.look = JSON.parse(JSON.stringify(setup.look));
      save();
      toast3("New look saved");
    }
    setEditLook(false);
    showScreen("s-game");
    renderHUD.av = 0;
    afterAction2();
  }
  $2("#lookBack").onclick = () => {
    if (EDIT_LOOK) closeWardrobe(false);
    else showScreen("s-bg");
  };
  $2("#creatorOpts").onclick = (e) => {
    const b = e.target.closest("[data-k]");
    if (!b) return;
    pickLookOpt(b.dataset.k, b.dataset.v, b.dataset.i);
    renderCreator();
    previewLoop();
    onSpritesReady(previewLoop);
  };
  $2("#randomize").onclick = () => {
    setup.look = makeLook(Math.random);
    renderCreator();
    previewLoop();
    onSpritesReady(previewLoop);
  };
  $2("#founderForm").onsubmit = (e) => {
    e.preventDefault();
    if (EDIT_LOOK) {
      closeWardrobe(true);
      return;
    }
    const name = $2("#fname").value.trim() || "Alex Morgan", company = $2("#company").value.trim() || "Potomac Solutions";
    newGame(setup.bg, { name, company, look: { ...setup.look }, certs: [...document.querySelectorAll("#certOpts input:checked")].map((i) => i.value) });
    save();
    startGame();
    showEvent("Day one", `It is ${dateLabel3(1)}, 7:00 AM. You are sitting at your kitchen table with a laptop and ${money6(G7.S.cash)}. Nobody in government knows ${company} exists yet.

Time runs on its own now: use the speed buttons at the top, or P to pause. Register in SAM, then pick a buying office under Customers and research its forecast. Bids you find cold on SAM almost never win. Press Tab to switch between your desk and the world.`);
  };
  var SPEED = 1;
  var lastTs = 0;
  var hudAcc = 0;
  var SPEEDS = BALANCE.time.speeds;
  function renderSpeed() {
    $2("#speed").innerHTML = SPEEDS.map((v, i) => `<button class="${SPEED === i ? "on" : ""}" data-i="${i}" aria-label="${v ? v + "x speed" : "Pause"}" title="${v ? v + "x (key " + (i + 1) + ")" : "Pause (P)"}">${v ? v + "\xD7" : '<svg viewBox="0 0 12 12"><path d="M2 1h3v10H2zm5 0h3v10H7z"/></svg>'}</button>`).join("");
  }
  function setSpeed(i) {
    SPEED = i;
    renderSpeed();
  }
  function paused() {
    return MG.open || !$2("#event").hidden || W2.dialogOpen || $2("#s-game").hidden || G7.S.gameOver;
  }
  function clockLoop(ts) {
    const dt = Math.min(0.25, lastTs ? (ts - lastTs) / 1e3 : 0);
    lastTs = ts;
    if (G7.S && !paused()) {
      const rate = G7.S.busy ? Math.max(BALANCE.time.busyRate, SPEEDS[SPEED]) : SPEEDS[SPEED];
      if (rate) {
        const before = G7.S.day;
        advance(dt * rate);
        if (G7.S.day !== before) {
          if (MODE === "world" && G7.S.scene !== "apartment") enterScene("apartment", "sleep");
          W2.fade = 1;
          toast3(`Good morning. ${dateLabel3(G7.S.day)}`);
          save();
          afterAction2();
        }
        hudAcc += dt;
        if (hudAcc > 0.1 || G7.S.busy) {
          hudAcc = 0;
          renderHUD();
        }
      }
    }
    requestAnimationFrame(clockLoop);
  }
  $2("#speed").onclick = (e) => {
    const b = e.target.closest("[data-i]");
    if (b) setSpeed(+b.dataset.i);
  };
  function startGame() {
    titleRun = false;
    showScreen("s-game");
    W2.scene = null;
    enterScene(G7.S.scene || "apartment", G7.S.px, G7.S.py);
    renderHUD.av = 0;
    setMode4("desk");
    afterAction2();
    renderSpeed();
    if (!clockLoop.on) {
      clockLoop.on = 1;
      requestAnimationFrame(clockLoop);
    }
  }
  function setMode4(m) {
    MODE = m;
    $2("#s-game").dataset.mode = m;
    G7.deskMode = m === "desk";
    $2("#tabDesk").classList.toggle("on", m === "desk");
    $2("#tabWorld").classList.toggle("on", m === "world");
    if (m === "world") {
      if (!W2.running) {
        W2.running = true;
        W2.last = 0;
        requestAnimationFrame(worldLoop);
      }
      $2("#world").focus();
    } else {
      W2.running = false;
      audioTick("desk", {});
      renderDesk();
    }
  }
  function afterAction2() {
    if (!G7.S) return;
    renderHUD();
    if (MODE === "desk") renderDesk();
    if (W2.scene && G7.S.scene === "office" && MODE === "world") refreshScene();
  }
  function renderHUD() {
    $2("#hudCompany").textContent = G7.S.player.company;
    $2("#hudDate").textContent = dateLabel3(G7.S.day, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
    $2("#hudClock").textContent = clockLabel3(G7.S.hour);
    $2("#hudCash").textContent = (G7.S.cash < 0 ? "-$" : "$") + Math.abs(G7.S.cash).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    $2("#hudCash").classList.toggle("neg", G7.S.cash < 0);
    $2("#hudRep").textContent = Math.round(G7.S.rep);
    const pct = G7.S.energy / G7.S.maxEnergy * 100;
    $2("#energyBar").style.width = pct + "%";
    $2("#energyBar").dataset.low = pct < 25 ? "1" : "";
    $2("#energyTxt").textContent = `${Math.round(G7.S.energy)}/${G7.S.maxEnergy}`;
    const b = G7.S.busy;
    $2("#busy").hidden = !b;
    if (b) {
      $2("#busyTxt").textContent = b.label;
      $2("#busyBar").style.setProperty("--p", Math.min(100, (G7.S.hour - b.from) / Math.max(0.01, b.until - b.from) * 100) + "%");
    }
    if (!renderHUD.av) {
      renderHUD.av = 1;
      portrait($2("#hudAvatar"), G7.S.player.look, {});
    }
  }
  var TOAST_APPS = [
    [/\b(hired|accepted|declined your offer|applicant|requisition|candidate)\b/i, "hire", "Hiring"],
    [/\b(quit|resigned|counteroffer|promot|feud|morale|bench)/i, "team", "Team"],
    [/\b(proposal|submitted|RFP|sources sought|bid)\b/i, "props", "Proposals"],
    [/\b(won|award|lost|debrief)\b/i, "pipe", "Pipeline"],
    [/\b(CPARS|contract|stop-work|option year|cure notice|letter of concern)\b/i, "contracts", "Contracts"],
    [/\b(partner|teaming|prime)\b/i, "partners", "Partners"],
    [/\b(cash|loan|invoice|credit|payroll|factoring|paid)\b/i, "fin", "Finance"],
    [/\b(achievement|unlocked)\b/i, "ach", "Achievements"]
  ];
  function toastApp(text) {
    for (const [re, id, name] of TOAST_APPS) if (re.test(text)) return { id, name };
    return null;
  }
  var KEYS2 = [
    [["Ctrl K or /", "Jump to an app, person, contract or bid"], ["Tab", "Switch between Desk and World"], ["P", "Pause or resume time"], ["1 to 4", "Pause, 1\xD7, 5\xD7 or 20\xD7 speed"], ["Esc", "Close a pop-up"], ["?", "Show this sheet"]],
    [["W A S D or arrows", "Walk, or drive in the city"], ["E, Enter or Space", "Talk, use or enter"], ["Space (driving)", "Handbrake"], ["G or M", "City map and GPS"], ["+ and -", "Zoom the city"]]
  ];
  function toggleKeys() {
    let k = $2("#keys");
    if (!k) {
      k = document.createElement("div");
      k.id = "keys";
      k.hidden = true;
      document.body.appendChild(k);
      k.addEventListener("mousedown", (ev) => {
        if (ev.target === k) k.hidden = true;
      });
    }
    if (!k.hidden) {
      k.hidden = true;
      return;
    }
    const col = (h2, rows) => `<div><h3>${h2}</h3><dl>${rows.map(([a, b]) => `<dt>${a.split(" or ").map((x) => x.split(" to ").map((y) => `<kbd>${y}</kbd>`).join(" to ")).join(" or ")}</dt><dd>${b}</dd>`).join("")}</dl></div>`;
    k.innerHTML = `<div class="kbox" role="dialog" aria-label="Keyboard shortcuts"><h2>Keyboard shortcuts</h2><div class="kcols">${col("Everywhere", KEYS2[0])}${col("World", KEYS2[1])}</div><p class="sub">Press <kbd>?</kbd> or <kbd>Esc</kbd> to close.</p></div>`;
    k.hidden = false;
  }
  function toast3(text, kind) {
    const box = $2("#toasts"), last = box.lastElementChild;
    if (last && last.dataset.text === text && !last.classList.contains("out")) {
      last.dataset.n = String(+(last.dataset.n || 1) + 1);
      last.textContent = `${text} (\xD7${last.dataset.n})`;
      return;
    }
    const t = document.createElement("div");
    t.className = "toast " + (kind || "");
    t.textContent = text;
    t.dataset.text = text;
    if (kind === "good") sfx("good");
    else if (kind === "bad") sfx("bad");
    const app = toastApp(text);
    if (app) {
      t.classList.add("link");
      t.title = "Open " + app.name;
      t.onclick = () => {
        t.remove();
        if (MODE !== "desk") setMode4("desk");
        deskOpen(app.id);
      };
    }
    box.appendChild(t);
    while (box.children.length > 4) box.firstElementChild.remove();
    let left = kind === "bad" ? 5200 : 3200, held2 = false, t0 = performance.now();
    const tick = () => {
      if (!t.isConnected) return;
      if (!held2) {
        left -= performance.now() - t0;
      }
      t0 = performance.now();
      if (left <= 0) {
        t.classList.add("out");
        setTimeout(() => t.remove(), 450);
      } else setTimeout(tick, 200);
    };
    t.onmouseenter = () => {
      held2 = true;
    };
    t.onmouseleave = () => {
      held2 = false;
      t0 = performance.now();
      left = Math.max(left, 1200);
    };
    setTimeout(tick, 200);
    if (G7.S) renderHUD();
  }
  function showEvent(title, text, celebrate) {
    $2("#evTitle").textContent = title;
    $2("#evText").textContent = text;
    if (celebrate) {
      sfx("win");
      setTimeout(() => confetti($2("#event"), /first contract/.test(title) ? 140 : 46), 60);
    }
    $2("#event").classList.toggle("win", !!celebrate);
    $2("#event").hidden = false;
    $2("#evOk").focus();
  }
  $2("#evOk").onclick = () => {
    $2("#event").hidden = true;
  };
  function showDialog2(d) {
    W2.dialogOpen = true;
    const box = $2("#dialog");
    $2("#dlgName").textContent = d.name;
    $2("#dlgRole").textContent = d.role || "";
    $2("#dlgText").textContent = d.text;
    $2("#dlgChoices").innerHTML = (d.choices || []).map((c, i) => `<button class="btn pri" data-i="${i}">${esc4(c.label)}</button>`).join("") + `<button class="btn ghost" data-i="x">Leave</button>`;
    $2("#dlgChoices").onclick = (e) => {
      const b = e.target.closest("[data-i]");
      if (!b) return;
      closeDialog();
      if (b.dataset.i !== "x") d.choices[+b.dataset.i].fn();
    };
    const cv = $2("#dlgFace");
    cv.hidden = !d.look;
    if (d.look) portrait(cv, d.look, { bg: "#dfe6ee" });
    box.hidden = false;
    setTimeout(() => $2("#dlgChoices button").focus(), 0);
  }
  function showQuirk() {
    const v = quirkView();
    if (!v) return;
    if (W2.dialogOpen || MG.open || !$2("#event").hidden) {
      setTimeout(showQuirk, 1500);
      return;
    }
    const box = $2("#quirk");
    $2("#qkTitle").textContent = v.title;
    $2("#qkRole").textContent = v.role || "";
    $2("#qkText").textContent = v.text;
    const cv = $2("#qkFace");
    cv.hidden = !v.look;
    if (v.look) portrait(cv, v.look, { bg: "#dfe6ee" });
    $2("#qkChoices").innerHTML = v.choices.map((c, i) => `<button data-i="${i}"><b>${esc4(c.label)}</b><small>${esc4(c.note)}</small></button>`).join("") + '<button class="later" data-i="x">Decide later</button>';
    $2("#qkChoices").onclick = (e) => {
      const b = e.target.closest("[data-i]");
      if (!b) return;
      if (b.dataset.i === "x" || b.dataset.i === "ok") {
        box.hidden = true;
        afterAction2();
        return;
      }
      const r = answerQuirk(+b.dataset.i);
      sfx(/[-]\d|took it hard|forgot|noticed/.test(r) ? "bad" : "good");
      $2("#qkText").textContent = r;
      $2("#qkChoices").innerHTML = '<button data-i="ok"><b>Back to work</b></button>';
      $2("#qkChoices button").focus();
    };
    box.hidden = false;
    setTimeout(() => $2("#qkChoices button").focus(), 0);
  }
  function closeDialog() {
    $2("#dialog").hidden = true;
    W2.dialogOpen = false;
    $2("#world").focus();
  }
  function confirmSleep2() {
    showDialog2({ name: "Bedtime", role: clockLabel3(G7.S.hour), text: G7.S.day % 30 === 0 ? "Tomorrow is month end: payroll and rent go out, contract revenue comes in. Sleep now?" : "Call it a day? Energy refills overnight. Going to bed after 11 PM costs 15 energy tomorrow." + (away() && !ownsIn(curCity()) ? ` You are in ${cityOf(curCity()).name}: the hotel charges ${money(cityOf(curCity()).hotel)} tonight.` : ""), choices: [{ label: "Sleep", fn: doSleep }] });
  }
  function doSleep() {
    sleep();
    save();
    afterAction2();
    if (away()) {
      if (MODE === "world") enterScene("city", curCity() + (ownsIn(curCity()) ? "_realty" : "_hotel"));
    } else if (G7.S.scene !== "apartment" && MODE === "world") {
      enterScene("apartment", "sleep");
    }
    W2.fade = 1;
    toast3(`Good morning. ${dateLabel3(G7.S.day)}`);
    refreshScene();
  }
  $2("#btnSleep").onclick = () => {
    if (G7.S.hour >= 24) {
      doSleep();
      return;
    }
    setMode4("world");
    confirmSleep2();
  };
  $2("#tabDesk").onclick = () => setMode4("desk");
  $2("#tabWorld").onclick = () => setMode4("world");
  initHudTips();
  $2("#btnMenu").onclick = () => {
    $2("#menu").hidden = !$2("#menu").hidden;
  };
  var soundLabel = () => {
    $2("#mSound").textContent = soundOn() ? "Sound: on" : "Sound: off";
  };
  soundLabel();
  $2("#mSound").onclick = () => {
    setSound(!soundOn());
    soundLabel();
  };
  addEventListener("pointerdown", unlockAudio, true);
  addEventListener("keydown", unlockAudio, true);
  addEventListener("click", (e) => {
    if (e.target.closest && e.target.closest("button")) sfx("click");
  }, true);
  $2("#mSave").onclick = () => {
    {
      const ok = save();
      toast3(ok ? "Game saved in this browser" : "Could not save in this browser", ok ? "" : "bad");
    }
    $2("#menu").hidden = true;
  };
  $2("#mHelp").onclick = () => {
    $2("#menu").hidden = true;
    showEvent("How to play", "Every day you get energy and hours until midnight. Spend them at your desk (find bids, write proposals, deliver work) or out in the world (gym, coffee shop networking, industry days at the Federal Center).\n\nWin small work first to build past performance and reputation. Then hire people, assign them to contracts and workstreams, lease an office, and grow.\n\nKeys: Tab switches desk and world. WASD or arrows to walk, E or Space to interact. Sleep in your bed or with the moon button.");
  };
  $2("#mQuit").onclick = () => {
    save();
    location.reload();
  };
  function showSlots(canSave) {
    const fmt = (i) => i ? `<b>${i.company}</b><small>${dateLabel(i.day, { month: "short", day: "numeric", year: "numeric" })} \xB7 ${money(i.cash)} \xB7 saved ${new Date(i.at).toLocaleString()}</small>` : "<b>Empty</b><small>Nothing saved here yet</small>";
    $2("#slotList").innerHTML = [1, 2, 3].map((n) => {
      const i = slotInfo(n);
      return `<div class="slot"><div>Slot ${n}: ${fmt(i)}</div><div class="acts">${canSave ? `<button class="btn sm" data-slot-save="${n}">Save here</button>` : ""}${i ? `<button class="btn sm gold" data-slot-load="${n}">Load</button><button class="btn sm ghost" data-slot-del="${n}" title="Delete this save">Delete</button>` : ""}</div></div>`;
    }).join("");
    $2("#slots").hidden = false;
  }
  $2("#mSlots").onclick = () => {
    $2("#menu").hidden = true;
    showSlots(true);
  };
  $2("#btnSlots").onclick = () => showSlots(false);
  $2("#slotClose").onclick = () => {
    $2("#slots").hidden = true;
  };
  $2("#slotList").onclick = (ev) => {
    const t = ev.target.closest("button");
    if (!t) return;
    if (t.dataset.slotSave) {
      const ok = saveSlot(+t.dataset.slotSave);
      toast3(ok ? `Saved to slot ${t.dataset.slotSave}` : "Could not save", ok ? "" : "bad");
      showSlots(true);
    }
    if (t.dataset.slotDel) {
      if (t.dataset.armed) {
        deleteSlot(+t.dataset.slotDel);
        toast3(`Slot ${t.dataset.slotDel} deleted`);
        showSlots(!!G7.S);
      } else {
        t.dataset.armed = "1";
        t.textContent = "Really delete?";
      }
      return;
    }
    if (t.dataset.slotLoad) {
      if (loadSlot(+t.dataset.slotLoad)) {
        $2("#slots").hidden = true;
        startGame();
      } else toast3("That slot could not be loaded", "bad");
    }
  };
  $2("#pane").addEventListener("click", onDeskClick);
  $2("#dock").addEventListener("click", onDeskClick);
  $2("#pane").addEventListener("change", onDeskChange);
  var keyMap = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, w: 1, a: 1, s: 1, d: 1, W: 1, A: 1, S: 1, D: 1, " ": 1, Shift: 1 };
  addEventListener("keydown", (e) => {
    if ($2("#s-game").hidden) return;
    if ((e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey) && !MG.open) {
      e.preventDefault();
      if (jumpOpen()) closeJump();
      else {
        if (MODE !== "desk") setMode4("desk");
        openJump();
      }
      return;
    }
    if (e.target.matches("input,select,textarea")) return;
    if (e.key === "/" && !MG.open && !W2.dialogOpen && MODE === "desk") {
      e.preventDefault();
      openJump();
      return;
    }
    if (e.key === "?") {
      e.preventDefault();
      toggleKeys();
      return;
    }
    if (e.key === "Escape" && $2("#keys") && !$2("#keys").hidden) {
      $2("#keys").hidden = true;
      return;
    }
    if (MG.open) {
      if (e.key === "Escape") closeMinigame();
      return;
    }
    if (e.key === "Tab") {
      e.preventDefault();
      if (W2.dialogOpen) closeDialog();
      setMode4(MODE === "desk" ? "world" : "desk");
      return;
    }
    if (e.key === "p" || e.key === "P") {
      setSpeed(SPEED ? 0 : 1);
      return;
    }
    if (["1", "2", "3", "4"].includes(e.key)) {
      setSpeed(+e.key - 1);
      return;
    }
    if (e.key === "Escape") {
      if (!$2("#event").hidden) $2("#event").hidden = true;
      else if (W2.dialogOpen) closeDialog();
      return;
    }
    if (MODE !== "world") return;
    if (keyMap[e.key]) {
      W2.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = true;
      e.preventDefault();
    }
    if ((e.key === "e" || e.key === "E" || e.key === "Enter" || e.key === " " && G7.S.scene !== "city") && !W2.dialogOpen && $2("#event").hidden) {
      e.preventDefault();
      interact();
    }
    if (G7.S.scene === "city" && !W2.dialogOpen) {
      if (e.key === "g" || e.key === "G" || e.key === "m" || e.key === "M") openGps();
      if (e.key === "+" || e.key === "=") cityZoom(1);
      if (e.key === "-" || e.key === "_") cityZoom(-1);
    }
  });
  addEventListener("keyup", (e) => {
    if (keyMap[e.key]) W2.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false;
  });
  addEventListener("blur", () => W2.keys = {});
  document.querySelectorAll("#pad [data-k]").forEach((b) => {
    const k = b.dataset.k;
    const on = (e) => {
      e.preventDefault();
      W2.keys[k] = true;
    }, off = (e) => {
      e.preventDefault();
      W2.keys[k] = false;
    };
    b.addEventListener("pointerdown", on);
    b.addEventListener("pointerup", off);
    b.addEventListener("pointerleave", off);
    b.addEventListener("pointercancel", off);
  });
  $2("#padAct").onclick = () => interact();
  $2("#world").addEventListener("wheel", (e) => {
    if (G7.S && G7.S.scene === "city") {
      e.preventDefault();
      cityZoom(-e.deltaY);
    }
  }, { passive: false });
  $2("#world").addEventListener("click", (e) => {
    if (!G7.S || G7.S.scene !== "city" || !CITY.miniRect) return;
    const r = $2("#world").getBoundingClientRect(), [x0, y0, w, h2] = CITY.miniRect, x = e.clientX - r.left, y = e.clientY - r.top;
    if (x >= x0 && y >= y0 && x <= x0 + w && y <= y0 + h2) openGps();
  });
  function openGps() {
    const groups = { home: "Home", gym: "Gyms", club: "Gyms", coffee: "Food", restaurant: "Food", office: "Offices", tower: "Contractor offices", agency: "Federal agencies", fedcenter: "Federal agencies", local: "Local government", venue: "Events", hotel: "Events", golf: "Sport", landmark: "Sights", dealer: "Cars" };
    showDialog2({ name: "Where to?", role: "GPS \xB7 press G any time", text: "Pick a destination and follow the gold arrow. The minimap shows every place.", choices: CITY.places.map((p) => ({ label: `${p.name} \xB7 ${groups[p.kind] || ""}`, fn: () => cityTarget(p.id) })) });
  }
  $2("#prompt").onclick = () => interact();
  $2("#btnContinue").hidden = !hasSave();
  $2("#btnSlots").hidden = ![1, 2, 3].some((n) => slotInfo(n));
  showScreen("s-title");
  requestAnimationFrame(titleLoop);
  Object.assign(UI, { openWardrobe: () => openWardrobe(), showQuirk: () => showQuirk(), afterAction: afterAction2, setMode: setMode4, confirmSleep: confirmSleep2, showDialog: showDialog2, openMinigame, toast: toast3, enterScene: (id, sp) => enterScene(id, sp), dialogOpen: () => W2.dialogOpen || !$2("#event").hidden || MG.open, get keys() {
    return W2.keys;
  } });
  var pendingRender = false;
  var lastSoft = 0;
  bus.on((e) => {
    if (e.type === "toast") toast3(e.text, e.kind);
    else if (e.type === "modal") showEvent(e.title, e.text, e.celebrate);
    else if (e.type === "quirk") setTimeout(showQuirk, 400);
    else if (e.type === "changed" && G7.S && !pendingRender) {
      pendingRender = true;
      const running = !paused() && SPEEDS[SPEED] > 0;
      if (!running) queueMicrotask(() => {
        pendingRender = false;
        afterAction2();
      });
      else {
        const wait = Math.max(0, 200 - (performance.now() - lastSoft));
        setTimeout(() => {
          pendingRender = false;
          lastSoft = performance.now();
          renderHUD();
          if (MODE === "desk") renderDesk(true);
          else if (W2.scene && G7.S.scene === "office") refreshScene();
        }, wait);
      }
    }
  });
  window.__game = api_exports;
  window.__ui = { W: W2, CITY, enterScene, afterAction: afterAction2, unreachablePlaces, useCity, cityLoading, weatherFor };
  loadWorldData();
})();
