// @ts-nocheck
// GovCon Tycoon: office life. Staff work at their desks, get up for coffee, chat at the bar or the
// sofa, and walk back. Paths come from a small A* grid over the scene's props.

const CELL = 0.25;
const propBlocks = (p, x, y, pad) => p.walls ? p.walls.some(q => inRect(x, y, q, pad)) : inRect(x, y, p.foot, pad);
const LOUNGE_KINDS = { coffee_bar: 1.0, sofa: 0.8, water_cooler: 0.6, printer: 0.5, conf_table: 0.4, whiteboard: 0.3 };

function inRect(x, y, r, pad = 0) { return x >= r[0] - pad && x <= r[2] + pad && y >= r[1] - pad && y <= r[3] + pad; }

// A static occupancy grid for a scene (walls, blocks and solid props, padded by body radius).
export function buildGrid(d) {
  const gw = Math.ceil(d.w / CELL), gh = Math.ceil(d.d / CELL);
  const g = new Uint8Array(gw * gh);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    const x = (i + 0.5) * CELL, y = (j + 0.5) * CELL;
    let bad = x < 0.3 || y < 0.3 || x > d.w - 0.3 || y > d.d - 0.3;
    if (!bad) for (const b of d.blocks) if (inRect(x, y, b, 0.15)) { bad = true; break; }
    if (!bad) for (const p of d.props) if (p.solid && propBlocks(p, x, y, 0.15)) { bad = true; break; }
    g[j * gw + i] = bad ? 1 : 0;
  }
  return { g, gw, gh };
}
const cellOf = (v) => Math.floor(v / CELL);
const free = (G, i, j) => i >= 0 && j >= 0 && i < G.gw && j < G.gh && !G.g[j * G.gw + i];

function nearestFree(G, x, y) {
  const ci = cellOf(x), cj = cellOf(y);
  if (free(G, ci, cj)) return [ci, cj];
  for (let r = 1; r < 8; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
    if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
    if (free(G, ci + di, cj + dj)) return [ci + di, cj + dj];
  }
  return null;
}
function los(G, a, b) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (CELL / 2));
  for (let k = 1; k < n; k++) { const t = k / n; if (!free(G, cellOf(a.x + (b.x - a.x) * t), cellOf(a.y + (b.y - a.y) * t))) return false; }
  return true;
}
// Path in metres from (sx,sy) to (tx,ty), smoothed; null if unreachable.
export function findPath(G, sx, sy, tx, ty) {
  const s = nearestFree(G, sx, sy), t = nearestFree(G, tx, ty);
  if (!s || !t) return null;
  const N = G.gw * G.gh, si = s[1] * G.gw + s[0], ti = t[1] * G.gw + t[0];
  const gs = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), done = new Uint8Array(N);
  const open = [si]; gs[si] = 0;
  const h = (k) => Math.hypot((k % G.gw) - t[0], Math.floor(k / G.gw) - t[1]);
  let found = false, guard = 0;
  while (open.length && guard++ < 6000) {
    let bi = 0, bf = Infinity;
    for (let q = 0; q < open.length; q++) { const f = gs[open[q]] + h(open[q]); if (f < bf) { bf = f; bi = q; } }
    const cur = open.splice(bi, 1)[0];
    if (cur === ti) { found = true; break; }
    done[cur] = 1;
    const ci = cur % G.gw, cj = Math.floor(cur / G.gw);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const ni = ci + di, nj = cj + dj;
      if (!free(G, ni, nj)) continue;
      if (di && dj && (!free(G, ci + di, cj) || !free(G, ci, cj + dj))) continue; // no corner cutting
      const nk = nj * G.gw + ni; if (done[nk]) continue;
      const ng = gs[cur] + (di && dj ? 1.414 : 1);
      if (ng < gs[nk]) { gs[nk] = ng; from[nk] = cur; if (!open.includes(nk)) open.push(nk); }
    }
  }
  if (!found) return null;
  const cells = []; for (let k = ti; k !== -1; k = from[k]) cells.push({ x: (k % G.gw + 0.5) * CELL, y: (Math.floor(k / G.gw) + 0.5) * CELL });
  cells.reverse();
  const pts = [{ x: sx, y: sy }, ...cells, { x: tx, y: ty }];
  // string-pull: keep only the corners we need
  const out = [pts[0]]; let a = 0;
  while (a < pts.length - 1) {
    let b = pts.length - 1;
    while (b > a + 1 && !los(G, pts[a], pts[b])) b--;
    out.push(pts[b]); a = b;
  }
  return out;
}

