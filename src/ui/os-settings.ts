// @ts-nocheck
// GovOS system apps: Settings (every pane), Terminal and the Red Tape game. Registered onto the app registry at boot.
import * as A from '../api';
import { CONTROLS, keyFor, keyLabel, isRebound, recordingKey, startRecord, resetKeys } from './keymap';
import { UI } from './hooks';
import { OSAPPS, APP_BY, GROUPS, tileHTML, ic, esc, GL, SEAL } from './os-apps';
import { scheduleCard, officeHoursCard } from './desk';
import { soundOn, setSound } from './audio';
import { mails, phoneStore } from './phone';
import { currentWeather, weatherLabel } from './weather';
import { K, X, ACCENTS, WALLS2, SOUND_PACKS, SAVERS, SHORTCUTS, FIXED_KEYS, MACHINES, machine, machineIdx, keyOf, uiSound, deskItems, itemInfo, widgetList, pinnedList, pinToggle, newNote, drawWidgets, drawDesktop, startSaver, lock, sortIcons, quietHours } from './os-x';
const { G, clockLabel, dateLabel, money, moneyShort } = A as any;
const P = () => K.OS.prefs;
const T0 = performance.now();

// ---------- Settings ----------
const BELL = 'M6 8a6 6 0 1112 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 004 0';
const SECS: [string, string, string][] = [['look', 'Appearance', 'M12 3a9 9 0 100 18c1.5 0 2-1 2-2s-.5-1.5-.5-2.5S14.5 15 16 15h2a3 3 0 003-3 9 9 0 00-9-9zM7.5 12h.01M9.5 8h.01M14.5 7.5h.01'], ['desk', 'Desktop and dock', 'M3 5h18v12H3zM8 21h8M12 17v4'], ['widgets', 'Widgets', 'M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z'], ['sound', 'Sounds', 'M4 9.5v5h3.5L12 18V6L7.5 9.5zM15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11'], ['note', 'Notifications', BELL],
  ['keys', 'Keyboard', 'M3 7h18v10H3zM7 10.5h.01M11 10.5h.01M15 10.5h.01M7 13.5h10'], ['lock', 'Lock and screen saver', 'M6 11h12v9H6zM9 11V8a3 3 0 016 0v3'], ['start', 'Startup', 'M12 3v9M7 6.5a7 7 0 1010 0'], ['time', 'Schedule', GL.cal], ['game', 'Game', 'M6 9h12a4 4 0 014 4v1a3 3 0 01-5.4 1.8L15 14H9l-1.6 1.8A3 3 0 012 14v-1a4 4 0 014-4zM8 11v2M7 12h2M16 12h.01'], ['storage', 'Storage', 'M4 6c0-1.5 3.6-2.5 8-2.5s8 1 8 2.5v12c0 1.5-3.6 2.5-8 2.5s-8-1-8-2.5zM4 6c0 1.5 3.6 2.5 8 2.5s8-1 8-2.5M4 12c0 1.5 3.6 2.5 8 2.5s8-1 8-2.5'], ['about', 'About this computer', 'M3 4.5h18v11.5H3zM8.5 20h7M12 16v4']];
