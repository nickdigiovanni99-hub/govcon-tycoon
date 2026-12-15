// State and local procurement: every state runs its own vendor portal, its own small-business
// program and its own payment terms. You register state by state before you can bid there.
import type { GameState } from '../core/state';

export interface StateRules {
  id: string; name: string; portal: string; regDays: number; regFee: number;
  /** Days from invoice to payment. Federal prompt pay is 30. */
  netDays: number;
  /** Share of each invoice the state's e-procurement system keeps. */
  txFee?: number;
  cert?: { id: string; name: string; days: number; who: string; ok: (S: GameState) => boolean };
  note: string;
}
const small = () => true;
export const STATES: Record<string, StateRules> = {
  DC: { id: 'DC', name: 'District of Columbia', portal: 'the D.C. supplier portal', regDays: 5, regFee: 0, netDays: 30,
    cert: { id: 'CBE', name: 'Certified Business Enterprise (CBE)', days: 30, who: 'Firms with their principal office in D.C.', ok: () => true },
    note: 'D.C. sets aside a large share of its spending for Certified Business Enterprises.' },
  VA: { id: 'VA', name: 'Virginia', portal: 'eVA', regDays: 3, regFee: 0, netDays: 30,
    cert: { id: 'SWaM', name: 'SWaM (Small, Women- and Minority-owned)', days: 20, who: 'Any small business', ok: small },
    note: 'Virginia agencies have SWaM spending goals, and small purchases often go straight to SWaM firms.' },
  NY: { id: 'NY', name: 'New York', portal: 'PASSPort', regDays: 10, regFee: 0, netDays: 45,
    cert: { id: 'MWBE', name: 'M/WBE certification', days: 60, who: 'Woman-owned or 8(a) firms', ok: S => S.player.wosb || S.player.certs.includes('8(a)') },
    note: 'New York City pays slower than the federal government: count on 45 days.' },
  OH: { id: 'OH', name: 'Ohio', portal: 'OhioBuys', regDays: 5, regFee: 0, netDays: 30,
    cert: { id: 'EDGE', name: 'EDGE (Encouraging Diversity, Growth and Equity)', days: 30, who: 'Any small business', ok: small },
    note: 'EDGE firms get evaluation credit on state contracts.' },
  CA: { id: 'CA', name: 'California', portal: 'Cal eProcure', regDays: 7, regFee: 0, netDays: 45,
    cert: { id: 'SBDVBE', name: 'Small Business / DVBE', days: 30, who: 'Any small business (DVBE for disabled veterans)', ok: small },
    note: 'California gives certified small businesses a 5% bid preference.' },
  FL: { id: 'FL', name: 'Florida', portal: 'MyFloridaMarketPlace', regDays: 3, regFee: 0, netDays: 40, txFee: 0.01,
    cert: { id: 'OSD', name: 'Florida Certified Business Enterprise', days: 30, who: 'Woman-owned or veteran-owned firms', ok: S => S.player.wosb || S.player.sdvosb },
    note: 'MyFloridaMarketPlace keeps a 1% transaction fee on every payment.' },
  AL: { id: 'AL', name: 'Alabama', portal: 'STAARS Vendor Self Service', regDays: 3, regFee: 0, netDays: 30, note: 'No state certification program for most IT buys. Relationships decide.' },
  NV: { id: 'NV', name: 'Nevada', portal: 'NevadaEPro', regDays: 3, regFee: 0, netDays: 30, note: 'Clark County buys on its own, apart from the state.' },
  WA: { id: 'WA', name: 'Washington', portal: 'WEBS', regDays: 3, regFee: 0, netDays: 30,
    cert: { id: 'VOB', name: 'Veteran-Owned Business', days: 20, who: 'Veteran-owned firms', ok: S => S.player.sdvosb },
    note: 'Washington tracks spend with veteran-owned firms on every agency scorecard.' },
};
export const STATE_IDS = Object.keys(STATES);
