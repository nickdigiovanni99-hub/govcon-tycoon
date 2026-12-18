// @ts-nocheck
// GovCon Tycoon: weather. Each city has its own climate; the day's weather is seeded from the date,
// so it is the same every time you look. Rain, storms and snow are drawn as screen-space particles
// over the city, with a matching colour grade and sound.
import { G, gameDate } from '../api';

// chance of rain and snow by month (0 = January), and how often it's simply overcast
const CLIMATE = {
  dc:  { rain: [.18, .18, .22, .24, .26, .22, .22, .2, .18, .18, .18, .18], snow: [.16, .14, .05, 0, 0, 0, 0, 0, 0, 0, .02, .08], cloud: .25 },
  nyc: { rain: [.2, .2, .24, .26, .26, .22, .22, .2, .2, .2, .22, .22], snow: [.2, .18, .08, .01, 0, 0, 0, 0, 0, 0, .03, .12], cloud: .3 },
  la:  { rain: [.12, .14, .1, .04, .01, 0, 0, 0, .01, .03, .06, .1], snow: [], cloud: .12 },
  sd:  { rain: [.12, .14, .1, .05, .02, .01, 0, 0, .01, .03, .06, .1], snow: [], cloud: .2 },
  mia: { rain: [.12, .1, .12, .14, .28, .45, .45, .48, .45, .3, .15, .12], snow: [], cloud: .2, storms: true },
  hsv: { rain: [.25, .24, .26, .24, .24, .24, .26, .22, .18, .18, .22, .25], snow: [.04, .03, 0, 0, 0, 0, 0, 0, 0, 0, 0, .02], cloud: .25, storms: true },
  ric: { rain: [.2, .2, .22, .22, .24, .24, .26, .22, .18, .18, .18, .2], snow: [.1, .08, .03, 0, 0, 0, 0, 0, 0, 0, .01, .05], cloud: .25 },
  las: { rain: [.06, .06, .05, .02, .01, .01, .05, .06, .03, .02, .02, .04], snow: [], cloud: .08 },
  sea: { rain: [.55, .5, .5, .42, .32, .25, .1, .12, .22, .4, .55, .55], snow: [.06, .04, .02, 0, 0, 0, 0, 0, 0, 0, .02, .05], cloud: .4 },
  cle: { rain: [.22, .2, .26, .3, .3, .26, .26, .24, .24, .26, .28, .26], snow: [.32, .28, .16, .04, 0, 0, 0, 0, 0, 0, .1, .26], cloud: .4 },
};
const LABEL = { clear: 'Clear', cloudy: 'Overcast', rain: 'Rain', storm: 'Thunderstorm', snow: 'Snow', fog: 'Fog' };

