# r8-hr progress (HR depth)

Done
- Benefits and perks (src/sim/benefits.ts): health tiers, employer share, dental, vision, life, disability, 401(k) match and vesting, PTO, holidays, parental leave; 9 perks and stipends. Fringe is now per person (finance.ts fringeOf), flows into the fringe pool and rates.ts. Standard package = about 31% at $115k average salary.
- Effects: offer acceptance, applicant flow, morale target lines, resignation multiplier (engagement.ts hrQuit).
- Compensation (src/sim/comp.ts): pay type per title (salaried exempt / non-exempt / hourly), overtime past 8 h office days, wage claims for misclassified roles, market band per title, pay vs market morale and flight risk, raises and market adjustment.
- Lifecycle (src/sim/lifecycle.ts): onboarding cases (background check, clearance verification, IT setup via itops, start date, orientation, 90-day probation decision), offboarding (exit interview, equipment, access revocation via itRevoke; late privileged revocations can trigger staleIncident), transfers, promotions. Founder chore 'life' in backoffice until HR staff or a PEO.
- HR tiers: you, generalist, team (analytics, retention programs, HR makes probation calls), CPO/VP (policies: remote, PTO, code of conduct).
- Engagement (src/sim/engagement.ts): score, drivers, contract performance hook (moraleWork in coverage).
- UI: src/ui/os-hr.ts (HR app) and UI.hrCard on People Team and Dashboard.
- Harness: bot does not double-hire a seat whose hire is waiting on checks.

Not started / gaps: see final report.