// Standing spots next to the lounge props, best first.
export function loungeSpots(d, G) {
  const spots = [];
  for (const p of d.props) {
    const w = LOUNGE_KINDS[p.kind]; if (!w) continue;
    const f = p.foot, cx = (f[0] + f[2]) / 2, cy = (f[1] + f[3]) / 2;
    const cands = [[cx, f[1] - 0.45], [cx, f[3] + 0.45], [f[0] - 0.45, cy], [f[2] + 0.45, cy], [cx - 0.6, f[1] - 0.45], [cx + 0.6, f[1] - 0.45]];
    for (const [x, y] of cands) if (free(G, cellOf(x), cellOf(y))) spots.push({ x, y, kind: p.kind, fx: cx, fy: cy, w });
  }
  return spots.sort((a, b) => b.w - a.w);
}

export function dirOf(vx, vy) { return Math.abs(vx) >= Math.abs(vy) ? (vx > 0 ? 'se' : 'nw') : (vy > 0 ? 'ne' : 'sw'); }

const ACTIVITIES = {
  typing: { w: 5 }, call: { w: 2 }, think: { w: 1.5 }, coffee: { w: 1 }, idea: { w: 0.6 },
};
function pickActivity(seed) {
  let tot = 0; for (const k in ACTIVITIES) tot += ACTIVITIES[k].w;
  let r = seed * tot; for (const k in ACTIVITIES) { r -= ACTIVITIES[k].w; if (r <= 0) return k; }
  return 'typing';
}

// Called once when the office scene is built.
export function initOfficeLife(sc) {
  const d = sc.d; if (!d.spots || !d.spots.seats) return;
  sc.grid = buildGrid(d);
  sc.lounge = loungeSpots(d, sc.grid);
  sc.loungeUsed = new Set();
  for (const n of sc.npcs) {
    if (!n.office) continue;
    n.state = n.sit ? 'seat' : 'lounge';
    n.timer = 6 + Math.random() * 40;
    n.act = pickActivity(Math.random()); n.actT = 4 + Math.random() * 10;
    if (!n.sit) claimLounge(sc, n, true);
  }
}
function claimLounge(sc, n, place) {
  const opts = sc.lounge.filter((s, i) => !sc.loungeUsed.has(i));
  if (!opts.length) return false;
  const pickI = sc.lounge.indexOf(opts[Math.floor(Math.random() * Math.min(opts.length, 4))]);
  sc.loungeUsed.add(pickI); n.loungeI = pickI;
  const s = sc.lounge[pickI];
  if (place) { n.x = s.x; n.y = s.y; n.dir = dirOf(s.fx - s.x, s.fy - s.y); }
  return s;
}
function releaseLounge(sc, n) { if (n.loungeI != null) sc.loungeUsed.delete(n.loungeI); n.loungeI = null; }

