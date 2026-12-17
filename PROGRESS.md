# r6-web progress (fake Internet, Rolodeck network, Depot store, Beacon tiers)

## Done (code written, type-checks, builds)
- P1 Skiff browser (src/ui/os-web.ts, src/config/sites.ts, src/sim/web.ts): 19 sites, wired into GovOS via src/ui/os-ext.ts
- P2 Rolodeck network: sim in src/sim/network.ts, UI in src/ui/os-net.ts
- P3 Depot store + tool panels: src/sim/apps.ts, src/ui/os-depot.ts
- P4 Beacon tiers: banner + Forecast/Account plans tabs (os-depot.ts crmExtra)

## In progress
- Playwright testing of everything (tests in /tmp/web-test, port 8773), screenshots, polish
- Balance runs (5y x3, 10y x3), save size on state8

## Not started
- (none)
