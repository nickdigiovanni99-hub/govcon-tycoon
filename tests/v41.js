const { chromium } = require('/opt/node-tools/node_modules/playwright');
const file = process.argv[2];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1360, height: 860 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.goto('http://localhost:8783/index.html'); await p.waitForTimeout(300);
  await p.evaluate(async f => { const t = await (await fetch(f)).text(); localStorage.setItem('govcon-tycoon-save', t); }, file);
  await p.reload(); await p.waitForTimeout(400); await p.click('#btnContinue'); await p.waitForTimeout(600);
  await p.evaluate(() => { const e = document.getElementById('event'); if (e) e.hidden = true; });
  const apps = await p.$$eval('nav [data-app], nav button', bs => bs.filter(b => !b.classList.contains('jumpbtn') && !b.classList.contains('phonebtn')).map(b => (b.querySelector('span') || b).textContent.trim()).filter(Boolean));
  console.log('apps', apps.length);
  const odd = [];
  for (const a of apps) {
    try { await p.click(`nav >> text=${a}`, { timeout: 3000 }); await p.waitForTimeout(250); } catch (e) { odd.push('click ' + a); continue; }
    const t = await p.textContent('#pane');
    if (/NaN|undefined|\[object|Infinity/.test(t)) odd.push(a + ': ' + (t.match(/.{0,60}(NaN|undefined|\[object|Infinity).{0,40}/) || [''])[0]);
    // click sub tabs in Finance
  }
  // run the clock: 20x for 25s
  await p.evaluate(() => { const s = document.querySelectorAll('#speed button'); s[s.length - 1].click(); });
  const d0 = await p.evaluate(() => window.__game.G.S.day);
  for (let i = 0; i < 25; i++) { await p.waitForTimeout(1000); await p.evaluate(() => { for (const id of ['event', 'modal']) { const e = document.getElementById(id); if (e && !e.hidden) { const bt = e.querySelector('button'); if (bt) bt.click(); } } }); }
  const d1 = await p.evaluate(() => window.__game.G.S.day);
  const h = await p.evaluate(() => window.__game.G.S.hour); console.log('hour now', h);
  const r = await p.evaluate(() => { const g = window.__game; const out = []; for (let i = 0; i < 90; i++) { try { g.G.S.busy = undefined; g.sleep(); } catch (e) { out.push(String(e && e.stack || e).slice(0, 300)); break; } if (g.G.S.gameOver) break; } return out; }); console.log('sleep errs', r);
  const d1b = await p.evaluate(() => window.__game.G.S.day);
  console.log('days run', d1 - d0, 'after sleeps', d1b - d0, 'gameOver', await p.evaluate(() => window.__game.G.S.gameOver));
  await p.evaluate(() => { for (const id of ['event', 'modal']) { const e = document.getElementById(id); if (e) e.hidden = true; } });
  for (const a of apps) { try { await p.click(`nav >> text=${a}`, { timeout: 3000 }); await p.waitForTimeout(200); } catch (e) { odd.push('click2 ' + a); continue; } const t = await p.textContent('#pane'); if (/NaN|undefined|\[object|Infinity/.test(t)) odd.push('2 ' + a + ': ' + (t.match(/.{0,60}(NaN|undefined|\[object|Infinity).{0,40}/) || [''])[0]); }
  await p.click('nav >> text=Dashboard'); await p.waitForTimeout(300);
  // phone mode: open every home-screen app, its first list row, then go back
  await p.evaluate(() => { window.__game.G.S.scene = 'coffee'; window.__ui.afterAction(); }); await p.waitForTimeout(400);
  const ph = await p.$$eval('#phone .phome [data-pk=open]', bs => bs.map(b => b.dataset.v));
  console.log('phone apps', ph.length);
  for (const a of ph) {
    await p.evaluate(a => { const b = [...document.querySelectorAll('#phone .phome [data-pk=open]')].find(x => x.dataset.v === a); b && b.click(); }, a); await p.waitForTimeout(350);
    if (!['phone', 'maps'].includes(a)) { await p.evaluate(() => { const r = document.querySelector('#phone .pcomm .pbody .prow'); r && r.click(); }); await p.waitForTimeout(250); }
    const t = await p.textContent('#phone .pscr');
    if (/NaN|undefined|\[object|Infinity/.test(t)) odd.push('phone ' + a + ': ' + (t.match(/.{0,60}(NaN|undefined|\[object|Infinity).{0,40}/) || [''])[0]);
    await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await p.evaluate(() => { if (document.getElementById('s-game').dataset.mode !== 'desk') document.getElementById('tabDesk').click(); });
  }
  await p.screenshot({ path: '/tmp/v41.jpg', quality: 70 });
  console.log('ODD', odd.slice(0, 20)); console.log('ERRORS', [...new Set(errs)].slice(0, 15)); await b.close();
})();
