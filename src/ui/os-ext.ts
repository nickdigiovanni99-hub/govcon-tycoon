// @ts-nocheck
// Apps added to GovOS by the web and software work: the Skiff browser, the Depot store, one light panel per
// installed tool (hidden until you own it), and the paid Beacon tiers. os-apps.ts pushes EXT_APPS into its registry.
import { WEB_APP } from './os-web';
import { DEPOT_APP, TOOL_APPS, crmExtra } from './os-depot';
import * as A from '../api';
WEB_APP.badge = () => { const n = A.netUnread(); return { n, hot: n > 0 }; };
export const EXT_APPS = [WEB_APP, DEPOT_APP, ...TOOL_APPS];
export { crmExtra };