const seg = (k: string, cur: any, opts: [any, string][]) => `<div class="oseg" role="group">${opts.map(([v, l]) => `<button class="${String(cur) === String(v) ? 'on' : ''}" aria-pressed="${String(cur) === String(v)}" data-os="pref" data-v="${k}|${v}">${l}</button>`).join('')}</div>`;
const sw = (on: boolean, cmd: string, v: string, label: string) => `<button class="osw-sw ${on ? 'on' : ''}" role="switch" aria-checked="${!!on}" aria-label="${esc(label)}" data-os="${cmd}" data-v="${v}"><i></i></button>`;
const psw = (k: string, label: string) => sw(!!P()[k], 'pref', `${k}|${P()[k] ? 0 : 1}`, label);
const row = (title: string, sub: string, ctl: string, cls = '') => `<div class="st-r ${cls}"><span><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span>${ctl}</div>`;
const card = (rows: string, title = '') => `${title ? `<h2 class="st-h2">${title}</h2>` : ''}<section class="st-c">${rows}</section>`;
const range = (k: string, min: number, max: number, step: number, label: string, unit = '') => `<label class="st-range"><input type="range" min="${min}" max="${max}" step="${step}" value="${P()[k]}" data-os-change="num" data-k="${k}" aria-label="${esc(label)}"><output>${P()[k]}${unit}</output></label>`;
const hourOpts = (cur: number) => Array.from({ length: 24 }, (_, h) => `<option value="${h}" ${h === cur ? 'selected' : ''}>${clockLabel(h)}</option>`).join('');
const fmtSize = (mb: number) => mb >= 1000 ? `${(mb / 1000).toFixed(mb >= 10000 ? 0 : 1)} GB` : `${Math.max(0.1, mb).toFixed(mb < 10 ? 1 : 0)} MB`;
const NOTE_APPS = ['mail', 'relay', 'crm', 'quill', 'roster', 'contracts', 'books', 'ach'];
export function storageUse() {
  const S = G.S as any, st = phoneStore();
  const rows: [string, number, string, string][] = [
    ['System', 14200, '#5b6878', 'GovOS and the agency VPN client'], ['Apps', OSAPPS.length * 310, '#7a5be6', `${OSAPPS.length} apps installed`],
    ['Mail', mails().length * 1.8 + 6, '#3d86f0', `${mails().length} messages`], ['Chat', st.msgs.length * 0.04 + 2, '#2fbf7f', `${st.msgs.length} texts kept`],
    ['Documents', S.props.length * 3.4 + S.contracts.length * 6.2 + S.pastPerf.length * 4.1 + (S.reports || []).length * 0.6 + 4, '#6475ef', `${S.props.length} proposals, ${S.contracts.length} contracts, ${S.pastPerf.length} past performance files, ${(S.reports || []).length} reports`],
    ['People records', S.employees.length * 2.5 + 1, '#ec6a8f', `${S.employees.length} personnel files`], ['Activity log', S.log.length * 0.05 + 0.4, '#8a94a3', `${S.log.length} entries`],
    ['Cache', Math.min(9000, (P().cache || 0) * 14 + 30), '#e0a530', 'Thumbnails and window snapshots. Safe to clear.'],
  ];
  return { rows, used: rows.reduce((a, r) => a + r[1], 0), total: machine().disk * 1000 };
}
function settingsParts(w) {
  const pr = P(), sec = SECS.some(s => s[0] === w.sub.sec) ? w.sub.sec : 'look', S = G.S;
  const side = `<p class="oside-h">Settings</p>${SECS.map(([k, l, g]) => `<button class="oside-i ${sec === k ? 'on' : ''}" data-os="sec" data-v="${k}">${ic(g)}<span>${l}</span></button>`).join('')}`;
  let main = '';
  if (sec === 'look') {
    main = `<h1 class="st-h">Appearance</h1>${card(
      row('Theme', 'System follows your device. Game clock turns dark from 7 PM to 6:30 AM on the game clock.', seg('theme', pr.theme, [['auto', 'System'], ['time', 'Game clock'], ['light', 'Light'], ['dark', 'Dark']])) +
      row('Accent color', 'Buttons, selections and highlights.', `<div class="st-acc">${ACCENTS.map(([k, n, c]) => `<button class="${pr.accent === k ? 'on' : ''}" style="--c:${c}" data-os="pref" data-v="accent|${k}" aria-label="${n}" aria-pressed="${pr.accent === k}" data-tip="${n}"></button>`).join('')}</div>`) +
      row('Text size', 'Text inside app windows.', seg('font', pr.font, [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']])) +
      row('Window transparency', 'Lets the wallpaper show through title bars, sidebars and windows in the background.', range('glass', 0, 40, 5, 'Window transparency', '%')) +
      row('Cursor trail', 'A short trail in your accent color follows the pointer.', psw('trail', 'Cursor trail')) +
      row('Colour-blind friendly', 'Status dots and mood rings use blue, amber and orange instead of green and red.', psw('cb', 'Colour-blind friendly')))}
      ${card(`<div class="st-r col"><span><b>Wallpaper</b><small>${WALLS2.length} to pick from. D.C. live follows the game clock and today's weather.</small></span><div class="st-walls">${WALLS2.map(([k, n, d]) => `<button class="st-wall ${pr.wall === k ? 'on' : ''}" data-os="pref" data-v="wall|${k}" aria-pressed="${pr.wall === k}"><i class="os-wall w-${k}"></i><span>${n}${d === 'Animated' ? ' <em>animated</em>' : k === 'dc' ? ' <em>live</em>' : ''}</span></button>`).join('')}</div></div>`)}`;
  } else if (sec === 'desk') {
    const items = deskItems(), pins = pinnedList();
    main = `<h1 class="st-h">Desktop and dock</h1>${card(
      row('Desktop icons', 'Show or hide every icon on the desktop.', psw('icons', 'Desktop icons')) + row('Icon labels', 'Names under the icons. Hidden names still show when you hover.', psw('labels', 'Icon labels')) +
      row('Icon size', '', seg('isize', pr.isize, [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']])) + row('Grid spacing', 'How far apart icons snap.', seg('grid', pr.grid, [['s', 'Tight'], ['m', 'Regular'], ['l', 'Roomy']])) +
      row('Arrange', 'Icons can also be dragged anywhere. Drop one on a folder to file it.', `<span class="st-btns"><button class="obtn" data-os="sort" data-v="name">Sort by name</button><button class="obtn" data-os="sort" data-v="type">Sort by type</button><button class="obtn" data-os="sort" data-v="tidy">Tidy up</button></span>`), 'Desktop')}
      ${card(items.map(it => { const f = itemInfo(it), on = !pr.desk.hide[it.id]; return `<div class="st-r st-ir"><span class="st-il">${f.icon}<span><b>${esc(f.label)}</b><small>${it.kind === 'sys' ? 'Shortcut' : it.kind === 'app' ? 'App' : it.kind === 'folder' ? `Folder, ${items.filter(x => x.in === it.id).length} inside` : 'Pinned file'}${it.in ? ' · in a folder' : ''}</small></span></span>${it.kind === 'sys' ? sw(on, 'tog', 'desk.hide.' + it.id, 'Show ' + f.label) : `<button class="obtn" data-os="rmitem" data-v="${it.id}">Remove</button>`}</div>`; }).join(''), 'Icons on the desktop')}
      ${card(row('Position', '', seg('dockPos', pr.dockPos, [['bottom', 'Bottom'], ['left', 'Left'], ['right', 'Right']])) + row('Size', '', seg('dock', pr.dock, [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']])) +
        row('Hide automatically', 'The dock slides away and comes back when the pointer touches that edge. Windows get the whole screen.', psw('dockHide', 'Hide the dock automatically')) + row('Magnify on hover', 'Icons grow under the pointer.', psw('dockMag', 'Magnify dock icons')), 'Dock')}
      ${card(pins.map((id, i) => `<div class="st-r st-ir"><span class="st-il">${tileHTML(id, 'sm')}<span><b>${esc(APP_BY[id].name)}</b><small>${i < 9 ? `Key ${i + 1}` : 'No number key'}</small></span></span><span class="st-btns"><button class="obtn" data-os="pinmove" data-v="${id}|-1" ${i === 0 ? 'disabled' : ''} aria-label="Move ${esc(APP_BY[id].name)} earlier">${ic(GL.left)}</button><button class="obtn" data-os="pinmove" data-v="${id}|1" ${i === pins.length - 1 ? 'disabled' : ''} aria-label="Move ${esc(APP_BY[id].name)} later">${ic(GL.right)}</button><button class="obtn" data-os="unpin" data-v="${id}">Unpin</button></span></div>`).join('') +
        `<div class="st-r col"><span><b>Pin another app</b></span><div class="st-chips">${OSAPPS.filter(a => !pins.includes(a.id)).map(a => `<button class="obtn" data-os="unpin" data-v="${a.id}">${tileHTML(a.id, 'xs')}${esc(a.name)}</button>`).join('') || '<small>Every app is pinned.</small>'}</div></div>`, 'Pinned apps')}
      ${card(row('Windows', `${K.OS.wins.size} open. Each app remembers where you last left its window.`, `<span class="st-btns"><button class="obtn" data-os="resetgeo">Forget window positions</button><button class="obtn" data-os="closeall">Close all</button></span>`))}`;
  } else if (sec === 'widgets') {
    main = `<h1 class="st-h">Widgets</h1><p class="st-p">Small live panels on the desktop. Drag them anywhere. Double-click one to open its app.</p>${card(widgetList().map(wd => row(wd.name, wd.what, sw(!!pr.widgets[wd.id]?.on, 'tog', `widgets.${wd.id}.on`, wd.name))).join('') +
      row('Sticky notes', `${pr.desk.notes.length} note${pr.desk.notes.length === 1 ? '' : 's'} on the desktop. Notes keep their text, color, size and place.`, `<span class="st-btns"><button class="obtn" data-os="newnote">New note</button>${sw(pr.widgets.notes?.on !== false, 'tog', 'widgets.notes.on', 'Sticky notes')}</span>`))}
      ${card(row('Layout', 'Put every widget back in a column on the right.', '<button class="obtn" data-os="wgreset">Reset positions</button>'))}`;
  } else if (sec === 'sound') {
    main = `<h1 class="st-h">Sounds</h1>${soundOn() ? '' : `<div class="st-warn">Game sound is off, so the computer is silent too. <button class="obtn pri" data-os="soundon">Turn sound on</button></div>`}${card(
      row('Sound pack', 'What the computer plays for windows, menus, snapping and notifications.', seg('pack', pr.pack, SOUND_PACKS)) + row('Volume', 'Only the computer\'s own sounds.', range('vol', 0, 100, 5, 'Computer volume', '%')) +
      `<div class="st-r col"><span><b>Try them</b></span><div class="st-chips">${[['open', 'Open window'], ['close', 'Close window'], ['min', 'Minimize'], ['snap', 'Snap'], ['menu', 'Menu'], ['notify', 'Notification'], ['error', 'Problem'], ['lock', 'Lock'], ['unlock', 'Unlock']].map(([k, l]) => `<button class="obtn" data-os="trysound" data-v="${k}">${l}</button>`).join('')}</div></div>`)}`;
  } else if (sec === 'note') {
    main = `<h1 class="st-h">Notifications</h1>${card(row('Do not disturb', 'Banners stay quiet. Everything still lands in the notification center, and bad news always gets through.', psw('dnd', 'Do not disturb')) +
      row('Quiet hours', `Do not disturb turns on by the game clock every day.${quietHours() && !pr.dnd ? ' Quiet right now.' : ''}`, psw('dndSched', 'Quiet hours')) +
      row('From', '', `<select data-os-change="num" data-k="dndFrom" aria-label="Quiet hours start" ${pr.dndSched ? '' : 'disabled'}>${hourOpts(pr.dndFrom)}</select>`) + row('Until', '', `<select data-os-change="num" data-k="dndTo" aria-label="Quiet hours end" ${pr.dndSched ? '' : 'disabled'}>${hourOpts(pr.dndTo)}</select>`))}
      ${card(NOTE_APPS.filter(id => APP_BY[id]).map(id => `<div class="st-r st-ir"><span class="st-il">${tileHTML(id, 'sm')}<span><b>${esc(APP_BY[id].name)}</b><small>${pr.noteOff[id] ? 'No banners. Still listed in the notification center.' : 'Banners on'}</small></span></span>${sw(!pr.noteOff[id], 'tog', 'noteOff.' + id, APP_BY[id].name + ' banners')}</div>`).join(''), 'Banners by app')}
      ${card(row('Test', 'Send yourself a banner to see how it looks.', '<button class="obtn" data-os="testnote">Send a test notification</button>'))}`;
  } else if (sec === 'keys') {
    main = `<h1 class="st-h">Keyboard</h1><p class="st-p">Change a shortcut: choose Change, then press the new keys. Shortcuts need Ctrl or Alt. Esc cancels.</p>${card(SHORTCUTS.map(([a, l, d]) => `<div class="st-r"><span><b>${l}</b>${pr.keys[a] ? `<small>Default is ${d.replace(/\+/g, ' ')}</small>` : ''}</span><span class="st-btns">${X.rec === a ? '<kbd class="st-kbd rec">Press keys</kbd>' : `<kbd class="st-kbd">${esc(keyOf(a).replace(/\+/g, ' + ').replace(/Arrow/g, ''))}</kbd>`}<button class="obtn ${X.rec === a ? 'pri' : ''}" data-os="rec" data-v="${a}">${X.rec === a ? 'Cancel' : 'Change'}</button>${pr.keys[a] ? `<button class="obtn" data-os="keyreset" data-v="${a}">Reset</button>` : ''}</span></div>`).join(''), 'Shortcuts you can change')}
      ${card(FIXED_KEYS.map(([k, l]) => `<div class="st-r"><span><b>${l}</b></span><kbd class="st-kbd">${k}</kbd></div>`).join(''), 'Always on')}`;
  } else if (sec === 'lock') {
    main = `<h1 class="st-h">Lock and screen saver</h1>${card(row('Lock screen', 'Shows the clock and your name. The game keeps running behind it.', '<button class="obtn pri" data-os="lock">Lock now</button>') +
      row('Name on the lock screen', 'Leave empty to use your founder\'s name.', `<input class="st-in" data-os-change="str" data-k="user" value="${esc(pr.user || '')}" placeholder="${esc(S.player.name)}" maxlength="28" aria-label="Name on the lock screen">`))}
      ${card(`<div class="st-r col"><span><b>Screen saver</b><small>Starts after the computer sits untouched. Any key or the mouse ends it.</small></span><div class="st-savers">${SAVERS.map(([k, n, d]) => `<button class="st-saver ${pr.saver === k ? 'on' : ''}" data-os="pref" data-v="saver|${k}" aria-pressed="${pr.saver === k}"><i class="sv-${k}"></i><b>${n}</b><small>${d}</small></button>`).join('')}</div></div>` +
        row('Start after', 'Real minutes without touching the computer.', seg('saverMin', pr.saverMin, [[1, '1 min'], [3, '3 min'], [5, '5 min'], [10, '10 min']])) + row('Lock when it ends', 'Ask for the password after the screen saver.', psw('lockSaver', 'Lock after the screen saver')) +
        row('Preview', '', `<button class="obtn" data-os="saverprev" ${pr.saver === 'none' ? 'disabled' : ''}>Start it now</button>`), 'Screen saver')}`;
  } else if (sec === 'start') {
    main = `<h1 class="st-h">Startup</h1>${card(row('When the computer starts', 'What is on screen when you sit down at a new session.', seg('startMode', pr.startMode, [['last', 'Reopen last windows'], ['apps', 'Open chosen apps'], ['none', 'Empty desktop']])) +
      `<div class="st-r col"><span><b>Startup apps</b><small>${pr.startMode === 'apps' ? 'These open, in this order.' : 'Used when "Open chosen apps" is selected.'}</small></span><div class="st-chips">${OSAPPS.map(a => `<button class="obtn ${pr.startup.includes(a.id) ? 'pri' : ''}" aria-pressed="${pr.startup.includes(a.id)}" data-os="startup" data-v="${a.id}">${tileHTML(a.id, 'xs')}${esc(a.name)}</button>`).join('')}</div></div>` +
      row('Boot screen', `The logo and progress bar when the computer starts. On this machine it takes about ${(machine().boot / 1000).toFixed(1)} seconds.`, psw('boot', 'Boot screen')) + row('Restart', 'Closes every window and starts the computer again with the choices above.', '<button class="obtn" data-os="restart">Restart the computer</button>'))}`;
  } else if (sec === 'game') {
    const fs = !!(document as any).fullscreenElement;
    main = `<h1 class="st-h">Game</h1>${card(row('Autosave', 'How often the game saves on its own, in real minutes. It also saves when you sleep and when you switch away from the window.', seg('autosave', pr.autosave ?? 2, [[1, '1 min'], [2, '2 min'], [5, '5 min'], [0, 'Off']])) +
      row('Save now', 'Writes your game to this browser right away.', '<button class="obtn pri" data-os="savenow">Save now</button>') +
      row('Full screen', 'Hides the browser bars. Press Esc to leave.', `<button class="obtn" data-os="fullscreen">${fs ? 'Leave full screen' : 'Go full screen'}</button>`) +
      row('Colour-blind friendly', 'Status dots and mood rings use blue, amber and orange instead of green and red.', psw('cb', 'Colour-blind friendly')))}
      ${card(`<p class="st-p">Choose Change, then press the key you want. Esc cancels. Arrow keys always steer too.</p>` + CONTROLS.map(([a, l, d]) => `<div class="st-r"><span><b>${l}</b>${isRebound(a) ? `<small>Default is ${keyLabel(d)}</small>` : ''}</span><span class="st-btns">${recordingKey() === a ? '<kbd class="st-kbd rec">Press a key</kbd>' : `<kbd class="st-kbd">${esc(keyLabel(keyFor(a)))}</kbd><button class="obtn" data-os="krec" data-v="${a}">Change</button>`}</span></div>`).join('') +
        `<div class="st-r"><span><b>Back to the defaults</b></span><button class="obtn" data-os="kreset">Reset controls</button></div>`, 'Game controls')}`;
  } else if (sec === 'time') main = `<h1 class="st-h">Schedule</h1>${scheduleCard()}${S.employees.length ? officeHoursCard() : ''}`;
  else if (sec === 'storage') {
    const u = storageUse(), pct = u.used / u.total * 100;
    main = `<h1 class="st-h">Storage</h1>${card(`<div class="st-r col"><span><b>${fmtSize(u.used)} used of ${fmtSize(u.total)}</b><small>${esc(machine().model)} · ${pct.toFixed(1)}% full${pct > 85 ? '. Time to ask IT for a bigger disk.' : ''}</small></span><div class="st-disk">${u.rows.map(r => `<i style="width:${Math.max(.4, r[1] / u.total * 100)}%;background:${r[2]}" data-tip="${r[0]}: ${fmtSize(r[1])}"></i>`).join('')}</div></div>` +
      u.rows.map(r => `<div class="st-r"><span class="st-il"><i class="odot" style="--c:${r[2]}"></i><span><b>${r[0]}</b><small>${esc(r[3])}</small></span></span><span class="st-btns"><b>${fmtSize(r[1])}</b>${r[0] === 'Cache' ? '<button class="obtn" data-os="clearcache">Clear</button>' : ''}</span></div>`).join(''))}`;
  } else {
    const m = machine(), mi = machineIdx(), up = Math.floor((performance.now() - T0) / 60000), tier = A.careerTier();
    main = `<h1 class="st-h">About this computer</h1><section class="st-c st-about"><div class="st-pc m${mi}"><i></i><u></u></div><div><b>${esc(m.name)}</b><p class="sub">${esc(m.model)}</p><p>${esc(m.note)}</p></div></section>
      ${card(`<dl class="st-specs"><dt>Processor</dt><dd>${m.cpu}</dd><dt>Memory</dt><dd>${m.ram} GB</dd><dt>Storage</dt><dd>${m.disk >= 1000 ? m.disk / 1000 + ' TB' : m.disk + ' GB'} solid state</dd><dt>Graphics</dt><dd>${m.gpu}</dd><dt>Display</dt><dd>${m.screen}</dd><dt>Starts up in</dt><dd>${m.bootSay}</dd><dt>System</dt><dd>GovOS 14.2</dd><dt>Registered to</dt><dd>${esc(S.player.name)}, ${esc(S.player.company)}</dd><dt>Directory</dt><dd>${S.employees.length + 1} account${S.employees.length ? 's' : ''}</dd><dt>Up for</dt><dd>${up < 1 ? 'less than a minute' : up + ' minute' + (up === 1 ? '' : 's')}</dd></dl>`, 'Specifications')}
      ${card(MACHINES.map((x, i) => `<div class="st-r st-up ${i === mi ? 'now' : i < mi ? 'had' : ''}"><span><b>${esc(x.name)}</b><small>${x.cpu} · ${x.ram} GB · ${['Kitchen-table startup', 'Registered vendor', 'Small shop', 'Prime contender', 'Established contractor', 'Large systems integrator'][i]}${i > mi ? ' and up' : ''}</small></span><i class="otag ${i === mi ? 'good' : ''}">${i === mi ? 'This computer' : i < mi ? 'Retired' : 'Later'}</i></div>`).join(''), 'Upgrades as the company grows')}
      <p class="st-p">The company is a ${esc(tier.name.toLowerCase())} right now. Each step up the career ladder gets you a better machine: more memory, a bigger disk, a faster start and snappier windows.</p>`;
  }
  return { side, main: `<div class="st">${main}</div>`, sub: SECS.find(s => s[0] === sec)[1] };
}
function setPath(path: string, fn: (cur: any) => any) { const ks = path.split('.'); let o = P(); for (const k of ks.slice(0, -1)) o = (o[k] ||= {}); const k = ks[ks.length - 1]; o[k] = fn(o[k]); }
function settingsCmd(w, c, v, el) {
  const pr = P();
  switch (c) {
    case 'sec': w.sub.sec = v; w.scrollTop = true; X.rec = ''; return true;
    case 'tog': { const def = v === 'widgets.notes.on' ? true : false; setPath(v, cur => !(cur ?? def)); K.save(); drawWidgets(true); drawDesktop(true); return true; }
    case 'num': K.setPref(el.dataset.k, +v); return true;
    case 'str': K.setPref(el.dataset.k, String(v).trim()); return true;
    case 'sort': sortIcons(v); return true;
    case 'rmitem': pr.desk.items = deskItems().filter(i => i.id !== v); for (const k of pr.desk.items) if (k.in === v) delete k.in; delete pr.desk.pos[v]; K.save(); drawDesktop(true); return true;
    case 'unpin': pinToggle(v); return true;
    case 'pinmove': { const [id, d] = v.split('|'), l = pinnedList(), i = l.indexOf(id), j = i + +d; if (i >= 0 && j >= 0 && j < l.length) { [l[i], l[j]] = [l[j], l[i]]; K.save(); K.redraw(); } return true; }
    case 'closeall': K.closeAll(); return true;
    case 'resetgeo': pr.geo = {}; K.save(); K.notify('Window positions forgotten. Apps open centered again.', '', true); return true;
    case 'newnote': newNote(); return true;
    case 'wgreset': for (const k in pr.widgets) { delete pr.widgets[k].x; delete pr.widgets[k].y; } K.save(); drawWidgets(true); return true;
    case 'soundon': setSound(true); const b = document.getElementById('mSound'); if (b) b.textContent = 'Sound: on'; return true;
    case 'trysound': if (!uiSound(v)) K.notify(soundOn() ? 'This sound pack is silent, or the volume is at zero.' : 'Game sound is off.', '', true); return true;
    case 'testnote': UI.osNotify('This is what a banner looks like. Click it to open the app.', '', { id: 'dash', name: 'Dashboard' }); return true;
    case 'rec': X.rec = X.rec === v ? '' : v; return true;
    case 'krec': startRecord(v, () => K.paintApp('settings'), t => K.notify(t, 'bad', true)); return true;
    case 'kreset': resetKeys(); K.notify('Game controls are back to the defaults.', '', true); return true;
    case 'keyreset': delete pr.keys[v]; K.save(); return true;
    case 'lock': lock(); return true;
    case 'saverprev': setTimeout(() => startSaver(), 350); return true;
    case 'startup': { const i = pr.startup.indexOf(v); if (i >= 0) pr.startup.splice(i, 1); else pr.startup.push(v); K.save(); return true; }
    case 'restart': restart(); return true;
    case 'clearcache': pr.cache = 0; K.save(); K.notify('Cache cleared.', '', true); return true;
  }
  return false;
}
function restart() {
  const pr = P(), mode = pr.startMode, ids = mode === 'apps' ? [...pr.startup] : mode === 'none' ? [] : [...K.OS.wins.keys()];
  K.closeAll(); X.booted = false;
  const el = K.OS.root.querySelector('.os-boot') as HTMLElement, m = machine();
  el.innerHTML = `<span class="os-seal big">${SEAL}</span><b>GovOS</b><i><u style="animation-duration:${m.boot}ms"></u></i><small>${esc(m.model)}</small>`; el.hidden = false; el.classList.remove('out');
  setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.hidden = true; el.classList.remove('out'); }, 260); for (const id of ids) if (APP_BY[id]) K.osOpen(id); }, m.boot + 200);
}

