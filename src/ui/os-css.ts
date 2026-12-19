// GovOS styles. Injected once by os.ts so the desktop build (index.html + game.js) carries them.
const svg = (s: string) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
const waves = (stroke: string, op: number, n: number, amp: number) => Array.from({ length: n }, (_, i) => {
  const y = 420 + i * 34, a = amp + i * 6;
  return `<path d="M-50 ${y} C 300 ${y - a}, 600 ${y + a * 1.4}, 900 ${y - a * .3} S 1400 ${y - a * 1.6}, 1700 ${y + a * .4}" fill="none" stroke="${stroke}" stroke-opacity="${(op * (1 - i / (n + 2))).toFixed(3)}" stroke-width="1.2"/>`;
}).join('');
const WALL = {
  dusk: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0a1830"/><stop offset=".55" stop-color="#14305a"/><stop offset="1" stop-color="#1d3f6e"/></linearGradient><radialGradient id="r" cx=".78" cy=".82" r=".55"><stop offset="0" stop-color="#e2b955" stop-opacity=".42"/><stop offset=".5" stop-color="#c9a23a" stop-opacity=".1"/><stop offset="1" stop-color="#c9a23a" stop-opacity="0"/></radialGradient><radialGradient id="r2" cx=".12" cy=".1" r=".5"><stop offset="0" stop-color="#3f6db0" stop-opacity=".35"/><stop offset="1" stop-color="#3f6db0" stop-opacity="0"/></radialGradient></defs><rect width="1600" height="1000" fill="url(#g)"/><rect width="1600" height="1000" fill="url(#r2)"/><rect width="1600" height="1000" fill="url(#r)"/>${waves('#e7c46a', .38, 14, 70)}</svg>`),
  tide: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06303b"/><stop offset=".6" stop-color="#0b4f5f"/><stop offset="1" stop-color="#137a7f"/></linearGradient><radialGradient id="r" cx=".3" cy=".95" r=".6"><stop offset="0" stop-color="#7fe0d6" stop-opacity=".35"/><stop offset="1" stop-color="#7fe0d6" stop-opacity="0"/></radialGradient></defs><rect width="1600" height="1000" fill="url(#g)"/><rect width="1600" height="1000" fill="url(#r)"/>${waves('#9ff0e6', .3, 16, 50)}</svg>`),
  slate: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1c2029"/><stop offset="1" stop-color="#2f3644"/></linearGradient><pattern id="p" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="#fff" fill-opacity=".07"/></pattern><radialGradient id="r" cx=".7" cy=".3" r=".6"><stop offset="0" stop-color="#8aa3c7" stop-opacity=".18"/><stop offset="1" stop-color="#8aa3c7" stop-opacity="0"/></radialGradient></defs><rect width="1600" height="1000" fill="url(#g)"/><rect width="1600" height="1000" fill="url(#p)"/><rect width="1600" height="1000" fill="url(#r)"/></svg>`),
  dawn: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfd3ee"/><stop offset=".55" stop-color="#ead9cc"/><stop offset="1" stop-color="#f4c79b"/></linearGradient><radialGradient id="r" cx=".5" cy="1.05" r=".55"><stop offset="0" stop-color="#ffd79a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd79a" stop-opacity="0"/></radialGradient></defs><rect width="1600" height="1000" fill="url(#g)"/><rect width="1600" height="1000" fill="url(#r)"/>${waves('#7b5a3a', .22, 12, 60)}</svg>`),
  ledger: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs><pattern id="p" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#13284a" stroke-opacity=".07"/></pattern></defs><rect width="1600" height="1000" fill="#f2efe6"/><rect width="1600" height="1000" fill="url(#p)"/><rect y="760" width="1600" height="240" fill="#13284a"/><rect y="752" width="1600" height="8" fill="#c9a23a"/></svg>`),
};