function h01(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
const FOGGY = { dc: 0.16, sea: 0.25, sd: 0.22, la: 0.15, nyc: 0.1, cle: 0.12, ric: 0.12, mia: 0.05 };
export function weatherFor(day, city = 'dc', hour = 12) {
  const c = CLIMATE[city] || CLIMATE.dc, m = gameDate(day).getMonth();
  const seed = day * 31 + (city.charCodeAt(0) + city.charCodeAt(city.length - 1) * 7);
  const r = h01(seed), half = hour < 13 ? 0 : 1, r2 = h01(seed * 3 + half);
  const snow = c.snow[m] || 0, rain = c.rain[m] || 0;
  // showers come and go over the day: only part of a wet day is wet
  const wetNow = r2 < 0.7;
  if (r < snow) return { kind: wetNow ? 'snow' : 'cloudy', amt: 0.4 + h01(seed + 5) * 0.6 };
  if (r < snow + rain) { const storm = c.storms && m >= 4 && m <= 8 && h01(seed + 9) < 0.4; return { kind: wetNow ? (storm ? 'storm' : 'rain') : 'cloudy', amt: 0.35 + h01(seed + 5) * 0.65 }; }
  // morning fog in river and coast cities in spring and autumn, burning off by late morning
  if (FOGGY[city] && (m >= 2 && m <= 4 || m >= 8 && m <= 10) && hour >= 4 && hour < 10.5 && h01(seed + 13) < FOGGY[city]) return { kind: 'fog', amt: 0.5 + h01(seed + 17) * 0.5 };
  if (r < snow + rain + c.cloud) return { kind: 'cloudy', amt: 0.6 };
  return { kind: 'clear', amt: 0 };
}
export function weatherLabel(w) { return w.kind === 'rain' && w.amt < 0.55 ? 'Light rain' : w.kind === 'snow' && w.amt < 0.55 ? 'Light snow' : LABEL[w.kind]; }
export function currentWeather() { const S = G.S; return S ? weatherFor(S.day, S.city || 'dc', S.hour) : { kind: 'clear', amt: 0 }; }

const P = { list: [], kind: '', flash: 0, nextBolt: 0 };
// Draw the weather over the finished city frame. (vx, vy) is how far the view moved this frame, in pixels.
export function drawWeather(ctx, cw, ch, dt, vx = 0, vy = 0) {
  const w = currentWeather();
  if (w.kind === 'clear') { P.list.length = 0; return w; }
  // grade
  if (w.kind === 'cloudy') { ctx.fillStyle = 'rgba(96,108,124,0.16)'; ctx.fillRect(0, 0, cw, ch); }
  if (w.kind === 'fog') { ctx.fillStyle = `rgba(200,206,212,${0.22 + w.amt * 0.2})`; ctx.fillRect(0, 0, cw, ch); return w; }
  if (w.kind === 'rain' || w.kind === 'storm') { ctx.fillStyle = `rgba(40,56,80,${0.16 + w.amt * 0.14})`; ctx.fillRect(0, 0, cw, ch); }
  if (w.kind === 'snow') { ctx.fillStyle = `rgba(225,232,242,${0.08 + w.amt * 0.1})`; ctx.fillRect(0, 0, cw, ch); }
  if (w.kind === 'cloudy') return w;
  // particles
  const want = Math.round((w.kind === 'snow' ? 520 : 420) * w.amt * (cw * ch) / (1360 * 860));
  if (P.kind !== w.kind) { P.list.length = 0; P.kind = w.kind; }
  while (P.list.length < want) P.list.push({ x: Math.random() * cw, y: Math.random() * ch, z: 0.4 + Math.random() * 0.6, ph: Math.random() * 6.28 });
  if (P.list.length > want) P.list.length = want;
  ctx.save();
  if (w.kind === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const p of P.list) {
      p.ph += dt * 1.3; p.y += (28 + 40 * p.z) * dt - vy * p.z; p.x += Math.sin(p.ph) * 14 * dt - vx * p.z + 6 * dt;
      if (p.y > ch + 4) { p.y = -4; p.x = Math.random() * cw; } if (p.y < -6) p.y = ch + 2; if (p.x > cw + 4) p.x = -4; if (p.x < -6) p.x = cw + 2;
      ctx.globalAlpha = 0.5 + p.z * 0.5; ctx.beginPath(); ctx.arc(p.x, p.y, 1 + p.z * 2.2, 0, 6.29); ctx.fill();
    }
  } else {
    ctx.strokeStyle = 'rgba(200,215,235,0.55)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (const p of P.list) {
      const sp = 700 + 500 * p.z; p.y += sp * dt - vy * p.z; p.x += -sp * 0.18 * dt - vx * p.z;
      if (p.y > ch + 20) { p.y = -20; p.x = Math.random() * (cw + 100); } if (p.y < -30) p.y = ch; if (p.x < -20) p.x = cw + 10; if (p.x > cw + 30) p.x = -10;
      const L = 10 + 12 * p.z; ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + L * 0.18, p.y - L);
    }
    ctx.stroke();
    if (w.kind === 'storm') {
      P.nextBolt -= dt; if (P.nextBolt <= 0) { P.nextBolt = 6 + Math.random() * 14; P.flash = 1; }
      if (P.flash > 0) { ctx.globalAlpha = P.flash * 0.5; ctx.fillStyle = '#eef2ff'; ctx.fillRect(0, 0, cw, ch); P.flash = Math.max(0, P.flash - dt * 4); }
    }
  }
  ctx.restore();
  return w;
}