// ---------- Terminal ----------
const FORTUNES = ['The best proposal is the one the customer helped you write six months ago.', 'A forecast read today is a bid won next year.', 'Past performance is just future performance that already happened.', 'Never bid a job you only heard about on the day the RFP dropped.', 'Cash is a fact. Profit is an opinion. Payroll is a deadline.', 'Somewhere, a contracting officer is extending a due date by exactly one day.', 'Compliance matrix first. Creativity second.', 'You miss 100% of the set-asides you are not certified for.', 'A happy program manager renews. A surprised one recompetes.', 'Sleep is a billable activity. Bill it to tomorrow.', 'The lowest price technically acceptable is rarely either.', 'Hire people smarter than you, then stay out of their status meetings.'];
const tline = (w, t: string, cls = '') => { (w.sub.lines ||= []).push([cls, t]); if (w.sub.lines.length > 220) w.sub.lines.splice(0, w.sub.lines.length - 220); };
const user = () => (G.S.player.name.split(/\s+/)[0] || 'founder').toLowerCase().replace(/[^a-z0-9]/g, '') || 'founder';
const host = () => (G.S.player.company.split(/\s+/)[0] || 'govos').toLowerCase().replace(/[^a-z0-9]/g, '') || 'govos';
const TCMDS: Record<string, [string, (w, args: string[]) => void]> = {
  help: ['list every command', w => { for (const [k, [d]] of Object.entries(TCMDS)) if (d) tline(w, `  ${k.padEnd(10)} ${d}`); }],
  whoami: ['who is logged in', w => { const S = G.S, x = A.careerXp(); tline(w, `${S.player.name}, founder and CEO of ${S.player.company}`); tline(w, `${A.careerTier().name}, career level ${x.lvl}. Reputation ${Math.round(S.rep)}, ${S.contacts} contacts.`); tline(w, `Skills: ${Object.entries(S.player.skills).map(([k, v]) => `${k} ${v}`).join(', ')}`); }],
  cash: ['bank balance and what is owed', w => { const S = G.S as any; tline(w, `Cash on hand     ${money(S.cash)}`, S.cash < 0 ? 'bad' : 'good'); tline(w, `Owed to you      ${money(S.ar || 0)}`); const m = S.months[S.months.length - 1]; if (m) tline(w, `Last month ended ${money(m.endCash)}`); tline(w, `Month end in     ${30 - (S.day % 30 || 30)} days (payroll, rent, invoices)`); }],
  pipeline: ['pursuits and proposals', w => { const S = G.S, tr = S.opps.filter(o => o.tracked); tline(w, `${tr.length} tracked, ${S.opps.filter(o => o.stage === 'rfp').length} open RFPs, ${S.props.filter(p => !p.submitted).length} in writing, ${S.props.filter(p => p.submitted).length} awaiting a decision`); for (const o of tr.slice(0, 8)) tline(w, `  ${String(o.stage).padEnd(9)} ${o.title.slice(0, 46).padEnd(46)} ${o.tier === 'vehicle' ? 'vehicle' : moneyShort(o.value)}`); for (const p of S.props.slice(0, 6)) tline(w, `  ${(p.submitted ? 'submitted' : Math.round(p.progress) + '%').padEnd(9)} ${p.opp.title.slice(0, 46)}`); tline(w, `Record: ${S.stats.wins} won, ${S.stats.losses} lost, ${S.stats.bids} bid`); }],
  team: ['who works here', w => { const S = G.S; if (!S.employees.length) { tline(w, 'Just you. The org chart is a dot.'); return; } tline(w, `${S.employees.length} people, average morale ${Math.round(S.employees.reduce((a, e) => a + e.morale, 0) / S.employees.length)}`); for (const e of S.employees.slice(0, 10)) tline(w, `  ${e.name.padEnd(22)} ${(e.title || e.fn).slice(0, 30).padEnd(30)} ${money(e.salary)}`); if (S.employees.length > 10) tline(w, `  and ${S.employees.length - 10} more. Open People for the rest.`); }],
  contracts: ['active contracts', w => { const S = G.S; if (!S.contracts.length) { tline(w, 'No contracts yet. The first one is the hardest.'); return; } for (const c of S.contracts.slice(0, 10)) tline(w, `  ${c.title.slice(0, 44).padEnd(44)} ${moneyShort(c.annual)}/yr  month ${c.monthsDone}/${c.months}`); }],
  fortune: ['a word of advice', w => tline(w, FORTUNES[Math.floor(Math.random() * FORTUNES.length)], 'gold')],
  date: ['game date and time', w => tline(w, `${dateLabel(G.S.day, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}, ${clockLabel(G.S.hour)} (day ${G.S.day})`)],
  weather: ['weather outside', w => { const x = currentWeather(); tline(w, `${weatherLabel(x)} in D.C.${x.kind === 'clear' ? ' Good day to drive to an agency.' : ' Take it slow on the roads.'}`); }],
  energy: ['how tired you are', w => { const S = G.S as any, p = Math.round(S.energy / S.maxEnergy * 20); tline(w, `[${'#'.repeat(p)}${'.'.repeat(20 - p)}] ${Math.round(S.energy)}/${S.maxEnergy}${(S.sleepDebt || 0) >= 1 ? `, sleep debt ${S.sleepDebt.toFixed(1)} h` : ''}`); }],
  neofetch: ['about this computer', w => { const m = machine(); for (const l of ['   .---.     GovOS 14.2', `  /  ^  \\    ${m.name}`, ` | [===] |   ${m.cpu}, ${m.ram} GB`, `  \\_____/    ${m.screen}`, `             up ${Math.floor((performance.now() - T0) / 60000)} min, ${K.OS.wins.size} windows`]) tline(w, l, 'gold'); }],
  ls: ['files on the desktop', w => { for (const it of deskItems()) if (!it.in) tline(w, `  ${it.kind === 'folder' ? 'd' : '-'}  ${itemInfo(it).label}`); }],
  open: ['open an app: open mail', (w, a) => { const qy = a.join(' ').toLowerCase(), app = OSAPPS.find(x => x.id === qy || x.name.toLowerCase() === qy) || OSAPPS.find(x => x.name.toLowerCase().startsWith(qy)); if (!qy || !app) { tline(w, `No app called "${qy}". Try: ${OSAPPS.slice(0, 8).map(x => x.name.toLowerCase()).join(', ')}`, 'bad'); return; } tline(w, `Opening ${app.name}.`); setTimeout(() => K.osOpen(app.id), 120); }],
  theme: ['theme light, dark, time or auto', (w, a) => { if (!['light', 'dark', 'time', 'auto'].includes(a[0])) { tline(w, 'usage: theme light|dark|time|auto', 'bad'); return; } K.setPref('theme', a[0]); tline(w, `Theme set to ${a[0]}.`); }],
  wall: ['change the wallpaper: wall stars', (w, a) => { const x = WALLS2.find(z => z[0] === a[0]); if (!x) { tline(w, `Wallpapers: ${WALLS2.map(z => z[0]).join(' ')}`); return; } K.setPref('wall', x[0]); tline(w, `Wallpaper: ${x[1]}.`); }],
  lock: ['lock the screen', () => lock()],
  play: ['start Red Tape', w => { tline(w, 'Filing forms.'); setTimeout(() => K.osOpen('redtape'), 120); }],
  sudo: ['', (w, a) => tline(w, a.join(' ') === 'make me a sandwich' ? 'Okay.' : `${user()} is not in the sudoers file. This incident will be reported to the contracting officer.`, 'bad')],
  coffee: ['', w => tline(w, G.S.hour >= 15 ? 'It is after 3 PM. You will regret this at midnight.' : 'Brewing. Walk to the kitchen like everyone else.')],
  rm: ['', w => tline(w, 'Nice try. The proposal library is write-protected.', 'bad')],
  ping: ['', (w, a) => { tline(w, `PING ${a[0] || 'sam.gov'}: 64 bytes, time=${20 + Math.floor(Math.random() * 900)} ms`); tline(w, 'The site is up. It is just thinking.'); }],
  echo: ['', (w, a) => tline(w, a.join(' '))],
  clear: ['clear the screen', w => { w.sub.lines = []; }],
  exit: ['close the terminal', w => setTimeout(() => K.closeWin('terminal'), 60)],
};
function termRun(w, raw: string) {
  const line = raw.trim(); tline(w, `${user()}@${host()}:~$ ${raw}`, 'cmd'); if (!line) return;
  (w.sub.hist ||= []).push(line); w.sub.hi = w.sub.hist.length;
  const [cmd, ...args] = line.split(/\s+/), c = TCMDS[cmd.toLowerCase()];
  if (c) { try { c[1](w, args); } catch (e) { tline(w, 'That command hit a snag: ' + e.message, 'bad'); } } else tline(w, `${cmd}: command not found. Type help.`, 'bad');
}
function termParts(w) {
  if (!w.sub.lines) { w.sub.lines = []; tline(w, 'GovOS terminal. Type help to see what it can do.', 'gold'); }
  return { cls: 'fill', sub: `${user()}@${host()}`, main: `<div class="tm" data-keep="tm" data-bottom="${w.sub.lines.length}"><pre>${w.sub.lines.map(([c, t]) => `<span class="${c}">${esc(t)}</span>`).join('\n')}</pre><label class="tm-in"><span>${esc(user())}@${esc(host())}:~$</span><input data-term autocomplete="off" spellcheck="false" autocapitalize="off" aria-label="Terminal command"></label></div>` };
}
function termKey(w, e: KeyboardEvent) {
  const t = e.target as HTMLInputElement; if (!t.matches?.('[data-term]')) return false;
  if (e.key === 'Enter') { termRun(w, t.value); w.sub.refocus = true; K.paint(w); return true; }
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { const h = w.sub.hist || []; w.sub.hi = Math.max(0, Math.min(h.length, (w.sub.hi ?? h.length) + (e.key === 'ArrowUp' ? -1 : 1))); t.value = h[w.sub.hi] || ''; return true; }
  if (e.key === 'l' && e.ctrlKey) { w.sub.lines = []; w.sub.refocus = true; K.paint(w); return true; }
  return false;
}
function termMount(w, main: HTMLElement) { const i = main.querySelector('[data-term]') as HTMLInputElement; if (!i) return; if (w.sub.refocus || (K.OS.focus === w.id && (document.activeElement === document.body || main.contains(document.activeElement) || document.activeElement === main))) { w.sub.refocus = false; i.focus({ preventScroll: true }); } if (!main.dataset.tmc) { main.dataset.tmc = '1'; main.addEventListener('click', ev => { if (!String(getSelection())) (main.querySelector('[data-term]') as HTMLElement)?.focus({ preventScroll: true }); }); } }

