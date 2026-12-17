# r6-web progress

Status: all four priorities built, wired and tested. Committed on r6-web.

- P1 Skiff browser (src/ui/os-web.ts, src/config/sites.ts): 19 sites, tabs, back/forward, bookmarks, Lantern home and search.
- P2 Rolodeck network (src/sim/network.ts, src/ui/os-net.ts): 24,000 generated profiles, deltas only in S.net.
- P3 Depot app store (src/sim/apps.ts, src/ui/os-depot.ts): 36 products, billing under the 'software' ledger account, Tools group in the launcher.
- P4 Beacon tiers: Starter (free), Team, Pro, Enterprise; Forecast and alerts, Account plans tabs.

Tests (port 8773, /tmp/web-test): t1 sites sweep, t2 network flow, t3 store/Tally/Beacon, t4 site actions, t5 save size and speed, sweep.js OS sweep.
Balance (careful, 3 seeds): yr5 $6.6M, yr10 $71M, yr10 margin 5.8%, 0/9 bankrupt.
Save: S.net 42.5 KB after 60 days of maxed-out Premium use on state8; 3 to 4 KB in normal play.

Unwired appBoost keys (owned by other agents): prop.speed, prop.write, prop.comply, prop.present, prop.price, docs.filing, meet.sched.
