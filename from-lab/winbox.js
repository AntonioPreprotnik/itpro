/* WinBox-style view: connect screen, sessions, a small window manager, tables and forms built from L.SCHEMA, terminal and tools. */
(function (L) {
  'use strict';
  if (typeof document === 'undefined') return;

  L.css(`
.wb{height:100%;display:flex;flex-direction:column;background:var(--bg);font-size:14px;line-height:1.35;color:var(--ink);--wh:26px}
.ui-toast{pointer-events:none}
.wb-holder,.wb-sess,.wb-mid,.wb-main,.wb-hold,.wb-pane{flex:1;min-height:0;display:flex;flex-direction:column}
.wb-i{width:15px;height:15px;flex:none;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.wb button{min-height:var(--wh);padding:2px 9px;border-radius:4px;font-size:13px;line-height:1.3}
.wb input,.wb select,.wb textarea{min-height:var(--wh);padding:2px 7px;font-size:13px}
.wb input[type=checkbox]{width:16px;height:16px;min-height:0;margin:0;accent-color:var(--accent);flex:none}
.wb input[type=search]{width:130px}
.wb-b{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
.wb-row{display:flex;gap:8px;flex-wrap:wrap}
.wb-e{color:var(--down)}.wb-sm{font-size:13px;margin:6px 0}
.wb-tab{border:0;border-top:2px solid transparent;border-radius:0!important;background:none;white-space:nowrap;padding:3px 12px!important}
.wb button.wb-tab:hover{background:var(--panel2);border-color:transparent}.wb button.wb-tab[aria-selected=true]:hover{background:var(--panel);border-top-color:var(--accent)}
.wb-tab[aria-selected=true]{background:var(--panel);border-top-color:var(--accent);font-weight:600}
.wb-tabs{display:flex;background:var(--bg);overflow-x:auto;scrollbar-width:none;flex:none;border-bottom:1px solid var(--line)}
.wb-tabs .wb-tab,.wb-bar .wb-tab{flex:none}
.wb-bar{display:flex;gap:1px;background:var(--bg);overflow-x:auto;scrollbar-width:none;flex:none;padding:4px 8px 0}
.wb-new{display:inline-flex;align-items:center;gap:4px}
.wb-tools{display:flex;align-items:center;gap:2px;padding:4px 6px;flex:none;flex-wrap:wrap;border-bottom:1px solid var(--line);background:var(--panel);position:relative}
.wb-tools .wb-b{background:none;border-color:transparent;padding:2px 7px}
.wb-tools .wb-b:hover:not(:disabled){background:var(--panel2);border-color:var(--line)}
.wb-i-add,.wb-i-on{color:var(--up);stroke-width:2.2}.wb-i-rem,.wb-tools .wb-i-off{color:var(--down);stroke-width:2.2}
.wb-find{margin-left:auto;display:flex;align-items:center;gap:5px;color:var(--mute)}
.wb-find input{color:var(--ink)}
.wb-ck{font-size:13px;display:inline-flex;align-items:center;gap:6px;padding:0 6px;min-height:var(--wh);cursor:pointer}
.wb-touch{display:none}.wb-nar .wb-touch{display:inline-flex}
.wb-pop{position:absolute;left:6px;top:calc(100% - 2px);z-index:5;background:var(--panel);border:1px solid var(--line);border-radius:4px;box-shadow:0 6px 18px color-mix(in srgb,var(--term) 28%,transparent);min-width:140px}

.wb-scr{flex:1;min-height:0;overflow:auto;background:var(--panel);outline-offset:-2px}
.wb-tb{border-collapse:separate;border-spacing:0;font-size:13px;font-variant-numeric:tabular-nums;min-width:100%;cursor:default;user-select:none;-webkit-user-select:none}
.wb-tb th{position:sticky;top:0;z-index:1;background:var(--panel2);text-align:left;font-weight:600;font-size:12px;white-space:nowrap;padding:4px 8px;border-bottom:1px solid var(--line);border-right:1px solid var(--line)}
.wb-tb td{padding:3px 8px;white-space:nowrap;border-bottom:1px solid color-mix(in srgb,var(--line) 55%,transparent);border-right:1px solid color-mix(in srgb,var(--line) 45%,transparent);max-width:330px;overflow:hidden;text-overflow:ellipsis;height:23px}
.wb-tb td:last-child{max-width:none}
.wb button.wb-th{all:unset;cursor:pointer;font-size:12px;font-weight:600;display:block}
.wb button.wb-th:focus-visible{outline:2px solid var(--accent)}
.wb-fl{min-width:34px;color:var(--mute);font-family:var(--mono);font-size:12px}.wb-no{color:var(--mute);text-align:right!important}.wb-tb .wb-r{text-align:right}
.wb-tb .wb-cm td{border-bottom:0;padding-bottom:0;height:19px;color:var(--accent);max-width:none;border-right:0}
.wb-tb tbody:hover,.wb-tb tbody tr[data-dev]:hover{background:color-mix(in srgb,var(--panel2) 70%,transparent)}
.wb-tb .wb-dis td{color:var(--mute);opacity:.72}.wb-tb .wb-bad td,.wb-tb .wb-bad .wb-fl{color:var(--down)}.wb-tb .wb-wrn td{color:var(--warn)}.wb-tb .wb-dyn td{font-style:italic}
.wb-tb .wb-sel,.wb-tb .wb-sel:hover,.wb-tb tbody tr.wb-sel:hover{background:var(--sel)}
.wb-tb .wb-sel td{opacity:1}
.wb-tb tr[data-dev]:focus-visible{outline-offset:-2px}
.wb-empty{padding:14px 12px;margin:0;position:sticky;left:0}
.wb-stat{display:flex;align-items:center;gap:10px;flex:none;padding:3px 8px;min-height:28px;border-top:1px solid var(--line);background:var(--panel2);font-size:13px}
.wb-stat>span:first-child{flex:none}.wb-msg{flex:1;font-family:var(--mono);font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wb-msg.wb-e{font-family:inherit;font-size:13px;white-space:normal}
.wb-stat .wb-b{min-height:22px;padding:0 7px}

.wb-conn{flex:1;min-height:0;display:grid;grid-template-columns:minmax(300px,360px) minmax(0,1fr);overflow:auto}
.wb-left{padding:28px 24px;overflow:auto}.wb-left h2{font-size:20px;margin-bottom:18px}
.wb-cf{display:grid;grid-template-columns:84px minmax(0,1fr);gap:10px;align-items:center;margin-bottom:7px}
.wb-cf>label,.wb-lb{text-align:right;font-weight:600;font-size:13px}
.wb-cf>input,.wb-cf>select{width:100%;--wh:30px}.wb-cf .primary{--wh:30px;padding:2px 18px}.wb-cf>.mute{min-height:28px;display:flex;align-items:center}
.wb-cerr{margin-top:16px;padding:12px 14px;border:1px solid var(--down);border-radius:var(--r);background:var(--panel);overflow-wrap:anywhere}
.wb-cerr b{color:var(--down)}.wb-cerr p{margin:6px 0}
.wb-right{margin:10px 10px 10px 0;border:1px solid var(--line);display:flex;flex-direction:column;min-height:260px;background:var(--panel)}
.wb-tip{margin-left:auto;text-align:right}

.wb-top{display:flex;align-items:center;gap:8px 14px;flex:none;padding:5px 10px;background:var(--panel);border-bottom:1px solid var(--line);flex-wrap:wrap}
.wb-id{display:flex;gap:2px 12px;align-items:baseline;flex-wrap:wrap;flex:1 1 200px}.wb-id b{font-size:15px;font-weight:600}
.wb-inf{font-family:var(--mono);font-size:12px;color:var(--mute);white-space:pre-wrap}
.wb-acts{display:flex;gap:5px;flex-wrap:wrap}
.wb-safe[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:var(--accent-ink);font-weight:600}
.wb-mb{display:none}.wb-nar .wb-mb{display:inline-flex}
.wb-mid{flex-direction:row;position:relative}
.wb-main{position:relative}
.wb-menu{width:138px;flex:none;overflow:auto;background:var(--panel);border-right:1px solid var(--line);padding:4px 0;scrollbar-width:thin}
.wb button.wb-mi{display:flex;align-items:center;justify-content:space-between;width:100%;text-align:left;background:none;border:0;border-radius:0;padding:3px 10px;min-height:27px;font-size:14px}
.wb button.wb-mi:hover{background:var(--panel2)}
.wb button.wb-ms{padding-left:22px}.wb-sub{border-left:2px solid var(--accent);margin:0 0 4px 10px}.wb button.wb-ms{padding-left:10px}
.wb-mg .wb-i{color:var(--mute)}.wb-mg[aria-expanded=true] .wb-i{transform:rotate(90deg)}
.wb-desk{flex:1;min-height:0;position:relative;overflow:hidden;background:var(--bg)}
.wb-hint{position:absolute;inset:0;display:grid;place-content:center;text-align:center;color:var(--mute);padding:20px}.wb-hint p{margin:2px 0}
.wb-lost{position:absolute;inset:0;z-index:9;display:grid;place-items:center;padding:12px;background:color-mix(in srgb,var(--bg) 78%,transparent);overflow:auto}
.wb-card{background:var(--panel);border:1px solid var(--down);border-radius:var(--r);padding:16px 18px;max-width:440px}.wb-card h3{font-size:17px;margin-bottom:8px;color:var(--down)}
.wb-sw{display:none;flex:none;background:var(--panel2);border-bottom:1px solid var(--line)}.wb-strip{display:flex;flex:1;overflow-x:auto;scrollbar-width:none}.wb-sw .wb-wc{padding:2px 12px}
.wb-nar .wb-sw{display:flex}.wb-nar .wb-wt{display:none}
.wb-st{flex:none;border:0;border-bottom:2px solid transparent;border-radius:0!important;background:none;white-space:nowrap;max-width:210px;overflow:hidden;text-overflow:ellipsis}
.wb-st[aria-selected=true]{border-bottom-color:var(--accent);background:var(--panel);font-weight:600}

.wb-w{position:absolute;display:flex;flex-direction:column;background:var(--panel);border:1px solid var(--line);border-radius:5px;overflow:hidden;box-shadow:0 2px 8px color-mix(in srgb,var(--term) 14%,transparent)}
.wb-w.wb-on{border-color:color-mix(in srgb,var(--ink) 55%,var(--line));box-shadow:0 8px 26px color-mix(in srgb,var(--term) 28%,transparent)}
.wb-w.wb-max{border-radius:0}
.wb-wt{display:flex;align-items:center;gap:2px;flex:none;padding:0 3px 0 10px;height:29px;background:var(--panel2);border-bottom:1px solid var(--line);cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}
.wb-wt:active{cursor:grabbing}.wb-wn{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;color:var(--mute)}
.wb-on .wb-wn{color:var(--ink);font-weight:600}
.wb .wb-wc{border:0;background:none;padding:2px 6px;min-height:24px}.wb .wb-wc:hover{background:var(--line)}
.wb-wb{flex:1;min-height:0;display:flex;flex-direction:column}
.wb-rs{position:absolute;touch-action:none;z-index:2}
.wb-rs-n,.wb-rs-s{left:8px;right:8px;height:5px;cursor:ns-resize}.wb-rs-e,.wb-rs-w{top:8px;bottom:8px;width:5px;cursor:ew-resize}
.wb-rs-n{top:0}.wb-rs-s{bottom:0}.wb-rs-e{right:0}.wb-rs-w{left:0}
.wb-rs-ne,.wb-rs-nw,.wb-rs-se,.wb-rs-sw{width:11px;height:11px}
.wb-rs-ne{top:0;right:0;cursor:nesw-resize}.wb-rs-nw{top:0;left:0;cursor:nwse-resize}.wb-rs-se{bottom:0;right:0;cursor:nwse-resize}.wb-rs-sw{bottom:0;left:0;cursor:nesw-resize}
.wb-max .wb-rs,.wb-nar .wb-rs{display:none}
.wb-nar .wb-w{border:0;border-radius:0;box-shadow:none}.wb-nar .wb-w:not(.wb-on){visibility:hidden}

.wb-form{outline:0}
.wb-low.wb-nar .wb-form{overflow:auto;display:block}.wb-low.wb-nar .wb-fs{overflow:visible}.wb-low.wb-nar .wb-form .wb-foot{position:sticky;bottom:0;background:var(--panel);border-top:1px solid var(--line);margin-top:8px}
.wb-fs{flex:1;min-height:0;overflow:auto;padding:10px 14px}
.wb-grid{display:flex;flex-direction:column;gap:6px}.wb-live{border-top:1px solid var(--line);margin-top:10px;padding-top:8px}
.wb-f{display:grid;grid-template-columns:142px minmax(0,1fr);gap:10px;align-items:start}
.wb-fl2{text-align:right;font-size:13px;padding-top:4px;color:var(--ink)}
.wb-fc{display:flex;flex-direction:column;gap:3px;min-height:var(--wh);justify-content:center}
.wb-fc input[type=text],.wb-fc select,.wb-fc textarea,.wb-full{width:100%}.wb-fc>input[type=checkbox]{align-self:flex-start}
.wb-fc textarea{resize:vertical;min-height:46px}
.wb-dl{display:block}.wb-ro{font-size:13px;overflow-wrap:anywhere;color:var(--mute)}
.wb-neg{display:flex;gap:4px}.wb-neg>:last-child{flex:1}
.wb .wb-not{padding:0;width:26px;flex:none;color:var(--mute);font-weight:600}.wb .wb-not[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.wb-cks{display:flex;flex-wrap:wrap}.wb-cks .wb-ck{padding:0 10px 0 0}
.wb-multi{display:flex;flex-direction:column;gap:4px}.wb-chips{display:flex;flex-wrap:wrap;gap:4px}.wb-chips:empty{display:none}
.wb .wb-chip{display:inline-flex;align-items:center;gap:4px;font-size:13px;padding:1px 5px 1px 8px}.wb-chip .wb-i{width:12px;height:12px}
.wb-fe{color:var(--down);font-size:13px}.wb-bade input,.wb-bade select,.wb-bade textarea{border-color:var(--down)}
.wb-ferr{margin:0;padding:7px 14px;color:var(--down);border-top:1px solid var(--line);flex:none;overflow-wrap:anywhere;font-size:13px}
.wb-state{margin-left:auto;font-size:13px;color:var(--mute)}
.wb-cmd{flex:none;margin:0 10px;background:var(--term);color:var(--term-ink);border-radius:4px;padding:5px 6px 8px 10px;font-size:13px}
.wb-ch{display:flex;align-items:center;gap:4px}.wb-ch>span:first-child{flex:1;opacity:.75}
.wb-cmd .wb-b{background:none;border-color:transparent;color:inherit;min-height:24px;padding:1px 6px}.wb-cmd .wb-b:hover:not(:disabled){border-color:currentColor}
.wb-cmd code{display:block;min-height:38px;font-size:13px;line-height:1.45;max-height:96px;overflow:auto;user-select:all;-webkit-user-select:all;white-space:pre-wrap}
.wb-cmd.wb-none code{font-family:inherit;opacity:.75;user-select:none;-webkit-user-select:none}
.wb-foot{display:flex;gap:8px;justify-content:flex-end;padding:9px 10px;flex:none}.wb-foot button{min-width:74px;--wh:28px}

.wb-term{flex:1;min-height:0;overflow:auto;background:var(--term);color:var(--term-ink);font:13px/1.45 var(--mono);padding:8px 10px;cursor:text}
.wb-tb tbody.wb-dg{opacity:.55}.wb-tb tbody.wb-dt>tr:first-child>td{box-shadow:inset 0 3px 0 var(--accent)}.wb-tb tbody.wb-db>tr:last-child>td{box-shadow:inset 0 -3px 0 var(--accent)}.wb-scr.wb-drag{cursor:grabbing;user-select:none}
.wb-mid{display:flex;flex:1;min-height:0}.wb-mid .wb-fs{flex:1;min-width:0}.wb-tools.wb-aside{flex-direction:column;align-items:stretch;flex:none;border-bottom:0;border-left:1px solid var(--line);padding:8px 4px;overflow:visible;flex-wrap:nowrap}.wb-aside .wb-b{justify-content:flex-start;text-align:left}.wb-aside:not(:has(button:not([hidden]))){display:none}
.wb-xs .wb-mid,.wb-nar .wb-mid{flex-direction:column-reverse}.wb-xs .wb-aside,.wb-nar .wb-aside{flex-direction:row;border-left:0;border-bottom:1px solid var(--line)}
.wb-hr{border:0;border-top:1px solid var(--line);margin:4px 0;width:100%}.wb-opt{display:flex;gap:6px;align-items:flex-start}.wb-opt>:not(.wb-plus):not([hidden]){flex:1;min-width:0}.wb-plus{width:var(--wh);height:var(--wh);min-width:0;padding:0;flex:none;line-height:1;font-size:16px}
.wb-out>div{white-space:pre-wrap;overflow-wrap:anywhere}.wb-out>.wb-pre{white-space:pre;overflow-wrap:normal}
.wb-term,.wb-cmd{color-scheme:dark;--down:#ff6b70;--up:#3ecf83;--mute:#a3a8af}
.wb-o-err{color:var(--down)}.wb-o-ok{color:var(--up)}.wb-o-dim{color:var(--mute)}.wb-o-echo{font-weight:600}.wb-o-opt{color:var(--mute)}
.wb-line{display:flex;flex-wrap:wrap}.wb-pr{color:var(--up);white-space:pre;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.wb .wb-in{flex:1 1 180px;background:none;border:0;border-radius:0;padding:0;min-height:19px;font:inherit;color:inherit;resize:none;overflow:hidden;outline:0;caret-color:var(--up);white-space:pre-wrap;overflow-wrap:anywhere}
.wb-keys{display:none;gap:6px;padding:6px;flex:none;background:var(--panel2);border-top:1px solid var(--line)}.wb-nar .wb-keys{display:flex}
@media(pointer:coarse){.wb-keys{display:flex}}
.wb-ask{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px;border-bottom:1px solid var(--line);flex:none}.wb-ask input,.wb-ask select{flex:1 1 130px;max-width:240px}

.wb-nar .wb-menu{position:absolute;left:0;top:0;bottom:0;z-index:20;width:min(240px,80%);display:none;box-shadow:0 8px 26px color-mix(in srgb,var(--term) 40%,transparent)}
.wb-nar .wb-menu.wb-mo{display:block}
.wb-nar .wb-conn{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(260px,1fr)}
.wb-nar .wb-left{padding:14px 14px 10px;overflow:visible}.wb-nar .wb-left h2{margin-bottom:10px}.wb-nar .wb-cf{max-width:440px}.wb-nar .wb-cerr{max-width:560px}
.wb-nar .wb-right{margin:0 10px 10px}
.wb-nar .wb-hint{align-content:start;padding-top:40px}
@media(max-width:700px){
.wb{--wh:40px}.wb-cf>input,.wb-cf>select,.wb-cf .primary,.wb-foot button{--wh:40px}
.wb input,.wb select,.wb textarea,.wb .wb-in{font-size:16px}
.wb input[type=checkbox]{width:20px;height:20px}
.wb button.wb-mi{min-height:42px}.wb button.wb-ms{padding-left:14px}
.wb .wb-wc{min-height:40px;min-width:40px;justify-content:center}.wb-wt{height:41px}
.wb-tb td{height:38px}.wb-tb .wb-cm td{height:20px;padding-top:6px}.wb-tb .wb-cm+tr td{height:26px}.wb-tb th{padding:8px}.wb button.wb-th{padding:4px 0}
.wb .wb-not{width:40px}.wb-fl2{padding-top:10px}
.wb-cmd .wb-b,.wb-stat .wb-b{min-height:40px}.wb .wb-in{min-height:24px}
.wb-pr{font-size:14px;line-height:24px}
.wb-t{padding:2px 8px!important}.wb-tools{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.wb-tools:has(.wb-pop){overflow:visible}.wb-tools>*{flex:none}
.wb-tools .wb-find{position:static;margin-left:8px}.wb input[type=search]{width:130px}
.wb-tip{display:none}}
.wb-xs .wb-f{grid-template-columns:minmax(0,1fr);gap:2px}.wb-xs .wb-fl2{text-align:left;padding-top:4px}.wb-xs .wb-grid{gap:10px}
.wb-xs .wb-top{padding:4px 6px;gap:3px 5px}.wb-xs .wb-id{order:9;flex:1 1 100%;padding:0 4px}.wb-xs .wb-id b{display:none}.wb-xs .wb-inf{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wb-xs .wb-acts{flex:1;flex-wrap:nowrap}.wb-xs .wb-ic span{display:none}.wb-xs .wb-ic{min-width:40px;justify-content:center}.wb-xs .wb-out{margin-left:auto}
`);

  // ---------------------------------------------------------------- small helpers
  const esc = s => L.esc ? L.esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const mk = (tag, a, ...kids) => {
    const n = document.createElement(tag);
    for (const k in a || {}) {
      const v = a[k];
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach(k => { if (k != null) n.append(k); });
    return n;
  };
  const ICO = {
    add: 'M8 3v10M3 8h10', rem: 'M3 8h10', on: 'M3 8.5l3.3 3.5L13 4.5', off: 'M4 4l8 8M12 4l-8 8', cmt: 'M2.5 3h11v7.5H8L5 13.5v-3H2.5z',
    up: 'M8 13V3M4 7l4-4 4 4', down: 'M8 3v10M4 9l4 4 4-4', copy: 'M6 6h7.5v7.5H6zM10 6V2.5H2.5V10H6', menu: 'M2 4h12M2 8h12M2 12h12',
    max: 'M3.5 3.5h9v9h-9z', edit: 'M3 13l1-3.5L11 2.5l2.5 2.5L6.500 12z', power: 'M8 2v6M4.700 4.500a5 5 0 1 0 6.600 0', term: 'M3 4l4 4-4 4M8.500 12H13',
    undo: 'M6 3L3 6l3 3M3 6h6a4 4 0 0 1 0 8H6', redo: 'M10 3l3 3-3 3M13 6H7a4 4 0 0 0 0 8h3', find: 'M7 2.500a4.500 4.500 0 1 0 0 9a4.500 4.500 0 0 0 0-9M10.300 10.300L14 14',
    chev: 'M6 4l4 4-4 4', pin: 'M8 14V9M4.500 9h7l-1.500-3V2.500h-4V6z', out: 'M9 3H3v10h6M7 8h7M11 5l3 3-3 3', refresh: 'M13 8a5 5 0 1 1-1.500-3.500M13 2v3h-3'
  };
  const ico = name => {
    const t = document.createElement('template');
    t.innerHTML = '<svg class="wb-i wb-i-' + name + '" viewBox="0 0 16 16" aria-hidden="true"><path d="' + ICO[name] + '"/></svg>';
    return t.content.firstChild;
  };
  // A button with an icon and (optionally) text.
  const btn = (icon, text, onclick, o = {}) => mk('button', { type: 'button', class: 'wb-b ' + (o.class || ''), title: o.title || null, 'aria-label': o.class && o.class.includes('wb-ic') ? text : text ? null : o.title, onclick }, icon ? ico(icon) : null, text ? mk('span', { text }) : null);
  const toast = t => { const a = W.app; if (a && a.toast) a.toast(t); else if (L.ui && L.ui.toast) L.ui.toast(t); };
  const setText = (n, t) => { if (n.textContent !== t) n.textContent = t; };
  const copy = (text, b) => {
    const done = () => { const s = b.querySelector('span'), old = s.dataset.t || (s.dataset.t = s.textContent); s.textContent = 'Copied'; setTimeout(() => { s.textContent = old; }, 1200); };
    const old = () => { const t = mk('textarea', { style: 'position:fixed;opacity:0' }); t.value = text; document.body.append(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) { toast('Select the text and copy it by hand'); } t.remove(); b.focus(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, old); else old();
  };
  const WORDS = { src: 'Src.', dst: 'Dst.', mac: 'MAC', vlan: 'VLAN', ip: 'IP', ids: 'IDs', id: 'ID', poe: 'PoE', dns: 'DNS', nat: 'NAT', pvid: 'PVID', mtu: 'MTU', cpu: 'CPU', in: 'In.', out: 'Out.', tx: 'Tx', rx: 'Rx', dhcp: 'DHCP' };
  const LBL = { 'poe-out': 'PoE Out', 'poe-out-status': 'PoE Out Status', 'poe-out-voltage': 'PoE Out Voltage', 'poe-out-current': 'PoE Out Current', 'poe-out-power': 'PoE Out Power', protocol: 'Protocol', 'to-addresses': 'To Addresses' };
  const label = p => LBL[p] || p.split('-').map(w => WORDS[w] || w[0].toUpperCase() + w.slice(1)).join(' ');
  const pLabel = (path, p) => path === 'ip/service' && p === 'address' ? 'Available From' : path === 'interface/wireguard/peers' && p === 'endpoint-address' ? 'Endpoint' : path === 'tool/netwatch' && /^(up|down)-script$/.test(p) ? (p === 'up-script' ? 'On Up' : 'On Down') : label(p);
  // Letters and their meaning differ per menu and version; config.js knows them.
  const flagName = (path, f, d) => (L.flagText ? L.flagText(path, f, d) : L.FLAGS[f]) || '';
  const flagLetter = (path, f, d) => L.flagShow ? L.flagShow(path, f, d) : f;
  const isNum = v => v !== '' && v != null && /^\d+(\.\d+)?$/.test(String(v));
  const fmtRate = v => L.ui && L.ui.fmtRate ? L.ui.fmtRate(+v) : v < 1e3 ? Math.round(v) + ' bps' : v < 1e6 ? (v / 1e3).toFixed(1) + ' kbps' : (v / 1e6).toFixed(1) + ' Mbps';
  const fmtBytes = v => v < 1024 ? Math.round(v) + ' B' : v < 1048576 ? (v / 1024).toFixed(1) + ' KiB' : v < 1073741824 ? (v / 1048576).toFixed(1) + ' MiB' : (v / 1073741824).toFixed(1) + ' GiB';
  const cell = (col, v) => {
    if (v == null) return '';
    if ((col === 'tx' || col === 'rx') && isNum(v)) return fmtRate(v);
    if (col === 'bytes' && isNum(v)) return fmtBytes(+v);
    return String(v);
  };

  // ---------------------------------------------------------------- view state (survives leaving and re-entering the view)
  const W = { app: null, sim: null, root: null, on: false, sess: {}, order: [], cur: null, spaces: {}, pending: null, ro: null, narrow: false, screen: null };
  const sim = () => W.sim;
  const devs = () => sim().state.devs;
  const major = dev => parseInt(devs()[dev].version, 10);
  const rowsOf = (dev, path) => sim().rows(dev, path) || [];
  const identity = dev => { const r = rowsOf(dev, 'system/identity')[0]; return (r && r.props.name) || dev; };
  const named = dev => { const n = identity(dev); return n === dev ? n : n + ' (' + dev + ')'; }; // a blank router calls itself MikroTik
  const isIp = s => /^\d+\.\d+\.\d+\.\d+$/.test(s);
  const allowed = (dev, path) => !L.SCHEMA[path].minVersion || major(dev) >= L.SCHEMA[path].minVersion;

  // ---------------------------------------------------------------- windows
  class Win {
    constructor(s, key, title, w, h, place) {
      Object.assign(this, { s, key, title, x: 0, y: 0, w, h, max: false, onclose: null });
      this.name = mk('span', { class: 'wb-wn', text: title });
      this.body = mk('div', { class: 'wb-wb' });
      this.bar = mk('header', { class: 'wb-wt' }, this.name,
        btn('max', '', () => this.toggleMax(), { title: 'Maximise or restore', class: 'wb-wc wb-wmax' }), btn('off', '', () => this.close(), { title: 'Close window', class: 'wb-wc' }));
      this.el = mk('section', { class: 'wb-w', role: 'dialog', 'aria-label': title }, this.bar, this.body,
        ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map(d => mk('i', { class: 'wb-rs wb-rs-' + d, 'data-d': d })));
      this.el.addEventListener('pointerdown', () => this.focus(), true);
      this.el.addEventListener('focusin', () => this.focus());
      this.bar.addEventListener('dblclick', e => { if (!e.target.closest('button')) this.toggleMax(); });
      this.bar.addEventListener('pointerdown', e => { if (!e.target.closest('button')) this.drag(e, 'move'); });
      this.el.addEventListener('pointerdown', e => { if (e.target.dataset.d) this.drag(e, e.target.dataset.d); });
      this.el.addEventListener('keydown', e => { if (e.key === 'Escape' && this.esc && !e.defaultPrevented) { e.stopPropagation(); this.close(); } });
      s.wins.push(this); s.desk.append(this.el);
      this.place(place);
      this.focus();
    }
    place(kind) {
      const D = this.s.size(), n = this.s.wins.length - 1;
      this.w = Math.min(this.w, D.w - 8); this.h = Math.min(this.h, D.h - 8);
      const step = 26 * (n % 7);
      this.x = kind === 'right' ? D.w - this.w - 14 - step : 12 + step;
      this.y = 10 + step;
      this.clamp();
    }
    clamp() {
      const D = this.s.size();
      if (!D.w) return;
      this.w = Math.max(220, Math.min(this.w, D.w)); this.h = Math.max(120, Math.min(this.h, D.h));
      this.x = Math.max(0, Math.min(this.x, D.w - this.w)); this.y = Math.max(0, Math.min(this.y, D.h - this.h));
      this.draw();
    }
    draw() {
      const st = this.el.style;
      if (this.max || W.narrow) { st.left = st.top = '0'; st.width = st.height = '100%'; }
      else { st.left = this.x + 'px'; st.top = this.y + 'px'; st.width = this.w + 'px'; st.height = this.h + 'px'; }
      this.el.classList.toggle('wb-max', this.max);
    }
    fit() { // height follows the content (forms)
      if (W.narrow) return;
      const scr = this.body.querySelector('.wb-fs');
      if (scr) this.h += scr.scrollHeight - scr.clientHeight + 2;
      this.clamp();
    }
    toggleMax() { if (W.narrow) return; this.max = !this.max; this.draw(); }
    drag(e, dir) {
      if (e.button || W.narrow || this.max) return;
      const o = { x: this.x, y: this.y, w: this.w, h: this.h }, sx = e.clientX, sy = e.clientY, t = e.target, D = this.s.size();
      e.preventDefault();
      t.setPointerCapture(e.pointerId);
      const move = ev => {
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (dir === 'move') { this.x = o.x + dx; this.y = o.y + dy; } else {
          if (dir.includes('e')) this.w = Math.min(o.w + dx, D.w - o.x);
          if (dir.includes('s')) this.h = Math.min(o.h + dy, D.h - o.y);
          if (dir.includes('w')) { const d = Math.max(-o.x, Math.min(dx, o.w - 220)); this.x = o.x + d; this.w = o.w - d; }
          if (dir.includes('n')) { const d = Math.max(-o.y, Math.min(dy, o.h - 120)); this.y = o.y + d; this.h = o.h - d; }
        }
        if (dir !== 'move') this.sized = true;
        this.clamp();
      };
      const up = () => { t.removeEventListener('pointermove', move); t.removeEventListener('pointerup', up); t.removeEventListener('pointercancel', up); };
      t.addEventListener('pointermove', move); t.addEventListener('pointerup', up); t.addEventListener('pointercancel', up);
    }
    rename(t) { if (t === this.title) return; this.title = t; this.name.textContent = t; this.el.setAttribute('aria-label', t); this.s.tabs(); }
    focus() {
      if (this.s.top === this) return;
      this.s.top = this;
      this.el.style.zIndex = ++this.s.z;
      this.s.wins.forEach(w => w.el.classList.toggle('wb-on', w === this));
      this.s.tabs();
      if (this.shown) this.shown();
    }
    close() {
      if (this.onclose) this.onclose();
      const i = this.s.wins.indexOf(this);
      if (i < 0) return;
      this.s.wins.splice(i, 1); this.el.remove();
      if (this.s.top === this) {
        this.s.top = null;
        const next = this.s.wins.slice().sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0];
        if (next) next.focus();
      }
      this.s.tabs();
    }
    update() { if (this.pane && this.pane.update) this.pane.update(); }
  }

  // ---------------------------------------------------------------- session with one device
  class Sess {
    constructor(dev, via, ip) {
      Object.assign(this, { dev, via, ip, wins: [], top: null, z: 1, hist: [], lost: null, open: { } });
      this.id = mk('b'); this.info = mk('span', { class: 'wb-inf' });
      this.bUndo = btn('undo', 'Undo', () => this.hist1('undo'), { title: 'Undo the last change on this device', class: 'wb-t wb-ic' });
      this.bRedo = btn('redo', 'Redo', () => this.hist1('redo'), { title: 'Redo', class: 'wb-t wb-ic' });
      this.bSafe = btn('', 'Safe Mode', () => this.safe(), { title: 'Safe Mode: if a change cuts your connection, the router undoes it (Ctrl+X in the terminal)', class: 'wb-t wb-safe' });
      this.bDrop = btn('', 'Discard', () => { sim().safeUndo(dev); toast('Safe Mode off: changes since it was switched on are undone'); W.view.update(); }, { title: 'Leave Safe Mode and undo everything done in it', class: 'wb-t' });
      this.bMenu = btn('menu', 'Menu', () => this.menuOpen(), { class: 'wb-t wb-mb' });
      this.menu = mk('nav', { class: 'wb-menu', 'aria-label': 'Device menu' });
      this.hint = mk('div', { class: 'wb-hint' });
      this.lostEl = mk('div', { class: 'wb-lost', hidden: true });
      this.desk = mk('div', { class: 'wb-desk' }, this.hint);
      this.strip = mk('div', { class: 'wb-strip', role: 'tablist', 'aria-label': 'Open windows' });
      this.sw = mk('div', { class: 'wb-sw', hidden: true }, this.strip, btn('off', '', () => this.top && this.top.close(), { title: 'Close this window', class: 'wb-wc' }));
      this.main = mk('div', { class: 'wb-main' }, this.sw, this.desk, this.lostEl);
      this.el = mk('div', { class: 'wb-sess' },
        mk('div', { class: 'wb-top' }, this.bMenu, mk('div', { class: 'wb-id' }, this.id, this.info), mk('div', { class: 'wb-acts' }, this.bUndo, this.bRedo, this.bSafe, this.bDrop,
          btn('out', 'Disconnect', () => disconnect(dev), { class: 'wb-t wb-ic wb-out', title: 'Disconnect: close this session' }))),
        mk('div', { class: 'wb-mid' }, this.menu, this.main));
      this.main.addEventListener('pointerdown', () => this.menuOpen(false));
      this.buildMenu();
      this.hint.append(mk('p', { text: 'Open a menu to see its settings. Double click a row to edit it.' }), mk('p', { text: 'The black field in a form shows the same change as a command. It is a help of this lab, not a part of the real WinBox.' }));
    }
    size() { return { w: this.desk.clientWidth, h: this.desk.clientHeight }; }
    menuOpen(on) { const v = on == null ? !this.menu.classList.contains('wb-mo') : on; this.menu.classList.toggle('wb-mo', v); this.bMenu.setAttribute('aria-expanded', v); }
    buildMenu() {
      const leaf = m => !m.tabs || m.tabs.some(p => L.SCHEMA[p] && allowed(this.dev, p));
      const item = (m, sub) => mk('button', { type: 'button', class: 'wb-mi' + (sub ? ' wb-ms' : ''), 'data-l': m.label, onclick: () => { this.menuOpen(false); this.launch(m); } }, m.label);
      L.MENU.forEach(m => {
        if (m.hidden) return;
        if (!m.sub) { if (leaf(m)) this.menu.append(item(m)); return; }
        const box = mk('div', { class: 'wb-sub', hidden: true }, m.sub.filter(leaf).map(x => item(x, true)));
        const b = mk('button', { type: 'button', class: 'wb-mi wb-mg', 'aria-expanded': 'false', onclick: () => { box.hidden = !box.hidden; b.setAttribute('aria-expanded', !box.hidden); } }, m.label, ico('chev'));
        this.menu.append(b, box);
      });
    }
    launch(m, path) {
      const old = this.wins.find(w => w.key === 'menu:' + m.label);
      if (m.app === 'terminal') return new Terminal(this);
      if (old) { old.focus(); if (path && old.pane.tab) old.pane.tab(path); return old; }
      if (m.app) return { ping: PingApp, traceroute: TraceApp, torch: TorchApp }[m.app](this, m);
      return menuWin(this, m, path);
    }
    hist1(what) {
      const r = quiet(() => sim()[what](this.dev));
      if (r && r.ok === false) toast(r.error || 'Nothing to ' + what); else if (r && r.rolledBack) rolledBack(r.note); else if (r && r.action) toast((what === 'undo' ? 'Undone: ' : 'Redone: ') + r.action);
      W.view.update();
    }
    safe() {
      const S = sim();
      if (S.safe(this.dev)) { S.safeRelease(this.dev); toast('Safe Mode off: your changes are kept'); }
      else { S.safeStart(this.dev); toast('Safe Mode on: if a change cuts your connection, it is undone'); }
      W.view.update();
    }
    tabs() {
      const key = this.wins.map(w => w.title + (w === this.top ? '*' : '')).join('|');
      this.hint.hidden = !!this.wins.length; this.sw.hidden = !this.wins.length;
      if (key === this.tkey) return;
      this.tkey = key;
      this.strip.replaceChildren(...this.wins.map(w => mk('button', { type: 'button', role: 'tab', 'aria-selected': String(w === this.top), class: 'wb-st', onclick: () => w.focus() }, w.title)));
      const on = this.strip.querySelector('[aria-selected=true]');
      if (on && W.narrow) this.strip.scrollLeft = on.offsetLeft - 20;
    }
    reach() {
      if (this.via === 'console') return { ok: true };
      if (this.via === 'mac') return neighbors().some(n => n.dev === this.dev) ? { ok: true } : { ok: false, reason: 'The device is no longer in the same layer 2 network as your computer.' };
      return sim().adminReach(this.dev);
    }
    update() {
      const S = sim(), d = devs()[this.dev], r = this.reach();
      if (this.via === 'ip' && r.ok && r.ip && !S.addrs(this.dev).some(a => a.ip === this.ip && !a.disabled)) this.ip = r.ip;
      setText(this.id, named(this.dev));
      setText(this.info, 'admin@' + (this.via === 'console' || this.via === 'mac' ? d.mac : this.ip) + '  |  ' + d.version + '  |  ' + d.model);
      const safe = !!S.safe(this.dev);
      this.bSafe.setAttribute('aria-pressed', safe);
      this.bDrop.hidden = !safe;
      this.bUndo.disabled = !S.canUndo(this.dev);
      if (S.canRedo) this.bRedo.disabled = !S.canRedo(this.dev);
      if (!r.ok) {
        const text = r.reason || 'No answer.';
        if (this.lost !== text) {
          this.lost = text;
          this.lostEl.replaceChildren(mk('div', { class: 'wb-card' }, mk('h3', { text: 'Router disconnected' }), mk('p', { text: text }),
            mk('p', { class: 'mute', text: 'If your own change caused this, Safe Mode would have undone it.' }),
            mk('div', { class: 'wb-row' }, mk('button', { type: 'button', class: 'primary', text: byLaptop(dev), onclick: () => { this.via = 'console'; this.update(); } }),
              mk('button', { type: 'button', text: 'Close session', onclick: () => disconnect(this.dev) }))));
        }
      } else if (this.lost) { this.lost = null; if (this.via !== 'console') toast('Reconnected to ' + identity(this.dev)); }
      this.lostEl.hidden = !this.lost; this.desk.inert = !!this.lost;
      this.wins.slice().forEach(w => w.update());
    }
    layout() { this.wins.forEach(w => w.clamp()); this.wins.forEach(w => w.draw()); }
    dispose() { this.wins.slice().forEach(w => w.onclose && w.onclose()); this.el.remove(); }
    // One change through the config layer.
    apply(op) {
      let r;
      try { r = quiet(() => sim().apply(this.dev, Object.assign({ by: 'winbox' }, op))); } catch (e) { r = { ok: false, error: e.message }; }
      if (r.ok && r.rolledBack) rolledBack(r.note);
      W.view.update();
      return r;
    }
    toCmd(op) { try { return sim().toCmd(this.dev, op) || ''; } catch (e) { return ''; } }
    look(path) { const k = this.dev + ':' + path; if (!(sim().state.seen || {})[k]) sim().look(this.dev, path); }
    cli(line) { // run one terminal command from a button
      const r = L.cli.exec(sim(), L.cli.session(this.dev), line);
      const bad = r.out.find(o => o.cls === 'err');
      W.view.update();
      return bad ? { ok: false, error: bad.text } : { ok: true, cmd: line };
    }
  }

  // Safe Mode cuts and restores the connection inside one call: draw only the result.
  function quiet(fn) { const was = W.busy; W.busy = true; try { return fn(); } finally { W.busy = was; } }
  function rolledBack(note) {
    const text = 'That change cut your own connection, so Safe Mode has undone everything since you switched it on. ' + (note || 'The simulator does this at once. A real router first has to notice that the session is gone, which can take several minutes (up to about 15).');
    if (L.ui && L.ui.dialog) L.ui.dialog({ title: 'Safe Mode saved you', body: mk('p', { text }), buttons: [{ label: 'OK', primary: true }] }); else toast(text);
  }

  // The visible, copyable "same thing in the terminal" line.
  function cmdBar(s, empty) {
    const code = mk('code'), put = btn('term', 'To terminal', () => s2term(s, code.textContent), { title: 'Put this command at the prompt without running it' });
    const cp = btn('copy', 'Copy', () => copy(code.textContent, cp), { title: 'Copy the command' });
    const el = mk('div', { class: 'wb-cmd' }, mk('div', { class: 'wb-ch' }, mk('span', { text: 'Lab help: as a command' }), cp, put), code);
    return { el, set(t) { setText(code, t || empty); el.classList.toggle('wb-none', !t); cp.disabled = put.disabled = !t; }, done() { empty = 'Applied. Change something else and the next command appears here.'; if (el.classList.contains('wb-none')) code.textContent = empty; } };
  }
  function s2term(s, text) {
    const t = s.wins.filter(w => w.term).sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0] || new Terminal(s);
    t.focus(); t.term.put(text);
  }

  // ---------------------------------------------------------------- menu window with tabs
  const WIDE = { Firewall: 860, Interfaces: 640, WireGuard: 820, Bridge: 760, 'DHCP Server': 700, Netwatch: 640, Log: 700, Neighbors: 720, Users: 480, Identity: 380, Resources: 420, DNS: 480, Pool: 420, Addresses: 590 };
  const TAB = { 'interface': 'Interface', 'interface/list/member': 'Interface List', 'ip/firewall/filter': 'Filter Rules', 'ip/firewall/address-list': 'Address Lists' };
  function menuWin(s, m, path) {
    const tabs = m.tabs.filter(p => L.SCHEMA[p] && allowed(s.dev, p));
    if (!tabs.length) return toast('RouterOS ' + devs()[s.dev].version + ' has no ' + m.label + '. It came with version 7.');
    const one = tabs.length === 1 && L.SCHEMA[tabs[0]].single;
    const win = new Win(s, 'menu:' + m.label, m.label, WIDE[m.label] || 580, one ? 220 : 360);
    const panes = {}, holder = mk('div', { class: 'wb-hold' });
    const heads = tabs.map(p => mk('button', { type: 'button', role: 'tab', class: 'wb-tab', onclick: () => tab(p) }, TAB[p] || L.SCHEMA[p].title));
    let cur = null;
    const tab = p => {
      if (!tabs.includes(p)) p = tabs[0];
      cur = p;
      heads.forEach((b, i) => b.setAttribute('aria-selected', String(tabs[i] === p)));
      if (!panes[p]) { panes[p] = L.SCHEMA[p].single ? new Form(s, p, win, {}) : new Table(s, p, win); holder.append(panes[p].el); }
      for (const k in panes) panes[k].el.hidden = k !== p;
      panes[p].update();
      s.look(p);
    };
    if (tabs.length > 1) win.body.append(mk('div', { class: 'wb-tabs', role: 'tablist' }, heads));
    win.body.append(holder);
    win.pane = { tab, get path() { return cur; }, update() { if (cur) panes[cur].update(); } };
    win.shown = () => { if (cur) s.look(cur); };
    win.menu = m;
    tab(path || tabs[0]);
    if (one) win.fit();
    return win;
  }

  // ---------------------------------------------------------------- tables
  const IFPATH = { ether: 'interface/ethernet', bridge: 'interface/bridge', vlan: 'interface/vlan', wg: 'interface/wireguard', wireguard: 'interface/wireguard' };
  class Table {
    constructor(s, path, win) {
      Object.assign(this, { s, path, win, sc: L.SCHEMA[path], sel: new Set(), anchor: null, q: '', sort: null, map: new Map(), rows: [], view: [], follow: path === 'log' });
      const sc = this.sc, p = sc.props, T = [], B = this.B = {};
      const add = (k, icon, text, fn, o) => { B[k] = btn(icon, text, fn, o); T.push(B[k]); };
      const canAdd = !sc.fixed && !sc.virtual && !sc.readonly;
      if (canAdd || path === 'interface') add('add', 'add', 'New', () => path === 'interface' ? this.addIface() : openForm(s, path, {}));
      add('edit', 'edit', 'Edit', () => this.openSel(), { class: 'wb-touch' });
      if (p.disabled) { add('on', 'on', 'Enable', () => this.act('enable')); add('off', 'off', 'Disable', () => this.act('disable')); }
      if (canAdd || sc.removable) add('rem', 'rem', 'Remove', () => this.act('remove'));
      if (p.comment) add('cmt', 'cmt', 'Comment', () => commentWin(s, path, this.ids()));
      if (path === 'interface/list/member') add('lists', 'menu', 'Lists', () => s.launch(L.MENU.find(m => m.label === 'Interface Lists')), { title: 'The names of the lists' });
      if (path === 'ip/dhcp-server/lease') add('static', 'pin', 'Make Static', () => this.each(r => makeStatic(s, r)));
      if (path === 'ip/dhcp-client') add('renew', 'refresh', 'Renew', () => this.each(r => s.cli('/ip dhcp-client renew [find interface="' + r.props.interface + '"]')));
      if (path === 'file') {
        const name = () => identity(s.dev).replace(/[^\w.-]/g, '_') + '-' + (rowsOf(s.dev, 'file').length + 1), v6 = major(s.dev) < 7;
        add('backup', 'copy', 'Backup', () => this.say(s.cli((v6 ? '/system backup save name=' : '/system/backup/save name=') + name()), "Couldn't save"), { title: 'Save a binary backup, for this same device' });
      }
      if (path === 'log') {
        const c = mk('input', { type: 'checkbox', checked: true, onchange: () => { this.follow = c.checked; this.update(); } });
        this.fbox = c; T.push(mk('label', { class: 'wb-ck' }, c, 'Follow'));
      }
      this.find = mk('input', { type: 'search', placeholder: 'Find', 'aria-label': 'Find in this table', oninput: () => { this.q = this.find.value.trim().toLowerCase(); this.update(); } });
      this.head = mk('thead'); this.table = mk('table', { class: 'wb-tb' }, this.head);
      this.scr = mk('div', { class: 'wb-scr', tabindex: '0', role: 'group', 'aria-label': sc.title + ' table' }, this.table);
      this.none = mk('p', { class: 'wb-empty mute' }); this.scr.append(this.none);
      this.count = mk('span'); this.msg = mk('span', { class: 'wb-msg' }); this.cp = btn('copy', 'Copy', () => copy(this.msg.textContent, this.cp)); this.cp.hidden = true;
      this.el = mk('div', { class: 'wb-pane' }, mk('div', { class: 'wb-tools' }, T, mk('span', { class: 'wb-find' }, ico('find'), this.find)), this.scr, mk('footer', { class: 'wb-stat' }, this.count, this.msg, this.cp));
      this.header();
      this.scr.addEventListener('click', e => this.click(e));
      this.scr.addEventListener('dblclick', e => { const b = e.target.closest('tbody'); if (b) this.open(b.dataset.id); });
      this.scr.addEventListener('mousedown', e => { if (e.shiftKey) e.preventDefault(); });
      this.scr.addEventListener('keydown', e => this.key(e));
      if (sc.ordered) this.dragRows();
      if (path === 'log') this.scr.addEventListener('scroll', () => { const end = this.scr.scrollHeight - this.scr.scrollTop - this.scr.clientHeight < 30; if (this.follow !== end && !this.auto) { this.follow = end; this.fbox.checked = end; } this.auto = false; });
    }
    // An ordered table is sorted by dragging a row up or down, as in the real program. On a touch screen: hold the row, then drag.
    dragRows() {
      const scr = this.scr; let d = null;
      const near = y => { // the row edge next to the pointer: { b, below }
        const all = this.view.map(r => this.map.get(r.id)).filter(Boolean), top = this.head.getBoundingClientRect().bottom; let hit = null;
        for (const b of all) { const r = b.getBoundingClientRect(); if (r.bottom <= top && b !== all[all.length - 1]) continue; hit = { b, below: y > (r.top + r.bottom) / 2 }; if (y < r.bottom) break; }
        return hit;
      };
      const mark = h => { scr.querySelectorAll('.wb-dt,.wb-db').forEach(b => b.classList.remove('wb-dt', 'wb-db')); if (h) h.b.classList.add(h.below ? 'wb-db' : 'wb-dt'); };
      const begin = () => { if (!this.sel.has(d.id)) { this.sel = new Set([d.id]); this.anchor = this.at = d.id; this.update(); } d.on = true; scr.classList.add('wb-drag'); this.picked().forEach(r => this.map.get(r.id).classList.add('wb-dg')); };
      const stop = () => { if (!d) return; clearTimeout(d.wait); clearInterval(d.roll); mark(null); scr.classList.remove('wb-drag'); scr.querySelectorAll('.wb-dg').forEach(b => b.classList.remove('wb-dg')); d = null; removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', stop); };
      const move = e => {
        if (!d || e.pointerId !== d.pid) return;
        d.y = e.clientY;
        if (!d.on) { const far = Math.abs(e.clientY - d.y0) > 5; if (d.touch) { if (far) stop(); return; } if (!far) return; begin(); }
        d.hit = near(d.y); mark(d.hit);
      };
      const up = e => {
        if (!d || e.pointerId !== d.pid) return;
        const { on, hit } = d; stop();
        if (!on) return;
        this.dragged = performance.now();
        if (!hit) return;
        const p = this.picked().filter(r => !r.dyn), n = this.rows.findIndex(r => r.id === hit.b.dataset.id) + (hit.below ? 1 : 0);
        if (!p.length || (n >= p[0].n && n <= p[p.length - 1].n + 1 && p[p.length - 1].n - p[0].n === p.length - 1)) return; // dropped where it was
        this.say(this.s.apply({ verb: 'move', path: this.path, ids: p.map(r => r.id), before: n < this.rows.length ? this.rows[n].id : null }), "Couldn't move");
      };
      scr.addEventListener('pointerdown', e => {
        const b = e.target.closest('tbody'), r = b && this.rows.find(x => x.id === b.dataset.id);
        if (e.button || !r || r.dyn || this.q || e.shiftKey || e.ctrlKey || e.metaKey) return;
        stop(); d = { id: r.id, y0: e.clientY, y: e.clientY, pid: e.pointerId, touch: e.pointerType === 'touch' };
        if (d.touch) d.wait = setTimeout(() => { if (d) begin(); }, 350);
        d.roll = setInterval(() => { if (!d || !d.on || !e.isTrusted) return; const q = scr.getBoundingClientRect(), t = this.head.getBoundingClientRect().bottom, v = d.y < t + 14 ? -8 : d.y > q.bottom - 18 ? 8 : 0; if (v) { scr.scrollTop += v; d.hit = near(d.y); mark(d.hit); } }, 30);
        addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', stop);
      });
      scr.addEventListener('touchmove', e => { if (d && d.on) e.preventDefault(); }, { passive: false });
      scr.addEventListener('keydown', e => { if (d && e.key === 'Escape') { e.stopPropagation(); stop(); } });
    }
    header() {
      const tr = mk('tr', null, mk('th', { class: 'wb-fl', title: 'Flags: ' + [...(this.sc.flags || '')].map(f => flagLetter(this.path, f, devs()[this.s.dev]) + ' ' + flagName(this.path, f, devs()[this.s.dev])).join(', ') }), this.sc.ordered ? mk('th', { class: 'wb-no', text: '#' }) : null);
      this.sc.cols.forEach(c => {
        const on = this.sort && this.sort.c === c, sortable = !this.sc.ordered && this.path !== 'log';
        tr.append(mk('th', { 'aria-sort': on ? (this.sort.d > 0 ? 'ascending' : 'descending') : null, title: c },
          sortable ? mk('button', { type: 'button', class: 'wb-th', onclick: () => { this.sort = on ? (this.sort.d > 0 ? { c, d: -1 } : null) : { c, d: 1 }; this.header(); this.update(); } }, pLabel(this.path, c), on ? mk('span', { text: this.sort.d > 0 ? ' \u25B4' : ' \u25BE' }) : null) : pLabel(this.path, c)));
      });
      this.head.replaceChildren(tr);
    }
    update() {
      const D = devs()[this.s.dev], cols = this.sc.cols, span = cols.length + 1 + (this.sc.ordered ? 1 : 0);
      this.rows = rowsOf(this.s.dev, this.path).map((r, i) => Object.assign({ n: i }, r, { id: r.id == null ? 'n' + i : String(r.id) }));
      let v = this.rows;
      if (this.q) v = v.filter(r => (cols.map(c => cell(c, r.props[c])).join(' ') + ' ' + (r.props.comment || '')).toLowerCase().includes(this.q));
      if (this.sort) { const { c, d } = this.sort; v = v.slice().sort((a, b) => d * cmp(a.props[c], b.props[c])); }
      this.view = v;
      const have = new Set(this.rows.map(r => r.id));
      this.sel.forEach(id => { if (!have.has(id)) this.sel.delete(id); });
      const keep = new Set(); let prev = this.head;
      v.forEach(r => {
        keep.add(r.id);
        let b = this.map.get(r.id);
        if (!b) { b = mk('tbody', { 'data-id': r.id }); b.h = ''; this.map.set(r.id, b); }
        const off = /X/.test(r.flags || '') || r.props.disabled === 'yes', bad = r.invalid || /I/.test(r.flags || ''), topics = this.path === 'log' ? String(r.props.topics || '') : '';
        const html = (r.props.comment ? '<tr class="wb-cm"><td></td><td colspan="' + (span - 1) + '">;;; ' + esc(r.props.comment) + '</td></tr>' : '') +
          '<tr><td class="wb-fl" title="' + esc([...(r.flags || '')].map(f => flagLetter(this.path, f, D) + ' ' + flagName(this.path, f, D)).join(', ')) + '">' + esc([...(r.flags || '')].map(f => flagLetter(this.path, f, D)).join('')) + '</td>' + (this.sc.ordered ? '<td class="wb-no">' + r.n + '</td>' : '') +
          cols.map(c => { const t = cell(c, r.props[c]); return '<td' + (/^(tx|rx|bytes|packets|size)$/.test(c) ? ' class="wb-r"' : '') + (t.length > 34 && c !== 'message' ? ' title="' + esc(t) + '"' : '') + '>' + esc(t) + '</td>'; }).join('') + '</tr>';
        if (b.h !== html) { b.innerHTML = html; b.h = html; }
        const cls = (this.sel.has(r.id) ? 'wb-sel ' : '') + (off ? 'wb-dis ' : '') + (bad && !off ? 'wb-bad ' : '') + (r.dyn ? 'wb-dyn ' : '') + (/error|critical/.test(topics) ? 'wb-bad' : /warning/.test(topics) ? 'wb-wrn' : '');
        if (b.className !== cls) b.className = cls;
        if (prev.nextSibling !== b) prev.after(b);
        prev = b;
      });
      this.map.forEach((b, id) => { if (!keep.has(id)) { b.remove(); this.map.delete(id); } });
      this.none.hidden = v.length > 0;
      setText(this.none, this.q ? 'Nothing here matches "' + this.q + '".' : this.B.add ? 'This list is empty. Use New to create the first item.' : 'This list is empty.');
      const n = this.sel.size, one = this.picked(), stat = one.filter(r => !r.dyn);
      setText(this.count, this.view.length + (this.view.length === 1 ? ' item' : ' items') + (n ? ', ' + n + ' selected' : ''));
      const B = this.B, set = (k, on) => { if (B[k]) B[k].disabled = !on; };
      set('rem', this.path === 'ip/dhcp-server/lease' ? n : stat.length); set('edit', n === 1 && !this.noForm()); set('cmt', stat.length);
      set('on', stat.some(r => r.props.disabled === 'yes')); set('off', stat.some(r => r.props.disabled !== 'yes'));
      set('power', n); set('static', one.some(r => r.dyn)); set('renew', n);
      if (this.follow) { const m = this.scr.scrollHeight; if (Math.abs(this.scr.scrollTop + this.scr.clientHeight - m) > 1) { this.auto = true; this.scr.scrollTop = m; } }
    }
    noForm() { return this.sc.readonly; }
    picked() { return this.rows.filter(r => this.sel.has(r.id)); }
    ids() { return this.picked().filter(r => !r.dyn).map(r => r.id); }
    pick(id, e) {
      const ids = this.view.map(r => r.id);
      if (e.shiftKey && this.anchor != null && ids.includes(this.anchor)) {
        const a = ids.indexOf(this.anchor), b = ids.indexOf(id);
        this.sel = new Set(ids.slice(Math.min(a, b), Math.max(a, b) + 1));
      } else if (e.ctrlKey || e.metaKey) { if (this.sel.has(id)) this.sel.delete(id); else this.sel.add(id); this.anchor = id; }
      else { this.sel = new Set([id]); this.anchor = id; }
      this.at = id;
      this.update();
    }
    click(e) {
      if (this.dragged && performance.now() - this.dragged < 250) return; // the click that ends a drag
      const b = e.target.closest('tbody');
      if (!b) { if (e.target === this.scr) { this.sel.clear(); this.update(); } return; }
      if (e.pointerType === 'touch' && this.sel.size === 1 && this.sel.has(b.dataset.id)) return this.open(b.dataset.id);
      this.pick(b.dataset.id, e);
    }
    key(e) {
      const ids = this.view.map(r => r.id), i = ids.indexOf(this.at);
      if (e.target !== this.scr) return;
      if (e.altKey && this.sc.ordered && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); return this.move(e.key === 'ArrowDown' ? 1 : -1); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const id = ids[Math.max(0, Math.min(ids.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))];
        if (id != null) { this.pick(id, { shiftKey: e.shiftKey }); this.map.get(id).scrollIntoView({ block: 'nearest' }); }
      } else if (e.key === 'Enter') this.openSel();
      else if (e.key === 'Delete' && this.B.rem && !this.B.rem.disabled) this.act('remove');
      else if (e.key.toLowerCase() === 'a' && (e.ctrlKey || e.metaKey)) { this.sel = new Set(ids); this.update(); }
      else return;
      e.preventDefault();
    }
    openSel() { const r = this.picked()[0]; if (r) this.open(r.id); }
    open(id) {
      const r = this.rows.find(x => x.id === id);
      if (!r || this.noForm()) return;
      if (this.path !== 'interface') return openForm(this.s, this.path, { id });
      const p = IFPATH[r.props.type] || (r.props.type === 'ethernet' ? IFPATH.ether : null), src = p && rowsOf(this.s.dev, p).find(x => x.props.name === r.props.name);
      if (src) openForm(this.s, p, { id: String(src.id) });
    }
    say(r, fail) {
      this.msg.classList.toggle('wb-e', !r.ok);
      this.msg.textContent = r.ok ? r.cmd || '' : (fail || 'Could not do that') + ': ' + r.error;
      this.msg.title = this.msg.textContent;
      this.cp.hidden = !r.ok || !r.cmd;
    }
    act(verb) { const ids = verb === 'remove' && this.path === 'ip/dhcp-server/lease' ? this.picked().map(r => r.id) : this.ids(); if (ids.length) this.say(this.s.apply({ verb, path: this.path, ids }), "Couldn't " + verb); }
    each(fn) { const all = this.picked().map(fn).filter(Boolean), bad = all.find(r => !r.ok); if (all.length) this.say(bad || { ok: true, cmd: all.map(r => r.cmd).join('; ') }); }
    move(d) { // keyboard: Alt with an arrow key
      const p = this.picked().filter(r => !r.dyn);
      if (!p.length || !this.sc.ordered) return;
      const at = d < 0 ? p[0].n - 1 : p[p.length - 1].n + 2;
      this.say(this.s.apply({ verb: 'move', path: this.path, ids: p.map(r => r.id), before: at < this.rows.length ? this.rows[Math.max(0, at)].id : null }), "Couldn't move");
    }
    addIface() {
      const old = this.el.querySelector('.wb-pop');
      if (old) return old.remove();
      const pop = mk('div', { class: 'wb-pop' }, [['VLAN', 'interface/vlan'], ['Bridge', 'interface/bridge'], ['WireGuard', 'interface/wireguard']].filter(x => allowed(this.s.dev, x[1]))
        .map(([t, p]) => mk('button', { type: 'button', class: 'wb-mi', onclick: () => { pop.remove(); openForm(this.s, p, {}); } }, t)));
      this.B.add.after(pop);
      setTimeout(() => document.addEventListener('pointerdown', function f(e) { if (!pop.contains(e.target)) { document.removeEventListener('pointerdown', f, true); setTimeout(() => pop.remove(), 0); } }, true), 0);
      pop.firstChild.focus();
    }
  }
  const cmp = (a, b) => {
    a = a == null ? '' : a; b = b == null ? '' : b;
    if (isNum(a) && isNum(b)) return a - b;
    return String(a).localeCompare(String(b), 'en', { numeric: true });
  };
  function cyclePower(s, r) {
    const port = r.props['default-name'] || (r.src && r.src['default-name']) || r.props.name;
    const done = sim().powerCycle(s.dev, port);
    const bad = done && done.ok === false;
    toast(bad ? done.reason || 'Could not power cycle ' + r.props.name : 'Power cycled ' + r.props.name + ': the device on it restarts');
    W.view.update();
    return bad ? { ok: false, error: done.reason || 'no power on this port' } : { ok: true, cmd: (major(s.dev) < 7 ? '/interface ethernet poe power-cycle ' : '/interface/ethernet/poe/power-cycle ') + r.props.name };
  }
  function powerWin(s, id) { // the small window behind the button Power Cycle of a port
    const win = new Win(s, 'power', 'Power Cycle', 340, 170, 'right'), l = rowsOf(s.dev, POE);
    const sel = mk('select', { 'aria-label': 'Interface' }, l.map(x => mk('option', { value: String(x.id) }, x.props.name))), sec = mk('input', { type: 'text', inputmode: 'numeric', value: '5', 'aria-label': 'Duration in seconds' }), err = mk('p', { class: 'wb-ferr', hidden: true });
    sel.value = String(id);
    const row = (n, e) => mk('div', { class: 'wb-f' }, mk('span', { class: 'wb-fl2' }, n), mk('div', { class: 'wb-fc' }, e));
    const go = () => { const n = +sec.value; if (!(n >= 1 && n <= 60)) { err.hidden = false; err.textContent = 'Duration is 1 to 60 seconds.'; win.fit(); return; } const x = cyclePower(s, l.find(q => String(q.id) === sel.value)); if (x.ok) win.close(); else { err.hidden = false; err.textContent = x.error; win.fit(); } };
    win.esc = true;
    win.body.append(mk('div', { class: 'wb-fs' }, mk('div', { class: 'wb-grid' }, row('Interface', sel), row('Duration (s)', sec)), err), mk('div', { class: 'wb-foot' }, mk('button', { type: 'button', text: 'Cancel', onclick: () => win.close() }), mk('button', { type: 'button', class: 'primary', text: 'Power Cycle', onclick: go })));
    win.fit(); return win;
  }
  function makeStatic(s, r) {
    if (!r.dyn) return null;
    const res = s.cli('/ip dhcp-server lease make-static [find address=' + r.props.address + ']');
    if (res.ok && major(s.dev) >= 7) res.cmd = '/ip/dhcp-server/lease/make-static [find address=' + r.props.address + ']';
    return res;
  }
  // The way in without the network: a laptop on site, plugged into a port. WinBox there connects to the MAC address. In the code this way is called `console`.
  const byLaptop = dev => 'Connect through the laptop in ' + ({ hq: 'Zagreb', rk: 'Rijeka', st: 'Split' }[devs()[dev].site] || 'the office');
  function commentWin(s, path, ids) {
    if (!ids.length) return;
    const win = new Win(s, 'cmt:' + path, 'Comment', 380, 210, 'right'), bar = cmdBar(s, '');
    const op = () => ({ verb: 'comment', path, ids, props: { comment: inp.value } }), err = mk('p', { class: 'wb-ferr', hidden: true });
    const inp = mk('input', { type: 'text', 'aria-label': 'Comment', class: 'wb-full', oninput: () => bar.set(s.toCmd(op())), onkeydown: e => { if (e.key === 'Enter') ok(); } });
    const ok = () => { const r = s.apply(op()); if (r.ok) win.close(); else { err.hidden = false; err.textContent = r.error; } };
    const r = rowsOf(s.dev, path).find(x => String(x.id) === ids[0]);
    inp.value = (r && r.props.comment) || '';
    win.esc = true;
    win.body.append(mk('div', { class: 'wb-fs' }, inp, err), bar.el, mk('div', { class: 'wb-foot' }, mk('button', { type: 'button', text: 'Cancel', onclick: () => win.close() }), mk('button', { type: 'button', class: 'primary', text: 'OK', onclick: ok })));
    bar.set(s.toCmd(op())); win.fit(); inp.focus(); inp.select();
  }

  // ---------------------------------------------------------------- edit forms
  // Window names, tabs and optional fields follow WinBox 4. An optional field is closed and shows only a plus until it is used.
  const TITLE = { 'ip/firewall/filter': 'Firewall Rule', 'ip/firewall/nat': 'NAT Rule', 'tool/netwatch': 'Netwatch Host', 'interface/wireguard/peers': 'WireGuard Peer', 'interface/bridge/port': 'Bridge Port', 'interface/bridge/vlan': 'Bridge VLAN',
    'interface/list': 'Interface List', 'interface/list/member': 'Interface List Member', 'ip/dhcp-server': 'DHCP Server', 'ip/dhcp-server/network': 'DHCP Network', 'ip/dhcp-server/lease': 'DHCP Lease', 'ip/pool': 'IP Pool', 'ip/dhcp-client': 'DHCP Client',
    'interface/ethernet': 'Interface', 'interface/vlan': 'Interface', 'interface/bridge': 'Interface', 'interface/wireguard': 'Interface', 'ip/service': 'IP Service' };
  const FTABS = {
    'ip/firewall/filter': [['General'], ['Advanced', 'src-address-list', 'dst-address-list'], ['Action', 'action', 'jump-target', 'log', 'log-prefix']],
    'ip/firewall/nat': [['General'], ['Advanced', 'src-address-list', 'dst-address-list'], ['Action', 'action', 'jump-target', 'log', 'log-prefix', 'to-addresses', 'to-ports']],
    'tool/netwatch': [['Host'], ['Up', 'up-script'], ['Down', 'down-script']],
    'interface/bridge': [['General'], ['STP', 'protocol-mode'], ['VLAN', 'vlan-filtering', 'pvid', 'frame-types', 'ingress-filtering']],
    'interface/bridge/port': [['General'], ['VLAN', 'pvid', 'frame-types', 'ingress-filtering']]
  };
  const CLOSED = { 'tool/netwatch': ['interval', 'timeout'], 'interface/wireguard/peers': ['endpoint-port'] }; // optional although they have a standard value
  const POE = 'interface/ethernet/poe', poeRow = (s, id) => rowsOf(s.dev, POE).find(x => String(x.id) === String(id));
  let serial = 0;
  function openForm(s, path, o) {
    const key = 'form:' + path + ':' + (o.id != null ? o.id : 'new' + ++serial), old = s.wins.find(w => w.key === key);
    if (old) { old.focus(); return old; }
    const win = new Win(s, key, L.SCHEMA[path].title, /firewall\/(filter|nat)/.test(path) ? 480 : 450, 260, 'right');
    win.esc = true;
    win.pane = new Form(s, path, win, o);
    win.body.append(win.pane.el);
    win.pane.update();
    win.fit();
    const f = win.pane.el.querySelector('.wb-fs .wb-f:not(.wb-top2) input:not([type=checkbox]),.wb-fs .wb-f:not(.wb-top2) select');
    if (f && !W.narrow && o.id == null) f.focus(); else win.pane.el.focus();
    return win;
  }
  class Form {
    constructor(s, path, win, o) {
      const sc = L.SCHEMA[path];
      Object.assign(this, { s, path, win, sc, id: o.id != null ? o.id : null, preset: o.preset || {}, single: !!sc.single, f: {}, live: {}, tab: 'General', show: {} });
      this.isNew = !this.single && this.id == null;
      this.fw = /firewall\/(filter|nat)$/.test(path);
      this.grid = {}; this.scr = mk('div', { class: 'wb-fs' });
      this.P = sc.props; let ft = FTABS[path];
      if (path === 'interface/ethernet' && this.id != null && poeRow(s, this.id)) { // a port that can give power has one more tab
        const q = L.SCHEMA[POE].props; this.poe = true; ft = [['General'], ['PoE', 'poe-out', 'poe-priority', 'poe-out-status']];
        this.P = Object.assign({}, sc.props, { 'poe-out': q['poe-out'], 'poe-priority': q['poe-priority'], 'poe-out-status': { t: 'str', ro: true, def: '' } });
      }
      this.ft = ft || [['General']];
      const T = this.ft.map(x => x[0]);
      T.forEach(t => { this.grid[t] = mk('div', { class: 'wb-grid' }); this.scr.append(this.grid[t]); });
      this.heads = T.length > 1 ? T.map(t => mk('button', { type: 'button', role: 'tab', class: 'wb-tab', onclick: () => this.go(t) }, t)) : [];
      const G0 = this.grid[T[0]];
      if (sc.props.disabled) {
        const id = 'wbf' + ++serial; this.en = mk('input', { type: 'checkbox', id, onchange: () => { this.off = !this.en.checked; this.changed(); } });
        G0.append(mk('div', { class: 'wb-f wb-top2' }, mk('label', { class: 'wb-fl2', for: id }, 'Enabled'), mk('div', { class: 'wb-fc' }, this.en)));
      }
      if (sc.props.comment) { this.field('comment', sc.props.comment); this.f.comment.el.classList.add('wb-top2'); }
      if (G0.firstChild) G0.append(mk('hr', { class: 'wb-hr' }));
      for (const p in this.P) if (p !== 'disabled' && p !== 'comment') this.field(p, this.P[p]);
      this.liveBox = mk('div', { class: 'wb-grid wb-live', hidden: true }); this.scr.append(this.liveBox);
      this.err = mk('p', { class: 'wb-ferr', role: 'alert', hidden: true });
      this.bar = cmdBar(s, this.isNew ? 'Fill in the form and the command appears here.' : 'Change something above and the command appears here.');
      const X = this.X = {}, tools = [], t = (k, i, n, fn) => { X[k] = btn(i, n, fn); tools.push(X[k]); };
      if (!this.single && !sc.fixed) { t('copy', 'copy', 'Copy', () => this.copy()); t('rem', 'rem', 'Remove', () => this.remove()); }
      if (this.poe) t('power', 'power', 'Power Cycle', () => powerWin(s, this.id));
      if (path === 'ip/dhcp-server/lease') t('static', 'pin', 'Make Static', () => { const r = this.row(), a = r && makeStatic(s, r); if (a && a.ok) this.win.close(); else if (a) this.fail(a.error); });
      const B = (k, n, fn, c) => X[k] = mk('button', { type: 'button', class: c || null, text: n, onclick: fn });
      this.state = mk('span', { class: 'wb-state' });
      this.el = mk('div', { class: 'wb-pane wb-form', tabindex: '-1' }, this.heads.length ? mk('div', { class: 'wb-tabs', role: 'tablist' }, this.heads) : null,
        mk('div', { class: 'wb-mid' }, this.scr, tools.length ? mk('div', { class: 'wb-tools wb-aside' }, tools, this.state) : null), this.err, sc.readonly ? null : this.bar.el,
        mk('div', { class: 'wb-foot' }, sc.readonly ? B('cancel', 'Close', () => win.close()) : [B('cancel', 'Cancel', () => win.close()), B('apply', 'Apply', () => this.save(false)), B('ok', 'OK', () => this.save(true), 'primary')]));
      this.el.addEventListener('keydown', e => {
        if (e.key === 'Enter' && /^(INPUT|SELECT)$/.test(e.target.tagName) && e.target.type !== 'checkbox' && !X.ok?.disabled) { e.preventDefault(); this.save(true); }
      });
      this.go(T[0]); this.fill(true);
    }
    row() {
      const l = rowsOf(this.s.dev, this.path), r = this.single ? l[0] : this.isNew ? null : l.find(x => String(x.id) === this.id);
      if (!r || !this.poe) return r;
      const q = poeRow(this.s, this.id); return q ? Object.assign({}, r, { props: Object.assign({}, r.props, { 'poe-out': q.props['poe-out'], 'poe-priority': q.props['poe-priority'], 'poe-out-status': q.props['poe-out-status'] }) }) : r;
    }
    base(p) { // value before editing
      const r = this.cur, d = this.P[p].def, v = this.isNew ? this.preset[p] : r && r.props[p];
      return v == null ? (d == null ? '' : d) : String(v);
    }
    options(sp) {
      const S = sim(), d = this.s.dev, t = sp.t;
      if (t === 'enum') return sp.v;
      if (/^(iface|ifaces|imatch|gw)$/.test(t)) return S.ifaces(d).map(i => i.name);
      if (t === 'lmatch') return rowsOf(d, 'interface/list').map(r => r.props.name);
      if (t === 'ref') return (sp.extra || []).concat(rowsOf(d, sp.path).map(r => r.props[sp.key]));
      return [];
    }
    field(p, sp) {
      const f = this.f[p] = { p, sp, dirty: false }, id = 'wbf' + ++serial, t = sp.t, edit = () => { f.dirty = true; this.err.hidden = true; if (f.bad) this.check(f); this.changed(); };
      const pick = !sp.ro && (/^(iface|imatch|lmatch|ref)$/.test(t) || (t === 'enum' && !sp.open));
      let box;
      if (sp.ro) { f.inp = box = mk('output', { class: 'wb-ro' + (/key|mac/.test(t) ? ' mono' : '') }); f.get = () => box.textContent; f.set = v => setText(box, v || '-'); }
      else if (t === 'bool') { f.inp = box = mk('input', { type: 'checkbox', id, onchange: edit }); f.get = () => box.checked ? 'yes' : 'no'; f.set = v => { box.checked = v === 'yes'; }; }
      else if (pick) {
        f.inp = box = mk('select', { id, onchange: edit });
        const blank = sp.def === '' || (sp.def == null);
        f.get = () => f.inp.value; f.key = '';
        f.set = v => {
          const o = this.options(sp), all = (blank ? [''] : []).concat(o, v && !o.includes(v) ? [v] : []), k = all.join('\n');
          if (k !== f.key) { f.key = k; f.inp.replaceChildren(...all.map(x => mk('option', { value: x }, x || (sp.req ? 'choose...' : '')))); }
          if (f.inp.value !== v) f.inp.value = v;
        };
      } else if (t === 'ifaces') {
        const chips = mk('span', { class: 'wb-chips' }), sel = mk('select', { id, onchange: () => { if (sel.value) { f.v.push(sel.value); sel.value = ''; draw(); edit(); } } });
        f.v = []; f.inp = sel; box = mk('div', { class: 'wb-multi' }, chips, sel);
        const draw = () => {
          chips.replaceChildren(...f.v.map((x, i) => mk('button', { type: 'button', class: 'wb-chip', title: 'Remove ' + x, onclick: () => { f.v.splice(i, 1); draw(); edit(); } }, x, ico('off'))));
          sel.replaceChildren(mk('option', { value: '' }, 'add interface...'), ...this.options(sp).filter(x => !f.v.includes(x)).map(x => mk('option', { value: x }, x)));
        };
        f.get = () => f.v.join(','); f.set = v => { const k = v + '|' + this.options(sp); if (k === f.key && f.get() === v) return; f.key = k; f.v = v ? v.split(',') : []; draw(); };
      } else if (t === 'enums') {
        const cs = sp.v.map(x => mk('input', { type: 'checkbox', value: x, onchange: edit }));
        f.inp = cs[0]; box = mk('div', { class: 'wb-cks', role: 'group', 'aria-label': label(p) }, cs.map(c => mk('label', { class: 'wb-ck' }, c, c.value)));
        f.get = () => cs.filter(c => c.checked).map(c => c.value).join(','); f.set = v => { const a = v.split(','); cs.forEach(c => { c.checked = a.includes(c.value); }); };
      } else {
        const list = t === 'gw' || sp.open;
        f.inp = box = t === 'script' ? mk('textarea', { id, rows: 2, spellcheck: 'false', class: 'mono', oninput: edit }) :
          mk('input', { type: 'text', id, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', list: list ? id + 'l' : null, inputmode: t === 'num' ? 'numeric' : null, class: t === 'key' ? 'mono' : null, oninput: edit, placeholder: HINT[t] || null });
        if (list) box = mk('span', { class: 'wb-dl' }, box, mk('datalist', { id: id + 'l' }, (sp.v || this.options(sp)).map(x => mk('option', { value: x }))));
        f.get = () => f.inp.value.trim(); f.set = v => { if (f.inp.value !== v) f.inp.value = v; };
        f.inp.addEventListener('change', () => this.check(f));
      }
      if (!sp.ro && (sp.neg || /^(match|imatch|lmatch)$/.test(t))) { // the "!" box in front of a matcher
        const g = f.get, st = f.set, no = mk('button', { type: 'button', class: 'wb-not', 'aria-pressed': 'false', title: 'Not: match everything except this', onclick: () => { no.setAttribute('aria-pressed', String(no.getAttribute('aria-pressed') !== 'true')); edit(); } }, '!');
        f.get = () => { const v = g(); return v && !v.startsWith('!') && no.getAttribute('aria-pressed') === 'true' ? '!' + v : v; };
        f.set = v => { const n = v.startsWith('!'); no.setAttribute('aria-pressed', String(n)); st(n ? v.slice(1).trim() : v); };
        box = mk('div', { class: 'wb-neg' }, no, box);
      }
      f.msg = mk('span', { class: 'wb-fe', id: id + 'e', hidden: true });
      const std = sp.def == null ? '' : String(sp.def);
      if (!sp.ro && !sp.req && !this.single && p !== 'comment' && t !== 'bool' && t !== 'script' && (std === '' || (CLOSED[this.path] || []).includes(p))) {
        const inner = box, g = f.get, st = f.set, say = pLabel(this.path, p);
        f.plus = mk('button', { type: 'button', class: 'wb-plus', 'aria-label': 'Open the field ' + say, title: 'Open this optional field', text: '+', onclick: () => { f.open = true; show(); (f.inp || inner).focus(); } });
        const minus = mk('button', { type: 'button', class: 'wb-plus', 'aria-label': 'Empty and close the field ' + say, title: 'Empty and close this field', text: '\u2212', onclick: () => { f.open = false; st(std); show(); edit(); f.plus.focus(); } });
        const show = () => { const on = !!f.open || (g() !== '' && g() !== std); f.plus.hidden = on; inner.hidden = minus.hidden = !on; };
        f.set = v => { st(v); show(); };
        box = mk('div', { class: 'wb-opt' }, f.plus, inner, minus); show();
      }
      f.el = mk('div', { class: 'wb-f' }, mk(t === 'enums' || sp.ro ? 'span' : 'label', { class: 'wb-fl2', for: t === 'enums' || sp.ro ? null : id, title: p }, pLabel(this.path, p)), mk('div', { class: 'wb-fc' }, box, f.msg));
      const g = (this.ft.find(x => x.indexOf(p) > 0) || this.ft[0])[0];
      f.tab = g; this.grid[g].append(f.el);
    }
    go(t) {
      this.tab = t;
      this.heads.forEach(b => b.setAttribute('aria-selected', String(b.textContent === t)));
      for (const k in this.grid) this.grid[k].hidden = k !== t;
    }
    isOff() { return this.off != null ? this.off : (this.isNew ? this.preset.disabled : this.cur && this.cur.props.disabled) === 'yes'; }
    vis() { // fields that only matter for some choices
      const f = this.f, act = f.action && f.action.get(), hide = (p, on) => { if (f[p]) f[p].el.hidden = !(on || f[p].get()); };
      if (this.fw) { hide('jump-target', act === 'jump'); hide('to-addresses', /^(src|dst)-nat$/.test(act)); hide('to-ports', /nat$|redirect|masquerade/.test(act)); hide('log-prefix', f.log && f.log.get() === 'yes'); }
      if (f.port && f.type && this.path === 'tool/netwatch') hide('port', f.type.get() === 'tcp-conn');
    }
    fill(all) {
      this.cur = this.row();
      for (const p in this.f) { const f = this.f[p]; if (all) f.dirty = false; if (!f.dirty && (all || document.activeElement !== f.inp)) f.set(this.base(p)); }
      if (all) { this.off = null; for (const p in this.f) if (this.f[p].plus) { this.f[p].open = false; this.f[p].set(this.f[p].get()); } }
      if (this.en) this.en.checked = !this.isOff();
    }
    props() {
      const out = {};
      for (const p in this.f) {
        const f = this.f[p];
        if (f.sp.ro || f.el.hidden) continue;
        const v = f.get(), d = f.sp.def == null ? '' : f.sp.def;
        if (this.isNew ? v !== d || (f.sp.req && v !== '') || (this.fw && p === 'action') : f.dirty && v !== this.base(p)) out[p] = v;
      }
      const was = !this.isNew && this.cur && this.cur.props.disabled === 'yes';
      if (this.isNew ? this.isOff() : this.off != null && this.off !== was) out.disabled = this.off || (this.isNew && this.isOff()) ? 'yes' : 'no';
      if (this.isNew && this.sc.newEnabled && !out.disabled) out.disabled = 'no';
      return out;
    }
    ops(props) { // power settings of a port live in a menu of their own
      if (!this.poe) return [this.op(props)];
      const a = {}, b = {}; for (const k in props) (/^poe-/.test(k) ? b : a)[k] = props[k];
      return [Object.keys(a).length ? this.op(a) : null, Object.keys(b).length ? { verb: 'set', path: POE, ids: [this.id], props: b } : null].filter(Boolean);
    }
    op(props) { return this.isNew ? { verb: 'add', path: this.path, props } : { verb: 'set', path: this.path, ids: this.single ? [] : [this.id], props }; }
    changed() {
      this.vis();
      const p = this.props(), any = Object.keys(p).some(k => !(this.isNew && ((k === 'disabled' && p[k] === 'no') || (k === 'action' && p[k] === 'accept'))));
      const high = this.bar.el.offsetHeight;
      this.bar.set(any ? this.ops(p).map(o => this.s.toCmd(o)).join('\n') : '');
      if (this.bar.el.offsetHeight > high && high && !this.win.sized && !this.win.max && !W.narrow) { // a longer command must not cover the field being typed in
        if (this.scr.scrollHeight > this.scr.clientHeight + 1) this.win.fit();
        if (this.scr.contains(document.activeElement)) document.activeElement.scrollIntoView({ block: 'nearest' });
      }
      const X = this.X, off = this.isOff();
      if (X.dis) { setText(X.dis.querySelector('span'), off ? 'Enable' : 'Disable'); const i = X.dis.querySelector('svg'), w = ico(off ? 'on' : 'off'); if (i.getAttribute('class') !== w.getAttribute('class')) i.replaceWith(w); }
      const pend = this.off != null && this.cur && this.off !== (this.cur.props.disabled === 'yes');
      setText(this.state, this.cur && this.cur.dyn ? 'dynamic, made by the router' : off ? (pend ? 'will be disabled' : 'disabled') : pend ? 'will be enabled' : '');
    }
    update() {
      this.fill(false);
      const r = this.cur, gone = !this.isNew && !r, ro = r && r.dyn, X = this.X;
      const nm = r && (r.props.name || r.props.address || r.props.interface || r.props['dst-address'] || r.props.comment);
      if (!this.single) {
        const one = this.sc.title.replace(/sses$/, 'ss').replace(/([^s])s$/, '$1'), w = this.win;
        w.rename((this.isNew ? 'New ' : '') + (TITLE[this.path] || one) + (nm || (r && r.props.chain) ? ' > ' + (nm || r.props.chain) : '')); w.el.dataset.w = (this.isNew ? 'New ' : '') + one;
      }
      ['ok', 'apply', 'dis', 'cmt', 'copy', 'rem'].forEach(k => { if (X[k]) { X[k].disabled = gone || !!ro; if (k === 'rem' || k === 'copy') X[k].hidden = this.isNew; } });
      if (this.en) this.en.disabled = gone || !!ro;
      if (X.static) X.static.hidden = !ro;
      this.scr.classList.toggle('wb-lock', gone || !!ro);
      this.scr.inert = false;
      for (const p in this.f) if (this.f[p].inp && !this.f[p].sp.ro) this.f[p].inp.disabled = !!(gone || ro);
      if (gone) this.fail('This item no longer exists on the router.');
      // live, read-only values the table also shows
      const live = {};
      if (r) (this.sc.readonly ? Object.keys(r.props) : (this.sc.cols || []).concat(this.path === 'ip/dns' ? ['cache-used'] : [])).forEach(c => { if (!this.sc.props[c] && r.props[c] != null) live[c] = cell(c, r.props[c]); });
      const keys = Object.keys(live), k = keys.join();
      if (k !== this.lk) { this.lk = k; this.live = {}; this.liveBox.replaceChildren(...keys.map(c => mk('div', { class: 'wb-f' }, mk('span', { class: 'wb-fl2', title: c }, label(c)), mk('div', { class: 'wb-fc' }, this.live[c] = mk('output', { class: 'wb-ro' }))))); this.liveBox.hidden = !keys.length; }
      keys.forEach(c => setText(this.live[c], live[c] || '-'));
      this.changed();
    }
    mark(f, e) { f.bad = !!e; f.msg.hidden = !e; f.msg.textContent = e || ''; f.el.classList.toggle('wb-bade', !!e); if (f.inp) { f.inp.setAttribute('aria-invalid', String(!!e)); f.inp.setAttribute('aria-describedby', f.msg.id); } return !e; }
    check(f) {
      const v = f.get();
      if (f.sp.req && v === '') return this.mark(f, 'This field is needed.');
      if (!f.dirty && !this.isNew) return this.mark(f, null);
      if (v === (f.sp.def || '')) return this.mark(f, null);
      return this.mark(f, L.validate ? L.validate(sim(), this.s.dev, this.path, f.p, v) : null);
    }
    fail(t) { this.err.hidden = false; setText(this.err, t); }
    save(close) {
      let first = null;
      for (const p in this.f) { const f = this.f[p]; if (!f.sp.ro && !f.el.hidden && !this.check(f) && !first) first = f; }
      if (first) { this.go(first.tab); if (first.inp) first.inp.focus(); return; }
      const props = this.props();
      if (!this.isNew && !Object.keys(props).length) { if (close) this.win.close(); return; }
      let r; for (const o of this.ops(props)) { r = this.s.apply(o); if (!r.ok) break; }
      if (!r.ok) {
        this.fail((this.isNew ? "Couldn't add: " : "Couldn't change: ") + r.error);
        const p = Object.keys(this.f).filter(x => new RegExp('(^|[^\\w-])' + x + '($|[^\\w-])').test(r.error)).sort((a, b) => b.length - a.length)[0];
        if (p && !this.f[p].sp.ro) { this.go(this.f[p].tab); this.mark(this.f[p], r.error); }
        return;
      }
      if (close) return this.win.close();
      if (this.isNew && r.id != null) { this.isNew = false; this.id = String(r.id); this.win.key = 'form:' + this.path + ':' + this.id; }
      this.err.hidden = true;
      this.fill(true); this.update();
      this.bar.done();
    }
    copy() {
      const preset = {};
      for (const p in this.sc.props) if (!this.sc.props[p].ro) { const v = p === 'disabled' ? (this.isOff() ? 'yes' : 'no') : this.f[p].get(); if (v !== (this.sc.props[p].def || '')) preset[p] = v; }
      openForm(this.s, this.path, { preset });
    }
    remove() { const r = this.s.apply({ verb: 'remove', path: this.path, ids: [this.id] }); if (r.ok) this.win.close(); else this.fail("Couldn't remove: " + r.error); }
  }
  const HINT = { cidr: '10.0.0.1/24', net: '10.0.0.0/24', ports: '80,443', vids: '10,20', range: '10.0.0.100-10.0.0.200', rate: '20M/20M (upload/download)', nets: '10.0.0.0/24,10.0.1.0/24', gw: 'address or interface', targets: 'address or prefix', ips: '1.1.1.1,8.8.8.8', time: '30s' };

  // ---------------------------------------------------------------- terminal
  function Terminal(s) {
    const n = s.wins.filter(w => w.term).length, win = new Win(s, 'term:' + ++serial, 'Terminal' + (n ? ' ' + (n + 1) : ''), 700, 400);
    const cs = L.cli.session(s.dev), out = mk('div', { class: 'wb-out', role: 'log' }), pr = mk('span', { class: 'wb-pr' });
    const inp = mk('textarea', { rows: 1, class: 'wb-in', 'aria-label': 'Command', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'send' });
    const scr = mk('div', { class: 'wb-term' }, out, mk('div', { class: 'wb-line' }, pr, inp));
    let hi = s.hist.length, keep = '';
    const end = () => { scr.scrollTop = scr.scrollHeight; scr.scrollLeft = 0; };
    const grow = () => { inp.style.height = 'auto'; inp.style.height = inp.scrollHeight + 'px'; };
    const put = t => { inp.value = t; grow(); inp.focus(); inp.setSelectionRange(t.length, t.length); end(); };
    const prompt = () => {
      let p; try { p = L.cli.prompt(sim(), cs); } catch (e) { p = '[admin@' + s.dev + '] >'; }
      if (sim().safe(s.dev) && !/safe/i.test(p)) p = p.replace(/>\s*$/, '<SAFE>');
      setText(pr, p.replace(/\s*$/, ' '));
    };
    const print = (text, cls) => { String(text).split('\n').forEach(t => out.append(mk('div', { class: (cls ? 'wb-o-' + cls : '') + (/\S {2,}\S/.test(t) ? ' wb-pre' : '') }, t || '\u00a0'))); while (out.childNodes.length > 1500) out.firstChild.remove(); };
    const run = text => {
      text.replace(/\\\r?\n[ \t]*/g, '').split(/\r?\n/).forEach(line => {
        print(pr.textContent + line, 'echo');
        if (!line.trim()) return;
        if (s.hist[s.hist.length - 1] !== line) s.hist.push(line);
        let r;
        try { r = quiet(() => L.cli.exec(sim(), cs, line)); } catch (e) { r = { out: [{ text: 'error: ' + e.message, cls: 'err' }] }; }
        if (r.clear) out.replaceChildren();
        (r.out || []).forEach(o => print(o.text, o.cls));
        prompt();
        if (r.quit) setTimeout(() => win.close(), 0);
      });
      hi = s.hist.length; end(); W.view.update();
    };
    const hist = d => { if (hi === s.hist.length) keep = inp.value; hi = Math.max(0, Math.min(s.hist.length, hi + d)); put(hi === s.hist.length ? keep : s.hist[hi]); };
    const tab = () => {
      const at = inp.selectionStart, rest = inp.value.slice(at), r = L.cli.complete(sim(), cs, inp.value.slice(0, at)), opts = r.options || [];
      if (opts.length > 1) { print(pr.textContent + inp.value, 'echo'); print(opts.join('  '), 'opt'); }
      if (r.line != null) { inp.value = r.line + rest; inp.setSelectionRange(r.line.length, r.line.length); grow(); }
      inp.focus(); end();
    };
    inp.addEventListener('input', grow);
    inp.addEventListener('keydown', e => {
      const c = e.ctrlKey && !e.altKey && !e.metaKey, none = inp.selectionStart === inp.selectionEnd, k = e.key.toLowerCase(), multi = inp.value.includes('\n');
      if (e.isComposing) return;
      if (e.key === 'Enter' && !e.shiftKey) { const t = inp.value; inp.value = ''; grow(); run(t); }
      else if (e.key === 'Tab' && !e.shiftKey) tab();
      else if (e.key === 'F1') { (L.cli.exec(sim(), cs, 'help').out || []).forEach(o => print(o.text, o.cls)); end(); }
      else if (e.key === 'ArrowUp' && !multi) hist(-1);
      else if (e.key === 'ArrowDown' && !multi) hist(1);
      else if (c && k === 'x' && none) { s.safe(); prompt(); print(sim().safe(s.dev) ? '[Safe Mode taken]' : '[Safe Mode released]', 'ok'); end(); }
      else if (c && k === 'c' && none) { print(pr.textContent + inp.value + '^C', 'echo'); inp.value = ''; grow(); end(); }
      else if (c && k === 'd' && sim().safe(s.dev) && !inp.value) { sim().safeUndo(s.dev); prompt(); print('[Safe Mode: changes undone]', 'ok'); end(); }
      else if (c && k === 'l') { out.replaceChildren(); }
      else return;
      e.preventDefault();
    });
    inp.addEventListener('paste', e => { // several lines run one after the other, as in a real terminal
      const t = (e.clipboardData && e.clipboardData.getData('text') || '').replace(/\\\r?\n[ \t]*/g, '');
      if (!/\r?\n/.test(t)) return;
      e.preventDefault();
      const all = inp.value.slice(0, inp.selectionStart) + t, rest = inp.value.slice(inp.selectionEnd), i = all.lastIndexOf('\n');
      inp.value = ''; run(all.slice(0, i).replace(/\r/g, '')); put(all.slice(i + 1) + rest);
    });
    scr.addEventListener('click', () => { if (!String(getSelection())) inp.focus({ preventScroll: true }); });
    win.body.append(scr, mk('div', { class: 'wb-keys' }, mk('button', { type: 'button', text: 'Tab', onclick: tab }), btn('up', '', () => hist(-1), { title: 'Previous command' }), btn('down', '', () => hist(1), { title: 'Next command' }), mk('button', { type: 'button', text: 'Safe Mode', onclick: () => { s.safe(); prompt(); } })));
    win.el.classList.add('wb-tw');
    print('Terminal on ' + identity(s.dev) + ', RouterOS ' + devs()[s.dev].version + '. Tab completes a word, help lists the commands, arrow up repeats, Ctrl+X is Safe Mode.', 'dim');
    prompt();
    win.term = { put, run }; win.pane = { update: prompt };
    if (!W.narrow) inp.focus();
    return win;
  }

  // ---------------------------------------------------------------- tools
  function toolWin(s, m, fields, cols, w) {
    const win = new Win(s, 'menu:' + m.label, m.label, w || 540, 340), body = mk('tbody'), msg = mk('span'), start = mk('button', { type: 'button', class: 'primary', text: 'Start' }), stop = mk('button', { type: 'button', text: 'Stop', disabled: true });
    const scr = mk('div', { class: 'wb-scr' }, mk('table', { class: 'wb-tb' }, mk('thead', null, mk('tr', null, cols.map(c => mk('th', { text: c })))), body));
    win.body.append(mk('div', { class: 'wb-pane' }, mk('div', { class: 'wb-ask' }, fields, start, stop), scr, mk('footer', { class: 'wb-stat' }, msg)));
    const o = {
      win, msg, scr, body, timer: null, on: false,
      row(cells, cls) { const near = scr.scrollHeight - scr.scrollTop - scr.clientHeight < 40; body.append(mk('tr', { class: cls }, cells.map(c => mk('td', { text: c == null ? '' : String(c) })))); if (body.childNodes.length > 500) body.firstChild.remove(); if (near) scr.scrollTop = scr.scrollHeight; },
      set(on) { o.on = on; start.disabled = on; stop.disabled = !on; if (!on) { clearTimeout(o.timer); o.timer = null; } }
    };
    start.addEventListener('click', () => o.go()); stop.addEventListener('click', () => { o.set(false); if (o.end) o.end(); });
    win.onclose = () => o.set(false);
    win.menu = m;
    return o;
  }
  const targetInput = (o, name) => { const id = 'wbf' + ++serial, i = mk('input', { type: 'text', id, value: '1.1.1.1', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', onkeydown: e => { if (e.key === 'Enter') o().go(); } }); return { i, el: [mk('label', { for: id, text: name }), i] }; };
  function target(s, text) {
    text = text.trim();
    if (!text) return { error: 'Type an address first.' };
    if (isIp(text)) return { ip: text };
    let r; try { r = sim().resolve(s.dev, text); } catch (e) { r = null; }
    return r && r.ok ? { ip: r.ip } : { error: 'Could not resolve ' + text + (r && r.reason ? ': ' + r.reason : '. Use an IP address.') };
  }
  function PingApp(s, m) {
    const t = targetInput(() => o, 'Ping To'), o = toolWin(s, m, t.el, ['Seq', 'Host', 'Time', 'Size', 'TTL', 'Status']);
    let seq, ok, times;
    o.go = () => {
      const g = target(s, t.i.value);
      o.body.replaceChildren(); seq = ok = 0; times = [];
      if (g.error) { o.msg.textContent = g.error; o.msg.className = 'wb-e'; return; }
      o.msg.className = ''; o.set(true);
      const one = () => {
        const r = sim().ping(s.dev, g.ip, 1), a = (r.replies || [])[0] || {};
        if (a.ok) { ok++; times.push(+a.ms || 0); o.row([seq, a.from || g.ip, fmtMs(a.ms), 56, a.ttl, '']); }
        else o.row([seq, a.from || g.ip, '', '', '', a.error || 'timeout'], 'wb-bad');
        if (a.ok) s.look('ping ' + g.ip);
        seq++;
        o.msg.textContent = ok + ' of ' + seq + ' received, ' + Math.round(100 * (seq - ok) / seq) + '% lost' + (ok ? ', average ' + fmtMs(times.reduce((x, y) => x + y, 0) / ok) : '') + (!ok && r.reason ? '. ' + r.reason : '');
        o.timer = setTimeout(one, 1000);
      };
      one();
    };
    t.i.select(); return o.win;
  }
  const fmtMs = v => v == null ? '' : v < 1 ? '<1 ms' : v < 10 ? (+v).toFixed(1) + ' ms' : Math.round(v) + ' ms';
  function TraceApp(s, m) {
    const t = targetInput(() => o, 'Traceroute To'), o = toolWin(s, m, t.el, ['Hop', 'Host', 'Loss', 'Last']);
    o.go = () => {
      const g = target(s, t.i.value);
      o.body.replaceChildren();
      if (g.error) { o.msg.textContent = g.error; o.msg.className = 'wb-e'; return; }
      o.msg.className = ''; o.set(true);
      const hops = sim().trace(s.dev, g.ip) || []; let i = 0;
      s.look('traceroute ' + g.ip);
      o.msg.textContent = 'Tracing the way to ' + g.ip;
      const one = () => {
        const h = hops[i++];
        if (!h) { const last = hops[hops.length - 1]; o.set(false); o.msg.textContent = last && last.address === g.ip ? 'Reached ' + g.ip + ' in ' + hops.length + (hops.length === 1 ? ' hop.' : ' hops.') : 'Did not reach ' + g.ip + '. Look at the first hop that stays silent.'; return; }
        o.row([h.n, h.address || '', h.address ? '0%' : '100%', h.address ? fmtMs(h.ms) : 'timeout'], h.address ? '' : 'wb-bad');
        o.timer = setTimeout(one, h.address ? 350 : 700);
      };
      one();
    };
    t.i.select(); return o.win;
  }
  function TorchApp(s, m) {
    const sel = mk('select', { 'aria-label': 'Interface' }, sim().ifaces(s.dev).map(i => mk('option', { value: i.name }, i.name)));
    const o = toolWin(s, m, [mk('span', { text: 'Interface' }), sel], ['Src. Address', 'Dst. Address', 'Protocol', 'Port', 'Tx Rate', 'Rx Rate'], 640);
    const draw = () => {
      if (!o.on) return;
      const f = sim().torch(s.dev, sel.value) || [], rate = (r, k) => r[k] != null ? +r[k] : 0;
      const html = f.map(r => '<tr>' + [r.srcIp || r['src-address'] || r.src, r.dstIp || r['dst-address'] || r.dst, r.proto || r.protocol, r.port || r['dst-port'] || '', fmtRate(rate(r, 'tx')), fmtRate(rate(r, 'rx'))].map((c, i) => '<td' + (i > 3 ? ' class="wb-r"' : '') + '>' + esc(c) + '</td>').join('') + '</tr>').join('');
      if (o.h !== html) { o.body.innerHTML = html; o.h = html; }
      o.msg.textContent = f.length ? f.length + (f.length === 1 ? ' flow' : ' flows') + ' on ' + sel.value : 'No traffic on ' + sel.value + ' right now.';
    };
    o.go = () => { o.h = null; o.set(true); draw(); };
    o.end = () => { o.msg.textContent = 'Stopped.'; };
    sel.addEventListener('change', () => { if (o.on) o.go(); });
    o.win.pane = { update: draw };
    return o.win;
  }

  // ---------------------------------------------------------------- connect screen
  const MGMT = { 'hq-gw': '10.10.99.1', 'hq-sw': '10.10.99.2', 'rk-gw': '10.255.0.2', 'st-gw': '10.255.0.3' };
  function mgmtIp(dev) {
    const a = sim().addrs(dev).filter(x => !x.disabled && !x.invalid).map(x => x.ip);
    return a.find(i => i.startsWith('10.10.99.')) || a.find(i => i.startsWith('10.255.')) || MGMT[dev] || a[0] || '';
  }
  // Devices in the admin PC's own layer 2 network, which is all that real neighbour discovery can show.
  function neighbors() {
    const S = sim(), d = devs(), out = [];
    const add = (dev, port) => {
      if (!d[dev] || out.some(x => x.dev === dev)) return;
      const a = S.addrs(dev).filter(x => !x.disabled && !x.invalid), at = a.find(x => x.interface === port) || a.find(x => x.ip === mgmtIp(dev)) || a[0];
      out.push(entry(dev, at ? at.ip : '', port));
    };
    if (S._flood) S._flood('admin-pc', 'nic').ends.forEach(e => add(e.node, e.iface)); // everything a broadcast from the PC reaches
    const p = S.linkUp('admin-pc', 'nic') && S.peerOf('admin-pc', 'nic'); // the device at the other end of the cable
    if (p) add(p.node, p.port);
    return out;
  }
  function entry(dev, ip, port) {
    const d = devs()[dev], res = (rowsOf(dev, 'system/resource')[0] || { props: {} }).props;
    return { dev, mac: d.mac, ip, id: named(dev), ver: res.version || d.version, board: d.model, up: res.uptime || '', port: port || '' };
  }
  const CC = [['mac', 'MAC Address'], ['ip', 'IP Address'], ['id', 'Identity'], ['ver', 'Version'], ['board', 'Board'], ['up', 'Uptime'], ['port', "Board's Port"]];
  class Connect {
    constructor() {
      Object.assign(this, { tab: 'Saved', sort: { c: 'ip', d: 1 }, q: '', sel: null, key: '' });
      const F = (l, n, c) => mk('div', { class: 'wb-cf' }, n.id ? mk('label', { for: n.id, text: l }) : mk('span', { class: 'wb-lb', text: l }), n, c);
      this.to = mk('input', { type: 'text', id: 'wb-to', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'IP or MAC address', onkeydown: e => { if (e.key === 'Enter') this.go(); } });
      this.login = mk('input', { type: 'text', id: 'wb-login', value: 'admin', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', onkeydown: e => { if (e.key === 'Enter') this.go(); } });
      this.space = mk('select', { id: 'wb-space' }, mk('option', { value: 'own' }, '<own>'), mk('option', { value: 'none' }, '<none>'));
      this.err = mk('div', { class: 'wb-cerr', role: 'alert', hidden: true });
      this.back = mk('div', { class: 'wb-back' });
      this.heads = ['Saved', 'Neighbors'].map(t => mk('button', { type: 'button', role: 'tab', class: 'wb-tab', onclick: () => { this.tab = t; this.sel = null; this.update(); } }, t));
      this.find = mk('input', { type: 'search', placeholder: 'Find', 'aria-label': 'Find a device', oninput: () => { this.q = this.find.value.trim().toLowerCase(); this.update(); } });
      this.table = mk('table', { class: 'wb-tb' }); this.none = mk('p', { class: 'wb-empty mute' }); this.count = mk('span'); this.tip = mk('span', { class: 'mute wb-tip' });
      const scr = mk('div', { class: 'wb-scr' }, this.table, this.none);
      this.el = mk('div', { class: 'wb-conn' },
        mk('div', { class: 'wb-left' }, mk('h2', { text: 'Connect to a device' }), F('Connect to', this.to), F('Login', this.login), F('Password', mk('span', { class: 'mute', text: 'none in this lab' })), F('Workspace', this.space),
          mk('div', { class: 'wb-cf' }, mk('span'), mk('div', { class: 'wb-row' }, mk('button', { type: 'button', class: 'primary', text: 'Connect', onclick: () => this.go() }))), this.err, this.back),
        mk('div', { class: 'wb-right' }, mk('div', { class: 'wb-tabs', role: 'tablist' }, this.heads),
          mk('div', { class: 'wb-tools' }, btn('refresh', 'Refresh', () => { this.key = ''; this.update(); }), mk('span', { class: 'wb-find' }, ico('find'), this.find)), scr, mk('footer', { class: 'wb-stat' }, this.count, this.tip)));
      scr.addEventListener('click', e => {
        const th = e.target.closest('th'), tr = e.target.closest('tr[data-dev]');
        if (th) { const c = th.dataset.c; this.sort = { c, d: this.sort.c === c ? -this.sort.d : 1 }; this.update(); this.table.querySelector('th[data-c="' + c + '"] button').focus(); }
        else if (tr) this.pick(tr);
      });
      scr.addEventListener('dblclick', e => { const tr = e.target.closest('tr[data-dev]'); if (tr) { this.pick(tr); this.go(); } });
      scr.addEventListener('keydown', e => { const tr = e.target.closest('tr[data-dev]'); if (tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); this.pick(tr); if (e.key === 'Enter') this.go(); } });
    }
    pick(tr) {
      const users = rowsOf(tr.dataset.dev, 'user').filter(u => u.props.disabled !== 'yes').map(u => u.props.name);
      if (this.tab === 'Saved' && users.length && !users.includes(this.login.value.trim())) this.login.value = users[0]; // a saved entry keeps its own login
      this.sel = tr.dataset.dev; this.to.value = tr.dataset.ip || tr.dataset.mac; this.err.hidden = true; this.table.querySelectorAll('tr[data-dev]').forEach(x => x.classList.toggle('wb-sel', x === tr)); }
    list() { return this.tab === 'Saved' ? Object.keys(devs()).map(d => entry(d, mgmtIp(d), (neighbors().find(n => n.dev === d) || {}).port)) : neighbors(); }
    update() {
      const { c, d } = this.sort;
      this.heads.forEach(b => b.setAttribute('aria-selected', String(b.textContent === this.tab)));
      let l = this.list().sort((a, b) => d * cmp(a[c], b[c]));
      if (this.q) l = l.filter(x => CC.some(k => String(x[k[0]]).toLowerCase().includes(this.q)));
      const html = '<thead><tr>' + CC.map(k => '<th data-c="' + k[0] + '"' + (k[0] === c ? ' aria-sort="' + (d > 0 ? 'ascending' : 'descending') + '"' : '') + '><button type="button" class="wb-th">' + esc(k[1]) + (k[0] === c ? (d > 0 ? ' \u25B4' : ' \u25BE') : '') + '</button></th>').join('') + '</tr></thead><tbody>' +
        l.map(x => '<tr tabindex="0" data-dev="' + esc(x.dev) + '" data-ip="' + esc(x.ip) + '" data-mac="' + esc(x.mac) + '"' + (x.dev === this.sel ? ' class="wb-sel"' : '') + '>' + CC.map(k => '<td>' + esc(x[k[0]]) + '</td>').join('') + '</tr>').join('') + '</tbody>';
      if (html !== this.key) { const f = this.table.contains(document.activeElement) && document.activeElement.dataset.dev; this.table.innerHTML = html; this.key = html; if (f) { const tr = this.table.querySelector('tr[data-dev="' + f + '"]'); if (tr) tr.focus(); } }
      this.none.hidden = l.length > 0; setText(this.none, this.q ? 'No device matches.' : 'No neighbors. Your computer hears only devices in its own layer 2 network.');
      setText(this.count, l.length + (l.length === 1 ? ' device' : ' devices'));
      setText(this.tip, this.tab === 'Saved' ? 'Double click to connect' : 'Only devices in your own layer 2 network answer here');
    }
    go() {
      const t = this.to.value.trim(), user = this.login.value.trim(), d = devs(), S = sim();
      if (!t) { this.fail('Type an address or pick a device from the list.'); return this.to.focus(); }
      let dev, via = 'ip', r = { ok: false };
      if (/^([0-9a-f]{2}[:-]){5}[0-9a-f]{2}$/i.test(t)) {
        via = 'mac'; dev = Object.keys(d).find(k => d[k].mac.toLowerCase() === t.toLowerCase().replace(/-/g, ':'));
        r = neighbors().some(n => n.dev === dev) ? { ok: true } : { ok: false, reason: 'A MAC address works only for devices in your own layer 2 network.' };
      } else {
        dev = Object.keys(d).find(k => S.addrs(k).some(a => a.ip === t && !a.disabled)) || (this.sel && mgmtIp(this.sel) === t ? this.sel : Object.keys(d).find(k => mgmtIp(k) === t));
        if (!isIp(t)) r.reason = 'This is not an IP or MAC address.';
        else r = S.connect('admin-pc', t, { proto: 'tcp', port: 8291 });
        if (r.ok && !(d[r.target] || dev)) r = { ok: false, reason: 'Something answers there, but it is not a RouterOS device.' };
        if (r.ok && d[r.target]) dev = r.target;
        if (!r.ok && dev) { const a = S.adminReach(dev); if (a.ok && a.ip === t) r = a; }
      }
      if (r.ok && !rowsOf(dev, 'user').some(u => u.props.name === user && u.props.disabled !== 'yes')) return this.fail('could not connect to ' + t + ': invalid user name or password', 'This router has no active user called "' + user + '". Each router has its own list of users.');
      if (r.ok) return start(dev, via, t);
      this.fail('could not connect to ' + t, r.reason || 'No answer.', dev);
    }
    fail(head, why, dev) {
      this.err.hidden = false;
      const blank = dev && !sim().addrs(dev).some(a => !a.dyn);
      setTimeout(() => this.err.scrollIntoView({ block: 'nearest' }), 0);
      this.err.replaceChildren(mk('b', { text: head }), why && !blank ? mk('p', { text: why }) : '', dev ? mk('div', null,
        mk('p', { class: 'wb-sm', text: blank ? dev + ' is still blank: it has no IP address to connect to. A colleague there has plugged a laptop into it.' : 'When the network cannot get you there, a colleague there plugs a laptop into the device.' }),
        mk('button', { type: 'button', class: 'primary', text: byLaptop(dev), onclick: () => start(dev, 'console') }),
        mk('p', { class: 'wb-sm mute', text: 'WinBox on that laptop finds the device under Neighbors and connects to its MAC address. No IP address is needed.' })) : '');
    }
  }

  // ---------------------------------------------------------------- moving between sessions
  function start(dev, via, ip) {
    let s = W.sess[dev];
    if (s) { if (via === 'console') s.via = via; show(dev); }
    else {
      s = W.sess[dev] = new Sess(dev, via, ip || mgmtIp(dev)); W.order.push(dev);
      show(dev);
      if (W.screen.space.value === 'own') (W.spaces[dev] || []).forEach(m => s.launch(m));
    }
    W.screen.err.hidden = true;
    const p = W.pending; W.pending = null;
    if (p && p.dev === dev) p.run(s);
    return s;
  }
  function disconnect(dev) {
    const s = W.sess[dev];
    if (!s) return;
    if (sim().safe(dev)) { sim().safeUndo(dev); toast('Safe Mode: closing the session undid its changes'); }
    W.spaces[dev] = s.wins.filter(w => w.menu).map(w => w.menu);
    s.dispose(); delete W.sess[dev]; W.order = W.order.filter(d => d !== dev);
    show(W.cur === dev ? null : W.cur);
  }
  function scrolls(save) { // detached nodes forget their scroll position
    if (!W.root) return;
    W.root.querySelectorAll('.wb-scr,.wb-fs,.wb-term,.wb-form').forEach(n => { if (save) n.st = [n.scrollTop, n.scrollLeft]; else if (n.st) [n.scrollTop, n.scrollLeft] = n.st; });
  }
  function show(dev) {
    if (W.cur && W.cur !== dev) scrolls(true);
    W.cur = dev;
    if (!W.root) return;
    const want = dev ? W.sess[dev].el : W.screen.el;
    if (W.hold.firstChild !== want) { W.hold.replaceChildren(want); scrolls(false); }
    if (dev) { W.sess[dev].layout(); W.sess[dev].tabs(); }
    view.update();
  }
  function reset() { W.order.forEach(d => W.sess[d].dispose()); W.sess = {}; W.order = []; W.cur = null; W.pending = null; W.spaces = {}; W.screen = new Connect(); if (W.hold) W.hold.replaceChildren(W.screen.el); }
  function sync() { if (W.app && W.app.sim !== W.sim) { W.sim = W.app.sim; reset(); return true; } return false; }
  function strip() {
    const key = W.order.map(d => identity(d) + d).join('|') + '>' + W.cur;
    W.bar.hidden = !W.order.length;
    if (key === W.bkey) return;
    W.bkey = key;
    W.bar.replaceChildren(...W.order.map(d => mk('button', { type: 'button', class: 'wb-tab', role: 'tab', 'aria-selected': String(d === W.cur), onclick: () => show(d) }, named(d))),
      mk('button', { type: 'button', class: 'wb-tab wb-new', role: 'tab', 'aria-selected': String(!W.cur), onclick: () => show(null) }, ico('add'), 'Connect'));
  }
  // Opens (or returns) the session; on failure shows why on the connect screen and remembers what was wanted.
  function ensure(dev, o, run) {
    W.app = W.app || L.app;
    sync();
    W.pending = run ? { dev, run } : null;
    if (!W.on && W.app && W.app.go) W.app.go('winbox');
    let s = W.sess[dev];
    if (s && !(o && o.console)) { show(dev); const p = W.pending; W.pending = null; if (p) p.run(s); return { ok: true }; }
    if (o && o.console) { start(dev, 'console'); return { ok: true }; }
    const r = sim().adminReach(dev), m = mgmtIp(dev), ip = r.ok && !(m && sim().connect('admin-pc', m, { proto: 'tcp', port: 8291 }).ok) ? r.ip : m;
    if (r.ok) { start(dev, 'ip', ip); return { ok: true }; }
    W.screen.tab = 'Saved'; W.screen.sel = dev; W.screen.to.value = ip;
    show(null);
    W.screen.fail('could not connect to ' + (ip || dev), r.reason || 'No answer.', dev);
    return { ok: false, reason: r.reason };
  }

  const view = W.view = {
    title: 'WinBox',
    mount(el, app) {
      W.app = app;
      if (!W.root) {
        W.bar = mk('div', { class: 'wb-bar', role: 'tablist', 'aria-label': 'Open devices' }); W.hold = mk('div', { class: 'wb-holder' });
        W.root = mk('div', { class: 'wb' }, W.bar, W.hold); W.bkey = null;
      }
      if (!sync() && !W.hold.firstChild) W.hold.append(W.cur ? W.sess[W.cur].el : W.screen.el);
      el.append(W.root); W.on = true;
      const size = () => {
        const w = W.root.clientWidth;
        if (!w) return;
        W.narrow = w < 760; W.root.classList.toggle('wb-nar', W.narrow); W.root.classList.toggle('wb-xs', w < 560); W.root.classList.toggle('wb-low', W.root.clientHeight < 600);
        if (W.cur) W.sess[W.cur].layout();
      };
      W.ro = new ResizeObserver(size); W.ro.observe(W.root);
      size(); scrolls(false); view.update();
    },
    update() {
      if (!W.app) return;
      if (sync()) W.bkey = null;
      if (!W.on || W.busy) return;
      W.busy = true; // looking at a menu can itself notify listeners
      try { strip(); if (W.cur) W.sess[W.cur].update(); else W.screen.update(); } finally { W.busy = false; }
    },
    unmount() {
      if (!W.on) return;
      scrolls(true);
      if (W.ro) { W.ro.disconnect(); W.ro = null; }
      W.root.remove(); W.on = false;
    },
    connect(app, dev, o) { W.app = app || W.app; return ensure(dev, o); },
    openMenu(dev, path) {
      if (path === POE) path = 'interface/ethernet'; // the power settings are a tab of each port
      const find = l => { for (const m of l) { const x = m.sub ? find(m.sub) : m.tabs && m.tabs.includes(path) ? m : m.app === path ? m : null; if (x) return x; } return null; };
      const m = find(L.MENU);
      return m ? ensure(dev, null, s => s.launch(m, path)) : { ok: false, reason: 'no such menu' };
    },
    insert(dev, text) { return ensure(dev, null, s => s2term(s, text)); }
  };
  (L.views = L.views || {}).winbox = view;
})(globalThis.Lab = globalThis.Lab || {});
