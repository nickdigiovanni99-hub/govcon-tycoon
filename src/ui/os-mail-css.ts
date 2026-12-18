// Styles for Dispatch, Calendar, Bindery and Relay additions. Injected once by css() in os-kit-mail.ts.
export const MAIL_CSS = `
canvas.av.mav{width:30px;height:30px;flex:none;border-radius:50%;background:light-dark(#e3e8ef,#22314a);object-fit:cover}
canvas.av.mav.sm{width:26px;height:26px}canvas.av.mav.lg{width:40px;height:40px}
.avw{position:relative;display:inline-flex;flex:none;line-height:0}.avw>.pres{position:absolute;right:-1px;bottom:-1px;box-shadow:0 0 0 2px light-dark(#fff,#16213a)}
.avw.avlg>.pres{width:12px;height:12px}.avw>.pres.offline{background:light-dark(#fff,#16213a);box-shadow:inset 0 0 0 2px #8b95a7,0 0 0 2px light-dark(#fff,#16213a)}
.oav.grp{background:linear-gradient(150deg,#6475ef,#3a46b8)}.oav.grp svg{width:16px;height:16px;fill:none;stroke:#fff;stroke-width:1.8}
.oside-i.sub{padding-left:26px;min-height:28px;font-size:13px}.oside-i.warn{color:var(--amber)}.oside-i.warn>svg{opacity:1}
.warnt{color:var(--amber);font-weight:650}
.ml{grid-template-columns:minmax(300px,36%) minmax(0,1fr)}
.ml-n{font-style:normal;font-size:11px;font-weight:700;margin-left:6px;padding:0 6px;border-radius:8px;background:light-dark(#e3e8ef,#26344c);color:var(--os-mut)}
.ml-clip{display:inline-grid;vertical-align:-2px;margin-right:4px;color:var(--amber)}.ml-clip svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:2}
.ml-row .oav,.ml-row canvas{margin-top:2px}
.ml-doc{max-width:780px}
.ml-att{display:flex;align-items:center;gap:10px;flex-wrap:wrap;border:1px solid var(--os-bd);border-radius:10px;padding:10px 12px;margin:14px 0;background:var(--os-side)}
.ml-att.todo{border-color:color-mix(in srgb,var(--amber) 55%,var(--os-bd));background:color-mix(in srgb,var(--amber) 7%,var(--os-wb))}
.ml-att.gone{opacity:.7}
.ml-att-n{flex:1;min-width:180px;display:flex;flex-direction:column}.ml-att-n b{font-size:13.5px;overflow-wrap:anywhere}.ml-att-n small{font-size:12px;color:var(--os-mut)}
.ml-peek{margin:0 0 14px}
.pdfp{background:#fffefb;color:#1c2330;border:1px solid var(--os-bd);border-radius:4px;padding:22px 24px;font:14px/1.6 var(--serif);box-shadow:0 1px 3px rgba(0,0,0,.08)}
.pdfp .q-title h1{font-size:20px}.pdfp .q-stamp{font-size:12px}.pdfp .q-sec h3{font-size:14px}.pdfp .odl{font:13px "Public Sans",sans-serif;color:#1c2330}.pdfp .odl dt{color:#6b7280}
.bn-prev .pdfp{padding:16px 16px;font-size:13px}.bn-prev .pdfp .q-title h1{font-size:17px}.bn-prev .pdfp .q-stamp{position:static;display:inline-block;margin-top:8px;transform:rotate(-3deg)}
.dpage .odl dt{color:#6b7280}.dpage .odl{color:#1c2330}
.dtbl{width:100%;border-collapse:collapse;font:13px "Public Sans",sans-serif;margin:6px 0}.dtbl th{text-align:left;font-size:11.5px;color:#6b7280;border-bottom:1.5px solid #13284a;padding:4px 8px 4px 0}.dtbl td{border-bottom:1px solid #e6e9ee;padding:5px 8px 5px 0;vertical-align:top}
.dnote{font:12.5px "Public Sans",sans-serif;color:#6b7280;margin-top:8px}
.ml-thr{margin-top:18px;display:flex;flex-direction:column;gap:6px}
.ml-msg{border:1px solid var(--os-bd);border-radius:10px;background:var(--os-wb);overflow:hidden}
.ml-msg.unread{border-left:3px solid var(--os-acc)}.ml-msg.idle .ml-msg-h em{color:var(--red)}
.ml-msg-h{display:flex;align-items:center;gap:10px;width:100%;border:0;background:none;padding:8px 12px;text-align:left;cursor:pointer;color:var(--ink)}
.ml-msg-h.static{cursor:default}.ml-msg-h:not(.static):hover{background:var(--os-hov)}
.ml-msg-h>span{display:flex;flex-direction:column;min-width:0;flex:0 0 190px}.ml-msg-h b{font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ml-msg-h small{font-size:11.5px;color:var(--os-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ml-msg-h.static>span{flex:1}
.ml-msg-h em{flex:1;min-width:0;font-style:normal;font-size:13px;color:var(--os-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ml-msg-h>svg{width:15px;height:15px;flex:none;fill:none;stroke:var(--os-mut);stroke-width:2}.ml-msg-h time{font-size:11.5px;color:var(--os-mut)}
.ml-msg-b{padding:4px 16px 12px 52px;border-top:1px solid var(--os-bd)}.ml-msg-b .ml-body{padding-top:10px}
.ml-sent{margin:12px 0 0 40px;border-left:3px solid var(--os-acc);background:color-mix(in srgb,var(--os-acc) 7%,var(--os-wb));border-radius:0 10px 10px 0;padding:9px 14px}
.ml-sent b{font-size:12.5px}.ml-sent time{font-size:11.5px;color:var(--os-mut);margin-left:8px}.ml-sent p{margin:4px 0 0;font-size:14px;line-height:1.5}.ml-sent small{display:block;margin-top:4px;color:var(--os-mut);font-size:12px}
.ml-reply{margin-top:18px;border-top:1px solid var(--os-bd);padding-top:12px}.ml-reply>p{margin:0 0 8px;font-size:12px;font-weight:700;color:var(--os-mut)}
.ml-reply .rl-replies{gap:7px}.ml-reply .rl-chip{max-width:260px;padding:6px 12px}
.bn-cr{border:0;background:none;padding:0 2px;font:inherit;color:var(--os-mut);cursor:pointer;border-radius:4px}.bn-cr:hover{color:var(--os-acc);text-decoration:underline}
.bn-fq{margin:0 0 10px;max-width:320px;flex:none}
.bn-row.dir b{font-weight:650}.bn-ic.k-folder{color:#7a5fd0;background:color-mix(in srgb,#8b6ae6 15%,transparent)}
.bn-pager{display:flex;align-items:center;gap:12px;justify-content:center;padding:14px 0;font-size:12.5px;color:var(--os-mut)}
.bn-ul{margin:4px 0 8px;padding-left:18px}.bn-ul li{margin-bottom:4px;line-height:1.45}
.bn{grid-template-columns:minmax(0,1fr) clamp(300px,34%,440px)}
.sl-fun{gap:2cqi}.sl-fun .ofun-r{grid-template-columns:22cqi 1fr 5cqi 12cqi;font-size:2.6cqi;gap:2cqi}.sl-fun .ofun-b{height:2.6cqi;border-radius:1.3cqi;background:#edf0f4}.sl-fun .ofun-r small{font-size:2.3cqi;color:#6b7280}
.sl-tbl{width:100%;border-collapse:collapse;font-size:2.2cqi}.sl-tbl th{text-align:left;color:#6b7280;font-size:1.9cqi;border-bottom:.3cqi solid #13284a;padding:.8cqi 1.2cqi .8cqi 0}.sl-tbl td{padding:1cqi 1.2cqi 1cqi 0;border-bottom:.15cqi solid #e6e9ee}.sl-tbl .num{text-align:right}.sl-tbl tr.warn td:first-child{color:#b3322a;font-weight:700}
.sl-cp{display:flex;align-items:flex-end;gap:1.2cqi;height:14cqi;margin-top:2cqi}.sl-cp i{flex:0 0 5cqi;border-radius:.8cqi .8cqi 0 0;background:#1f5fae;display:block}.sl-cp i.r1,.sl-cp i.r2{background:#c0392b}.sl-cp i.r3{background:#c9a23a}.sl-cp i.r4,.sl-cp i.r5{background:#1f7a50}
.wkrep p{margin:6px 0;font-size:13px;line-height:1.5}
.clw{display:grid;grid-template-columns:minmax(0,1fr);height:100%;min-height:0}.clw.has{grid-template-columns:minmax(0,1fr) clamp(300px,32%,400px)}.clw>.cl{min-height:0}
.cl-pane{border-left:1px solid var(--os-bd);background:var(--os-side);overflow:auto;padding:12px 14px 24px;scrollbar-width:thin}
.cl-pane-h{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}.cl-pane-h .obtn{padding:4px 6px}
.cl-mt{position:absolute;left:3px;right:3px;z-index:1;border:0;border-left:3px solid #c4532b;border-radius:5px;background:color-mix(in srgb,#f08a5b 26%,var(--os-wb));color:var(--ink);text-align:left;padding:1px 5px;cursor:pointer;overflow:hidden;display:flex;flex-flow:row wrap;align-content:flex-start;align-items:baseline;column-gap:5px;min-height:20px;box-sizing:border-box}
.cl-mt>*{flex:none;max-width:100%}.cl-mt b{font-size:10.5px;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cl-mt small{font-size:9.5px;color:var(--os-mut);line-height:1.1}
.cl-mt:hover,.cl-mt.on{outline:2px solid var(--os-acc);z-index:3}
.cl-mt.st-inv{border-left-style:dashed;background:repeating-linear-gradient(135deg,color-mix(in srgb,#f08a5b 22%,var(--os-wb)) 0 6px,var(--os-wb) 6px 12px)}
.cl-mt.st-del{border-left-color:#8b6ae6;background:color-mix(in srgb,#8b6ae6 20%,var(--os-wb))}
.cl-mt.st-done{border-left-color:var(--green);background:color-mix(in srgb,var(--green) 14%,var(--os-wb));opacity:.85}
.cl-mt.st-miss{border-left-color:var(--red);background:color-mix(in srgb,var(--red) 14%,var(--os-wb))}.cl-mt.st-dec{opacity:.45;text-decoration:line-through}
.cl-ev.team{border-left-color:#8b6ae6;background:color-mix(in srgb,#8b6ae6 10%,var(--os-wb))}
.cl-key i.mt{background:#f08a5b}
.cl-mrow{display:grid;grid-template-columns:52px 1fr;gap:6px;width:100%;border:0;background:none;text-align:left;padding:6px;border-radius:7px;cursor:pointer;font-size:12px;color:var(--ink);border-left:3px solid transparent}
.cl-mrow:hover{background:var(--os-hov)}.cl-mrow.on{background:var(--os-sel)}.cl-mrow time{color:var(--os-mut);font-weight:600}.cl-mrow b{display:block;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cl-mrow small{display:block;color:var(--os-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cl-mrow>span{min-width:0}
.cl-mrow.st-inv{border-left-color:#e07a3f}.cl-mrow.st-miss b{color:var(--red)}
.cl-mrow.nmeet{grid-template-columns:52px 1fr auto;align-items:center;cursor:default;border-left-color:#2f7de1}.cl-mrow.nmeet span{min-width:0}.cl-ev.a-net{border-left-color:#2f7de1;background:color-mix(in srgb,#2f7de1 10%,var(--os-wb))}
.oside-h .ocnt{margin-left:6px;vertical-align:1px}
.mt-card{border:1px solid var(--os-bd);border-radius:12px;background:var(--os-wb);padding:12px 14px;margin:12px 0}
.mt-card.st-inv{border-color:color-mix(in srgb,#e07a3f 60%,var(--os-bd))}
.mt-card header{display:flex;align-items:flex-start;gap:10px}.mt-card header>span:nth-child(2){flex:1;min-width:0;display:flex;flex-direction:column}.mt-card header b{font-size:14px;line-height:1.3}.mt-card header small{font-size:12px;color:var(--os-mut)}
.mt-ic{width:30px;height:30px;border-radius:8px;display:grid;place-items:center;background:color-mix(in srgb,#f08a5b 18%,transparent);color:#c4532b;flex:none}.mt-ic svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8}
.mt-card .odl{font-size:13px;margin:10px 0 4px;grid-template-columns:86px 1fr}.mt-card .odl dd{line-height:1.45}
.mt-note{font-size:12.5px;color:var(--os-mut);margin:8px 0 0;line-height:1.45}.mt-note.bad{color:var(--red);font-weight:600}
.mt-acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}
.mt-del{margin-top:10px;border-top:1px solid var(--os-bd);padding-top:8px}.mt-del>p{margin:0 0 6px;font-size:12px;color:var(--os-mut)}
.mt-dl{display:flex;align-items:center;gap:9px;width:100%;border:0;background:none;padding:5px 6px;border-radius:8px;cursor:pointer;text-align:left;color:var(--ink)}.mt-dl:hover{background:var(--os-hov)}
.mt-dl>span{flex:1;min-width:0;display:flex;flex-direction:column}.mt-dl b{font-size:13px}.mt-dl small{font-size:11.5px;color:var(--os-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mt-dl em{font-style:normal;font-weight:700;font-size:13px;color:var(--os-acc)}
.nm{display:grid;grid-template-columns:minmax(330px,42%) minmax(0,1fr);height:100%;min-height:0}
.nm-l{display:grid;grid-template-columns:150px minmax(0,1fr);border-right:1px solid var(--os-bd);min-height:0}
.nm-grps{overflow:auto;padding:8px 6px;border-right:1px solid var(--os-bd);background:var(--os-side);scrollbar-width:thin}
.nm-grps button{display:flex;justify-content:space-between;align-items:center;gap:6px;width:100%;border:0;background:none;text-align:left;padding:6px 8px;border-radius:7px;font-size:12.5px;font-weight:550;cursor:pointer;color:var(--ink);line-height:1.25}
.nm-grps button:hover{background:var(--os-hov)}.nm-grps button.on{background:var(--os-sel);font-weight:700}.nm-grps i{font-style:normal;font-size:11px;color:var(--os-mut)}
.nm-types{overflow:auto;padding:8px;display:flex;flex-direction:column;gap:6px;scrollbar-width:thin}
.nm-type{border:1px solid var(--os-bd);background:var(--os-wb);border-radius:10px;padding:8px 11px;text-align:left;cursor:pointer;color:var(--ink)}
.nm-type:hover{border-color:var(--os-acc)}.nm-type.on{border-color:var(--os-acc);background:color-mix(in srgb,var(--os-acc) 8%,var(--os-wb));box-shadow:0 0 0 1px var(--os-acc)}
.nm-type b{font-size:13.5px;display:block}.nm-type small{font-size:11.5px;color:var(--os-mut)}.nm-type p{margin:4px 0 0;font-size:12.5px;line-height:1.4;color:var(--os-mut)}
.nm-type.no{opacity:.6}.nm-type.no p{color:var(--amber)}
.nm-r{overflow:auto;padding:16px 22px 30px;scrollbar-width:thin}
.nm-r header h2{font:700 20px/1.2 var(--serif);margin:0 0 4px}.nm-r header p{margin:0 0 6px;font-size:13.5px;color:var(--os-mut);line-height:1.45}
.nm-r h3{font-size:12px;font-weight:700;color:var(--os-mut);margin:16px 0 6px}.nm-r h3 i{font-style:normal;color:var(--os-acc);margin-left:6px}
.nm-list{max-height:200px;overflow:auto;border:1px solid var(--os-bd);border-radius:10px;scrollbar-width:thin;background:var(--os-wb)}
.nm-opt{display:flex;align-items:center;gap:9px;width:100%;border:0;border-bottom:1px solid var(--os-bd);background:none;text-align:left;padding:6px 10px;cursor:pointer;color:var(--ink);flex-wrap:wrap}
.nm-opt:not(.p){flex-direction:column;align-items:flex-start;gap:0}.nm-opt:last-child{border-bottom:0}
.nm-opt:hover:not(:disabled){background:var(--os-hov)}.nm-opt.on{background:var(--os-sel)}.nm-opt:disabled{opacity:.55;cursor:default}
.nm-opt b{font-size:13px}.nm-opt small{font-size:11.5px;color:var(--os-mut)}.nm-opt.p>span{flex:1;min-width:0;display:flex;flex-direction:column}.nm-opt.p>svg{width:16px;height:16px;fill:none;stroke:var(--os-acc);stroke-width:2.4}
.nm-pq{margin-bottom:6px;max-width:none}
.nm-slots{display:flex;flex-wrap:wrap;gap:6px}.nm-slots button{border:1px solid var(--os-bd);background:var(--os-wb);border-radius:8px;padding:5px 10px;font-size:12.5px;font-weight:600;cursor:pointer;color:var(--ink)}
.nm-slots button:hover{border-color:var(--os-acc)}.nm-slots button.on{background:var(--os-acc);border-color:var(--os-acc);color:#fff}
.nm-sum{margin-top:18px;border:1px solid var(--os-bd);border-radius:12px;padding:4px 16px 14px;background:var(--os-side)}.nm-sum ul{margin:0 0 8px;padding-left:18px;font-size:13.5px;line-height:1.5}.nm-sum .odl{font-size:13px;grid-template-columns:86px 1fr}
.rl-find{min-width:0;max-width:none;margin:2px 0 8px;flex:none}
.rl-compose{display:flex;flex-direction:column;gap:8px}
.rl-ctabs{display:flex;gap:4px;flex-wrap:wrap}.rl-ctabs button{border:0;background:none;border-radius:7px;padding:3px 9px;font-size:12px;font-weight:650;color:var(--os-mut);cursor:pointer}.rl-ctabs button.on{background:var(--os-sel);color:var(--ink)}.rl-ctabs button:hover{color:var(--ink)}
.rl-compose .rl-chip{max-width:300px;padding:6px 12px;font-size:13px}.rl-compose .rl-chip small{white-space:normal}
.rl-news{border-left:3px solid var(--os-acc);padding:2px 0 2px 10px;margin:2px 0 4px;font-size:13px;color:var(--os-mut)}.rl-b.me .rl-news{border-left-color:rgba(255,255,255,.7);color:rgba(255,255,255,.85)}
.rl-b p .rl-news b{display:block;color:inherit}
.rl-post.me>div>b{color:var(--os-acc)}
.rl-post canvas.av.mav{border-radius:50%}
.rl-new{display:flex;align-items:center;gap:8px;width:100%}
@container (max-width:760px){.nm{grid-template-columns:1fr}.nm-l{max-height:46%;border-right:0;border-bottom:1px solid var(--os-bd)}}
`;
