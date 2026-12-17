# r7-found progress
- [x] 1 New game setup (background 6, city, set-asides, co-founders, sandbox, difficulty) - src/ui/newgame.ts, src/sim/setup.ts. Tested via UI: DC solo (co), Cleveland + 2 co-founders, Huntsville + 1.
- [x] 2 Co-founders in play (sim/cofounders.ts, ui/founders.ts Co-founders app). Tested: arc card, buy-in, buyout, leave card.
- [x] 3 Valuation and exit (sim/exit.ts, Company value app). Tested on state3/state8: forced offer, accept, closing screen, reload during closing.
- [x] 4 Start over with legacy (sim/legacy.ts, closing screen, Legacy app). Tested: carried contacts (40% of old), partners (50%), fame, cash = proceeds, non-compete blocks bids.
- [x] OS sweep 0 problems (state3 1366x768, state8 1920x1080)
- [x] Balance: rare founder rolls use dayRoll (no main RNG draw); 6x8 careful yr5 $6.4M, 3/24 bankrupt (base 3/24). COF=1: 1/24.
- [x] Screenshots reviewed at 1366x768 and 1920x1080 (setup steps, Company value, Co-founders, Legacy, closing, network profile)
- Known gaps: earnout is settled at close from a forecast (not paid over the next year); co-founder harness run always uses a contracts co-founder (growth slower, 1/24 bankrupt); log-to-mail classifier in phone.ts files company names containing 'Partners' under Partner desk.
