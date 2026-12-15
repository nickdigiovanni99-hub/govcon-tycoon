// GovCon Tycoon: world mode (top-down RPG)
const TS = 40;
const W = { scene: null, keys: {}, t: 0, dir: 'down', moving: false, cam: { x: 0, y: 0 }, running: false, last: 0, near: null, dialogOpen: false, fade: 0, fadeTo: null };

function grid(rows) { return rows.map(r => r.split('')); }
function roomRows(w, h, doorX) {
  const rows = [];
  for (let y = 0; y < h; y++) {
    let r = '';
    for (let x = 0; x < w; x++) {
      if (y < 2) r += '#';
      else if (y === h - 1) r += x === doorX ? 'D' : '#';
      else r += (x === 0 || x === w - 1) ? '#' : '.';
    }
    rows.push(r);
  }
  return rows;
}
function isWeekend() { const d = gameDate(S.day).getDay(); return d === 0 || d === 6; }
function todaysAgency() { return AGENCIES[(S.day * 7) % AGENCIES.length]; }

// ---------- scenes ----------
const SCENES = {
  apartment() {
    const w = 12, h = 9;
    return { name: 'Your apartment', w, h, map: grid(roomRows(w, h, 6)), floor: 'wood', wall: '#c9d3d8', doors: [{ x: 6, y: 8, to: 'street', sx: 3.5, sy: 11.5 }],
      objs: [
        { type: 'window', x: 2, y: 0.4, w: 2, h: 1.2 }, { type: 'window', x: 8, y: 0.4, w: 2, h: 1.2 },
        { type: 'rug', x: 4, y: 4, w: 4, h: 3, color: '#5f7d8c' },
        { type: 'bed', x: 1, y: 2, w: 2, h: 3, solid: true, act: { label: 'Sleep until morning', fn: () => confirmSleep() } },
        { type: 'counter', x: 4, y: 2, w: 3, h: 1, solid: true },
        { type: 'desk', x: 8, y: 2, w: 3, h: 1, solid: true, laptop: true, act: { label: 'Open laptop (Desk mode)', fn: () => setMode('desk') } },
        { type: 'couch', x: 1, y: 6, w: 3, h: 1, solid: true, color: '#7a5a8a' },
        { type: 'plant', x: 10, y: 6, w: 1, h: 1, solid: true },
      ], npcs: [] };
  },
  street() {
    const w = 40, h = 20;
    const map = []; for (let y = 0; y < h; y++) { const r = []; for (let x = 0; x < w; x++) r.push(y === 0 || x === 0 || x === w - 1 || y === h - 1 ? '#' : '.'); map.push(r); }
    const bl = [
      { x: 1, y: 1, w: 6, h: 9, name: 'The Ellington Apartments', color: '#a65d43', roof: '#5b3a2e', to: 'apartment', sx: 6, sy: 7 },
      { x: 8, y: 3, w: 6, h: 7, name: 'Iron District Gym', color: '#3a3f47', roof: '#22252a', to: 'gym', sx: 7, sy: 8, accent: '#e0b23a' },
      { x: 15, y: 4, w: 5, h: 6, name: 'Daily Grind Coffee', color: '#e8d9bd', roof: '#6b4a32', to: 'coffee', sx: 6, sy: 7, accent: '#2f6b4f' },
      { x: 21, y: 1, w: 7, h: 9, name: 'Ballston Tower', color: '#8fb3c7', roof: '#3d5566', to: 'office', sx: 0, sy: 0, glass: true },
      { x: 29, y: 1, w: 10, h: 9, name: 'Federal Center', color: '#e7e2d6', roof: '#8a8678', to: 'agency', sx: 8, sy: 9, columns: true },
    ];
    const doors = [];
    bl.forEach(b => {
      for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) map[y][x] = 'B';
      const dx = b.x + Math.floor(b.w / 2); b.dx = dx;
      map[b.y + b.h - 1][dx] = 'D';
      doors.push({ x: dx, y: b.y + b.h - 1, to: b.to, sx: b.sx, sy: b.sy, name: b.name });
    });
    const objs = [];
    [[3, 16], [7, 17], [12, 16], [26, 17], [33, 16], [37, 17], [18, 18]].forEach(([x, y]) => { objs.push({ type: 'tree', x, y, w: 1, h: 1, solid: true }); map[y][x] = 'T'; });
    objs.push({ type: 'fountain', x: 19, y: 15, w: 3, h: 2, solid: true });
    for (let y = 15; y < 17; y++) for (let x = 19; x < 22; x++) map[y][x] = 'T';
    objs.push({ type: 'bench', x: 9, y: 15, w: 2, h: 1, solid: false }, { type: 'bench', x: 29, y: 15, w: 2, h: 1, solid: false });
    objs.push({ type: 'busstop', x: 14, y: 14, w: 2, h: 1, solid: false });
    return { name: 'Clarendon Blvd', w, h, map, outdoor: true, buildings: bl, doors, objs, npcs: streetNPCs() };
  },
  gym() {
    const w = 14, h = 10;
    const npcs = [{ name: 'Coach Dre', role: 'Trainer', x: 11.5, y: 4.5, dir: 'left', look: { skin: '#5e3a24', hair: 'Buzz', hairColor: '#1c1a19', outfit: 'Polo', outfitColor: '#c0392b' },
      talk: () => ({ text: pick(['Energy is a muscle. Train it and you get more of it. Every five sessions, you will feel it.', 'Founders who skip the gym burn out by year two. Do not be that founder.', 'One workout a day. Recovery is training too.']) }) }];
    if (S.day % 3 === 0) npcs.push({ name: pick(FIRST) + ' ' + pick(LAST), role: 'VP of Growth, ' + pick(PRIMES), x: 3.5, y: 7.2, dir: 'right', look: randomLookSeed(S.day),
      talk: () => ({ text: 'You run a small business? We always need small business partners for our set-aside quota. Let us grab a coffee sometime.', choices: [{ label: 'Pitch your company (15 energy, 2h)', fn: () => doAction('network') }] }) });
    return { name: 'Iron District Gym', w, h, map: grid(roomRows(w, h, 7)), floor: 'rubber', wall: '#4a4f57', doors: [{ x: 7, y: 9, to: 'street', sx: 11.5, sy: 11.5 }],
      objs: [
        { type: 'mirror', x: 1, y: 0.3, w: 12, h: 1.4 },
        ...[2, 4, 6].map(x => ({ type: 'treadmill', x, y: 2, w: 1, h: 2, solid: true, act: { label: 'Work out (15 energy, 90 min)', fn: () => doAction('workout') } })),
        { type: 'rack', x: 9, y: 2, w: 3, h: 1, solid: true, act: { label: 'Lift weights (15 energy, 90 min)', fn: () => doAction('workout') } },
        { type: 'bench', x: 9, y: 5, w: 2, h: 1, solid: true, press: true, act: { label: 'Bench press (15 energy, 90 min)', fn: () => doAction('workout') } },
        { type: 'mat', x: 2, y: 5, w: 4, h: 2 },
        { type: 'water', x: 12, y: 7, w: 1, h: 1, solid: true },
      ], npcs };
  },
  coffee() {
    const w = 12, h = 9;
    const npcs = [
      { name: 'Mo', role: 'Barista', r: 2.8, x: 6.5, y: 2.2, dir: 'down', look: { skin: '#d39b72', hair: 'Bun', hairColor: '#4a2f1d', outfit: 'Polo', outfitColor: '#2f6b4f' },
        talk: () => ({ text: 'The usual? Half the Beltway runs on our cold brew.', choices: [{ label: 'Buy a coffee ($6, +10 energy)', fn: () => doAction('coffee') }] }) },
      { name: randomNameSeed(S.day + 1), role: 'Industry BD lead', x: 2.5, y: 5.2, dir: 'right', look: randomLookSeed(S.day + 1),
        talk: () => ({ text: 'Half of this coffee shop is cleared and the other half is trying to be. Who are you with?', choices: [{ label: 'Network (15 energy, 2h)', fn: () => doAction('network') }] }) },
    ];
    if (S.day % 2 === 1) npcs.push({ name: randomNameSeed(S.day + 2), role: 'Job seeker', x: 9.5, y: 6.2, dir: 'left', look: randomLookSeed(S.day + 2),
      talk: () => ({ text: 'I am looking for my next role. Are you hiring?', choices: [{ label: 'Take their resume', fn: () => { const c = genCandidate(); c.name = randomNameSeed(S.day + 2); c.look = randomLookSeed(S.day + 2); c.met = true; S.candidates.unshift(c); toast(`${c.name} added to your hiring market`); afterAction(); } }] }) });
    return { name: 'Daily Grind Coffee', w, h, map: grid(roomRows(w, h, 6)), floor: 'tile', wall: '#d8c3a0', doors: [{ x: 6, y: 8, to: 'street', sx: 17.5, sy: 11.5 }],
      objs: [
        { type: 'menu', x: 4, y: 0.3, w: 4, h: 1.2 }, { type: 'window', x: 1, y: 0.4, w: 2, h: 1.2 }, { type: 'window', x: 9, y: 0.4, w: 2, h: 1.2 },
        { type: 'counter', x: 3, y: 3, w: 6, h: 1, solid: true, espresso: true },
        { type: 'table', x: 1.5, y: 5.5, w: 1, h: 1, solid: true }, { type: 'table', x: 8.5, y: 5.5, w: 1, h: 1, solid: true }, { type: 'table', x: 5, y: 6, w: 1, h: 1, solid: true },
        { type: 'plant', x: 10, y: 2, w: 1, h: 1, solid: true }, { type: 'plant', x: 1, y: 2, w: 1, h: 1, solid: true },
      ], npcs };
  },
  agency() {
    const w = 18, h = 12, ag = todaysAgency(), closed = isWeekend();
    const npcs = [{ name: 'Officer Hale', role: 'Federal Protective Service', x: 3.5, y: 8.2, dir: 'right', look: { skin: '#b07650', hair: 'Buzz', hairColor: '#1c1a19', outfit: 'Suit', outfitColor: '#20242c' },
      talk: () => ({ text: closed ? 'Building is closed on weekends. Come back Monday.' : `Visitor badge? Today's industry day is hosted by ${ag.name}. Main hall, straight ahead.` }) }];
    if (!closed) npcs.push({ name: randomNameSeed(S.day * 3), role: `Contracting Officer, ${ag.name}`, x: 13.5, y: 4.5, dir: 'down', look: randomLookSeed(S.day * 3),
      talk: () => ({ text: `I cannot talk about active solicitations, but I can tell you what ${ag.name} cares about. Read our forecast and show up to industry days. Relationship today: ${Math.round(S.relations[ag.id])}/100.`,
        choices: [{ label: 'Ask about their priorities (8 energy, 1h)', fn: () => doAction('research', ag.id) }] }) });
    return { name: 'Federal Center', w, h, map: grid(roomRows(w, h, 9)), floor: 'marble', wall: '#e9e4d8', doors: [{ x: 9, y: 11, to: 'street', sx: 33.5, sy: 11.5 }],
      objs: [
        { type: 'seal', x: 7, y: 5, w: 4, h: 4 },
        { type: 'flag', x: 1, y: 1.2, w: 1, h: 1, solid: true, color: '#b22234' }, { type: 'flag', x: 16, y: 1.2, w: 1, h: 1, solid: true, color: ag.color },
        { type: 'banner', x: 6, y: 0.2, w: 6, h: 1.4, text: closed ? 'Closed for the weekend' : `${ag.name} industry day` },
        { type: 'podium', x: 8.5, y: 2.2, w: 1, h: 1, solid: true, act: closed ? null : { label: 'Attend the industry day (20 energy, 3h)', fn: () => { if (S.hour < 9 || S.hour > 15) { toast('Industry days run 9 AM to 3 PM.', 'bad'); return; } doAction('industryDay', ag.id); } } },
        { type: 'securityDesk', x: 1, y: 7, w: 2, h: 2, solid: true },
        { type: 'plant', x: 1, y: 3, w: 1, h: 1, solid: true }, { type: 'plant', x: 16, y: 3, w: 1, h: 1, solid: true },
        { type: 'chairs', x: 4, y: 3.5, w: 4, h: 1 }, { type: 'chairs', x: 10, y: 3.5, w: 3, h: 1 },
      ], npcs };
  },
  office() {
    const o = office();
    const size = { cowork: [14, 10], suite: [18, 12], floor: [26, 16], hq: [30, 20] }[o.id] || [14, 10];
    const w = size[0], h = size[1], dx = Math.floor(w / 2);
    const objs = [{ type: 'window', x: 1, y: 0.4, w: w - 2, h: 1.2, wide: true }];
    const desks = [];
    // player's desk / corner office
    objs.push({ type: 'desk', x: w - 4, y: 2, w: 3, h: 1, solid: true, laptop: true, exec: true, act: { label: 'Sit at your desk (Desk mode)', fn: () => setMode('desk') } });
    if (o.id !== 'cowork') {
      objs.push({ type: 'glass', x: w - 5, y: 2, w: 0.2, h: 3 });
      objs.push({ type: 'meeting', x: 2, y: 2.5, w: 4, h: 2, solid: true });
    }
    if (o.id === 'floor' || o.id === 'hq') objs.push({ type: 'counter', x: w - 6, y: h - 3, w: 4, h: 1, solid: true, espresso: true }, { type: 'couch', x: w - 6, y: h - 5, w: 3, h: 1, solid: true, color: '#3f6f6a' });
    // desk grid
    const x0 = o.id === 'cowork' ? 2 : 2, y0 = o.id === 'cowork' ? 3 : 6;
    const cols = Math.floor((w - (o.id === 'floor' || o.id === 'hq' ? 9 : 4)) / 3), rows = Math.floor((h - y0 - 2) / 2);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) desks.push({ x: x0 + c * 3, y: y0 + r * 2 });
    const present = isWeekend() ? [] : S.employees.filter(e => e.mode === 'onsite' || (e.mode === 'hybrid' && [2, 3, 4].includes(gameDate(S.day).getDay())));
    desks.slice(0, Math.max(o.seats ? Math.min(o.seats, desks.length) : 0, 0)).forEach((d, i) => objs.push({ type: 'workdesk', x: d.x, y: d.y, w: 2, h: 1, solid: true, cube: o.id !== 'cowork' }));
    const npcs = present.slice(0, desks.length).map((e, i) => ({ emp: e.id, name: e.name, role: titleOf(e), x: desks[i].x + 1, y: desks[i].y + 1.85, dir: 'up', seated: false, look: e.look,
      talk: () => empDialog(e) }));
    objs.push({ type: 'plant', x: 1, y: 2, w: 1, h: 1, solid: true }, { type: 'plant', x: 1, y: h - 2, w: 1, h: 1, solid: true });
    return { name: `${S.player.company}, ${o.name.toLowerCase()}`, w, h, map: grid(roomRows(w, h, dx)), floor: o.id === 'cowork' ? 'wood' : 'carpet', wall: '#dfe4e6',
      doors: [{ x: dx, y: h - 1, to: 'street', sx: 24.5, sy: 11.5 }], objs, npcs };
  },
};
function hashStr(n) { let x = Math.sin(n * 9301 + 49297) * 233280; return x - Math.floor(x); }
function randomNameSeed(n) { return FIRST[Math.floor(hashStr(n) * FIRST.length)] + ' ' + LAST[Math.floor(hashStr(n + 0.5) * LAST.length)]; }
function randomLookSeed(n) { const h = k => hashStr(n + k); return { skin: LOOK.skin[Math.floor(h(1) * 6)], hair: LOOK.hair[Math.floor(h(2) * 7)], hairColor: LOOK.hairColor[Math.floor(h(3) * 7)], outfit: LOOK.outfit[Math.floor(h(4) * 5)], outfitColor: LOOK.outfitColor[Math.floor(h(5) * 7)] }; }
function streetNPCs() {
  const list = [];
  for (let i = 0; i < 5; i++) {
    const sd = S.day * 10 + i;
    list.push({ name: randomNameSeed(sd), role: 'Commuter', x: 3 + hashStr(sd) * 34, y: 14.5 + (i % 2) * 3.5 * hashStr(sd + 2), dir: 'down', look: randomLookSeed(sd), wander: true, vx: (hashStr(sd + 3) - 0.5) * 1.6, vy: 0,
      talk: () => ({ text: pick(['Is it just me, or is every building around here a contractor?', 'Did you see the new forecast? Everyone is chasing the same cyber recompete.', 'I am on my way to an orals presentation. Wish me luck.', 'Continuing resolution again. Nobody is awarding anything until spring.']) }) });
  }
  return list;
}
function empDialog(e) {
  const mood = e.morale > 75 ? 'happy' : e.morale > 50 ? 'steady' : e.morale > 30 ? 'frustrated' : 'about to quit';
  const lines = {
    happy: ['Honestly, best job I have had. The team is great.', 'Things are moving. I like that you are building something real.'],
    steady: ['Busy week, but it is fine.', 'Could use a little more direction on priorities, but I am good.'],
    frustrated: ['I feel like I am on the bench more than I am working.', 'I was promised a hybrid schedule, and it is not working for me.'],
    'about to quit': ['Can we talk? I have been getting a lot of recruiter calls.', 'I am not sure this is working out.'],
  };
  const asg = e.assign.startsWith('c:') ? (S.contracts.find(c => 'c:' + c.id === e.assign) || {}).title : WORKSTREAMS[e.assign].name;
  return { text: `${pick(lines[mood])}\n\nMorale ${Math.round(e.morale)} (${mood}). Working on: ${asg}.`, choices: [{ label: 'Chat and check in (5 energy)', fn: () => doAction('talk', e.id) }] };
}