// ---------- Red Tape: a small game about filing forms ----------
const RT = { cols: 26, rows: 16, snake: [] as number[][], dir: [1, 0], next: [1, 0], form: [0, 0], score: 0, state: 'idle', timer: 0, w: null as any };
function rtReset() { RT.snake = [[6, 8], [5, 8], [4, 8]]; RT.dir = [1, 0]; RT.next = [1, 0]; RT.score = 0; rtForm(); RT.state = 'run'; }
function rtForm() { do { RT.form = [Math.floor(Math.random() * RT.cols), Math.floor(Math.random() * RT.rows)]; } while (RT.snake.some(s => s[0] === RT.form[0] && s[1] === RT.form[1])); }
function rtStep() {
  const w = K.OS.wins.get('redtape'); if (!w) { clearInterval(RT.timer); RT.timer = 0; return; }
  if (RT.state !== 'run' || w.min || K.OS.focus !== 'redtape') { rtDraw(); return; }
  RT.dir = RT.next; const h = [RT.snake[0][0] + RT.dir[0], RT.snake[0][1] + RT.dir[1]];
  if (h[0] < 0 || h[1] < 0 || h[0] >= RT.cols || h[1] >= RT.rows || RT.snake.some(s => s[0] === h[0] && s[1] === h[1])) { RT.state = 'over'; if (RT.score > (P().hi || 0)) { P().hi = RT.score; K.save(); } uiSound('error'); K.paint(w); return; }
  RT.snake.unshift(h);
  if (h[0] === RT.form[0] && h[1] === RT.form[1]) { RT.score++; rtForm(); uiSound('snap'); const s = K.OS.root.querySelector('.rt-score'); if (s) s.textContent = String(RT.score); } else RT.snake.pop();
  rtDraw();
}
function rtDraw() {
  const cv = K.OS.root.querySelector('.rt canvas') as HTMLCanvasElement; if (!cv) return;
  const box = cv.parentElement, c = Math.max(8, Math.floor(Math.min((box.clientWidth - 8) / RT.cols, (box.clientHeight - 8) / RT.rows))), W = c * RT.cols, H = c * RT.rows;
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const x = cv.getContext('2d'); x.fillStyle = '#0d1626'; x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(255,255,255,.035)'; for (let i = 0; i < RT.cols; i++) for (let j = 0; j < RT.rows; j++) if ((i + j) % 2) x.fillRect(i * c, j * c, c, c);
  RT.snake.forEach((s, i) => { x.fillStyle = i ? (i % 2 ? '#d9484d' : '#b3322a') : '#ff7a7a'; x.beginPath(); (x as any).roundRect ? (x as any).roundRect(s[0] * c + 1, s[1] * c + 1, c - 2, c - 2, c * .3) : x.rect(s[0] * c + 1, s[1] * c + 1, c - 2, c - 2); x.fill(); });
  const [fx, fy] = RT.form; x.fillStyle = '#fffdf5'; x.fillRect(fx * c + c * .18, fy * c + c * .08, c * .64, c * .84); x.fillStyle = '#9aa3b0'; for (let k = 0; k < 3; k++) x.fillRect(fx * c + c * .28, fy * c + c * (.26 + k * .2), c * .44, Math.max(1, c * .06));
  if (RT.state !== 'run') { x.fillStyle = 'rgba(8,12,22,.72)'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `700 ${Math.max(16, c * 1.1)}px "Public Sans",sans-serif`; x.fillText(RT.state === 'over' ? `Buried in paperwork. ${RT.score} filed.` : RT.state === 'pause' ? 'Paused' : 'Red Tape', W / 2, H / 2 - 6); x.font = `500 ${Math.max(12, c * .6)}px "Public Sans",sans-serif`; x.fillStyle = '#c9d3e2'; x.fillText(RT.state === 'pause' ? 'Press Space to carry on' : 'Press Space or Enter to start. Arrow keys steer.', W / 2, H / 2 + c * 1.1); }
}
function rtParts() { return { cls: 'fill', sub: `${RT.score} filed`, main: `<div class="rt"><div class="rt-bar"><span>Forms filed <b class="rt-score">${RT.score}</b></span><span>Best <b>${Math.max(P().hi || 0, RT.score)}</b></span><span class="osp"></span><button class="obtn" data-os="rtnew">${RT.state === 'idle' ? 'Start' : 'New game'}</button><button class="obtn" data-os="rtpause" ${RT.state === 'run' || RT.state === 'pause' ? '' : 'disabled'}>${RT.state === 'pause' ? 'Resume' : 'Pause'}</button></div><div class="rt-box"><canvas aria-label="Red Tape game board. Steer the red tape with the arrow keys and collect forms."></canvas></div><p class="rt-hint">Steer the red tape with the arrow keys or W A S D. File every form. Do not tie yourself in a knot.</p></div>` }; }
function rtCmd(w, c) { if (c === 'rtnew') { rtReset(); return true; } if (c === 'rtpause') { RT.state = RT.state === 'pause' ? 'run' : RT.state === 'run' ? 'pause' : RT.state; return true; } return false; }
function rtKey(w, e: KeyboardEvent) {
  if (e.ctrlKey || e.altKey || e.metaKey) return false;
  const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (d && RT.state === 'run') { if (d[0] !== -RT.dir[0] || d[1] !== -RT.dir[1]) RT.next = d; return true; }
  if (e.key === ' ' || e.key === 'Enter') { if ((e.target as HTMLElement).closest?.('button')) return false; if (RT.state === 'run') RT.state = 'pause'; else if (RT.state === 'pause') RT.state = 'run'; else rtReset(); K.paint(w); return true; }
  return false;
}
function rtMount() { if (!RT.timer) RT.timer = window.setInterval(rtStep, 115); rtDraw(); }

export function initSystemApps() {
  if (APP_BY.terminal) return;
  Object.assign(APP_BY.settings, { render: settingsParts, cmd: settingsCmd, what: 'Appearance, desktop, sounds and this computer', w: 940, h: 660 });
  const add = (a: any) => { OSAPPS.push(a); APP_BY[a.id] = a; };
  add({ id: 'terminal', name: 'Terminal', what: 'Type commands. Try help.', glyph: 'M4 5h16v14H4zM7 9l3 3-3 3M12 15h5', c: ['#2c3545', '#11161f'], w: 720, h: 460, grp: 'System', render: termParts, key: termKey, mount: termMount });
  add({ id: 'redtape', name: 'Red Tape', what: 'A small game: file forms, avoid knots', glyph: 'M5 7h9a3 3 0 010 6H9a3 3 0 000 6h10M17 17l2 2-2 2', c: ['#e25a5e', '#a92b30'], w: 700, h: 520, grp: 'You', render: rtParts, cmd: rtCmd, key: rtKey, mount: rtMount });
  if (!GROUPS.includes('System')) GROUPS.push('System');
}
