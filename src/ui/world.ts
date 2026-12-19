// @ts-nocheck
// GovCon Tycoon: world mode. Pre-rendered isometric scenes (Blender) with depth-sorted
// prop sprites and tinted character sprites walking in world metres.
import * as A from '../api';
import { qgName, playPractice } from './quickgames';
import { UI } from './hooks';
import { drawChar, preload, walkFrame, rbOf } from './sprites';
import { RB_DRESS } from '../config/rboutfits';
import { sfx, audioTick, footstep } from './audio';
import { drawWeather, weatherLabel } from './weather';
import { walkTo, initOfficeLife, tickOfficeLife, drawActivity, dirOf, pickQuip, wantsWord } from './officelife';
import { CITY as C, loadCity, enterCity, restaurantMenu, updateCity, drawCity, tickCity, cityInteract, drawCityLights, city3dOn, hide3d, cityKeysHint, drawCityMap, use3d } from './city';
import { interior3d, showRoom3d } from './interior3d';
const { G, gameDate, isWeekend, FIRST, LAST, PRIMES, LOOK, WORKSTREAMS, BUYERS, AGENCIES, genCandidate, titleOf, clamp, hash01 } = A;
const doAction = (n, arg) => { const r = A.doAction(n, arg); UI.afterAction(); return r; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const toast = (t, k) => A.toast(t, k);
const setMode = (m) => UI.setMode(m);
const confirmSleep = () => UI.confirmSleep();
const showDialog = (d) => UI.showDialog(d);

// build mode hooks (src/ui/build.ts fills these in)
export const BUILD: any = { on: false, hide: null, draw: () => {} };
export const W: any = { scene: null, def: null, keys: {}, t: 0, dir: 'se', moving: false, walkT: 0, running: false, last: 0, near: null, dialogOpen: false, fade: 0, data: null, imgs: new Map(), ready: false };
const SCENE_ROOT = 'assets/scenes/';

// ---------- assets ----------
export function loadWorldData() {
  if (W.data) return Promise.resolve(W.data);
  return Promise.all([fetch(SCENE_ROOT + 'scenes.json').then(r => r.json()), fetch('assets/catalog/catalog.json').then(r => r.json()), loadCity()]).then(([d, cat]) => { W.data = d; W.cat = cat; W.ready = true; return d; });
}
function img(name) {
  if (!name) return new Image(); let i = W.imgs.get(name);
  if (!i) { i = new Image(); i.src = SCENE_ROOT + name + '.webp'; W.imgs.set(name, i); }
  return i;
}
// The furniture catalog spans a few big atlas pages; each sprite says which page it is on (i).
const CAT_IMGS: HTMLImageElement[] = [];
export function catPages() { let n = 1; for (const k in W.cat || {}) n = Math.max(n, (W.cat[k].i || 0) + 1); return n; }
export function catImg(i = 0) {
  let im = CAT_IMGS[i];
  if (!im) { im = CAT_IMGS[i] = new Image(); im.src = `assets/catalog/catalog__atlas${i}.webp`; }
  return im;
}
const catOk = (i) => { const im = catImg(i); return im.complete && im.naturalWidth ? im : null; };
function preloadScene(d) { if (d.layout) for (let i = 0; i < catPages(); i++) catImg(i); img(d.img); img(d.atlas); if (d.keep) { img(d.bare); img(d.shadows); } }

// ---------- helpers ----------
const hashStr = hash01;
export function randomNameSeed(n) { return FIRST[Math.floor(hashStr(n) * FIRST.length)] + ' ' + LAST[Math.floor(hashStr(n + 0.5) * LAST.length)]; }
export function randomLookSeed(n) { let k = 0; return A.makeLook(() => hashStr(n + (k++) * 7.31)); }
const weekend = () => isWeekend(G.S.day);
function todaysOffice() { return BUYERS[(G.S.day * 7) % BUYERS.length]; }
const agencyName = (b) => (AGENCIES.find(a => a.id === b.agency) || {}).name || b.agency;

// ---------- scene logic: which props do what, and who is standing where ----------
const workout = { label: 'Treadmill and workout', fn: () => UI.openGym('gym', 'tread') };
const LOGIC = {
  apartment: (d) => ({
    acts: { bed: { label: 'Sleep until morning', fn: () => confirmSleep() }, desk: { label: 'Open your laptop', fn: () => setMode('desk') }, chair: { label: 'Open your laptop', fn: () => setMode('desk') }, shelf: { label: 'Change clothes', fn: () => (UI as any).openWardrobe() } },
    npcs: homeFolks(d),
  }),
  gym: (d) => {
    const npcs = [{ name: 'Coach Dre', role: 'Trainer', spot: 'coach', look: { skin: '#5e3a24', hair: 'Buzz', hairColor: '#1c1a19', outfit: 'Polo', outfitColor: '#6b2d3a' },
      talk: () => ({ text: pick(['Energy is a muscle. Train it every day and your ceiling keeps rising. Skip two days and it starts to slip.', 'Founders who skip the gym burn out by year two. Do not be that founder.', 'Consistency beats intensity. Show up tomorrow.']) }) }];
    // members on the treadmills: packed before and after work, a couple at lunch
    { const h = G.S.hour, n = h < 5.5 || h >= 22 ? 0 : (h < 9 || (h >= 17 && h < 20)) ? 3 : (h >= 11.5 && h < 13.5) ? 2 : 1;
      ['tm1', 'tm3', 'tm0', 'tm2'].slice(0, n).forEach((id, k) => { const t = (d.props || []).find(p => p.id === id); if (!t) return; const sd = G.S.day * 11 + k * 5 + 3;
        npcs.push({ name: randomNameSeed(sd), role: 'Member', at: { x: t.x + 0.3, y: t.y - 0.1 }, face: 'nw', treadmill: true, tm: { x: t.x, y: (t.foot ? (t.foot[1] + t.foot[3]) / 2 : t.y) }, look: randomLookSeed(sd), talk: () => ({ text: pick(['Can not talk, interval set.', 'Mile four. Ask me after.', 'Morning. Big pitch today?']) }) }); }); }
    if (G.S.day % 3 === 0) npcs.push({ name: randomNameSeed(G.S.day * 5), role: 'VP of Growth, ' + PRIMES[G.S.day % PRIMES.length], spot: 'npc', look: randomLookSeed(G.S.day),
      talk: () => ({ text: 'You run a small business? We always need small business partners for our subcontracting goals. Let us talk.', choices: [{ label: 'Pitch your company', fn: () => doAction('network') }] }) });
    return { acts: { tm0: workout, tm1: workout, tm2: workout, tm3: workout, rack: { label: 'Squat rack', fn: () => UI.showDialog({ name: 'Squat rack', role: 'Free weights', text: 'A workout is three exercises. Each one is a quick timing game, and your form decides how much fitness you earn.', choices: [{ label: 'Start with squats', fn: () => UI.openGym('gym', 'squat') }, { label: 'Start with deadlifts', fn: () => UI.openGym('gym', 'dead') }, { label: 'Pick exercises', fn: () => UI.openGym('gym') }, { label: 'Power lift challenge (30 min)', fn: () => UI.openMinigame('lift') }] }) }, bench: { label: 'Bench press', fn: () => UI.openGym('gym', 'bench') } }, npcs };
  },
  restaurant: (d) => {
    const S = G.S, h = S.hour, nm = (S as any).restName || 'the restaurant';
    const host = () => { const m = restaurantMenu(); return { text: m.text || `Welcome to ${nm}. Table for one, or are you meeting someone?`, choices: m.choices }; };
    const npcs: any[] = [
      { name: randomNameSeed(S.day * 3 + 101), role: 'Host', spot: 'host', r: 1.6, look: { ...randomLookSeed(S.day * 3 + 101), outfit: 'Suit', outfitColor: '#1d1f24' }, talk: host },
      { name: randomNameSeed(S.day * 3 + 103), role: 'Bartender', spot: 'bartender', r: 1.9, look: { ...randomLookSeed(S.day * 3 + 103), outfit: 'Polo', outfitColor: '#2b2b2b' },
        talk: () => ({ text: pick(['Half the deals in this town get closed on these stools.', 'You look like you just lost a recompete. First one is on the house. Kidding.', 'A program manager left a capture plan on that stool last week. I shredded it. Professionally.']), choices: [] }) },
      { name: randomNameSeed(S.day * 3 + 107), role: 'Server', spot: 'waiter', look: { ...randomLookSeed(S.day * 3 + 107), outfit: 'Polo', outfitColor: '#1d1f24' }, talk: () => ({ text: 'The host will seat you. The crab cakes are the move today.', choices: [] }) },
    ];
    // your friend from tonight's drinks plan waits in the back booth
    { const dk = A.drinksToday(); if (dk && dk.st === 'yes' && (S as any).restAt === A.DRINKS_PLACE.id && h >= 18.5 && h < 22 && d.spots?.b2a) { const sd = 7771 + dk.f.length;
      npcs.push({ name: dk.f, role: 'Your friend', spot: 'b2a', sit: true, look: randomLookSeed(sd), talk: () => { const m = restaurantMenu(); return { text: `"There you are! I already ordered you something."`, choices: m.choices }; } }); } }
    // a partner executive you know is lunching alone today and waves you over
    if (h >= 11.5 && h < 14 && d.spots?.d1a) { const ok = A.PRIME_PROFILES.filter(x => A.prel(x.co) >= 10 && (S as any).partners?.[x.co]?.touch !== S.day);
      const x = ok.length ? ok[S.day % ok.length] : null;
      if (x) npcs.push({ name: x.exec, role: x.co, spot: 'd1a', sit: true, look: randomLookSeed(9001 + x.co.length * 31), talk: () => ({ text: `"Pull up a chair. I was going to call you this week anyway."`, choices: [{ label: `Lunch with ${x.exec} ($138.60)`, fn: () => { const r = A.doAction('partner', x.co + '|lunch'); if (r) toast(r); UI.afterAction(); } }] }) }); }
    // diners: packed at lunch and dinner, a few in between
    const rush = (h >= 11.5 && h < 14) || (h >= 18 && h < 21), n = rush ? 13 : h >= 21 ? 4 : 3;
    const seats = ['d0a', 'd0b', ...(npcs.some(n => n.spot === 'd1a') ? [] : ['d1c', 'd1d']), 'b0a', 'b0b', 'd2a', 'd2d', 'd3a', 'd3b', ...(npcs.some(n => n.spot === 'b2a') ? [] : ['b2a', 'b2b']), 'd3c', 'b1a', 'd2b', 'd0c'];
    const LINES = ['They moved the award date again. Third time.', 'If this recompete goes sideways I am moving to Montana.', 'Our CO actually answered an email in under a day. Write that down.', 'Do not order the fish on a Monday. Trust me.', 'We are teaming with them on the Navy bid. Do not tell anyone.', 'My kid thinks I sell "clearances". Close enough.'];
    seats.slice(0, n).forEach((sp, k) => { if (!d.spots[sp]) return; const sd = S.day * 13 + k * 7 + 41;
      npcs.push({ name: randomNameSeed(sd), role: k % 3 ? 'Diner' : 'Program manager', spot: sp, sit: true, look: randomLookSeed(sd), talk: () => ({ text: LINES[(S.day + k) % LINES.length], choices: [] }) }); });
    return { acts: { bar: { label: 'Sit at the bar', fn: () => UI.showDialog({ name: 'Bar', role: nm, text: 'The bartender slides a menu over. Eat here, or find a table with the host.', choices: [{ label: 'Eat at the bar ($18.75)', fn: () => { A.doAction('eat'); UI.afterAction(); } }] }) }, host: { label: 'Talk to the host', fn: () => { const m = host(); UI.showDialog({ name: 'Host', role: nm, text: m.text, choices: m.choices }); } } }, npcs };
  },
  ballroom: (d) => {
    const S = G.S as any, h = S.hour, nm = S.ballName || 'the hotel', on = !!S.ballOn && h >= 17 && h < 22, done = S.mixDay === S.day;
    const go = (a: string, arg?: string) => { const r = A.doAction(a, arg); if (r) toast(r); UI.afterAction(); };
    const execs = A.PRIME_PROFILES.filter(x => A.prel(x.co) >= 30).slice(0, 2);
    const conf = !!S.ballConf && h >= 9 && h < 16, confDone = S.confDay === S.day;
    const checkin = () => conf
      ? { text: confDone ? 'You have your badge. The next panel starts on the hour.' : 'Welcome to the Federal IT Summit. Panels all day on stage, buyers in the room. Passes are $395.',
          choices: confDone ? [] : [{ label: 'Buy a pass and attend the panels ($395)', fn: () => go('conference') }] }
      : on
      ? { text: done ? 'You are already checked in. Go find somebody you have not met.' : 'Welcome to networking night. Name tag, drink ticket, and a room full of capture managers. Tickets are $45.',
          choices: done ? [] : [{ label: 'Check in and work the room ($45)', fn: () => go('mixer') }] }
      : { text: S.ballConf === false && /Wed/.test(S.ballNights || '') ? `The ballroom is between events. Conferences run Tuesdays and Thursdays, 9 to 4, and networking nights are Wednesdays, 5 to 10 PM.` : `The room is between events. Networking nights here are ${S.ballNights || 'Wednesdays'}, 5 to 10 PM.`, choices: [] };
    // your own holiday party: the room is full of your people
    if (S.ballParty && A.partyTonight()) {
      const co = S.player.company, staff = G.S.employees.filter((e: any) => !e.cof).slice(0, 18);
      const spots = Object.keys(d.spots || {}).filter(k => /^m\d[abc]$/.test(k));
      const TABLES: [number, number][] = [[3.0, 3.0], [6.0, 2.6], [9.0, 3.2], [4.2, 6.0], [7.4, 5.8], [10.6, 6.2], [3.0, 8.6], [11.6, 8.8]];
      const toasted = !!S.hparty?.toast;
      const PL = ['Is this an open bar? Like, actually open?', 'I wore the sweater. Nobody told me it was not an ugly sweater party.', 'My plus-one is asking what we do. I said "federal." They stopped asking.', 'Best party we have had. Also the only one, but still.', 'Thank you for this. Really.', 'Do not let anyone near the karaoke machine until after the toast.', 'I am taking a photo of the dessert table for my mom.'];
      const toast_ = () => { const t = A.partyToast(); if (t) { toast(t); A.gainXP?.('lead', 10); } UI.afterAction(); };
      const npcs: any[] = [{ name: randomNameSeed(S.day * 5 + 201), role: 'Event captain', spot: 'checkin', r: 1.8, look: { ...randomLookSeed(S.day * 5 + 201), outfit: 'Suit', outfitColor: '#22345a' },
        talk: () => ({ text: toasted ? 'The room loved the toast. Dessert is out at nine.' : `Welcome to the ${co} holiday party. Everything is set. The microphone on stage is yours whenever you are ready.`, choices: toasted ? [] : [{ label: 'Give the toast', fn: toast_ }] }) },
        { name: randomNameSeed(S.day * 5 + 203), role: 'Bartender', spot: 'bartender', r: 1.9, look: { ...randomLookSeed(S.day * 5 + 203), outfit: 'Polo', outfitColor: '#2b2b2b' },
          talk: () => ({ text: pick(['Your company drinks a lot of seltzer. I respect it.', 'Someone ordered a "contract mod". I made them a mocktail.', 'The eggnog is spiked. The other eggnog is not. Good luck.']), choices: [] }) }];
      staff.forEach((e: any, k: number) => { const sp = spots[k]; if (!sp) return; const tb = TABLES[+sp[1]];
        npcs.push({ name: e.name, role: A.titleOf(e), spot: sp, look: e.look || randomLookSeed(k + 7), act: k % 3 === 0 ? 'coffee' : 'talk', faceTo: tb,
          talk: () => ({ text: PL[(S.day + k) % PL.length], choices: toasted ? [] : [{ label: 'Head to the stage and give the toast', fn: toast_ }] }) }); });
      return { acts: { checkin: { label: 'Event captain', fn: () => { const m = npcs[0].talk(); UI.showDialog({ name: npcs[0].name, role: 'Event captain', text: m.text, choices: m.choices }); } },
        bar: { label: 'Bar', fn: () => UI.showDialog({ name: 'Bar', role: nm, text: 'Open bar tonight. Your company is paying, so maybe pace yourself.', choices: [] }) } }, npcs };
    }
    const npcs: any[] = [
      { name: randomNameSeed(S.day * 5 + 201), role: on || conf ? 'Check-in' : 'Event staff', spot: 'checkin', r: 1.8, look: { ...randomLookSeed(S.day * 5 + 201), outfit: 'Suit', outfitColor: '#22345a' }, talk: checkin },
    ];
    if (on || conf) {
      npcs.push({ name: randomNameSeed(S.day * 5 + 203), role: 'Bartender', spot: 'bartender', r: 1.9, look: { ...randomLookSeed(S.day * 5 + 203), outfit: 'Polo', outfitColor: '#2b2b2b' },
        talk: () => ({ text: pick(['Drink tickets only. The shrimp went in eleven minutes, a new record.', 'Everyone here says they are "pursuing" something. Nobody says what.', 'Club soda with lime is the networking drink. Trust me.']), choices: [] }) });
      if (conf || h < 19) npcs.push({ name: randomNameSeed(S.day * 5 + 207), role: conf ? 'Panelist' : 'Speaker', spot: 'speaker', look: { ...randomLookSeed(S.day * 5 + 207), outfit: 'Suit', outfitColor: '#1d1f24' },
        talk: () => ({ text: 'Thanks for coming out. The fiscal year is young and the forecasts are optimistic. As always.', choices: [] }) });
      const PRIMES = A.PRIME_PROFILES.map(x => x.co), ROLES = ['Capture manager', 'BD director', 'Program manager', 'Recruiter', 'Small business liaison', 'Proposal manager', 'Solutions architect'];
      const LINES = ['We are looking for a small business with real past performance. Not slides. Real.', 'Who are you with? Oh, I have heard good things. Or I have heard things.', 'Our teaming agreements take nine weeks. Legal is a lifestyle.', 'The Army keeps saying the RFP drops next month. It has been next month since June.', 'I collect name tags. This is my forty-first event this year.', 'If you have cleared people, I want to talk to you. Everyone wants to talk to you.', 'We just lost a recompete by four dollars an hour. Four.'];
      const spots = Object.keys(d.spots || {}).filter(k => /^m\d[abc]$/.test(k));
      const TABLES: [number, number][] = [[3.0, 3.0], [6.0, 2.6], [9.0, 3.2], [4.2, 6.0], [7.4, 5.8], [10.6, 6.2], [3.0, 8.6], [11.6, 8.8]];
      spots.slice(0, 18).forEach((sp, k) => { if ((k * 7 + S.day) % 4 === 3) return; const sd = S.day * 17 + k * 5 + 61, co = PRIMES[(sd >> 2) % PRIMES.length];
        const ti = +sp[1], tb = TABLES[ti];
        npcs.push({ name: randomNameSeed(sd), role: `${ROLES[k % ROLES.length]}, ${co}`, spot: sp, look: randomLookSeed(sd), act: (sd >> 1) % 3 === 0 ? 'coffee' : 'talk', faceTo: tb,
          talk: () => ({ text: LINES[(S.day + k) % LINES.length], choices: conf ? (confDone ? [] : [{ label: 'Get a pass for the panels ($395)', fn: () => go('conference') }]) : done ? [] : [{ label: 'Check in to work the room ($45)', fn: () => go('mixer') }] }) }); });
    } else {
      // between events: a crew setting up tables
      [['m2a', 'Setting up tables.'], ['m6b', 'Somebody booked this room for a "synergy summit". Pray for us.']].forEach(([sp, t], k) => { const sd = S.day * 23 + k * 3 + 9;
        npcs.push({ name: randomNameSeed(sd), role: 'Banquet staff', spot: sp, look: { ...randomLookSeed(sd), outfit: 'Polo', outfitColor: '#1d1f24' }, talk: () => ({ text: t, choices: [] }) }); });
    }
    // partners you know well turn up on networking nights, and at the Wharf for dinner most evenings
    if (on || (h >= 17 && h < 22 && /Tues/.test(S.ballNights || ''))) {
      execs.forEach((x, k) => { const sp = ['m1c', 'm5c'][k]; if (!d.spots?.[sp]) return; const sd = S.day * 19 + k * 11 + 3;
        npcs.push({ name: x.exec, role: x.co, spot: sp, look: randomLookSeed(sd), act: 'talk',
          talk: () => ({ text: `Good to see a familiar face. Let us get out of here and talk properly sometime.`, choices: [{ label: `Dinner with ${x.exec} ($312.40)`, fn: () => go('partner', x.co + '|dinner') }] }) }); });
    }
    return { acts: { checkin: { label: 'Check-in desk', fn: () => { const m = checkin(); UI.showDialog({ name: 'Check-in', role: nm, text: m.text, choices: m.choices }); } },
      bar: { label: 'Bar', fn: () => UI.showDialog({ name: 'Bar', role: nm, text: on ? 'Drink tickets only tonight.' : 'The bar is closed until the next event.', choices: [] }) } }, npcs };
  },
  tower_lobby: (d) => {
    const S = G.S as any, nm = S.towerName || 'the tower', ten: string[] = S.towerTenants || [];
    const go = (a: string, arg?: string) => { const r = A.doAction(a, arg); if (r) toast(r); UI.afterAction(); };
    const dir = () => UI.showDialog({ name: 'Lobby directory', role: nm, text: 'Tenants, by floor. The front desk only sends you up if someone expects you.',
      choices: ten.map((t, i) => ({ label: `Floor ${4 + i * 3}: ${t}${A.hasInvite(t) ? '  ·  you are invited' : ''}`, fn: () => up(t) })) });
    const up = (t: string) => A.hasInvite(t)
      ? UI.showDialog({ name: 'Front desk', role: nm, text: `${t}? Yes, you are on the list. Here is your elevator pass. Take bank B up.`, choices: [{ label: `Go up and talk teaming with ${t}`, fn: () => go('teaming', t) }] })
      : UI.showDialog({ name: 'Front desk', role: nm, text: `I don't have you on the list for ${t}. If you meet their people at a networking night or the coffee shop, they can invite you up.`, choices: [] });
    const invited = ten.filter(t => A.hasInvite(t));
    const npcs: any[] = [
      { name: randomNameSeed(S.day * 7 + 301), role: 'Front desk', spot: 'frontdesk', r: 1.9, look: { ...randomLookSeed(S.day * 7 + 301), outfit: 'Suit', outfitColor: '#2a2f38' },
        talk: () => ({ text: invited.length ? `Welcome to ${nm}. I have you on the list for ${invited.join(' and ')}.` : `Welcome to ${nm}. Who are you here to see?`,
          choices: [...invited.map(t => ({ label: `Go up to ${t}`, fn: () => up(t) })), { label: 'Check the directory', fn: dir }] }) },
      { name: randomNameSeed(S.day * 7 + 303), role: 'Building security', spot: 'guard', look: { ...randomLookSeed(S.day * 7 + 303), outfit: 'Suit', outfitColor: '#1d1f24' },
        talk: () => ({ text: pick(['Badge on the reader, please. Visitors check in at the front desk.', 'If the gate beeps twice, that is the gate, not you.', 'Fourth floor ordered forty pizzas for a proposal push. Again.']), choices: [] }) },
    ];
    const h = S.hour, busy = (h >= 8 && h < 10) || (h >= 12 && h < 13.5) || (h >= 16.5 && h < 18);
    const LINES = ['Waiting on my escort. Twenty minutes so far.', 'Our orals are on nine. Wish me luck.', 'I am here for a teaming meeting. Or a interview. Possibly both.', 'They changed the parking validation again.', 'Courier. Signature required. Nobody ever signs.'];
    ['w1', 'w2', 'w3', 'w4', 'w5'].slice(0, busy ? 5 : 2).forEach((sp, k) => { if (!d.spots?.[sp]) return; const sd = S.day * 11 + k * 7 + 17;
      npcs.push({ name: randomNameSeed(sd), role: k < 2 ? 'Visitor' : 'Tenant', spot: sp, look: randomLookSeed(sd), act: k === 1 || k === 3 ? 'phone' : '', talk: () => ({ text: LINES[(S.day + k) % LINES.length], choices: [] }) }); });
    return { acts: { directory: { label: 'Lobby directory', fn: dir }, desk: { label: 'Front desk', fn: () => npcs[0].talk && UI.showDialog({ name: 'Front desk', role: nm, ...npcs[0].talk() }) },
      elev: { label: 'Elevators', fn: () => invited.length ? up(invited[0]) : UI.showDialog({ name: 'Elevators', role: nm, text: 'The elevators need a pass from the front desk.', choices: [{ label: 'Check the directory', fn: dir }] }) } }, npcs };
  },
  coffee: (d) => {
    const npcs = [
      { name: 'Mo', role: 'Barista', spot: 'barista', r: 1.9, look: { skin: '#d39b72', hair: 'Bun', hairColor: '#4a2f1d', outfit: 'Polo', outfitColor: '#2f5d50' },
        talk: () => ({ text: 'The usual? Half the Beltway runs on our cold brew.', choices: [{ label: 'Buy a coffee ($6)', fn: () => doAction('coffee') }] }) },
      { name: randomNameSeed(G.S.day + 1), role: 'Industry BD lead', spot: 'npc', sit: true, look: randomLookSeed(G.S.day + 1),
        talk: () => ({ text: 'Half of this coffee shop is cleared and the other half is trying to be. Who are you with?', choices: [{ label: 'Network', fn: () => doAction('network') }] }) },
    ];
    // regulars: busy before work and at lunch, a few stragglers otherwise
    const h = G.S.hour, busy = (h >= 7 && h < 10) || (h >= 11.5 && h < 14), seats = ['c2', 'c5', 'c4'].map(id => (d.props || []).find(p => p.id === id)).filter(Boolean);
    const LINES = ['Do not tell anyone, but the RFP slipped again.', 'Third coffee today. Orals at two.', 'My clearance came through last week. Finally.', 'Our recompete is next spring. Nobody is sleeping.', 'I hear the Navy is moving everything to the cloud. Again.'];
    seats.slice(0, h < 6 || h >= 20 ? 0 : busy ? 3 : 1).forEach((c, k) => { const sd = G.S.day * 7 + k * 3 + 11;
      npcs.push({ name: randomNameSeed(sd), role: 'Regular', at: { x: c.x, y: c.y }, sit: true, look: randomLookSeed(sd), talk: () => ({ text: LINES[(G.S.day + k) % LINES.length], choices: [] }) }); });
    // a short line at the counter during the rushes
    if (busy) ['Large oat latte, please.', 'Can I get that to go? I have a debrief at nine.'].forEach((line, k) => { const sd = G.S.day * 5 + k * 13 + 29;
      npcs.push({ name: randomNameSeed(sd), role: 'In line', at: { x: 3.0 + k * 0.15, y: 4.35 - k * 0.7, aim: [3.0, 5.3] }, face: dirOf(0, 1), look: randomLookSeed(sd), talk: () => ({ text: line, choices: [] }) }); });
    if (G.S.day % 2 === 1) npcs.push({ name: randomNameSeed(G.S.day + 2), role: 'Job seeker', spot: 'seeker', sit: true, look: randomLookSeed(G.S.day + 2),
      talk: () => ({ text: 'I am looking for my next role. Are you hiring?', choices: [{ label: 'Take their resume', fn: () => {
        if (G.S.candidates.some(c => c.name === randomNameSeed(G.S.day + 2))) { toast('You already have their resume.'); return; }
        const c = genCandidate(); c.name = randomNameSeed(G.S.day + 2); c.look = randomLookSeed(G.S.day + 2); c.met = true; c.known = true; G.S.candidates.unshift(c);
        toast(`${c.name} is under People you have met in Hiring`); UI.afterAction(); } }] }) });
    return { acts: {}, npcs };
  },
  agency: (d) => {
    const b = todaysOffice(), closed = weekend(), S = G.S as any;
    const badged = () => S.badgeDay === S.day;
    const getBadge = () => { if (badged()) return; S.badgeDay = S.day; toast(`Visitor badge issued: ${G.S.player.name}, ${b.short}. Escort not required.`); UI.afterAction(); };
    const needBadge = (fn: () => void) => () => { if (!badged()) { UI.showDialog({ name: 'Officer Hale', role: 'Federal Protective Service', text: 'Hold up. Nobody goes past the desk without a visitor badge. ID, please.', choices: [{ label: 'Show your ID and get a badge', fn: () => { getBadge(); fn(); } }] }); return; } fn(); };
    const npcs = [{ name: 'Officer Hale', role: 'Federal Protective Service', spot: 'guard', look: { skin: '#b07650', hair: 'Buzz', hairColor: '#1c1a19', outfit: 'Suit', outfitColor: '#20242c' },
      talk: () => closed ? { text: 'Building is closed on weekends. Come back Monday.' }
        : badged() ? { text: `You are all set. ${b.short} is hosting today's industry day. Main hall, straight ahead. Badge stays visible, please.` }
        : { text: `Morning. Visitors check in here. ${b.short} is hosting today's industry day.`, choices: [{ label: 'Show your ID and get a visitor badge', fn: getBadge }] } }];
    if (!closed) npcs.push({ name: randomNameSeed(G.S.day * 3), role: `Contracting Officer, ${b.short}`, spot: 'co', look: randomLookSeed(G.S.day * 3),
      talk: () => ({ text: `I can't talk about active solicitations. What I can tell you is what ${b.name} at ${agencyName(b)} cares about. Read our forecast and come to industry days. Our relationship today: ${Math.round(A.rel(b.id))}/100.`,
        choices: [{ label: 'Ask about their priorities', fn: needBadge(() => doAction('research', b.id)) }] }) });
    // industry day in session: a speaker at the podium and contractors in the chairs
    if (!closed && G.S.hour >= 9 && G.S.hour < 15 && d) {
      const pod = d.spots.podium; if (pod) npcs.push({ name: randomNameSeed(G.S.day * 9 + 1), role: `Program Manager, ${b.short}`, at: { x: pod.x, y: pod.y - 0.5 }, face: 'sw', look: randomLookSeed(G.S.day * 9 + 1),
        talk: () => ({ text: 'Slides will be posted to SAM. Questions in writing, please, by the deadline.' }) });
      let k = 0;
      for (const r of (d.props || []).filter(p => p.kind === 'chair_row')) for (let i = 0; i < 5; i++) {
        const sd = G.S.day * 31 + (k++) * 7; if (hashStr(sd) > 0.45) continue;
        npcs.push({ name: randomNameSeed(sd), role: 'Contractor', at: { x: r.foot[0] + 0.26 + i * 0.53, y: (r.foot[1] + r.foot[3]) / 2 }, sit: true, face: 'ne', look: randomLookSeed(sd),
          talk: () => ({ text: pick(['Do you know if this one is a set-aside?', 'We are teaming with a large prime on this. You?', 'Here for the free coffee and the attendee list.', 'This is the third industry day for the same requirement.']) }) });
      }
    }
    return {
      acts: closed ? {} : { podium: { label: `Attend ${b.short} industry day (3h)`, fn: () => { if (G.S.hour < 9 || G.S.hour > 15) { toast('Industry days run 9 AM to 3 PM.', 'bad'); return; } needBadge(() => doAction('industryDay', b.id))(); } },
        security: { label: badged() ? 'Security desk' : 'Check in at security', fn: () => badged() ? toast('You already have today\'s visitor badge.') : getBadge() } },
      npcs,
    };
  },
  office: (d) => {
    const seats = d.spots.seats || [];
    const day = gameDate(G.S.day).getDay();
    const present = officeHere();
    // Assigned people sit at their own desk or office; everyone else takes a free seat.
    const byKey = new Map(seats.filter(st => st.key).map(st => [st.key, st])), taken = new Set(), mine = new Map();
    for (const e of present) { const k = A.seatOf(e.id); if (k && byKey.has(k)) { mine.set(e.id, byKey.get(k)); taken.add(k); } }
    const free = seats.filter(st => !taken.has(st.key) && !(st.key && A.seatHolder(st.key))); let fi = 0;
    const placed = present.slice(0, seats.length + 6).map(e => [e, mine.get(e.id) || free[fi++] || null]);
    const npcs = placed.map(([e, st]) => ({ emp: e.id, fn: e.fn, name: e.name, role: titleOf(e), office: true, seat: st, at: st || d.spots.spawn, sit: !!st, look: dressFor(e.look, e.id), talk: () => empDialog(e) }));
    const guest = visitorNpc(d); if (guest) npcs.push(guest);
    return { acts: { mydesk: { label: 'Sit at your desk', fn: () => setMode('desk') }, mychair: { label: 'Sit at your desk', fn: () => setMode('desk') }, bar: { label: 'Grab a coffee ($6)', fn: () => doAction('coffee') } }, npcs };
  },
  street: () => {
    const npcs = [];
    for (let i = 0; i < 6; i++) {
      const sd = G.S.day * 10 + i, far = i % 2 === 1;
      npcs.push({ name: randomNameSeed(sd), role: 'Commuter', at: { x: 2 + hashStr(sd) * 30, y: far ? 1.6 + hashStr(sd + 4) * 1.6 : 9.6 + hashStr(sd + 4) * 1.4 }, look: randomLookSeed(sd), wander: true, vx: (hashStr(sd + 3) < 0.5 ? -1 : 1) * (0.7 + hashStr(sd + 5) * 0.6),
        talk: () => ({ text: pick(['Is it just me, or is every building around here a contractor?', 'Did you see the new forecast? Everyone is chasing the same cyber recompete.', 'I am on my way to an orals presentation. Wish me luck.', 'Continuing resolution again. Nobody is awarding anything until spring.']) }) });
    }
    return { acts: {}, npcs };
  },
};
function empDialog(e) {
  // if they have something waiting on you (raise ask, rival offer, feud), that is what they bring up
  const iss = A.openIssues().find(i => { const d = i.data || {}; return d.eid === e.id || d.a === e.id || d.b === e.id; });
  if (iss) return { text: `${iss.title}\n\n${iss.text}`, choices: [...iss.options.map((o, k) => ({ label: o.label, fn: () => { const r = A.resolveIssue(iss.id, k); if (r) A.toast(r, 'bad'); } }))] };
  const mood = e.morale > 75 ? 'happy' : e.morale > 50 ? 'steady' : e.morale > 30 ? 'frustrated' : 'about to quit';
  const lines = {
    happy: ['Honestly, best job I have had. The team is great.', 'Things are moving. I like that you are building something real.', 'I told my old boss about this place. He asked if we are hiring.', 'The customer said thank you today. Out loud. In a meeting.', 'I actually look forward to Mondays now. Do not tell anyone.'],
    steady: ['Busy week, but it is fine.', 'Could use a little more direction on priorities, but I am good.', 'Heads down on deliverables. Nothing exciting, nothing on fire.', 'If you have a minute later, I have ideas about the next recompete.', 'Coffee machine is making that noise again, but otherwise all good.'],
    frustrated: ['I feel like I am on the bench more than I am working.', 'I was promised a hybrid schedule, and it is not working for me.', 'I have asked about my promotion twice now.', 'Too many meetings, not enough doing.', 'Some days I am not sure anyone reads my status reports.'],
    'about to quit': ['Can we talk? I have been getting a lot of recruiter calls.', 'I am not sure this is working out.', 'I updated my LinkedIn. Just, you know, keeping it current.', 'Do we have a counteroffer policy? Asking hypothetically.', 'I need a real conversation about my future here.'],
  };
  const asg = e.assign.startsWith('c:') ? (G.S.contracts.find(c => 'c:' + c.id === e.assign) || {}).title : WORKSTREAMS[e.assign]?.name;
  // their personality colors what they say
  const tr = A.traitOf(e), TL = {
    teamPlayer: ['I organized a lunch for the team on Thursday. You should come.', 'Whatever the team needs, I am in.'],
    ambitious: ['I have been thinking about where I want to be in two years. Hint: your office.', 'Any chance I can lead the next proposal?'],
    gossip: ['Did you hear who is feuding in accounting? Never mind. You will hear.', 'I am not saying anything. But I am saying something.'],
    loner: ['Headphones on means I am in the zone.', 'Mm-hm.'],
    hothead: ['If one more person schedules a 4:30 PM meeting, I swear...', 'I am calm. I am very calm.'],
    mentor: ['I have been helping the new folks get up to speed. They are good.', 'Remember to take a real lunch break sometimes.'],
    perfectionist: ['I rewrote the status report. Twice. It needed it.', 'Someone used Comic Sans in a deliverable. I handled it.'],
  }[tr] || [];
  // what is going on in their career comes first when it is on their mind
  const newbie = e.hiredDay != null && G.S.day - e.hiredDay <= 7 && !e.cof;
  const NEW = newbie ? (e.welcomed ? ['Thanks again for showing me around. I know where the good coffee is now.', 'Still learning everyone\'s names. Getting there.'] : ['First week! Still figuring out where everything is.', 'Is there a trick to the printer, or does it just hate everyone?', 'Everyone has been nice. I have about forty logins to set up.']) : [];
  const CAR = NEW.length ? NEW : e.passed ? ['I have been doing the next level\'s job for months. Is a promotion coming, or should I stop waiting?', 'Honestly? I feel passed over. I do more than my title says.'] : e.ready != null ? ['I think I have outgrown my role. Can we talk about what is next for me?', 'I have been taking on more. I would love a title that matches.'] : e.eotmD != null && G.S.day - e.eotmD < 30 ? ['Employee of the month! My mom framed the email.', 'Thanks again for the shout-out. It meant a lot.'] : e.annMiss != null && G.S.day - e.annMiss < 30 ? ['My work anniversary was last week. Nobody said anything. It is fine. It is fine.', 'Another year here. Quietly. Very quietly.'] : e.annD != null && G.S.day - e.annD < 21 ? ['Thanks for remembering my anniversary. Hard to believe it has been that long.', 'Another year down. Still like it here, which says something.'] : e.mentor ? [`${(G.S.employees.find(o => o.id === e.mentor) || {}).name?.split(' ')[0] || 'My mentor'} has been teaching me a ton. Thanks for setting that up.`] : [];
  const ak = A.aspirationOf(e), aok = A.ASPIRATIONS[ak].met(e), ASP = {
    lead: aok ? ['Having my own team is everything I hoped. Also exhausting.', 'My people are good. I am mostly in the way, which is the job.'] : ['Someday I would like to run a team. Just putting that out there.', 'If we ever need a lead on something, I am raising my hand.'],
    vp: aok ? ['The VP title still feels weird on my badge. Good weird.'] : ['Five-year plan? VP. Ten-year plan? Bigger office.', 'What does it take to make VP here? Asking for me.'],
    expert: aok ? ['People come to me when it breaks now. I love that.'] : ['I want to be the person everyone asks. Still a ways to go.', 'Any budget for a certification? I want to get sharper.'],
    cleared: aok ? ['Having a clearance opened so many doors. Thank you.'] : ['Any chance you could sponsor my clearance? It would mean a lot.', 'Half the interesting work needs a clearance. Just saying.'],
    mission: aok ? ['I like being on the contract. Real customers, real problems.'] : ['I would love to get onto a real contract instead of overhead.', 'Put me in front of a customer. I am ready.'],
    grow: aok ? ['The training here is honestly great.'] : ['Do we have a mentoring program? Or training? Anything?', 'I want to keep learning. Is there a path here for that?'],
  }[ak] || [];
  const say = NEW.length && Math.random() < 0.85 ? pick(NEW) : CAR.length && Math.random() < 0.6 ? pick(CAR) : ASP.length && Math.random() < 0.25 ? pick(ASP) : Math.random() < 0.35 ? pickQuip({ fn: e.fn }) : Math.random() < 0.5 && TL.length ? pick(TL) : pick(lines[mood]);
  const tk = G.S.day + ':' + e.id, joked = (W.joked ||= {})[tk];
  const choices = [{ label: 'Check in', fn: () => doAction('talk', e.id) }, ...socialChoices(e)];
  if (!e.cof && (e.askDay == null || G.S.day - e.askDay >= 7)) choices.push({ label: 'Ask what would make work better', fn: () => {
    e.askDay = G.S.day; e.morale = clamp(e.morale + 1, 0, 100); A.changed && A.changed();
    const parts = (A.moraleTarget(e).parts || []).filter(x => x.kind === 'add' && x.label !== 'Baseline');
    const low = parts.filter(x => x.value < 0).sort((a, b) => a.value - b.value)[0], high = parts.filter(x => x.value > 0 && x.label !== 'HR team').sort((a, b) => b.value - a.value)[0];
    const f = e.name.split(' ')[0];
    const text = (low ? `"Honestly? ${low.label}. That is the thing that wears on me."` : `"Not much, honestly. I like it here."`) + (high ? ` "What I like most: ${high.label.charAt(0).toLowerCase() + high.label.slice(1)}."` : '') + `\n\n${f} seems glad you asked. Morale +1.`;
    UI.showDialog({ name: e.name, role: titleOf(e), look: e.look, text });
  } });
  if (newbie && !e.welcomed) choices.unshift({ label: 'Show them around', fn: () => {
    e.welcomed = G.S.day; e.morale = clamp(e.morale + 4, 0, 100); if (e.rap != null) e.rap += 1; A.changed && A.changed();
    UI.showDialog({ name: e.name, role: titleOf(e), look: e.look, text: `You walked ${e.name.split(' ')[0]} around the floor: who sits where, which conference room has the working TV, and where the good coffee is.\n\nThey look a lot less lost. Morale +4.`, choices: [] });
  } });
  if (e.ready != null && !e.cof && !A.promoBlock(e)) choices.unshift({ label: 'Promote them', fn: () => { const r = A.promote(e.id); UI.showDialog({ name: e.name, role: titleOf(e), look: e.look, text: r || `They are now ${titleOf(e)}. They look like they might cry. In a good way.` }); } });
  { const f = e.name.split(' ')[0], r = (G.S as any).qgRec || {}, gid = Object.keys(r).find(k => r[k] && r[k].who === f);
    if (gid) choices.push({ label: `Challenge their ${qgName(gid)} record (${Math.round(r[gid].v * 100)}%)`, fn: () => playPractice(gid, `${f} bets you can't beat ${Math.round(r[gid].v * 100)}%`) }); }
  if (!joked) choices.push({ label: 'Tell a dad joke', fn: () => {
    W.joked[tk] = 1; const J = ['Why did the contracting officer bring a ladder? To reach the ceiling price.', 'I would tell you a joke about the FAR, but it has 53 parts.', 'What do you call a proposal with no win themes? A Tuesday.', 'Why do program managers love trains? Critical path.'];
    const j = pick(J), hit = Math.random() < (tr === 'hothead' ? 0.35 : tr === 'teamPlayer' || tr === 'mentor' ? 0.85 : 0.6);
    e.morale = clamp(e.morale + (hit ? 2 : -1), 0, 100); if (hit) A.markFun('dadHits');
    UI.showDialog({ name: e.name, role: titleOf(e), look: e.look, text: `You: "${j}"\n\n${hit ? pick(['They laughed. A real laugh, not a polite one. Morale +2.', 'They groaned, then laughed anyway. Morale +2.']) : pick(['They stared at you for a long time. Morale -1.', 'A single "ha." Morale -1.'])}` });
  } });
  const rap = A.rapport(e), seen = (G.S.social || {})[e.id] === G.S.day;
  return { text: `"${say}"\n\n${A.TRAITS[tr]?.name || ''} · morale ${Math.round(e.morale)} (${mood}) · working on ${asg || 'nothing yet'}.${rap >= 5 ? ` You two get along: rapport ${Math.round(rap)}.` : ''}${seen ? ' You already spent time together today.' : ''}`, choices };
}

// ---------- having people over: partners at your office, time with your staff ----------
export function execLook(co) { const pr = A.profileOf(co); let x = pr ? pr.seed : 1; return A.makeLook(() => (x = (x * 16807) % 2147483647) / 2147483647, { business: true }); }
// A free spot next to a placed piece, facing it: tries each side just outside its footprint.
function spotBeside(d, u) {
  const ps = d.props.filter(p => p.u === u); if (!ps.length) return null;
  const f = [Math.min(...ps.map(p => p.foot[0])), Math.min(...ps.map(p => p.foot[1])), Math.max(...ps.map(p => p.foot[2])), Math.max(...ps.map(p => p.foot[3]))];
  const cx = (f[0] + f[2]) / 2, cy = (f[1] + f[3]) / 2;
  const tries = [[cx, f[1] - 0.45], [f[2] + 0.45, cy], [cx, f[3] + 0.45], [f[0] - 0.45, cy], [f[2] + 0.45, f[1] - 0.45]];
  const ok = (x, y) => x > 0.4 && y > 0.4 && x < d.w - 0.4 && y < d.d - 0.4 && !d.blocks.some(b => inRect(x, y, b, 0.2)) && !d.props.some(p => p.solid && propBlocks(p, x, y, 0.2));
  const t = tries.find(([x, y]) => ok(x, y)); if (!t) return null;
  return { x: t[0], y: t[1], face: dirOf(cx - t[0], cy - t[1]) };
}
// The prime executive you invited, standing by the table (or the lounge) while the visit lasts.
function visitorNpc(d) {
  const v = A.hostVisitNow(); if (!v || !d.layout) return null;
  const p = A.profileOf(v.co); if (!p) return null;
  const it = A.roomItems(d.layout).find(i => (A.FURN_BY_ID[i.f] || {}).space === v.where) || A.roomItems(d.layout).find(i => (A.FURN_BY_ID[i.f] || {}).space);
  if (!it) return null;
  // in a chair at the far side of the table, or on the sofa; otherwise standing next to the piece
  const f = A.FURN_BY_ID[it.f], seat = f.guestSeat ? f.guestSeat : f.space === 'meet' ? [-0.8, (f.id === 'conf_big' ? 1.3 : 1.1) / 2 + 0.25] : /sofa|lounge/.test(f.id) ? [-0.45, -0.05] : null;
  let at = null, sit = false;
  if (seat) { const [ox, oy] = rot(seat[0], seat[1], it.r), [fx, fy] = rot(0, -1, it.r); at = { x: it.x + ox, y: it.y + oy, face: dirOf(fx, fy) }; sit = true; }
  else at = spotBeside(d, it.u);
  if (!at) return null;
  const first = p.exec.split(' ')[0];
  return { name: p.exec, role: `${p.title}, ${v.co} (visiting)`, at, face: at.face, sit, look: execLook(v.co), guest: v.until,
    talk: () => ({ text: pick([`"Nice place. Smaller than ours, but the coffee is better."`, `"So this is where the magic happens. I see a whiteboard. I respect a whiteboard."`, `"We have a recompete coming up where a team like yours would fit. Let us keep talking."`, `"I have twenty minutes before my next call. Show me what you have been winning."`]) + `\n\n${first} is here until ${A.clockLabel(v.until)}. Relationship ${Math.round(A.prel(v.co))}.` }) };
}
// Who could come by, what your office offers, and what is missing.
function hostDialog() {
  const R = A.hostReadiness(), cos = A.hostablePartners().slice(0, 5);
  const have = R.have.map(k => A.SPACE_INFO[k].name.toLowerCase()), miss = R.missing.map(k => A.SPACE_INFO[k].add);
  const best = Object.keys(G.S.partners || {}).sort((a, b) => A.prel(b) - A.prel(a))[0];
  const text = !R.ok ? R.why : `Have a partner executive over: ${A.HOST.e} energy, ${A.HOST.h} hours, ${A.money(R.cost)} for ${R.sp.kitchen ? 'snacks' : 'catering'}. Relationship gain about +${Math.round(R.gain)} before your BD skill.\n\nYou have: ${have.join(', ') || 'nothing yet'}.${miss.length ? `\n${miss[0]}` : ''}${cos.length ? '' : `\n\nNobody can come right now. ${best ? A.hostBlock(best) : 'Meet some primes first: networking, mixers, the gym.'}`}`;
  showDialog({ name: 'Host a partner', role: `${G.S.player.company} office`, text,
    choices: R.ok ? cos.map(co => { const p = A.profileOf(co); return { label: `Invite ${p.exec} (${co}), relationship ${Math.round(A.prel(co))}`, fn: () => { if (!doAction('host', co)) refreshScene(); } }; }) : [] });
}
function teamSocialChoice() {
  const why = A.teamSocialBlock(), n = G.S.employees.filter(A.inOfficeNow).length;
  return { label: why ? 'Team social (not now)' : `Team social for ${n} (${A.TEAM_SOCIAL.e} energy, ${A.TEAM_SOCIAL.h}h, ${A.money(n * A.TEAM_SOCIAL.perHead)} pizza)`,
    fn: () => { if (why) { toast(why, 'bad'); return; } if (!doAction('teamSocial')) { refreshScene(); showDialog({ name: 'Team social', role: G.S.player.company, text: A.socialNote() }); } } };
}
// Office pieces that make a gathering space get a menu: their own use, team social, hosting.
function spaceAct(f, base) {
  const sp = f.space, labels = { meet: 'Conference table', lounge: 'Lounge', play: f.name, kitchen: f.name };
  if (!labels[sp]) return base;
  const choices = [];
  if (base) choices.push({ label: base.label, fn: base.fn });
  if (sp === 'lounge' || sp === 'play') choices.push(teamSocialChoice());
  choices.push({ label: 'Host a partner here', fn: () => hostDialog() });
  const what = sp === 'meet' ? 'host a partner' : sp === 'kitchen' ? (base ? base.label.toLowerCase().replace(/ \(.*\)/, '') + ' or host' : 'host a partner') : 'team social or host';
  return { label: `${labels[sp]}: ${what}`, fn: () => showDialog({ name: f.name, role: 'Your office', text: sp === 'meet' ? 'A real table for real meetings. Partners take you more seriously here, and teaming comes up more often.' : sp === 'kitchen' ? 'Guests get fed for less, and coffee or lunch with your staff lands better.' : 'Somewhere to gather. Team socials and hanging out land better here, and visiting partners loosen up.', choices }) };
}
function socialChoices(e) {
  const out = [], h = G.S.hour, sp = A.officeSpaces();
  const run = (kind) => () => { if (!doAction('socialize', e.id + '|' + kind)) showDialog({ name: e.name, role: titleOf(e), look: e.look, text: A.socialNote() }); };
  if (!A.inOfficeNow(e) || (G.S.social || {})[e.id] === G.S.day) return out;
  const S = A.SOCIAL;
  out.push({ label: `${sp.play ? `Shoot some ${sp.play.toLowerCase().includes('ping') ? 'ping pong' : 'pool'}` : sp.lounge ? 'Hang out in the lounge' : 'Hang out'} (${S.chat.e} energy, 30 min)`, fn: run('chat') });
  out.push({ label: `Grab coffee together (${sp.kitchen ? 'free' : A.money(S.coffee.cost)}, 30 min)`, fn: run('coffee') });
  if (h >= 11 && h <= 14.5) out.push({ label: `${sp.kitchen ? 'Lunch in the kitchen' : 'Takeout lunch together'} (${A.money(sp.kitchen ? S.lunch.costOwn : S.lunch.cost)}, 1h)`, fn: run('lunch') });
  return out;
}

// ---------- entering scenes ----------
// Your partner and kids are home in the evenings and on weekends (sim/life.ts): walk up and spend time.
function homeFolks(d) {
  const S = G.S as any, h = S.hour, dow = A.gameDate(S.day).getDay(), wk = dow === 0 || dow === 6;
  const homeTime = A.founderOnLeave() || (wk ? h >= 9 && h < 23 : h >= 18 && h < 23);
  if (!d || !homeTime) return [];
  const ppl = A.myLife().ppl.filter(p => p.rel === 'partner' || (p.rel === 'kid' && S.day - (p.born ?? -9999) >= 365 * 2));
  const seats = (d.props || []).filter(p => /sofa|couch|sectional|loveseat|armchair|dining|table/i.test((p.kind || '') + ' ' + (p.id || '')));
  const sp = d.spots?.spawn || { x: d.w / 2, y: d.d / 2 };
  return ppl.slice(0, 3).map((p, k) => {
    const seat = seats[k], at = seat ? { x: seat.x + 0.6, y: seat.y + 0.4 } : { x: sp.x + 1 + k * 0.7, y: sp.y + 0.8 };
    const seed = [...p.name].reduce((a, c) => a + c.charCodeAt(0), 0);
    const first = p.name.split(' ')[0], kid = p.rel === 'kid', mood = A.bondWord(p.bond);
    const LINES = kid ? ['Can we go to the park? Please? Please?', 'I drew the office! That is you, that is your desk, that is the coffee.', 'Is the government your boss?']
      : p.bond >= 70 ? ['There you are. How was the day? The real version.', 'I saved you some dinner. It is mostly intact.', 'Phone down for an hour? Deal?']
      : p.bond >= 40 ? ['Oh, you are home. Long one?', 'We should do something this weekend. Just us.', 'You have that look. Was it the proposal again?']
      : ['We need to talk. Not now. Soon.', 'Your dinner is in the microwave. Again.', 'Do you even remember the last time we went out?'];
    const choices = kid ? [{ label: 'Play together (2.5h)', fn: () => doAction('life', p.id + '|park') }]
      : [{ label: 'Catch up (30 min)', fn: () => doAction('life', p.id + '|call') }, { label: 'Date night out (3h, $260)', fn: () => doAction('life', p.id + '|date') }, ...(wk && h <= 10 ? [{ label: 'Weekend away ($2,400)', fn: () => doAction('life', p.id + '|trip') }] : [])];
    return { name: p.name, role: kid ? 'Your kid' : `${A.STATUS_NAME[A.lifeStatus()]} · ${mood.toLowerCase()}`, at, look: dressFor(A.makeLook((() => { let k = 0; return () => hashStr(seed + (k++) * 7.31); })(), { business: false }), p.id + seed, 'casual'),
      talk: () => ({ text: LINES[(S.day + k) % LINES.length], choices }) };
  });
}

function sceneKey(id) { return id === 'office' ? 'office_' + G.S.office : id === 'apartment' ? A.homeKey() : id; }
// An office shows only the workstations you have people for, plus two spares: it fills up as you hire.
function staffedOffice(d) {
  const all = (d.spots.seats || []).length; if (!all) return d;
  const keep = Math.min(all, Math.max(3, G.S.employees.length + 2));
  const gone = new Set(); for (let i = keep; i < all; i++) { gone.add('ws' + i); gone.add('ch' + i); }
  if (!d.bare) return d; // only offices with a bare background can hide desks without leaving their shadows behind
  return { ...d, keep, props: d.props.filter(p => !gone.has(p.id)), spots: { ...d.spots, seats: d.spots.seats.slice(0, keep) } };
}
// ---------- furnished rooms: your home and office are built from the furniture you own ----------
/** What office life treats a piece as (lounge spots, tables to stand at). */
function kindOf(f) {
  if (KIND[f.id]) return KIND[f.id];
  if (f.act === 'coffee' && f.where !== 'home') return 'coffee_bar';
  if (f.space === 'lounge' || (f.act === 'nap' && /sofa|loveseat|chesterfield|sectional/.test(f.id))) return 'sofa';
  if (f.space === 'meet') return 'conf_table';
  if (/whiteboard|mobile_wb|flipchart/.test(f.id)) return 'whiteboard';
  if (/copier|printer/.test(f.id)) return 'printer';
  if (/glass_fridge|tea_bar|snack_wall|kegerator/.test(f.id)) return 'water_cooler';
  if (/table|dining|bistro|communal/.test(f.id)) return 'table';
  return undefined;
}
const KIND = { coffee_bar: 'coffee_bar', sofa: 'sofa', sofa_big: 'sofa', lounge_set: 'sofa', water_cooler: 'water_cooler', printer: 'printer', conf_table: 'conf_table', conf_big: 'conf_table', whiteboard: 'whiteboard', dining_table: 'table', coffee_table: 'table' };
export function catKey(s, r) {
  r = ((Math.round(r) % 360) + 360) % 360; const c = W.cat || {};
  for (const k of [r, r % 180, (r + 180) % 360, 0, 90]) if (c[s + '_' + k]) return s + '_' + k;
  return null;
}
const rot = (dx, dy, r) => { const a = r * Math.PI / 180, c = Math.round(Math.cos(a) * 1e6) / 1e6, n = Math.round(Math.sin(a) * 1e6) / 1e6; return [dx * c - dy * n, dx * n + dy * c]; };
/** Which way someone sitting at seat st of placed item it faces: the way its chair faces, else toward the desk. */
function seatFace(f, it, st) {
  const parts = Array.isArray(f.parts) ? f.parts : [];
  const ch = parts.find(p => /chair/.test(p.s || '') && Math.abs((p.dx || 0) - st.dx) < 0.06 && Math.abs((p.dy || 0) - st.dy) < 0.06);
  if (ch) return rot(0, -1, it.r + (ch.dr || 0));
  const [ox, oy] = rot(st.dx, st.dy, it.r);
  return Math.hypot(ox, oy) > 0.35 ? [-ox / Math.hypot(ox, oy), -oy / Math.hypot(ox, oy)] : rot(0, 1, it.r);
}
/** The sprite parts of one placed item, in scene coordinates. */
export function itemProps(d, it) {
  const f = A.FURN_BY_ID[it.f]; if (!f || !W.cat) return [];
  return f.parts.map((pt, k) => {
    const [ox, oy] = rot(pt.dx || 0, pt.dy || 0, it.r), x = it.x + ox, y = it.y + oy;
    const key = catKey(pt.s, it.r + (pt.dr || 0)); if (!key) return null;
    const m = W.cat[key], [sx, sy] = P(d, x, y, 0);
    return { id: it.u + ':' + k, u: it.u, f: f.id, x, y, s: pt.s, r: it.r + (pt.dr || 0), cat: true, a: m.a, px: [sx + m.off[0], sy + m.off[1]], foot: [x + m.foot[0], y + m.foot[1], x + m.foot[2], y + m.foot[3]],
      ai: m.i || 0, solid: pt.solid !== false && !f.flat, flat: !!f.flat, kind: k === 0 ? kindOf(f) : undefined, walls: k === 0 ? roomWalls(f.id, x, y, it.r) : undefined };
  }).filter(Boolean);
}
// Walk-in pieces block only their walls and furniture, not the floor inside.
// The glass office never turns (only its desk does); its doorway is the gap on the front-right of the near wall.
// Walk-in rooms: half width, half depth, the doorway gap on the near wall, and the furniture inside (before turning).
const WALK = {
  private_office: { hw: 1.5, hd: 1.5, door: [0.2, 1.5], inside: [[-0.8, 0.22, 0.8, 0.98]] },
  walled_office: { hw: 1.5, hd: 1.5, door: [0.2, 1.5], inside: [[-0.8, 0.22, 0.8, 0.98], [-0.62, -1.15, 0.62, -0.68]], fixed: [[-1.5, -0.25, -1.1, 0.75]] },
  exec_office: { hw: 1.8, hd: 1.8, door: [0.4, 1.8], inside: [[-1.05, 0.05, 1.05, 0.98], [-1.2, -1.2, -0.3, -0.35], [0.3, -1.2, 1.2, -0.35]] },
  conf_room: { hw: 2.25, hd: 1.75, door: [0.9, 2.25], inside: [[-1.65, -0.85, 1.65, 0.95]] },
};
function roomWalls(fid, x, y, r) {
  const R = WALK[fid]; if (!R) return undefined;
  const { hw, hd } = R, t = 0.08;
  const w = [[-hw, hd - t, hw, hd + t], [-hw - t, -hd, -hw + t, hd], [hw - t, -hd, hw + t, hd], [-hw, -hd - t, R.door[0], -hd + t]];
  if (hw - R.door[1] > 0.05) w.push([R.door[1], -hd - t, hw, -hd + t]);
  for (const q of R.inside) {
    const c = [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]].map(([a, b]) => rot(a, b, r));
    w.push([Math.min(...c.map(v => v[0])), Math.min(...c.map(v => v[1])), Math.max(...c.map(v => v[0])), Math.max(...c.map(v => v[1]))]);
  }
  for (const q of R.fixed || []) w.push(q);
  return w.map(q => [x + q[0], y + q[1], x + q[2], y + q[3]]);
}
export function propBlocks(p, x, y, pad = 0) { return p.walls ? p.walls.some(q => inRect(x, y, q, pad)) : inRect(x, y, p.foot, pad); }
export function isLayoutScene(id) { return !!(W.data && W.cat && A.DEFAULT_ROOMS[sceneKey(id)] && W.data[sceneKey(id)]); }
function layoutScene(id, base) {
  const key = sceneKey(id), items = A.roomItems(key), props = [], seats = []; let mydesk = null;
  for (const it of items) {
    const f = A.FURN_BY_ID[it.f]; if (!f) continue;
    const ps = itemProps(base, it); props.push(...ps);
    if (id === 'office' && f.act === 'mydesk' && !mydesk) { const [ox, oy] = rot(0, -0.75, it.r); mydesk = { x: it.x + ox, y: it.y + oy, face: dirOf(-ox, -oy), aim: [it.x, it.y], u: it.u }; continue; }
    (f.seats || []).forEach((st, k) => {
      const [ox, oy] = rot(st.dx, st.dy, it.r), x = it.x + ox, y = it.y + oy;
      const [fx, fy] = WALK[f.id] ? rot(0, 1, it.r) : seatFace(f, it, st);
      seats.push({ x, y, face: dirOf(fx, fy), aim: [x + fx, y + fy], key: it.u + '#' + k });
    });
  }
  const d = { ...base, img: base.bg ? base.img : key + '_empty', props, bare: undefined, keep: undefined, layout: key, spots: { ...base.spots, seats, ...(mydesk ? { mydesk } : {}) } };
  return { d, mydeskU: mydesk && mydesk.u };
}
const GYM_NAMES = { tread: 'treadmill', row: 'rowing', squat: 'squats', bench: 'bench press', dead: 'deadlifts', curl: 'curls' };
const ACT_LABEL = { relax: 'Relax (1h, eases burnout)', sleep: 'Sleep until morning', laptop: 'Open your laptop', wardrobe: 'Change clothes', cook: 'Cook a meal ($7, counts as lunch)', tv: 'Watch TV (1h, eases burnout)', play: 'Play a game (1h, eases burnout)', nap: 'Take a power nap' };
function layoutActs(id, d, mydeskU) {
  const acts = {}, home = id === 'apartment';
  for (const p of d.props) {
    const f = A.FURN_BY_ID[p.f]; if (!f || !f.act) continue;
    let a = null;
    switch (f.act) {
      case 'sleep': if (home) a = { label: ACT_LABEL.sleep, fn: () => confirmSleep() }; break;
      case 'laptop': a = { label: ACT_LABEL.laptop, fn: () => setMode('desk') }; break;
      case 'mydesk': if (!home && p.u === mydeskU) a = { label: 'Sit at your desk', fn: () => setMode('desk') }; else if (home) a = { label: ACT_LABEL.laptop, fn: () => setMode('desk') }; break;
      case 'wardrobe': if (home) a = { label: ACT_LABEL.wardrobe, fn: () => (UI as any).openWardrobe() }; break;
      case 'coffee': a = home ? { label: 'Make an espresso ($1)', fn: () => doAction('coffee', 'home') } : { label: 'Grab a coffee (free)', fn: () => doAction('coffee', 'office') }; break;
      case 'gym': if (home && f.label) a = { label: f.label, fn: () => UI.openGym('home', (f.gym || []).length === 1 ? f.gym[0] : null) }; else if (home) a = { label: `Work out: ${(f.gym || []).map(x => GYM_NAMES[x]).join(', ')}`, fn: () => UI.openGym('home', (f.gym || []).length === 1 ? f.gym[0] : null) }; break;
      case 'stretch': if (home) a = { label: 'Stretch (30 min, eases burnout)', fn: () => doAction('stretch') }; break;
      default: a = { label: f.label || ACT_LABEL[f.act], fn: () => f.act === 'cook' ? doAction('cook') : f.act === 'nap' ? doAction('nap') : doAction('unwind', f.act) };
    }
    if (a) acts[p.id] = a;
  }
  // [homes] a dining table at home: have friends or a partner executive over for dinner
  if (home) for (const p of d.props) if (!acts[p.id] && A.DINING_RE.test(p.f || '') && !p.flat) acts[p.id] = { label: 'Host a dinner', fn: () => (UI as any).dinnerDialog && (UI as any).dinnerDialog() };
  // gathering spaces in the office: one prompt per piece, with its menu
  if (!home) for (const p of d.props) {
    const f = A.FURN_BY_ID[p.f]; if (!f || !f.space || f.space === 'private') continue;
    if (acts[p.id] || !d.props.some(q => q.u === p.u && acts[q.id])) acts[p.id] = spaceAct(f, acts[p.id]);
  }
  return acts;
}
/** Who is at the office right now. Everyone keeps their own hours: in between 8:30 and 9:30, out between 4:45 and 6. */
function officeHere() {
  // one schedule for everything: the same hours decide who is at their desk, online in chat and in the office scene
  // only HQ seats show here: people beyond them work from branch offices in other cities
  const here = G.S.employees.filter(e => A.atDeskNow(e)), cap = A.office().seats;
  if (here.length <= cap) return here;
  return here.sort((a, b) => (a.hiredDay ?? 0) - (b.hiredDay ?? 0)).slice(0, cap);
}
/** Keep the office in step with the clock: people walk in from the door when they arrive and walk out when they leave. */
function officeSync(sc) {
  const want = new Set(officeHere().map(e => e.id)), olds = sc.npcs.filter(n => n.office && !n.leaving), have = new Set(olds.map(n => n.emp));
  if (want.size === have.size && [...want].every(id => have.has(id))) return;
  const keep = [G.S.px, G.S.py], fresh = buildScene('office'); G.S.px = keep[0]; G.S.py = keep[1];
  const door = sc.d.spots.spawn || { x: 1, y: 1 }, byEmp = new Map(sc.npcs.filter(n => n.office).map(n => [n.emp, n]));
  const npcs = fresh.npcs.filter(n => !n.office);
  for (const n of fresh.npcs.filter(n => n.office)) {
    const old = byEmp.get(n.emp);
    if (old && !old.leaving) { npcs.push(old); continue; }
    n.x = door.x; n.y = door.y; n.sit = false; npcs.push(n);
    const used = new Set(npcs.filter(o => o !== n && o.seat).map(o => o.seat.x.toFixed(2) + ',' + o.seat.y.toFixed(2)));
    if (n.seat && used.has(n.seat.x.toFixed(2) + ',' + n.seat.y.toFixed(2))) n.seat = (fresh.d.spots.seats || []).find(st => !used.has(st.x.toFixed(2) + ',' + st.y.toFixed(2)) && !(st.key && A.seatHolder(st.key) && A.seatHolder(st.key) !== n.emp)) || null;
    if (n.seat) walkTo(fresh, n, n.seat.x, n.seat.y, 'seat'); else { n.state = 'lounge'; n.timer = 30; }
  }
  for (const n of sc.npcs.filter(n => n.office && !want.has(n.emp))) { if (!n.leaving) { n.leaving = true; n.sit = false; walkTo(fresh, n, door.x, door.y, 'leave'); } npcs.push(n); }
  fresh.npcs = npcs; W.scene = fresh;
}
function buildScene(id) {
  let d = W.data[sceneKey(id)], mydeskU = null;
  const lay = isLayoutScene(id);
  if (lay) ({ d, mydeskU } = layoutScene(id, d));
  else if (id === 'office') d = staffedOffice(d);
  const logic = (LOGIC[id] || (() => ({ acts: {}, npcs: [] })))(d);
  if (lay) logic.acts = layoutActs(id, d, mydeskU);
  const npcs = logic.npcs.map(n => {
    const at = n.at || d.spots[n.spot] || { x: d.w / 2, y: d.d / 2 };
    let dir = n.face || at.face || 'se', aim = null;
    if (n.sit && !n.face) { // sit facing the nearest table
      const t = (d.props || []).filter(p => /table/.test(p.kind || '')).sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y))[0];
      if (t && Math.hypot(t.x - at.x, t.y - at.y) < 1.5) { dir = dirOf(t.x - at.x, t.y - at.y); aim = [t.x, t.y]; }
    }
    if (!aim && at.aim) aim = at.aim;
    return { ...n, x: at.x, y: at.y, dir, aim, moving: false, t: Math.random() * 3 };
  });
  preload([G.S.player.look, ...npcs.map(n => n.look)]);
  preloadScene(d);
  const sc = { id, d, acts: logic.acts, npcs };
  if (id === 'office') initOfficeLife(sc);
  return sc;
}
export function enterScene(id, sx, sy) {
  sfx('door');
  if (id === 'street' || id === 'city') { if (!C.meta) { if (!W.cityLoading) { W.cityLoading = true; loadCity().then(() => { W.cityLoading = false; enterScene(id, sx, sy); }); } return; } W.scene = null; enterCity(typeof sx === 'string' ? sx : null); W.fade = 1; return; }
  if (!W.data) { loadWorldData().then(() => enterScene(id, sx, sy)); return; }
  if (id === 'office' && (G.S.office === 'home' || !W.data['office_' + G.S.office])) {
    showDialog({ name: 'Ballston Tower', role: 'Leasing office', text: 'Office space is available here. Lease coworking desks or a suite from the Office screen on your laptop, then come back.' });
    return;
  }
  G.S.scene = id; W.scene = buildScene(id);
  const d = W.scene.d;
  let spot = typeof sx === 'string' ? d.spots[sx] : null;
  if (spot) { G.S.px = spot.x; G.S.py = spot.y; W.dir = spot.face || 'se'; }
  else if (typeof sx === 'number' && canStand(sx, sy)) { G.S.px = sx; G.S.py = sy; }
  else { const s = d.spots.spawn || d.spots[Object.keys(d.spots)[0]]; G.S.px = s.x; G.S.py = s.y; W.dir = s.face || 'se'; }
  W.fade = 1;
  const pn = document.getElementById('placeName'); if (pn) delete pn.dataset.base; if (pn) pn.textContent = id === 'office' ? `${G.S.player.company}, ${d.name}` : id === 'restaurant' ? ((G.S as any).restName || d.name) : id === 'tower_lobby' ? `${(G.S as any).towerName || d.name} lobby` : id === 'ballroom' ? ((G.S as any).ballParty ? `${G.S.player.company} holiday party` : /Tues/.test((G.S as any).ballNights || '') ? (G.S as any).ballName : `${d.name}, ${(G.S as any).ballName || 'hotel'}`) : d.name;
}
export function refreshScene() { if (W.scene && W.data) { const id = W.scene.id; const keep = [G.S.px, G.S.py]; W.scene = buildScene(id); G.S.px = keep[0]; G.S.py = keep[1]; } }

