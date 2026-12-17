# r7-hire progress
Done:
- Full title ladders (positions.ts), exec roles and title map (config/roles.ts)
- Exec effects in sim/roles.ts (x.* stats, win lines, CPARS lines, brief lines)
- src/sim/execs.ts: traits, reveal, interviews/refs, leadership multipliers, COO marker, fudging + discovery, story hooks (expire to the last option, logged as lapsed), PIP, poaching, level locks, talent bench, proposal positions
- reports.ts: org() exec chain, recursive roll-ups, padded lines; derived.ts output/morale hooks; time.ts daily; story.ts milestone beats
- Hiring UI (src/ui/os-hire.ts): departments, tiers, search (acronyms CFO/CISO/SVP), filters, lock reasons, position types, reqs, bench, leadership tab
- Recruiters no longer auto-offer on executive (director+) or proposal-position reqs
- COO threshold: 30 billing, or 16 contracts with 24 billing; small-firm exec pay 0.35 + n/200 (C/SVP)
- Harness: answers exec decisions, keeps its COO in layoffs, hires a COO past the threshold once cash > 3x burn, logs COO hire days
- Balance: careful 6y x 8: 3/24 bankrupt, yr5 $5.1M, margins 7-15%. 10y x 3: 3/9, yr10 $89M
- E2E test (/tmp/t7h/hire.js) ALL PASS state3 1366x768; sweeps 0 problems state3 1366x768 and state8 1920x1080