// Office chatter: short, dry lines from life inside a federal contractor. Some are for everyone,
// some only come out of certain departments.
const QUIPS_ALL = [
  'Focus Hour is the best hour of my week.', 'Who parked in the visitor spot again?', 'The tacos made the FAR make sense.',
  'Featured game today. Double XP. Do not bother me.', 'Did anyone else get the weekly recap? I moved eleven things.', 'The chat app is down. I am finally free.',
  'I am one point off the red pen record. One.', 'Who keeps beating my ticket triage score?', 'Hot streak of four. Do not talk to me.',
  'HTRO means price does not matter, right? Right?', 'The COR is coming. Hide the flamingo.', 'Is the standup a sitdown now?',
  'Who moved my CAC reader?', 'Someone replied-all to the whole agency. Again.', 'SharePoint is down. SharePoint is always down.',
  'Is it LPTA or best value? Asking for a friend.', 'Mandatory fun is at 3. Attendance is mandatory.', 'Timesheets are due by noon, people.',
  'Shutdown betting pool is open.', 'This RFP has 47 amendments.', 'I clicked the phishing test on purpose. For science.',
  'Who brought donuts? Is there a win?', 'The CO said "soon." That was in March.', 'My badge stopped working. Again.',
  'Can we take this offline?', 'Per my last email...', 'The coffee machine needs a CPARS.', 'Let\'s circle back after the CR.',
];
const QUIPS_FN = {
  swe: ['It works on my machine.', 'Who approved a Java 6 baseline?', 'The ATO takes how long?', 'Deploying on a Friday. Pray for me.'],
  cyber: ['Please stop plugging in found USB sticks.', 'Zero trust. Including you, Kevin.', 'Another STIG. Living the dream.'],
  data: ['The dashboard is green, so it must be fine.', 'Who named this column "final_FINAL_v3"?', 'I made a pivot table. Hold your applause.'],
  itops: ['Have you tried turning it off and on?', 'The printer is possessed.', 'Your password expired. All of them did.'],
  pm: ['Let\'s add it to the risk register.', 'Who owns this action item? Not me.', 'This meeting could have been an email.'],
  ba: ['The requirement is "make it better."', 'Fourteen stakeholders, fourteen opinions.'],
  bd: ['I had coffee with a CO. Basically a sole source.', 'That RFP is wired. For us, obviously.', 'Golf counts as capture, right?'],
  prop: ['Section L says 10-point font. Section M says 11.', 'We are three lines over. Shrink the margins.', 'Compliance matrix is my love language.', 'Pink team is in an hour. Nothing is pink.'],
  mkt: ['Can we say "synergy" in the cap statement?', 'New booth banner just dropped.'],
  contracts: ['FAR 52-something says no.', 'Who signed this NDA in crayon?', 'Mods. So many mods.'],
  fin: ['Indirect rates are not a feeling.', 'DCAA is coming. Act natural.', 'Who expensed a jet ski?'],
  legal: ['Technically, it depends.', 'Do not put that in writing.'],
  hr: ['Please stop microwaving fish.', 'Open enrollment closes Friday!', 'That is a conversation for HR. I am HR.'],
  recruit: ['TS/SCI with a full-scope poly? Let me summon one.', 'Three offers out, three counteroffers back.'],
  fso: ['Phones go in the lockbox.', 'Who propped the SCIF door open?!'],
  admin: ['Who keeps taking the good stapler?', 'The fridge gets cleaned Friday. Everything goes.'],
};
const QG_NAMES = { radar: 'SAM radar', intel: 'Intel grab', room: 'Read the room', redpen: 'Red pen', steady: 'Keep it flowing', triage: 'Ticket triage', ledger: 'Balance the books', badge: 'Badge in', matrix: 'Win themes', onboard: 'Badge rush' };
/** Office-record trash talk: staff who hold a quick-game record brag; if you hold some, people grumble. */
function recordQuip(n) {
  const S = (globalThis as any).__game?.G?.S, recs = S?.qgRec; if (!recs || Math.random() > 0.18) return null;
  const first = String(n.name || '').split(' ')[0], mine = Object.entries(recs).find(([, r]: any) => r.who === first);
  if (mine) { const [g, r]: any = mine; return pick2([`${Math.round(r.v * 100)}% on ${QG_NAMES[g] || g}. Still standing.`, `Nobody is touching my ${QG_NAMES[g] || g} record.`, `I practice ${QG_NAMES[g] || g} on lunch. No regrets.`]); }
  const yours = Object.entries(recs).filter(([, r]: any) => r.who === 'You');
  if (yours.length) { const [g]: any = yours[Math.floor(Math.random() * yours.length)]; return pick2([`Who keeps beating everyone on ${QG_NAMES[g] || g}? Oh. The boss.`, `I'm taking that ${QG_NAMES[g] || g} record back this week.`]); }
  return null;
}
/** Office memory: people bring up the office moments you decided, so choices echo in the halls. */
const ECHO: Record<string, string[]> = {
  'c:bikecommute:0': ['Bike rack is full again. We need a second rack.', 'I biked in today. My legs have filed a complaint.'],
  'c:potluck:0': ['Still thinking about that catered lunch.', 'Can we have another potluck that is secretly catering?'],
  'c:potluck:1': ['Who brought the meatballs? I need the recipe.', 'I am signing up for chips again. It is a tradition now.'],
  'c:firedrill:1': ['Parking lot standup again? I liked that one.'],
  'c:juryduty:0': ['Paying people during jury duty was a classy move.', 'Nice that jury duty does not cost you a paycheck here.'],
  'c:printer:1': ['Paperless office. I miss the printer noises a little.'],
  'c:thermostat:0': ['72 degrees. Locked. Peace in our time.', 'I tried the thermostat. It said no.'],
  'c:thermostat:1': ['My desk fan and her space heater are at war.', 'Microclimates. Every desk has weather now.'],
  'c:kudos:0': ['I still have that customer kudos email pinned.'],
  'c:standupchair:1': ['Standup with donuts is the only meeting I run to.', 'Is it a donut standup today?'],
  'c:standupchair:0': ['No chairs in standup. It is efficient and my legs hate it.'],
  'c:holidayparty:0': ['That rooftop party was the best night of the year.'],
  'c:holidayparty:1': ['The holiday potluck had four kinds of hummus.'],
  'c:whiteelephant:0': ['Two espresso machines. We are unstoppable.'],
  'c:snowday:1': ['Snow day breakfast at the office was elite.'],
  'c:remotecat:0': ['All hail the mascot. The cat attended three meetings today.', 'Did the mascot join the client call again?'],
  'c:marathon:0': ['The company sponsored a marathon. Next year I am walking a 5K. Probably.'],
  'c:marathon:1': ['You were at mile 20 with a sign? That is commitment.'],
  'c:coffeespill:1': ['The rice laptop still works. Nobody understands why.'],
  'c:coffeespill:0': ['Lidded mugs only near the keyboards. Learned that one the hard way.'],
  'c:standingdesk:0': ['Preset three is for typing. Preset four is for presenting.'],
  'c:standingdesk:1': ['Do not touch the Past Performance Tower.'],
  'c:lostbadge:1': ['Lanyards. Always lanyards.'],
  'c:viralpost:0': ['Our company page has more followers than my cousin now.', 'Should I write a LinkedIn thread too? It worked last time.'],
  'c:clearancewait:0': ['My clearance is still pending, but this side project is fun.'],
};
function fridayQuip() {
  const g = (globalThis as any).__game; if (!g?.gameDate || Math.random() > 0.1 || g.gameDate(g.G.S.day).getDay() !== 5) return null;
  return pick2(['Showdown Friday. Guard your records.', 'If the boss breaks my record today I am taking a long lunch.', 'Friday showdown. I have been practicing all week.', 'Records count double on Fridays. Nobody touch the arcade.']);
}
function echoQuip() {
  const S = (globalThis as any).__game?.G?.S, f = S?.fun; if (!f || Math.random() > 0.12) return null;
  const keys = Object.keys(ECHO).filter(k => f[k]); if (!keys.length) return null;
  return pick2(ECHO[keys[Math.floor(Math.random() * keys.length)]]);
}
const pick2 = (a) => a[Math.floor(Math.random() * a.length)];
const SEASON_Q: Record<number, string[]> = {
  0: ['New year, same CPARS.', 'My resolution is to read the whole RFP.', 'Is it too late to say happy new year on a Teams call?'],
  1: ['Valentine\'s Day plans: a compliance matrix.', 'Too cold to walk to the good coffee place.'],
  2: ['My bracket is already busted.', 'Who had the 12 seed? Of course the intern did.'],
  3: ['Cherry blossoms are out. So is every tourist.', 'Spring cleaning my inbox. Down to 4,000.'],
  4: ['Memorial Day weekend cannot come soon enough.', 'Pollen count is a war crime.'],
  5: ['Summer interns start Monday. Hide the good snacks.', 'It is 95 degrees and the AC is a suggestion.'],
  6: ['Who is bringing the burgers on the 3rd?', 'Half the agency is on vacation. Emails are quiet.'],
  7: ['August in D.C. Everyone is at the beach but us.', 'Fiscal year-end is coming. I can feel it.'],
  8: ['Year-end awards are flying. Refresh SAM.gov.', 'Use-or-lose money season. Every CO is busy.'],
  9: ['Continuing resolution again? Shocking.', 'What is everyone dressing up as on Friday?'],
  10: ['Who is bringing pie to Friendsgiving?', 'I am thankful for option years.'],
  11: ['Is the holiday party at the rooftop again?', 'I drew the CFO in Secret Santa. Help.', 'Out of office until January. Spiritually.'],
};
function seasonQuip() { if (Math.random() > 0.12) return null; const S = (globalThis as any).__game?.G?.S; const gd = (globalThis as any).__game?.api?.gameDate || (globalThis as any).__game?.gameDate; if (!S || !gd) return null; const L = SEASON_Q[gd(S.day).getMonth()]; return L ? L[Math.floor(Math.random() * L.length)] : null; }
export function pickQuip(n) { const rq = recordQuip(n); if (rq) return rq; const eq = echoQuip(); if (eq) return eq; const fq = fridayQuip(); if (fq) return fq; const sq = seasonQuip(); if (sq) return sq; const own = QUIPS_FN[n.fn] || []; const L = own.length && Math.random() < 0.55 ? own : QUIPS_ALL; return L[Math.floor(Math.random() * L.length)]; }