// ---------- collision ----------
const R = 0.2;
function inRect(x, y, r, pad = 0) { return x >= r[0] - pad && x <= r[2] + pad && y >= r[1] - pad && y <= r[3] + pad; }
function solidAt(x, y) {
  const sc = W.scene, d = sc.d;
  const inExit = d.exits.some(e => inRect(x, y, e.rect));
  if (!d.exterior) { if (!inExit && (x < 0.25 || y < 0.25 || x > d.w - 0.25 || y > d.d - 0.25)) return true; }
  else if (x < 0.2 || y < 0.2 || x > d.w - 0.2 || y > d.d - 0.05) return true;
  for (const b of d.blocks) if (!inExit && inRect(x, y, b)) return true;
  for (const p of d.props) if (p.solid && propBlocks(p, x, y, 0.02)) return true;
  for (const n of sc.npcs) if (!n.wander && !n.walking && Math.hypot(n.x - x, n.y - y) < 0.32) return true;
  return false;
}
function canStand(x, y) {
  if (!W.scene) return false;
  return !solidAt(x, y) && !solidAt(x - R, y) && !solidAt(x + R, y) && !solidAt(x, y - R) && !solidAt(x, y + R);
}

// ---------- interaction ----------
function interactables() {
  const out = [], sc = W.scene;
  for (const p of sc.d.props) {
    const a = sc.acts[p.id]; if (!a) continue;
    const f = p.foot, cx = clamp(G.S.px, f[0], f[2]), cy = clamp(G.S.py, f[1], f[3]);
    out.push({ dist: Math.hypot(cx - G.S.px, cy - G.S.py), r: 0.75, label: a.label, fn: a.fn, at: [(f[0] + f[2]) / 2, (f[1] + f[3]) / 2, 1.3] });
  }
  // a meeting you accepted, starting now: walk up to the conference table to sit in
  if (sc.id === 'office') {
    const m = A.meetings().find(m => A.joinable(m) && A.MEETING[m.t] && !A.MEETING[m.t].ext), t = m && (sc.d.props || []).find(p => p.kind === 'conf_table' && p.foot);
    if (t) { const f = t.foot, cx = clamp(G.S.px, f[0], f[2]), cy = clamp(G.S.py, f[1], f[3]);
      out.push({ dist: Math.hypot(cx - G.S.px, cy - G.S.py) - 0.4, r: 1.2, label: `Sit in: ${A.MEETING[m.t].name}`, at: [(f[0] + f[2]) / 2, (f[1] + f[3]) / 2, 1.4],
        fn: () => { const r = A.joinMeeting(m.id); A.toast(r || `You sat in on the ${A.MEETING[m.t].name.toLowerCase()}.`, r ? 'bad' : 'good'); } }); }
  }
  sc.npcs.forEach(n => out.push({ at: [n.x, n.y, n.sit ? 1.75 : 2.25], dist: Math.hypot(n.x - G.S.px, n.y - G.S.py), r: n.r || 1.1, label: 'Talk to ' + n.name.split(' ')[0], npc: n, fn: () => { const dd = n.talk(); showDialog({ name: n.name, role: n.role, text: dd.text, choices: dd.choices, look: n.look }); } }));
  return out;
}
export function interact() { if (W.dialogOpen) return; if (G.S.scene === 'city') { cityInteract(); return; } if (W.near) W.near.fn(); }

