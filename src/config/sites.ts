// The fake Internet: every site the Skiff browser can open. Names, addresses and looks are invented;
// none of them is a real site. Pages are drawn by src/ui/os-web.ts from live game state.
// Addresses end in .fed for government sites and .web or .bank for everything else.

export type SiteCat = 'Government' | 'Market' | 'People' | 'Money and life' | 'Around the office';
export interface SiteDef {
  host: string; name: string; cat: SiteCat;
  /** One line under the name in search results and on the home page. */
  blurb: string;
  /** Extra words the search box matches. */
  keys: string;
  /** Brand colors: header and accent. */
  c: string; c2: string;
  /** Government sites get the thin official banner. */
  gov?: boolean;
  /** 24x24 stroke path for the site mark. */
  mark: string;
  /** Header links: label and path. */
  nav: [string, string][];
  /** Header style: 'dark' (white text on the brand color) or 'light'. */
  head?: 'dark' | 'light';
  font?: 'serif' | 'sans';
}

export const HOME_URL = 'lantern.web';
export const SITES: SiteDef[] = [
  { host: 'lantern.web', name: 'Lantern', cat: 'Around the office', blurb: 'Search the web.', keys: 'search home start', c: '#f6f3ea', c2: '#d98a1f', mark: 'M9 3h6l1 4H8zM8 7h8v9a4 4 0 01-8 0zM12 20v1.5M10 11.5h4', nav: [], head: 'light' },
  { host: 'opportunities.fed', name: 'Federal Opportunities Gateway', cat: 'Government', gov: true, blurb: 'Every open solicitation, sources sought and agency forecast you have found. Search, filter and track.',
    keys: 'solicitations rfp sources sought forecast contract opportunities bids notices set-aside', c: '#14315f', c2: '#c9a23a', mark: 'M4 20h16M6 20V9M10 20V9M14 20V9M18 20V9M3 9l9-5 9 5z', nav: [['Search', ''], ['Forecasts', 'forecast'], ['Tracked', 'tracked'], ['Help', 'help']] },
  { host: 'registry.fed', name: 'Entity Registry', cat: 'Government', gov: true, blurb: 'Register your company to bid on federal work, and renew it every year.',
    keys: 'registration uei cage register renew renewal entity', c: '#1d4d43', c2: '#8fc7b4', mark: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3', nav: [['Your record', ''], ['Renewals', 'renew']] },
  { host: 'awards.fed', name: 'AwardLedger', cat: 'Government', gov: true, blurb: 'Who won what. Look up the incumbent behind a pursuit, and the firms you keep running into.',
    keys: 'spending awards incumbent who won rivals competitors vendors contract value', c: '#3a2b5c', c2: '#b9a4e6', mark: 'M4 20V10m6 10V4m6 16v-7m4 7H2', nav: [['Award lookup', ''], ['Vendors', 'vendors'], ['Agencies', 'agencies']] },
  { host: 'agencies.fed', name: 'Agency Directory', cat: 'Government', gov: true, blurb: 'Buying offices by agency: what they have forecast, how they buy and when they hold industry days.',
    keys: 'agencies offices army navy va nasa org chart forecast industry day buying office program', c: '#23374f', c2: '#9db7d6', mark: 'M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6', nav: [['All agencies', '']] },
  { host: 'certify.fed', name: 'Small Business Certification Office', cat: 'Government', gov: true, blurb: 'Set-aside status and company credentials: what you hold, what you can apply for and what each one costs.',
    keys: '8(a) wosb sdvosb hubzone certification set-aside cmmc iso dcaa cmmi credentials size standard', c: '#6b2b2b', c2: '#e9b3a3', mark: 'M12 3l2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L4.8 8.2l5-.7zM9 17v4l3-1.5 3 1.5v-4', nav: [['Your status', ''], ['Credentials', 'creds']] },
  { host: 'statebid.web', name: 'StateBid', cat: 'Government', blurb: 'One sign-on for state and city procurement portals: vendor registration, certifications and payment terms.',
    keys: 'state local sled virginia maryland dc portal vendor registration eva swam cbe', c: '#0e5a6b', c2: '#7fd3e0', mark: 'M4 21V10l8-6 8 6v11M2 21h20M9 21v-5h6v5', nav: [['Portals', '']] },
  { host: 'beltwayledger.web', name: 'The Beltway Ledger', cat: 'Market', blurb: 'The weekly trade paper for federal contractors, with back issues.',
    keys: 'news paper weekly trade press market headlines archive', c: '#fbfaf6', c2: '#8a1c1c', mark: 'M4 5h13v15H6a2 2 0 01-2-2zM17 8h3v10a2 2 0 01-2 2M7 9h7M7 12.5h7M7 16h4', nav: [['This week', ''], ['Back issues', 'archive']], head: 'light', font: 'serif' },
  { host: 'hireharbor.web', name: 'HireHarbor', cat: 'People', blurb: 'The job board: your postings, who is applying and how fast, and one-click posts for open seats.',
    keys: 'jobs job board hiring post requisition applicants recruiting candidates', c: '#0f6b53', c2: '#7be0bd', mark: 'M12 3v10M8 6.5h8M5 13a7 7 0 0014 0M5 13H3m18 0h-2M12 20v-7', nav: [['Your postings', ''], ['Post a job', 'post']] },
  { host: 'rolodeck.web', name: 'Rolodeck', cat: 'People', blurb: 'The professional network: 24,000 people in and around federal contracting. Profiles, connections, posts and messages.',
    keys: 'professional network contacts connections executives partners customers connect profile resume recruit post feed message', c: '#1b3f8f', c2: '#f2b84b', mark: 'M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 9H3M5 14H3M10.5 10a2 2 0 104 0 2 2 0 00-4 0M9 16.5c.6-1.6 1.9-2.5 3.500-2.500s2.900.900 3.500 2.500'.replace(/(\.\d)00/g, '$1'), nav: [['Feed', ''], ['My network', 'network'], ['Find people', 'search'], ['Messages', 'msg'], ['Me', 'me']] },
  { host: 'paygrade.web', name: 'Paygrade Almanac', cat: 'People', blurb: 'Market pay for every title in the industry, and how your own payroll compares.',
    keys: 'salary survey pay market rate compensation underpaid wages titles', c: '#4b2f73', c2: '#d1b7f5', mark: 'M4 20h16M7 20v-6M12 20V8M17 20V4', nav: [['Pay by title', ''], ['Your payroll', 'mine']] },
  { host: 'tidalbasin.bank', name: 'Tidal Basin Bank', cat: 'Money and life', blurb: 'Business banking: balances, the credit line, term loans and selling invoices.',
    keys: 'bank accounts loans credit line cash factoring sba owner draw balance', c: '#0d3b4f', c2: '#6ec1c8', mark: 'M3 9l9-5 9 5M5 9v9M9.5 9v9M14.5 9v9M19 9v9M3 20h18', nav: [['Accounts', ''], ['Loans', 'loans'], ['Invoices', 'invoices']] },
  { host: 'doorstep.web', name: 'Doorstep', cat: 'Money and life', blurb: 'Homes for rent and for sale around Washington.',
    keys: 'realty real estate homes apartment condo house rent buy mortgage move', c: '#b5482a', c2: '#f6c9a8', mark: 'M3 11.5L12 4l9 7.5M5.5 10v10h13V10M10 20v-5.5h4V20', nav: [['Listings', '']] },
  { host: 'beltwaymotors.web', name: 'Beltway Motors', cat: 'Money and life', blurb: 'New cars on the lot in Arlington. See the inventory, then drive over.',
    keys: 'cars car dealer marketplace sedan suv coupe pickup buy vehicle garage', c: '#1c1f24', c2: '#e3b23c', mark: 'M3 15.5l2-6a2 2 0 012-1.5h10a2 2 0 012 1.5l2 6v3H3zM6.5 15.5h.01M17.5 15.5h.01M5 12h14', nav: [['Inventory', ''], ['Your garage', 'garage']] },
  { host: 'brightpath.web', name: 'Brightpath Academy', cat: 'People', blurb: 'Courses for you, cross-training for your people and the audits behind company credentials.',
    keys: 'training courses certification catalog cross-training learn skills classes credentials', c: '#a35a00', c2: '#ffd58a', mark: 'M2 9l10-5 10 5-10 5zM6 11.5V16c1.5 1.5 3.5 2.3 6 2.3s4.5-.8 6-2.3v-4.5', nav: [['Courses', ''], ['For your team', 'team'], ['Credentials', 'creds']] },
  { host: 'breakroom.web', name: 'The Breakroom', cat: 'Around the office', blurb: 'An anonymous forum for people who work in government contracting. They talk about you.',
    keys: 'forum gossip anonymous reviews rumors contractors chatter', c: '#2b2d31', c2: '#ff7a59', mark: 'M4 5h16v11H9l-5 4zM8 9h8M8 12.5h5', nav: [['Hot threads', ''], ['About your company', 'you']] },
  { host: 'forkful.web', name: 'Forkful', cat: 'Around the office', blurb: 'Lunch delivered to your desk. A little energy for a little cash, twice a day at most.',
    keys: 'lunch food delivery order eat energy meal', c: '#c8102e', c2: '#ffd9d0', mark: 'M7 3v8M5 3v5a2 2 0 004 0V3M7 11v10M16 3c-2 1.5-3 4-3 7h3zM16 10v11', nav: [['Menu', '']] },
  { host: 'depot.web', name: 'Depot', cat: 'Around the office', blurb: 'Downloads and subscriptions: the software your people use to get more done.',
    keys: 'app store software tools download subscribe crm accounting ats hris subscriptions', c: '#13284a', c2: '#c9a23a', mark: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8', nav: [['Store', '']] },
];
export const SITE_BY: Record<string, SiteDef> = Object.fromEntries(SITES.map(s => [s.host, s]));
export const SITE_CATS: SiteCat[] = ['Government', 'Market', 'People', 'Money and life', 'Around the office'];