// Per-frame update for office staff.
export function tickOfficeLife(sc, dt, hour, party = null, meet = null) {
  if (!sc.grid) return;
  if (meet && sc.meetId !== meet.id) startMeet(sc, meet);
  if (!meet && sc.meetId) sc.meetId = null;
  if (sc.npcs.some(n => n.gone)) sc.npcs = sc.npcs.filter(n => !n.gone);
  const partyNow = !!party && hour >= party.from && hour < party.until;
  if (partyNow && !sc.partyOn) startParty(sc, party);
  if (!partyNow && sc.partyOn) sc.partyOn = false;
  for (const n of sc.npcs) {
    if (!n.office) continue;
    n.t += dt;
    // now and then someone says something out loud: more at the coffee machine than at a desk
    if (n.quipT > 0) n.quipT -= dt;
    else if (!n.walking && Math.random() < dt * (n.state === 'lounge' ? 0.05 : 0.008) && !sc.npcs.some(o => o !== n && o.quipT > 0 && Math.hypot(o.x - n.x, o.y - n.y) < 3)) { n.quip = pickQuip(n); n.quipT = 4.5; }
    if (n.state === 'seat') {
      n.actT -= dt; if (n.actT <= 0) { n.act = pickActivity(Math.random()); n.actT = 5 + Math.random() * 12; }
      n.timer -= dt;
      const lunch = hour >= 12 && hour < 13;
      if (n.timer <= 0) {
        n.timer = 25 + Math.random() * 60;
        if (Math.random() < (lunch ? 0.5 : 0.22)) {
          const s = claimLounge(sc, n, false);
          const path = s && findPath(sc.grid, n.x, n.y, s.x, s.y);
          if (path) { n.path = path; n.pi = 1; n.state = 'walk'; n.sit = false; n.next = 'lounge'; n.walking = true; }
          else releaseLounge(sc, n);
        }
      }
    } else if (n.state === 'walk') {
      const p = n.path[n.pi];
      const dx = p.x - n.x, dy = p.y - n.y, dist = Math.hypot(dx, dy), sp = 1.25 * dt;
      if (dist <= sp) { n.x = p.x; n.y = p.y; n.pi++; if (n.pi >= n.path.length) arrive(sc, n); }
      else { n.x += dx / dist * sp; n.y += dy / dist * sp; n.dir = dirOf(dx, dy); }
      n.moving = n.state === 'walk';
    } else if (n.state === 'meet') {
      n.moving = false;
      if (sc.meetId !== n.meetId) { n.state = 'lounge'; n.sit = false; n.timer = Math.random() * 3; n.act = 'chat'; }
    } else if (n.state === 'party') {
      n.moving = false;
      if (!sc.partyOn) { n.state = 'lounge'; n.timer = Math.random() * 4; n.act = 'chat'; }
    } else if (n.state === 'lounge') {
      n.moving = false; n.timer -= dt;
      if (n.timer <= 0 && n.seat) {
        releaseLounge(sc, n);
        const path = findPath(sc.grid, n.x, n.y, n.seat.x, n.seat.y);
        if (path) { n.path = path; n.pi = 1; n.state = 'walk'; n.next = 'seat'; n.walking = true; }
        else { n.x = n.seat.x; n.y = n.seat.y; n.state = 'seat'; n.sit = true; n.dir = n.seat.face || 'se'; }
      } else if (n.timer <= 0) n.timer = 20 + Math.random() * 30;
    }
  }
}
function arrive(sc, n) {
  n.walking = false; n.moving = false; n.path = null;
  if (n.next === 'leave') { n.gone = true; return; }
  if (n.next === 'meet') {
    const q = n.mseat; n.x = q.x; n.y = q.y; n.state = 'meet'; n.sit = true; n.laim = [q.cx, q.cy]; n.dir = dirOf(q.cx - q.x, q.cy - q.y);
    n.act = Math.random() < 0.5 ? 'chat' : 'think';
  } else if (n.next === 'party') {
    n.state = 'party'; n.dir = dirOf(sc.partyAt.x - n.x, sc.partyAt.y - n.y); n.laim = [sc.partyAt.x, sc.partyAt.y];
    n.act = sc.partyWin ? (Math.random() < 0.6 ? 'cheer' : 'chat') : n.emp === sc.partyFor ? 'cake' : Math.random() < 0.5 ? 'cake' : 'chat';
  } else if (n.next === 'lounge') {
    const s = sc.lounge[n.loungeI]; n.state = 'lounge'; n.timer = 10 + Math.random() * 18;
    if (s) { n.dir = dirOf(s.fx - s.x, s.fy - s.y); n.laim = [s.fx, s.fy]; }
    n.act = Math.random() < 0.6 ? 'coffee' : 'chat';
  } else {
    n.state = 'seat'; n.sit = true; n.dir = n.seat.face || 'se'; n.timer = 30 + Math.random() * 60;
    n.act = pickActivity(Math.random()); n.actT = 6 + Math.random() * 10;
  }
}

