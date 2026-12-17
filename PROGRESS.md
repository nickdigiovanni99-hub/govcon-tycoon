# r6-desk progress (GovOS desktop depth + story opening)

## Done
- A1 app names and icons (os-apps.ts registry: Mail, Chat, CRM, Documents, Sheets, Slides, Finance, Files, People, Maps, Help...). ids unchanged.
- New files: src/ui/os-x.ts (context menus, tooltips, desktop icons/folders/notes, widgets, lock, screen savers, switcher, sounds, wallpapers), src/ui/os-settings.ts (Settings app, Terminal, Red Tape game), src/ui/os-css2.ts (styles).
- os.ts wired to the above (K kernel handle, snap quarters, minimize animation, window geometry memory, dock positions).

## In progress
- Testing A2 to A6 with Playwright (/tmp/t6), visual polish.

## Not started
- Part B story (src/sim/story.ts, src/ui/story.ts, HUD chip).
