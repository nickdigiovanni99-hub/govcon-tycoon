# Proposals overhaul (r6-prop) progress

Done and tested end to end (Playwright on state3 1366x768 and state8 1920x1080, OS sweep 0 problems):
- Sim: pages (src/sim/propwork.ts), typed/quick page action (writeProp "id|acc|wpm", bare id = quick draft), staff pages x2 (B.proposal.staffPower), editor fixes founder pages, crew pin/unpin (roles.ts pinCrew/unpinCrew, p.crewPin/p.crewOff), price sheet (setPriceInput/priceFactor), library items (S.lib) folded with S.library, submitted record (S.propLog).
- UI: src/ui/os-proposals.ts: Quill workspace + document view, Tabula price sheet, Bindery Proposals hub (Active, Submitted, Boilerplate, Metrics, Lessons learned), desk/phone page buttons via UI.propAct.
- Balance: careful 5y x3 and 10y x3 in range.

Known gaps:
- On the phone, "Type page" is laptop-only (greyed); quick draft works there.
- Price sheet default fee can look large on bids where the government estimate is far above labor cost (true to the sim's pricing).
- CSS class names in os-proposals.ts use the prw-/ph-/phub prefixes because .pw and .ph already exist in index.html.