// Screen-relative controls: up on the keyboard is up on the screen.
const S2 = Math.SQRT1_2;
function updateWorld(dt) {
  if (W.dialogOpen || !W.scene) return;
  const k = W.keys; let sx = 0, sy = 0;
  if (k.ArrowLeft || k.a || k.left) sx -= 1; if (k.ArrowRight || k.d || k.right) sx += 1;
  if (k.ArrowUp || k.w || k.up) sy -= 1; if (k.ArrowDown || k.s || k.down) sy += 1;
  W.moving = !!(sx || sy);
  if (W.moving) {
    // screen right = (+x,+y), screen down = (+x,-y); vertical screen moves are foreshortened 2:1
    let vx = sx * S2 + sy * S2 * 1.4, vy = sx * S2 - sy * S2 * 1.4;
    if (W.basis3d) { const b = W.basis3d; vx = sx * b.rx - sy * b.fx; vy = sx * b.ry - sy * b.fy; }
    const len = Math.hypot(vx, vy), sp = 2.5 * dt; vx = vx / len * sp; vy = vy / len * sp;
    W.dir = Math.abs(vx) >= Math.abs(vy) ? (vx > 0 ? 'se' : 'nw') : (vy > 0 ? 'ne' : 'sw');
    if (canStand(G.S.px + vx, G.S.py)) G.S.px += vx;
    if (canStand(G.S.px, G.S.py + vy)) G.S.py += vy;
    W.walkT += dt;
    W.stepAcc = (W.stepAcc || 0) + sp;
    if (W.stepAcc > 0.62) { W.stepAcc = 0; const id = W.scene.id; footstep(id === 'apartment' || id === 'coffee' ? 'wood' : id === 'office' || id === 'agency' ? 'carpet' : 'concrete'); }
    const ex = W.scene.d.exits.find(e => inRect(G.S.px, G.S.py, e.rect));
    if (ex) {
      if (W.scene.d.exterior) { enterScene(ex.to, 'spawn'); }
      else { enterScene(ex.to, ex.spawn); }
      return;
    }
  }
  if (W.scene.id === 'office' && W.scene.npcs.some(n => n.guest && G.S.hour >= n.guest + 0.05)) { refreshScene(); if (!W.scene) return; }
  if (W.scene.id === 'office' && (W.syncT = (W.syncT || 0) - dt) <= 0) { W.syncT = 0.5; officeSync(W.scene); }
  tickOfficeLife(W.scene, dt, G.S.hour, G.S.party && G.S.party.day === G.S.day ? G.S.party : null, meetNow());
  audioTick(W.scene.id, { hour: G.S.hour, people: W.scene.npcs.filter(n => n.office).length });
  for (const n of W.scene.npcs) {
    if (n.treadmill) { n.moving = true; n.t += dt * 1.6; continue; }
    if (!n.wander) continue;
    const nx = n.x + n.vx * dt;
    if (nx < 1 || nx > W.scene.d.w - 1) n.vx *= -1; else n.x = nx;
    n.dir = n.vx > 0 ? 'se' : 'nw'; n.moving = true; n.t += dt;
  }
  let best = null;
  interactables().forEach(i => { if (i.dist < i.r && (!best || i.dist < best.dist)) best = i; });
  W.near = best;
  const pr = document.getElementById('prompt');
  if (pr) { if (best) { pr.hidden = false; pr.querySelector('span').textContent = best.label; } else pr.hidden = true; }
}

