// Shop interiors behind street-level glass: one picture per kind of shop, plus two office lobbies. facade.ts paints
// them into the distant storefronts and, up close, uses them as the back wall of a ray-cast room (facadeMaterial).
import * as THREE from 'three';

/** One shop per bay of the 'store' facade, in order; the interior card has the same index. All names are invented. */
export const SHOPS: { name: string; band: string; ink: string; font: string }[] = [
  { name: 'Foggy Cup Coffee', band: '#23312b', ink: '#efe6d2', font: '600 {s}px Georgia, serif' },
  { name: 'FARRAGUT MARKET', band: '#1d4a34', ink: '#f6f1e2', font: 'bold {s}px Arial, sans-serif' },
  { name: 'HALE & WREN', band: '#1b1c1f', ink: '#e9e4da', font: '500 {s}px Georgia, serif' },
  { name: 'Second Draft Books', band: '#4a2320', ink: '#f0dfb8', font: 'italic 600 {s}px Georgia, serif' },
  { name: 'THE QUORUM GRILL', band: '#2a211b', ink: '#e8b765', font: 'bold {s}px Georgia, serif' },
  { name: 'CORNERSTONE PHARMACY', band: '#e4e3de', ink: '#a02a2c', font: 'bold {s}px Arial, sans-serif' },
  { name: 'Quick Press Cleaners', band: '#1f3d63', ink: '#f2f4f6', font: 'bold {s}px Arial, sans-serif' },
  { name: 'NOODLE BUREAU', band: '#8c2a20', ink: '#fbeccb', font: 'bold {s}px Arial, sans-serif' },
];
/** cards per row and rows in the atlas; the last two used cards are lobbies */
export const CARD_COLS = 4, CARD_ROWS = 3, LOBBY_CARD = 8;
const W = 512, H = 340;

