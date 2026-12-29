/* Small shared interface helpers. */
(function (L) {
  'use strict';
  const seen = new Set();
  L.css = text => {
    if (typeof document === 'undefined' || seen.has(text)) return;
    seen.add(text);
    const s = document.createElement('style'); s.textContent = text; document.head.append(s);
  };
  L.h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  L.views = L.views || {};
  const I = {
    map: '<circle cx="5" cy="6" r="2.5"/><circle cx="19" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M7.5 6h9M6.3 8.2l4.4 7.6M17.7 8.2l-4.4 7.6"/>',
    winbox: '<rect x="3" y="4" width="18" height="14" rx="1.5"/><path d="M3 8h18M8 8v10M6 21h12"/>',
    cameras: '<path d="M3 7l13-2 1.4 6.5-13 3zM17 7.6l4 .4-.6 3-2.8.2M7 14.5V20H3"/>',
    monitor: '<path d="M3 13h4l2.5-7 4 13 2.5-6h5"/>',
    tracer: '<circle cx="4.5" cy="12" r="2"/><circle cx="19.5" cy="12" r="2"/><path d="M6.5 12h3M14.5 12h3M9.5 9.5h5v5h-5z"/>',
    missions: '<path d="M8 5h13M8 12h13M8 19h13M2.5 5l1.3 1.3L6 4M2.5 12l1.3 1.3L6 11M2.5 19l1.3 1.3L6 18"/>',
    check: '<path d="M4 12.5l5 5L20 6.5"/>', cross: '<path d="M6 6l12 12M18 6L6 18"/>', dot: '<circle cx="12" cy="12" r="7"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="1.5"/><path d="M16 8V4H4v12h4"/>', term: '<path d="M4 6l6 6-6 6M12 18h8"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>'
  };
  const icon = (n, size = 18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ''}</svg>`;

  L.css(`
.ui-toast{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:var(--ink);color:var(--bg);padding:10px 16px;border-radius:var(--r);z-index:90;max-width:min(520px,92vw)}
.ui-dlg{position:fixed;inset:0;margin:auto;width:min(760px,94vw);height:fit-content;max-height:88vh;padding:0;border:1px solid var(--line);border-radius:10px;background:var(--panel);color:var(--ink);overflow:hidden}
.ui-dlg::backdrop{background:#000a}
.ui-dlg[open]{display:flex;flex-direction:column}
.ui-dlg>header{display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid var(--line)}
.ui-dlg>header h2{flex:1;font-size:18px}
.ui-dlg>.body{padding:16px;overflow:auto}
.ui-dlg>footer{display:flex;gap:8px;justify-content:flex-end;padding:12px 16px;border-top:1px solid var(--line);flex-wrap:wrap}
.ui-tbl{width:100%;border-collapse:collapse;font-size:14px}.ui-tbl th{text-align:left;font-weight:600;color:var(--mute)}.ui-tbl th,.ui-tbl td{padding:6px 8px;border-bottom:1px solid var(--line)}`);

  let toastT;
  L.ui = {
    icon,
    table: (cols, rows) => `<table class="ui-tbl"><thead><tr>${cols.map(c => `<th>${L.esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${L.esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`,
    toast(text) {
      document.querySelector('.ui-toast')?.remove();
      const el = L.h('<div class="ui-toast" role="status"></div>'); el.textContent = text; document.body.append(el);
      clearTimeout(toastT); toastT = setTimeout(() => el.remove(), 3800);
    },
    /* body: HTML string or element; buttons: [{label, primary, onClick -> return false to keep open}] ; returns {el, body, close} */
    dialog({ title, body, buttons = [], onClose }) {
      const d = L.h(`<dialog class="ui-dlg"><header><h2></h2><button type="button" class="x" aria-label="Close">${icon('cross', 16)}</button></header><div class="body"></div></dialog>`);
      d.querySelector('h2').textContent = title;
      const b = d.querySelector('.body');
      if (typeof body === 'string') b.innerHTML = body; else if (body) b.append(body);
      const back = document.activeElement;
      const close = () => d.open && d.close();
      if (buttons.length) {
        const f = document.createElement('footer');
        for (const o of buttons) {
          const x = document.createElement('button'); x.type = 'button'; x.textContent = o.label; if (o.primary) x.className = 'primary';
          x.onclick = () => { if (!o.onClick || o.onClick() !== false) close(); };
          f.append(x);
        }
        d.append(f);
      }
      d.querySelector('.x').onclick = close;
      d.addEventListener('close', () => { d.remove(); onClose && onClose(); back && back.focus && back.focus(); });
      document.body.append(d); d.showModal();
      return { el: d, body: b, close };
    },
    fmtRate(bps) {
      if (!bps) return '0 bps';
      const u = ['bps', 'kbps', 'Mbps', 'Gbps']; let i = 0;
      while (bps >= 1000 && i < 3) { bps /= 1000; i++; }
      return (bps >= 100 || i === 0 ? Math.round(bps) : bps.toFixed(1)) + ' ' + u[i];
    },
    fmtTime(ms, date) {
      const d = new Date(ms), p = n => String(n).padStart(2, '0');
      const t = `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
      return date ? `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${t}` : t;
    },
    async copy(text) {
      try { await navigator.clipboard.writeText(text); L.ui.toast('Copied'); } catch (e) { L.ui.toast('Copying was blocked here. Select the text and copy it by hand.'); }
    }
  };
})(globalThis.Lab = globalThis.Lab || {});
