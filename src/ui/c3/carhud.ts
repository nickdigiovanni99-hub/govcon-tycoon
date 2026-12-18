// The driving dashboard, drawn on the 2D overlay over the 3D city: a tachometer with the redline and a live
// needle, the gear and gearbox mode, a digital speedometer, fuel and coolant gauges, the odometer, warning lights
// (amber and red, flashing for TCS and ABS), and a top-down damage diagram of the four body zones.

export interface HudData {
  speed: number; rpm: number; redline: number; gear: number; manual: boolean; on: boolean;
  fuel: number; temp: number; odo: number; trip: number; warn: string[]; dmg: { front: number; rear: number; left: number; right: number };
  limit?: number; tcs: boolean; abs: boolean; limiter: boolean; hb: boolean; denied: boolean; engine: string; tyresFlat: boolean; taxi: boolean;
}
const RED = '#ff4b3a', AMBER = '#ffb321', DIM = 'rgba(255,255,255,0.12)';
const LIGHTS: Record<string, { t: string; c: string }> = {
  fuel: { t: 'FUEL', c: AMBER }, oil: { t: 'OIL', c: RED }, engine: { t: 'CHECK ENGINE', c: AMBER }, battery: { t: 'BATT', c: RED }, temp: { t: 'TEMP', c: RED },
  brake: { t: 'BRAKE', c: RED }, tyre: { t: 'TIRE', c: AMBER }, service: { t: 'SERVICE', c: AMBER },
};

