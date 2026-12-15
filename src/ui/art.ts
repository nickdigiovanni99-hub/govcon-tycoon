// @ts-nocheck
// GovCon Tycoon: procedural character and prop art
export function shade(hex, amt) {
  let c = hex.replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join('');
  const n = parseInt(c, 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = amt < 0 ? 0 : 255, p = Math.abs(amt);
  r = Math.round((f - r) * p + r); g = Math.round((f - g) * p + g); b = Math.round((f - b) * p + b);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}
export function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

// Draws a chibi person standing with feet at (x,y). s = scale.
export function drawPerson(ctx, x, y, look, o = {}) {
  const s = o.s || 1, dir = o.dir || 'down', t = o.t || 0, moving = !!o.moving, seated = !!o.seated;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const swing = moving ? Math.sin(t * 10) : 0;
  const bob = moving ? Math.abs(Math.sin(t * 10)) * 1.5 : Math.sin(t * 2) * 0.4;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(0, 0, 12, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(0, -bob);
  const oc = look.outfitColor, dark = shade(oc, -0.28);
  const pants = { Suit: shade(oc, -0.15), Blazer: '#2a2f3a', Polo: '#8b7a5a', Hoodie: '#3b4a66', Dress: look.skin }[look.outfit] || '#2a2f3a';
  // legs
  if (!seated) {
    const l1 = swing * 3, l2 = -swing * 3;
    ctx.fillStyle = pants;
    rr(ctx, -7, -15 + Math.min(0, l1), 6, 14 - Math.min(0, l1) + Math.max(0, l1) * 0, 2); ctx.fill();
    rr(ctx, 1, -15 + Math.min(0, l2), 6, 14 - Math.min(0, l2), 2); ctx.fill();
    ctx.fillStyle = '#1e1b19';
    rr(ctx, -8, -3 + Math.min(0, l1), 8, 4, 2); ctx.fill();
    rr(ctx, 0, -3 + Math.min(0, l2), 8, 4, 2); ctx.fill();
  } else {
    ctx.fillStyle = pants; rr(ctx, -8, -16, 16, 7, 3); ctx.fill();
  }
  // torso
  const by = seated ? -34 : -34;
  if (look.outfit === 'Dress') {
    ctx.fillStyle = oc; ctx.beginPath(); ctx.moveTo(-9, by + 4); ctx.lineTo(9, by + 4); ctx.lineTo(12, -9); ctx.lineTo(-12, -9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = dark; ctx.fillRect(-9, by + 12, 18, 2);
  } else {
    ctx.fillStyle = oc; rr(ctx, -10, by + 2, 20, 21, 6); ctx.fill();
    ctx.fillStyle = dark; ctx.fillRect(-10, by + 19, 20, 4);
  }
  if (dir !== 'up') {
    if (look.outfit === 'Suit' || look.outfit === 'Blazer') {
      ctx.fillStyle = '#f4f2ee'; ctx.beginPath(); ctx.moveTo(-4, by + 2); ctx.lineTo(4, by + 2); ctx.lineTo(0, by + 12); ctx.closePath(); ctx.fill();
      if (look.outfit === 'Suit') { ctx.fillStyle = '#9b2335'; ctx.beginPath(); ctx.moveTo(-1.5, by + 3); ctx.lineTo(1.5, by + 3); ctx.lineTo(1.2, by + 11); ctx.lineTo(0, by + 13); ctx.lineTo(-1.2, by + 11); ctx.closePath(); ctx.fill(); }
      ctx.strokeStyle = dark; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-4, by + 2); ctx.lineTo(-1, by + 14); ctx.moveTo(4, by + 2); ctx.lineTo(1, by + 14); ctx.stroke();
    } else if (look.outfit === 'Polo') {
      ctx.fillStyle = shade(oc, 0.2); ctx.beginPath(); ctx.moveTo(-6, by + 2); ctx.lineTo(0, by + 7); ctx.lineTo(6, by + 2); ctx.closePath(); ctx.fill();
    } else if (look.outfit === 'Hoodie') {
      ctx.strokeStyle = '#eee'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-2, by + 3); ctx.lineTo(-2, by + 9); ctx.moveTo(2, by + 3); ctx.lineTo(2, by + 9); ctx.stroke();
      ctx.fillStyle = dark; rr(ctx, -6, by + 13, 12, 5, 2); ctx.fill();
    }
  }
  // arms
  const a1 = seated ? 0 : swing * 3;
  ctx.fillStyle = shade(oc, -0.08);
  if (dir === 'left' || dir === 'right') {
    const sx = dir === 'left' ? 1 : -1;
    rr(ctx, -3 + sx, by + 4 + a1, 6, 15, 3); ctx.fill(); ctx.fillStyle = look.skin; ctx.beginPath(); ctx.arc(sx, by + 20 + a1, 2.8, 0, 7); ctx.fill();
  } else {
    rr(ctx, -14, by + 4 + a1, 5, 15, 2.5); ctx.fill(); rr(ctx, 9, by + 4 - a1, 5, 15, 2.5); ctx.fill();
    ctx.fillStyle = look.skin; ctx.beginPath(); ctx.arc(-11.5, by + 20 + a1, 2.8, 0, 7); ctx.arc(11.5, by + 20 - a1, 2.8, 0, 7); ctx.fill();
  }
  // neck + head
  const hy = by - 9;
  ctx.fillStyle = shade(look.skin, -0.1); ctx.fillRect(-3, by - 1, 6, 4);
  ctx.fillStyle = look.skin; ctx.beginPath(); ctx.arc(0, hy, 11.5, 0, Math.PI * 2); ctx.fill();
  if (dir === 'down' || dir === 'up') { ctx.beginPath(); ctx.arc(-11, hy + 1, 2.5, 0, 7); ctx.arc(11, hy + 1, 2.5, 0, 7); ctx.fill(); }
  drawHair(ctx, look, hy, dir, 'back');
  // face
  if (dir !== 'up') {
    const fx = dir === 'left' ? -4 : dir === 'right' ? 4 : 0;
    ctx.fillStyle = '#2a211c';
    if (dir === 'down') { ctx.beginPath(); ctx.ellipse(fx - 4.2, hy + 1, 1.5, 2, 0, 0, 7); ctx.ellipse(fx + 4.2, hy + 1, 1.5, 2, 0, 0, 7); ctx.fill(); }
    else { ctx.beginPath(); ctx.ellipse(fx + (dir === 'left' ? -2 : 2), hy + 1, 1.5, 2, 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(214,110,96,0.25)'; ctx.beginPath(); ctx.arc(fx - 6, hy + 5, 2.2, 0, 7); ctx.arc(fx + 6, hy + 5, 2.2, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(60,30,25,0.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(fx, hy + 5, 2.2, 0.2, Math.PI - 0.2); ctx.stroke();
  }
  drawHair(ctx, look, hy, dir, 'front');
  ctx.restore();
}
function drawHair(ctx, look, hy, dir, layer) {
  const c = look.hairColor, st = look.hair;
  ctx.fillStyle = c;
  if (st === 'Bald') { if (layer === 'front') { ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.ellipse(-3, hy - 7, 4, 2, -0.4, 0, 7); ctx.fill(); } return; }
  if (layer === 'back') {
    if (st === 'Long') { rr(ctx, -12.5, hy - 6, 25, 22, 6); ctx.fill(); }
    if (st === 'Curly' && dir === 'up') { ctx.beginPath(); ctx.arc(0, hy, 13, 0, 7); ctx.fill(); }
    return;
  }
  if (dir === 'up') {
    ctx.beginPath(); ctx.arc(0, hy - 1, 12, 0, Math.PI * 2); ctx.fill();
    if (st === 'Bun') { ctx.beginPath(); ctx.arc(0, hy - 8, 5.5, 0, 7); ctx.fill(); }
    return;
  }
  switch (st) {
    case 'Buzz': ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.arc(0, hy, 11.8, Math.PI * 1.05, Math.PI * 1.95); ctx.fill(); ctx.globalAlpha = 1; break;
    case 'Short': ctx.beginPath(); ctx.arc(0, hy - 1, 12.2, Math.PI * 0.95, Math.PI * 2.05); ctx.lineTo(9, hy - 4); ctx.quadraticCurveTo(0, hy - 9, -11, hy - 2); ctx.fill(); break;
    case 'Side part': ctx.beginPath(); ctx.arc(0, hy - 1, 12.4, Math.PI * 0.92, Math.PI * 2.08); ctx.quadraticCurveTo(4, hy - 10, -3, hy - 4); ctx.quadraticCurveTo(-8, hy - 1, -12, hy + 2); ctx.fill(); break;
    case 'Long': ctx.beginPath(); ctx.arc(0, hy - 1, 12.6, Math.PI * 0.9, Math.PI * 2.1); ctx.quadraticCurveTo(2, hy - 7, -12, hy + 3); ctx.fill(); break;
    case 'Bun': ctx.beginPath(); ctx.arc(0, hy - 1, 12.2, Math.PI * 0.95, Math.PI * 2.05); ctx.quadraticCurveTo(0, hy - 8, -11, hy - 1); ctx.fill(); ctx.beginPath(); ctx.arc(0, hy - 13, 5.5, 0, 7); ctx.fill(); break;
    case 'Curly': for (let i = 0; i < 9; i++) { const a = Math.PI * (0.9 + i * 0.15); ctx.beginPath(); ctx.arc(Math.cos(a) * 11, hy - 1 + Math.sin(a) * 11, 4.6, 0, 7); ctx.fill(); } break;
  }
}

// Avatar bust for UI
export function drawAvatarCanvas(cv, look, opts = {}) {
  const ctx = cv.getContext('2d'); const w = cv.width, h = cv.height;
  ctx.clearRect(0, 0, w, h);
  if (opts.bg) { ctx.fillStyle = opts.bg; ctx.fillRect(0, 0, w, h); }
  drawPerson(ctx, w / 2, h * (opts.full ? 0.9 : 1.25), look, { s: (opts.full ? h / 70 : h / 44), dir: 'down', t: opts.t || 0 });
}
