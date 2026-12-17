// Styles for Skiff (the GovOS browser) and the sites it opens. Sites always draw light, like real web pages do,
// each with its own header color (--c) and accent (--c2) from src/config/sites.ts.
const u = (s: string) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
const CAR = (body: string) => u(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 80"><path d="${body}"/><circle cx="52" cy="62" r="13"/><circle cx="150" cy="62" r="13"/></svg>`);
const CARS: Record<string, string> = {
  hatch: 'M14 60V44l14-6 18-18h62l22 20 44 6 8 8v8z', sedan: 'M8 60V44l22-6 24-16h56l30 16 40 6 12 8v8z', suv: 'M10 60V26l10-10h92l30 22 40 6 8 8v8z',
  pickup: 'M8 60V40h72V18h44l22 20 40 6 6 8v8z', van: 'M8 60V14l8-6h112l30 26 30 8 4 8v10z', coupe: 'M6 60V48l30-8 34-16h44l36 16 36 6 8 6v8z', lux: 'M8 60V22l12-8h94l32 22 38 6 8 10v8z',
};
const HOUSE = u(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 110" preserveAspectRatio="xMidYMax meet"><path d="M30 110V58l44-30 44 30v52z" fill="#fff" fill-opacity=".92"/><path d="M118 110V40h74v70z" fill="#fff" fill-opacity=".74"/><path d="M64 110V82h20v28zM132 54h14v14h-14zm28 0h14v14h-14zm-28 26h14v14h-14zm28 0h14v14h-14zM48 66h14v12H48zm38 0h14v12H86z" fill="#000" fill-opacity=".28"/><path d="M22 60l52-36 52 36" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="212" cy="92" r="16" fill="#fff" fill-opacity=".5"/><path d="M211 92h2v18h-2z" fill="#fff" fill-opacity=".6"/></svg>`);

export const WEB_CSS = `
/* ---------- browser chrome ---------- */
.osw[data-app=web] .osw-tool{flex-direction:column;align-items:stretch;gap:0;padding:0;overflow:visible;min-height:0;background:var(--os-tb)}
.wb-tabs{display:flex;align-items:flex-end;gap:3px;padding:6px 10px 0;min-width:0}
.wb-tab{display:flex;align-items:center;min-width:0;flex:0 1 210px;height:32px;border-radius:10px 10px 0 0;color:var(--os-mut);position:relative}
.wb-tab>button:first-child{flex:1;min-width:0;display:flex;align-items:center;gap:8px;border:0;background:none;height:100%;padding:0 6px 0 11px;cursor:pointer;font-size:12.5px;font-weight:600;text-align:left;color:inherit;border-radius:10px 10px 0 0}
.wb-tab span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.wb-tab:hover{background:var(--os-hov)}
.wb-tab.on{background:var(--os-wb);color:var(--ink);box-shadow:0 -1px 0 var(--os-bd),1px 0 0 var(--os-bd),-1px 0 0 var(--os-bd)}
.wb-tab.on::after{content:"";position:absolute;left:10px;right:10px;top:0;height:2px;border-radius:0 0 2px 2px;background:#2aa7c9}
.wb-tx,.wb-new{border:0;background:none;width:22px;height:22px;border-radius:6px;display:grid;place-items:center;cursor:pointer;color:var(--os-mut);flex:none;margin-right:5px}
.wb-tx svg,.wb-new svg{width:13px;height:13px}.wb-tx:hover,.wb-new:hover{background:var(--os-hov);color:var(--ink)}
.wb-new{width:28px;height:28px;margin:0 0 2px 2px}.wb-new svg{width:15px;height:15px}
.wb-nav{display:flex;align-items:center;gap:4px;padding:6px 10px;background:var(--os-wb);border-top:1px solid var(--os-bd)}
.wb-nav>button{border:0;background:none;width:32px;height:32px;border-radius:9px;display:grid;place-items:center;cursor:pointer;color:var(--ink);flex:none}
.wb-nav>button svg{width:17px;height:17px}.wb-nav>button:hover:not(:disabled){background:var(--os-hov)}.wb-nav>button:disabled{opacity:.3;cursor:default}
.wb-addr{flex:1;min-width:0;display:flex;align-items:center;gap:8px;height:34px;margin:0 4px;padding:0 14px;border-radius:17px;background:light-dark(#edf0f4,#0f1828);border:1.5px solid transparent}
.wb-addr:focus-within{background:var(--os-wb);border-color:#2aa7c9}
.wb-addr svg{width:14px;height:14px;color:var(--os-mut);flex:none}
.wb-url{flex:1;min-width:0;border:0;background:none;outline:none;font:inherit;font-size:13.5px;color:var(--ink)}
.wb-star.on{color:#d98a1f}.wb-star.on svg{fill:currentColor}
.wb-marks{display:flex;align-items:center;gap:2px;padding:0 10px 6px;background:var(--os-wb);overflow:hidden;min-height:30px}
.wb-marks button{display:flex;align-items:center;gap:6px;border:0;background:none;border-radius:7px;padding:3px 9px 3px 6px;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap;color:var(--os-mut);flex:none}
.wb-marks button:hover{background:var(--os-hov);color:var(--ink)}.wb-marks button.on{color:var(--ink)}
.wb-marks small{font-size:12px;color:var(--os-mut);padding-left:4px}
.wb-fav{width:16px;height:16px;border-radius:5px;display:inline-grid;place-items:center;background:var(--c);flex:none;box-shadow:inset 0 0 0 1px rgba(0,0,0,.1)}
.wb-fav svg{width:11px;height:11px;stroke:var(--c2);stroke-width:2.2}
.wb-fav.lg{width:40px;height:40px;border-radius:11px}.wb-fav.lg svg{width:22px;height:22px;stroke-width:1.8}

/* ---------- a page ---------- */
.wb-page{overflow:auto;color-scheme:light;background:#f4f5f7;color:#1a2433;scrollbar-width:thin;container-type:inline-size;
  --ink:#1a2433;--mut:#5d6878;--wl:#dfe3ea;--paper:#f4f5f7;--card:#fff;--green:#1c7c4a;--red:#b93a32;--amber:#a66a00}
.ws{min-height:100%;display:flex;flex-direction:column;font-size:14px;line-height:1.5}
.ws button{font:inherit}
.ws svg{fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.ws-gov{display:flex;align-items:center;gap:7px;padding:4px 22px;background:#eceef1;color:#4a5564;font-size:11.5px;border-bottom:1px solid #dfe3ea}
.ws-gov svg{width:13px;height:13px}
.ws-h{display:flex;align-items:center;gap:22px;padding:0 22px;min-height:58px;background:var(--c);color:#fff;flex-wrap:wrap}
.ws.lt .ws-h{color:#1a2433;border-bottom:1px solid #dfe3ea}
.ws-logo{display:flex;align-items:center;gap:10px;border:0;background:none;color:inherit;cursor:pointer;padding:10px 0}
.ws-logo i{width:32px;height:32px;border-radius:9px;display:grid;place-items:center;background:color-mix(in srgb,var(--c2) 22%,transparent);color:var(--c2)}
.ws-logo svg{width:19px;height:19px}.ws-logo b{font-size:17px;font-weight:750;letter-spacing:-.01em}
.ws.serif .ws-logo b{font-family:var(--serif);font-size:20px}
.ws-h nav{display:flex;gap:2px;margin-left:auto;align-self:stretch;align-items:stretch}
.ws-h nav button{border:0;background:none;color:inherit;opacity:.78;padding:0 13px;font-size:13.5px;font-weight:600;cursor:pointer;border-bottom:3px solid transparent;border-top:3px solid transparent}
.ws-h nav button:hover{opacity:1}.ws-h nav button.on{opacity:1;border-bottom-color:var(--c2)}
.ws-b{flex:1;width:100%;max-width:880px;margin:0 auto;padding:26px 24px 40px;box-sizing:border-box}
.ws-b.wide{max-width:1160px}
.ws-f{display:flex;justify-content:space-between;gap:18px;flex-wrap:wrap;padding:14px 24px;border-top:1px solid #dfe3ea;color:#6a7585;font-size:12px;background:#eceef1}
.ws h1{font-size:27px;line-height:1.15;margin:0;font-weight:750;letter-spacing:-.015em}
.ws h2{font-size:16.5px;margin:0 0 8px;font-weight:700}.ws h3{font-size:12px;margin:12px 0 6px;font-weight:700;color:#5d6878;text-transform:uppercase;letter-spacing:.05em}
.ws p{margin:0 0 10px}.ws p:last-child{margin-bottom:0}
.ws.serif h1,.ws.serif h2,.ws.serif h3{font-family:var(--serif)}
.ws-sub{color:#5d6878;font-size:13.5px}
.ws-hero{display:flex;justify-content:space-between;align-items:flex-end;gap:18px;flex-wrap:wrap;margin-bottom:18px}.ws-hero .ws-sub{margin-top:6px;max-width:70ch}
.ws-crumb{font-size:12.5px;color:#5d6878;margin-bottom:10px!important}
.ws-card{background:#fff;border:1px solid #dfe3ea;border-radius:12px;padding:16px 18px;margin-bottom:14px;box-shadow:0 1px 2px rgba(20,30,50,.04)}
.ws-split{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:16px;align-items:start}
@container (max-width:760px){.ws-split{grid-template-columns:1fr}}
.wl{border:0;background:none;padding:0;color:color-mix(in srgb,var(--c) 70%,#1d55b8);cursor:pointer;text-align:left;font-weight:600}
.ws.lt .wl{color:#1d55b8}
.wl:hover{text-decoration:underline}.wl b{font-weight:650}
.wbtn{display:inline-flex;align-items:center;gap:6px;border:1px solid #cfd5de;background:#fff;color:#1a2433;border-radius:9px;padding:7px 14px;min-height:36px;font-size:13.5px;font-weight:650;cursor:pointer;white-space:nowrap;text-decoration:none!important;box-sizing:border-box}
.wbtn:hover:not(:disabled){border-color:#8793a5;background:#f7f8fa}
.wbtn.pri{background:var(--c);border-color:var(--c);color:#fff}.ws.lt .wbtn.pri{background:var(--c2);border-color:var(--c2)}
.wbtn.pri:hover:not(:disabled){filter:brightness(1.12);background:var(--c)}.ws.lt .wbtn.pri:hover:not(:disabled){background:var(--c2)}
.wbtn.ghost{background:transparent;border-color:transparent;color:color-mix(in srgb,var(--c) 70%,#1d55b8)}.ws.lt .wbtn.ghost{color:#1d55b8}
.wbtn.ghost:hover:not(:disabled){background:rgba(20,40,80,.06);border-color:transparent}
.wbtn.sm{padding:4px 10px;min-height:30px;font-size:12.5px}
.wbtn:disabled{opacity:.45;cursor:not-allowed}
.wbtn small{font-weight:500;opacity:.78;font-size:11.5px}
.ws-acts{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:12px}.ws-hero .ws-acts{margin-top:0}.ws-acts.col{flex-direction:column;align-items:stretch}.ws-acts.col .wbtn{justify-content:center}
.ws-chip{display:inline-block;font-style:normal;font-size:11.5px;font-weight:700;padding:2px 9px;border-radius:20px;background:#eceff3;color:#4a5564;white-space:nowrap}
.ws-chip.good{background:#dff3e6;color:#1c7c4a}.ws-chip.mid,.ws-chip.sources{background:#fdf0d2;color:#8a5a00}.ws-chip.rfp{background:#dfe9fb;color:#1d4fa3}.ws-chip.forecast{background:#ece6f7;color:#5a3fa0}
.ws-note{padding:10px 14px;border-radius:10px;background:#eef2f8;border-left:4px solid #8ea3c4;margin-bottom:14px;font-size:13.5px}
.ws-note.warn{background:#fdf4dc;border-left-color:#d9a21f}.ws-note.bad{background:#fbe6e3;border-left-color:#c8453a}
.ws-empty{display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;padding:38px 20px;background:#fff;border:1px dashed #c9d0db;border-radius:14px;margin-bottom:14px}
.ws-empty>svg{width:40px;height:40px;color:var(--c);opacity:.5;stroke-width:1.4}.ws.lt .ws-empty>svg{color:var(--c2)}
.ws-empty b{font-size:16px}.ws-empty p{color:#5d6878;max-width:54ch;margin:0}.ws-empty .ws-acts{justify-content:center}
.ws-bar{display:block;height:6px;border-radius:3px;background:#e6e9ee;overflow:hidden;min-width:60px}.ws-bar i{display:block;height:100%;border-radius:3px;background:var(--c)}.ws.lt .ws-bar i{background:var(--c2)}
.ws-kv{display:grid;grid-template-columns:auto 1fr;gap:5px 16px;margin:0;font-size:13px}.ws-kv dt{color:#5d6878}.ws-kv dd{margin:0;font-weight:600;text-align:right}
.ws-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:14px}
.ws-stat{background:#fff;border:1px solid #dfe3ea;border-radius:12px;padding:12px 14px;display:flex;flex-direction:column}
.ws-stat span{font-size:12px;color:#5d6878;font-weight:600}.ws-stat b{font-size:23px;line-height:1.3;font-weight:750;letter-spacing:-.01em}.ws-stat small{font-size:12px;color:#5d6878}
.ws-filters{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;margin-bottom:14px;padding:12px 14px;background:#fff;border:1px solid #dfe3ea;border-radius:12px}
.ws-sel{display:flex;flex-direction:column;gap:3px;font-size:11.5px;color:#5d6878;font-weight:600}
.ws-sel select{font:inherit;font-size:13px;color:#1a2433;height:36px;border:1px solid #cfd5de;border-radius:9px;background:#fff;padding:0 8px;max-width:200px}
.ws-q{display:flex;gap:6px;flex:1;min-width:240px}
.ws-q input{flex:1;min-width:0;height:36px;border:1px solid #cfd5de;border-radius:9px;padding:0 12px;font:inherit;font-size:14px;color:#1a2433;background:#fff;box-sizing:border-box;outline:none}
.ws-q input:focus{border-color:var(--c);box-shadow:0 0 0 3px color-mix(in srgb,var(--c) 16%,transparent)}
.ws-tbl{width:100%;border-collapse:collapse;font-size:13.5px;background:#fff;border:1px solid #dfe3ea;border-radius:12px;overflow:hidden;margin-bottom:14px;border-spacing:0}
.ws-card .ws-tbl{border:0;border-radius:0;margin-bottom:0}
.ws-tbl th{text-align:left;font-size:11.5px;color:#5d6878;font-weight:700;padding:9px 12px;background:#f6f7f9;border-bottom:1px solid #dfe3ea;white-space:nowrap}
.ws-tbl td{padding:9px 12px;border-bottom:1px solid #edf0f3;vertical-align:top}.ws-tbl tr:last-child td{border-bottom:0}
.ws-tbl td small{display:block;color:#5d6878;font-size:12px}.ws-tbl .num{text-align:right;white-space:nowrap}
.ws-tbl td.num .wbtn{margin-left:4px}.ws-tbl tr.hl td{background:#fff8e2}
.ws-tbl tbody tr:hover td{background:#fafbfc}.ws-tbl tr.hl:hover td{background:#fff3cf}
.ws .bad{color:#b93a32}.ws .good{color:#1c7c4a}
.ws-ul{margin:0;padding-left:20px}.ws-ul li{margin:3px 0}
.ws-list{list-style:none;margin:0;padding:0}.ws-list li{padding:6px 0;border-bottom:1px solid #edf0f3}.ws-list li:last-child{border:0}.ws-list small{display:block;color:#5d6878;font-size:12px}
.ws-feed{list-style:none;margin:0;padding:0}.ws-feed li{display:grid;grid-template-columns:58px 1fr;gap:10px;padding:6px 0;border-bottom:1px solid #edf0f3;font-size:13px}.ws-feed li:last-child{border:0}.ws-feed time{color:#5d6878;font-size:12px}
.ws-unk{color:#8a94a3;font-style:italic;font-weight:400}
.ws-why{display:block;color:#8a5a00;font-size:12.5px;max-width:34ch}
.ws-404{text-align:center;padding:70px 20px}.ws-404>svg{width:64px;height:64px;color:#9aa5b5;stroke-width:1.3}.ws-404 h1{margin:14px 0 6px}.ws-404 .ws-acts{justify-content:center}
.ws-none{--c:#135a86;--c2:#2aa7c9}

/* ---------- Lantern ---------- */
.ws-lantern{background:radial-gradient(900px 380px at 50% -80px,#fde9bf 0,#f8f4ea 60%,#f6f3ea 100%)}
.ws-lantern .ws-b{max-width:980px}
.ln-home{display:flex;flex-direction:column;align-items:center;gap:6px;padding:34px 0 30px}
.ln-logo{display:inline-flex;align-items:center;gap:10px;font:700 46px/1 var(--serif);letter-spacing:-.02em;color:#3a2a10}
.ln-logo svg{width:44px;height:44px;color:#d98a1f;stroke-width:1.6}
.ln-logo.sm{font-size:24px}.ln-logo.sm svg{width:24px;height:24px}
.ln-tag{color:#7a6a4c;margin:0 0 12px!important}
.ln-home .ws-q{width:min(620px,100%);flex:none}
.ws-lantern .ws-q input{height:46px;border-radius:23px;padding:0 20px;font-size:15px;border-color:#e3d6b8;box-shadow:0 4px 16px rgba(120,80,0,.08)}
.ws-lantern .ws-q .wbtn{border-radius:23px;min-height:46px;padding:0 22px}
.ln-top{display:flex;align-items:center;gap:20px;margin-bottom:8px}.ln-top .ws-q{max-width:560px}.ln-top .wl:hover{text-decoration:none}
.ln-count{color:#7a6a4c;font-size:12.5px;min-height:18px}
.ln-res{list-style:none;margin:0;padding:0;max-width:720px}.ln-res li{margin-bottom:6px}
.ln-res .wl{display:flex;flex-direction:column;width:100%;padding:10px 14px;border-radius:12px;color:#1a2433;font-weight:400}
.ln-res .wl:hover{background:rgba(255,255,255,.8);text-decoration:none}
.ln-res small{color:#1c7c4a;font-size:12px}.ln-res b{font-size:16.5px;color:#1d4fa3;font-weight:650}.ln-res span{color:#4a5564;font-size:13.5px}
.ln-cat{margin-bottom:20px}.ln-cat h2{font:700 12px/1 "Public Sans",sans-serif;text-transform:uppercase;letter-spacing:.08em;color:#8a7a5c;margin-bottom:10px}
.ln-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px}
.wl.ln-site{display:flex;gap:12px;align-items:flex-start;padding:13px 14px;background:rgba(255,255,255,.82);border:1px solid #eadfc6;border-radius:14px;color:#1a2433;font-weight:400;transition:transform .12s,box-shadow .12s}
.wl.ln-site:hover{text-decoration:none;transform:translateY(-2px);box-shadow:0 8px 20px rgba(90,60,0,.12);background:#fff}
.ln-site span{display:flex;flex-direction:column;min-width:0}.ln-site b{font-size:14.5px}.ln-site small{color:#1c7c4a;font-size:11.5px}.ln-site em{font-style:normal;color:#5d6878;font-size:12.5px;line-height:1.4;margin-top:3px}

/* ---------- gateway ---------- */
.gw-steps{list-style:none;display:grid;grid-template-columns:repeat(4,1fr);margin:16px 0;padding:0;counter-reset:s}
.gw-steps li{position:relative;padding:26px 8px 0 0;font-size:13px;counter-increment:s}
.gw-steps li::before{content:"";position:absolute;left:0;right:0;top:9px;height:3px;background:#dfe3ea}
.gw-steps li::after{content:counter(s);position:absolute;left:0;top:0;width:20px;height:20px;border-radius:50%;background:#fff;border:2px solid #c3cad5;font:700 11px/17px "Public Sans",sans-serif;text-align:center;color:#5d6878;box-sizing:border-box}
.gw-steps li.done::before{background:var(--c)}.gw-steps li.done::after{background:var(--c);border-color:var(--c);color:#fff}
.gw-steps li.now::after{border-color:var(--c2);background:var(--c2);color:#1a2433;box-shadow:0 0 0 4px color-mix(in srgb,var(--c2) 30%,transparent)}
.gw-steps b{display:block}.gw-steps small{color:#5d6878;font-size:12px}
.gw-lc{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px}.gw-lc li{background:#f1f3f6;border-radius:8px;padding:3px 10px;font-size:12.5px}
.gw-elig{margin-top:14px;padding:10px 12px;border-radius:10px;display:flex;flex-direction:column;font-size:13px}
.gw-elig.ok{background:#dff3e6;color:#16613a}.gw-elig.no{background:#fdf0d2;color:#7a5000}.gw-elig small{font-size:12px}

/* ---------- registry ---------- */
.rg-card{display:grid;grid-template-columns:180px 1fr;gap:20px;align-items:center;border-left:6px solid #1c7c4a}
.rg-card.warn{border-left-color:#d9a21f}.rg-card.bad{border-left-color:#c8453a}
.rg-st b{display:block;font-size:26px;font-weight:750;color:#1c7c4a}.rg-card.warn .rg-st b{color:#a66a00}.rg-card.bad .rg-st b{color:#b93a32}.rg-st small{color:#5d6878}
.rg-card .ws-kv dd{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12.5px}

/* ---------- agencies ---------- */
.ag-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}
.wl.ag-tile{display:flex;gap:12px;background:#fff;border:1px solid #dfe3ea;border-radius:12px;padding:14px;color:#1a2433;font-weight:400}
.wl.ag-tile:hover{text-decoration:none;border-color:#8793a5}
.ag-sw{width:6px;border-radius:3px;background:var(--ac);flex:none;align-self:stretch}
.ag-tile span{display:flex;flex-direction:column}.ag-tile small{color:#5d6878;font-size:12px}.ag-tile em{font-style:normal;font-size:12px;color:#1c7c4a;margin-top:4px}.ag-tile em.none{color:#8a94a3}
.ag-head{border-left:6px solid var(--ac);padding-left:14px;margin-bottom:16px}
.ag-top{display:flex;justify-content:space-between;gap:16px;align-items:flex-start}
.ag-rel{display:grid;grid-template-columns:auto auto;gap:0 10px;align-items:baseline;min-width:150px;text-align:right}.ag-rel small{color:#5d6878;font-size:12px}.ag-rel b{font-size:20px}.ag-rel .ws-bar{grid-column:1/-1}
.ag-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:6px 28px}.ag-cols .ws-kv dd{text-align:left}

/* ---------- certification office ---------- */
.cf-cred,.cf-cert{display:flex;justify-content:space-between;gap:18px;align-items:center}
.cf-act{display:flex;flex-direction:column;align-items:flex-end;gap:6px;flex:none;text-align:right;max-width:240px}
.cf-cred.held,.cf-cert.has{border-left:5px solid #1c7c4a}.cf-cred.pending{border-left:5px solid #d9a21f}
.cf-size .ws-bar{height:9px;margin-top:8px}.cf-size.ok{border-left:5px solid #1c7c4a}.cf-size.bad{border-left:5px solid #c8453a}

/* ---------- StateBid ---------- */
.sb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:14px;align-items:start}.sb-grid .ws-card{margin:0}
.sb-st header{display:flex;align-items:center;gap:12px;margin-bottom:10px}.sb-st header div{flex:1;min-width:0}.sb-st header h2{margin:0}.sb-st header small{color:#5d6878;font-size:12px}
.sb-ab{width:42px;height:42px;border-radius:10px;background:var(--c);color:#fff;display:grid;place-items:center;font:800 14px "Public Sans",sans-serif;font-style:normal;flex:none}
.sb-cert{margin-top:10px;padding:10px 12px;border-radius:10px;background:#f1f7f8;display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center}.sb-cert small{grid-column:1;color:#5d6878;font-size:12px}.sb-cert .ws-chip,.sb-cert .wbtn{grid-column:2;grid-row:1/3}

/* ---------- The Beltway Ledger ---------- */
.ws-beltwayledger{background:#fbfaf6}.ws-beltwayledger .ws-h{border-bottom:3px double #1a1a1a;background:#fbfaf6}.ws-beltwayledger .ws-f{background:#f3f1ea}
.bl-mast{text-align:center;border-bottom:1px solid #1a1a1a;padding-bottom:14px;margin-bottom:18px}
.bl-mast h1{font:800 44px/1.05 var(--serif);letter-spacing:-.02em;margin:4px 0}.bl-mast small{color:#6b655a;font-size:12px;text-transform:uppercase;letter-spacing:.08em}
.bl-lead{border-bottom:1px solid #d8d3c6;padding-bottom:14px;margin-bottom:16px}.bl-lead h2{font:700 30px/1.15 var(--serif);margin-bottom:8px}.bl-lead p{font:17px/1.55 var(--serif);color:#2a2a2a;max-width:68ch}
.bl-cols{columns:3 230px;column-gap:26px;column-rule:1px solid #d8d3c6}
.bl-st{break-inside:avoid;margin-bottom:16px;padding-bottom:14px;border-bottom:1px solid #e6e2d6}.bl-st h3{font:700 17px/1.25 var(--serif);text-transform:none;letter-spacing:0;color:#1a1a1a;margin:0 0 5px}.bl-st p{font:14.5px/1.5 var(--serif);color:#333}
.bl-lead.you h2,.bl-st.you h3{color:#8a1c1c}
.bl-foot{text-align:center;margin-top:16px!important;font-size:13px}
.bl-arch{list-style:none;margin:0;padding:0}.bl-arch li{border-bottom:1px solid #d8d3c6}.bl-arch .wl{display:flex;flex-direction:column;padding:12px 4px;width:100%;color:#1a1a1a}.bl-arch small{color:#6b655a;font-size:12px}.bl-arch b{font:700 18px var(--serif)}

/* ---------- Rolodeck ---------- */
.rd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:12px}.rd-grid .ws-card{margin:0}
.rd-card{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;align-items:start}
.rd-card .oav.lg{width:48px;height:48px;font-size:16px}
.rd-who{display:flex;flex-direction:column;min-width:0}.rd-who>b,.rd-who .wl b{font-size:15.5px}.rd-who small{color:#5d6878;font-size:12.5px}
.rd-rel{display:flex;flex-direction:column;gap:4px;margin-top:8px}.rd-rel em{font-style:normal;font-size:12px;color:#5d6878}
.rd-act{grid-column:2;display:flex;flex-direction:column;gap:4px;align-items:flex-start}
.rd-card.locked{background:#f8f9fb;border-style:dashed}.rd-card.locked .oav{filter:grayscale(1);opacity:.55}.rd-card.locked em{margin-top:6px;font-size:12.5px}

/* ---------- bank ---------- */
.bk-accts{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:14px}.bk-accts .ws-card{margin:0}
.bk-a{display:flex;flex-direction:column;border-top:4px solid var(--c2)}.bk-a small{color:#5d6878;font-size:12px;font-weight:600}.bk-a b{font-size:24px;font-weight:750;letter-spacing:-.01em;margin:2px 0}.bk-a span{font-size:12.5px;color:#5d6878}.bk-a .ws-bar{margin-top:8px}

/* ---------- Doorstep ---------- */
.ds-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:14px;margin-bottom:14px}
.ds-home{padding:0;overflow:hidden;margin:0;display:flex;flex-direction:column}.ds-home.cur{box-shadow:0 0 0 2px #1c7c4a}
.ds-pic{height:120px;position:relative;background:linear-gradient(180deg,#9cc4e8,#e6d2bd)}
.ds-pic i{position:absolute;inset:0;background:${HOUSE} center bottom/auto 92% no-repeat}
.ds-pic .ws-chip{position:absolute;left:10px;top:10px}
.ds-pic.p1{background:linear-gradient(180deg,#b8c2cc,#d9d4cc)}.ds-pic.p2{background:linear-gradient(180deg,#a5c3df,#dfd5c6)}.ds-pic.p3{background:linear-gradient(180deg,#8fbbe6,#f0d5b5)}.ds-pic.p4{background:linear-gradient(180deg,#6f9fd8,#f3c79a)}.ds-pic.p5{background:linear-gradient(180deg,#39558f,#f0a878)}
.ds-in{padding:14px 16px 16px;display:flex;flex-direction:column;flex:1}.ds-in h2{margin:0}.ds-in small{color:#5d6878;font-size:12px}.ds-in p{margin:8px 0;font-size:13.5px;flex:1}
.ds-price{display:flex;flex-direction:column;font-size:13px;color:#4a5564}.ds-price b{color:#1a2433;font-size:16px}

/* ---------- Beltway Motors ---------- */
.ws-beltwaymotors{background:#eeeeec}
.bm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px;margin-bottom:14px}.bm-grid .ws-card{margin:0;display:flex;flex-direction:column;gap:6px}
.bm-pic{height:104px;border-radius:9px;background:linear-gradient(180deg,#f4f4f2 0,#f4f4f2 68%,#d9d9d5 68%,#e6e6e2 100%);position:relative;margin-bottom:6px}
.bm-pic i{position:absolute;inset:10px 16px 8px;background:var(--col,#2f4a6b);-webkit-mask:${CAR(CARS.sedan)} center/contain no-repeat;mask:${CAR(CARS.sedan)} center/contain no-repeat}
${Object.entries(CARS).map(([k, d], i) => `.bm-pic.k-${k} i{-webkit-mask-image:${CAR(d)};mask-image:${CAR(d)};--col:${['#2f5d50', '#2f4a6b', '#8a9099', '#a33b32', '#d9d6cf', '#c9a23a', '#1d1f23'][i]}}`).join('\n')}
.bm-car h2{margin:0}.bm-car>small{color:#5d6878}.bm-price{font-size:21px;font-weight:750}.bm-car .ws-chip{align-self:flex-start;margin-top:6px}

/* ---------- Brightpath ---------- */
.bp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px;margin-bottom:14px}.bp-grid .ws-card{margin:0;display:flex;flex-direction:column;border-top:4px solid var(--c2)}
.bp-c small{color:#5d6878;font-size:12px;margin-bottom:6px}.bp-c p{margin:10px 0 0;font-size:13.5px;flex:1}.bp-c .wbtn{white-space:normal;text-align:left}

/* ---------- The Breakroom ---------- */
.ws-breakroom{background:#f2f2f0}
.br-list{list-style:none;margin:0;padding:0;background:#fff;border:1px solid #dfe3ea;border-radius:12px;overflow:hidden}
.br-list li{border-bottom:1px solid #edf0f3}.br-list li:last-child{border:0}
.br-list .wl{display:flex;gap:14px;align-items:center;width:100%;padding:12px 16px;color:#1a2433;font-weight:400}.br-list .wl:hover{background:#fafaf8;text-decoration:none}
.br-hot{flex:none;width:46px;text-align:center;font-weight:800;color:#e0552f;font-size:15px;position:relative;padding-top:12px}
.br-hot::before{content:"";position:absolute;left:50%;top:0;margin-left:-6px;border:6px solid transparent;border-bottom-color:#ff7a59;border-top:0}
.br-list span span,.br-list .wl>span:last-child{display:flex;flex-direction:column}.br-list b{font-size:15px;font-weight:650}.br-list small{color:#5d6878;font-size:12px}
.br-t{margin-bottom:16px!important}
.br-post{background:#fff;border:1px solid #dfe3ea;border-radius:12px;padding:12px 16px;margin-bottom:8px}
.br-post header{display:flex;align-items:center;gap:9px;margin-bottom:6px}.br-post header b{font-size:13px;font-family:ui-monospace,Menlo,Consolas,monospace}.br-post header small{color:#8a94a3;font-size:12px}
.br-post .oav{border-radius:8px}
.br-lock{margin-top:14px!important;text-align:center}

/* ---------- Forkful ---------- */
.ws-forkful{background:#fff8f5}
.fk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px;margin-bottom:14px}.fk-grid .ws-card{margin:0;display:flex;flex-direction:column;gap:6px;border-color:#f3dcd4}
.fk-pic{height:104px;border-radius:10px;background:#ffe9e2;position:relative;overflow:hidden;margin-bottom:4px}
.fk-pic i{position:absolute;left:50%;top:50%;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:50%;background:radial-gradient(circle,var(--f1) 0 34%,var(--f2) 35% 52%,#fff 53% 66%,#e9e1dc 67% 70%,transparent 71%);box-shadow:0 6px 12px rgba(120,40,20,.14)}
.fk-pic.f-wrap{--f1:#e7c98f;--f2:#8fbf6a}.fk-pic.f-bowl{--f1:#f0b35a;--f2:#7fae5c;background:#eef5e4}.fk-pic.f-pho{--f1:#f3e3bf;--f2:#c98a4a;background:#fdf1dc}.fk-pic.f-cap{--f1:#b9b2a6;--f2:#d8d2c6;background:#efedea}
.fk-item h2{margin:0;font-size:15.5px}.fk-item p{font-size:13px;color:#5d6878;flex:1}
.fk-row{display:flex;justify-content:space-between;align-items:flex-end;margin:4px 0 8px}.fk-row span{display:flex;flex-direction:column}.fk-row b{font-size:19px}.fk-row small{color:#5d6878;font-size:11.5px}.fk-row em{font-style:normal;font-weight:700;color:#1c7c4a;background:#dff3e6;border-radius:20px;padding:2px 10px;font-size:12.5px}
.fk-item .wbtn{justify-content:center}

/* ---------- Depot (web landing) ---------- */
.dp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px}
.dp-app{display:flex;gap:12px;text-align:left;cursor:pointer;margin:0;color:#1a2433;align-items:flex-start}.dp-app:hover{border-color:#8793a5}
.dp-app span{display:flex;flex-direction:column;min-width:0}.dp-app small{color:#5d6878;font-size:12px}.dp-app em{font-style:normal;font-size:12.5px;color:#4a5564;margin-top:4px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.dp-one{display:flex;gap:16px;align-items:flex-start}.dp-one .otile{--ts0:64px}.dp-one small{color:#5d6878}.dp-one p{margin-top:10px}
.ws .otile svg{stroke:#fff}
`;