/** Send someone walking to a spot; `next` says what they do on arrival ('seat', 'lounge', 'leave'). */
export function walkTo(sc, n, x, y, next) {
  if (!sc.grid) return;
  releaseLounge(sc, n);
  const path = findPath(sc.grid, n.x, n.y, x, y);
  if (path) { n.path = path; n.pi = 1; n.state = 'walk'; n.sit = false; n.next = next; n.walking = true; }
  else if (next === 'leave') n.gone = true;
}

// ---------- meetings ----------
/** A scheduled in-house meeting: the people in it walk to the conference table and sit around it. */
function startMeet(sc, meet) {
  sc.meetId = meet.id;
  const t = (sc.d.props || []).find(p => p.kind === 'conf_table' && p.foot); if (!t) return;
  const f = t.foot, cx = (f[0] + f[2]) / 2, cy = (f[1] + f[3]) / 2, lx = f[2] - f[0], ly = f[3] - f[1], alongX = lx >= ly;
  const len = Math.max(lx, ly) - 0.2, half = Math.min(lx, ly) / 2 + 0.3, n = Math.max(1, Math.floor(len / 0.8)), seats = [];
  for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.8; for (const sgn of [-1, 1]) seats.push(alongX ? { x: cx + a, y: cy + sgn * half, cx, cy } : { x: cx + sgn * half, y: cy + a, cx, cy }); }
  const ppl = sc.npcs.filter(n => n.office && meet.ids.has(n.emp)).slice(0, seats.length);
  ppl.forEach((n, i) => {
    releaseLounge(sc, n); n.mseat = seats[i]; n.meetId = meet.id;
    const path = findPath(sc.grid, n.x, n.y, seats[i].x, seats[i].y);
    if (path) { n.path = path; n.pi = 1; n.state = 'walk'; n.sit = false; n.next = 'meet'; n.walking = true; }
    else { n.next = 'meet'; arrive(sc, n); }
  });
}

