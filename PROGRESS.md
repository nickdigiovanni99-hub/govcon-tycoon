# r7-fin progress
Done: contract types (src/sim/contracttypes.ts), billing per type, funding/ceiling/SLA, CPFF + DCAA gate, rates (src/sim/rates.ts),
books/statements/forecast/capital (src/sim/books.ts), finance staff unlocks (src/sim/finstaff.ts), audits (src/sim/audits.ts),
Finance app views (src/ui/os-finance.ts), semimonthly payroll, AP, invoice runs.
Tested (resumed session): harness/finance.ts all pass (billing per type, funding, ceiling, freeze, SLA, true-up, audit, statements
tie out on state3/state8 after 90 days). Screenshots of every Finance view at 1366x768 (state3) and 1920x1080 (state8, finance staff
injected) reviewed. OS sweep 0 problems both. Balance 6x8: yr5 $5.7M, margin 11.5%, 2/24 bankrupt.
In progress: 10x3 balance (branch yr10 $113M, margin -0.6% at yr10) being compared with base 80b3da8.
