# r7-hire progress
Done:
- Full title ladders (positions.ts), exec roles and title map (config/roles.ts)
- Exec effects in sim/roles.ts (x.* stats, win lines, CPARS lines, brief lines)
- src/sim/execs.ts: traits, reveal, interviews/refs, leadership multipliers, COO marker, fudging + discovery, story hooks (now expire to the last option), PIP, poaching, level locks, talent bench, proposal positions
- reports.ts: org() exec chain, recursive roll-ups, padded lines; derived.ts output/morale hooks; time.ts daily; story.ts milestone beats
- Hiring UI (src/ui/os-hire.ts): departments, tiers, search (with acronyms CFO/CISO/SVP), filters, lock reasons, position types, reqs, bench, leadership tab
- E2E test (/tmp/t7h/hire.js): ALL PASS on state3 1366x768
In progress: balance. COO hire made growth stall (13/24 bankrupt); raised COO threshold to 20 billing or 8 contracts with 12 billing, recruiter no longer auto-hires execs or proposal positions, harness answers exec decisions and keeps its COO. Re-measuring.
Done: OS sweep 0 problems state3 1366x768 (163 views) and state8 1920x1080 (153 views); e2e passes on state8 (lock check n/a with 539 staff)
