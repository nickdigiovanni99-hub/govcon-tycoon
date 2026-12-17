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

## Verified (final pass)
- tsc and esbuild pass. OS sweep: state3 1366x768 151 views 0 problems; state8 1920x1080 141 views 0 problems.
- Flow test /tmp/mail6/t4.js on state3 (1366x768) and state8 (1920x1080): file attachment, replies on outside / report / deliverable mail, accept / delegate / decline invitation, six meeting types from the composer, cooldown, Relay DM and channel, Bindery folders, Roster report blocks. No page errors.
- Perf (state8, 581 people, 61 days): Friday median 7 ms per day (other weekdays 5-7, Monday 15-17). My state after 61 days about 219 KB.
- Balance careful 5y: 3 seeds yr5 $3.8M / 5.4% before, $3.6M / 4.8% after; 10 seeds yr5 $4.5M / 5.4% before, $6.0M / 9.6% after.

## Known gaps
- "Propose new time" on an invitation is implemented but was not exercised in the flow test (never more than 3 invitations pending).
- state8 has no finance staff and no COO, so the monthly close and the delivery portfolio are only sent after those roles exist (tested by creating them in the test).
- Old mailParts / relayParts / binderyParts / calParts in os-apps.ts are dead code, left in place on purpose.
