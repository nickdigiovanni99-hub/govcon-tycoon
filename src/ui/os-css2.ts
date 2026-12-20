// GovOS styles, part two: the polish pass on the shell plus everything os-x.ts and os-settings.ts draw
// (menus, tooltips, movable icons, widgets, notes, lock screen, switcher, new wallpapers, settings controls,
// terminal, the Red Tape game). Loaded after os-css.ts, so rules here win.
const svg = (s: string) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
const contour = Array.from({ length: 13 }, (_, i) => { const r = 60 + i * 58; return `<path d="M${520 - r} 500 C ${520 - r} ${500 - r * .8}, ${520 + r * .7} ${500 - r * 1.1}, ${520 + r} ${470} S ${520 + r * .4} ${500 + r * .9}, ${520 - r * .2} ${500 + r * .7} S ${520 - r} ${500 + r * .5}, ${520 - r} 500z" fill="none" stroke="#f3ead2" stroke-opacity="${(0.42 - i * 0.022).toFixed(3)}" stroke-width="1.3"/><path d="M${1320 - r * .6} 260 C ${1320 - r * .6} ${260 - r * .5}, ${1320 + r * .5} ${260 - r * .6}, ${1320 + r * .6} 250 S ${1320 + r * .2} ${260 + r * .55}, ${1320 - r * .6} 260z" fill="none" stroke="#f3ead2" stroke-opacity="${(0.3 - i * 0.018).toFixed(3)}" stroke-width="1.1"/>`; }).join('');
const W2 = {
  contour: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1f4a3c"/><stop offset="1" stop-color="#0e2a2c"/></linearGradient></defs><rect width="1600" height="1000" fill="url(#g)"/>${contour}</svg>`),
  blueprint: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs><pattern id="s" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#fff" stroke-opacity=".07"/></pattern><pattern id="b" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" fill="none" stroke="#fff" stroke-opacity=".16"/></pattern></defs><rect width="1600" height="1000" fill="#17458f"/><rect width="1600" height="1000" fill="url(#s)"/><rect width="1600" height="1000" fill="url(#b)"/><g fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2"><path d="M900 760h520M940 760V520h440v240M940 520l220-130 220 130M1000 760V580M1070 760V580M1140 760V580M1210 760V580M1280 760V580M1350 760V580M980 580h380M1160 390v-70M1130 320h60"/><path d="M880 800h560" stroke-dasharray="8 8" stroke-opacity=".45"/><path d="M940 840h440M940 830v20M1380 830v20" stroke-opacity=".45" stroke-width="1.4"/></g><circle cx="1160" cy="470" r="26" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2"/></svg>`),
};
export const OS_CSS2 = `
/* the game HUD above already shows the clock, date and energy: do not repeat them in the menubar */
.os-bar .os-clock,.os-bar .os-stat .os-bat,.os-bar .os-stat small,.hud-tray .os-clock,.hud-tray .os-stat .os-bat,.hud-tray .os-stat small{display:none}
.os.nobar{grid-template-rows:minmax(0,1fr)}.os.nobar>.os-bar{display:none}
.hud-tray{display:flex;align-items:center;gap:2px;color:#eef2f8}#s-game:not([data-mode=desk]) .hud-tray{display:none}
.hud-tray .os-ti{position:relative;display:grid;place-items:center;width:34px;height:34px;border:0;border-radius:9px;background:none;color:inherit;cursor:pointer}.hud-tray .os-ti:hover,.hud-tray .os-ti.on{background:rgba(255,255,255,.12)}.hud-tray .os-ti svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}

/* ---------- layout: the dock can sit on three edges or hide ---------- */
.os{--dk:74px;--os-acc:#2f6fed;--os-sel:color-mix(in srgb,var(--os-acc) 15%,var(--os-wb));--os-ring:color-mix(in srgb,var(--os-acc) 55%,transparent);--os-spd:1;--os-glassa:1;--os-sh1:0 1px 2px rgba(3,10,25,.16),0 4px 14px -4px rgba(3,10,25,.28);--os-sh2:0 2px 6px rgba(3,10,25,.2),0 18px 46px -12px rgba(3,10,25,.5);--os-pop:light-dark(rgba(252,253,255,.94),rgba(24,34,54,.94));grid-template-rows:32px minmax(0,1fr)}
.os[data-dsz=s]{--dk:62px}.os[data-dsz=l]{--dk:88px}
.os-wins,.os-icons,.os-widgets{position:absolute;inset:0}
.os-wins{pointer-events:none}.osw{pointer-events:auto}
.os-widgets{z-index:1;pointer-events:none}.os-widgets>*{pointer-events:auto}
.os[data-dock=bottom][data-hide="0"] :is(.os-wins,.os-icons,.os-widgets){bottom:var(--dk)}
.os[data-dock=left][data-hide="0"] :is(.os-wins,.os-icons,.os-widgets){left:var(--dk)}
.os[data-dock=right][data-hide="0"] :is(.os-wins,.os-icons,.os-widgets){right:var(--dk)}
.os-snap{transition:all calc(.14s * var(--os-spd)) cubic-bezier(.2,.8,.3,1);border-radius:14px;background:color-mix(in srgb,var(--os-acc) 18%,transparent);border:2px solid color-mix(in srgb,var(--os-acc) 70%,#fff);box-shadow:inset 0 0 0 1px rgba(255,255,255,.2)}
.osw.snapping{transition:left calc(.18s * var(--os-spd)) cubic-bezier(.2,.8,.3,1),top calc(.18s * var(--os-spd)) cubic-bezier(.2,.8,.3,1),width calc(.18s * var(--os-spd)) cubic-bezier(.2,.8,.3,1),height calc(.18s * var(--os-spd)) cubic-bezier(.2,.8,.3,1)}
.osw.opening{animation-duration:calc(.2s * var(--os-spd))}.osw.closing{animation-duration:calc(.14s * var(--os-spd))}

/* ---------- top bar ---------- */
.os-bar{gap:4px;padding:0 8px;background:rgba(9,16,32,.72);backdrop-filter:blur(22px) saturate(1.5);-webkit-backdrop-filter:blur(22px) saturate(1.5);border-bottom:1px solid rgba(255,255,255,.08);box-shadow:0 1px 0 rgba(0,0,0,.25);font-size:12.5px}
.os-logo{height:24px;padding:0 9px 0 5px;border-radius:7px}.os-logo b{font-weight:750;letter-spacing:.01em}
.os-cur{font-weight:650;padding-left:6px;opacity:.9}
.os-ti,.os-clock{transition:background .12s}
.os-ti:focus-visible,.os-clock:focus-visible,.os-logo:focus-visible{outline:2px solid var(--os-ring);outline-offset:-2px}
.os-stat.dnd::after{content:"";width:6px;height:6px;border-radius:50%;background:#b79cff;margin-left:2px}
.os-clock b{font-variant-numeric:tabular-nums}

/* ---------- desktop icons ---------- */
.os-icons{z-index:1;left:0;top:0;display:block;max-height:none;gap:0}
.os{--di:46px}.os[data-isz=s]{--di:38px}.os[data-isz=l]{--di:58px}
.os-di{position:absolute;box-sizing:border-box;width:auto;justify-content:flex-start;gap:5px;padding:7px 3px 4px;border-radius:11px;transition:left .2s cubic-bezier(.2,.8,.3,1),top .2s cubic-bezier(.2,.8,.3,1),background .12s;touch-action:none;-webkit-user-select:none;user-select:none}
.os-di .os-dil{font-size:12px;font-weight:600;line-height:1.25;text-align:center;text-shadow:0 1px 3px rgba(0,0,0,.7),0 0 1px rgba(0,0,0,.5);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;max-width:100%;padding:0 2px;border-radius:4px}
.os[data-labels="0"] .os-di .os-dil{display:none}.os[data-labels="0"] .os-icons .os-di{justify-content:center}
.os-dii{width:var(--di);height:calc(var(--di) * .86);border-radius:calc(var(--di) * .2);position:relative;flex:none}
.os-dii svg{width:54%;height:60%}
.os-dii.fold{background:linear-gradient(170deg,color-mix(in srgb,var(--c) 62%,#fff),var(--c));border-radius:calc(var(--di) * .14) calc(var(--di) * .2) calc(var(--di) * .2) calc(var(--di) * .2)}
.os-dii.fold::before{content:"";position:absolute;left:0;top:calc(var(--di) * -.09);width:42%;height:calc(var(--di) * .16);border-radius:5px 7px 0 0;background:color-mix(in srgb,var(--c) 80%,#000)}
.os-dii.fold b{position:absolute;right:-5px;top:-6px;min-width:17px;height:17px;border-radius:9px;background:#fff;color:#16202d;font:700 10.5px/17px "Public Sans",sans-serif;text-align:center;box-shadow:0 1px 3px rgba(0,0,0,.35)}
.os-dii.fold.sm{--di:30px;box-shadow:none}
.os-dii.file{width:calc(var(--di) * .76);height:var(--di);border-radius:4px 12px 4px 4px;background:linear-gradient(170deg,#fff,#eef1f6);box-shadow:0 5px 12px rgba(0,0,0,.28),inset 0 -3px 0 var(--c)}.os-dii.file svg{stroke:var(--c)}
.os-dia{display:grid;--ts:var(--di);flex:none}.os-dia .otile{box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 6px 14px rgba(0,0,0,.3)}
.os-di:hover{background:rgba(255,255,255,.1)}
.os-di.on{background:color-mix(in srgb,var(--os-acc) 34%,transparent);border-color:color-mix(in srgb,var(--os-acc) 60%,#fff)}
.os-di:focus-visible{outline:2px solid #fff;outline-offset:-2px;background:color-mix(in srgb,var(--os-acc) 34%,transparent)}
.os-di.drag{transition:none;z-index:6;opacity:.86;pointer-events:none}.os-di.ghost{z-index:40000;pointer-events:none;opacity:.9;color:#fff}
.os-di.drop{background:color-mix(in srgb,var(--os-acc) 50%,transparent);border-color:#fff;transform:scale(1.06)}
.os-dir{width:100%;box-sizing:border-box;border:1.5px solid var(--os-acc);border-radius:5px;font:600 12px "Public Sans",sans-serif;text-align:center;padding:1px 2px;background:#fff;color:#16202d;outline:none}
.os:is([data-wall=dawn],[data-wall=ledger],[data-wall=petals]) .os-icons .os-di{color:#13284a}.os:is([data-wall=dawn],[data-wall=ledger],[data-wall=petals]) .os-icons .os-dil{text-shadow:0 1px 2px rgba(255,255,255,.75)}
.os-band{position:absolute;z-index:3;border:1px solid color-mix(in srgb,var(--os-acc) 80%,#fff);background:color-mix(in srgb,var(--os-acc) 20%,transparent);border-radius:3px;pointer-events:none}.os-band[hidden]{display:none}
.os-fold{position:absolute;z-index:19000;width:330px;max-width:calc(100% - 16px);background:var(--os-pop);backdrop-filter:blur(24px) saturate(1.4);-webkit-backdrop-filter:blur(24px) saturate(1.4);border:1px solid var(--os-bd);border-radius:16px;box-shadow:var(--os-sh2);padding:10px 12px 10px;animation:ctxIn .14s ease-out}
.os-fold[hidden]{display:none}.os-fold header{display:flex;align-items:center;gap:9px;padding:2px 2px 8px;border-bottom:1px solid var(--os-bd)}.os-fold header b{font-size:14px}.os-fold header small{color:var(--os-mut);font-size:12px;margin-right:auto}
.os-fold-x{width:26px;height:26px;border:0;background:none;border-radius:7px;display:grid;place-items:center;cursor:pointer;color:var(--os-mut)}.os-fold-x svg{width:14px;height:14px}.os-fold-x:hover{background:var(--os-hov);color:var(--ink)}
.os-fold-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:4px;padding:8px 0 2px;max-height:280px;overflow:auto;--di:40px}
.os-fold-g p{grid-column:1/-1;margin:14px 8px;color:var(--os-mut);font-size:13px;text-align:center}
.os-fold .os-di{position:relative;color:var(--ink);height:84px}.os-fold .os-di .os-dil{text-shadow:none;display:-webkit-box}.os-fold .os-di:hover{background:var(--os-hov)}.os-fold .os-di.on{background:var(--os-sel)}
.os-fold footer{font-size:11.5px;color:var(--os-mut);padding:6px 2px 0;border-top:1px solid var(--os-bd);margin-top:6px}

/* ---------- dock ---------- */
.os-shelf{bottom:9px;transition:transform .24s cubic-bezier(.2,.8,.3,1)}
.os-shelfin{gap:5px;padding:7px 9px 5px;border-radius:20px;background:light-dark(rgba(240,244,250,.36),rgba(16,26,46,.5));backdrop-filter:blur(26px) saturate(1.7);-webkit-backdrop-filter:blur(26px) saturate(1.7);border:1px solid rgba(255,255,255,.22);box-shadow:0 20px 44px -14px rgba(0,0,0,.6),0 2px 6px rgba(0,0,0,.18),inset 0 1px 0 rgba(255,255,255,.22);overflow:visible}
.os-shelfin.sz-s{--ts:36px;padding:6px 8px 4px}.os-shelfin.sz-l{--ts:54px}
.os-dk{padding:0 0 7px;transform-origin:50% 100%;transition:transform .16s cubic-bezier(.3,1.3,.5,1)}
.os-dk:hover,.os-dk:focus-visible{transform:translateY(-3px)}
.os[data-mag="1"] .os-dk:hover{transform:scale(1.26) translateY(-4px);z-index:2}
.os[data-mag="1"] .os-dk:has(+ .os-dk:hover),.os[data-mag="1"] .os-dk:hover + .os-dk{transform:scale(1.11) translateY(-2px)}
.os-dk:active .otile{filter:brightness(.86)}
.os-dk:focus-visible .otile{box-shadow:0 0 0 2.5px #fff,0 0 0 5px var(--os-ring)}
.os-dk.mini .otile{opacity:.72}
.os-run{bottom:1px;width:5px;height:5px;margin-left:-2.5px;background:light-dark(rgba(20,30,50,.6),rgba(255,255,255,.8))}
.os-dk.on .os-run{background:var(--os-acc);box-shadow:0 0 6px var(--os-acc);width:16px;margin-left:-8px}
.os-sep{background:light-dark(rgba(20,30,50,.2),rgba(255,255,255,.2));margin:5px 3px 11px}
.os-badge{box-shadow:0 0 0 2px light-dark(rgba(240,244,250,.9),rgba(16,26,46,.9));top:-4px;right:-5px}
.os-hot{display:none;position:absolute;z-index:19998;left:0;right:0;bottom:0;height:7px}
.os[data-hide="1"] .os-hot{display:block}
.os[data-hide="1"] .os-shelf{transform:translateY(calc(100% + 14px))}
.os[data-hide="1"].dock-peek .os-shelf,.os[data-hide="1"] .os-shelf:focus-within{transform:none}
.os:is([data-dock=left],[data-dock=right]) .os-shelf{top:0;bottom:0;flex-direction:column;justify-content:center;align-items:flex-start;width:auto}
.os[data-dock=left] .os-shelf{left:9px;right:auto}.os[data-dock=right] .os-shelf{right:9px;left:auto}
.os:is([data-dock=left],[data-dock=right]) .os-shelfin{flex-direction:column;align-items:center;padding:9px 7px;max-height:calc(100% - 16px);max-width:none;overflow:visible;gap:6px}
.os:is([data-dock=left],[data-dock=right]) .os-sep{width:auto;height:1px;align-self:stretch;margin:2px 6px}
.os[data-dock=left] .os-dk{padding:0 0 0 7px;transform-origin:0 50%}.os[data-dock=right] .os-dk{padding:0 7px 0 0;transform-origin:100% 50%}
.os[data-dock=left] .os-run{left:1px;top:50%;bottom:auto;margin:-2.5px 0 0}.os[data-dock=right] .os-run{left:auto;right:1px;top:50%;bottom:auto;margin:-2.5px 0 0}
.os:is([data-dock=left],[data-dock=right]) .os-dk.on .os-run{width:5px;height:16px;margin:-8px 0 0}
.os[data-dock=left] .os-dk:hover,.os[data-dock=left] .os-dk:focus-visible{transform:translateX(3px)}.os[data-dock=right] .os-dk:hover,.os[data-dock=right] .os-dk:focus-visible{transform:translateX(-3px)}
.os[data-dock=left][data-mag="1"] .os-dk:hover{transform:scale(1.22) translateX(3px)}.os[data-dock=right][data-mag="1"] .os-dk:hover{transform:scale(1.22) translateX(-3px)}
.os:is([data-dock=left],[data-dock=right])[data-mag="1"] .os-dk:has(+ .os-dk:hover),.os:is([data-dock=left],[data-dock=right])[data-mag="1"] .os-dk:hover + .os-dk{transform:scale(1.09)}
.os[data-dock=left] .os-hot{right:auto;top:0;height:auto;width:7px}.os[data-dock=right] .os-hot{left:auto;top:0;height:auto;width:7px}
.os[data-dock=left][data-hide="1"] .os-shelf{transform:translateX(calc(-100% - 14px))}.os[data-dock=right][data-hide="1"] .os-shelf{transform:translateX(calc(100% + 14px))}
.os[data-dock=left][data-hide="1"].dock-peek .os-shelf,.os[data-dock=right][data-hide="1"].dock-peek .os-shelf,.os:is([data-dock=left],[data-dock=right])[data-hide="1"] .os-shelf:focus-within{transform:none}
@media (max-height:760px){.os:is([data-dock=left],[data-dock=right]) .os-shelfin{--ts:34px;gap:4px;padding:6px}}
.otile.sm{--ts0:30px;border-radius:9px}

/* ---------- windows ---------- */
.osw{border-radius:13px;border:1px solid light-dark(rgba(16,32,64,.16),rgba(255,255,255,.11));box-shadow:0 14px 34px -12px rgba(3,10,25,.42),0 2px 6px rgba(3,10,25,.14)}
.osw.on{box-shadow:0 34px 80px -18px rgba(3,10,25,.66),0 6px 18px rgba(3,10,25,.24),0 0 0 1px light-dark(rgba(16,32,64,.08),rgba(255,255,255,.07))}
.osw.max{border-radius:0}
.osw-rz.ne,.osw-rz.nw,.osw-rz.se,.osw-rz.sw{width:20px;height:20px}
.osw-tb{height:40px;padding:0 7px 0 12px;background:linear-gradient(180deg,light-dark(#fbfcfd,#1e2b40),var(--os-tb))}
.osw-t{font-weight:700;letter-spacing:.005em}
.osw-ctl button{width:32px;height:27px;border-radius:8px;transition:background .1s,color .1s}
.osw-ctl button:focus-visible,.obtn:focus-visible,.oside-i:focus-visible,.oseg button:focus-visible,.osw-sw:focus-visible,.st-wall:focus-visible,.st-acc button:focus-visible,.st-saver:focus-visible{outline:2px solid var(--os-ring);outline-offset:1px}
.oside-i{border-radius:9px;transition:background .1s}.oside-i.on{background:var(--os-sel);color:var(--ink)}
.obtn{border-radius:9px;transition:background .1s,filter .1s,border-color .1s;box-shadow:0 1px 0 rgba(3,10,25,.04)}.obtn:active:not(:disabled){filter:brightness(.94)}
.osw-main ::selection,.osw-side ::selection{background:color-mix(in srgb,var(--os-acc) 30%,transparent)}
.os[data-font=s] :is(.osw-main,.osw-side,.osw-tool){zoom:.92}.os[data-font=l] :is(.osw-main,.osw-side,.osw-tool){zoom:1.1}
.os[data-glass="1"] .osw{background:color-mix(in srgb,var(--os-wb) calc(var(--os-glassa) * 100%),transparent);backdrop-filter:blur(22px) saturate(1.4);-webkit-backdrop-filter:blur(22px) saturate(1.4)}
.os[data-glass="1"] .osw-tb{background:color-mix(in srgb,var(--os-tb) calc(var(--os-glassa) * 70%),transparent)}
.os[data-glass="1"] .osw-side,.os[data-glass="1"] .osw-foot,.os[data-glass="1"] .osw-tool{background:color-mix(in srgb,var(--os-side) calc(var(--os-glassa) * 78%),transparent)}
.os[data-glass="1"] .osw:not(.on){opacity:calc(var(--os-glassa) + (1 - var(--os-glassa)) * .35)}

/* ---------- context menus, tooltips ---------- */
.os-ctx{position:absolute;z-index:40010;min-width:208px;max-width:320px;max-height:calc(100% - 8px);overflow:auto;padding:5px;background:var(--os-pop);backdrop-filter:blur(28px) saturate(1.6);-webkit-backdrop-filter:blur(28px) saturate(1.6);border:1px solid light-dark(rgba(16,32,64,.16),rgba(255,255,255,.14));border-radius:12px;box-shadow:0 18px 44px -10px rgba(3,10,25,.5),0 2px 8px rgba(3,10,25,.16);outline:none;animation:ctxIn .1s ease-out;scrollbar-width:thin;font-size:13.5px}
@keyframes ctxIn{from{opacity:0;transform:scale(.97) translateY(-3px)}}
.os-ctx button{display:flex;align-items:center;gap:9px;width:100%;min-height:30px;border:0;background:none;border-radius:8px;padding:4px 9px 4px 7px;text-align:left;cursor:default;color:var(--ink);font-weight:500}
.os-ctx button:focus,.os-ctx button.open{background:var(--os-acc);color:#fff;outline:none}
.os-ctx button:disabled{opacity:.42}.os-ctx button.danger{color:var(--red)}.os-ctx button.danger:focus{background:#d9484d;color:#fff}
.os-ctx-ic{width:16px;height:16px;flex:none;display:grid;place-items:center}.os-ctx-ic svg,.os-ctx button>svg{width:15px;height:15px;stroke-width:1.8}.os-ctx button>svg{margin-left:auto;opacity:.6;flex:none}
.os-ctx-l{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.os-ctx kbd{font:500 11.5px "Public Sans",sans-serif;opacity:.6;margin-left:14px;white-space:nowrap}
.os-ctx-sep{display:block;height:1px;margin:5px 8px;background:var(--os-bd)}
.os-ctx-h{margin:5px 9px 3px;font-size:11px;font-weight:700;color:var(--os-mut)}
.os-tip{position:absolute;z-index:40020;max-width:280px;padding:5px 10px;border-radius:8px;background:rgba(12,20,36,.94);color:#f2f5fa;font-size:12px;font-weight:600;line-height:1.35;box-shadow:0 8px 22px -6px rgba(0,0,0,.5),0 0 0 1px rgba(255,255,255,.08);pointer-events:none;opacity:0;white-space:normal}
.os-tip[hidden]{display:none}.os-tip.in{opacity:1;transition:opacity .12s}

/* ---------- widgets and sticky notes ---------- */
.os-wg{position:absolute;box-sizing:border-box;padding:12px 14px;border-radius:16px;color:#f3f6fb;background:rgba(14,24,44,.46);backdrop-filter:blur(22px) saturate(1.5);-webkit-backdrop-filter:blur(22px) saturate(1.5);border:1px solid rgba(255,255,255,.16);box-shadow:0 14px 34px -14px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.1);cursor:grab;-webkit-user-select:none;user-select:none;touch-action:none;font-size:13px}
.os-wg.drag,.os-note.drag{cursor:grabbing;box-shadow:0 24px 50px -14px rgba(0,0,0,.7);z-index:5}
.wg-h{margin:0 0 2px;font-size:11.5px;font-weight:700;opacity:.72;letter-spacing:.02em}
.wg-big{display:block;font:700 23px/1.2 var(--serif);font-variant-numeric:tabular-nums}.wg-big.bad{color:#ff8f8f}
.os-wg dl{display:grid;grid-template-columns:1fr auto;gap:1px 10px;margin:6px 0 0;font-size:12px}.os-wg dt{opacity:.7}.os-wg dd{margin:0;font-weight:600;text-align:right}
.wg-clock{display:flex;align-items:center;gap:12px}.wg-clock svg{width:44px;height:44px;flex:none}.wg-clock circle{stroke:rgba(255,255,255,.7);stroke-width:1.6;fill:rgba(255,255,255,.07)}.wg-clock path{stroke:#fff;stroke-width:2.4}.wg-clock path.m{stroke:#e7c46a;stroke-width:1.6}
.wg-clock b{display:block;font:700 21px/1.15 var(--serif);font-variant-numeric:tabular-nums}.wg-clock small{font-size:11.5px;opacity:.75}
.os-wg[data-wg=energy]{display:flex;align-items:center;gap:12px}
.wg-ring{--p:50;width:50px;height:50px;border-radius:50%;flex:none;display:grid;place-items:center;background:radial-gradient(closest-side,rgba(14,24,44,.9) 74%,transparent 76%),conic-gradient(#57d38c calc(var(--p) * 1%),rgba(255,255,255,.16) 0)}.wg-ring b{font-size:12px}
.wg-rt b{display:block;font-size:14px}.wg-rt small{font-size:11.5px;opacity:.72}
.wg-list{list-style:none;margin:4px 0 0;padding:0;display:flex;flex-direction:column;gap:5px}.wg-list li{display:grid;grid-template-columns:62px 1fr;gap:6px;font-size:12px;line-height:1.3}.wg-list time{opacity:.7;font-weight:600}.wg-list li.hot time{color:#ff9a9a;opacity:1}.wg-list span{overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.wg-now{margin:2px 0 4px;font-size:12px;color:#e7c46a;font-weight:600}
.wg-wx{display:flex;align-items:center;gap:12px}.wg-wx svg{width:40px;height:40px;stroke-width:1.5;color:#ffd97a}.wg-wx.k-cloudy svg,.wg-wx.k-rain svg,.wg-wx.k-storm svg,.wg-wx.k-snow svg{color:#cfe0f5}.wg-wx b{display:block;font:700 24px/1.1 var(--serif)}.wg-wx small{font-size:12px;opacity:.8}
.wg-f{margin:6px 0 0;font-size:11.5px;opacity:.72}
.wg-kp{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-top:4px;text-align:center}.wg-kp b{display:block;font:700 19px/1.2 var(--serif)}.wg-kp small{font-size:10.5px;opacity:.72}
.os-note{position:absolute;box-sizing:border-box;display:flex;flex-direction:column;min-width:150px;min-height:110px;max-width:420px;max-height:420px;border-radius:4px 4px 4px 14px;background:#ffe680;color:#2c2610;box-shadow:0 12px 26px -10px rgba(0,0,0,.5),0 1px 2px rgba(0,0,0,.2);resize:both;overflow:hidden;touch-action:none}
.os-note[data-c=pink]{background:#ffc4d6}.os-note[data-c=blue]{background:#bfe0ff}.os-note[data-c=green]{background:#c9efc0}
.os-note header{display:flex;align-items:center;height:26px;flex:none;background:rgba(0,0,0,.07);cursor:grab;padding:0 2px 0 8px}
.os-note-t{flex:1;min-width:0;border:0;background:none;font:700 12px "Public Sans",sans-serif;color:inherit;outline:none;cursor:inherit;padding:2px 0}.os-note-t:focus{cursor:text;background:rgba(255,255,255,.5);border-radius:3px}
.os-note header button{width:22px;height:22px;border:0;background:none;border-radius:5px;display:grid;place-items:center;cursor:pointer;color:inherit;opacity:.45}.os-note header button:hover{opacity:1;background:rgba(0,0,0,.1)}.os-note header svg{width:12px;height:12px;stroke-width:2.2}
.os-note textarea{flex:1;border:0;background:none;resize:none;outline:none;padding:8px 10px;font:500 13px/1.45 "Public Sans",sans-serif;color:inherit}

/* ---------- switcher, lock, screen saver, boot ---------- */
.os-switch{position:absolute;inset:0;z-index:40005;display:grid;place-content:center;justify-items:center;gap:12px;background:rgba(4,10,22,.36);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);animation:olIn .1s ease-out}
.os-switch[hidden]{display:none}
.os-swin{display:flex;gap:8px;padding:14px;max-width:calc(100vw - 60px);overflow:auto;background:var(--os-pop);border:1px solid var(--os-bd);border-radius:20px;box-shadow:var(--os-sh2)}
.os-swin button{--ts:56px;display:flex;flex-direction:column;align-items:center;gap:7px;width:104px;flex:none;border:2px solid transparent;background:none;border-radius:14px;padding:12px 6px 8px;cursor:pointer;color:var(--ink)}
.os-swin button b{font-size:12.5px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.os-swin button small{font-size:11px;color:var(--os-mut);margin-top:-5px}
.os-swin button.on{background:var(--os-sel);border-color:var(--os-acc)}
.os-switch p{margin:0;color:#e6ecf5;font-size:12.5px;text-shadow:0 1px 3px rgba(0,0,0,.6)}
.os-lock{position:absolute;inset:0;z-index:40030;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:9vh 20px 12vh;color:#fff;background:rgba(6,12,26,.42);backdrop-filter:blur(26px) saturate(1.3);-webkit-backdrop-filter:blur(26px) saturate(1.3);animation:lockIn .28s ease-out}
.os-lock[hidden]{display:none}@keyframes lockIn{from{opacity:0;backdrop-filter:blur(0)}}
.os-lock.out{opacity:0;transform:translateY(-30px);transition:opacity .24s,transform .24s}
.os-lock-c{text-align:center}.os-lock-t{display:block;font:300 clamp(64px,11vw,112px)/1 "Public Sans",sans-serif;letter-spacing:-.03em;font-variant-numeric:tabular-nums;text-shadow:0 4px 30px rgba(0,0,0,.35)}
.os-lock-d{display:block;margin-top:8px;font-size:19px;font-weight:500;opacity:.92}
.os-lock-u{display:flex;flex-direction:column;align-items:center;gap:6px}.os-lock-u>b{font-size:17px}.os-lock-u>small{opacity:.75;font-size:13px;margin-top:-4px}
.os-lock-av{width:72px;height:72px;border-radius:50%;display:grid;place-items:center;font:700 24px "Public Sans",sans-serif;background:linear-gradient(150deg,color-mix(in srgb,var(--os-acc) 80%,#fff),var(--os-acc));box-shadow:0 10px 30px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.4);margin-bottom:4px}
.os-lock label{display:flex;align-items:center;margin-top:10px;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.3);border-radius:22px;padding:3px 3px 3px 16px;width:250px}
.os-lock label:focus-within{border-color:#fff;background:rgba(255,255,255,.22)}
.os-lock input{flex:1;min-width:0;border:0;background:none;outline:none;color:#fff;font:500 14px "Public Sans",sans-serif}.os-lock input::placeholder{color:rgba(255,255,255,.6)}
.os-lock label button{width:32px;height:32px;border-radius:50%;border:0;background:rgba(255,255,255,.9);color:#16202d;display:grid;place-items:center;cursor:pointer}.os-lock label button svg{width:16px;height:16px;stroke-width:2.2}
.os-lock-h{margin:6px 0 0;font-size:12px;opacity:.7}
.os-lock.shake .os-lock-u label{animation:lockShake .34s}@keyframes lockShake{20%{transform:translateX(-9px)}40%{transform:translateX(8px)}60%{transform:translateX(-6px)}80%{transform:translateX(4px)}}
.os-saver{position:absolute;inset:0;z-index:40040;width:100%;height:100%;cursor:none;background:#04070d}.os-saver[hidden]{display:none}
.os-trail{position:absolute;inset:0;z-index:40015;width:100%;height:100%;pointer-events:none}.os-trail[hidden]{display:none}
.os-boot{position:absolute;inset:0;z-index:40050;display:grid;place-content:center;justify-items:center;gap:14px;background:#070d1a;color:#fff;pointer-events:none;transition:opacity .25s}
.os-boot[hidden]{display:none}.os-boot.out{opacity:0}.os-boot>b{font:750 22px "Public Sans",sans-serif;letter-spacing:.02em}.os-boot small{font-size:12px;opacity:.55}
.os-boot i{display:block;width:190px;height:4px;border-radius:2px;background:rgba(255,255,255,.16);overflow:hidden}.os-boot u{display:block;height:100%;width:100%;background:#e2c36a;border-radius:2px;transform-origin:0 50%;animation:bootBar 1s cubic-bezier(.3,0,.3,1) both}
@keyframes bootBar{from{transform:scaleX(0)}40%{transform:scaleX(.35)}70%{transform:scaleX(.6)}to{transform:scaleX(1)}}

/* ---------- wallpapers ---------- */
.os-bgc{position:absolute;inset:0;width:100%;height:100%;z-index:0}.os-bgc[hidden]{display:none}
.os-bgfx{position:absolute;inset:0;z-index:0;overflow:hidden;pointer-events:none;display:none}
.os[data-wall=contour] .os-bg,.os-wall.w-contour{background-image:${W2.contour}}
.os[data-wall=blueprint] .os-bg,.os-wall.w-blueprint{background-image:${W2.blueprint}}
.os[data-wall=accent] .os-bg,.os-wall.w-accent{background:radial-gradient(120% 90% at 15% 10%,color-mix(in srgb,var(--os-acc) 70%,#fff) 0,transparent 55%),radial-gradient(100% 100% at 90% 95%,color-mix(in srgb,var(--os-acc) 55%,#000) 0,transparent 60%),linear-gradient(140deg,var(--os-acc),color-mix(in srgb,var(--os-acc) 45%,#0a1020))}
.os[data-wall=aurora] .os-bg,.os-wall.w-aurora{background:radial-gradient(60% 50% at 25% 30%,#1fd6a6aa 0,transparent 70%),radial-gradient(55% 55% at 75% 25%,#7a5be6aa 0,transparent 70%),radial-gradient(70% 50% at 55% 85%,#2f6fed99 0,transparent 70%),#080d22}
.os[data-wall=aurora] .os-bgfx,.os[data-wall=radar] .os-bgfx{display:block}
.os[data-wall=aurora] .os-bgfx::before,.os[data-wall=aurora] .os-bgfx::after{content:"";position:absolute;width:70%;height:70%;border-radius:50%;filter:blur(70px);opacity:.75;will-change:transform}
.os[data-wall=aurora] .os-bgfx::before{left:-10%;top:-20%;background:radial-gradient(closest-side,#25e0b0,transparent);animation:aur1 26s ease-in-out infinite alternate}
.os[data-wall=aurora] .os-bgfx::after{right:-15%;bottom:-25%;background:radial-gradient(closest-side,#a06bff,transparent);animation:aur2 32s ease-in-out infinite alternate}
@keyframes aur1{to{transform:translate(55%,45%) scale(1.25)}}@keyframes aur2{to{transform:translate(-50%,-40%) scale(.8)}}
.os[data-wall=radar] .os-bg,.os-wall.w-radar{background:repeating-radial-gradient(circle at 50% 50%,transparent 0 68px,rgba(90,230,160,.16) 68px 69.5px),linear-gradient(90deg,transparent calc(50% - .75px),rgba(90,230,160,.16) calc(50% - .75px) calc(50% + .75px),transparent calc(50% + .75px)),linear-gradient(0deg,transparent calc(50% - .75px),rgba(90,230,160,.16) calc(50% - .75px) calc(50% + .75px),transparent calc(50% + .75px)),radial-gradient(circle at 50% 50%,#0d3328,#04120f 75%)}
.os[data-wall=radar] .os-bgfx::before{content:"";position:absolute;left:50%;top:50%;width:160vmax;height:160vmax;margin:-80vmax 0 0 -80vmax;background:conic-gradient(from 0deg,rgba(90,230,160,.34),transparent 16%,transparent);animation:radar 7s linear infinite;will-change:transform}
.os[data-wall=radar] .os-bgfx::after{content:"";position:absolute;left:62%;top:36%;width:8px;height:8px;border-radius:50%;background:#7dffbd;box-shadow:0 0 14px 4px rgba(90,230,160,.6),-190px 210px 0 -1px #7dffbd,-320px -40px 0 -2px #7dffbd;animation:blip 7s ease-out infinite}
@keyframes radar{to{transform:rotate(360deg)}}@keyframes blip{0%,12%{opacity:1}70%,100%{opacity:.12}}
.os-wall.w-dc{background:linear-gradient(180deg,#3d5fa8 0,#f0a070 62%,#22304f 63%,#101a30)}
.os-wall.w-petals{background:radial-gradient(circle at 70% 30%,#ff9cc0 0 7%,transparent 8%),radial-gradient(circle at 30% 60%,#ffb6d0 0 5%,transparent 6%),radial-gradient(circle at 55% 75%,#ff9cc0 0 4%,transparent 5%),linear-gradient(135deg,#f7dbe6,#c9d8ee)}
.os-wall.w-stars{background:radial-gradient(circle at 20% 30%,#fff 0 1.5%,transparent 2%),radial-gradient(circle at 60% 20%,#fff 0 1%,transparent 1.6%),radial-gradient(circle at 80% 55%,#ffe2b0 0 1.4%,transparent 2%),radial-gradient(circle at 40% 70%,#fff 0 1%,transparent 1.6%),linear-gradient(180deg,#050816,#27224a)}
.os[data-wall=petals] .os-bg{background:#f2c4d6}.os[data-wall=stars] .os-bg{background:#0a1028}.os[data-wall=dc] .os-bg{background:linear-gradient(180deg,#27406f,#0b1830)}

/* ---------- settings ---------- */
.st{padding:24px clamp(18px,3vw,34px) 44px;max-width:860px}.st-h{font:700 24px var(--serif);margin:0 0 16px}.st-h2{font-size:12.5px;font-weight:700;color:var(--os-mut);margin:20px 4px 7px;letter-spacing:.01em}
.st-p{margin:-6px 2px 14px;color:var(--os-mut);font-size:13.5px;max-width:64ch}
.st-c{border-radius:14px;padding:2px 16px;box-shadow:0 1px 2px rgba(3,10,25,.04)}
.st-r{min-height:34px;padding:11px 0}.st-r>span:first-child{min-width:0}.st-r b{font-weight:650;font-size:14px}.st-r small{margin-top:1px;line-height:1.4;max-width:56ch}
.st-r select,.st-in{font:inherit;font-size:13.5px;padding:6px 10px;border-radius:9px;border:1px solid var(--os-bd);background:var(--os-wb);color:var(--ink);min-width:150px}.st-r select:disabled{opacity:.5}
.st-in:focus,.st-r select:focus{outline:2px solid var(--os-ring);outline-offset:1px}
.osw-sw{flex:none;width:42px;height:24px;border-radius:12px;border:0;padding:2px;background:light-dark(#c9d0da,#3a4860);cursor:pointer;transition:background .16s}
.osw-sw i{display:block;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:transform .16s cubic-bezier(.3,1.3,.5,1)}
.osw-sw.on{background:var(--os-acc)}.osw-sw.on i{transform:translateX(18px)}
.st-acc{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}.st-acc button{width:26px;height:26px;border-radius:50%;border:0;background:var(--c);cursor:pointer;box-shadow:inset 0 0 0 1px rgba(0,0,0,.12);transition:transform .12s}
.st-acc button:hover{transform:scale(1.12)}.st-acc button.on{box-shadow:0 0 0 2px var(--os-wb),0 0 0 4.5px var(--c)}
.st-range{display:flex;align-items:center;gap:10px}.st-range input{width:170px;accent-color:var(--os-acc)}.st-range output{min-width:38px;text-align:right;font-size:13px;font-weight:600;font-variant-numeric:tabular-nums}
.st-walls{grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:10px;margin-top:4px}
.st-wall{border-radius:12px;padding:4px;transition:border-color .12s,transform .12s;color:var(--ink)}.st-wall:hover{transform:translateY(-2px)}.st-wall i{height:78px;border-radius:8px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)}
.st-wall span{padding:0 2px 2px}.st-wall em{font-style:normal;font-size:10.5px;font-weight:700;color:var(--os-acc);margin-left:3px}
.st-btns{display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end}.st-btns .obtn svg{width:14px;height:14px}
.st-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:2px}.st-chips .obtn{font-weight:550}.st-chips .obtn .otile{--ts0:18px;border-radius:5px;box-shadow:none}.st-chips .obtn.pri .otile{box-shadow:0 0 0 1px rgba(255,255,255,.5)}
.st-il{display:flex;align-items:center;gap:12px;min-width:0;--di:30px}.st-il .os-dii,.st-il .os-dia{flex:none;box-shadow:none}.st-il .os-dia{--ts:30px}.st-il .os-dii svg{stroke:#fff}.st-il .os-dii.file svg{stroke:var(--c)}.st-il .os-dii.fold b{display:none}
.st-warn{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;border-radius:12px;margin-bottom:14px;background:color-mix(in srgb,var(--amber) 14%,transparent);border:1px solid color-mix(in srgb,var(--amber) 40%,transparent);font-size:13.5px}
.st-kbd{font:600 12.5px ui-monospace,Menlo,Consolas,monospace;padding:4px 10px;border-radius:7px;border:1px solid var(--os-bd);border-bottom-width:2px;background:var(--os-side);white-space:nowrap}.st-kbd.rec{border-color:var(--os-acc);color:var(--os-acc);animation:recPulse 1s ease-in-out infinite}
@keyframes recPulse{50%{opacity:.55}}
.st-savers{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-top:4px}
.st-saver{display:flex;flex-direction:column;gap:3px;text-align:left;border:2px solid transparent;background:none;border-radius:12px;padding:4px;cursor:pointer;color:var(--ink)}.st-saver.on{border-color:var(--os-acc)}
.st-saver i{display:block;height:74px;border-radius:8px;background:#04070d;margin-bottom:3px;position:relative;overflow:hidden}.st-saver b{font-size:13px;padding:0 2px}.st-saver small{font-size:11.5px;color:var(--os-mut);padding:0 2px 2px;line-height:1.35}
.st-saver i.sv-stars{background:radial-gradient(circle at 50% 50%,#fff 0 1px,transparent 2px),repeating-conic-gradient(from 10deg at 50% 50%,transparent 0 9deg,rgba(190,215,255,.5) 9deg 9.6deg),#04070d}
.st-saver i.sv-bounce::after{content:"GovOS";position:absolute;left:18%;top:38%;font:800 15px "Public Sans",sans-serif;font-style:normal;color:#e7c46a}
.st-saver i.sv-tape{background:linear-gradient(90deg,transparent 20%,#d9484d 20% 26%,transparent 26%),linear-gradient(0deg,transparent 30%,#b3322a 30% 38%,transparent 38%),linear-gradient(90deg,transparent 62%,#e7b54a 62% 68%,transparent 68%),linear-gradient(0deg,transparent 66%,#d9484d 66% 74%,transparent 74%),#04070d}
.st-saver i.sv-none{background:repeating-linear-gradient(135deg,light-dark(#e6e9ee,#1c2638) 0 8px,light-dark(#f2f4f7,#222e44) 8px 16px)}
.st-disk{display:flex;height:16px;border-radius:8px;overflow:hidden;background:light-dark(#e6e9ee,#0f1828);margin-top:8px;gap:1px}.st-disk i{display:block;height:100%}
.st-about{gap:22px;padding:20px 22px}.st-about b{font:700 20px var(--serif)}.st-about p{margin:3px 0;max-width:52ch}
.st-pc{position:relative;width:120px;height:92px;flex:none}.st-pc i{position:absolute;left:14px;right:14px;top:6px;height:58px;border-radius:6px;background:linear-gradient(140deg,var(--os-acc),#0c1830);border:4px solid light-dark(#3a4352,#aab4c4);box-shadow:var(--os-sh1)}
.st-pc u{position:absolute;left:0;right:0;top:70px;height:8px;border-radius:2px 2px 8px 8px;background:light-dark(#8a94a3,#7c8799)}
.st-pc.m0 i{border-color:#8a8474;border-width:6px;transform:rotate(-2deg);filter:saturate(.5)}.st-pc.m0 u{background:#8a8474;height:11px}
.st-pc:is(.m3,.m4,.m5) u{left:46px;right:46px;top:68px;height:14px;border-radius:0}.st-pc:is(.m3,.m4,.m5)::after{content:"";position:absolute;left:30px;right:30px;top:82px;height:5px;border-radius:3px;background:light-dark(#8a94a3,#7c8799)}
.st-pc:is(.m3,.m4,.m5) i{left:2px;right:2px;top:0;height:64px}.st-pc.m5 i{box-shadow:-34px 6px 0 -8px light-dark(#3a4352,#aab4c4),34px 6px 0 -8px light-dark(#3a4352,#aab4c4),var(--os-sh1)}
.st-specs{display:grid;grid-template-columns:max-content 1fr;gap:9px 22px;margin:12px 0;font-size:13.5px}.st-specs dt{color:var(--os-mut);font-weight:600}.st-specs dd{margin:0}
.st-up.had b,.st-up.had small{opacity:.55}.st-up.now b{color:var(--os-acc)}

/* ---------- terminal and Red Tape ---------- */
.osw[data-app=terminal] .osw-main{background:#0c121d}
.tm{overflow:auto;padding:12px 16px 16px;background:#0c121d;color:#d5dde9;font:13px/1.55 ui-monospace,"SF Mono",Menlo,Consolas,monospace;scrollbar-width:thin;cursor:text}
.tm pre{margin:0;font:inherit;white-space:pre-wrap;word-break:break-word}.tm .cmd{color:#8fa3bf}.tm .bad{color:#ff8a8a}.tm .good{color:#7ee2a8}.tm .gold{color:#e7c46a}
.tm-in{display:flex;gap:8px;align-items:center;margin-top:2px}.tm-in span{color:#7ee2a8;white-space:nowrap}.tm-in input{flex:1;min-width:0;border:0;background:none;outline:none;color:#fff;font:inherit;caret-color:#e7c46a;padding:0}
.rt{display:flex;flex-direction:column;min-height:0;background:#0a111d;color:#dfe6f1}
.rt-bar{flex:none;display:flex;align-items:center;gap:16px;padding:8px 12px;font-size:13px;border-bottom:1px solid rgba(255,255,255,.08)}.rt-bar b{font-size:15px;margin-left:4px}.rt-bar .obtn{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.14);color:#fff}
.rt-box{flex:1;min-height:0;display:grid;place-items:center;padding:4px}.rt canvas{border-radius:8px;box-shadow:0 0 0 1px rgba(255,255,255,.1)}
.rt-hint{flex:none;margin:0;padding:6px 12px 9px;font-size:12px;color:#8fa0b8;text-align:center}

/* ---------- launcher, notifications, panels: polish ---------- */
.os-launch{background:rgba(4,10,22,.36);backdrop-filter:blur(14px) saturate(1.2);-webkit-backdrop-filter:blur(14px) saturate(1.2)}
.os-lbox{border-radius:20px;background:var(--os-pop);backdrop-filter:blur(30px);-webkit-backdrop-filter:blur(30px);box-shadow:0 40px 100px -24px rgba(0,0,0,.7),0 0 0 1px light-dark(rgba(16,32,64,.1),rgba(255,255,255,.1))}
.os-lgrid{grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:2px}
.os-la{--ts:48px;border-radius:14px;padding:11px 6px 9px;transition:background .1s}.os-la b{font-size:13px}.os-la small{min-height:2.6em}
.os-la.sel{box-shadow:inset 0 0 0 2px var(--os-ring)}.os-la:focus-visible{outline:2px solid var(--os-ring)}
.os-lhits button.sel{background:var(--os-sel)}
.os-toast{border-radius:15px;background:var(--os-pop);backdrop-filter:blur(26px) saturate(1.5);-webkit-backdrop-filter:blur(26px) saturate(1.5);box-shadow:0 16px 38px -12px rgba(0,0,0,.5),0 0 0 1px light-dark(rgba(16,32,64,.08),rgba(255,255,255,.08));border:0;padding:12px 14px}
.os-toast.good{box-shadow:inset 3px 0 0 var(--green),0 16px 38px -12px rgba(0,0,0,.5),0 0 0 1px light-dark(rgba(16,32,64,.08),rgba(255,255,255,.08))}.os-toast.bad{box-shadow:inset 3px 0 0 var(--red),0 16px 38px -12px rgba(0,0,0,.5),0 0 0 1px light-dark(rgba(16,32,64,.08),rgba(255,255,255,.08))}
.os-toasts{top:12px;right:12px}
.os-panel{border-radius:18px;background:var(--os-pop);backdrop-filter:blur(30px) saturate(1.5);-webkit-backdrop-filter:blur(30px) saturate(1.5);box-shadow:0 30px 70px -18px rgba(0,0,0,.6),0 0 0 1px light-dark(rgba(16,32,64,.08),rgba(255,255,255,.08));border:0;padding:14px}
.os-n{border-radius:13px}.os-cc-walls{grid-template-columns:repeat(5,1fr)}.os-cc-walls i{height:36px}
.os-cc-row2 .obtn{flex:1;justify-content:center}
.os-ti.os-sd svg{width:15px;height:15px}
@media (prefers-reduced-motion:reduce){.os-bgfx::before,.os-bgfx::after{animation:none!important}}
.oseg button{white-space:nowrap}
`;