// ---------- engine ----------
function enterScene(id, sx, sy) {
  if (id === 'office' && S.office === 'home') { showDialog({ name: 'Ballston Tower', role: 'Leasing office', text: 'Office space available. Lease coworking desks or a suite from the Office app on your laptop, then come back.' }); return; }
  S.scene = id; W.scene = SCENES[id]();
  if (sx) { S.px = sx; S.py = sy; }
  else { const d = W.scene.doors[0]; S.px = d.x + 0.5; S.py = d.y - 0.6; }
  W.fade = 1; W.dir = id === 'street' ? 'down' : 'up';
  document.getElementById('placeName').textContent = W.scene.name;
}
function solidAt(x, y) {
  const sc = W.scene, tx = Math.floor(x), ty = Math.floor(y);
  if (tx < 0 || ty < 0 || tx >= sc.w || ty >= sc.h) return true;
  const c = sc.map[ty][tx];
  if (c === '#' || c === 'B' || c === 'T') return true;
  for (const o of sc.objs) if (o.solid && x >= o.x && x < o.x + o.w && y >= o.y + (o.h > 1 ? 0.3 : 0) && y < o.y + o.h) return true;
  for (const n of sc.npcs) if (Math.abs(n.x - x) < 0.35 && Math.abs(n.y - 0.15 - y) < 0.3) return true;
  return false;
}
function canStand(x, y) { const r = 0.22; return !solidAt(x - r, y) && !solidAt(x + r, y) && !solidAt(x - r, y - 0.2) && !solidAt(x + r, y - 0.2); }

