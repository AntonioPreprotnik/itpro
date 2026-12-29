/* The simulated RouterOS terminal: parsing, commands, print layouts, help and Tab completion. All changes go through sim.apply. */
(function (L) {
  'use strict';
  const S = L.SCHEMA;

  /* ---------- errors ---------- */
  class CliError extends Error { constructor(msg, hint) { super(msg); this.hint = hint; } }
  const at = (ctx, col) => `(line ${ctx.line} column ${col})`;
  const bad = (ctx, word, col, hint) => new CliError(`bad command name ${word} ${at(ctx, col)}`, hint);
  const expEnd = (ctx, col, hint) => new CliError(`expected end of command ${at(ctx, col)}`, hint);
  const missing = names => new CliError(`missing value(s) of argument(s) ${names}`);

  /* ---------- lexer ---------- */
  const ESC = { n: '\n', r: '\r', t: '\t', _: ' ', a: '\x07', b: '\b', f: '\f', v: '\v' };

  // Reads a "..." string that starts at i. Returns { v, end, open }
  function readString(src, i) {
    let v = '';
    for (let k = i + 1; k < src.length; k++) {
      const c = src[k];
      if (c === '"') return { v, end: k + 1 };
      if (c !== '\\') { v += c; continue; }
      const hex = /^[0-9A-F]{2}/.exec(src.slice(k + 1, k + 3));
      if (hex) { v += String.fromCharCode(parseInt(hex[0], 16)); k += 2; continue; }
      const n = src[++k];
      if (n !== undefined) v += ESC[n] || n;
    }
    return { v, end: src.length, open: true };
  }
  // Reads a balanced [...] or {...} that starts at i. Returns { v: inner text, end, open }
  function readNested(src, i) {
    const stack = [];
    for (let k = i; k < src.length; k++) {
      const c = src[k];
      if (c === '"') { const s = readString(src, k); if (s.open) break; k = s.end - 1; continue; }
      if (c === '[' || c === '{') stack.push(c);
      else if (c === ']' || c === '}') { stack.pop(); if (!stack.length) return { v: src.slice(i + 1, k), end: k + 1 }; }
    }
    return { v: src.slice(i + 1), end: src.length, open: true };
  }

  // Splits a text into logical lines: joins "\" continuations, keeps new lines inside quotes and brackets, drops # comments.
  function logicalLines(text) {
    const src = String(text).replace(/\r\n?/g, '\n'), out = [];
    let cur = '', line = 1, start = 1, quote = false, depth = 0;
    const flush = () => { if (cur.trim()) out.push({ line: start, text: cur }); cur = ''; };
    for (let i = 0; i < src.length; i++) {
      const c = src[i];
      if (!cur.trim() && !quote && !depth) {
        start = line;
        if (c === '#') { while (i < src.length && src[i] !== '\n') i++; line++; cur = ''; continue; }
      }
      if (c === '\\') {
        const m = /^\\[ \t]*(\n)[ \t]*/.exec(src.slice(i, i + 400));
        if (m && (!quote || src[i + 1] === '\n')) {
          i += m[0].length - 1; line++;
          if (!quote && cur && !/[\s=,]$/.test(cur)) cur += ' ';
          continue;
        }
        if (quote) { cur += c + (src[i + 1] === undefined ? '' : src[i + 1]); i++; continue; }
      }
      if (c === '"') quote = !quote;
      else if (!quote && (c === '[' || c === '{')) depth++;
      else if (!quote && (c === ']' || c === '}')) depth = Math.max(0, depth - 1);
      if (c === '\n') { line++; if (!quote && !depth) { flush(); continue; } }
      cur += c;
    }
    flush();
    return out;
  }

  // Splits src[from..to] into statements of tokens.
  // token: { s, e, raw, key, op, parts:[{k:'s'|'b'|'c', v, s, q}], open }
  function lex(src, from = 0) {
    const stmts = []; let toks = [], i = from, stStart = from;
    const end = to => { stmts.push({ toks, s: stStart, e: to }); toks = []; };
    while (i < src.length) {
      const c = src[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === ';') { end(i); i++; stStart = i; continue; }
      if (c === '#' && !toks.length) { while (i < src.length && src[i] !== '\n') i++; stStart = i; continue; }
      const t = { s: i, e: i, raw: '', key: null, parts: [] };
      let word = '';
      const push = () => { if (word) t.parts.push({ k: 's', v: word }); word = ''; };
      while (i < src.length && !/[\s;]/.test(src[i])) {
        const d = src[i];
        if (d === '"') { push(); const r = readString(src, i); t.parts.push({ k: 's', v: r.v, q: true }); if (r.open) t.open = '"'; i = r.end; continue; }
        if (d === '[' || d === '{') { push(); const r = readNested(src, i); t.parts.push({ k: d === '[' ? 'b' : 'c', v: r.v, s: i + 1 }); if (r.open) t.open = d; i = r.end; continue; }
        if (d === '=' && t.key === null && !t.parts.length && /^[.a-z][\w.-]*$/i.test(word)) { t.key = word; t.vs = i + 1; word = ''; i++; continue; }
        if (d === '\\' && i + 1 < src.length) { word += src[i + 1]; i += 2; continue; }
        word += d; i++;
      }
      push(); t.e = i; t.raw = src.slice(t.s, i); toks.push(t);
    }
    end(src.length);
    return stmts.filter(x => x.toks.length);
  }

  /* ---------- menu tree ---------- */
  const ABOUT = {
    '': 'top menu', interface: 'all network interfaces', 'interface/ethernet': 'the physical ports', 'interface/ethernet/poe': 'power for cameras and phones over the network cable',
    'interface/bridge': 'joins ports so they act as one switch', 'interface/bridge/port': 'which ports belong to a bridge', 'interface/bridge/vlan': 'which VLANs leave which bridge ports, tagged or untagged',
    'interface/vlan': 'VLAN interfaces, the router side of a VLAN', 'interface/list': 'named groups of interfaces', 'interface/list/member': 'which interfaces are in a list',
    'interface/wireguard': 'WireGuard VPN interfaces', 'interface/wireguard/peers': 'the other ends of the tunnels', ip: 'IP settings', 'ip/address': 'IP addresses of this device', 'ip/route': 'where packets to other networks are sent',
    'ip/dns': 'DNS servers this device uses', 'ip/dns/static': 'your own DNS names', 'ip/pool': 'address ranges that DHCP hands out', 'ip/dhcp-client': 'gets an address from someone else, such as the provider',
    'ip/dhcp-server': 'gives addresses to PCs and cameras', 'ip/dhcp-server/network': 'gateway and DNS that DHCP clients receive', 'ip/dhcp-server/lease': 'who got which address', 'ip/firewall': 'filter, NAT and address lists',
    'ip/firewall/filter': 'what traffic is allowed or dropped', 'ip/firewall/nat': 'address translation: masquerade and port forwarding', 'ip/firewall/address-list': 'named groups of addresses',
    'ip/service': 'ways to log in to this device: winbox, ssh, www, telnet and others', 'ip/neighbor': 'MikroTik devices seen on the cable', 'ip/arp': 'which MAC address belongs to which IP',
    queue: 'speed limits', 'queue/simple': 'speed limit per address or network', tool: 'ping, traceroute, torch, netwatch', 'tool/netwatch': 'watches hosts and reacts when they go down',
    system: 'identity, resources, backup, reboot', 'system/identity': 'name of this device', 'system/resource': 'uptime, CPU, memory, version', 'system/backup': 'backup of the whole configuration', user: 'who may log in', file: 'files on the device', log: 'what happened on this device'
  };
  const CMD_ABOUT = {
    add: 'create a new item', set: 'change an item', remove: 'delete items', enable: 'switch items on', disable: 'switch items off without deleting them', print: 'show the items', find: 'find items, used inside [ ]', get: 'read one value, used inside [ ]',
    move: 'change the order', comment: 'write a note on an item', unset: 'clear a setting', export: 'show the configuration as commands', ping: 'test if an address answers', traceroute: 'show the routers on the way to an address',
    torch: 'show live traffic on an interface', 'monitor-traffic': 'show the current speed of an interface', monitor: 'show the PoE state of a port', 'power-cycle': 'switch the power of a port off and on',
    'make-static': 'keep a dynamic lease forever', renew: 'ask for the address again', release: 'give the address back and ask again', save: 'save a backup file', reboot: 'restart the device', undo: 'undo the last change', redo: 'repeat an undone change', quit: 'close the terminal',
    info: 'write a line to the log', warning: 'write a warning to the log', error: 'write an error to the log'
  };
  // Real RouterOS menus that are not part of the lab, so that the error can say so.
  const NOT_HERE = /^(ipv6|routing|certificate|radius|snmp|ppp|mpls|port|partitions|disk|container|app|caps-man|wifi|wireless|special-login|import|password|console|tr069-client|user-manager|zerotier|dot1x|vrrp|bonding|gre|eoip|ipip|l2tp-client|l2tp-server|pptp-client|pppoe-client|pppoe-server|ovpn-client|sstp-client|veth|vxlan|lte|switch|mesh|package|script|scheduler|clock|ntp|routerboard|health|license|logging|note|watchdog|led|leds|history|ssh|telnet|ssh-exec|ipsec|hotspot|proxy|upnp|cloud|smb|socks|tftp|traffic-flow|settings|vrf|kid-control|media|mangle|raw|connection|layer7-protocol|service-port|tree|type|interface|bandwidth-server|bandwidth-test|e-mail|fetch|graphing|mac-server|mac-scan|mac-telnet|profile|romon|sms|sniffer|speed-test|traffic-generator|traffic-monitor|wol|ip-scan|flood-ping|mdb|msti|host|cache|option|alert|matcher|config|relay|dhcp-relay|shutdown|reset-configuration|safe-mode)$/;

  const root = { path: '', kids: {}, cmds: {}, up: null };
  function node(path) {
    let n = root;
    if (path) for (const seg of path.split('/')) {
      if (!n.kids[seg]) n.kids[seg] = { path: n.path ? `${n.path}/${seg}` : seg, kids: {}, cmds: {}, up: n };
      n = n.kids[seg];
    }
    return n;
  }
  const version = (sim, dev) => sim.state.devs[dev].version;
  const isV6 = (sim, dev) => parseInt(version(sim, dev), 10) < 7;
  function nodeOk(sim, dev, n) { for (let x = n; x; x = x.up) if (S[x.path] && S[x.path].minVersion > parseInt(version(sim, dev), 10)) return false; return true; }
  const kidsOf = (ctx, n) => Object.keys(n.kids).filter(k => nodeOk(ctx.sim, ctx.dev, n.kids[k]));

  // Finds a menu or command by its full name or a unique beginning of it.
  function pick(name, names) {
    if (names.includes(name)) return { hit: name };
    const c = names.filter(x => x.startsWith(name));
    return c.length === 1 ? { hit: c[0] } : { many: c };
  }

  // Follows the path words of a statement. Returns { node, cmd, rest: tokens after the command, slashes }
  function walk(ctx, start, toks) {
    let n = start, slashes = false;
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      let raw = t.raw, pos = t.s;
      if (i === 0 && raw[0] === ':') { raw = raw.slice(1); pos++; n = root; }
      else if (i === 0 && raw[0] === '/') { raw = raw.slice(1); pos++; n = root; }
      const segs = raw.split('/');
      if (segs.filter(Boolean).length > 1) slashes = true;
      for (let k = 0; k < segs.length; k++) {
        const seg = segs[k], col = pos + 1;
        pos += seg.length + 1;
        if (!seg) continue;
        if (seg === '..') { n = n.up || root; continue; }
        if (seg === '?') return { node: n, help: true, rest: [], slashes };
        const kids = kidsOf(ctx, n), r = pick(seg, kids.concat(Object.keys(n.cmds)));
        if (!r.hit) {
          let hint;
          if (r.many.length) hint = `"${seg}" could be: ${r.many.join(', ')}`;
          else if (n.kids[seg] || (n === root && seg === 'wireguard')) hint = `This device runs RouterOS ${version(ctx.sim, ctx.dev)}. The menu "${seg}" exists only from version 7.`;
          else if (NOT_HERE.test(seg) && !(ctx.s.path && root.kids[seg])) hint = `"${seg}" exists on real devices but is not part of the game.`;
          else {
            const near = !root.kids[seg] && nearest(seg, kids.concat(Object.keys(n.cmds)));
            hint = near ? `Did you mean "${near}"?` : elsewhere(ctx, seg);
          }
          throw bad(ctx, seg, col, hint);
        }
        if (kids.includes(r.hit)) { n = n.kids[r.hit]; continue; }
        const left = segs.slice(k + 1).join('/');
        if (left) throw expEnd(ctx, pos + 1);
        return { node: n, cmd: r.hit, rest: toks.slice(i + 1), slashes };
      }
    }
    return { node: n, cmd: null, rest: [], slashes };
  }
  function distance(a, b) {
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length];
  }
  function nearest(word, names) {
    let best = null, d = 99;
    for (const n of names) { const x = distance(word, n); if (x < d) { d = x; best = n; } }
    return d <= (word.length > 5 ? 2 : 1) ? best : null;
  }
  function elsewhere(ctx, seg) {
    if (ctx.s.path && root.kids[seg]) return `You are in ${showPath(ctx, ctx.s.path)}. Start with / to go from the top: /${seg}`;
    const hit = Object.keys(S).find(p => p.split('/').pop() === seg);
    return hit ? `Look in ${showPath(ctx, hit)}` : 'Type ? to see what you can use here.';
  }
  const showPath = (ctx, path) => '/' + (isV6(ctx.sim, ctx.dev) ? path.replace(/\//g, ' ') : path);

  /* ---------- values and arguments ---------- */
  // The value of a token: a string, or { ids, path } when it is just [find ...]
  function value(ctx, tok) {
    if (tok.open) throw new CliError(`syntax error ${at(ctx, tok.s + 1)}`, tok.open === '"' ? 'A closing " is missing.' : `A closing ${tok.open === '[' ? ']' : '}'} is missing.`);
    if (tok.parts.length === 1 && tok.parts[0].k === 'b') return inner(ctx, tok.parts[0]);
    return tok.parts.map(p => {
      if (p.k !== 'b') return p.v;
      return asText(ctx, inner(ctx, p));
    }).join('');
  }
  const inner = (ctx, part) => {
    const sub = Object.assign({}, ctx, { out: [], s: { dev: ctx.dev, path: ctx.menu, last: ctx.s.last }, nested: true, src: ' '.repeat(part.s) + part.v });
    let v = '';
    for (const st of lex(sub.src, part.s)) v = statement(sub, st);
    return v === undefined ? '' : v;
  };
  // [find] used as a normal value: the name of that item when it has one
  function asText(ctx, v) {
    if (!v || !v.ids) return v === undefined ? '' : String(v);
    const rows = ctx.sim.rows(ctx.dev, v.path);
    return v.ids.map(id => { const r = rows.find(x => x.id === id); return r && r.props.name ? r.props.name : id; }).join(',');
  }
  const idsText = (ctx, v) => v && v.ids ? v.ids.join(';') : asText(ctx, v);

  // Splits argument tokens in unnamed values and name=value pairs. allowed: list of argument names.
  function args(ctx, toks, allowed, opt = {}) {
    const pos = [], named = {}, unset = [];
    toks.forEach((t, i) => {
      const col = t.s + 1;
      if (t.key !== null) {
        const r = pick(t.key, allowed);
        if (!r.hit) {
          const near = nearest(t.key, allowed);
          throw expEnd(ctx, col, r.many.length ? `"${t.key}" could be: ${r.many.join(', ')}` : near ? `There is no setting "${t.key}" here. Did you mean "${near}"?` : `There is no setting "${t.key}" here. You can use: ${allowed.join(', ')}`);
        }
        let v = value(ctx, t);
        if (!(v && v.ids && opt.items && opt.items.includes(r.hit))) v = asText(ctx, v);
        named[r.hit] = v;
      } else if (opt.unset && t.raw[0] === '!' && t.raw.length > 1) {
        const r = pick(t.raw.slice(1), allowed);
        if (!r.hit) throw expEnd(ctx, col);
        unset.push(r.hit);
      } else {
        if (pos.length >= (opt.pos === undefined ? 1 : opt.pos)) {
          const prev = toks[i - 1];
          throw expEnd(ctx, col, prev && prev.key ? `A value with spaces needs quotes: ${prev.key}="${asText(ctx, value(ctx, prev))} ${t.raw}"` : allowed.includes(t.raw) ? `Write it as ${t.raw}=value` : undefined);
        }
        pos.push({ v: value(ctx, t), col });
      }
    });
    return { pos, named, unset };
  }

  // "0", "0,2", "ether1", "*3" or [find ...] -> row ids
  function items(ctx, path, v) {
    if (v && v.ids) return v.ids;
    const rows = ctx.sim.rows(ctx.dev, path), printed = (ctx.s.last || {})[path], ids = [];
    const nameKey = path === 'ip/dhcp-client' ? 'interface' : 'name';
    const byName = w => rows.filter(r => r.props[nameKey] === w);
    v = String(v).trim();
    const whole = byName(v);
    if (whole.length) return whole.slice(0, 1).map(r => r.id);
    for (const w of v.split(/[,;]/)) {
      let id;
      if (/^\d+$/.test(w)) id = printed && +w < printed.length ? printed[+w] : (rows[+w] || {}).id;
      else if (w[0] === '*') id = w;
      else id = (byName(w)[0] || {}).id;
      if (id === undefined || !rows.some(r => r.id === id)) {
        const named = S[path] && S[path].props.name && rows.length;
        throw new CliError('no such item', /^\d+$/.test(w) ? `There is no item number ${w} now. Use print to see the numbers.` : named ? `No item is called "${w}". Names here: ${rows.map(r => r.props.name).filter(Boolean).join(', ')}` : 'Items in this menu have no name. Use the number that print shows, or [find ...].');
      }
      if (!ids.includes(id)) ids.push(id);
    }
    return ids;
  }

  const V7_WATCH = ['name', 'type', 'port']; // Netwatch of version 6 does not have these
  // Settings that can be given here. PoE settings also work in /interface/ethernet, names also in /interface.
  function settable(ctx, path) {
    let own = Object.keys(S[path].props).filter(k => !S[path].props[k].ro);
    if (path === 'tool/netwatch' && isV6(ctx.sim, ctx.dev)) own = own.filter(k => !V7_WATCH.includes(k));
    if (path === 'interface') return ['name'].concat(own);
    if (path === 'interface/ethernet' && ctx.sim.cfg(ctx.dev, path).some(r => r['poe-out'] !== undefined)) return own.concat('poe-out', 'poe-priority');
    return path === 'ip/service' ? own.concat('available-from') : own;
  }
  const defOf = (path, k) => path === 'ip/service' && k === 'available-from' ? S[path].props.address : S[path].props[k] || (path === 'interface/ethernet' ? S['interface/ethernet/poe'].props[k] : undefined);
  // Unique beginnings of yes/no and listed values are accepted, as on the real console.
  function norm(p, v) {
    if (!p || !v) return v;
    if (p.t === 'bool') { if (v === 'true') return 'yes'; if (v === 'false') return 'no'; return pick(v, ['yes', 'no']).hit || v; }
    if (p.t === 'enum' && !p.open) { const neg = p.neg && v[0] === '!' ? '!' : ''; return neg + (pick(v.slice(neg.length), p.v).hit || v.slice(neg.length)); }
    if (p.t === 'enums') { const neg = v[0] === '!' ? '!' : ''; return neg + v.slice(neg.length).split(',').map(x => pick(x, p.v).hit || x).join(','); }
    return v;
  }
  function propsOf(path, named) {
    const out = {};
    for (const k in named) { const p = defOf(path, k); if (p) out[k === 'available-from' ? 'address' : k] = norm(p, named[k]); }
    return out;
  }

  function apply(ctx, op) {
    op.by = ctx.by;
    const r = ctx.sim.apply(ctx.dev, op);
    if (!r.ok) throw new CliError(r.error);
    if (r.rolledBack) rolledBack(ctx, r);
    return r;
  }
  const rolledBack = (ctx, r) => say(ctx, r.note || 'Safe Mode: this change cut your own connection to the device, so all changes made in Safe Mode were undone.', 'err');
  const say = (ctx, text, cls = '') => { for (const t of String(text).split('\n')) ctx.out.push({ text: t, cls }); };

  /* ---------- where / find expressions ---------- */
  const FLAG_WORDS = { disabled: 'X', invalid: 'I', dynamic: 'D', active: 'A', running: 'R', slave: 'S', connect: 'C', static: 's', dhcp: 'd' };
  const flagOf = (r, w) => w === 'disabled' ? r.props.disabled === 'yes' || (r.flags || '').includes('X') : w === 'dynamic' ? !!r.dyn : w === 'invalid' ? !!r.invalid || (r.flags || '').includes('I') : w === 'static' ? !r.dyn : (r.flags || '').includes(FLAG_WORDS[w]);

  function whereNames(ctx, path) {
    const set = new Set(['.id', 'disabled', 'dynamic', 'invalid', 'comment']);
    if (S[path]) { Object.keys(S[path].props).forEach(k => set.add(k)); (S[path].cols || []).forEach(k => set.add(k)); }
    for (const r of ctx.sim.rows(ctx.dev, path).slice(0, 50)) Object.keys(r.props).forEach(k => set.add(k));
    if (/^interface/.test(path)) { set.add('running'); set.add('slave'); }
    if (path === 'ip/route') ['active', 'static', 'connect', 'dhcp'].forEach(k => set.add(k));
    return [...set];
  }

  // Compiles the text src[from..to] to a function(row) -> bool
  function where(ctx, path, src, from, to) {
    const names = whereNames(ctx, path);
    let i = from;
    const ws = () => { while (i < to && /\s/.test(src[i])) i++; };
    const word = () => { const m = /^[\w.\-*]+/.exec(src.slice(i, to)); return m ? m[0] : ''; };
    const eat = re => { ws(); const m = re.exec(src.slice(i, to)); if (m) i += m[0].length; return m && m[0]; };
    const syntax = () => new CliError(`syntax error ${at(ctx, i + 1)}`);
    function val() {
      ws();
      if (src[i] === '"') { const r = readString(src, i); if (r.open) throw new CliError(`syntax error ${at(ctx, i + 1)}`, 'A closing " is missing.'); i = r.end; return r.v; }
      if (src[i] === '[') { const r = readNested(src, i), v = inner(ctx, { v: r.v, s: i + 1 }); i = r.end; return asText(ctx, v); }
      const m = /^[^\s();]+/.exec(src.slice(i, to));
      if (!m) return '';
      i += m[0].length; return m[0];
    }
    function or() { let a = and(); while (eat(/^(or\b|\|\|)/)) { const l = a, r = and(); a = x => l(x) || r(x); } return a; }
    function and() {
      let a = unary();
      for (;;) {
        ws();
        if (i >= to || src[i] === ')' || /^(or\b|\|\|)/.test(src.slice(i, to))) return a;
        eat(/^(and\b|&&)/);
        const l = a, r = unary(); a = x => l(x) && r(x);
      }
    }
    function unary() {
      if (eat(/^(!|not\b)/)) { const a = unary(); return x => !a(x); }
      if (eat(/^\(/)) { const a = or(); if (!eat(/^\)/)) throw syntax(); return a; }
      ws();
      const col = i + 1, w = word();
      if (!w) throw syntax();
      const r = pick(w, names);
      if (!r.hit) { const near = nearest(w, names); throw expEnd(ctx, col, r.many.length ? `"${w}" could be: ${r.many.join(', ')}` : near ? `Did you mean "${near}"?` : `You can search by: ${names.filter(n => n !== '.id').join(', ')}`); }
      i += w.length;
      const k = r.hit, op = eat(/^(!=|<=|>=|=|~|<|>|in\b)/);
      const read = x => k === '.id' ? x.id : k in FLAG_WORDS && !(k in x.props) ? (flagOf(x, k) ? 'yes' : 'no') : x.props[k] === undefined || x.props[k] === null ? '' : String(x.props[k]);
      if (!op) return k in FLAG_WORDS ? x => flagOf(x, k) : x => { const v = read(x); return v !== '' && v !== 'no'; };
      const p = S[path] && S[path].props[k], v = k in FLAG_WORDS ? norm({ t: 'bool' }, val()) : op === '~' ? val() : norm(p, val());
      if (op === '~') { let re; try { re = new RegExp(v); } catch (e) { throw new CliError('bad regular expression'); } return x => re.test(read(x)); }
      if (op === 'in') return x => { const a = read(x).split('/')[0]; return /^\d+\.\d+\.\d+\.\d+$/.test(a) && L.ip.inNet(a, v.includes('/') ? v : v + '/32'); };
      const sorted = s => s.split(',').sort().join(','), same = x => { const a = read(x); return a === v || (v.includes(',') && sorted(a) === sorted(v)); };
      if (op === '=') return same;
      if (op === '!=') return x => !same(x);
      const n = s => /^\d+\.\d+\.\d+\.\d+/.test(s) ? L.ip.toNum(s.split('/')[0]) : parseFloat(s);
      return x => { const a = n(read(x)), b = n(v); return op === '<' ? a < b : op === '>' ? a > b : op === '<=' ? a <= b : a >= b; };
    }
    ws();
    if (i >= to) return () => true;
    const f = or();
    ws();
    if (i < to) throw expEnd(ctx, i + 1);
    return f;
  }

  /* ---------- print layouts ---------- */
  const show = v => v === undefined || v === null ? '' : typeof v === 'number' ? String(v) : typeof v === 'boolean' ? (v ? 'yes' : 'no') : String(v);
  const plain = (k, v) => (k === 'tx' || k === 'rx') && typeof v === 'number' ? L.fmt.rate(v) : show(v).replace(/\r?\n/g, ' ');
  const cell = plain;
  const GROUPS = [['D'], ['X', 'I', 'A', 'R'], ['S', 'C', 's', 'd']];
  const flagName = (path, f, dev) => L.flagText ? String(L.flagText(path, f, dev)).toLowerCase() : path === 'ip/arp' && f === 'C' ? 'complete' : f === 'I' && (path === 'ip/route' || path === 'interface/bridge/port') ? 'inactive' : L.FLAGS[f];
  const flagChar = (path, f, v6) => L.flagShow ? L.flagShow(path, f, v6 ? '6' : '7') : path === 'ip/route' && f === 'C' && !v6 ? 'c' : f;
  // Print columns that differ from the window columns
  const COLS = {
    interface: ['name', 'type', 'mtu', 'mac-address'], 'queue/simple': ['name', 'target', 'max-limit'],
    'interface/bridge/vlan': ['bridge', 'vlan-ids', 'current-tagged', 'current-untagged']
  };
  const HEAD = { interface: { mtu: 'ACTUAL-MTU' } };
  const STATS = { interface: ['name', 'rx', 'tx'], 'ip/firewall/filter': ['chain', 'action', 'bytes', 'packets'], 'ip/firewall/nat': ['chain', 'action', 'bytes', 'packets'], 'queue/simple': ['name', 'target', 'max-limit', 'rate'] };
  const QUOTED = { str: 1, script: 1, ref: 0, key: 1 };
  const quote = s => '"' + s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r/g, '\\r').replace(/\n/g, '\\n') + '"';

  function legend(ctx, path, rows, full) {
    const v6 = isV6(ctx.sim, ctx.dev), name = f => flagName(path, f, ctx.dev);
    const all = S[path].flags || '', lower = v6 || full;
    const used = f => lower ? all.includes(f) : rows.some(r => (r.flags || '').includes(f));
    const text = f => `${flagChar(path, f, v6)} - ${lower ? name(f) : name(f).toUpperCase()}`;
    const groups = GROUPS.map(g => g.filter(used)).filter(g => g.length);
    if (!groups.length) return { line: null, cell: () => '' };
    if (v6) return { line: 'Flags: ' + [...all].map(text).join(', '), cell: r => groups.map(g => { const f = g.find(x => (r.flags || '').includes(x)); return f || ' '; }).join('') };
    return { line: 'Flags: ' + groups.map(g => g.map(text).join(', ')).join('; '), cell: r => groups.map(g => { const f = g.find(x => (r.flags || '').includes(x)); return f ? flagChar(path, f) : ' '; }).join('') };
  }

  // list: [{ row, num }]
  function printTable(ctx, path, list, cols, keepEmpty) {
    const v6 = isV6(ctx.sim, ctx.dev), rows = list.map(x => x.row), lg = legend(ctx, path, rows);
    const head = k => (HEAD[path] && HEAD[path][k]) || k.toUpperCase();
    // a bridge has no mtu setting of its own, its actual MTU is 1500
    const cell = (k, v) => path === 'interface' && k === 'mtu' && !v ? '1500' : plain(k, v);
    if (v6 && path === 'tool/netwatch') cols = cols.filter(k => !V7_WATCH.includes(k));
    cols = cols.filter(k => keepEmpty || rows.some(r => cell(k, r.props[k]) !== ''));
    const right = k => !v6 && ((S[path].props[k] && S[path].props[k].t === 'num') || ['mtu', 'bytes', 'packets', 'size', 'rx', 'tx'].includes(k));
    const width = cols.map(k => Math.max(head(k).length, ...rows.map(r => cell(k, r.props[k]).length)));
    const line = f => cols.map((k, i) => right(k) ? f(k).padStart(width[i]) : f(k).padEnd(width[i])).join('  ').trimEnd();
    const nw = Math.max(1, ...list.map(x => String(x.num).length)), fw = lg.line ? lg.cell(rows[0]).length : 0;
    if (lg.line) say(ctx, lg.line);
    if (v6) {
      const pad = ' '.repeat(nw + fw + 3);
      say(ctx, ` ${'#'.padStart(nw)} ${' '.repeat(fw)} ${line(head)}`);
      for (const { row, num } of list) {
        const lead = ` ${String(num).padStart(nw)} ${lg.cell(row).padEnd(fw)} `, body = line(k => cell(k, row.props[k]));
        if (row.props.comment) { say(ctx, lead + ';;; ' + row.props.comment); say(ctx, pad + body); } else say(ctx, lead + body);
      }
      return;
    }
    say(ctx, 'Columns: ' + cols.map(head).join(', '));
    say(ctx, `${'#'.padEnd(nw)} ${fw ? ' '.repeat(fw) + ' ' : ''}${line(head)}`);
    for (const { row, num } of list) {
      if (row.props.comment) say(ctx, ';;; ' + row.props.comment);
      say(ctx, `${String(num).padEnd(nw)} ${fw ? lg.cell(row).padEnd(fw) + ' ' : ''}${line(k => cell(k, row.props[k]))}`);
    }
  }

  function pairs(path, row, only) {
    const def = S[path], p = def.props, fw = def.detail, out = [];
    let keys = only || Object.keys(p).concat(Object.keys(row.props).filter(k => !p[k]));
    if (fw && !only) keys = ['chain', 'action'].concat(keys.filter(k => k !== 'chain' && k !== 'action' && k !== 'bytes' && k !== 'packets'));
    for (const k of keys) {
      if (!only && (k === 'comment' || k === 'disabled' || k === 'running' || k[0] === '.')) continue;
      const v = cell(k, row.props[k]);
      if (v === '' && !only) continue;
      if (fw && !only && k !== 'chain' && k !== 'action' && p[k] && v === p[k].def) continue;
      out.push(`${k}=${(p[k] && QUOTED[p[k].t]) || /[\s;"]/.test(v) || v === '' ? quote(v) : v}`);
    }
    return out;
  }
  function wrap(words, width) {
    const lines = ['']; let i = 0;
    for (const w of words) { if (lines[i] && lines[i].length + 1 + w.length > width) lines[++i] = ''; lines[i] += (lines[i] ? ' ' : '') + w; }
    return lines;
  }
  function printDetail(ctx, path, list, only) {
    const lg = legend(ctx, path, list.map(x => x.row), true), nw = Math.max(2, ...list.map(x => String(x.num).length));
    if (lg.line) say(ctx, lg.line);
    list.forEach(({ row, num }, i) => {
      const lead = `${String(num).padStart(nw)} ${lg.cell(row)} `, pad = ' '.repeat(lead.length), body = wrap(pairs(path, row, only), (ctx.s.width || 96) - lead.length);
      if (row.props.comment) { say(ctx, lead + ';;; ' + row.props.comment); body.forEach(t => say(ctx, pad + t)); } else body.forEach((t, k) => say(ctx, (k ? pad : lead) + t));
      if (i < list.length - 1) say(ctx, '');
    });
  }
  function printPairs(ctx, props, keys) {
    keys = keys || Object.keys(props).filter(k => k[0] !== '.');
    const w = Math.max(...keys.map(k => k.length)) + 2;
    keys.forEach(k => say(ctx, `${k.padStart(w)}: ${cell(k, props[k])}`));
  }

  const PRINT_WORDS = ['detail', 'brief', 'terse', 'value-list', 'count-only', 'stats', 'without-paging', 'where', 'follow', 'follow-only', 'as-value', 'all', 'dynamic', 'static'];
  const PRINT_ARGS = ['from', 'proplist', 'file', 'interval', 'append'];

  function doPrint(ctx, n, toks) {
    const path = n.path, def = S[path], sim = ctx.sim, dev = ctx.dev;
    if (sim.look) sim.look(dev, path);
    const opt = {}, tests = []; let from = null, only = null;
    const rows = sim.rows(dev, path);
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i], col = t.s + 1;
      if (t.key === null) {
        const w = pick(t.raw, PRINT_WORDS).hit;
        if (w === 'where') { tests.push(where(ctx, path, ctx.src, t.e, ctx.stEnd)); break; }
        if (w) { opt[w] = true; continue; }
        if (!def.single && (/^[\d*]/.test(t.raw) || t.parts.some(p => p.k === 'b') || rows.some(r => r.props.name === t.raw))) { from = items(ctx, path, value(ctx, t)); continue; }
        throw expEnd(ctx, col, `After print you can use: detail, count-only, where property=value`);
      }
      if (PRINT_ARGS.includes(t.key)) {
        if (t.key === 'from') from = items(ctx, path, value(ctx, t));
        if (t.key === 'proplist') only = asText(ctx, value(ctx, t)).split(',');
        continue;
      }
      if (def.single || !whereNames(ctx, path).some(k => k.startsWith(t.key))) throw expEnd(ctx, col);
      tests.push(where(ctx, path, ctx.src, t.s, t.e));
    }
    if (def.single) { if (rows[0]) printPairs(ctx, rows[0].props, only || Object.keys(rows[0].props).filter(k => k[0] !== '.' && k !== 'comment')); return; }
    let list = rows.map((row, num) => ({ row, num }));
    if (!ctx.nested) (ctx.s.last = ctx.s.last || {})[path] = rows.map(r => r.id);
    if (from) list = list.filter(x => from.includes(x.row.id));
    if (opt.dynamic) list = list.filter(x => x.row.dyn);
    if (opt.static) list = list.filter(x => !x.row.dyn);
    list = list.filter(x => tests.every(f => f(x.row)));
    if (opt['count-only']) { say(ctx, list.length); return String(list.length); }
    if (!list.length) { say(ctx, rows.length ? '(no items match)' : '(this list is empty)', 'dim'); return; }
    if (path === 'log') {
      list.forEach(({ row: { props: p } }) => say(ctx, `${p.time} ${p.topics} ${p.message}`, /error|critical/.test(p.topics) ? 'err' : ''));
      return;
    }
    if (opt['value-list']) {
      const keys = (only || [...new Set(list.flatMap(x => Object.keys(x.row.props)))].filter(k => k[0] !== '.' && list.some(x => cell(k, x.row.props[k]) !== '')));
      const w = Math.max(...keys.map(k => k.length)) + 2, cw = list.map(x => Math.max(...keys.map(k => cell(k, x.row.props[k]).length)));
      keys.forEach(k => say(ctx, `${k.padStart(w)}: ${list.map((x, i) => cell(k, x.row.props[k]).padEnd(cw[i])).join('  ')}`.trimEnd()));
    } else if (opt.terse) list.forEach(({ row, num }) => say(ctx, `${num} ${(row.flags || '').padEnd(2)} ${row.props.comment ? 'comment=' + row.props.comment + ' ' : ''}${pairs(path, row, only).join(' ')}`));
    else if (opt.stats) printTable(ctx, path, list, STATS[path] || def.cols, true);
    else if (opt.detail || (def.detail && !opt.brief && !only)) printDetail(ctx, path, list, only);
    else printTable(ctx, path, list, only || COLS[path] || def.cols, !!only);
  }

  /* ---------- commands of the configuration menus ---------- */
  function noneFound(ctx, ids) { if (!ids.length) say(ctx, 'Nothing matched, so nothing was changed.', 'dim'); return !ids.length; }

  const VERBS = {
    print: doPrint,
    add(ctx, n, toks) {
      const path = n.path, a = args(ctx, toks, settable(ctx, path).concat('place-before', 'copy-from'), { pos: 0, items: ['place-before', 'copy-from'] });
      let props = propsOf(path, a.named);
      if (a.named['copy-from'] !== undefined) {
        const src = ctx.sim.rows(ctx.dev, path).find(r => r.id === items(ctx, path, a.named['copy-from'])[0]);
        const base = {}; if (src && src.src) for (const k of settable(ctx, path)) if (src.src[k] !== undefined) base[k] = src.src[k];
        props = Object.assign(base, props);
      }
      const op = { verb: 'add', path, props };
      if (a.named['place-before'] !== undefined) {
        op.before = items(ctx, path, a.named['place-before'])[0];
        if (op.before === undefined) throw new CliError('no such item', 'place-before= did not match any item.');
      }
      // The version 6 console adds a DHCP server switched off
      if (path === 'ip/dhcp-server' && isV6(ctx.sim, ctx.dev) && props.disabled === undefined) { props.disabled = 'yes'; say(ctx, 'Version 6 adds a DHCP server switched off. Use enable, or give disabled=no.', 'dim'); }
      const r = apply(ctx, op);
      return r.id === undefined ? '' : { ids: [r.id], path };
    },
    set(ctx, n, toks) {
      const path = n.path, single = S[path].single;
      const a = args(ctx, toks, single ? settable(ctx, path) : settable(ctx, path).concat('numbers'), { pos: single ? 0 : 1, items: ['numbers'], unset: true });
      const props = propsOf(path, a.named);
      a.unset.forEach(k => { props[k] = ''; });
      let ids = [];
      if (!single) {
        const sel = a.pos.length ? a.pos[0].v : a.named.numbers;
        if (sel === undefined) throw missingItems(ctx, path);
        ids = items(ctx, path, sel);
        if (noneFound(ctx, ids)) return;
      }
      if (!Object.keys(props).length) return;
      if (single) { const r = ctx.sim.rows(ctx.dev, path)[0]; if (r && r.id !== undefined) ids = [r.id]; }
      apply(ctx, { verb: 'set', path, ids, props });
    },
    unset(ctx, n, toks) {
      const path = n.path, a = args(ctx, toks, ['numbers', 'value-name'], { pos: 2, items: ['numbers'] });
      const sel = a.pos.length ? a.pos[0].v : a.named.numbers, key = a.named['value-name'] || (a.pos[1] && asText(ctx, a.pos[1].v));
      if (sel === undefined) throw missingItems(ctx, path);
      if (!key) throw missing('value-name');
      const props = {};
      for (const k of key.split(',')) { if (!settable(ctx, path).includes(k)) throw new CliError('input does not match any value of value-name'); props[k] = ''; }
      const ids = items(ctx, path, sel);
      if (!noneFound(ctx, ids)) apply(ctx, { verb: 'set', path, ids, props });
    },
    comment(ctx, n, toks) {
      const path = n.path, a = args(ctx, toks, ['numbers', 'comment'], { pos: 2, items: ['numbers'] });
      const sel = a.pos.length ? a.pos[0].v : a.named.numbers;
      if (sel === undefined) throw missingItems(ctx, path);
      const text = a.named.comment !== undefined ? a.named.comment : a.pos[1] ? asText(ctx, a.pos[1].v) : undefined;
      if (text === undefined) throw missing('comment');
      const ids = items(ctx, path, sel);
      if (!noneFound(ctx, ids)) apply(ctx, { verb: 'comment', path, ids, props: { comment: text } });
    },
    move(ctx, n, toks) {
      const path = n.path, a = args(ctx, toks, ['numbers', 'destination'], { pos: 2, items: ['numbers', 'destination'] });
      const sel = a.pos.length ? a.pos[0].v : a.named.numbers, dst = a.named.destination !== undefined ? a.named.destination : a.pos[1] && a.pos[1].v;
      if (sel === undefined) throw missingItems(ctx, path);
      const ids = items(ctx, path, sel), op = { verb: 'move', path, ids };
      if (noneFound(ctx, ids)) return;
      if (dst !== undefined) {
        // "one after the last" is a valid destination and means the end of the list
        const rows = ctx.sim.rows(ctx.dev, path);
        if (String(dst) !== String(rows.length)) op.before = items(ctx, path, dst)[0];
        if (op.before !== undefined && ids.includes(op.before)) return;
      }
      apply(ctx, op);
    },
    find(ctx, n, toks) {
      const path = n.path;
      if (toks[0] && toks[0].raw === 'where') toks = toks.slice(1);
      const f = toks.length ? where(ctx, path, ctx.src, toks[0].s, ctx.stEnd) : () => true;
      return { ids: ctx.sim.rows(ctx.dev, path).filter(f).map(r => r.id), path };
    },
    get(ctx, n, toks) {
      const path = n.path, single = S[path].single, a = args(ctx, toks, ['number', 'value-name'], { pos: 2, items: ['number'] });
      const vals = a.pos.map(x => x.v), rows = ctx.sim.rows(ctx.dev, path);
      let row = rows[0];
      if (!single) {
        const sel = a.named.number !== undefined ? a.named.number : vals.shift();
        if (sel === undefined) throw missing('number');
        const ids = items(ctx, path, sel);
        row = rows.find(r => r.id === ids[0]);
        if (!row) throw new CliError('no such item');
      }
      const key = a.named['value-name'] || vals.shift();
      if (!key) return pairs(path, row).join(';');
      if (key === '.id') return row.id;
      const r = pick(asText(ctx, key), whereNames(ctx, path));
      if (!r.hit) throw new CliError('input does not match any value of value-name');
      return r.hit in FLAG_WORDS && !(r.hit in row.props) ? String(flagOf(row, r.hit)) : cell(r.hit, row.props[r.hit]);
    },
    export: doExport
  };
  for (const verb of ['remove', 'enable', 'disable']) VERBS[verb] = (ctx, n, toks) => {
    const path = n.path, a = args(ctx, toks, ['numbers'], { items: ['numbers'] });
    const sel = a.pos.length ? a.pos[0].v : a.named.numbers;
    if (sel === undefined) throw missingItems(ctx, path);
    const ids = items(ctx, path, sel);
    if (!noneFound(ctx, ids)) apply(ctx, { verb, path, ids });
  };
  const missingItems = (ctx, path) => new CliError('missing value(s) of argument(s) numbers', `Say which item: a number from print${S[path].props.name ? ', a name' : ''} or [find ...].`);

  function doExport(ctx, n, toks) {
    const words = ['compact', 'verbose', 'terse', 'hide-sensitive', 'show-sensitive'];
    const a = args(ctx, toks.filter(t => t.key !== null || !pick(t.raw, words).hit), ['file'], { pos: 0 });
    const text = ctx.sim.export(ctx.dev, n.path || undefined);
    if (a.named.file) {
      ctx.sim.saveFile(ctx.dev, a.named.file.replace(/\.rsc$/, '') + '.rsc', 'script');
      if (!ctx.nested) say(ctx, `Saved to ${a.named.file.replace(/\.rsc$/, '')}.rsc. See ${showPath(ctx, 'file')}.`, 'dim');
      return;
    }
    say(ctx, String(text).replace(/\n+$/, ''));
  }

  /* ---------- tools and other commands ---------- */
  const isIp = s => /^\d+\.\d+\.\d+\.\d+$/.test(s) && s.split('.').every(x => +x < 256);
  function target(ctx, name) {
    if (isIp(name)) return name;
    if (/^[\d.]+$/.test(name) || !/^[\w.-]+$/.test(name)) throw new CliError('invalid value for argument address');
    let r; try { r = ctx.sim.resolve(ctx.dev, name); } catch (e) { r = null; }
    if (!r || !r.ok) throw new CliError('while resolving ip-address: could not get answer from dns server', r && r.reason);
    return r.ip;
  }
  function ms(ctx, v) {
    if (v === undefined || v === null) return '';
    const us = Math.round(v * 1000), a = Math.floor(us / 1000), b = us % 1000;
    return isV6(ctx.sim, ctx.dev) ? `${Math.round(v)}ms` : a ? `${a}ms${b ? b + 'us' : ''}` : `${b}us`;
  }
  const pos1 = (a, name) => a.named[name] !== undefined ? a.named[name] : a.pos[0] && a.pos[0].v;

  function ping(ctx, n, toks) {
    const a = args(ctx, toks, ['address', 'count', 'interface', 'interval', 'size', 'src-address', 'ttl', 'do-not-fragment', 'arp-ping']);
    const addr = pos1(a, 'address');
    if (!addr) throw missing('address');
    const count = a.named.count === undefined ? 4 : +a.named.count;
    if (!(count >= 1)) throw new CliError('invalid value for argument count');
    const size = a.named.size || '56', shown = Math.min(count, 20), ip = target(ctx, asText(ctx, addr));
    const r = ctx.sim.ping(ctx.dev, ip, shown, a.named['src-address'] ? { src: a.named['src-address'] } : undefined);
    say(ctx, '  SEQ HOST                                     SIZE TTL TIME       STATUS');
    if (r.received && ctx.sim.look) ctx.sim.look(ctx.dev, 'ping ' + ip);
    const times = [];
    r.replies.forEach((x, i) => {
      const lead = `${String(i).padStart(5)} ${String(x.from || ip).padEnd(40)} `;
      if (x.ok) { times.push(x.ms); say(ctx, lead + `${size.padStart(4)} ${String(x.ttl).padStart(3)} ${ms(ctx, x.ms)}`); }
      else say(ctx, lead + ' '.repeat(20) + (x.error || 'timeout'));
    });
    const loss = r.sent ? Math.round((r.sent - r.received) / r.sent * 100) : 100;
    const f = v => ms(ctx, v);
    say(ctx, `    sent=${r.sent} received=${r.received} packet-loss=${loss}%` + (times.length ? ` min-rtt=${f(Math.min(...times))} avg-rtt=${f(times.reduce((p, c) => p + c, 0) / times.length)} max-rtt=${f(Math.max(...times))}` : ''));
    if (a.named.count === undefined && !ctx.nested) say(ctx, '(A real device keeps going until Ctrl+C. The lab stops after 4. Use count= for more.)', 'dim');
    return String(r.received);
  }

  function traceroute(ctx, n, toks) {
    const a = args(ctx, toks, ['address', 'count', 'src-address', 'interface', 'max-hops', 'protocol', 'timeout', 'use-dns', 'port', 'size']);
    if (!pos1(a, 'address')) throw missing('address');
    const ip = target(ctx, asText(ctx, pos1(a, 'address'))), hops = ctx.sim.trace(ctx.dev, ip) || [];
    if (ctx.sim.look) ctx.sim.look(ctx.dev, 'traceroute ' + ip);
    const v6 = isV6(ctx.sim, ctx.dev), w = Math.max(15, ...hops.map(h => (h.address || '').length));
    if (!v6) say(ctx, 'Columns: ADDRESS, LOSS, SENT, LAST, AVG, BEST, WORST, STD-DEV');
    say(ctx, `${v6 ? ' ' : ''}#  ${'ADDRESS'.padEnd(w)}  LOSS  SENT  LAST     AVG   BEST  WORST  STD-DEV`);
    hops.forEach(h => {
      const lead = `${v6 ? ' ' : ''}${String(h.n).padEnd(2)} ${(h.address || '').padEnd(w)}`;
      if (!h.address) return say(ctx, `${lead}  100%     3  timeout`);
      const t = (+h.ms || 0.1).toFixed(1);
      say(ctx, `${lead}  0%       3  ${(t + 'ms').padEnd(7)}  ${t.padEnd(4)}  ${t.padEnd(4)}  ${t.padEnd(5)}  0`);
    });
  }

  function ifaceArg(ctx, a, prop = 'interface') {
    const v = pos1(a, prop);
    if (v === undefined) throw missing(prop);
    const names = v && v.ids ? asText(ctx, v) : /^\d+$/.test(v) ? asText(ctx, { ids: items(ctx, 'interface', v), path: 'interface' }) : v;
    const all = ctx.sim.ifaces(ctx.dev);
    return names.split(',').map(x => { const i = all.find(y => y.name === x); if (!i) throw new CliError('input does not match any value of interface'); return i; });
  }

  function torch(ctx, n, toks) {
    const a = args(ctx, toks, ['interface', 'src-address', 'dst-address', 'port', 'ip-protocol', 'duration', 'vlan-id', 'mac-protocol']);
    const i = ifaceArg(ctx, a)[0], list = ctx.sim.torch(ctx.dev, i.name) || [];
    const rows = list.map(f => ({
      p: f.proto || f.protocol || '', s: f.srcIp || f.src || '', d: f.dstIp || f.dst || '', port: f.port || '',
      tx: L.fmt.rate(f.tx !== undefined ? f.tx : (f.mbps || 0) * 1e6), rx: L.fmt.rate(f.rx || 0)
    }));
    if (!rows.length) return say(ctx, 'No traffic on this interface right now.', 'dim');
    const heads = { p: 'IP-PROTOCOL', s: 'SRC-ADDRESS', d: 'DST-ADDRESS', port: 'DST-PORT', tx: 'TX', rx: 'RX' }, keys = Object.keys(heads);
    if (!isV6(ctx.sim, ctx.dev)) say(ctx, 'Columns: ' + Object.values(heads).join(', '));
    const w = keys.map(k => Math.max(heads[k].length, ...rows.map(r => String(r[k]).length)));
    say(ctx, keys.map((k, x) => heads[k].padEnd(w[x])).join('  ').trimEnd());
    rows.forEach(r => say(ctx, keys.map((k, x) => String(r[k]).padEnd(w[x])).join('  ').trimEnd()));
  }

  function monitorTraffic(ctx, n, toks) {
    const a = args(ctx, toks.filter(t => t.raw !== 'once'), ['interface', 'numbers', 'interval', 'duration']);
    if (a.named.numbers !== undefined) a.named.interface = a.named.numbers;
    const list = ifaceArg(ctx, a), lines = {
      name: i => i.name, 'rx-packets-per-second': i => Math.round(i.rx / 9600), 'rx-bits-per-second': i => L.fmt.rate(i.rx),
      'tx-packets-per-second': i => Math.round(i.tx / 9600), 'tx-bits-per-second': i => L.fmt.rate(i.tx)
    };
    for (const k in lines) say(ctx, `${k.padStart(27)}: ${list.map(i => String(lines[k](i)).padStart(12)).join(' ')}`);
  }

  // Ports of the PoE menu picked by name, number or [find]
  function poePorts(ctx, toks, extra) {
    const path = 'interface/ethernet/poe', a = args(ctx, toks.filter(t => t.raw !== 'once'), ['numbers'].concat(extra), { items: ['numbers'] });
    const sel = pos1(a, 'numbers');
    if (sel === undefined) throw missingItems(ctx, path);
    const rows = ctx.sim.rows(ctx.dev, path);
    return items(ctx, path, sel).map(id => rows.find(r => r.id === id));
  }
  // sim.poe and sim.powerCycle use the port's default name
  function portOf(ctx, row) {
    if (row.props['default-name']) return row.props['default-name'];
    const e = ctx.sim.rows(ctx.dev, 'interface/ethernet').find(r => r.props.name === row.props.name);
    return e && e.props['default-name'] || row.props.name;
  }
  function poeMonitor(ctx, n, toks) {
    const cols = poePorts(ctx, toks, ['interval', 'duration']).map(r => {
      const p = ctx.sim.poe(ctx.dev, portOf(ctx, r)) || {}, on = p.status === 'powered-on';
      return { name: r.props.name, 'poe-out': r.props['poe-out'], 'poe-out-status': p.status || '', 'poe-out-voltage': on ? `${p.volts}V` : '', 'poe-out-current': on ? `${Math.round(p.amps * 1000)}mA` : '', 'poe-out-power': on ? `${p.watts}W` : '' };
    });
    if (!cols.length) return;
    const w = cols.map(c => Math.max(...Object.values(c).map(v => String(v).length)));
    for (const k in cols[0]) if (cols.some(c => c[k])) say(ctx, `${k.padStart(17)}: ${cols.map((c, i) => String(c[k]).padEnd(w[i])).join(' ')}`.trimEnd());
  }
  function powerCycle(ctx, n, toks) {
    const d = toks.find(t => t.key === 'duration'), m = d && /^(\d+)(s|m)?$/.exec(asText(ctx, value(ctx, d)));
    if (d && (!m || m[1] * (m[2] === 'm' ? 60 : 1) > 60)) throw new CliError('invalid value for argument duration', 'The power can be off for 0s to 1m. Without duration= it is 5s.');
    for (const r of poePorts(ctx, toks, ['duration'])) { ctx.sim.powerCycle(ctx.dev, portOf(ctx, r)); say(ctx, `The power of ${r.props.name} was switched off and on. The device on it restarts.`, 'dim'); }
  }

  function makeStatic(ctx, n, toks) {
    const path = n.path, a = args(ctx, toks, ['numbers'], { items: ['numbers'] }), sel = pos1(a, 'numbers');
    if (sel === undefined) throw missingItems(ctx, path);
    const rows = ctx.sim.rows(ctx.dev, path), ids = items(ctx, path, sel);
    if (noneFound(ctx, ids)) return;
    for (const id of ids) {
      const r = rows.find(x => x.id === id);
      if (!r.dyn) throw new CliError('failure: only dynamic leases can be made static', 'This lease is static already.');
      apply(ctx, { verb: 'add', path, props: { address: r.props.address, 'mac-address': r.props['mac-address'], server: r.props.server } });
    }
  }
  function renew(ctx, n, toks) {
    const path = n.path, a = args(ctx, toks, ['numbers'], { items: ['numbers'] }), sel = pos1(a, 'numbers');
    if (sel === undefined) throw missingItems(ctx, path);
    items(ctx, path, sel);
    ctx.sim.changed();
  }
  function backup(ctx, n, toks) {
    const a = args(ctx, toks, ['name', 'password', 'encryption', 'dont-encrypt'], { pos: 0 });
    const id = ctx.sim.rows(ctx.dev, 'system/identity')[0].props.name;
    ctx.sim.saveFile(ctx.dev, (a.named.name || id).replace(/\.backup$/, '') + '.backup', 'backup');
    say(ctx, 'Saving system configuration\nConfiguration backup saved');
  }
  function logLine(level) {
    return (ctx, n, toks) => {
      const a = args(ctx, toks, ['message']), m = pos1(a, 'message');
      if (m === undefined) throw missing('message');
      ctx.sim.log(ctx.dev, `script,${level}`, asText(ctx, m));
      if (ctx.by !== 'setup') ctx.sim.changed();
    };
  }
  function history(which) {
    return ctx => {
      const r = ctx.sim[which](ctx.dev);
      if (!r.ok) throw new CliError(r.error);
      say(ctx, `${which === 'undo' ? 'Undone' : 'Done again'}: ${r.cmd || r.action || ''}`, 'dim');
      if (r.rolledBack) rolledBack(ctx, r);
    };
  }
  function reboot(ctx) {
    const sim = ctx.sim, dev = ctx.dev;
    if (sim.safe && sim.safe(dev)) { sim.safeUndo(dev); say(ctx, 'Safe Mode was on, so the changes made in it are lost.', 'err'); }
    sim.state.devs[dev].boot = L.now();
    sim.log(dev, 'system,info', 'router rebooted');
    ctx.s.path = ''; ctx.s.last = {};
    sim.changed();
    say(ctx, 'Rebooting... the configuration is stored, so the device comes back exactly as it was.', 'dim');
  }

  /* ---------- the command table ---------- */
  for (const path in S) {
    const d = S[path], n = node(path), has = v => { n.cmds[v] = { run: VERBS[v], verb: v }; };
    has('print');
    if (d.readonly) { if (!d.single) { has('find'); if (d.removable) has('remove'); } if (path !== 'log') has('get'); continue; }
    if (!d.single && !d.fixed && !d.virtual) has('add');
    if (!d.single && !d.fixed) has('remove');
    has('set'); has('get'); has('export');
    if (d.single) continue;
    has('find');
    if (d.props.disabled) { has('enable'); has('disable'); }
    if (d.props.comment) has('comment');
    if (d.ordered) has('move');
    if (!d.fixed && !d.virtual) has('unset');
  }
  const cmd = (path, name, run, spec) => { node(path).cmds[name] = Object.assign({ run }, spec); };
  const IF = { t: 'iface' }, FREE = t => ({ t });
  const PING = { args: { address: FREE('ip'), count: FREE('num'), interface: IF, 'src-address': FREE('ip'), size: FREE('num'), interval: FREE('time') } };
  cmd('', 'ping', ping, PING); cmd('tool', 'ping', ping, PING);
  cmd('tool', 'traceroute', traceroute, { args: { address: FREE('ip'), 'src-address': FREE('ip') } });
  cmd('tool', 'torch', torch, { args: { interface: IF } });
  cmd('interface', 'monitor-traffic', monitorTraffic, { items: 'interface', args: { interface: IF }, words: ['once'] });
  cmd('interface/ethernet/poe', 'monitor', poeMonitor, { items: 'interface/ethernet/poe', words: ['once'] });
  cmd('interface/ethernet/poe', 'power-cycle', powerCycle, { items: 'interface/ethernet/poe', args: { duration: FREE('time') } });
  cmd('ip/dhcp-server/lease', 'make-static', makeStatic, { items: 'ip/dhcp-server/lease' });
  cmd('ip/dhcp-client', 'renew', renew, { items: 'ip/dhcp-client' }); cmd('ip/dhcp-client', 'release', renew, { items: 'ip/dhcp-client' });
  cmd('system/backup', 'save', backup, { args: { name: FREE('str') } });
  cmd('system', 'reboot', reboot);
  for (const l of ['info', 'warning', 'error']) cmd('log', l, logLine(l), { args: { message: FREE('str') } });
  cmd('', 'undo', history('undo')); cmd('', 'redo', history('redo'));
  cmd('', 'quit', ctx => { say(ctx, 'Terminal closed.', 'dim'); ctx.quit = true; ctx.top.quit = true; });
  for (const p of ['', 'ip', 'ip/firewall', 'queue', 'system', 'tool']) cmd(p, 'export', doExport);
  cmd('', 'help', (ctx, n) => help(ctx, node(ctx.s.path)));

  /* ---------- script words that start with ":" ---------- */
  const SCRIPT = {
    put(ctx, toks) { const v = toks.map(t => idsText(ctx, t.key !== null ? t.raw : value(ctx, t))).join(' '); say(ctx, v); return v; },
    delay() {},
    resolve(ctx, toks) { if (!toks[0]) throw missing('domain-name'); return target(ctx, asText(ctx, value(ctx, toks[0]))); }
  };

  /* ---------- help ---------- */
  const HINT = {
    ip: 'an IP address, for example 10.30.10.5', ips: 'one or more IP addresses, for example 1.1.1.1,8.8.8.8', cidr: 'an address with prefix, for example 10.30.10.1/24', net: 'a network, for example 10.30.10.0/24',
    nets: 'networks, for example 10.30.0.0/16,10.255.0.3/32', range: 'first-last address, for example 10.30.10.100-10.30.10.200', match: 'an address, network or range; ! in front means "not"', ports: 'a port, list or range: 443 or 80,443 or 1000-2000',
    vids: 'VLAN numbers, for example 10 or 10,20', mac: 'a MAC address, for example 02:00:00:AA:BB:CC', num: 'a number', time: 'a time, for example 10s, 5m or 1h', rate: 'upload/download, for example 20M/20M', key: 'the public key of the other side',
    script: 'commands in quotes, for example ":log warning \\"camera is down\\""', str: 'text; use quotes when it has spaces', gw: 'the IP address of the next router, or an interface name', targets: 'an address, network or interface, for example 10.30.10.0/24',
    bool: 'yes or no', iface: 'an interface', ifaces: 'interfaces, separated by commas', imatch: 'an interface; ! in front means "not"', lmatch: 'an interface list; ! in front means "not"'
  };
  function hintOf(p) {
    if (!p) return '';
    if (p.t === 'enum' || p.t === 'enums') return p.v.join(' | ');
    if (p.t === 'ref') return `a name from /${p.path}`;
    if (p.t === 'num' && p.min !== undefined) return `a number from ${p.min}` + (p.max !== undefined ? ` to ${p.max}` : '');
    return HINT[p.t] || '';
  }
  function help(ctx, n, name) {
    const list = [];
    if (!name) {
      if (ABOUT[n.path]) say(ctx, `${showPath(ctx, n.path)}  ${ABOUT[n.path]}`, 'dim');
      kidsOf(ctx, n).sort().forEach(k => list.push([k + (isV6(ctx.sim, ctx.dev) ? '' : '/'), ABOUT[n.kids[k].path] || '']));
      Object.keys(n.cmds).filter(k => k !== 'help').sort().forEach(k => list.push([k, CMD_ABOUT[k] || '']));
      if (n !== root) list.push(['..', 'go one menu up']);
    } else {
      say(ctx, `${name}  ${CMD_ABOUT[name] || ''}`, 'dim');
      const c = n.cmds[name], p = S[n.path];
      if (c.verb === 'add' || c.verb === 'set') {
        if (c.verb === 'set' && !p.single) list.push(['numbers=', 'which item: a number from print, a name or [find ...]']);
        const keys = settable(ctx, n.path);
        (c.verb === 'add' ? keys.filter(k => p.props[k].req).concat(keys.filter(k => !p.props[k].req)) : keys).forEach(k => list.push([k + '=', hintOf(defOf(n.path, k)) + (c.verb === 'add' && p.props[k].req ? '  (required)' : '')]));
        if (c.verb === 'add' && p.ordered) list.push(['place-before=', 'put it before this item']);
      } else if (c.verb === 'print') [['detail', 'every setting'], ['count-only', 'only the number of items'], ['where', 'filter, for example where disabled=no']].forEach(x => list.push(x));
      else if (c.verb && c.verb !== 'export') list.push(['numbers=', 'which item: a number from print, a name or [find ...]']);
      for (const k in c.args || {}) list.push([k + '=', hintOf(c.args[k])]);
    }
    const w = Math.max(0, ...list.map(x => x[0].length)) + 2;
    list.forEach(([a, b]) => say(ctx, `  ${a.padEnd(w)}${b}`.trimEnd()));
    if (!isV6(ctx.sim, ctx.dev)) say(ctx, 'On a real version 7 device press F1 or Tab for this. The ? key belongs to version 6.', 'dim');
  }

  /* ---------- running ---------- */
  function statement(ctx, st) {
    ctx.stEnd = st.e;
    let toks = st.toks;
    const first = toks[0];
    if (first.raw === '}' || first.raw[0] === '{') {
      if (first.open || !first.parts.length || first.parts[0].k !== 'c') throw new CliError(`syntax error ${at(ctx, first.s + 1)}`);
      const v = inner(ctx, first.parts[0]); return v;
    }
    if (first.raw[0] === ':') {
      const w = first.raw.slice(1);
      ctx.menu = ctx.s.path;
      if (SCRIPT[w]) return SCRIPT[w](ctx, toks.slice(1));
      if (/^(local|global|set|if|for|foreach|while|do|return|error|parse|tonum|tostr|len|pick|find|execute|environment|time|beep|typeof|toarray|toip|onerror|retry|jobname)$/.test(w)) throw new CliError(`:${w} is not supported in the game`, 'Only single commands, :put, :log and :delay work here.');
    }
    if (toks[toks.length - 1].raw === '?' && toks.length > 1) {
      const w = walk(ctx, node(ctx.s.path), toks.slice(0, -1));
      help(ctx, w.node, w.cmd); return;
    }
    const w = walk(ctx, node(ctx.s.path), toks);
    if (w.slashes) ctx.top.slashes = true;
    if (w.help) { help(ctx, w.node); return; }
    if (!w.cmd) { ctx.s.path = w.node.path; return; }
    ctx.menu = w.node.path;
    return w.node.cmds[w.cmd].run(ctx, w.node, w.rest);
  }

  function runLines(ctx, lines) {
    for (const ln of lines) {
      ctx.line = ln.line; ctx.src = ln.text;
      for (const st of lex(ln.text)) { ctx.stText = ln.text.slice(st.s, st.e).trim(); statement(ctx, st); if (ctx.quit) return; }
    }
  }

  const CLI = L.cli = {};
  CLI.session = dev => ({ dev, path: '', last: {} });

  CLI.exec = function (sim, session, line) {
    const ctx = { sim, s: session, dev: session.dev, out: [], by: 'terminal', line: 1, menu: session.path };
    ctx.top = ctx;
    const done = extra => Object.assign({ out: ctx.out, clear: false, quit: !!ctx.quit }, extra);
    // Ctrl+X takes or releases Safe Mode, Ctrl+D throws the Safe Mode changes away
    if (line === '\x18') {
      if (sim.safe(session.dev)) { sim.safeRelease(session.dev); say(ctx, 'Releasing Safe Mode... Success!'); } else { sim.safeStart(session.dev); say(ctx, 'Taking Safe Mode session... Success!'); }
      return done();
    }
    if (line === '\x04') {
      if (sim.safe(session.dev)) { sim.safeUndo(session.dev); say(ctx, 'Safe Mode ended. The changes made in it were undone.'); }
      return done();
    }
    if (line === '\x03') { session.buf = ''; return done(); } // Ctrl+C drops an unfinished line
    const text = (session.buf || '') + String(line);
    if (/(^|[^\\])(\\\\)*\\\s*$/.test(text)) { session.buf = text.replace(/\s+$/, '') + '\n'; return done(); }
    session.buf = '';
    if (/^\s*\/?(clear|cls)\s*$/.test(text)) return done({ clear: true });
    const start = session.path;
    try { runLines(ctx, logicalLines(text)); } catch (e) {
      if (!(e instanceof CliError)) { if (typeof console !== 'undefined') console.error(e); say(ctx, 'failure: ' + e.message, 'err'); } else {
        say(ctx, e.message, 'err');
        if (e.hint) say(ctx, e.hint, 'dim');
      }
      return done({ error: e.message });
    } finally {
      if (ctx.slashes && isV6(sim, session.dev)) say(ctx, `This device runs RouterOS ${version(sim, session.dev)}. A real version 6 device needs spaces: ${showPath(ctx, ctx.menu || session.path || start)} ...`, 'dim');
    }
    return done();
  };

  CLI.run = function (sim, dev, text) {
    const ctx = { sim, s: CLI.session(dev), dev, out: [], by: 'setup', line: 1, menu: '' };
    ctx.top = ctx;
    const go = lines => {
      try { runLines(ctx, lines); } catch (e) {
        const err = new Error(`${dev} line ${ctx.line}: ${e.message}${e.hint ? ` (${e.hint})` : ''}\n  ${ctx.stText || ''}`);
        err.cause = e; throw err;
      }
    };
    // Configuration lines run as one group. Commands that look at the live network need the result of the lines before them.
    const LIVE = /(^|[\s/])(ping|traceroute|torch|print|monitor|monitor-traffic|make-static|power-cycle|renew|release|save|export|reboot|undo|redo)(\s|$)/;
    let group = [];
    const flush = () => { const g = group; group = []; if (g.length) sim.batch(() => go(g)); };
    for (const ln of logicalLines(text)) if (LIVE.test(ln.text)) { flush(); go([ln]); } else group.push(ln);
    flush();
    return { out: ctx.out };
  };

  CLI.prompt = function (sim, session) {
    const row = (sim.rows(session.dev, 'system/identity') || [])[0], name = (row && row.props.name) || session.dev;
    if (session.buf) return `[admin@${name}] ...`;
    const path = session.path ? '/' + (isV6(sim, session.dev) ? session.path.replace(/\//g, ' ') : session.path) : '';
    return `[admin@${name}] ${path}${sim.safe && sim.safe(session.dev) ? '<SAFE>' : '>'}`;
  };

  /* ---------- Tab completion ---------- */
  const names = (ctx, path, key = 'name') => [...new Set(ctx.sim.rows(ctx.dev, path).map(r => show(r.props[key])).filter(Boolean))];
  const LISTY = { ips: 1, ifaces: 1, enums: 1, nets: 1, ports: 1, vids: 1, targets: 1 };

  function valueOptions(ctx, path, key, p) {
    if (key === 'src-address-list' || key === 'dst-address-list' || (path === 'ip/firewall/address-list' && key === 'list')) return names(ctx, 'ip/firewall/address-list', 'list');
    if (key === 'jump-target') return names(ctx, path, 'chain').filter(c => !S[path].props.chain.v.includes(c));
    if (!p) return key in FLAG_WORDS ? ['yes', 'no'] : [];
    switch (p.t) {
      case 'bool': return ['yes', 'no'];
      case 'enum': return p.open && path ? [...new Set(p.v.concat(names(ctx, path, key)))] : p.v;
      case 'enums': return p.v;
      case 'iface': case 'ifaces': case 'imatch': return ctx.sim.ifaces(ctx.dev).map(i => i.name);
      case 'gw': return ctx.sim.ifaces(ctx.dev).filter(i => i.type === 'wg').map(i => i.name);
      case 'lmatch': return names(ctx, 'interface/list');
      case 'ref': return names(ctx, p.path, p.key).concat(p.extra || []);
      default: return [];
    }
  }

  // cands: [{ t: text, end: what follows a finished word }]
  function finish(line, partial, cands, hint) {
    const hits = cands.filter(c => c.t.startsWith(partial)), head = line.slice(0, line.length - partial.length);
    const out = (l, options) => Object.assign({ line: l, options }, hint ? { hint } : {});
    if (!hits.length) return out(line, []);
    const safe = t => /[\s;"\[\]{}]/.test(t) ? quote(t) : t;
    if (hits.length === 1) return { line: head + safe(hits[0].t) + hits[0].end, options: [] };
    let pre = hits[0].t;
    for (const h of hits) while (!h.t.startsWith(pre)) pre = pre.slice(0, -1);
    if (/[\s;"\[\]{}]/.test(pre)) pre = partial;
    return out(head + pre, hits.map(h => h.t + (h.end === '=' ? '=' : '')));
  }

  CLI.complete = function (sim, session, line) {
    const ctx = { sim, s: Object.assign({}, session), dev: session.dev, out: [], by: 'terminal', line: 1, src: line, menu: session.path };
    ctx.top = ctx;
    const none = { line, options: [] };
    // find the innermost open [ ] and the statement we are in
    let stack = [{ start: 0 }], i = 0;
    for (; i < line.length; i++) {
      const c = line[i], cur = stack[stack.length - 1];
      if (c === '"') { const r = readString(line, i); if (r.open) return none; i = r.end - 1; } else if (c === '\\') i++;
      else if (c === '{') { const r = readNested(line, i); if (r.open) return none; i = r.end - 1; } else if (c === ';') cur.start = i + 1;
      else if (c === '[') stack.push({ start: i + 1, inner: true });
      else if (c === ']' && stack.length > 1) stack.pop();
    }
    try {
      for (let k = 0; k < stack.length - 1; k++) {
        const st = lex(line.slice(0, stack[k + 1].start - 1), stack[k].start)[0];
        if (!st) continue;
        const toks = st.toks.filter(t => t.key === null || t.vs < t.e), w = walk(ctx, node(ctx.s.path), toks);
        ctx.s.path = w.node.path;
      }
      return completeStatement(ctx, line, stack[stack.length - 1]);
    } catch (e) { if (e instanceof CliError) return none; throw e; }
  };

  function completeStatement(ctx, line, seg) {
    const none = { line, options: [] }, v6 = isV6(ctx.sim, ctx.dev);
    const st = lex(line, seg.start)[0], toks = st ? st.toks.slice() : [];
    const ended = !toks.length || /\s$/.test(line), part = ended ? null : toks.pop(), text = part ? part.raw : '';
    if (text[0] === ':' && !toks.length) return finish(line, text, [':put', ':log', ':delay', ':resolve'].map(t => ({ t, end: ' ' })));
    const w = toks.length ? walk(ctx, node(ctx.s.path), toks) : { node: node(ctx.s.path), cmd: null };

    if (!w.cmd) { // still choosing a menu or command
      let n = w.node, word = text;
      const cut = text.lastIndexOf('/');
      if (cut >= 0) {
        word = text.slice(cut + 1);
        const before = text.slice(0, cut + 1), lead = { s: 0, raw: before, parts: [], key: null };
        const x = toks.length ? walk(ctx, n, [{ s: 0, raw: before.replace(/^\//, './').replace(/^\.\//, ''), parts: [], key: null }]) : before === '/' ? { node: root } : walk(ctx, n, [lead]);
        if (x.cmd) return none;
        n = x.node;
      }
      if (word === '..' || word === '?') return none;
      const slash = !v6 && (cut > 0 || (cut === 0 && !toks.length)), menuEnd = slash ? '/' : ' ';
      const kids = kidsOf(ctx, n).sort().map(t => ({ t, end: menuEnd })), cmds = Object.keys(n.cmds).filter(c => c !== 'help').sort().map(t => ({ t, end: ' ' }));
      const r = finish(line, word, seg.inner ? cmds.filter(c => c.t === 'find' || c.t === 'get').concat(cut >= 0 ? kids : []) : kids.concat(cmds));
      return r;
    }

    const path = w.node.path, def = S[path], c = w.node.cmds[w.cmd], verb = c.verb, rest = w.rest;
    const given = new Set(rest.filter(t => t.key !== null).map(t => { const all = def ? Object.keys(def.props) : Object.keys(c.args || {}); return pick(t.key, all).hit || t.key; }));
    const whereAt = verb === 'find' ? 0 : verb === 'print' ? rest.findIndex(t => t.raw === 'where') : -1;
    const search = verb === 'find' || whereAt >= 0;

    // a value: key=val, or key!=val / key~val in a search
    let m = part && (part.key !== null ? [null, part.key, line.slice(part.vs)] : search ? /^([\w.-]+)(?:!=|~)(.*)$/.exec(text) : null);
    if (m) {
      const all = search ? whereNames(ctx, path) : def ? Object.keys(def.props).concat(verb === 'set' ? settable(ctx, path) : [], 'numbers', 'place-before', 'destination', 'copy-from') : [];
      const pool = c.args ? Object.keys(c.args).concat('numbers') : all, key = pick(m[1], pool).hit;
      if (!key) return none;
      if (['numbers', 'place-before', 'destination', 'copy-from'].includes(key)) return finish(line, m[2].split(',').pop(), itemOptions(ctx, c.items || path));
      const p = c.args ? c.args[key] : def && defOf(path, key), neg = m[2][0] === '!' && p && (p.neg || ['imatch', 'lmatch', 'enums', 'match'].includes(p.t));
      let v = neg ? m[2].slice(1) : m[2];
      const listy = p && LISTY[p.t];
      if (listy) v = v.split(',').pop();
      const used = listy ? m[2].replace(/^!/, '').split(',').slice(0, -1) : [];
      const opts = valueOptions(ctx, path, key, p).filter(o => !used.includes(o)).map(t => ({ t, end: listy ? '' : ' ' }));
      const hits = opts.filter(o => o.t.startsWith(v));
      return finish(line, v, opts, hits.length ? '' : `${key}: ${hintOf(p)}`);
    }

    let cands = [];
    const keys = (list, req) => list.filter(k => !given.has(k)).map(t => ({ t, end: '=' }));
    if (search) cands = keys(whereNames(ctx, path).filter(k => k !== '.id')).concat(rest.length > whereAt + 1 || (verb === 'find' && rest.length) ? [{ t: 'and', end: ' ' }, { t: 'or', end: ' ' }] : []);
    else if (verb === 'print') cands = def.single ? [] : ['detail', 'count-only', 'stats', 'terse', 'value-list', 'where'].filter(x => !rest.some(t => t.raw === x)).map(t => ({ t, end: ' ' }));
    else if (verb === 'export') cands = [{ t: 'file', end: '=' }];
    else if (verb === 'get') cands = whereNames(ctx, path).filter(k => k !== '.id').map(t => ({ t, end: ' ' }));
    else if (verb === 'add') {
      const all = settable(ctx, path);
      cands = keys(all.filter(k => def.props[k].req).concat(all.filter(k => !def.props[k].req)));
      if (def.ordered && !given.has('place-before')) cands.push({ t: 'place-before', end: '=' });
    } else {
      const picked = rest.some(t => t.key === null || t.key === 'numbers'), single = def && def.single;
      if ((verb && !single || c.items) && !picked) cands = itemOptions(ctx, c.items || path, text.includes(',') ? '' : ' ');
      if (text.includes(',') && !picked) return finish(line, text.split(',').pop(), cands);
      if (verb === 'set') { if (picked || single || text) cands = cands.concat(keys(settable(ctx, path))); } else if (verb === 'comment' && picked) cands = [{ t: 'comment', end: '=' }];
      else if (verb === 'move' && picked) cands = [{ t: 'destination', end: '=' }];
      cands = cands.concat(keys(Object.keys(c.args || {})), (c.words || []).filter(x => !rest.some(t => t.raw === x)).map(t => ({ t, end: ' ' })));
    }
    return finish(line, text, cands);
  }
  // Names of the items in a menu, or their numbers when they have no names
  function itemOptions(ctx, path, end = ' ') {
    const rows = ctx.sim.rows(ctx.dev, path), key = path === 'ip/dhcp-client' ? 'interface' : 'name';
    return rows.map((r, i) => ({ t: S[path].props[key] && r.props[key] ? r.props[key] : String(i), end }));
  }

  CLI.CliError = CliError;
  CLI.lex = lex;
})(globalThis.Lab = globalThis.Lab || {});
