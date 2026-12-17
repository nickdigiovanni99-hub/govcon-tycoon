# r7-fin progress
Done: contract types (src/sim/contracttypes.ts), billing per type, funding/ceiling/SLA, CPFF + DCAA gate, rates (src/sim/rates.ts),
books/statements/forecast/capital (src/sim/books.ts), finance staff unlocks (src/sim/finstaff.ts), audits (src/sim/audits.ts),
Finance app views (src/ui/os-finance.ts), semimonthly payroll, AP, invoice runs.
Tested: harness/finance.ts all pass (billing per type, funding, ceiling, freeze, SLA, true-up, audit, statements tie out on
state3/state8 after 90 days; state8 10.6 ms/day, 18 ms month-close day). Screenshots of every Finance view reviewed at 1366x768 and
1920x1080, locked and unlocked, light and dark. OS sweep 0 problems (state3 1366, state8 1920).
Balance: 6x8 yr5 $5.7M, margin 11.5%, 2/24 bankrupt (base 80b3da8: $5.1M, 3/24). 10x6 yr10 $121M, margin 6.2%, 2/18 (base: $105M,
3.8%, 3/18). The late-game margin squeeze past ~600 heads is on main too.
Not started: nothing outstanding in scope.