function interactables() {
  const out = [], sc = W.scene;
  sc.objs.forEach(o => { if (o.act) out.push({ x: o.x + o.w / 2, y: o.y + o.h / 2 + 0.3, label: o.act.label, fn: o.act.fn, r: Math.max(o.w, o.h) / 2 + 0.9 }); });
  sc.npcs.forEach(n => out.push({ x: n.x, y: n.y, label: 'Talk to ' + n.name.split(' ')[0], fn: () => { const d = n.talk(); showDialog({ name: n.name, role: n.role, text: d.text, choices: d.choices, look: n.look }); }, r: n.r || 1.25 }));
  if (sc.outdoor) sc.doors.forEach(d => out.push({ x: d.x + 0.5, y: d.y + 1, label: 'Enter ' + d.name, fn: () => { const t = d; enterScene(t.to, t.sx, t.sy); }, r: 1.1 }));
  return out;
}
function updateWorld(dt) {
  if (W.dialogOpen || !W.scene) return;
  const k = W.keys; let vx = 0, vy = 0;
  if (k.ArrowLeft || k.a || k.left) vx -= 1; if (k.ArrowRight || k.d || k.right) vx += 1;
  if (k.ArrowUp || k.w || k.up) vy -= 1; if (k.ArrowDown || k.s || k.down) vy += 1;
  W.moving = !!(vx || vy);
  if (W.moving) {
    const len = Math.hypot(vx, vy), sp = 4.3 * dt; vx = vx / len * sp; vy = vy / len * sp;
    W.dir = Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? 'left' : 'right') : (vy < 0 ? 'up' : 'down');
    if (canStand(S.px + vx, S.py)) S.px += vx;
    if (canStand(S.px, S.py + vy)) S.py += vy;
  }
  // doors (interior: walk into bottom door)
  if (!W.scene.outdoor) {
    const d = W.scene.doors.find(d => Math.floor(S.px) === d.x && S.py > d.y - 0.15);
    if (d) { enterScene(d.to, d.sx, d.sy); return; }
  } else {
    const d = W.scene.doors.find(d => Math.floor(S.px) === d.x && S.py < d.y + 1.15 && S.py > d.y + 0.5 && W.dir === 'up' && W.moving);
    if (d) { if (d.to === 'office' && S.office === 'home') { S.py += 0.3; enterScene('office'); } else enterScene(d.to, d.sx, d.sy); return; }
  }
  W.scene.npcs.forEach(n => {
    if (!n.wander) return;
    n.x += n.vx * dt; if (n.x < 2 || n.x > 38) n.vx *= -1; n.dir = n.vx < 0 ? 'left' : 'right'; n.moving = true;
  });
  // nearest interactable
  let best = null, bd = 99;
  interactables().forEach(i => { const d = Math.hypot(i.x - S.px, i.y - S.py); if (d < i.r && d < bd) { bd = d; best = i; } });
  W.near = best;
  const pr = document.getElementById('prompt');
  if (best) { pr.hidden = false; pr.querySelector('span').textContent = best.label; } else pr.hidden = true;
}
function interact() { if (W.near && !W.dialogOpen) W.near.fn(); }