// ---------- birthday gatherings ----------
/** Everyone on the floor walks over to a ring around a spot in front of the coffee bar, the birthday person in the middle. */
function startParty(sc, party) {
  sc.partyOn = true; sc.partyFor = party.eid; sc.partyWin = !!party.win;
  const bar = sc.lounge[0], c = bar ? { x: bar.x, y: bar.y } : { x: sc.d.w / 2, y: sc.d.d / 2 };
  sc.partyAt = c;
  const base = bar ? Math.atan2(bar.y - bar.fy, bar.x - bar.fx) : 0;
  const ppl = sc.npcs.filter(n => n.office).sort((a, b) => (b.emp === party.eid ? 1 : 0) - (a.emp === party.eid ? 1 : 0)).slice(0, 14);
  ppl.forEach((n, i) => {
    releaseLounge(sc, n);
    let tx = c.x, ty = c.y;
    if (i > 0) { // an open arc facing away from the counter, so nobody stands inside it
      const inner = i <= 5, ring = inner ? 1.05 : 1.85, k = inner ? i - 1 : i - 6, m = inner ? 5 : 9;
      const a = base + (-1.75 + 3.5 * (k + 0.5) / m); tx = c.x + Math.cos(a) * ring; ty = c.y + Math.sin(a) * ring;
    }
    const path = findPath(sc.grid, n.x, n.y, tx, ty);
    if (path) { n.path = path; n.pi = 1; n.state = 'walk'; n.sit = false; n.next = 'party'; n.walking = true; }
  });
}