// ---------- rendering ----------
function P(d, x, y, z = 0) { const m = d.proj; return [m[0][0] * x + m[0][1] * y + m[0][2] * z + m[0][3], m[1][0] * x + m[1][1] * y + m[1][2] * z + m[1][3]]; }
// Is point-character c in front of prop p (closer to the camera)? Camera looks toward -x, +y.
function inFront(c, p) {
  const f = p.foot;
  if (p.walls && inRect(c.x, c.y, f)) return true;
  const ahead = c.x >= f[2] - 0.05 || c.y <= f[1] + 0.05;
  const behind = c.x <= f[0] + 0.05 || c.y >= f[3] - 0.05;
  if (ahead && !behind) return true;
  if (behind && !ahead) return false;
  return c.x - c.y >= (f[0] + f[2]) / 2 - (f[1] + f[3]) / 2;
}
// Staff dress to the company dress code at the office (their own look is kept for everything else).
const DRESS_SETS: Record<string, Record<string, string[]>> = { casual: { m: ['m_tee', 'm_hoodie', 'm_vest'], f: ['f_casual', 'f_jeans'] }, bizcas: { m: ['m_shirt'], f: ['f_blouse'] }, suits: { m: ['m_suit'], f: ['f_suit'] } };
function dressFor(look, id, force = '') {
  // Rocketbox people: the dress code picks one of its outfits (the same person, other clothes)
  const rb = rbOf(look), code = force || A.dressCode();
  if (rb && RB_DRESS[code]) { const opts = RB_DRESS[code][rb.g] || []; let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return opts.length ? { ...look, rb: rb.id, rbo: opts[h % opts.length] } : look; }
  const set = DRESS_SETS[code]; if (!set || !look || !look.body) return look;
  const opts = set[look.body[0]]; if (!opts || opts.includes(look.outfit)) return look;
  let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const outfit = opts[h % opts.length], base = A.OUTFITS[outfit]; if (!base) return look;
  const oc = [...base.colors]; if (code !== 'suits' && look.oc && look.oc[0] && oc.length) oc[0] = look.oc[0];
  return { ...look, outfit, oc };
}
// what a person is doing, as a sprite clip: walking (feet matched to distance), typing or sitting, drinking coffee, talking
function frameOf(moving, t, sit, speed = 1.3, act = '') {
  if (moving) return walkFrame(t * speed);
  if (sit) return act === 'typing' || act === 'idea' ? 'type' : 'sit';
  return act === 'coffee' ? 'drink' : act === 'chat' || act === 'call' ? 'talk' : 'idle';
}