let canvas: HTMLCanvasElement | null = null, tex: THREE.CanvasTexture | null = null;
export function shopCanvas(): HTMLCanvasElement {
  if (canvas) return canvas;
  const c = canvas = document.createElement('canvas'); c.width = W * CARD_COLS; c.height = H * CARD_ROWS;
  const g = c.getContext('2d')!; let s = 90210;
  const r = (a = 0, b = 1) => a + (b - a) * ((s = (s * 16807) % 2147483647) / 2147483647), pick = <T>(a: T[]) => a[Math.floor(r() * a.length)];
  const R = (x: number, y: number, w: number, h: number, col: string) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const V = (x: number, y: number, w: number, h: number, a: string, b: string) => { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(x, y, w, h); };
  const glow = (x: number, y: number, rad: number, col: string) => { const q = g.createRadialGradient(x, y, 0, x, y, rad); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); };
  /** a wall shelf unit packed with goods of varied height, width and colour */
  const shelves = (x: number, y: number, w: number, h: number, n: number, cols: string[], unit = '#6b5641', gw: [number, number] = [5, 13]) => {
    R(x, y, w, h, unit); const sh = h / n;
    for (let k = 0; k < n; k++) {
      V(x + 4, y + k * sh + 3, w - 8, sh - 7, 'rgba(0,0,0,0.5)', 'rgba(0,0,0,0.22)');
      for (let q = x + 6; q < x + w - 8;) { const run = Math.floor(r(2, 6)), col = pick(cols), ww = r(...gw), hh = sh * r(0.5, 0.82);
        for (let i = 0; i < run && q < x + w - 8 - ww; i++, q += ww + 1) { R(q, y + (k + 1) * sh - 4 - hh, ww, hh, col); R(q, y + (k + 1) * sh - 4 - hh * 0.65, ww, hh * 0.25, 'rgba(255,255,255,0.4)'); R(q + ww - 1.5, y + (k + 1) * sh - 4 - hh, 1.5, hh, 'rgba(0,0,0,0.25)'); }
        q += r(1, 6); }
      R(x, y + (k + 1) * sh - 4, w, 4, 'rgba(255,245,225,0.35)');
    }
  };
  const pendants = (n: number, y: number, col: string) => { for (let k = 0; k < n; k++) { const x = W * (k + 0.5) / n; R(x - 0.7, 0, 1.4, y, '#17130f'); glow(x, y + 8, 85, 'rgba(255,205,130,0.38)'); g.fillStyle = col; g.beginPath(); g.moveTo(x - 13, y + 10); g.lineTo(x - 5, y); g.lineTo(x + 5, y); g.lineTo(x + 13, y + 10); g.fill(); R(x - 9, y + 10, 18, 3, '#fff0c8'); } };
  const strips = (col = '#ffffff') => { for (let k = 0; k < 4; k++) { R(30 + k * 122, 7, 86, 6, col); glow(73 + k * 122, 12, 95, 'rgba(255,255,255,0.3)'); } };
  const floor = (a: string, b: string) => V(0, H - 46, W, 46, a, b);
  const table = (x: number, y: number) => { R(x - 24, y - 36, 48, 4, '#8a5f3a'); R(x - 2, y - 32, 4, 30, '#1c1a18'); R(x - 12, y - 3, 24, 3, '#1c1a18'); for (const d of [-36, 26]) { R(x + d, y - 46, 3, 46, '#2b211a'); R(x + d - (d > 0 ? 10 : 0), y - 24, 13, 3, '#2b211a'); R(x + d + (d > 0 ? -10 : 10), y - 22, 3, 22, '#2b211a'); } R(x - 8, y - 42, 6, 6, '#f2eee4'); };
  const cards: (() => void)[] = [
    () => { V(0, 0, W, H, '#5d5247', '#3c3129'); for (let k = 0; k < 11; k++) for (let q = 0; q < 26; q++) R(q * 20 + (k % 2) * 10, 96 + k * 11, 18, 9, `rgba(238,232,218,${r(0.5, 0.72)})`); // coffee: tiled back bar, menu boards
      for (let k = 0; k < 3; k++) { R(70 + k * 128, 24, 112, 62, '#181614'); g.fillStyle = '#e9e2d0'; for (let q = 0; q < 6; q++) { g.fillRect(78 + k * 128, 33 + q * 8, r(34, 62), 2); g.fillRect(160 + k * 128, 33 + q * 8, 13, 2); } }
      floor('#6d5640', '#4b3a2b'); R(40, 210, 330, 90, '#4d3423'); R(34, 204, 342, 8, '#c8b594'); V(230, 160, 120, 46, 'rgba(215,232,238,0.55)', 'rgba(255,238,200,0.75)'); for (let k = 0; k < 9; k++) R(236 + k * 12, 188 + (k % 2) * 3, 9, 8, pick(['#b87a3e', '#8a4f28', '#d9a45e']));
      R(110, 164, 66, 40, '#b4b8ba'); R(114, 168, 58, 12, '#3a3d40'); R(40, 210, 330, 90, '#4d3423'); R(34, 204, 342, 8, '#c8b594'); pendants(5, 88, '#1f1d1b'); table(430, 316); },
    () => { V(0, 0, W, H, '#dcdcd2', '#a8a69c'); shelves(0, 74, W, 212, 5, ['#b5382c', '#e0b23a', '#2f6a42', '#2c5a94', '#e8e2d2', '#c86a2a', '#7a3a6a'], '#8d8a80', [6, 14]); floor('#b9b4a6', '#8b8678'); // grocer: full shelves, produce
      for (let k = 0; k < 5; k++) { R(16 + k * 98, 262, 90, 42, '#7d5e3c'); for (let q = 0; q < 44; q++) { g.fillStyle = [['#c8372d', '#a82a22'], ['#e59a2c', '#d8821e'], ['#5a8f35', '#3f7428'], ['#e3cf4a', '#cdb634'], ['#7a3560', '#5d2549']][k][q % 2]; g.beginPath(); g.arc(22 + k * 98 + r(0, 78), 258 + r(-8, 8), 5.5, 0, 7); g.fill(); } } strips(); },
    () => { V(0, 0, W, H, '#e4ded3', '#b8afa2'); floor('#a98d6a', '#7f6848'); for (const [x, w] of [[24, 190], [300, 190]]) { R(x, 112, w, 3, '#2a2a2a'); for (let q = x + 6; q < x + w - 10; q += r(8, 13)) { const col = pick(['#2b3340', '#c9bfae', '#6b2f2c', '#4a5a4c', '#1e1f22', '#a98a5c', '#8c94a0']), h = r(64, 112); V(q, 116, 11, h, col, col); R(q + 8, 116, 2.5, h, 'rgba(0,0,0,0.28)'); } R(x, 252, w, 8, '#7a5c3c'); for (let q = x + 6; q < x + w - 30; q += 38) for (let k = 0; k < 4; k++) R(q, 246 - k * 6, 30, 5, pick(['#d8d2c4', '#39424e', '#8b9a8c', '#a5563e'])); } // clothing
      R(222, 60, 68, 200, '#f4f7f8'); R(226, 64, 60, 192, '#c4ccd0'); for (let k = 0; k < 6; k++) { R(46 + k * 84, 5, 10, 8, '#1c1c1c'); glow(51 + k * 84, 40, 75, 'rgba(255,240,214,0.5)'); } },
    () => { V(0, 0, W, H, '#5b4632', '#3a2b1e'); shelves(0, 26, W, 266, 7, ['#7a2a24', '#23405f', '#c49a3c', '#2f5540', '#ddd2bb', '#3b2c44', '#a5532d', '#1f1f24'], '#4a3220', [3, 7]); floor('#6e4a30', '#4b301e'); R(190, 256, 150, 50, '#7a5536'); for (let k = 0; k < 9; k++) for (let q = 0; q < 1 + k % 4; q++) R(196 + k * 16, 250 - q * 6, 14, 5, pick(['#b8432f', '#2d5575', '#e2d6bd', '#3c6a4c'])); pendants(4, 58, '#3a5a4a'); g.strokeStyle = '#a98a5a'; g.lineWidth = 4; g.beginPath(); g.moveTo(410, 300); g.lineTo(440, 34); g.moveTo(436, 300); g.lineTo(460, 34); g.stroke(); },
    () => { V(0, 0, W, H, '#3a2a20', '#241912'); R(60, 40, 390, 130, '#1a120d'); for (let k = 0; k < 3; k++) { glow(255, 80 + k * 42, 190, 'rgba(255,180,90,0.16)'); for (let q = 72; q < 440; q += r(9, 15)) { const col = pick(['#5a7a3a', '#c98a35', '#8a3a1e', '#d8dcd6', '#2e4a34', '#e2b45e']), h = r(22, 32); R(q, 82 + k * 42 - h, 7, h, col); R(q + 2, 74 + k * 42 - h, 3, 9, col); R(q + 1, 82 + k * 42 - h, 1.5, h, 'rgba(255,255,255,0.4)'); } R(60, 82 + k * 42, 390, 3, '#8a6238'); } // bar and grill
      floor('#4c3222', '#2e1d12'); R(30, 212, 440, 78, '#5e3a22'); R(24, 204, 452, 9, '#a87444'); for (let k = 0; k < 7; k++) { R(60 + k * 62, 246, 22, 6, '#7a2c22'); R(69 + k * 62, 252, 4, 52, '#1c1a18'); } pendants(6, 66, '#8a5a2a'); },
    () => { V(0, 0, W, H, '#f0f2f2', '#c3c8c8'); R(0, 34, W, 26, '#a02a2c'); g.fillStyle = '#fff'; g.font = 'bold 18px Arial, sans-serif'; g.fillText('PRESCRIPTIONS', 184, 53); shelves(0, 70, W, 130, 4, ['#f4f4f0', '#5a9ac4', '#e8e4da', '#d85a4a', '#74b08a', '#f0c850'], '#d4d8d8', [4, 9]); floor('#d0cfc8', '#a5a49c'); R(60, 206, 392, 82, '#e6e8e8'); R(54, 200, 404, 7, '#8f9698'); R(60, 214, 392, 74, '#dfe2e2'); R(54, 206, 404, 7, '#8f9698'); shelves(6, 236, 130, 74, 3, ['#d85a4a', '#5a9ac4', '#f0c850', '#74b08a'], '#c8cccc', [5, 11]); strips(); },
    () => { V(0, 0, W, H, '#e2e6ea', '#aab2ba'); R(0, 64, W, 3, '#7a8086'); for (let q = 6; q < W; q += r(9, 15)) { const h = r(96, 138), col = pick(['#2c3442', '#f2f0ea', '#8a99a8', '#5a2f34', '#c8b898', '#31363c']); R(q, 72, 12, h, col); R(q, 72, 12, h, 'rgba(236,242,248,0.4)'); R(q + 10, 72, 2, h, 'rgba(0,0,0,0.2)'); } floor('#a4a8aa', '#7e8284'); R(70, 214, 372, 78, '#3f6288'); R(62, 206, 388, 9, '#e8eaec'); R(120, 178, 46, 28, '#2a2d31'); strips(); }, // cleaner
    () => { V(0, 0, W, H, '#7c3427', '#4c2018'); R(110, 84, 292, 90, '#1a1512'); V(116, 90, 280, 78, '#c9ccc8', '#8a8d8a'); for (let k = 0; k < 5; k++) glow(140 + k * 58, 96, 46, 'rgba(255,214,140,0.5)'); floor('#5a4636', '#3b2c20'); R(96, 176, 320, 62, '#9a6a3e'); R(90, 170, 332, 8, '#d9b27c'); for (const x of [60, 200, 340, 460]) table(x, 318); for (let k = 0; k < 5; k++) { const x = 52 + k * 102; R(x - 0.7, 0, 1.4, 34, '#1a1412'); glow(x, 52, 80, 'rgba(255,170,90,0.45)'); g.fillStyle = '#e8663a'; g.beginPath(); g.ellipse(x, 50, 19, 16, 0, 0, 7); g.fill(); R(x - 7, 33, 14, 3, '#2a1a12'); } },
    ...['#d9d2c4', '#6f675c'].map((wall, k) => () => { // office lobbies: stone wall, reception, lifts
      V(0, 0, W, H, wall, k ? '#4a443c' : '#b5ab99'); for (let q = 0; q < 6; q++) R(q * 88, 30, 1.5, H - 76, 'rgba(0,0,0,0.16)'); R(0, 130, W, 1.5, 'rgba(0,0,0,0.12)'); for (let q = 0; q < 7; q++) { glow(36 + q * 74, 12, 58, 'rgba(255,240,212,0.7)'); R(30 + q * 74, 6, 12, 5, '#fffaf0'); } floor(k ? '#4a4540' : '#a59c8c', k ? '#2f2c29' : '#7f776a');
      for (const x of [366, 436]) { R(x - 3, 116, 60, 180, '#3a3c3e'); V(x, 120, 54, 176, '#c2c6c8', '#83888b'); R(x + 26, 120, 2, 176, '#4a4e52'); R(x + 21, 104, 12, 6, '#e0a040'); }
      R(70, 214, 210, 82, k ? '#8a6644' : '#5a3f2a'); R(62, 206, 226, 9, '#ece6da'); glow(175, 206, 130, 'rgba(255,226,178,0.35)'); for (const x of [322, 34]) { R(x - 11, 270, 22, 28, '#e4e0d8'); for (let q = 0; q < 18; q++) { g.fillStyle = pick(['#2f5a34', '#417544', '#234526']); g.beginPath(); g.ellipse(x + r(-17, 17), 246 + r(-28, 20), 5, 15, r(-1, 1), 0, 7); g.fill(); } } }),
  ];
  cards.forEach((draw, k) => {
    g.save(); g.translate((k % CARD_COLS) * W, Math.floor(k / CARD_COLS) * H); g.beginPath(); g.rect(0, 0, W, H); g.clip(); draw();
    // light falls off into the corners
    const q = g.createRadialGradient(W / 2, H * 0.45, H * 0.3, W / 2, H * 0.5, W * 0.62); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,0.42)'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.restore();
  });
  return c;
}
/** Draw card k into a rectangle of another canvas. */
export function drawShop(g: CanvasRenderingContext2D, k: number, x: number, y: number, w: number, h: number) {
  g.drawImage(shopCanvas(), (k % CARD_COLS) * W, Math.floor(k / CARD_COLS) * H, W, H, x, y, w, h);
}
export function shopAtlas(): THREE.CanvasTexture {
  if (tex) return tex;
  tex = new THREE.CanvasTexture(shopCanvas()); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return tex;
}
