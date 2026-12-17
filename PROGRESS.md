# r6-mail progress (mail, calendar, documents, things you can say)

Test folder: /tmp/mail6 (h.js helper, port 8772). Build: /tmp/mail6/build.sh.

## Done (wired, builds)
- P1 src/sim/docs.ts document store, virtual folders (weeks, people, contracts).
- P2 src/sim/reports.ts weekly reports: per-person tally (S.wt), Friday close (S.wr), direct reports mail, roll-ups, Bindery folders, Roster profile hook (UI.personReports in roleui.ts).
- P3 deliverables (pipeline deck, HR pack, contracts sheet, monthly close, hiring funnel, program status, delivery portfolio) with readers in os-docs.ts (Quill, Tabula, Podium).
- P4 filing: fileAttachment, filer() auto-files; Dispatch "File to" button.
- P5 Bindery UI in os-docs.ts (binderyParts). The old folderFiles() in os-apps.ts is still used for pp/props/cert/cap legacy rows.
- P6 src/config/meetings.ts (88 types), src/sim/meetings.ts, src/ui/os-calendar.ts (calendar, meeting cards, composer).
- P7 src/sim/talk.ts (mail replies, Relay quick messages), src/ui/os-chat.ts (Relay), reply chips in os-mail.ts.
- P8 Dispatch in os-mail.ts (filters, avatars, threads, mark all read, inbox cap in pruneMail).
- Wiring: os-apps.ts CUSTOM table + imports only. Styles in os-mail-css.ts.

## In progress / to verify
- See git log for the latest state. Remaining checks are listed at the bottom of this file by whoever stops.
