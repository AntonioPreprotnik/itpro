/* App shell: views, missions, step-by-step guide, saved progress. */
(function (L) {
  'use strict';
  const KEY = 'network-lab-v1', $ = id => document.getElementById(id), esc = L.esc, icon = L.ui.icon;
  const FREE = { id: 'free', kind: 'free', title: 'Free practice', split: 'done', goals: [], steps: [], setup() {} };
  const LEVELS = { 1: 'Level 1: one thing is off', 2: 'Level 2: symptom and cause are apart', 3: 'Level 3: several devices involved', 4: 'Level 4: order, load and stacked faults' };
  const find = id => id === 'free' ? FREE : L.missions.find(m => m.id === id);

  L.css(`
.ap-side{padding:14px 16px 24px}
.ap-side h2{font-size:19px;margin:2px 0 6px}
.ap-kind{display:flex;justify-content:space-between;align-items:center;gap:8px;color:var(--mute);font-size:14px}
.ap-from{color:var(--mute);font-size:14px;margin-bottom:6px}
.ap-story{white-space:pre-line}
.ap-goals{list-style:none;padding:0;margin:14px 0}
.ap-goals li{position:relative;display:grid;grid-template-columns:24px minmax(0,1fr);gap:8px;padding:7px 0;border-top:1px solid var(--line)}
.ap-goals li svg{margin-top:2px;color:var(--mute)}.ap-goals li.ok svg{color:var(--up)}
.ap-goals small{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.ap-row{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}
.ap-side details{border-top:1px solid var(--line);padding:10px 0}.ap-side summary{cursor:pointer;font-weight:600;min-height:28px}
.ap-toggle{display:flex;align-items:center;gap:10px;border-top:1px solid var(--line);padding:10px 0;font-weight:600;cursor:pointer}
.ap-toggle input{width:20px;height:20px;min-height:0;accent-color:var(--accent)}
.ap-steps{padding-left:22px;margin:4px 0 12px}.ap-steps li{padding:6px 0 12px}
.ap-steps pre{background:var(--term);color:var(--term-ink);padding:9px 10px;border-radius:5px;margin:6px 0;white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px}
.ap-steps .menu{color:var(--mute);font-size:14px}
.ap-steps button{padding:4px 10px;font-size:14px}
.ap-done{background:var(--sel);border-radius:var(--r);padding:12px 14px;margin:12px 0}.ap-done h3{font-size:16px;margin-bottom:6px}
.ap-list{padding:clamp(16px,3vw,32px);max-width:1180px;margin:auto}
.ap-list h2{font-size:clamp(24px,3vw,34px);margin-bottom:8px}.ap-list h3{font-size:17px;margin:26px 0 8px}
.ap-list>p{max-width:68ch}
.ap-items{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr));gap:1px;background:var(--line);border:1px solid var(--line);border-radius:var(--r);overflow:hidden}
.ap-items button{display:grid;grid-template-columns:26px minmax(0,1fr);gap:4px 10px;text-align:left;border:0;border-radius:0;background:var(--panel);padding:12px 14px;align-items:start}
.ap-items button:hover{background:var(--panel2)}
.ap-items b{font-weight:600}.ap-items small{grid-column:2;color:var(--mute);font-size:14px}
.ap-items svg{color:var(--mute);margin-top:2px}.ap-items .ok svg{color:var(--up)}.ap-items [aria-current]{background:var(--sel)}
.ap-watch{display:grid;grid-template-columns:30px minmax(0,1fr);gap:12px;align-items:center;width:100%;text-align:left;margin:12px 0 4px;padding:10px 12px;background:var(--panel2)}.ap-watch svg{color:var(--accent)}.ap-watch b{display:block}.ap-watch span{font-size:14px}
.ap-tech dl{margin:6px 0 0}.ap-tech dt{color:var(--mute);font-size:14px}.ap-tech dt::before{content:open-quote}.ap-tech dt::after{content:close-quote}.ap-tech dd{margin:0 0 9px}
.ap-side.shut>:not(.ap-kind):not(h2){display:none}
@media(min-width:1041px){#wrap.shut{grid-template-columns:minmax(0,1fr) 46px}#wrap.shut .ap-side{padding:10px 6px}#wrap.shut .ap-side h2,#wrap.shut .ap-kind span{display:none}#wrap.shut .ap-fold{writing-mode:vertical-rl;padding:6px 4px;white-space:nowrap}}`);

  let sim, cur, view, viewName, off, saveT, guide = false, shut = false, done = {}, latched = {}, state = [], wasDone = false, stash = null;

  const app = {
    get sim() { return sim; }, get mission() { return cur && cur.mystery ? { ...cur.m, title: 'Mystery fault' } : cur && cur.m; }, get done() { return done; },
    toast: L.ui.toast, go, connect(dev) { go('winbox'); L.views.winbox.connect(app, dev); },
    openHost(id) { L.openHostPanel(app, id); },
    termInsert(dev, text) { go('winbox'); L.views.winbox.insert(dev, text); },
    /* narrated demonstrations run on a separate copy of the network; `stash` holds the learner's own work meanwhile */
    get demo() { return !!stash; },
    demoStart(id) { if (!stash) { if (saveT) write(); stash = { save: JSON.parse(JSON.stringify(pack())), view: viewName, shut, sim }; } start(id); go('map'); },
    demoReset() { start(cur.m.id); go('map'); },
    demoStop(o = {}) {
      if (!stash) return;
      const s = stash, c = s.save.cur, id = cur.m.id; stash = null;
      if (o.fresh) { start(id); go('map'); return; }
      start(c.id, { sim: s.sim, mystery: c.mystery, latched: c.latched }); go(s.view);
      if (shut !== s.shut) { shut = s.shut; side(); }
    },
    markDone(id) { done[id] = true; if (stash) stash.save.done[id] = true; },
    setSide(open) { if (shut === open) { shut = !open; side(); } }
  };
  L.app = app;

  /* ---- views ---- */
  const ORDER = ['map', 'winbox', 'cameras', 'monitor', 'tracer', 'missions'];
  const LABEL = { map: 'Map', winbox: 'WinBox', cameras: 'Cameras', monitor: 'Monitoring', tracer: 'Packet tracer', missions: 'Lessons and tickets' };
  function nav() {
    $('nav').innerHTML = ORDER.map(v => `<button type="button" data-v="${v}">${icon(v)}${LABEL[v]}</button>`).join('');
    $('nav').onclick = e => { const b = e.target.closest('[data-v]'); if (b) go(b.dataset.v); };
  }
  function go(name) {
    if (!L.views[name]) name = 'map';
    if (viewName === name && view) return;
    if (view && view.unmount) try { view.unmount(); } catch (e) { console.error(e); }
    viewName = name; view = L.views[name];
    if (cur && !shut && innerWidth <= 1040 && name === 'winbox') { shut = true; side(); } // small screens: give WinBox the room
    else if (cur && shut && innerWidth <= 1040 && name === 'map') { shut = false; side(); }
    const el = $('view'); el.innerHTML = ''; el.scrollTop = 0;
    try { view.mount(el, app); } catch (e) { console.error(e); el.innerHTML = '<p style="padding:24px">This view could not open. Reset the mission from the side panel and try again.</p>'; }
    for (const b of $('nav').children) b.dataset.v === name ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
    const h = '#' + name; if (location.hash !== h) try { history.replaceState(null, '', h); } catch (e) { /* sandboxed */ }
  }
  function remount() { const n = viewName || 'map'; if (view && view.unmount) try { view.unmount(); } catch (e) { console.error(e); } view = null; viewName = null; go(n); }

  /* ---- missions ---- */
  function start(id, opt = {}) {
    const m = find(id) || find('l1');
    if (off) off();
    sim = opt.sim || new L.Sim(opt.state || (m === FREE ? L.newState({ split: 'done' }) : L.stateFor(m)));
    cur = { m, mystery: !!opt.mystery }; latched = opt.latched || {}; wasDone = false; shut = false;
    if (!opt.sim) sim.changed();
    off = sim.on(refresh);
    evaluate(); wasDone = allDone();
    side(); $('side').scrollTop = 0; remount(); save();
  }
  const allDone = () => state.length > 0 && state.every(Boolean);
  function evaluate() {
    state = cur.m.goals.map((g, i) => {
      let ok = false;
      try { ok = !!g.check(sim); } catch (e) { ok = false; }
      if (g.latch && ok) latched[i] = true;
      return ok || !!(g.latch && latched[i]);
    });
  }
  function refresh() {
    const before = state.join();
    evaluate();
    if (state.join() !== before) goals();
    if (allDone() && !wasDone) {
      wasDone = true; if (!stash) done[cur.m.id] = true; cur.mystery = false; side(); showCard();
      if (!stash) L.ui.toast(cur.m.kind === 'lesson' ? 'Lesson complete' : 'Ticket solved');
    }
    if (view && view.update) try { view.update(); } catch (e) { console.error(e); }
    save();
  }
  function showCard() { // the explanation appears above the guide: bring it into view
    const el = $('side'), c = el.querySelector('.ap-done');
    if (c && !shut) el.scrollTop += c.getBoundingClientRect().top - el.getBoundingClientRect().top - 12;
  }
  function goals() {
    const ul = document.querySelector('.ap-goals'); if (!ul) return;
    ul.innerHTML = cur.m.goals.map((g, i) => `<li class="${state[i] ? 'ok' : ''}">${icon(state[i] ? 'check' : 'dot')}<span>${cur.mystery ? 'Hidden check ' + (i + 1) : esc(g.text)}<small>${state[i] ? 'Done' : 'Not yet'}</small></span></li>`).join('');
  }
  function next() { const a = L.missions, i = a.indexOf(cur.m); return a[i + 1]; }
  const watch = m => L.autoplay && L.autoplay.has(m.id) ? `<button type="button" class="ap-watch" data-a="watch"><svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="15" fill="currentColor"/><path d="M11.5 8.8v12.4L22 15z" fill="var(--panel)"/></svg><span><b>${m.kind === 'intro' ? 'Watch the introduction' : 'Watch it being solved'}</b>Narrated, ${L.autoplay.minutes(m.id)} min. Your own progress stays as it is.</span></button>` : '';
  function side() {
    $('wrap').classList.toggle('shut', shut);
    const el = $('side'), m = cur.m, num = L.missions.filter(x => x.kind === m.kind).indexOf(m) + 1, tot = L.missions.filter(x => x.kind === m.kind).length;
    const fold = `<button type="button" class="link ap-fold" data-a="fold">${shut ? (wasDone && cur.m !== FREE ? 'Solved, show' : 'Show mission') : 'Hide'}</button>`;
    const free = m === FREE;
    const kind = m.kind === 'intro' ? 'Lesson 0' : cur.mystery ? 'Mystery fault' : free ? 'Free practice' : m.kind === 'lesson' ? `Lesson ${num} of ${tot}` : `Ticket ${num} of ${tot}, level ${m.level}`;
    let h = `<div class="ap-side ${shut ? 'shut' : ''}"><div class="ap-kind"><span>${kind}</span>${fold}</div>`;
    if (free) h += `<h2>Your own network</h2><p>Everything works. Change what you like: add a VLAN, write firewall rules, unplug something. Reset brings it back.</p>
      <div class="ap-row"><button type="button" class="primary" data-a="break">Break something for me</button><button type="button" data-a="reset">Reset network</button></div>
      <p class="mute">"Break something" hides a random fault from the 16 tickets, with no ticket text and no goals. Find it with the map, monitoring and WinBox.</p>`;
    else if (m.kind === 'intro') h += `<h2>${esc(m.title)}</h2><p>${esc(m.text)}</p>${stash ? '' : watch(m)}<div class="ap-row"><button type="button" data-a="next">Go to lesson 1</button></div>`;
    else if (cur.mystery) h += `<h2>Something is broken</h2><p>Nobody has filed a ticket yet. Find what is wrong and fix it.</p><ul class="ap-goals"></ul>
      <div class="ap-row"><button type="button" data-a="reveal">Show me the ticket</button><button type="button" data-a="free">Give up and reset</button></div>`;
    else {
      const n = next();
      h += `<h2>${esc(m.title)}</h2>${m.from ? `<p class="ap-from">From ${esc(m.from)}</p>` : ''}<p class="ap-story">${esc(m.text)}</p>${stash ? '' : watch(m)}${m.tech ? `<details class="ap-tech" open><summary>In technical terms</summary><dl>${m.tech.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}</dl></details>` : ""}<ul class="ap-goals"></ul>`;
      if (wasDone) h += `<div class="ap-done"><h3>${m.kind === 'lesson' ? 'Lesson complete' : 'Solved'}</h3><p>${m.after || ''}</p>${n ? `<button type="button" class="primary" data-a="next">Next: ${esc(n.title)}</button>` : '<button type="button" class="primary" data-a="free">Free practice</button>'}</div>`;
      h += `<details ${m.kind === 'lesson' ? 'open' : ''}><summary>${m.kind === 'lesson' ? 'What you need to know' : 'How to think about it'}</summary>${m.why || ''}</details>
      <label class="ap-toggle"><input type="checkbox" id="guide-on" ${guide ? 'checked' : ''}>Step-by-step guide</label>`;
      if (guide) h += `<ol class="ap-steps">${m.steps.map((s, i) => {
        const cmd = s.cmd ? (L.fillCmd ? L.fillCmd(sim, s.cmd) : s.cmd) : '';
        return `<li>${s.say ? `<div>${esc(s.say)}</div>` : ''}<div class="menu">On <b>${esc(s.dev)}</b>${s.menu ? `, WinBox: ${esc(s.menu)}` : ''}</div>${cmd ? `<pre>${esc(cmd)}</pre><div class="ap-row" style="margin:0"><button type="button" data-a="term" data-i="${i}">Put in terminal</button><button type="button" data-a="copy" data-i="${i}">Copy</button></div>` : ''}</li>`;
      }).join('')}</ol>`;
      h += '<div class="ap-row"><button type="button" data-a="reset">Restart this mission</button></div>';
    }
    el.innerHTML = h + '</div>'; goals();
  }
  function onSide(e) {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a, s = cur.m.steps[b.dataset.i], cmd = s && s.cmd && (L.fillCmd ? L.fillCmd(sim, s.cmd) : s.cmd);
    if (a === 'fold') { shut = !shut; side(); }
    else if (a === 'watch') L.autoplay.start(app, cur.m.id);
    else if (a === 'copy') L.ui.copy(cmd);
    else if (a === 'term') app.termInsert(s.dev, cmd);
    else if (a === 'next') { start(next().id); go('map'); }
    else if (a === 'free') start('free');
    else if (a === 'reveal') { cur.mystery = false; side(); save(); }
    else if (a === 'break') { const t = L.missions.filter(x => x.kind === 'ticket'); start(t[Math.floor(Math.random() * t.length)].id, { mystery: true }); go('map'); }
    else if (a === 'reset') L.ui.dialog({ title: 'Start over?', body: '<p>This puts the network back to how it was at the start. Your changes here are lost. Finished lessons and tickets stay ticked.</p>', buttons: [{ label: 'Keep working' }, { label: 'Start over', primary: true, onClick() { start(cur.m.id, { mystery: cur.mystery }); } }] });
  }

  L.views.missions = {
    title: LABEL.missions,
    mount(el) {
      const item = m => `<button type="button" data-m="${m.id}" class="${done[m.id] ? 'ok' : ''}" ${cur.m === m && !cur.mystery ? 'aria-current="true"' : ''}>${icon(done[m.id] ? 'check' : 'dot')}<b>${esc(m.title)}</b><small>${done[m.id] ? 'Done' : m.kind === 'ticket' ? 'From ' + esc(m.from || '') : 'Not done yet'}</small></button>`;
      const les = L.missions.filter(m => m.kind === 'lesson' || m.kind === 'intro'), tic = L.missions.filter(m => m.kind === 'ticket');
      el.innerHTML = `<div class="ap-list"><h2>Lessons and tickets</h2>
      <p>The lessons turn a blank router in Split into a finished branch office. The tickets then break the network, and you repair it. Each one starts from its own prepared network, so you cannot ruin anything for later.</p>
      <h3>Lessons: build the Split office</h3><div class="ap-items">${les.map(item).join('')}</div>
      ${[1, 2, 3, 4].map(l => `<h3>${LEVELS[l]}</h3><div class="ap-items">${tic.filter(m => m.level === l).map(item).join('')}</div>`).join('')}
      <h3>Free practice</h3><div class="ap-items"><button type="button" data-m="free" ${cur.m === FREE ? 'aria-current="true"' : ''}>${icon('dot')}<b>Free practice and mystery faults</b><small>A finished network to play with. It can also hide a random fault for you.</small></button></div>
      <h3>About this lab</h3><p>Tramontana Storage, its people, addresses and devices are invented, and nothing here touches a real network. This is an independent practice tool, not made by MikroTik. It simulates the parts of RouterOS that a branch network needs; real devices have many more menus. Changes apply at once here, where a real DHCP client, for example, may take minutes to notice.</p>
      <p>When this feels easy, use the real thing: MikroTik offers RouterOS as a virtual machine called <a href="https://manual.mikrotik.com/docs/getting-started/routeros-licensing/chr/chr-licensing/">Cloud Hosted Router</a>. Its free level never expires and only limits sending to 1 Mbit/s per interface, and the real WinBox connects to it.</p>
      <p class="mute">Progress is kept in this browser only.</p></div>`;
      el.onclick = e => { const b = e.target.closest('[data-m]'); if (b) { start(b.dataset.m); go('map'); } };
    },
    unmount() { $('view').onclick = null; }, update() {}
  };

  /* ---- saving ---- */
  const pack = () => stash ? stash.save : ({ v: 1, done, guide, cur: cur && { id: cur.m.id, mystery: cur.mystery, latched, state: sim.state } });
  const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
  function write() {
    clearTimeout(saveT); saveT = 0;
    const o = load(); // another tab may have finished something meanwhile
    if (o && plain(o.done)) for (const k in o.done) if (o.done[k]) done[k] = true;
    try { localStorage.setItem(KEY, JSON.stringify(pack())); } catch (e) { /* storage off */ }
  }
  function save() { if (stash) return; clearTimeout(saveT); saveT = setTimeout(write, 600); }
  // A damaged save must not open a half-empty network.
  const whole = s => plain(s) && s.v === 1 && plain(s.devs) && ['hq-gw', 'hq-sw', 'rk-gw', 'st-gw'].every(d => plain(s.devs[d]) && plain(s.devs[d].cfg)) &&
    plain(s.hosts) && !!s.hosts.nvr && !!s.hosts['admin-pc'] && Array.isArray(s.links) && plain(s.isp) && plain(s.recorder) && Array.isArray(s.recorder.cams);
  function load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }

  function boot(hot) {
    const d = hot && hot.v ? hot : load() || {};
    done = plain(d.done) ? d.done : {}; guide = !!d.guide;
    nav();
    $('side').addEventListener('click', onSide);
    $('side').addEventListener('change', e => { if (e.target.id === 'guide-on') { guide = e.target.checked; const y = $('side').scrollTop; side(); $('side').scrollTop = y; $('guide-on').focus({ preventScroll: true }); save(); } });
    viewName = L.views[location.hash.slice(1)] ? location.hash.slice(1) : 'map';
    const c = d.cur;
    try { if (plain(c) && find(c.id) && whole(c.state)) start(c.id, { state: c.state, mystery: c.mystery, latched: plain(c.latched) ? c.latched : {} }); else start('l0'); }
    catch (e) { console.error(e); start('l1'); }
    addEventListener('pagehide', () => { if (saveT) write(); });
    addEventListener('hashchange', () => { const h = location.hash.slice(1); if (L.views[h]) go(h); });
    setInterval(() => { if (document.hidden) return; try { sim.tick(); if (L.views.monitor && L.views.monitor.sample) L.views.monitor.sample(app); } catch (e) { console.error(e); } if (view && view.update) try { view.update(); } catch (e) { console.error(e); } }, 2000);
  }
  const hot = globalThis.claude && globalThis.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(pack);
  if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
})(globalThis.Lab = globalThis.Lab || {});
