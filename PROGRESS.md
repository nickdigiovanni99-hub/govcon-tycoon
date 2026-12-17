# r6-desk progress

## Done (tested)
- A1 app names: Dashboard, Mail, Chat, CRM, Documents, Sheets, Slides, Finance, Files, People, Maps, Help, Activity log (ids unchanged); keyboard help sheet updated.
- A2 tooltips (data-tip) on dock, desktop icons, top bar, window controls, keyboard focus.
- A3 context menus: desktop, icon, dock, title bar, files, text, top bar, launcher, notes, widgets; keyboard (Menu key, Shift+F10).
- A4 movable icons on a grid, folders, notes, rubber band, Ctrl+click, persistence.
- A5 windows: drag, resize, maximize, snap halves and quarters, minimize animation, switcher, show desktop, remembered geometry.
- A6 Settings: 11 panes, 200 controls exercised by test; 13 wallpapers; widgets; sounds; notifications; shortcuts; lock; 3 screen savers; startup; storage; about; Terminal; Red Tape.
- A7 polish, light and dark, 1366x768 and 1920x1080.
- B1 story sim (src/sim/story.ts): 15 beats, 4 milestone beats, cast of 4, rewards, new games only.
- B2 HUD objective chip, banners, Story app, story texts and mail, skip, free play switch in the menu; goals card folded in.
- B3 intro title card (skippable).

## Partial / not verified
- World beats (coffee shop walk-in, gym, industry day) are tested through sim actions, not by driving in the 3D city.
- "New window" in the dock menu is shown disabled (one window per app).
- Old settingsParts code in os-apps.ts is dead but left in place to keep that file's diff small.

## Not started
- Nothing from the brief.

## Tests (port 8774)
- t-desk.js 61/61, t-set.js 70/70, t-story.js 28/28, old saves load with no story and no errors.
- OS sweep: state3 1366x768 0 problems, state8 1920x1080 0 problems, dark 0 problems.