export const OS_CSS = `
#s-game > #os{grid-row:2;grid-column:1;min-height:0}
#s-game:not([data-gos]) #os,#s-game[data-phone] #os,#s-game[data-mode=world] #os{display:none}
#s-game[data-gos]:not([data-phone]) .desk{display:none}
.os{--os-acc:var(--blue);--os-glass:rgba(10,20,40,.58);--os-wb:light-dark(#ffffff,#141f31);--os-tb:light-dark(#f3f5f8,#1a2639);--os-side:light-dark(#f4f6f9,#121c2d);--os-bd:light-dark(rgba(16,32,64,.13),rgba(255,255,255,.09));--os-hov:light-dark(rgba(19,40,74,.06),rgba(255,255,255,.06));--os-sel:light-dark(#e2e9f5,#22324e);--os-mut:var(--mut);
  position:relative;display:grid;grid-template-rows:30px minmax(0,1fr);overflow:hidden;border-radius:12px 12px 0 0;background:#0b1830;color:var(--ink);font-size:14px;isolation:isolate}
:where(.os) button{font:inherit;color:inherit}
.os svg{fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.osp{flex:1}
.os-bg{position:absolute;inset:0;z-index:0;background-size:cover;background-position:center}
.os[data-wall=dusk] .os-bg,.os-wall.w-dusk{background-image:${WALL.dusk}}
.os[data-wall=tide] .os-bg,.os-wall.w-tide{background-image:${WALL.tide}}
.os[data-wall=slate] .os-bg,.os-wall.w-slate{background-image:${WALL.slate}}
.os[data-wall=dawn] .os-bg,.os-wall.w-dawn{background-image:${WALL.dawn}}
.os[data-wall=ledger] .os-bg,.os-wall.w-ledger{background-image:${WALL.ledger}}
.os-wall{display:block;background-size:cover;background-position:center}

/* top bar */
.os-bar{position:relative;z-index:30;display:flex;align-items:center;gap:6px;padding:0 8px 0 6px;background:rgba(7,15,30,.86);color:#eef2f8;font-size:12.5px;font-weight:600;border-bottom:1px solid rgba(255,255,255,.06)}
.os-logo{display:flex;align-items:center;gap:7px;border:0;background:none;padding:3px 9px 3px 5px;border-radius:7px;cursor:pointer;color:#fff;letter-spacing:.02em}
.os-logo b{font-weight:800;font-size:12.5px}.os-logo:hover,.os-logo:focus-visible{background:rgba(255,255,255,.1)}
.os-seal{display:inline-grid;width:20px;height:20px;flex:none}.os-seal svg{width:100%;height:100%;stroke:none}.os-seal.sm{width:22px;height:22px}.os-seal.big{width:64px;height:64px}
.os-cur{font-weight:700;padding-left:4px;color:#fff;opacity:.92}
.os-tray{display:flex;align-items:center;gap:2px}
.os-ti{position:relative;display:flex;align-items:center;gap:5px;border:0;background:none;height:24px;padding:0 8px;border-radius:7px;cursor:pointer;color:#e6ecf5}
.os-ti svg{width:16px;height:16px}.os-ti:hover,.os-ti.on,.os-ti:focus-visible{background:rgba(255,255,255,.12)}
.os-ti small{font-size:11.5px;font-weight:600;opacity:.9}
.os-tb{position:absolute;top:0;right:1px;min-width:15px;height:15px;padding:0 4px;border-radius:8px;background:#e5484d;color:#fff;font:700 9.5px/15px "Public Sans",sans-serif;font-style:normal;text-align:center}
.os-bat{display:inline-block;width:22px;height:11px;border:1.5px solid currentColor;border-radius:3px;padding:1px;position:relative;opacity:.95}
.os-bat::after{content:"";position:absolute;right:-4px;top:2.5px;width:2px;height:4px;border-radius:0 1px 1px 0;background:currentColor}
.os-bat i{display:block;height:100%;border-radius:1px;background:currentColor;max-width:100%}
.os-stat.low .os-bat i{background:#ff6b6b}
.os-clock{display:flex;align-items:baseline;gap:7px;border:0;background:none;padding:0 9px;height:24px;border-radius:7px;cursor:pointer;color:#fff}
.os-clock:hover{background:rgba(255,255,255,.12)}.os-clock b{font-weight:700;font-size:12.5px}.os-clock small{font-size:11.5px;opacity:.75;font-weight:600}

/* desktop */
.os-area{position:relative;min-height:0;overflow:hidden}
.os-icons{position:absolute;z-index:1;left:14px;top:14px;display:grid;grid-auto-flow:row;grid-template-rows:repeat(auto-fill,96px);gap:4px;max-height:calc(100% - 100px)}
.os-icons[hidden]{display:none}
.os-di{width:92px;display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px 4px 6px;border:1px solid transparent;background:none;border-radius:10px;cursor:default;color:#fff}
.os-di span:last-child{font-size:12px;font-weight:600;line-height:1.25;text-align:center;text-shadow:0 1px 3px rgba(0,0,0,.65);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.os-dii{width:46px;height:40px;display:grid;place-items:center;border-radius:9px;background:linear-gradient(170deg,color-mix(in srgb,var(--c) 70%,#fff),var(--c));box-shadow:0 6px 14px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.35)}
.os-dii svg{width:24px;height:24px;stroke:#fff;stroke-width:1.6}
.os-di:hover{background:rgba(255,255,255,.08)}.os-di.on,.os-di:focus-visible{background:rgba(120,160,230,.25);border-color:rgba(160,190,240,.45);outline:none}
.os[data-wall=dawn] .os-di,.os[data-wall=ledger] .os-di{color:#13284a}.os[data-wall=dawn] .os-di span:last-child,.os[data-wall=ledger] .os-di span:last-child{text-shadow:0 1px 2px rgba(255,255,255,.7)}

/* dock */
.os-shelf{position:absolute;z-index:20000;left:0;right:0;bottom:8px;display:flex;justify-content:center;pointer-events:none}
.os-shelfin{--ts:42px;pointer-events:auto;display:flex;align-items:flex-end;gap:6px;padding:7px 9px;border-radius:18px;background:rgba(14,26,48,.62);backdrop-filter:blur(18px) saturate(1.4);-webkit-backdrop-filter:blur(18px) saturate(1.4);border:1px solid rgba(255,255,255,.14);box-shadow:0 18px 40px -12px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.08);max-width:calc(100% - 16px);overflow-x:auto;scrollbar-width:none}
.os-shelfin.sz-s{--ts:34px;padding:6px 8px}.os-shelfin.sz-l{--ts:52px}
.os-sep{width:1px;align-self:stretch;margin:4px 3px;background:rgba(255,255,255,.18)}
.os-dk{position:relative;border:0;background:none;padding:0 0 6px;cursor:pointer;border-radius:12px;transition:transform .16s cubic-bezier(.3,1.4,.5,1)}
.os-dk:hover,.os-dk:focus-visible{transform:translateY(-4px)}.os-dk:focus-visible{outline:none}.os-dk:focus-visible .otile{box-shadow:0 0 0 2px var(--gold),0 4px 10px rgba(0,0,0,.3)}
.os-dkl{position:fixed;opacity:0;pointer-events:none}
.os-dk:hover .os-dkl,.os-dk:focus-visible .os-dkl{position:absolute;opacity:1;bottom:calc(100% + 8px);left:50%;transform:translateX(-50%);white-space:nowrap;background:rgba(10,18,34,.92);color:#fff;font-size:12px;font-weight:600;padding:4px 9px;border-radius:7px;box-shadow:0 6px 16px rgba(0,0,0,.35)}
.os-run{position:absolute;left:50%;bottom:0;width:4px;height:4px;margin-left:-2px;border-radius:50%;background:rgba(255,255,255,.75);opacity:0}
.os-dk.run .os-run{opacity:1}.os-dk.on .os-run{background:var(--gold);width:14px;margin-left:-7px;border-radius:2px}
.os-badge{position:absolute;top:-5px;right:-6px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#5b6b82;color:#fff;font:700 10.5px/18px "Public Sans",sans-serif;text-align:center;box-shadow:0 0 0 2px rgba(14,26,48,.9)}
.os-badge.hot{background:#e5484d}
.otile.cal+.os-badge{top:auto;bottom:-4px}
.otile{--ts0:var(--ts,42px);width:var(--ts0);height:var(--ts0);border-radius:calc(var(--ts0) * .27);display:grid;place-items:center;background:linear-gradient(155deg,var(--a),var(--b));box-shadow:inset 0 1px 0 rgba(255,255,255,.28),inset 0 -1px 0 rgba(0,0,0,.12),0 3px 8px rgba(0,0,0,.25);flex:none;position:relative;overflow:hidden}
.otile::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.18),rgba(255,255,255,0) 45%);pointer-events:none}
.otile svg{width:58%;height:58%;stroke:#fff;stroke-width:1.75}
.otile.xs{--ts0:20px;border-radius:6px;box-shadow:inset 0 1px 0 rgba(255,255,255,.25)}
.otile.lb{background:linear-gradient(155deg,#33476a,#1b2a44)}.otile.lb svg{stroke-width:3;width:52%;height:52%}
.otile.cal{background:#fff;grid-template-rows:31% 1fr;place-items:stretch;color:#16202d}
.otile.cal i{background:#e5484d;color:#fff;font:800 calc(var(--ts0) * .2)/1 "Public Sans",sans-serif;font-style:normal;display:grid;place-items:center;text-transform:uppercase;letter-spacing:.04em}
.otile.cal b{display:grid;place-items:center;font:700 calc(var(--ts0) * .46)/1 "Public Sans",sans-serif;letter-spacing:-.02em}
.otile.cal.xs i{font-size:5px}.otile.cal.xs b{font-size:10px}

/* windows */
.os-wins{position:absolute;inset:0;z-index:2}
.osw{position:absolute;display:flex;flex-direction:column;min-width:0;background:var(--os-wb);border-radius:12px;border:1px solid var(--os-bd);box-shadow:0 22px 50px -14px rgba(3,10,25,.55),0 2px 8px rgba(3,10,25,.18);overflow:hidden;contain:layout paint}
.osw.on{box-shadow:0 30px 70px -14px rgba(3,10,25,.62),0 4px 14px rgba(3,10,25,.22),0 0 0 1px light-dark(rgba(16,32,64,.06),rgba(255,255,255,.05))}
.osw.max{border-radius:0;border-width:0 0 1px}
.osw[hidden]{display:none}
.osw.opening{animation:oswIn .2s cubic-bezier(.2,.9,.3,1)}.osw.closing{animation:oswOut .14s ease-in forwards}.osw.minimizing{animation:oswMin .16s ease-in forwards}
@keyframes oswIn{from{opacity:0;transform:scale(.96) translateY(8px)}}@keyframes oswOut{to{opacity:0;transform:scale(.97)}}@keyframes oswMin{to{opacity:0;transform:scale(.85) translateY(60px)}}
.osw.drag{user-select:none}body.os-dragging,body.os-dragging *{cursor:grabbing!important;user-select:none}
.osw-tb{flex:none;display:flex;align-items:center;gap:8px;height:38px;padding:0 6px 0 12px;background:var(--os-tb);border-bottom:1px solid var(--os-bd);cursor:default;user-select:none}
.osw-t{font-size:13.5px;font-weight:700;white-space:nowrap}.osw-st{font-size:12.5px;color:var(--os-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.osw:not(.on) .osw-tb{color:var(--os-mut)}.osw:not(.on) .osw-ic{filter:grayscale(.6);opacity:.75}
.osw-ic{display:flex}
.osw-ctl{display:flex;gap:2px;flex:none}
.osw-ctl button{width:30px;height:26px;border:0;background:none;border-radius:7px;display:grid;place-items:center;cursor:pointer;color:var(--os-mut)}
.osw-ctl button svg{width:15px;height:15px;stroke-width:1.8}
.osw-ctl button:hover{background:var(--os-hov);color:var(--ink)}.osw-ctl button.x:hover{background:#e5484d;color:#fff}
.osw-tool{flex:none;display:flex;align-items:center;gap:6px;padding:6px 10px;border-bottom:1px solid var(--os-bd);background:var(--os-wb);min-height:44px;overflow-x:auto;scrollbar-width:thin}
.osw-tool[hidden],.osw-side[hidden],.osw-foot[hidden]{display:none}
.osw-cols{flex:1;min-height:0;display:flex}
.osw-side{flex:none;width:216px;overflow:auto;padding:10px 8px 14px;background:var(--os-side);border-right:1px solid var(--os-bd);scrollbar-width:thin}
.osw-main{flex:1;min-width:0;overflow:auto;background:var(--paper);padding:22px clamp(14px,2.4vw,30px) 40px;container-type:inline-size;outline:none;scrollbar-width:thin}
.osw-main.fill{padding:0;overflow:hidden;display:flex;flex-direction:column;background:var(--os-wb)}
.osw-main.fill>*{flex:1;min-height:0}
.osw-foot{flex:none;display:flex;align-items:center;gap:16px;min-height:28px;padding:0 12px;border-top:1px solid var(--os-bd);background:var(--os-tb);font-size:12px;color:var(--os-mut);overflow:hidden;white-space:nowrap}
.osw-foot b{color:var(--ink)}.osw-foot .bad,.osw-foot b.bad{color:var(--red)}.osw-foot b.good{color:var(--green)}.osw-foot b.mid{color:var(--amber)}
.osw-rz{position:absolute;z-index:5}.osw.max .osw-rz{display:none}
.osw-rz.n,.osw-rz.s{left:8px;right:8px;height:6px;cursor:ns-resize}.osw-rz.n{top:-3px}.osw-rz.s{bottom:-3px}
.osw-rz.e,.osw-rz.w{top:8px;bottom:8px;width:6px;cursor:ew-resize}.osw-rz.e{right:-3px}.osw-rz.w{left:-3px}
.osw-rz.ne,.osw-rz.nw,.osw-rz.se,.osw-rz.sw{width:14px;height:14px}.osw-rz.ne{top:-4px;right:-4px;cursor:nesw-resize}.osw-rz.sw{bottom:-4px;left:-4px;cursor:nesw-resize}.osw-rz.nw{top:-4px;left:-4px;cursor:nwse-resize}.osw-rz.se{bottom:-4px;right:-4px;cursor:nwse-resize}
.os-snap{position:absolute;z-index:19999;border-radius:12px;background:rgba(120,160,230,.18);border:2px solid rgba(160,190,240,.6);pointer-events:none;transition:all .12s}
.os-snap[hidden]{display:none}

/* desk views inside windows */
.osw-main .ph{margin-bottom:16px}.osw-main .ph h1{font-size:26px}.osw-main .ph p{font-size:14px}
.osw-main .card{border-color:var(--os-bd)}
.osw[data-app=books] .fin-tabs{display:none}
@container (max-width:760px){.osw-main .opp{grid-template-columns:minmax(0,1fr)}.osw-main .pipe{grid-template-columns:repeat(5,minmax(160px,1fr));overflow-x:auto}.osw-main .card.goals{grid-template-columns:1fr}.osw-main .cols{grid-template-columns:minmax(0,1fr)}}
@container (max-width:560px){.osw-main .me{grid-template-columns:minmax(0,1fr)}.osw-main .ph h1{font-size:22px}}

/* shared app parts */
.oside-h{margin:12px 8px 4px;font-size:11.5px;font-weight:700;color:var(--os-mut);letter-spacing:.02em}.oside-h:first-child{margin-top:2px}
.oside-e{margin:4px 10px 8px;font-size:12.5px;color:var(--os-mut)}
.oside-i{display:flex;align-items:center;gap:9px;width:100%;border:0;background:none;padding:6px 9px;border-radius:8px;text-align:left;font-size:13.5px;font-weight:500;cursor:pointer;min-height:32px;color:var(--ink)}
.oside-i>span.oside-t.oside-t:not(.oav){display:block}
.oside-i>svg{width:16px;height:16px;flex:none;opacity:.75}
.oside-i>span:not(.oav):not(.avw){flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;flex-direction:column}
.oside-i>span:not(.oav):not(.avw) small{font-size:11.5px;color:var(--os-mut);font-weight:400;overflow:hidden;text-overflow:ellipsis}
.oside-i:hover{background:var(--os-hov)}.oside-i.on{background:var(--os-sel);font-weight:650}.oside-i.on>svg{opacity:1;color:var(--os-acc)}
.oside-i.unread b,.oside-i.unread>span{font-weight:700}
.ocnt{margin-left:auto;font-size:11px;font-weight:700;background:light-dark(#e3e8ef,#26344c);color:var(--ink);border-radius:9px;padding:0 7px;line-height:18px}.ocnt.hot{background:#e5484d;color:#fff}
.odot{width:8px;height:8px;border-radius:50%;background:var(--c);flex:none;display:inline-block}
.oav{--h:210;width:30px;height:30px;flex:none;border-radius:50%;display:inline-grid;place-items:center;font:700 11.5px "Public Sans",sans-serif;color:#fff;background:linear-gradient(150deg,hsl(var(--h) 55% 55%),hsl(calc(var(--h) + 30) 55% 38%))}
.oav.sm{width:26px;height:26px;font-size:10.5px}.oav.lg{width:40px;height:40px;font-size:14px}.oav.bot{background:linear-gradient(150deg,#5b6878,#2b3442);border-radius:8px}
.obtn{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--os-bd);background:var(--os-wb);border-radius:8px;padding:5px 11px;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap;color:var(--ink)}
.obtn svg{width:15px;height:15px}.obtn:hover{background:var(--os-hov)}.obtn:disabled{opacity:.45;cursor:default}
.obtn.pri{background:var(--os-acc);border-color:var(--os-acc);color:#fff}.obtn.pri:hover{filter:brightness(1.08)}
.osrch{display:flex;align-items:center;gap:7px;background:light-dark(#edf0f4,#0f1828);border:1px solid transparent;border-radius:9px;padding:0 10px;height:32px;min-width:220px;max-width:360px;flex:1}
.osrch:focus-within{border-color:var(--os-acc);background:var(--os-wb)}.osrch svg{width:15px;height:15px;color:var(--os-mut);flex:none}
.osrch input{border:0;background:none;outline:none;font:inherit;font-size:13.5px;width:100%;color:var(--ink)}
.oempty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:40px 20px;color:var(--os-mut);text-align:center;height:100%;box-sizing:border-box}
.oempty svg{width:44px;height:44px;opacity:.35;stroke-width:1.3}.oempty p{margin:0;max-width:36ch}
.ocard{background:var(--card);border:1px solid var(--os-bd);border-radius:12px;padding:16px 18px;margin-bottom:14px}
.ocard h2{font:700 16px var(--serif);margin:0 0 10px}
.ohero{display:flex;justify-content:space-between;align-items:flex-end;gap:14px;flex-wrap:wrap;margin-bottom:16px}.ohero h1{font:700 26px/1.1 var(--serif);margin:0}.ohero p{margin:6px 0 0;color:var(--os-mut)}
.okpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px}
.okpi{background:var(--card);border:1px solid var(--os-bd);border-radius:12px;padding:12px 14px;display:flex;flex-direction:column}.okpi span{font-size:12px;color:var(--os-mut);font-weight:600}.okpi b{font:700 24px/1.25 var(--serif)}.okpi small{font-size:12px;color:var(--os-mut)}
.ocols2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:14px}.ocols2>.ocard{margin-bottom:14px}
.ofun{display:flex;flex-direction:column;gap:9px}.ofun-r{display:grid;grid-template-columns:110px 1fr 28px 64px;align-items:center;gap:10px;font-size:13px}.ofun-r b{text-align:right}.ofun-r small{color:var(--os-mut);text-align:right}
.ofun-b{height:12px;border-radius:6px;background:light-dark(#edf0f4,#0f1828);overflow:hidden}.ofun-b i{display:block;height:100%;border-radius:6px;background:linear-gradient(90deg,var(--teal),var(--os-acc))}
.otbl{width:100%;border-collapse:collapse;font-size:13px}.otbl th{text-align:left;font-size:11.5px;color:var(--os-mut);font-weight:700;padding:4px 6px;border-bottom:1px solid var(--os-bd)}.otbl td{padding:7px 6px;border-bottom:1px solid var(--os-bd)}.otbl td small{display:block;color:var(--os-mut);font-size:11.5px}.otbl .num{text-align:right;white-space:nowrap}.otbl tr[data-os]{cursor:pointer}.otbl tr[data-os]:hover td{background:var(--os-hov)}
.obar{display:inline-block;vertical-align:middle;width:60px;height:6px;border-radius:3px;background:light-dark(#e3e8ef,#26344c);margin-right:8px;overflow:hidden}.obar i{display:block;height:100%;background:var(--teal)}
.ofeed{list-style:none;margin:0;padding:0}.ofeed li{display:grid;grid-template-columns:64px 1fr;gap:10px;padding:6px 0;border-bottom:1px solid var(--os-bd);font-size:13px}.ofeed time{color:var(--os-mut);font-size:12px}.ofeed li.good span{color:var(--green)}.ofeed li.bad span{color:var(--red)}
.otag{font-style:normal;font-size:11px;font-weight:700;border-radius:6px;padding:1px 7px;background:light-dark(#edf0f4,#22314a);color:var(--os-mut);white-space:nowrap;justify-self:start}.otag.good{background:color-mix(in srgb,var(--green) 15%,transparent);color:var(--green)}.otag.mid{background:color-mix(in srgb,var(--amber) 16%,transparent);color:var(--amber)}.otag.bad{background:color-mix(in srgb,var(--red) 14%,transparent);color:var(--red)}
.olabel{font-style:normal;font-size:11px;font-weight:700;padding:1px 7px;border-radius:6px;color:var(--c);background:color-mix(in srgb,var(--c) 13%,transparent);margin-left:4px}
.oseg{display:inline-flex;background:light-dark(#e9edf2,#0f1828);border-radius:9px;padding:3px;gap:2px}.oseg button{border:0;background:none;border-radius:7px;padding:5px 12px;font-size:13px;font-weight:600;cursor:pointer;color:var(--os-mut)}.oseg button.on{background:var(--os-wb);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.15)}
.odl{display:grid;grid-template-columns:max-content 1fr;gap:4px 14px;font-size:13.5px;margin:8px 0}.odl dt{color:var(--os-mut);font-weight:600}.odl dd{margin:0}

/* Dispatch */
.ml{display:grid;grid-template-columns:minmax(260px,36%) minmax(0,1fr)}
.ml-list{overflow:auto;border-right:1px solid var(--os-bd);scrollbar-width:thin}
.ml-row{display:flex;gap:10px;width:100%;text-align:left;border:0;border-bottom:1px solid var(--os-bd);background:none;padding:11px 14px 11px 16px;cursor:pointer;position:relative}
.ml-row:hover{background:var(--os-hov)}.ml-row.on{background:var(--os-sel)}
.ml-row.unread::before{content:"";position:absolute;left:5px;top:22px;width:7px;height:7px;border-radius:50%;background:var(--os-acc)}
.ml-m{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.ml-top{display:flex;justify-content:space-between;gap:8px;font-size:13px}.ml-top b{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ml-top time{font-size:11.5px;color:var(--os-mut);flex:none}
.ml-row.unread .ml-top b,.ml-row.unread .ml-subj{font-weight:750}
.ml-subj{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ml-m small{font-size:12px;color:var(--os-mut);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.4}
.ml-read{overflow:auto;background:var(--os-wb);scrollbar-width:thin}
.ml-doc{max-width:720px;padding:20px 30px 40px}
.ml-acts{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:18px}
.ml-to{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:4px;margin:12px 0 16px}.ml-opts{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px;margin-bottom:14px}.ml-opt{display:flex;flex-direction:column;gap:3px;text-align:left;border:1px solid var(--os-bd);background:var(--card);border-radius:10px;padding:10px 12px;cursor:pointer;color:var(--ink);font:inherit}.ml-opt:hover:not(:disabled){border-color:var(--os-acc);background:var(--os-hov)}.ml-opt:disabled{opacity:.55;cursor:default}.ml-opt small{color:var(--os-mut);font-size:11.5px;line-height:1.35}
.ml-doc h1{font:700 22px/1.25 var(--serif);margin:0 0 14px}
.ml-from{display:flex;gap:12px;align-items:center;padding-bottom:14px;border-bottom:1px solid var(--os-bd);margin-bottom:16px}.ml-from small{display:block;color:var(--os-mut);font-size:12.5px}
.ml-body p{margin:0 0 12px;line-height:1.6;font-size:14.5px}

/* Relay */
.rl{display:flex;flex-direction:column;min-height:0}
.rl-h{display:flex;align-items:center;gap:10px;padding:10px 18px;border-bottom:1px solid var(--os-bd);flex:none}.rl-h small{display:block;color:var(--os-mut);font-size:12px}
.rl-hash{width:30px;height:30px;border-radius:8px;background:light-dark(#e9edf2,#22314a);display:grid;place-items:center;font-weight:800;color:var(--os-mut)}
.rl-conv{flex:1;overflow:auto;padding:14px 22px;display:flex;flex-direction:column;gap:6px;background:light-dark(#f7f8fa,#0f1828);scrollbar-width:thin}
.rl-stamp{align-self:center;font-size:11.5px;color:var(--os-mut);margin:10px 0 4px;font-weight:600}
.rl-b{max-width:72%;align-self:flex-start;display:flex;flex-direction:column}
.rl-b p{margin:0;padding:8px 13px;border-radius:16px 16px 16px 5px;background:light-dark(#e7eaf0,#24324a);font-size:14px;line-height:1.45}
.rl-b time{font-size:10.5px;color:var(--os-mut);margin:2px 6px}
.rl-b.me{align-self:flex-end;align-items:flex-end}.rl-b.me p{background:var(--os-acc);color:#fff;border-radius:16px 16px 5px 16px}
.rl-post{display:flex;gap:10px;padding:6px 0}.rl-post b{font-size:13.5px}.rl-post time{font-size:11px;color:var(--os-mut);margin-left:8px}.rl-post p{margin:2px 0 0;font-size:14px}
.rl-f{flex:none;padding:10px 16px 12px;border-top:1px solid var(--os-bd);background:var(--os-wb)}
.rl-replies{display:flex;gap:8px;flex-wrap:wrap}
.rl-chip{display:flex;flex-direction:column;align-items:flex-start;border:1px solid var(--os-bd);background:var(--os-wb);border-radius:12px;padding:7px 13px;font-size:13.5px;font-weight:650;cursor:pointer;text-align:left;max-width:320px}
.rl-chip small{font-weight:400;font-size:12px;color:var(--os-mut)}.rl-chip:hover{border-color:var(--os-acc);background:color-mix(in srgb,var(--os-acc) 7%,transparent)}.rl-chip:disabled{opacity:.55;cursor:default}
.rl-none{margin:0;font-size:13px;color:var(--os-mut)}
.oside-i.rlt{align-items:flex-start;padding:7px 9px}.oside-i.rlt .oav{margin-top:1px}.oside-i.rlt b{font-size:13px;font-weight:600}.oside-i.rlt .odot{margin-top:9px}

/* Bindery */
.bn{display:grid;grid-template-columns:minmax(0,1fr) 300px}
.bn-list{overflow:auto;padding:14px 16px 30px;scrollbar-width:thin}
.bn-path{display:flex;align-items:center;gap:6px;font-size:13px;color:var(--os-mut)}.bn-path svg{width:16px;height:16px}.bn-path b{color:var(--ink)}
.bn-what{margin:4px 0 12px}
.bn-hdr,.bn-row{display:grid;grid-template-columns:32px minmax(0,1fr) 70px 108px;gap:10px;align-items:center}
.bn-hdr{font-size:11.5px;font-weight:700;color:var(--os-mut);padding:0 10px 6px;border-bottom:1px solid var(--os-bd)}
.bn-row{width:100%;text-align:left;border:0;border-bottom:1px solid var(--os-bd);background:none;padding:8px 10px;cursor:pointer;border-radius:0}
.bn-row:hover{background:var(--os-hov)}.bn-row.on{background:var(--os-sel)}
.bn-row time{font-size:12px;color:var(--os-mut)}
.bn-n{min-width:0;display:flex;flex-direction:column}.bn-n b{font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bn-n small{font-size:12px;color:var(--os-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bn-ic{width:30px;height:34px;border-radius:5px;display:grid;place-items:center;background:light-dark(#eef1f6,#1e2b42);color:#5b6878}
.bn-ic svg{width:17px;height:17px}.bn-ic.k-doc{color:#4352c9;background:color-mix(in srgb,#6475ef 15%,transparent)}.bn-ic.k-sheet{color:#0f7a5a;background:color-mix(in srgb,#28b38a 16%,transparent)}.bn-ic.k-slides{color:#c4532b;background:color-mix(in srgb,#f08a5b 16%,transparent)}.bn-ic.k-pdf{color:#b3322a;background:color-mix(in srgb,#e5484d 12%,transparent)}
.bn-prev{border-left:1px solid var(--os-bd);overflow:auto;padding:18px;background:var(--os-side);font-size:13.5px;scrollbar-width:thin}
.bn-prev h2{font:700 17px/1.3 var(--serif);margin:0 0 8px}.bn-prev h3{font-size:13px;margin:14px 0 6px}.bn-prev p{margin:0 0 8px}
.bn-thumb{height:120px;border-radius:10px;display:grid;place-items:center;margin-bottom:14px;background:var(--os-wb);border:1px solid var(--os-bd);color:var(--os-mut)}.bn-thumb svg{width:42px;height:42px;stroke-width:1.3}
.bn-thumb.k-doc{color:#4352c9}.bn-thumb.k-sheet{color:#0f7a5a}.bn-thumb.k-slides{color:#c4532b}.bn-thumb.k-pdf{color:#b3322a}
.ocpars{display:flex;align-items:flex-end;gap:4px;height:70px;padding:6px;border-radius:8px;background:var(--os-wb);border:1px solid var(--os-bd)}.ocpars i{flex:1;border-radius:3px 3px 0 0;background:var(--os-acc)}.ocpars i.r5{background:var(--green)}.ocpars i.r2,.ocpars i.r1{background:var(--red)}
.oside-meter{margin:16px 8px 0;padding:10px;border-radius:10px;background:var(--os-wb);border:1px solid var(--os-bd);display:flex;flex-direction:column;gap:5px}.oside-meter small{font-size:11.5px;color:var(--os-mut)}.oside-meter .obar{width:100%;margin:0}

/* Quill */
.q-desk{overflow:auto;background:light-dark(#e6e9ee,#0b1220);scrollbar-width:thin}
.q-wrap{display:flex;gap:20px;align-items:flex-start;justify-content:center;padding:26px 22px 50px}
.q-page{flex:1;max-width:760px;min-width:0;background:#fffefb;color:#1c2330;border-radius:3px;box-shadow:0 1px 3px rgba(0,0,0,.12),0 12px 32px -10px rgba(10,20,40,.3);padding:56px clamp(28px,6%,72px) 64px;font:15.5px/1.65 var(--serif);position:relative}
.q-desk>.q-page{margin:26px auto 50px}
.q-title{border-bottom:2px solid #13284a;padding-bottom:16px;margin-bottom:22px;position:relative}
.q-title small{font:600 11.5px "Public Sans",sans-serif;color:#6b7280;letter-spacing:.03em}
.q-title h1{font:700 27px/1.2 var(--serif);margin:6px 0 6px;color:#13284a}
.q-title p{margin:0;font:500 13.5px "Public Sans",sans-serif;color:#4a5568}.q-title .q-due{margin-top:4px;color:#8a6a12;font-weight:700}
.q-stamp{position:absolute;right:0;top:4px;transform:rotate(8deg);font:800 15px "Public Sans",sans-serif;font-style:normal;color:#1f7a50;border:2.5px solid #1f7a50;border-radius:6px;padding:2px 10px;letter-spacing:.08em;opacity:.85}
.q-sec{margin:0 0 20px}.q-sec h3{font:700 15.5px "Public Sans",sans-serif;color:#13284a;margin:0 0 6px;display:flex;align-items:baseline;gap:8px}.q-sec h3 span{color:#c9a23a}
.q-sec h3 i{margin-left:auto;font:600 11px "Public Sans",sans-serif;font-style:normal;color:#6b7280;border:1px solid #e2e6ec;border-radius:5px;padding:0 6px}
.q-sec.done h3 i{color:#1f7a50;border-color:#bfe3d0;background:#effaf4}.q-sec.now h3 i{color:#8a6a12;border-color:#ecd9a0;background:#fdf8e8}
.q-sec p{margin:0 0 6px}.q-sec ul{margin:4px 0 0;padding-left:20px}.q-sec li{margin-bottom:3px}
.q-sec.todo h3{color:#9aa3b0}.q-sec.todo h3 span{color:#d5c08a}
.q-ghost{display:flex;flex-direction:column;gap:9px;margin-top:4px}.q-ghost i{display:block;height:9px;border-radius:5px;background:repeating-linear-gradient(90deg,#edf0f4 0 72%,transparent 72% 74%,#edf0f4 74% 100%)}.q-ghost i:nth-child(2n){width:86%}.q-ghost i:last-child{width:58%}
.q-cursor{display:inline-block;margin-left:2px;width:2px;height:18px;background:#1f5fae;vertical-align:middle;animation:qblink 1s steps(1) infinite}@keyframes qblink{50%{opacity:0}}
.q-page .odl{font:14px "Public Sans",sans-serif}
.q-title.cap h1{font-size:32px}
.q-notes{width:250px;flex:none;display:flex;flex-direction:column;gap:10px;position:sticky;top:0}
.q-prot{display:flex;flex-direction:column;gap:4px;padding:8px 10px;margin:4px 8px;border-left:3px solid #c0392b;background:var(--os-wb);border-radius:6px}.q-prot b{font-size:12.5px}.q-prot small{color:var(--os-mut);font-size:11.5px;line-height:1.35}.q-prot .btn{align-self:flex-start}
.q-note{background:var(--os-wb);border:1px solid var(--os-bd);border-left:4px solid #6b7280;border-radius:8px;padding:9px 12px;font-size:13px}.q-note b{font-size:12.5px}.q-note p{margin:2px 0 6px;color:var(--os-mut)}
.q-note.pink{border-left-color:#d77fa1}.q-note.red{border-left-color:var(--red)}.q-note.gold{border-left-color:var(--gold)}.q-note.qa{border-left-color:var(--os-acc)}
.q-ins{background:var(--os-wb);border:1px solid var(--os-bd);border-radius:10px;padding:10px 12px;font-size:13px}.q-ins h4{margin:10px 0 4px;font-size:12px;color:var(--os-mut)}.q-ins h4:first-child{margin-top:0}.q-ins .leadsel label{display:flex;flex-direction:column}.q-ins .leadsel span{display:none}.q-ins select{max-width:100%;width:100%}
.q-ins .bd summary{font-size:13px}
@container (max-width:780px){.q-notes{display:none}}
.qb{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;border:1px solid transparent;background:none;border-radius:8px;padding:3px 10px;cursor:pointer;min-height:36px;position:relative;text-align:left;white-space:nowrap}
.qb>svg{position:absolute;right:4px;top:4px;width:11px;height:11px;color:var(--green);stroke-width:2.5}
.qb b{font-size:12.5px;font-weight:700;display:flex;align-items:center;gap:5px}.qb b svg,.qb>svg+b{}.qb small{font-size:11px;color:var(--os-mut)}
.qb:hover:not(:disabled){background:var(--os-hov);border-color:var(--os-bd)}.qb:disabled{opacity:.45;cursor:default}.qb.done{opacity:1}.qb.done small{color:var(--green);font-weight:600}
.qb.pri,.qb.ico{flex-direction:row;align-items:center;gap:8px;padding:3px 12px}.qb.pri{background:var(--os-acc);color:#fff}.qb.pri small{color:rgba(255,255,255,.8)}
.qb.pri>svg,.qb.ico>svg{position:static;width:18px;height:18px;color:inherit;stroke-width:1.8}.qb.ico>svg{color:#0f7a5a}.qb.pri>span,.qb.ico>span{display:flex;flex-direction:column}.qb.pri:hover:not(:disabled){filter:brightness(1.08);background:var(--os-acc)}
.qb.gold{background:var(--gold);color:#1d1503}.qb.gold small{color:#5a4708}.qb.gold:hover:not(:disabled){background:var(--gold);filter:brightness(1.06)}
.qb.rv-pink{box-shadow:inset 3px 0 0 #d77fa1}.qb.rv-red{box-shadow:inset 3px 0 0 var(--red)}.qb.rv-gold{box-shadow:inset 3px 0 0 var(--gold)}
.q-sep{width:1px;align-self:stretch;margin:4px 4px;background:var(--os-bd)}
.q-file{display:flex;align-items:center;gap:8px;min-width:0}.q-file svg{width:18px;height:18px;color:var(--os-acc);flex:none}.q-file b{font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.q-file small{font-size:12px;color:var(--os-mut);white-space:nowrap}
.qring{--p:0;width:18px;height:18px;border-radius:50%;flex:none;background:radial-gradient(closest-side,var(--os-side) 62%,transparent 65%),conic-gradient(var(--os-acc) calc(var(--p) * 1%),light-dark(#dfe4ec,#2a3953) 0)}
.oside-i.qd{align-items:flex-start}.oside-i.qd .qring,.oside-i.qd>svg{margin-top:2px}.oside-i.qd b{font-weight:600;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.oside-i.qd>svg{color:var(--green);opacity:1}

/* Tabula */
.sh{display:flex;flex-direction:column;min-height:0}
.sh-fx{flex:none;display:flex;align-items:center;gap:10px;height:32px;padding:0 10px;border-bottom:1px solid var(--os-bd);font-size:13px;background:var(--os-wb)}
.sh-fx b{min-width:44px;font-weight:700;color:var(--os-mut);border-right:1px solid var(--os-bd);padding-right:10px}.sh-fx i{font-style:italic;font-family:var(--serif);color:var(--os-mut)}.sh-fx span{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sh-scroll{flex:1;overflow:auto;background:light-dark(#fff,#111a2a);scrollbar-width:thin}
.sh-t{border-collapse:collapse;table-layout:fixed;font-size:13px;min-width:100%}
.sh-t th{position:sticky;top:0;background:light-dark(#f1f3f6,#1a2639);color:var(--os-mut);font-weight:600;font-size:11.5px;height:22px;border:1px solid light-dark(#dde2e9,#26344b);text-align:center;z-index:1}
.sh-t tbody th{position:sticky;left:0;z-index:1}.sh-t th.on{background:light-dark(#dde7f6,#26395a);color:var(--ink)}.sh-t .sh-corner{left:0;z-index:2}
.sh-t td{height:26px;padding:0 8px;border:1px solid light-dark(#e6e9ee,#202d42);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:cell}
.sh-t td.sel{outline:2px solid #1a8f6a;outline-offset:-2px;background:color-mix(in srgb,#1a8f6a 6%,transparent)}
.sh-t td.num{text-align:right;font-variant-numeric:tabular-nums}.sh-t td.ctr{text-align:center}
.sh-t td.h1{font:700 16px var(--serif);color:#0f7a5a;height:34px}
.sh-t td.sl{color:var(--os-mut);font-weight:600}.sh-t td.mut{color:var(--os-mut);font-size:12px}
.sh-t td.hdr{background:light-dark(#0f7a5a,#0f5a44);color:#fff;font-weight:700;font-size:12px}
.sh-t td.b{font-weight:700}.sh-t td.tot{border-top:2px solid var(--ink)}
.sh-t td.in{color:#1f5fae}.sh-t td.neg{color:var(--red)}
.sh-t td.pick{background:color-mix(in srgb,var(--gold) 16%,transparent)}.sh-t td.hdr.pick{background:#b08a26}
.sh-t td.note{white-space:normal;color:var(--os-mut);font-size:12.5px}.sh-t td.note.bad{color:var(--red);font-weight:700}
.sh-btn{border:1px solid #1a8f6a;background:none;color:#1a8f6a;font-size:12px;font-weight:700;border-radius:6px;padding:1px 12px;cursor:pointer}.sh-btn.on{background:#1a8f6a;color:#fff}
.sh-tabs{display:flex;gap:2px;overflow-x:auto;margin:0 -12px;padding:0 6px;scrollbar-width:none;align-self:stretch}
.sh-tabs button{flex:none;border:0;border-right:1px solid var(--os-bd);background:none;padding:0 14px;font-size:12px;font-weight:600;color:var(--os-mut);cursor:pointer;white-space:nowrap}.sh-tabs button.on{background:var(--os-wb);color:#0f7a5a;box-shadow:inset 0 2px 0 #1a8f6a}
.osw[data-app=grid] .osw-foot{padding:0 12px}

/* Podium */
.pd-stage{display:grid;place-items:center;padding:24px;background:light-dark(#dfe3ea,#090f1b);container-type:size;overflow:hidden}
.slide{--n:#13284a;background:#fff;color:#16202d;aspect-ratio:16/9;width:min(100cqw,calc(100cqh * 16 / 9));container-type:inline-size;border-radius:6px;box-shadow:0 14px 40px -10px rgba(0,0,0,.35);padding:0;box-sizing:border-box;overflow:hidden;position:relative;font-family:"Public Sans",sans-serif}.sl-in{height:100%;box-sizing:border-box;padding:6cqi 7cqi}
.slide::after{content:"";position:absolute;left:0;right:0;bottom:0;height:1.4cqi;background:linear-gradient(90deg,var(--n) 70%,#c9a23a 70%)}
.slide h2{font:700 5.2cqi/1.15 var(--serif);color:var(--n);margin:0 0 4cqi}
.slide.title{background:linear-gradient(135deg,#0d2142,#1b3a6b);color:#fff}.slide.title::after{background:#c9a23a}
.sl-title{height:100%;display:flex;flex-direction:column;justify-content:center}.sl-title small{font-size:2.4cqi;color:#e2c36a;font-weight:700;letter-spacing:.04em}.sl-title h1{font:700 7cqi/1.08 var(--serif);margin:2cqi 0}.sl-title p{font-size:2.6cqi;margin:0;opacity:.8}
.sl-list{margin:0;padding-left:4cqi;font-size:3.1cqi;line-height:1.45}.sl-list li{margin-bottom:1.6cqi}.sl-list li::marker{color:#c9a23a}
.sl-bars{display:flex;align-items:flex-end;gap:3cqi;height:56%;padding:0 2cqi;border-bottom:.3cqi solid #cbd3de}
.sl-bars>div{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:1cqi}.sl-bars i{display:block;width:100%;background:linear-gradient(180deg,#2b5a9e,#13284a);border-radius:.8cqi .8cqi 0 0;position:relative;min-height:2px}
.sl-bars i b{font-style:normal;position:absolute;top:-3.6cqi;left:0;right:0;text-align:center;font-size:2.1cqi;color:var(--n)}.sl-bars span{font-size:1.9cqi;color:#6b7280;margin-bottom:-4cqi}
.sl-big{display:flex;gap:2cqi;flex-wrap:wrap}.sl-big div{flex:1;min-width:16%;background:#f2f5f9;border-radius:1.2cqi;padding:2cqi;display:flex;flex-direction:column;align-items:center}.sl-big b{font:700 4.4cqi var(--serif);color:#1f7a50}.sl-big .neg b{color:#b3322a}.sl-big span{font-size:1.9cqi;color:#6b7280}
.sl-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(20%,1fr));gap:2.4cqi;margin-bottom:3cqi}.sl-kpis div{border-top:.6cqi solid #c9a23a;padding-top:1.4cqi}.sl-kpis b{display:block;font:700 6cqi/1.1 var(--serif);color:var(--n)}.sl-kpis span{font-size:2.2cqi;color:#6b7280}
.sl-note{font-size:2.4cqi;color:#6b7280;margin-top:3cqi}.sl-cta{margin-top:3cqi;display:flex;align-items:center;gap:2cqi}.sl-cta p{margin:0}.slide .btn{font-size:2.6cqi;padding:1.2cqi 3cqi}
.pd-deck{display:flex;flex-direction:column;gap:4px;font-size:11.5px;font-weight:700;color:var(--os-mut);margin:0 4px 10px}.pd-deck select{font:inherit;font-size:13px;font-weight:600;padding:5px 6px;border-radius:7px;border:1px solid var(--os-bd);background:var(--os-wb);color:var(--ink)}
.pd-th{display:flex;gap:8px;align-items:flex-start;width:100%;border:0;background:none;padding:5px 4px;border-radius:8px;cursor:pointer;margin-bottom:4px}
.pd-th>span{font-size:11px;color:var(--os-mut);width:12px;text-align:right;margin-top:2px}.pd-th:hover{background:var(--os-hov)}
.pd-mini{flex:1;min-width:0;border-radius:5px;outline:2px solid transparent;outline-offset:1px}.pd-th.on .pd-mini{outline-color:#e07a3f}
.pd-mini .slide{width:100%;box-shadow:0 1px 3px rgba(0,0,0,.25);border-radius:3px;pointer-events:none}
.osw[data-app=podium] .osw-side{width:190px}
.osw-main.present .pd-stage{background:#05080f}
.osw-main.present .pd-stage .slide{box-shadow:none}

/* Calendar */
.cl{display:grid;grid-template-columns:52px repeat(7,minmax(0,1fr));overflow:auto;scrollbar-width:thin}
.cl-hrs{display:flex;flex-direction:column;border-right:1px solid var(--os-bd)}.cl-hsp{flex:none;height:var(--clh,138px)}.cl-hl{flex:1;position:relative;min-height:380px}.cl-hl span{position:absolute;right:6px;transform:translateY(-50%);font-size:10.5px;color:var(--os-mut)}
.cl-col{display:flex;flex-direction:column;border-right:1px solid var(--os-bd);min-width:0}
.cl-col header{flex:none;height:46px;display:flex;flex-direction:column;align-items:center;justify-content:center;border-bottom:1px solid var(--os-bd)}.cl-col header small{font-size:11px;color:var(--os-mut);font-weight:600}.cl-col header b{font-size:17px;line-height:1.1;width:30px;height:30px;display:grid;place-items:center;border-radius:50%}
.cl-col.now header b{background:#e5484d;color:#fff}.cl-col.past{opacity:.62}
.cl-all{flex:none;height:92px;overflow:auto;padding:5px;display:flex;flex-direction:column;gap:4px;border-bottom:1px solid var(--os-bd);scrollbar-width:none}
.cl-ev{border:0;border-left:3px solid var(--os-acc);background:color-mix(in srgb,var(--os-acc) 11%,var(--os-wb));border-radius:5px;padding:3px 6px;text-align:left;cursor:pointer;display:flex;flex-direction:column;min-width:0}
.cl-ev b{font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cl-ev small{font-size:10.5px;color:var(--os-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cl-ev.hot{border-left-color:#e5484d;background:color-mix(in srgb,#e5484d 10%,var(--os-wb))}.cl-ev.a-fin{border-left-color:var(--teal)}.cl-ev.a-contracts{border-left-color:var(--amber)}
.cl-day{flex:1;position:relative;min-height:380px;background:repeating-linear-gradient(180deg,transparent 0 calc(100% / 9 - 1px),var(--os-bd) calc(100% / 9 - 1px) calc(100% / 9))}
.cl-blk{position:absolute;left:4px;right:4px;border-radius:5px;font-style:normal;font-size:10.5px;font-weight:600;padding:2px 5px;overflow:hidden;box-sizing:border-box}
.cl-blk span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cl-blk.oh{background:color-mix(in srgb,var(--teal) 13%,transparent);color:var(--teal);border-left:3px solid var(--teal)}.cl-blk.me{background:color-mix(in srgb,#8b6ae6 16%,transparent);color:#6a4fc9;border-left:3px solid #8b6ae6;min-height:16px}.cl-blk.busy{background:var(--os-acc);color:#fff;z-index:1}
.cl-now{position:absolute;left:0;right:0;height:2px;background:#e5484d;z-index:2}.cl-now::before{content:"";position:absolute;left:-4px;top:-3px;width:8px;height:8px;border-radius:50%;background:#e5484d}
.cl-range{font-size:14px;margin-left:6px}.cl-key{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--os-mut)}.cl-key i{width:10px;height:10px;border-radius:3px;margin-left:6px}.cl-key i.oh{background:var(--teal)}.cl-key i.me{background:#8b6ae6}.cl-key i.busy{background:var(--os-acc)}
.cl-mini{margin:2px 4px 10px}.cl-mini>b{font-size:13px;display:block;margin:0 4px 6px}
.cl-mg{display:grid;grid-template-columns:repeat(7,1fr);gap:1px;text-align:center;font-size:11px}.cl-mg i{font-style:normal;color:var(--os-mut);font-weight:700;padding:2px 0}
.cl-mg span{padding:3px 0;border-radius:50%;position:relative}.cl-mg span.wk{background:var(--os-sel);border-radius:0}.cl-mg span.today{background:#e5484d;color:#fff;border-radius:50%;font-weight:700}.cl-mg span.has::after{content:"";position:absolute;left:50%;bottom:0;width:3px;height:3px;margin-left:-1.5px;border-radius:50%;background:var(--os-acc)}
.cl-up{list-style:none;margin:0;padding:0}.cl-up li{display:grid;grid-template-columns:48px 1fr;gap:6px;padding:6px;border-radius:7px;cursor:pointer;font-size:12px}.cl-up li:hover{background:var(--os-hov)}.cl-up time{color:var(--os-mut);font-weight:600}.cl-up b{display:block;font-size:12px}.cl-up small{color:var(--os-mut);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cl-up li.hot b{color:var(--red)}.cl-up li.none{cursor:default;color:var(--os-mut)}

/* Atlas */
.at{position:relative;overflow:hidden;background:light-dark(#e8ecef,#0c1422)}
.at-map{position:absolute;inset:12px;border-radius:12px;overflow:hidden;background:light-dark(#d9dee3,#1a2333)}.at-in{position:absolute;inset:28px 8px 8px}
.at-blocks i{position:absolute;border-radius:6px;background:light-dark(#f4f1ea,#243046);box-shadow:inset 0 0 0 1px light-dark(rgba(0,0,0,.04),rgba(255,255,255,.03))}.at-blocks i.park{background:light-dark(#cfe5c8,#1f3a2c)}
.at-river{position:absolute;left:-5%;right:-5%;top:84%;height:9%;background:light-dark(#b7d3ea,#1b3552);transform:rotate(-4deg);border-radius:40%}
.at-pin{position:absolute;transform:translate(-50%,-100%);border:0;background:none;padding:0;cursor:pointer;color:var(--c);z-index:2;transition:transform .12s}
.at-pin svg{width:26px;height:26px;fill:var(--c);stroke:#fff;stroke-width:1.4;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
.at-pin:hover,.at-pin.on{transform:translate(-50%,-100%) scale(1.3);z-index:3}.at-pin.dim{opacity:.25}
.at-card{position:absolute;left:24px;right:24px;bottom:24px;max-width:520px;display:flex;gap:12px;align-items:flex-start;background:var(--os-wb);border:1px solid var(--os-bd);border-radius:14px;padding:14px 16px;box-shadow:0 14px 34px -10px rgba(0,0,0,.35);z-index:4}
.at-card>div{flex:1}.at-card b{display:block}.at-card small{color:var(--os-mut)}.at-card p{margin:4px 0 0;font-size:13px}.at-card .odot{margin-top:6px}
.at-hint{font-size:12px;color:var(--os-mut)}

/* Settings */
.st{overflow:auto;padding:22px 28px 40px}.st-h{font:700 22px var(--serif);margin:0 0 14px}
.st-c{background:var(--card);border:1px solid var(--os-bd);border-radius:12px;padding:4px 16px;margin-bottom:14px}
.st-r{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:12px 0;border-bottom:1px solid var(--os-bd)}.st-r:last-child{border-bottom:0}.st-r.col{flex-direction:column;align-items:stretch}
.st-r small{display:block;color:var(--os-mut);font-size:12.5px}
.st-walls{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px}
.st-wall{border:2px solid transparent;background:none;border-radius:10px;padding:3px;cursor:pointer;display:flex;flex-direction:column;gap:5px;font-size:12px;font-weight:600}.st-wall i{height:68px;border-radius:7px}.st-wall.on{border-color:var(--os-acc)}
.st-about{display:flex;gap:16px;align-items:center;padding:16px}.st-about b{font-size:18px}.st-about p{margin:2px 0}
.st .card{margin-bottom:14px}

/* launcher */
.os-launch{position:absolute;inset:0;z-index:30000;display:grid;place-items:start center;padding-top:5vh;background:rgba(4,10,22,.42);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);animation:olIn .14s ease-out}
.os-launch[hidden]{display:none}@keyframes olIn{from{opacity:0}}
.os-lbox{width:min(780px,calc(100% - 32px));max-height:calc(100% - 110px);display:flex;flex-direction:column;background:light-dark(rgba(250,251,253,.97),rgba(20,30,48,.97));border:1px solid var(--os-bd);border-radius:18px;box-shadow:0 30px 80px -20px rgba(0,0,0,.6);overflow:hidden;animation:olBox .18s cubic-bezier(.2,.9,.3,1)}
@keyframes olBox{from{transform:translateY(-10px) scale(.98);opacity:0}}
.os-lq{display:flex;align-items:center;gap:12px;padding:16px 20px;border-bottom:1px solid var(--os-bd)}.os-lq svg{width:20px;height:20px;color:var(--os-mut)}
.os-lq input{flex:1;border:0;background:none;outline:none;font:500 18px "Public Sans",sans-serif;color:var(--ink)}
.os-lres{overflow:auto;padding:6px 14px 12px;scrollbar-width:thin}
.os-lres h3{font-size:12px;color:var(--os-mut);margin:12px 6px 6px;font-weight:700}
.os-lgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:4px}
.os-la{--ts:46px;display:flex;flex-direction:column;align-items:center;gap:6px;border:0;background:none;border-radius:12px;padding:10px 6px;cursor:pointer;text-align:center}
.os-la b{font-size:13px;font-weight:650}.os-la small{font-size:11px;color:var(--os-mut);line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.os-la:hover,.os-la.sel{background:var(--os-hov)}.os-la.sel{box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--os-acc) 50%,transparent)}
.os-lhits{list-style:none;margin:6px 0;padding:0}.os-lhits button{display:flex;align-items:center;gap:12px;width:100%;border:0;background:none;padding:9px 10px;border-radius:10px;text-align:left;cursor:pointer;font-size:14px}
.os-lhits button b{font-weight:650}.os-lhits small{color:var(--os-mut);margin-left:auto;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:45%}
.os-lhits button.sel,.os-lhits button:hover{background:var(--os-sel)}
.os-lk{font-style:normal;font-size:10.5px;font-weight:700;color:var(--os-mut);border:1px solid var(--os-bd);border-radius:5px;padding:1px 6px;min-width:52px;text-align:center}
.os-lnone{padding:20px;color:var(--os-mut);text-align:center}
.os-lhint{margin:0;padding:8px 16px;border-top:1px solid var(--os-bd);font-size:12px;color:var(--os-mut)}.os-lhint kbd{font:600 11px "Public Sans",sans-serif;border:1px solid var(--os-bd);border-radius:4px;padding:0 5px;margin:0 2px}

/* notifications, quick settings */
.os-toasts{position:absolute;z-index:30001;top:10px;right:10px;width:min(350px,calc(100% - 20px));display:flex;flex-direction:column;gap:8px;pointer-events:none}
.os-toast{pointer-events:auto;display:flex;gap:11px;align-items:flex-start;padding:11px 13px;border-radius:14px;background:light-dark(rgba(252,253,255,.96),rgba(28,40,60,.96));border:1px solid var(--os-bd);box-shadow:0 14px 34px -10px rgba(0,0,0,.45);animation:otIn .28s cubic-bezier(.2,.9,.3,1);transition:opacity .3s,transform .3s}
.os-toast .otile{--ts0:26px;margin-top:1px}
.os-toast div{min-width:0;flex:1}.os-toast b{display:block;font-size:12.5px}.os-toast p{margin:1px 0 0;font-size:13px;line-height:1.4;color:var(--ink)}
.os-toast.good{box-shadow:inset 3px 0 0 var(--green),0 14px 34px -10px rgba(0,0,0,.45)}.os-toast.bad{box-shadow:inset 3px 0 0 var(--red),0 14px 34px -10px rgba(0,0,0,.45)}
.os-toast.link{cursor:pointer}.os-toast.link:hover{filter:brightness(1.03)}
.os-toast.out{opacity:0;transform:translateX(30px)}
@keyframes otIn{from{opacity:0;transform:translateX(40px)}}
.os-panel{position:absolute;z-index:30002;top:8px;right:8px;width:min(360px,calc(100% - 16px));max-height:calc(100% - 90px);overflow:auto;background:light-dark(rgba(250,251,253,.98),rgba(20,30,48,.98));border:1px solid var(--os-bd);border-radius:16px;box-shadow:0 24px 60px -16px rgba(0,0,0,.55);padding:12px;animation:olBox .16s ease-out}
.os-panel[hidden]{display:none}
.os-panel header{display:flex;justify-content:space-between;align-items:center;margin:0 4px 8px}
.os-nl{display:flex;flex-direction:column;gap:6px}
.os-n{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--os-bd);background:var(--os-wb);border-radius:12px;padding:9px 11px;text-align:left;cursor:pointer}.os-n .otile{--ts0:24px}
.os-n span{flex:1;min-width:0}.os-n b{display:flex;justify-content:space-between;font-size:12.5px}.os-n time{font-weight:500;color:var(--os-mut);font-size:11.5px}.os-n small{display:block;font-size:12.5px;color:var(--ink);line-height:1.4}
.os-n.bad{border-left:3px solid var(--red)}.os-n.good{border-left:3px solid var(--green)}.os-n:hover{background:var(--os-hov)}
.os-nnone{text-align:center;color:var(--os-mut);padding:20px 0;margin:0}
.os-cc-r{display:flex;gap:12px;align-items:center;padding:8px 4px}.os-cc-r small{display:block;color:var(--os-mut);font-size:12px}
.os-cc-i{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:light-dark(#e9edf2,#22314a);flex:none}.os-cc-i.on{background:var(--os-acc);color:#fff}.os-cc-i.low{background:#e5484d;color:#fff}.os-cc-i svg{width:18px;height:18px}
.os-cc-h{font-size:11.5px;font-weight:700;color:var(--os-mut);margin:12px 4px 6px}
.os-panel .oseg{display:flex}.os-panel .oseg button{flex:1}
.os-cc-walls{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}.os-cc-walls button{border:2px solid transparent;border-radius:9px;padding:2px;background:none;cursor:pointer}.os-cc-walls button.on{border-color:var(--os-acc)}.os-cc-walls i{height:38px;border-radius:6px}
.os-cc-row2{display:flex;flex-wrap:wrap;gap:6px;margin-top:14px}
@media (prefers-reduced-motion:reduce){.os *{animation:none!important;transition:none!important}}
@media (max-height:700px){.os-icons{grid-template-rows:repeat(auto-fill,84px)}.os-di{padding:4px}.os-dii{width:40px;height:34px}}
`;