/** Papers, cups, takeout and boxes on the floor, more of them the messier the office. Placed once per scene and mess level. */
/** Mess on the office floor when tidiness drops below 75: shared by the 2D room and the 3D room (report bug 15). */
function clutterItems(d) {
  const t = A.tidy(), n = t >= 75 ? 0 : Math.min(22, Math.round((75 - t) / 3.2)); if (!n) return [];
  const sc = W.scene;
  if (!sc.clutter || sc.clutter.n !== n) {
    const items = []; let k = 0, base = 0; for (const ch of sceneKey('office')) base = (base * 31 + ch.charCodeAt(0)) % 9973;
    const rnd = () => hashStr(base + (k++) * 7.31);
    for (let tries = 0; items.length < n && tries < n * 20; tries++) {
      const x = 0.5 + rnd() * (d.w - 1), y = 0.5 + rnd() * (d.d - 1);
      if (solidAt(x, y) || d.exits.some(e => inRect(x, y, e.rect, 0.5))) continue;
      items.push({ x, y, k: Math.floor(rnd() * 5), r: rnd() * Math.PI });
    }
    sc.clutter = { n, items };
  }
  return sc.clutter.items;
}
function drawClutter(ctx, d) {
  const sc = W.scene; if (!clutterItems(d).length) return;
  const s = d.ppm / 144 * 2.6;
  for (const it of sc.clutter.items) {
    const [px, py] = P(d, it.x, it.y, 0);
    ctx.save(); ctx.translate(px, py); ctx.scale(s, s);
    if (it.k === 0) { // loose papers
      for (let i = 0; i < 3; i++) { ctx.save(); ctx.rotate(it.r + i * 0.5); ctx.fillStyle = i === 1 ? '#f4f1e8' : '#fbfbf7'; ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(-11 + i * 4, -5 + i * 2, 20, 11); ctx.strokeRect(-11 + i * 4, -5 + i * 2, 20, 11); ctx.restore(); }
    } else if (it.k === 1) { // coffee cup
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(2, 1, 7, 3, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#efe9df'; ctx.fillRect(-5, -14, 10, 14); ctx.fillStyle = '#7a4b2a'; ctx.fillRect(-5, -10, 10, 4);
      ctx.fillStyle = '#e2dbcf'; ctx.beginPath(); ctx.ellipse(0, -14, 5, 2, 0, 0, 7); ctx.fill();
    } else if (it.k === 2) { // takeout box
      ctx.rotate(it.r * 0.3); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(-14, -2, 30, 9);
      ctx.fillStyle = '#c99a5e'; ctx.fillRect(-15, -7, 28, 10); ctx.fillStyle = '#b5844a'; ctx.fillRect(-15, -9, 28, 3);
    } else if (it.k === 3) { // crumpled paper
      ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(2, 2, 6, 2.5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#f2f0ea'; ctx.beginPath(); ctx.arc(0, -3, 5, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.moveTo(-3, -5); ctx.lineTo(1, -2); ctx.lineTo(3, -6); ctx.stroke();
    } else { // cardboard box
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(4, 2, 18, 6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#b98b55'; ctx.beginPath(); ctx.moveTo(-14, -4); ctx.lineTo(0, 3); ctx.lineTo(0, -13); ctx.lineTo(-14, -20); ctx.fill();
      ctx.fillStyle = '#a57843'; ctx.beginPath(); ctx.moveTo(0, 3); ctx.lineTo(14, -4); ctx.lineTo(14, -20); ctx.lineTo(0, -13); ctx.fill();
      ctx.fillStyle = '#cfa26a'; ctx.beginPath(); ctx.moveTo(-14, -20); ctx.lineTo(0, -13); ctx.lineTo(14, -20); ctx.lineTo(0, -27); ctx.fill();
      ctx.strokeStyle = '#8a6232'; ctx.beginPath(); ctx.moveTo(-7, -23.5); ctx.lineTo(7, -16.5); ctx.stroke();
    }
    ctx.restore();
  }
}
function drawWorld(ctx, cw, ch, dpr) {
  const sc = W.scene, d = sc.d;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = d.exterior ? '#9aaab6' : '#17202b'; ctx.fillRect(0, 0, cw, ch);
  const bg = img(d.img);
  // zoom: fit small rooms to the view, keep big scenes at a readable scale
  const fit = Math.min(cw / d.size[0], ch / d.size[1]);
  const z = clamp(Math.max(fit, Math.min(d.exterior ? 0.72 : 1.1, ch / (d.exterior ? 1250 : 900))), 0.4, 1.4);
  const [ppx, ppy] = P(d, G.S.px, G.S.py, 1.0);
  const vw = cw / z, vh = ch / z;
  let cx = ppx - vw / 2, cy = ppy - vh / 2;
  if (d.size[0] > vw) cx = clamp(cx, 0, d.size[0] - vw); else cx = (d.size[0] - vw) / 2;
  if (d.size[1] > vh) cy = clamp(cy, 0, d.size[1] - vh); else cy = (d.size[1] - vh) / 2;
  if (BUILD.on && !d.exterior) cx += 165 / z; // keep the room clear of the build panel
  ctx.setTransform(z * dpr, 0, 0, z * dpr, -cx * z * dpr, -cy * z * dpr);
  W.cam = { z, cx, cy };
  ctx.imageSmoothingQuality = 'high';
  if (d.keep != null) {
    const bare = img(d.bare), sh = img(d.shadows);
    if (bare.complete && bare.naturalWidth && sh.complete && sh.naturalWidth) {
      ctx.drawImage(bare, 0, 0);
      for (const r of d.shadowRects) if (r.i < d.keep) ctx.drawImage(sh, r.a[0], r.a[1], r.a[2], r.a[3], r.px[0], r.px[1], r.a[2], r.a[3]);
    } else if (bg.complete && bg.naturalWidth) ctx.drawImage(bg, 0, 0, d.size[0], d.size[1]);
  } else if (bg.complete && bg.naturalWidth) { if (d.bg) ctx.drawImage(bg, d.bg[0], d.bg[1], d.bg[2], d.bg[3], 0, 0, d.bg[2], d.bg[3]); else ctx.drawImage(bg, 0, 0, d.size[0], d.size[1]); }
  // doorways: a lit threshold on the floor so exits are easy to find
  const labels = [];
  const pulse = 0.55 + 0.25 * Math.sin(W.t * 2.4);
  for (const e of d.exits) {
    const r = e.rect, y0 = d.exterior || r[1] > 0.5 ? r[1] : 0, y1 = d.exterior || r[1] > 0.5 ? r[3] : 0.55;
    const q = [P(d, r[0], y0), P(d, r[2], y0), P(d, r[2], y1), P(d, r[0], y1)];
    ctx.fillStyle = `rgba(201,162,58,${(d.exterior ? 0.28 : 0.38) * pulse})`;
    ctx.beginPath(); q.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill();
    if (!d.exterior || Math.hypot((r[0] + r[2]) / 2 - G.S.px, (y0 + y1) / 2 - G.S.py) < 2.2) labels.push([P(d, (r[0] + r[2]) / 2, (y0 + y1) / 2, 0.1), e.label]);
  }
  // rugs and other flat pieces lie under everything
  if (d.layout) for (const p of d.props) if (p.flat && !(BUILD.hide && BUILD.hide === p.u)) { const cim = catOk(p.ai || 0); if (cim) ctx.drawImage(cim, p.a[0], p.a[1], p.a[2], p.a[3], p.px[0], p.px[1], p.a[2], p.a[3]); }
  // clutter: an office that nobody keeps up shows it (sim/roles.ts tidy)
  if (W.scene.id === 'office' && G.S.office !== 'home') drawClutter(ctx, d);
  // depth-sorted props and people
  const chars = sc.npcs.map((n, i) => ({ c: true, x: n.x, y: n.y, look: n.look, dir: n.dir, fr: frameOf(n.moving, n.t, n.sit, 1.3, n.act || (n.office && n.sit ? 'typing' : '')), br: n.moving ? 0 : Math.sin(W.t * 1.7 + i * 2.39) }));
  chars.push({ c: true, me: true, x: G.S.px, y: G.S.py, look: G.S.player.look, dir: W.dir, fr: frameOf(W.moving, W.walkT, false, 2.5), br: W.moving ? 0 : Math.sin(W.t * 1.6) });
  const props = d.props.filter(p => !p.flat && !(BUILD.hide && BUILD.hide === p.u)).sort((a, b) => ((a.foot[0] + a.foot[2]) - (a.foot[1] + a.foot[3])) - ((b.foot[0] + b.foot[2]) - (b.foot[1] + b.foot[3])));
  chars.sort((a, b) => (a.x - a.y) - (b.x - b.y));
  const list = props.map(p => ({ p }));
  for (const c of chars) {
    // insert after the last prop this character stands in front of
    let at = 0;
    for (let i = 0; i < list.length; i++) { const it = list[i]; if (it.p ? inFront(c, it.p) : true) at = i + 1; }
    list.splice(at, 0, c);
  }
  const s = d.ppm / 144;
  for (const it of list) {
    if (it.p && it.p.cat) { const cim = catOk(it.p.ai || 0); if (cim) ctx.drawImage(cim, it.p.a[0], it.p.a[1], it.p.a[2], it.p.a[3], it.p.px[0], it.p.px[1], it.p.a[2], it.p.a[3]); continue; }
    if (it.p) { const im = img(d.atlas), a = it.p.a; if (im.complete && im.naturalWidth) ctx.drawImage(im, a[0], a[1], a[2], a[3], it.p.px[0], it.p.px[1], a[2], a[3]); continue; }
    const [x, y] = P(d, it.x, it.y, 0);
    drawChar(ctx, it.look, it.dir, it.fr, x, y, s, it.br || 0);
  }
  if (BUILD.on) BUILD.draw(ctx, d, P);
  for (const [[lx, ly], label] of labels) {
    const t = 'EXIT  ' + label;
    ctx.font = '700 14px "Public Sans", sans-serif'; ctx.textAlign = 'center';
    const tw = ctx.measureText(t).width + 22;
    ctx.fillStyle = 'rgba(19,40,74,0.92)'; ctx.strokeStyle = '#c9a23a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(lx - tw / 2, ly + 8, tw, 26, 5); ctx.fill(); ctx.stroke();
    noteExit(ctx, lx - tw / 2, ly + 8, tw, 26, label === labels[0][1]);
    ctx.fillStyle = '#ffd76a'; ctx.fillText(t, lx, ly + 26);
  }
  // what the staff are up to
  for (const n of sc.npcs) { const [x, y] = P(d, n.x, n.y, n.sit ? 1.45 : 1.85); drawActivity(ctx, n, x, y, W.t); }
  // name tags for nearby people
  ctx.font = '600 13px "Public Sans", sans-serif'; ctx.textAlign = 'center';
  sc.npcs.forEach(n => {
    if (Math.hypot(n.x - G.S.px, n.y - G.S.py) > 2.6) return;
    const [x, y] = P(d, n.x, n.y, 1.95); const ee = n.emp && G.S.employees.find(e => e.id === n.emp) as any, star = ee && ee.eotmD != null && G.S.day - ee.eotmD < 30;
    const fresh = ee && ee.hiredDay != null && G.S.day - ee.hiredDay <= 7, ask = !!(ee && wantsWord(ee.id)), up = !star && !ask && !!ee && (ee as any).ready != null && !(ee as any).cof && !A.promoBlock(ee), recG = !star && !fresh && !ask && !up && ee ? recordOf(n.name) : '';
    const t = star ? '★ ' + n.name + ' · Employee of the month' : ask ? n.name + ' · wants a word' : up ? n.name + ' · ready to move up' : fresh ? n.name + ' · New this week' : recG ? n.name + ' · ' + recG + ' champ' : n.name, tw = ctx.measureText(t).width + 14;
    ctx.fillStyle = 'rgba(19,40,74,0.86)'; ctx.beginPath(); ctx.roundRect(x - tw / 2, y - 22, tw, 20, 4); ctx.fill();
    ctx.fillStyle = star ? '#ffd76a' : ask ? '#ff9a8f' : up ? '#8ee0b0' : recG ? '#9fd8ff' : '#fff'; ctx.fillText(t, x, y - 8);
  });
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  dayTint(ctx, cw, ch, d.exterior);
}
// ---------- 3D rooms (src/ui/interior3d.ts) ----------
// On when the 3D setting is on (menu: 3D graphics). The street scene stays 2D. Build mode works in 3D too (build.ts asks room3d for picks).
function room3dWanted() { return use3d() && W.scene && !W.scene.d.exterior && !W.room3dFail; }
const npcIds = new WeakMap(); let npcSeq = 0;
function npcId(n) { if (n.emp) return 'e:' + n.emp; let id = npcIds.get(n); if (!id) { id = 'n' + (++npcSeq) + ':' + (n.name || ''); npcIds.set(n, id); } return id; }

/** Where the exit signs were drawn this frame, in canvas pixels, so the tutorial can point at one. */
function noteExit(ctx, x, y, w, h, first) {
  const g = globalThis as any; if (first || !g.__exitBox || performance.now() - g.__exitBox.at > 50) g.__exitBox = { at: performance.now(), boxes: [] };
  const m = ctx.getTransform(), p = m.transformPoint({ x, y }), q = m.transformPoint({ x: x + w, y: y + h });
  g.__exitBox.boxes.push([Math.min(p.x, q.x), Math.min(p.y, q.y), Math.abs(q.x - p.x), Math.abs(q.y - p.y)]);
}
/** Someone standing at the coffee bar or lounge turns to whoever is next to them, else to what they came for. */
/** The in-house meeting going on right now, if any, and who is in it. Cached per meeting so the set is built once. */
let MEET_C = null;
function meetNow() {
  const S = G.S, m = A.meetings().find(m => m.d === S.day && (m.st === 'acc' || m.st === 'done' || m.st === 'staff') && A.MEETING[m.t] && !A.MEETING[m.t].ext && S.hour >= m.h && S.hour < m.h + A.MEETING[m.t].h);
  if (!m) return null;
  if (!MEET_C || MEET_C.id !== m.id) { let ids = new Set(); try { ids = new Set(A.attendees(m).map(e => e.id)); } catch (e) {} MEET_C = { id: m.id, ids }; }
  return MEET_C;
}
function talkAim(sc, n) {
  let best = null, bd = 1.7;
  for (const o of sc.npcs) { if (o === n || o.moving) continue; const dd = Math.hypot(o.x - n.x, o.y - n.y); if (dd < bd && dd > 0.2) { bd = dd; best = o; } }
  const me = Math.hypot(G.S.px - n.x, G.S.py - n.y);
  if (me < Math.min(bd, 1.4) && me > 0.2) return [G.S.px, G.S.py];
  return best ? [best.x, best.y] : n.laim || null;
}
function drawWorld3d(ctx, cw, ch, dpr, dt) {
  hookRoom3d(); const iv = interior3d(); if (!iv) { W.room3dFail = true; return false; }
  const sc = W.scene, d = sc.d;
  iv.setScene(sceneKey(sc.id), d); iv.panelPx = BUILD.on ? Math.min(420, (document.getElementById('build') as HTMLElement)?.offsetWidth || 420) : 0;
  if (iv.failed) { W.room3dFail = true; return false; }
  if (!iv.ready) return false; // the 2D room shows while the 3D one loads
  showRoom3d(true);
  const people = sc.npcs.map(n => n.treadmill && n.tm ? { id: npcId(n), look: n.look, x: n.tm.x, y: n.tm.y, dir: n.dir, aim: [n.tm.x, n.tm.y + 5], moving: true, sit: false, act: '' } : ({ id: npcId(n), look: n.look, x: n.x, y: n.y, dir: n.dir, aim: n.state === 'meet' || n.state === 'party' ? n.laim : n.sit ? (n.seat && n.seat.aim) || n.aim : n.state === 'lounge' ? talkAim(sc, n) : n.faceTo || null, moving: !!n.moving && !n.treadmill, sit: n.sit, act: n.act || (n.office && n.sit ? 'typing' : ''), mood: n.emp ? (G.S.employees.find(e => e.id === n.emp) as any)?.morale : undefined }));
  people.push({ id: 'me', look: G.S.player.look, x: G.S.px, y: G.S.py, dir: W.dir, moving: W.moving, sit: false, act: '' });
  iv.setClutter && iv.setClutter(sc.id === 'office' && G.S.office !== 'home' ? clutterItems(d) : []);
  iv.setDecor && iv.setDecor(sc.id === 'ballroom' && (A.gameDate(G.S.day).getMonth() === 11 || (G.S as any).ballParty) ? [1.7, 10.3] : null); iv.decorTick && iv.decorTick(1 / 60);
  iv.frame(dt, { x: G.S.px, y: G.S.py }, people, G.S.hour, cw, ch);
  W.basis3d = iv.basis(); W.cw = cw; W.ch = ch;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, cw, ch);
  const P3 = (x, y, z) => iv.project(x, y, z, cw, ch);
  iv.hideU = BUILD.on ? BUILD.hide : null;
  if (BUILD.on) { BUILD.draw(ctx, d, (_d, x, y, z = 0) => P3(x, y, z) || [-9999, -9999], iv); return true; } else iv.setGhost(null, false);
  // exit signs over the doorways
  for (const e of d.exits) {
    const r = e.rect, q = P3((r[0] + r[2]) / 2, r[1] > 0.5 ? (r[1] + r[3]) / 2 : 0.3, r[1] > 0.5 ? 2.9 : 0.9); if (!q) continue;
    const t = 'EXIT  ' + e.label; ctx.font = '700 14px "Public Sans", sans-serif'; ctx.textAlign = 'center';
    const tw = ctx.measureText(t).width + 22;
    ctx.fillStyle = 'rgba(19,40,74,0.92)'; ctx.strokeStyle = '#c9a23a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(q[0] - tw / 2, q[1] - 13, tw, 26, 5); ctx.fill(); ctx.stroke();
    noteExit(ctx, q[0] - tw / 2, q[1] - 13, tw, 26, e === d.exits[0]);
    ctx.fillStyle = '#ffd76a'; ctx.fillText(t, q[0], q[1] + 5);
  }
  // what the staff are up to, and names for people close by
  for (const n of sc.npcs) { const q = P3(n.x, n.y, n.sit ? 1.45 : 1.95); if (q) drawActivity(ctx, n, q[0], q[1], W.t); }
  ctx.font = '600 13px "Public Sans", sans-serif'; ctx.textAlign = 'center';
  const tags: number[][] = []; // drawn name tags, so nearby ones stack instead of overlapping
  if (W.near && W.near.at && !W.dialogOpen) { // reserve the floating E prompt's spot so name tags step around it
    const q = P3(W.near.at[0], W.near.at[1], W.near.at[2]);
    if (q) { ctx.font = '650 13px "Public Sans", sans-serif'; const w = ctx.measureText(W.near.label).width + 44; ctx.font = '600 13px "Public Sans", sans-serif'; tags.push([q[0], q[1] - 12, w], [q[0], q[1] + 4, w]); }
  }
  for (const n of sc.npcs) {
    if (Math.hypot(n.x - G.S.px, n.y - G.S.py) > 2.6 || (W.near && W.near.npc === n && !W.dialogOpen)) continue; // the E prompt already names them
    const q = P3(n.x, n.y, n.sit ? 1.5 : 2.05); if (!q) continue;
    const ee = n.emp && G.S.employees.find(e => e.id === n.emp), star = ee && ee.eotmD != null && G.S.day - ee.eotmD < 30;
    const fresh = ee && ee.hiredDay != null && G.S.day - ee.hiredDay <= 7, ask = !!(ee && wantsWord(ee.id)), up = !star && !ask && !!ee && (ee as any).ready != null && !(ee as any).cof && !A.promoBlock(ee), recG = !star && !fresh && !ask && !up && ee ? recordOf(n.name) : '', t = star ? '★ ' + n.name + ' · Employee of the month' : ask ? n.name + ' · wants a word' : up ? n.name + ' · ready to move up' : fresh ? n.name + ' · New this week' : recG ? n.name + ' · ' + recG + ' champ' : n.name, tw = ctx.measureText(t).width + 14;
    let y = q[1]; for (let k = 0; k < 4 && tags.some(r => Math.abs(r[0] - q[0]) < (r[2] + tw) / 2 && Math.abs(r[1] - y) < 21); k++) y -= 22;
    tags.push([q[0], y, tw]);
    ctx.fillStyle = 'rgba(19,40,74,0.86)'; ctx.beginPath(); ctx.roundRect(q[0] - tw / 2, y - 22, tw, 20, 4); ctx.fill();
    ctx.fillStyle = star ? '#ffd76a' : ask ? '#ff9a8f' : up ? '#8ee0b0' : recG ? '#9fd8ff' : '#fff'; ctx.fillText(t, q[0], y - 8);
  }
  // what E does right now, floating over the thing it acts on
  if (W.near && W.near.at && !W.dialogOpen) {
    const q = P3(W.near.at[0], W.near.at[1], W.near.at[2]);
    if (q) {
      const t = W.near.label; ctx.font = '650 13px "Public Sans", sans-serif'; ctx.textAlign = 'left';
      const tw = ctx.measureText(t).width, w = tw + 44, x0 = q[0] - w / 2, y0 = q[1] - 30 + Math.sin(W.t * 4) * 2;
      ctx.fillStyle = 'rgba(19,34,61,0.94)'; ctx.strokeStyle = 'rgba(240,190,80,0.85)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(x0, y0, w, 28, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f0be50'; ctx.beginPath(); ctx.roundRect(x0 + 5, y0 + 4, 20, 20, 5); ctx.fill();
      ctx.fillStyle = '#13223d'; ctx.font = '800 12px "Public Sans", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('E', x0 + 15, y0 + 18.5);
      ctx.fillStyle = '#fff'; ctx.font = '650 13px "Public Sans", sans-serif'; ctx.textAlign = 'left'; ctx.fillText(t, x0 + 32, y0 + 18.5);
      ctx.fillStyle = 'rgba(19,34,61,0.94)'; ctx.beginPath(); ctx.moveTo(q[0] - 6, y0 + 28); ctx.lineTo(q[0] + 6, y0 + 28); ctx.lineTo(q[0], y0 + 35); ctx.fill();
    }
  }
  return true;
}
// drag to swing the room camera, wheel to zoom
let room3dHooked = false;
export function hookRoom3d() {
  if (room3dHooked) return; const cv = document.getElementById('world'); if (!cv) return; room3dHooked = true;
  let drag = null;
  cv.addEventListener('pointerdown', e => { if (!W.basis3d || BUILD.on) return; drag = { x: e.clientX, yaw: (window as any).__room3d?.yawOff || 0 }; });
  addEventListener('pointermove', e => { if (!drag) return; const iv = (window as any).__room3d; if (iv) iv.yawOff = clamp(drag.yaw - (e.clientX - drag.x) * 0.006, -0.75, 0.75); });
  addEventListener('pointerup', () => { drag = null; });
  cv.addEventListener('wheel', e => { if (!W.basis3d || BUILD.on || (G.S && G.S.scene === 'city')) return; e.preventDefault(); const iv = (window as any).__room3d; if (iv) iv.zoom = clamp(iv.zoom * (e.deltaY > 0 ? 1.1 : 0.9), 0.45, Math.max(1.6, (iv.w || 0) / 14)); }, { passive: false });
}
function cityWeather(ctx, cw, ch, dt) {
  const vx = W.wox == null ? 0 : C.ox - W.wox, vy = W.woy == null ? 0 : C.oy - W.woy; W.wox = C.ox; W.woy = C.oy;
  const big = Math.abs(vx) > 200 || Math.abs(vy) > 200;
  const w = drawWeather(ctx, cw, ch, dt, big ? 0 : vx, big ? 0 : vy);
  W.weather = w;
  const pn = document.getElementById('placeName');
  if (pn) { const base = pn.dataset.base || pn.textContent; pn.dataset.base = base; const t = w.kind === 'clear' ? base : `${base}, ${weatherLabel(w).toLowerCase()}`; if (pn.textContent !== t) pn.textContent = t; }
}
// Interior light: window light that warms through the afternoon and a soft vignette that frames the room.
// Painted once per size and half hour into a small canvas, then stretched, so it costs one drawImage a frame.
let RL: { k: string, cv: HTMLCanvasElement } | null = null;
function roomLight(cw: number, ch: number, h: number) {
  const w = Math.max(64, Math.round(cw / 4)), hh = Math.max(64, Math.round(ch / 4)), k = `${w}x${hh}@${Math.round(h * 2)}`;
  if (RL && RL.k === k) return RL.cv;
  const cv = RL?.cv || document.createElement('canvas'); cv.width = w; cv.height = hh;
  const g = cv.getContext('2d');
  g.clearRect(0, 0, w, hh);
  // daylight from the back windows (top of the screen); amber late in the day, gone at night
  const day = h >= 7 && h < 19, eve = h >= 16 && h < 20;
  if (day || eve) {
    const a = eve ? 0.16 * (1 - Math.max(0, h - 19)) : 0.09;
    const lg = g.createLinearGradient(0, 0, w * 0.35, hh * 0.9);
    lg.addColorStop(0, eve ? `rgba(255,170,90,${a})` : `rgba(255,246,225,${a})`); lg.addColorStop(1, 'rgba(255,240,220,0)');
    g.fillStyle = lg; g.fillRect(0, 0, w, hh);
  }
  const rg = g.createRadialGradient(w / 2, hh * 0.55, Math.min(w, hh) * 0.35, w / 2, hh * 0.55, Math.hypot(w, hh) * 0.62);
  const night = h >= 20 || h < 6;
  rg.addColorStop(0, 'rgba(8,12,28,0)'); rg.addColorStop(1, `rgba(8,12,28,${night ? 0.5 : 0.32})`);
  g.fillStyle = rg; g.fillRect(0, 0, w, hh);
  RL = { k, cv }; return cv;
}
function dayTint(ctx, cw, ch, exterior) {
  const h = G.S.hour; let tint = null;
  if (exterior) {
    if (exterior === 'city') { if (h >= 16.5 && h < 20) tint = `rgba(255,130,50,${Math.sin((h - 16.5) / 3.5 * Math.PI) * 0.14})`; }
    else if (h >= 17 && h < 19.5) tint = `rgba(255,140,60,${(h - 17) / 2.5 * 0.16})`;
    else if (h >= 19.5) tint = `rgba(12,20,58,${Math.min(0.62, 0.3 + (h - 19.5) * 0.12)})`;
    else if (h < 6) tint = 'rgba(12,20,58,0.55)'; else if (h < 8) tint = 'rgba(255,190,140,0.10)';
  } else if (h >= 21) tint = `rgba(16,26,70,${Math.min(0.25, (h - 21) * 0.06)})`;
  if (tint) { ctx.fillStyle = tint; ctx.fillRect(0, 0, cw, ch); }
  if (!exterior) ctx.drawImage(roomLight(cw, ch, h), 0, 0, cw, ch);
  if (W.fade > 0) { ctx.fillStyle = `rgba(14,20,30,${W.fade})`; ctx.fillRect(0, 0, cw, ch); }
}

export function worldLoop(ts) {
  if (!W.running) return;
  requestAnimationFrame(worldLoop); // queue first: one bad frame must never stop the loop
  try { worldFrame(ts); } catch (e) { console.error(e); }
}
function worldFrame(ts) {
  const dt = Math.min(0.05, (ts - (W.last || ts)) / 1000); W.last = ts; W.t += dt;
  if (BUILD.tick) BUILD.tick();
  if (W.fade > 0) W.fade = Math.max(0, W.fade - dt * 3);
  const cv = document.getElementById('world'), ctx = cv.getContext('2d');
  const dpr = window.devicePixelRatio || 1, cw = cv.clientWidth, ch = cv.clientHeight;
  if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
  const kh = document.getElementById('keysHint'); if (kh) { const t = G.S && G.S.scene === 'city' ? cityKeysHint() : 'WASD to walk · E to interact · Tab for desk · P to pause · ? all keys'; if (kh.textContent !== t) kh.textContent = t; }
  if (G.S && G.S.scene === 'city') { showRoom3d(false); W.basis3d = null; }
  if (G.S && G.S.scene === 'city' && C.car) { tickCity(dt); updateCity(dt); drawCity(ctx, cw, ch, dpr); if (!city3dOn() || C.loading) { dayTint(ctx, cw, ch, 'city'); drawCityLights(ctx, cw, ch); } cityWeather(ctx, cw, ch, dt); drawCityMap(ctx, cw, ch, dpr); }
  else if (hide3d() || W.scene) { updateWorld(dt); if (W.scene) { if (!(room3dWanted() && drawWorld3d(ctx, cw, ch, dpr, dt))) { showRoom3d(false); W.basis3d = null; drawWorld(ctx, cw, ch, dpr); } } }
  else { ctx.fillStyle = '#17202b'; ctx.fillRect(0, 0, cv.width, cv.height); }
}

/** The quick game whose office record this person holds, if any (records are kept by first name). */
function recordOf(full: string): string { const f = full.split(' ')[0], r = (G.S as any).qgRec || {}; for (const k in r) if (r[k] && r[k].who === f) return qgName(k); return ''; }