// ---------- rendering ----------
const FLOORS = {
  wood: (c, x, y) => { c.fillStyle = (x + y) % 2 ? '#b98a5e' : '#b3845a'; c.fillRect(0, 0, TS, TS); c.strokeStyle = 'rgba(80,50,30,0.25)'; c.lineWidth = 1; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(0, i * 10 + 0.5); c.lineTo(TS, i * 10 + 0.5); c.stroke(); } c.beginPath(); c.moveTo(((x * 13 + y * 7) % 4) * 10 + 0.5, 0); c.lineTo(((x * 13 + y * 7) % 4) * 10 + 0.5, 10); c.stroke(); },
  tile: (c, x, y) => { c.fillStyle = (x + y) % 2 ? '#efe7d8' : '#2f3a3a'; c.fillRect(0, 0, TS, TS); },
  rubber: (c, x, y) => { c.fillStyle = '#2d3036'; c.fillRect(0, 0, TS, TS); c.fillStyle = 'rgba(255,255,255,0.04)'; for (let i = 0; i < 6; i++) c.fillRect((i * 17 + x * 7) % TS, (i * 23 + y * 11) % TS, 2, 2); },
  marble: (c, x, y) => { c.fillStyle = (x + y) % 2 ? '#e6e1d6' : '#ddd7ca'; c.fillRect(0, 0, TS, TS); c.strokeStyle = 'rgba(150,140,120,0.25)'; c.strokeRect(0.5, 0.5, TS - 1, TS - 1); },
  carpet: (c, x, y) => { c.fillStyle = '#5d6b78'; c.fillRect(0, 0, TS, TS); c.fillStyle = 'rgba(255,255,255,0.05)'; if ((x + y) % 2) c.fillRect(0, 0, TS, TS); },
};
function drawWorld(ctx, cw, ch, dpr) {
  const sc = W.scene, z = Math.min(1.6, Math.max(0.8, ch / (TS * 11.5)));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = sc.outdoor ? '#3e6b45' : '#1c2226'; ctx.fillRect(0, 0, cw, ch);
  const vw = cw / z, vh = ch / z;
  let cx = S.px * TS - vw / 2, cy = (S.py - 0.6) * TS - vh / 2;
  if (sc.w * TS > vw) cx = clamp(cx, 0, sc.w * TS - vw); else cx = (sc.w * TS - vw) / 2;
  if (sc.h * TS > vh) cy = clamp(cy, 0, sc.h * TS - vh); else cy = (sc.h * TS - vh) / 2;
  ctx.setTransform(z * dpr, 0, 0, z * dpr, -cx * z * dpr, -cy * z * dpr);
  sc.outdoor ? drawStreetGround(ctx, sc) : drawRoom(ctx, sc);
  // y-sorted drawables
  const items = [];
  sc.objs.forEach(o => items.push({ y: o.y + o.h, fn: () => drawObj(ctx, o) }));
  if (sc.buildings) sc.buildings.forEach(b => items.push({ y: b.y + b.h, fn: () => drawBuilding(ctx, b) }));
  sc.npcs.forEach(n => items.push({ y: n.y, fn: () => { drawPerson(ctx, n.x * TS, n.y * TS, n.look, { dir: n.dir, t: W.t + n.x, moving: n.moving }); } }));
  items.push({ y: S.py, fn: () => drawPerson(ctx, S.px * TS, S.py * TS, S.player.look, { dir: W.dir, t: W.t, moving: W.moving }) });
  items.sort((a, b) => a.y - b.y).forEach(i => i.fn());
  // name tags for nearby npcs
  ctx.font = '600 11px "Public Sans", sans-serif'; ctx.textAlign = 'center';
  sc.npcs.forEach(n => { if (Math.hypot(n.x - S.px, n.y - S.py) < 3) { const t = n.name; const tw = ctx.measureText(t).width + 10; ctx.fillStyle = 'rgba(16,24,32,0.75)'; rr(ctx, n.x * TS - tw / 2, n.y * TS - 72, tw, 16, 8); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(t, n.x * TS, n.y * TS - 60); } });
  // outdoor lighting by hour
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (sc.outdoor) {
    const h = S.hour; let tint = null;
    if (h >= 17 && h < 19.5) tint = `rgba(255,140,60,${(h - 17) / 2.5 * 0.18})`;
    else if (h >= 19.5) tint = `rgba(20,30,80,${Math.min(0.45, 0.18 + (h - 19.5) * 0.08)})`;
    else if (h < 8) tint = 'rgba(255,190,140,0.12)';
    if (tint) { ctx.fillStyle = tint; ctx.fillRect(0, 0, cw, ch); }
  }
  const g = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.35, cw / 2, ch / 2, Math.max(cw, ch) * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.35)'); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
  if (W.fade > 0) { ctx.fillStyle = `rgba(10,14,18,${W.fade})`; ctx.fillRect(0, 0, cw, ch); }
}
function drawRoom(ctx, sc) {
  for (let y = 0; y < sc.h; y++) for (let x = 0; x < sc.w; x++) {
    const c = sc.map[y][x];
    ctx.save(); ctx.translate(x * TS, y * TS);
    if (c === '.' || c === 'D') { FLOORS[sc.floor](ctx, x, y); if (c === 'D') { ctx.fillStyle = 'rgba(255,230,160,0.35)'; ctx.fillRect(4, 10, TS - 8, TS - 10); ctx.fillStyle = '#6b4a32'; ctx.fillRect(2, TS - 6, TS - 4, 6); } }
    ctx.restore();
  }
  // back wall
  ctx.fillStyle = sc.wall; ctx.fillRect(TS, 0, (sc.w - 2) * TS, 2 * TS);
  ctx.fillStyle = shade(sc.wall, -0.12); ctx.fillRect(TS, 2 * TS - 8, (sc.w - 2) * TS, 8);
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(TS, 2 * TS, (sc.w - 2) * TS, 6);
  // side + bottom walls (tops)
  const top = '#2a3136';
  ctx.fillStyle = top; ctx.fillRect(0, 0, TS, sc.h * TS); ctx.fillRect((sc.w - 1) * TS, 0, TS, sc.h * TS);
  for (let x = 0; x < sc.w; x++) if (sc.map[sc.h - 1][x] === '#') ctx.fillRect(x * TS, (sc.h - 1) * TS + 14, TS, TS - 14);
  ctx.fillStyle = shade(sc.wall, -0.3); for (let x = 0; x < sc.w; x++) if (sc.map[sc.h - 1][x] === '#') ctx.fillRect(x * TS, (sc.h - 1) * TS + 8, TS, 6);
  ctx.fillStyle = '#20272b'; ctx.fillRect(0, 0, sc.w * TS, 6);
}
function drawStreetGround(ctx, sc) {
  ctx.fillStyle = '#4f8a55'; ctx.fillRect(0, 0, sc.w * TS, sc.h * TS);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 400; i++) { const x = hashStr(i) * sc.w * TS, y = hashStr(i + 0.3) * sc.h * TS; ctx.fillRect(x, y, 2, 3); }
  // sidewalks
  ctx.fillStyle = '#cfcac0'; ctx.fillRect(0, 10 * TS, sc.w * TS, 2 * TS); ctx.fillRect(0, 14 * TS, sc.w * TS, TS);
  ctx.strokeStyle = 'rgba(0,0,0,0.08)'; ctx.lineWidth = 1;
  for (let x = 0; x < sc.w * 2; x++) { ctx.beginPath(); ctx.moveTo(x * TS / 2, 10 * TS); ctx.lineTo(x * TS / 2, 12 * TS); ctx.moveTo(x * TS / 2, 14 * TS); ctx.lineTo(x * TS / 2, 15 * TS); ctx.stroke(); }
  // road
  ctx.fillStyle = '#3b3f45'; ctx.fillRect(0, 12 * TS, sc.w * TS, 2 * TS);
  ctx.fillStyle = '#e9c547'; for (let x = 0; x < sc.w; x++) ctx.fillRect(x * TS + 6, 13 * TS - 2, 24, 4);
  ctx.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++) ctx.fillRect(24 * TS + i * 9, 12 * TS + 4, 5, 2 * TS - 8);
  // plaza paths
  ctx.fillStyle = '#d8d2c4'; ctx.fillRect(18 * TS, 15 * TS, 5 * TS, 4 * TS);
  ctx.fillStyle = '#2f4f35'; ctx.fillRect(0, 0, sc.w * TS, TS); ctx.fillRect(0, (sc.h - 1) * TS, sc.w * TS, TS);
}
function drawBuilding(ctx, b) {
  const x = b.x * TS, y = b.y * TS, w = b.w * TS, h = b.h * TS;
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x + 6, y + 8, w, h);
  ctx.fillStyle = b.color; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = b.roof; ctx.fillRect(x - 4, y - 4, w + 8, 22);
  // windows
  if (b.glass) {
    for (let i = 0; i < b.w * 2; i++) for (let j = 0; j < b.h * 2 - 3; j++) { ctx.fillStyle = (i + j) % 3 ? '#a9cbe0' : '#cfe6f2'; ctx.fillRect(x + 4 + i * TS / 2, y + 24 + j * TS / 2, TS / 2 - 4, TS / 2 - 4); }
  } else if (b.columns) {
    ctx.fillStyle = '#d6cfbf'; ctx.beginPath(); ctx.moveTo(x - 4, y + 40); ctx.lineTo(x + w / 2, y + 14); ctx.lineTo(x + w + 4, y + 40); ctx.fill();
    for (let i = 0; i < 8; i++) { ctx.fillStyle = '#f5f1e8'; ctx.fillRect(x + 14 + i * (w - 28) / 7 - 6, y + 50, 12, h - 90); ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(x + 14 + i * (w - 28) / 7 + 2, y + 50, 4, h - 90); }
    ctx.fillStyle = '#bdb6a6'; ctx.fillRect(x, y + h - 40, w, 8);
  } else {
    for (let i = 0; i < b.w; i++) for (let j = 0; j < b.h - 2; j++) { ctx.fillStyle = (S.hour > 19 && (i + j) % 2) ? '#f7d774' : '#9ec3d6'; ctx.fillRect(x + i * TS + 8, y + 30 + j * TS, TS - 16, TS - 18); ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(x + i * TS + 8, y + 30 + j * TS, 6, TS - 18); }
  }
  // door + awning
  const dx = b.dx * TS, dy = (b.y + b.h - 1) * TS;
  ctx.fillStyle = b.accent || shade(b.roof, 0.1); ctx.fillRect(dx - 14, dy - 8, TS + 28, 12);
  ctx.fillStyle = '#2a2220'; ctx.fillRect(dx + 6, dy + 6, TS - 12, TS - 6);
  ctx.fillStyle = 'rgba(255,220,150,0.5)'; ctx.fillRect(dx + 10, dy + 10, TS - 20, TS - 14);
  // sign
  ctx.font = '700 12px "Public Sans", sans-serif'; ctx.textAlign = 'center';
  const tw = ctx.measureText(b.name).width + 16;
  ctx.fillStyle = 'rgba(20,26,32,0.85)'; rr(ctx, x + w / 2 - tw / 2, dy - 34, tw, 20, 4); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillText(b.name, x + w / 2, dy - 20);
  if (b.to === 'office' && S.office !== 'home') { ctx.font = '800 12px "Public Sans", sans-serif'; const cw2 = ctx.measureText(S.player.company).width + 16; ctx.fillStyle = '#d4a72c'; rr(ctx, x + w / 2 - cw2 / 2, dy - 60, cw2, 20, 4); ctx.fill(); ctx.fillStyle = '#1b1404'; ctx.fillText(S.player.company, x + w / 2, dy - 46); }
}
function drawObj(c, o) {
  const x = o.x * TS, y = o.y * TS, w = o.w * TS, h = o.h * TS;
  const sh = () => { c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(x + 3, y + h - 4, w, 6); };
  switch (o.type) {
    case 'window': c.fillStyle = '#7d9aa8'; c.fillRect(x, y, w, h); c.fillStyle = S.hour > 19 ? '#1d2a4a' : '#bfe0ef'; c.fillRect(x + 4, y + 4, w - 8, h - 8); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x + 8, y + 6, 8, h - 12); if (!o.wide) { c.fillStyle = '#7d9aa8'; c.fillRect(x + w / 2 - 2, y, 4, h); } break;
    case 'rug': c.fillStyle = o.color; rr(c, x, y, w, h, 8); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = 2; rr(c, x + 6, y + 6, w - 12, h - 12, 6); c.stroke(); break;
    case 'bed': sh(); c.fillStyle = '#6b4a32'; c.fillRect(x, y, w, h); c.fillStyle = '#e9edf0'; c.fillRect(x + 4, y + 4, w - 8, h - 8); c.fillStyle = '#fff'; rr(c, x + 8, y + 8, w - 16, 18, 6); c.fill(); c.fillStyle = '#3d6fa6'; c.fillRect(x + 4, y + 40, w - 8, h - 44); c.fillStyle = 'rgba(255,255,255,0.15)'; c.fillRect(x + 4, y + 40, w - 8, 6); break;
    case 'counter': sh(); c.fillStyle = '#8c6b4f'; c.fillRect(x, y + 6, w, h - 6); c.fillStyle = '#e4ddd2'; c.fillRect(x - 2, y, w + 4, 12);
      if (o.espresso) { c.fillStyle = '#9aa3a8'; c.fillRect(x + 14, y - 14, 26, 18); c.fillStyle = '#c0392b'; c.fillRect(x + 18, y - 10, 6, 6); c.fillStyle = '#fff'; c.fillRect(x + w - 40, y - 6, 10, 8); c.fillRect(x + w - 26, y - 6, 10, 8); } else { c.fillStyle = '#3a3f44'; c.fillRect(x + 10, y + 1, 26, 9); c.fillStyle = '#c9c2b6'; c.beginPath(); c.arc(x + w - 20, y + 5, 5, 0, 7); c.fill(); } break;
    case 'desk': case 'workdesk': {
      sh(); c.fillStyle = o.exec ? '#5a3f2c' : '#d9cdb8'; c.fillRect(x, y + 4, w, h - 4); c.fillStyle = o.exec ? '#6e4d36' : '#e8dfcf'; c.fillRect(x, y, w, 10);
      if (o.cube) { c.fillStyle = '#8a97a3'; c.fillRect(x - 3, y - 18, w + 6, 6); c.fillRect(x - 3, y - 18, 4, h + 18); c.fillRect(x + w - 1, y - 18, 4, h + 18); }
      c.fillStyle = '#20262b'; c.fillRect(x + w / 2 - 14, y - 14, 28, 18); c.fillStyle = '#5fa8d3'; c.fillRect(x + w / 2 - 12, y - 12, 24, 13);
      c.fillStyle = '#20262b'; c.fillRect(x + w / 2 - 3, y + 4, 6, 4);
      if (o.laptop) { c.fillStyle = '#e9c547'; c.beginPath(); c.arc(x + w - 10, y + 6, 4, 0, 7); c.fill(); }
      c.fillStyle = '#2b2f36'; rr(c, x + w / 2 - 9, y + h + 4, 18, 14, 4); c.fill();
      break; }
    case 'couch': sh(); c.fillStyle = shade(o.color, -0.2); rr(c, x, y - 10, w, h + 10, 8); c.fill(); c.fillStyle = o.color; rr(c, x + 6, y + 2, w - 12, h - 6, 6); c.fill(); break;
    case 'plant': c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(x + 20, y + 36, 14, 5, 0, 0, 7); c.fill(); c.fillStyle = '#b5653a'; c.fillRect(x + 10, y + 20, 20, 16);
      c.fillStyle = '#3f7d4a'; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(x + 20 + Math.cos(i) * 8, y + 10 + Math.sin(i * 2) * 5, 9, 6, i, 0, 7); c.fill(); } c.fillStyle = '#5a9e5f'; c.beginPath(); c.arc(x + 20, y + 6, 6, 0, 7); c.fill(); break;
    case 'tree': c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(x + 22, y + 36, 22, 8, 0, 0, 7); c.fill(); c.fillStyle = '#6b4a32'; c.fillRect(x + 16, y + 10, 8, 26);
      c.fillStyle = '#2f6b3a'; c.beginPath(); c.arc(x + 20, y - 6, 24, 0, 7); c.fill(); c.fillStyle = '#3f8a4a'; c.beginPath(); c.arc(x + 12, y - 12, 14, 0, 7); c.arc(x + 28, y - 4, 13, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,0.12)'; c.beginPath(); c.arc(x + 10, y - 16, 7, 0, 7); c.fill(); break;
    case 'fountain': c.fillStyle = '#9aa0a6'; c.beginPath(); c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7); c.fill(); c.fillStyle = '#5fa8d3'; c.beginPath(); c.ellipse(x + w / 2, y + h / 2, w / 2 - 8, h / 2 - 8, 0, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 6; i++) { const a = W.t * 2 + i; c.beginPath(); c.arc(x + w / 2 + Math.cos(a) * 14, y + h / 2 - 10 + Math.sin(a * 1.3) * 4, 2.5, 0, 7); c.fill(); } c.fillStyle = '#b8bec4'; c.fillRect(x + w / 2 - 5, y + h / 2 - 22, 10, 22); break;
    case 'bench': if (o.press) { c.fillStyle = '#2b2f36'; c.fillRect(x, y + 10, w, 16); c.fillStyle = '#9aa3a8'; c.fillRect(x - 6, y - 6, w + 12, 5); c.fillStyle = '#1b1e22'; c.fillRect(x - 10, y - 12, 8, 16); c.fillRect(x + w + 2, y - 12, 8, 16); break; }
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(x + 4, y + 26, w, 6); c.fillStyle = '#7a5a3a'; c.fillRect(x, y + 6, w, 8); c.fillRect(x, y + 16, w, 8); c.fillStyle = '#2b2f36'; c.fillRect(x + 4, y + 24, 4, 8); c.fillRect(x + w - 8, y + 24, 4, 8); break;
    case 'busstop': c.fillStyle = '#2b2f36'; c.fillRect(x, y - 30, 4, 50); c.fillStyle = '#c0392b'; c.fillRect(x - 8, y - 40, 20, 14); c.fillStyle = 'rgba(160,200,220,0.5)'; c.fillRect(x + 10, y - 26, w - 10, 34); break;
    case 'mirror': c.fillStyle = '#9fb7c3'; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(255,255,255,0.25)'; for (let i = 0; i < 6; i++) c.fillRect(x + 30 + i * 80, y + 4, 18, h - 8); break;
    case 'treadmill': sh(); c.fillStyle = '#1b1e22'; rr(c, x + 4, y + 10, w - 8, h - 12, 4); c.fill(); c.fillStyle = '#3a3f47'; c.fillRect(x + 8, y + 18, w - 16, h - 26);
      c.fillStyle = '#9aa3a8'; c.fillRect(x + 2, y, w - 4, 12); c.fillStyle = '#5fa8d3'; c.fillRect(x + 10, y + 2, w - 20, 6); break;
    case 'rack': sh(); c.fillStyle = '#1b1e22'; c.fillRect(x, y + 8, w, h - 8); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#c0392b' : '#3a3f47'; c.beginPath(); c.arc(x + 12 + i * (w - 24) / 5, y + 18, 7, 0, 7); c.fill(); } c.fillStyle = '#9aa3a8'; c.fillRect(x - 4, y, w + 8, 5); break;
    case 'mat': c.fillStyle = '#3d6fa6'; rr(c, x, y, w, h, 6); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.15)'; c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.stroke(); break;
    case 'water': sh(); c.fillStyle = '#dfe6ea'; c.fillRect(x + 10, y, 20, h); c.fillStyle = '#5fa8d3'; c.fillRect(x + 12, y - 12, 16, 14); break;
    case 'menu': c.fillStyle = '#26302e'; c.fillRect(x, y, w, h); c.fillStyle = '#efe7d8'; c.font = '700 13px "Public Sans", sans-serif'; c.textAlign = 'center'; c.fillText('Cold brew  ·  Latte  ·  Drip', x + w / 2, y + h / 2 + 5); break;
    case 'table': c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(x + 20, y + 34, 16, 5, 0, 0, 7); c.fill(); c.fillStyle = '#6b4a32'; c.fillRect(x + 17, y + 16, 6, 18); c.fillStyle = '#8c6b4f'; c.beginPath(); c.ellipse(x + 20, y + 14, 18, 12, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillRect(x + 14, y + 8, 6, 7); break;
    case 'seal': c.save(); c.globalAlpha = 0.85; c.fillStyle = '#1f4f7a'; c.beginPath(); c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2.6, 0, 0, 7); c.fill(); c.strokeStyle = '#d4b35c'; c.lineWidth = 4; c.beginPath(); c.ellipse(x + w / 2, y + h / 2, w / 2 - 8, h / 2.6 - 8, 0, 0, 7); c.stroke();
      c.fillStyle = '#d4b35c'; for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2; c.beginPath(); c.arc(x + w / 2 + Math.cos(a) * (w / 2 - 22), y + h / 2 + Math.sin(a) * (h / 2.6 - 18), 3, 0, 7); c.fill(); } c.restore(); break;
    case 'flag': c.fillStyle = '#9a8a5a'; c.fillRect(x + 18, y - 40, 4, 76); c.fillStyle = '#d4b35c'; c.beginPath(); c.arc(x + 20, y - 42, 4, 0, 7); c.fill();
      c.fillStyle = o.color; c.beginPath(); c.moveTo(x + 22, y - 36); c.quadraticCurveTo(x + 40, y - 30 + Math.sin(W.t * 3) * 3, x + 50, y - 34); c.lineTo(x + 50, y - 8); c.quadraticCurveTo(x + 40, y - 4 + Math.sin(W.t * 3) * 3, x + 22, y - 10); c.fill();
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(x + 20, y + 36, 10, 4, 0, 0, 7); c.fill(); break;
    case 'banner': c.fillStyle = '#1f3d5c'; c.fillRect(x, y, w, h); c.fillStyle = '#d4b35c'; c.fillRect(x, y + h - 5, w, 5); c.fillStyle = '#fff'; c.font = '700 14px "Public Sans", sans-serif'; c.textAlign = 'center'; c.fillText(o.text, x + w / 2, y + h / 2 + 4); break;
    case 'podium': sh(); c.fillStyle = '#5a3f2c'; c.beginPath(); c.moveTo(x + 4, y + h); c.lineTo(x + w - 4, y + h); c.lineTo(x + w, y + 6); c.lineTo(x, y + 6); c.fill(); c.fillStyle = '#d4b35c'; c.beginPath(); c.arc(x + w / 2, y + 20, 6, 0, 7); c.fill(); c.fillStyle = '#20262b'; c.fillRect(x + w / 2 - 1, y - 10, 2, 16); break;
    case 'securityDesk': sh(); c.fillStyle = '#3a3f47'; c.fillRect(x, y, w, h); c.fillStyle = '#5a636e'; c.fillRect(x, y, w, 12); c.fillStyle = '#5fa8d3'; c.fillRect(x + 10, y - 10, 22, 14); c.fillStyle = '#2b2f36'; c.fillRect(x + w - 20, y + 20, 14, 30); break;
    case 'chairs': for (let i = 0; i < o.w; i++) { c.fillStyle = '#1f3d5c'; rr(c, x + i * TS + 8, y + 4, 24, 20, 4); c.fill(); c.fillStyle = '#2b4f72'; rr(c, x + i * TS + 8, y, 24, 8, 3); c.fill(); } break;
    case 'meeting': sh(); c.fillStyle = '#4b3a2c'; rr(c, x, y, w, h, 16); c.fill(); c.fillStyle = '#5e4836'; rr(c, x + 4, y + 4, w - 8, h - 12, 14); c.fill();
      for (let i = 0; i < 4; i++) { c.fillStyle = '#2b2f36'; rr(c, x + 14 + i * (w - 28) / 3 - 8, y - 14, 16, 12, 3); c.fill(); rr(c, x + 14 + i * (w - 28) / 3 - 8, y + h + 2, 16, 12, 3); c.fill(); } break;
    case 'glass': c.fillStyle = 'rgba(160,210,230,0.45)'; c.fillRect(x, y - 30, 6, h + 30); break;
  }
}

function worldLoop(ts) {
  if (!W.running) return;
  const dt = Math.min(0.05, (ts - (W.last || ts)) / 1000); W.last = ts; W.t += dt;
  if (W.fade > 0) W.fade = Math.max(0, W.fade - dt * 3);
  updateWorld(dt);
  const cv = document.getElementById('world'), ctx = cv.getContext('2d');
  const dpr = window.devicePixelRatio || 1, cw = cv.clientWidth, ch = cv.clientHeight;
  if (cv.width !== Math.round(cw * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
  drawWorld(ctx, cw, ch, dpr);
  requestAnimationFrame(worldLoop);
}