// A small bubble over a person's head showing what they're doing.
export function drawActivity(ctx, n, x, y, t) {
  if (!n.office) return;
  if (n.quipT > 0 && n.quip) {
    ctx.save(); ctx.font = '600 12px "Public Sans", sans-serif';
    const tw = Math.min(220, ctx.measureText(n.quip).width), w = tw + 18, h = 24, bx = x + 10, by = y - 24, a = Math.min(1, n.quipT / 0.4, (4.5 - n.quipT) / 0.2);
    ctx.globalAlpha = Math.max(0, a); ctx.fillStyle = 'rgba(255,255,255,0.97)'; ctx.strokeStyle = 'rgba(19,40,74,0.3)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(bx - w / 2, by - h / 2, w, h, 12); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx - 10, by + h / 2 - 1); ctx.lineTo(bx - 16, by + h / 2 + 7); ctx.lineTo(bx - 3, by + h / 2 - 1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#13284a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n.quip, bx, by + 1, 220); ctx.restore();
    return;
  }
  if (n.walking) return;
  // someone with something on their mind (a raise ask, a rival offer, a feud) shows a red ! so you know who to talk to
  if (n.emp && wantsWord(n.emp)) {
    ctx.save(); const bx = x + 16, by = y - 10 + Math.sin(t * 4) * 1.5;
    ctx.fillStyle = '#e0574a'; ctx.beginPath(); ctx.arc(bx, by, 10, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '800 14px "Public Sans", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', bx, by + 1); ctx.restore(); return;
  }
  const vis = n.state === 'lounge' || ((Math.sin(n.t * 0.5 + (n.x * 7 + n.y * 3)) + 1) / 2 > 0.62);
  if (!vis) return;
  const a = n.act || 'typing';
  ctx.save();
  const bx = x + 16, by = y - 10, w = 34, h = 20;
  ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.strokeStyle = 'rgba(19,40,74,0.25)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(bx - w / 2, by - h / 2, w, h, 10); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx - 8, by + h / 2 - 1); ctx.lineTo(bx - 13, by + h / 2 + 6); ctx.lineTo(bx - 2, by + h / 2 - 1); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1d3557'; ctx.strokeStyle = '#1d3557'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  if (a === 'typing' || a === 'chat') {
    for (let k = 0; k < 3; k++) { const ph = (t * 3 - k * 0.35) % 1.2; const up = ph < 0.4 ? Math.sin(ph / 0.4 * Math.PI) * 3 : 0; ctx.beginPath(); ctx.arc(bx - 8 + k * 8, by - up, 2.3, 0, 7); ctx.fill(); }
  } else if (a === 'call') {
    ctx.beginPath(); ctx.moveTo(bx - 6, by - 4); ctx.quadraticCurveTo(bx - 7, by + 5, bx + 2, by + 6); ctx.stroke();
    const r = 4 + ((t * 2) % 1) * 4; ctx.globalAlpha = 1 - ((t * 2) % 1); ctx.beginPath(); ctx.arc(bx + 2, by - 2, r, -1.2, 0.2); ctx.stroke(); ctx.globalAlpha = 1;
  } else if (a === 'think') {
    ctx.font = '700 13px "Public Sans", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('?', bx, by + 5);
  } else if (a === 'idea') {
    ctx.fillStyle = '#e0a526'; ctx.beginPath(); ctx.arc(bx, by - 2, 5, 0, 7); ctx.fill(); ctx.fillRect(bx - 2.5, by + 3, 5, 3);
  } else if (a === 'cake') {
    ctx.fillStyle = '#f2b8c6'; ctx.fillRect(bx - 8, by - 1, 16, 7); ctx.fillStyle = '#fff'; ctx.fillRect(bx - 8, by - 3, 16, 3);
    ctx.fillStyle = '#4a8fd6'; ctx.fillRect(bx - 1, by - 9, 2, 6); ctx.fillStyle = '#f0b43c'; ctx.beginPath(); ctx.arc(bx, by - 11 + Math.sin(t * 9) * 0.6, 2, 0, 7); ctx.fill();
  } else if (a === 'cheer') {
    const C = ['#e0574a', '#f0b43c', '#4fd18b', '#4a8fd6', '#c75fa8'];
    for (let k = 0; k < 7; k++) { const ph = (t * 1.4 + k * 0.37) % 1; ctx.fillStyle = C[k % 5]; ctx.globalAlpha = 1 - ph * 0.6; ctx.fillRect(bx - 12 + k * 4, by - 6 + ph * 10 - (k % 2) * 3, 3, 3); }
    ctx.globalAlpha = 1;
  } else if (a === 'coffee') {
    ctx.strokeRect(bx - 6, by - 4, 9, 9); ctx.beginPath(); ctx.arc(bx + 4, by + 0.5, 3, -1.4, 1.4); ctx.stroke();
    ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(bx - 3, by - 6); ctx.quadraticCurveTo(bx - 1 + Math.sin(t * 3) * 2, by - 9, bx - 2, by - 12); ctx.stroke(); ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/** True when this employee has an open issue waiting on the founder (raise ask, counteroffer, feud). */
export function wantsWord(eid: string): boolean {
  const S = (globalThis as any).__game?.G?.S; if (!S) return false; const day = S.day; for (const i of S.issues || []) { if (i.until < day) continue; const d = i.data || {}; if (d.eid === eid || d.a === eid || d.b === eid) return true; } return false;
}