function round(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { g.beginPath(); g.roundRect(x, y, w, h, r); }

export function drawCarHud(g: CanvasRenderingContext2D, cw: number, ch: number, d: HudData, t: number) {
  const sc = Math.max(0.75, Math.min(1.15, cw / 1400)), W = 430, H = 150;
  g.save(); g.translate(14, ch - 14 - H * sc); g.scale(sc, sc);
  // panel
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, 'rgba(14,18,26,0.86)'); bg.addColorStop(1, 'rgba(6,8,12,0.9)');
  g.fillStyle = bg; round(g, 0, 0, W, H, 18); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.09)'; g.lineWidth = 1; round(g, 0.5, 0.5, W - 1, H - 1, 18); g.stroke();
  // ---- tachometer ----
  const cx = 78, cy = 80, R = 62, a0 = Math.PI * 0.75, a1 = Math.PI * 2.25, top = Math.ceil((d.redline + 900) / 1000) * 1000;
  const ang = (r: number) => a0 + (a1 - a0) * Math.max(0, Math.min(1, r / top));
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 8; g.beginPath(); g.arc(cx, cy, R, a0, a1); g.stroke();
  g.strokeStyle = 'rgba(255,60,40,0.75)'; g.beginPath(); g.arc(cx, cy, R, ang(d.redline), a1); g.stroke();
  // lit arc up to the needle
  const rpm = d.on ? d.rpm : 0, ar = g.createLinearGradient(cx - R, 0, cx + R, 0); ar.addColorStop(0, '#3fa7ff'); ar.addColorStop(0.7, '#9fd4ff'); ar.addColorStop(1, '#ffffff');
  g.strokeStyle = ar; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, R, a0, ang(rpm)); g.stroke();
  g.lineCap = 'butt'; g.font = '600 10px "Public Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let r = 0; r <= top; r += 500) {
    const a = ang(r), big = r % 1000 === 0, c = Math.cos(a), s = Math.sin(a);
    g.strokeStyle = r >= d.redline ? RED : big ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.35)'; g.lineWidth = big ? 2 : 1;
    g.beginPath(); g.moveTo(cx + c * (R - 11), cy + s * (R - 11)); g.lineTo(cx + c * (R - (big ? 19 : 15)), cy + s * (R - (big ? 19 : 15))); g.stroke();
    if (big) { g.fillStyle = r >= d.redline ? RED : 'rgba(255,255,255,0.75)'; g.fillText(String(r / 1000), cx + c * (R - 28), cy + s * (R - 28)); }
  }
  // needle
  const na = ang(rpm);
  g.strokeStyle = d.limiter && Math.sin(t * 40) > 0 ? '#fff' : '#ff5a36'; g.lineWidth = 3; g.lineCap = 'round';
  g.beginPath(); g.moveTo(cx - Math.cos(na) * 8, cy - Math.sin(na) * 8); g.lineTo(cx + Math.cos(na) * (R - 6), cy + Math.sin(na) * (R - 6)); g.stroke();
  g.fillStyle = '#20242c'; g.beginPath(); g.arc(cx, cy, 15, 0, Math.PI * 2); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 1; g.stroke();
  // gear in the hub
  const gearTxt = d.taxi ? 'D' : !d.on ? 'P' : d.gear < 0 ? 'R' : (d.manual ? '' : '') + d.gear;
  g.fillStyle = d.denied ? RED : d.gear < 0 ? '#ffd2c8' : '#fff'; g.font = '800 17px "Public Sans", sans-serif'; g.fillText(gearTxt, cx, cy + 1);
  g.fillStyle = 'rgba(255,255,255,0.5)'; g.font = '600 9px "Public Sans", sans-serif'; g.fillText('x1000 rpm', cx, cy + 34);
  // ---- speed ----
  const mph = Math.round(Math.abs(d.speed) * 2.237);
  const lim = d.limit || 0, speeding = lim > 0 && mph > lim + 10;
  g.textAlign = 'right'; g.fillStyle = speeding ? (Math.sin(t * 8) > 0 ? '#ff6b5a' : '#ffb0a6') : '#fff'; g.font = '800 46px "Public Sans", sans-serif'; g.fillText(String(mph), 238, 58);
  // the posted speed limit, as a little U.S. sign above the panel's right corner
  if (lim > 0 && !d.taxi) {
    const sx = W - 52, sy = -70;
    g.fillStyle = '#fff'; round(g, sx, sy, 44, 58, 5); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 2; round(g, sx + 3, sy + 3, 38, 52, 3); g.stroke();
    g.fillStyle = '#111'; g.textAlign = 'center'; g.font = '800 8px "Public Sans", sans-serif'; g.fillText('SPEED', sx + 22, sy + 14); g.fillText('LIMIT', sx + 22, sy + 23);
    g.font = '800 22px "Public Sans", sans-serif'; g.fillText(String(lim), sx + 22, sy + 42);
  }
  g.textAlign = 'left'; g.fillStyle = 'rgba(255,255,255,0.6)'; g.font = '700 12px "Public Sans", sans-serif'; g.fillText('MPH', 244, 68);
  // gearbox mode
  g.font = '700 11px "Public Sans", sans-serif'; const modes = d.manual ? ['M'] : ['P', 'R', 'N', 'D'];
  if (!d.taxi) {
    let x = 156; const sel = !d.on ? 'P' : d.gear < 0 ? 'R' : d.manual ? 'M' : 'D';
    for (const m of modes) { g.fillStyle = m === sel ? '#fff' : 'rgba(255,255,255,0.3)'; g.fillText(m + (m === 'M' ? d.gear + '  MANUAL' : ''), x, 96); x += 15; }
  } else { g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillText('TAXI', 156, 96); }
  // ---- fuel and temperature bars ----
  const bar = (x: number, y: number, w: number, v: number, lo: string, hi: string, label: string, warn: boolean, hot = false) => {
    g.fillStyle = 'rgba(255,255,255,0.08)'; round(g, x, y, w, 5, 2.5); g.fill();
    const col = warn ? (hot ? RED : AMBER) : '#8fd0ff';
    g.fillStyle = col; round(g, x, y, Math.max(3, w * Math.max(0, Math.min(1, v))), 5, 2.5); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.45)'; g.font = '600 9px "Public Sans", sans-serif'; g.textAlign = 'left'; g.fillText(lo, x, y + 13); g.textAlign = 'right'; g.fillText(hi, x + w, y + 13);
    g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillText(label, x + w / 2, y + 13);
  };
  if (!d.taxi) {
    bar(156, 108, 100, d.fuel, 'E', 'F', 'FUEL', d.fuel < 0.12);
    bar(156, 130, 100, (d.temp - 100) / 160, 'C', 'H', 'TEMP', d.temp > 235, true);
    // temperature needle tick at normal operating temperature
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(156 + 100 * (195 - 100) / 160 - 0.5, 106, 1, 9);
  }
  // ---- right column: odometer, damage diagram, lights ----
  g.textAlign = 'left'; g.fillStyle = 'rgba(255,255,255,0.55)'; g.font = '600 10px "Public Sans", sans-serif';
  if (!d.taxi) { g.fillText(`ODO ${Math.round(d.odo).toLocaleString('en-US')} mi`, 290, 22); g.fillText(`TRIP ${d.trip.toFixed(1)}`, 290, 36); }
  g.fillStyle = 'rgba(255,255,255,0.38)'; g.font = '600 9px "Public Sans", sans-serif'; g.fillText(d.engine, 290, 50);
  if (!d.taxi) {
    // damage: a little car seen from above, nose up, each zone shaded green -> amber -> red
    const bx = 372, by = 62, bw = 30, bh = 58;
    const zc = (v: number) => v < 0.05 ? 'rgba(120,200,140,0.55)' : v < 0.35 ? 'rgba(255,190,60,0.8)' : v < 0.7 ? 'rgba(255,120,40,0.9)' : 'rgba(255,50,40,0.95)';
    g.fillStyle = 'rgba(255,255,255,0.06)'; round(g, bx, by, bw, bh, 9); g.fill();
    g.fillStyle = zc(d.dmg.front); round(g, bx + 3, by + 2, bw - 6, 12, 6); g.fill();
    g.fillStyle = zc(d.dmg.rear); round(g, bx + 3, by + bh - 14, bw - 6, 12, 5); g.fill();
    g.fillStyle = zc(d.dmg.left); round(g, bx + 1, by + 16, 5, bh - 32, 2); g.fill();
    g.fillStyle = zc(d.dmg.right); round(g, bx + bw - 6, by + 16, 5, bh - 32, 2); g.fill();
    g.fillStyle = 'rgba(160,200,255,0.25)'; round(g, bx + 8, by + 18, bw - 16, 10, 3); g.fill(); round(g, bx + 8, by + bh - 26, bw - 16, 7, 3); g.fill();
    if (d.tyresFlat) { g.fillStyle = RED; g.beginPath(); g.arc(bx + bw + 2, by + 18, 3, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.4)'; g.textAlign = 'center'; g.fillText('BODY', bx + bw / 2, by + bh + 10);
  }
  // warning lights: a fixed grid, unlit lamps stay faintly visible like a real cluster
  const lamps: { t: string; c: string; on: boolean }[] = [];
  const flash = Math.sin(t * 14) > 0;
  lamps.push({ t: 'TCS', c: AMBER, on: d.tcs && flash }, { t: 'ABS', c: AMBER, on: d.abs && flash }, { t: 'P', c: RED, on: d.hb });
  if (!d.taxi) for (const k of ['engine', 'oil', 'battery', 'temp', 'brake', 'fuel', 'tyre', 'service']) lamps.push({ ...LIGHTS[k], on: d.warn.includes(k) });
  g.font = '700 8px "Public Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let lx = 290, ly = 62;
  for (const l of lamps) {
    const w = Math.max(24, g.measureText(l.t).width + 10);
    if (lx + w > 366) { lx = 290; ly += 15; }
    g.fillStyle = l.on ? l.c : DIM; round(g, lx, ly, w, 12, 3); g.fill();
    g.fillStyle = l.on ? '#140a00' : 'rgba(255,255,255,0.18)'; g.fillText(l.t, lx + w / 2, ly + 6.5);
    lx += w + 3;
  }
  g.restore(); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
}
