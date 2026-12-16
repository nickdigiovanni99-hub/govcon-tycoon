// @ts-nocheck
// GovCon Tycoon: the Homes app (desk and phone). Listings on the D.C. housing ladder with staged photos drawn from
// the real interior backgrounds and catalog furniture, rent or buy, moving day, and dinner guests at home.
import * as A from '../api';
import { UI } from './hooks';
import { W, loadWorldData, itemProps, refreshScene, enterScene, catImg } from './world';
import { syncHomePlace } from './city';
const { G, money } = A;
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// furniture staged for the listing photos (the homes themselves come with only their built-ins)
const STAGING = {
  home_1bed: [['rug', 3.3, 2.2, 0], ['sofa', 3.3, 0.9, 180], ['coffee_table', 3.3, 2.1, 0], ['tv_console', 3.3, 3.4, 0], ['dining_table', 1.6, 2.2, 90], ['bed', 8.2, 5.8, 0], ['nightstand', 7.0, 6.65, 0], ['plant', 6.0, 6.5, 0], ['dresser', 9.2, 3.5, 0]],
  home_condo: [['persian', 7.8, 2.0, 0], ['sofa_navy', 7.8, 0.8, 180], ['coffee_table', 7.8, 2.0, 0], ['media_wall', 7.8, 3.6, 0], ['round_dining', 5.0, 3.9, 0], ['bed_king', 8.7, 7.6, 0], ['l_desk', 1.6, 8.3, 0], ['lounger', 12.0, 4.6, 0], ['monstera', 10.4, 5.0, 0], ['tall_plant', 12.4, 8.3, 0]],
  home_row: [['rug', 2.7, 2.2, 0], ['chesterfield', 2.7, 1.0, 180], ['coffee_table', 2.7, 2.2, 0], ['armchair', 1.0, 4.6, 90], ['farm_table', 6.8, 8.2, 90], ['bed', 7.2, 4.75, 90], ['patio_set', 2.6, 11.8, 0], ['grill', 7.6, 11.1, 0], ['bookcase_dark', 4.0, 5.6, 0]],
  home_house: [['persian', 8.0, 2.8, 0], ['sofa_big', 8.0, 1.3, 180], ['coffee_table', 8.0, 2.7, 0], ['media_wall', 8.0, 4.6, 0], ['farm_table', 7.5, 11.2, 0], ['bed_king', 11.6, 12.8, 0], ['l_desk', 2.2, 6.0, 90], ['treadmill', 1.2, 1.7, 0], ['power_rack', 3.0, 1.8, 0], ['bed', 12.5, 7.0, 0],
    ['lounger', 15.0, 3.2, 0], ['lounger', 16.0, 3.2, 0], ['patio_set', 16.4, 5.3, 0], ['grand_piano', 12.0, 2.5, 0], ['palm', 13.4, 0.7, 0]],
};
// which part of each home a kind of furniture belongs in, for unpacking after a move (rects in metres)
const ROOMS = {
  home_1bed: { Bedroom: [[6.6, 3.1, 10, 7]], Kitchen: [[0, 3.7, 2.9, 7]], Bathroom: [[6.6, 0, 10, 2.9]], living: [[0, 0, 6.4, 7]] },
  home_condo: { Bedroom: [[6.6, 5.6, 11, 9], [0, 5.6, 3.9, 9]], Desks: [[0, 5.6, 3.9, 9]], Kitchen: [[0, 0, 3.4, 5.4]], Outdoor: [[11.1, 0, 13, 9]], living: [[3.4, 0, 10.9, 5.4]] },
  home_row: { Bedroom: [[5.6, 2.5, 9, 5.9]], Kitchen: [[0, 6.1, 4.5, 10.4]], Tables: [[4.5, 6.1, 9, 10.4]], Outdoor: [[0, 10.6, 9, 13]], living: [[0, 0, 5.4, 5.9]] },
  home_house: { Bedroom: [[9.6, 8.6, 14, 14], [11.1, 4.6, 14, 8.4]], Kitchen: [[0, 8.6, 5.5, 14]], Tables: [[5.5, 8.6, 9.4, 14]], Desks: [[0, 3.6, 4.4, 8.4]], Gym: [[0, 0, 4.4, 3.4]], Outdoor: [[14.1, 0, 18, 13]], living: [[4.6, 0, 14, 8.4]] },
};
const PHOTO = new Map(), PENDING = new Set();
const ready = (im) => im && im.complete && im.naturalWidth;
function staged(key) { return key === 'apartment' ? A.DEFAULT_ROOMS.apartment : [...(A.DEFAULT_ROOMS[key] || []), ...(STAGING[key] || [])]; }
/** A listing photo: the empty interior with its built-ins and some staged furniture, scaled to a card. */
function photo(id) {
  if (PHOTO.has(id)) return PHOTO.get(id);
  if (PENDING.has(id)) return null; PENDING.add(id);
  loadWorldData().then(() => tryPhoto(id, 0));
  return null;
}
function tryPhoto(id, n) {
  const h = A.homeDef(id), d = W.data && W.data[h.key]; if (!d) { PENDING.delete(id); return; }
  const bg = new Image(); bg.src = 'assets/scenes/' + (d.bg ? d.img : h.key === 'apartment' ? 'apartment_empty' : h.key + '_empty') + '.webp';
  const go = () => {
    const pages = new Set(), props = [];
    staged(h.key).forEach(([f, x, y, r], i) => { for (const p of itemProps(d, { u: 's' + i, f, x, y, r })) { props.push(p); pages.add(p.ai || 0); } });
    if (![...pages].every(i => ready(catImg(i)))) { if (n < 40) setTimeout(go, 250); return; }
    const r = d.bg || [0, 0, bg.naturalWidth, bg.naturalHeight], sc = 420 / r[2];
    const cv = document.createElement('canvas'); cv.width = 420; cv.height = Math.round(r[3] * sc);
    const g = cv.getContext('2d'); g.fillStyle = '#e9eef3'; g.fillRect(0, 0, cv.width, cv.height); g.scale(sc, sc); g.imageSmoothingQuality = 'high';
    g.drawImage(bg, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
    const depth = (p) => (p.foot[0] + p.foot[2]) - (p.foot[1] + p.foot[3]);
    props.sort((a, b) => (a.flat ? -1e9 : depth(a)) - (b.flat ? -1e9 : depth(b)));
    for (const p of props) g.drawImage(catImg(p.ai || 0), p.a[0], p.a[1], p.a[2], p.a[3], p.px[0], p.px[1], p.a[2], p.a[3]);
    const url = cv.toDataURL('image/jpeg', 0.82); PHOTO.set(id, url); PENDING.delete(id);
    document.querySelectorAll(`img[data-hp="${id}"]`).forEach(el => { el.src = url; el.classList.add('on'); });
  };
  bg.onload = go; bg.onerror = () => PENDING.delete(id);
}
const btn = (label, act, id, cls, dis, title = '') => `<button class="btn ${cls || ''}" data-act="${act}" data-id="${id}" ${dis ? 'disabled' : ''} ${title ? `title="${esc(title)}"` : ''}>${label}</button>`;
const costLine = (c) => [c.rent && `rent ${money(c.rent)}`, c.mortgage && `mortgage ${money(c.mortgage)}`, c.tax && `tax ${money(c.tax)}`, c.hoa && `HOA ${money(c.hoa)}`, `utilities ${money(c.util)}`].filter(Boolean).join(' · ');

export function homesView() {
  const S = G.S, m = A.myHome(), cur = A.homeDef(m.id), c = A.currentCosts(), st = A.storage().length;
  const ph = (id) => { const u = photo(id); return `<img class="hphoto${u ? ' on' : ''}" data-hp="${id}" alt="" src="${u || 'data:image/gif;base64,R0lGODlhAQABAAAAACw='}">`; };
  const cards = A.HOMES.map(h => {
    const here = h.id === m.id, rq = A.homeQuote(h.id, 'rent'), mq = h.price ? A.homeQuote(h.id, 'mortgage') : null, cq = h.price ? A.homeQuote(h.id, 'cash') : null;
    const rb = A.homeBlock(h.id, 'rent'), mb = h.price ? A.homeBlock(h.id, 'mortgage') : 'Rent only', cb = h.price ? A.homeBlock(h.id, 'cash') : 'Rent only';
    const acts = here && (m.own || !h.price) ? `<span class="tag good">You live here</span>`
      : `${here ? '<span class="tag good">You rent this</span>' : btn(`Rent: ${money(h.rent)}/mo`, 'movehome', h.id + '|rent', '', !!rb, rb || `Deposit ${money(rq.deposit)} and movers ${money(rq.movers)} today, then ${money(rq.monthly)} a month with utilities.`)}
        ${h.price ? btn(`${here ? 'Buy it' : 'Buy'}: ${money(mq.down + mq.closing)} down`, 'movehome', h.id + '|mortgage', 'gold', !!mb, mb || `20% down plus 2% closing${mq.movers ? ` and ${money(mq.movers)} movers` : ''}. A ${money(mq.loan)} mortgage at ${(A.RATE * 100).toFixed(2)}% for 30 years: ${money(mq.monthly)} a month all in.`) : ''}
        ${h.price ? btn(`Cash: ${money(h.price)}`, 'movehome', h.id + '|cash', 'ghost', !!cb, cb || `No mortgage. Then ${money(cq.monthly)} a month for tax${h.hoa ? ', HOA' : ''} and utilities.`) : ''}`;
    return `<article class="hcard${here ? ' here' : ''}">${ph(h.id)}<div class="hbody"><h3>${esc(h.name)}</h3><p class="sub">${esc(h.hood)} · ${h.rooms} · ${h.sqft.toLocaleString()} sq ft · comfort +${h.comfort}${h.prestige >= 3 ? ' · impresses guests' : ''}</p>
      <p>${esc(h.blurb)}</p>
      <p class="sub">${h.price ? `Price ${money(h.price)} · ` : ''}Rent ${money(h.rent)}/mo${h.price ? ` · Owning: ${money(A.homeQuote(h.id, 'mortgage').monthly)}/mo with a mortgage${h.hoa ? ` (HOA ${money(h.hoa)})` : ''}` : ''} · utilities ${money(h.util)}${here ? '' : ` · movers ${money(h.movers)}, ${A.MOVE_H} hours`}</p>
      <div class="row">${acts}</div></div></article>`;
  }).join('');
  return `<header class="ph"><div><h1>Homes</h1><p>Where you live. Rent or buy around D.C.; costs come out of your personal account every month. A bigger, nicer home sleeps better and impresses dinner guests.</p></div>
      <div class="ph-act">${btn('GPS: home', 'gpsto', 'home', 'ghost')}</div></header>
    <section class="card money"><h2>${esc(cur.name)}</h2><p class="sub">${esc(cur.hood)} · ${m.own ? `owned since ${A.dateLabel(m.since, { month: 'short', year: 'numeric' })}` : 'rented'} · ${money(c.total)} a month: ${costLine(c)}</p>
      <div class="figs"><div class="fig"><span>Home comfort</span><strong>${A.homeComfort()}</strong><small>+${A.comfortEnergy()} energy each morning</small></div>
      ${m.own ? `<div class="fig"><span>Equity</span><strong>${money(A.homeEquity())}</strong><small>Worth ${money(m.value)}, owe ${money(m.loan || 0)}</small></div>` : ''}
      <div class="fig"><span>Personal account</span><strong>${money(A.personal())}</strong><small>Pays the home</small></div>
      <div class="fig"><span>In storage</span><strong>${st}</strong><small>${st ? 'Place them in build mode (B)' : 'Nothing waiting'}</small></div></div>
      <p class="sub">${A.hasDiningTable() ? 'You have a dining table: host friends or a partner executive for dinner at home.' : 'Add a dining table in build mode to host dinners at home.'} Moving takes ${A.MOVE_H} hours and ${A.MOVE_E} energy; your furniture comes with you and anything that does not fit goes to storage. A home you own becomes a rental when you move out.</p></section>
    <div class="hlist">${cards}</div>`;
}

/** After the move: unpack what fits where it stood in the old place, point the city's home marker here, walk in. */
export function afterHomeMove() {
  syncHomePlace();
  loadWorldData().then(() => {
    const key = A.homeKey(), d = W.data[key]; if (!d) return;
    const placed = [];
    const fits = (ps) => ps.every(p => {
      const f = p.foot; if (f[0] < 0.05 || f[1] < 0.05 || f[2] > d.w - 0.05 || f[3] > d.d - 0.05) return false;
      if (d.exits.some(e => f[0] < e.rect[2] + 0.2 && f[2] > e.rect[0] - 0.2 && f[1] < 1.2)) return false;
      if (!p.solid) return true;
      if ((d.blocks || []).some(b => f[0] < b[2] - 0.02 && f[2] > b[0] + 0.02 && f[1] < b[3] - 0.02 && f[3] > b[1] + 0.02)) return false;
      if (p.flat) return true;
      if ((d.doors || []).some(b => f[0] < b[2] && f[2] > b[0] && f[1] < b[3] && f[3] > b[1])) return false;
      if ((d.blocks || []).some(b => f[0] < b[2] - 0.02 && f[2] > b[0] + 0.02 && f[1] < b[3] - 0.02 && f[3] > b[1] + 0.02)) return false;
      return !placed.some(q => q.solid && f[0] < q.foot[2] - 0.03 && f[2] > q.foot[0] + 0.03 && f[1] < q.foot[3] - 0.03 && f[3] > q.foot[1] + 0.03);
    });
    for (const it of A.roomItems(key)) placed.push(...itemProps(d, it));
    // first where each piece stood in the old place, then the first free spot (biggest pieces first)
    const st = A.storage(), area = (s) => { const ps = itemProps(d, { u: 'a', f: s.f, x: 0, y: 0, r: A.FURN_BY_ID[s.f]?.rots[0] || 0 }); return ps.reduce((a, p) => a + (p.foot[2] - p.foot[0]) * (p.foot[3] - p.foot[1]), 0); };
    const order = st.map((s, i) => ({ s, i, a: area(s) })).filter(o => o.s.x != null).sort((a, b) => b.a - a.a);
    const put = [];
    for (const { s, i } of order) {
      const f = A.FURN_BY_ID[s.f]; if (!f) continue;
      let spot = null;
      const tryAt = (x, y, r) => { const ps = itemProps(d, { u: 'try', f: s.f, x, y, r }); return ps.length && fits(ps) ? ps : null; };
      const R = ROOMS[key] || {}, inside = (x, y, qs) => !qs || qs.some(q => x > q[0] && x < q[2] && y > q[1] && y < q[3]);
      let ps = inside(s.x, s.y, R[f.group]) ? tryAt(s.x, s.y, s.r) : null; if (ps) spot = [s.x, s.y, s.r];
      // the room it belongs in first (beds in a bedroom, the treadmill in the gym room), then anywhere
      const want = [...(R[f.group] || []), ...(f.group === 'Tables' ? R.Kitchen || [] : []), ...(R.living || []), [0, 0, d.w, d.d]];
      for (const q of want) for (let y = q[3] - 0.5; !spot && y > q[1] + 0.3; y -= 0.25) for (let x = q[0] + 0.5; !spot && x < q[2] - 0.3; x += 0.25) for (const r of f.rots) { ps = tryAt(x, y, r); if (ps) { spot = [x, y, r]; break; } }
      if (spot) { put.push([i, spot]); placed.push(...ps); }
    }
    put.sort((a, b) => b[0] - a[0]);
    for (const [i, [x, y, r]] of put) A.placeStored(key, i, x, y, r);
    for (const s of A.storage()) { delete s.x; delete s.y; delete s.r; }
    if (A.storage().length) A.toast(`${A.storage().length} piece${A.storage().length > 1 ? 's' : ''} went to storage. Place them in build mode (B).`);
    if (G.S.scene === 'apartment' && W.scene) { W.scene = null; enterScene('apartment', 'spawn'); } else refreshScene();
    A.save(); UI.afterAction();
  });
}
/** The dining table at home: who is coming to dinner. */
export function dinnerDialog() {
  const S = G.S, friends = ['Jordan', 'Sam', 'Taylor', 'Casey', 'Morgan', 'Riley'], f = friends[(S.player.company || 'x').length % friends.length];
  const execs = A.PRIME_PROFILES.filter(x => A.prel(x.co) >= A.PARTNER_OUTINGS.home.min).sort((a, b) => A.prel(b.co) - A.prel(a.co)).slice(0, 4);
  const pres = A.homePrestige();
  const run = (n, arg) => { const r = A.doAction(n, arg); if (r) A.toast(r, 'bad'); UI.afterAction(); };
  UI.showDialog({ name: 'Dinner at your place', role: A.homeDef(A.myHome().id).name,
    text: `Cook for people you like, or for people you want to like you. ${pres >= 3 ? 'Your home does half the work: executives remember a dinner here.' : 'A nicer home makes dinners land better with executives.'}${execs.length ? '' : `\n\nPartner executives come once you know them (relationship ${A.PARTNER_OUTINGS.home.min}+).`}`,
    choices: [{ label: `Friends over: ${f} and the old crew (2.5h, eases burnout)`, fn: () => run('friendDinner') },
      ...execs.map(x => ({ label: `Host ${x.exec}, ${x.co} (${A.PARTNER_OUTINGS.home.h}h, ${money(A.PARTNER_OUTINGS.home.cost)})${x.likes === 'dinner' ? ', loves a dinner' : ''}`, fn: () => run('partner', x.co + '|home') }))] });
}
Object.assign(UI, { dinnerDialog, afterHomeMove });
