/* The network simulator: cables, VLAN-aware bridges, addressing, routing, firewall, NAT, WireGuard, DHCP, DNS, PoE and traffic.
   It reads raw configuration from state.devs[id].cfg, with the defaults of schema.js, and never writes configuration.
   connect().hops also carry pkt and pktOut = {src, dst, sport, dport} as the packet arrives and leaves, and l2:true for devices that only switch it.
   Extras beyond SPEC.md, for the other files:
     sim.now()                  current time in ms
     sim.val0(path, row, prop)  property with schema default
     sim.leases(dev)            -> [{address,'mac-address','host-name',server,status:'bound'|'waiting',seen,dyn,row}] static and dynamic
     sim.dhcpClient(dev, row)   -> {status:'bound'|'searching...'|'disabled'|'invalid', address:'ip/len', gateway, dns:[], server}
     sim.dnsServers(dev)        -> {servers:[], dynamic:[], all:[]}
     sim.vlanTable(dev, bridge) -> [{vid, tagged:[names], untagged:[names], dyn}] live VLAN membership (dyn = only from pvid)
     sim.queueRate(dev, row)    -> {up, down} bit/s;   sim.exposed(dev) -> services of dev open to the internet, ['telnet', 'dns', ..]
     sim.serverInvalid(dev,row) -> reason a DHCP server cannot work, or null
     sim.portName(dev, port)    current name of a port given by default-name (or name) */
(function (L) {
  'use strict';
  L.now = L.now || (() => Date.now()); // the game sets its own clock here

  // ---------- IP helpers ----------
  const ip = L.ip = {
    toNum(s) {
      const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(s == null ? '' : s).trim());
      if (!m) return null;
      let n = 0;
      for (let i = 1; i < 5; i++) { if (+m[i] > 255) return null; n = n * 256 + +m[i]; }
      return n;
    },
    toStr(n) { n = n >>> 0; return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.'); },
    bits(len) { return len <= 0 ? 0 : (0xFFFFFFFF << (32 - len)) >>> 0; },
    mask(len) { return ip.toStr(ip.bits(len)); },
    cidr(s) {
      const p = String(s == null ? '' : s).trim().split('/');
      const n = ip.toNum(p[0]);
      if (n === null || p.length > 2 || (p.length === 2 && !/^\d{1,2}$/.test(p[1]))) return null;
      const len = p.length === 2 ? +p[1] : 32;
      if (len > 32) return null;
      const b = ip.bits(len), net = (n & b) >>> 0;
      return { ip: p[0], n, len, net, bcast: (net | ~b) >>> 0 };
    },
    inNet(a, c) {
      const n = typeof a === 'number' ? a : ip.toNum(a), k = typeof c === 'string' ? ip.cidr(c) : c;
      return n !== null && !!k && n >= k.net && n <= k.bcast;
    },
    isPrivate(a) { return PRIV.some(c => ip.inNet(a, c)); },
    range(s) { // "a-b" | ip | prefix -> [from, to]
      const p = String(s).trim().split('-');
      if (p.length === 2) { const a = ip.toNum(p[0]), b = ip.toNum(p[1]); return a === null || b === null || b < a ? null : [a, b]; }
      const c = ip.cidr(p[0]);
      return c ? [c.net, c.bcast] : null;
    },
    matches(a, str) {
      str = String(str == null ? '' : str).trim();
      if (!str) return true;
      const neg = str[0] === '!', n = typeof a === 'number' ? a : ip.toNum(a);
      if (n === null) return false;
      const hit = str.slice(neg ? 1 : 0).split(',').some(x => { const r = ip.range(x); return !!r && n >= r[0] && n <= r[1]; });
      return hit !== neg;
    }
  };
  const PRIV = ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', '169.254.0.0/16', '127.0.0.0/8', '100.64.0.0/10'].map(ip.cidr);
  L.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- constants and small helpers ----------
  const PUBLIC_DNS = ['1.1.1.1', '1.0.0.1', '8.8.8.8', '8.8.4.4', '9.9.9.9'], WEB = '198.18.0.10', BOT = '198.18.0.66';
  const CAPACITY = { hq: 100, rk: 50, st: 50 };
  const SERVICES = [['ftp', 21], ['ssh', 22], ['telnet', 23], ['www', 80], ['winbox', 8291], ['api', 8728], ['api-ssl', 8729], ['www-ssl', 443, 'yes']]
    .map((s, i) => ({ '.id': '*' + (i + 1), name: s[0], port: String(s[1]), disabled: s[2] || 'no' }));
  const HOST_PORTS = { cam: [554, 80], nvr: [443, 554], pc: [], server: [443, 993], printer: [9100, 80] };
  const CAM_MBPS = { min: 3.6, span: 1.6 };

  const yes = v => v === true || v === 'yes' || v === 'true';
  const off = r => yes(r.disabled);
  const list = v => Array.isArray(v) ? v.map(String).filter(Boolean) : String(v == null ? '' : v).split(',').map(s => s.trim()).filter(Boolean);
  const hash = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
  const up = s => String(s || '').toUpperCase();
  const key = (a, b) => a + '|' + b;
  const seconds = v => { // 10s 1m 1h30m 00:30:00
    v = String(v || ''); let t = 0, m;
    if ((m = /^(\d+):(\d+):(\d+)$/.exec(v))) return +m[1] * 3600 + +m[2] * 60 + +m[3];
    if (/^\d+$/.test(v)) return +v;
    v.replace(/(\d+)([wdhms])/g, (_, n, u) => { t += n * { w: 604800, d: 86400, h: 3600, m: 60, s: 1 }[u]; });
    return t;
  };
  const rate = v => { const m = /^(\d+(?:\.\d+)?)([kMG]?)$/i.exec(String(v || '').trim()); return m ? m[1] * { '': 1, k: 1e3, m: 1e6, g: 1e9 }[m[2].toLowerCase()] : 0; };
  const vids = v => { // "10,20-22" -> Set
    const out = new Set();
    for (const p of list(v)) { const m = /^(\d+)(?:-(\d+))?$/.exec(p); if (m) for (let i = +m[1], e = Math.min(4094, +(m[2] || m[1])); i <= e; i++) out.add(i); }
    return out;
  };
  const portMatch = (str, port) => {
    const neg = str[0] === '!';
    return list(str.slice(neg ? 1 : 0)).some(p => { const m = /^(\d+)(?:-(\d+))?$/.exec(p); return !!m && port >= +m[1] && port <= +(m[2] || m[1]); }) !== neg;
  };
  const isPublicName = n => /^([a-z0-9_-]+\.)+[a-z]{2,}$/i.test(n) && !/\.(lan|local|localdomain|home|internal|arpa|test|invalid)$/i.test(n);
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const fakeKey = seed => {
    const b = [];
    for (let i = 0; i < 8; i++) { const h = hash(seed + '#' + i + '#' + seed.length); b.push(h >>> 24, (h >>> 16) & 255, (h >>> 8) & 255, h & 255); }
    let s = '';
    for (let i = 0; i < 30; i += 3) { const n = b[i] << 16 | b[i + 1] << 8 | b[i + 2]; s += B64[n >> 18 & 63] + B64[n >> 12 & 63] + B64[n >> 6 & 63] + B64[n & 63]; }
    const n = b[30] << 16 | b[31] << 8;
    return s + B64[n >> 18 & 63] + B64[n >> 12 & 63] + B64[n >> 6 & 63] + '=';
  };
  const fakeMac = id => { const h = hash('mac' + id).toString(16).toUpperCase().padStart(8, '0'); return '02:5E:' + h.match(/../g).join(':'); };
  const snap = k => ({ src: k.src, dst: k.dst, sport: k.sport || null, dport: k.dport || null });
  const protoName = p => ({ icmp: 'ping', tcp: 'TCP', udp: 'UDP' }[p] || p);

  class Sim {
    constructor(state) {
      this.state = state || {};
      this._subs = new Set(); this._batch = 0; this._dirty = false; this.rev = 0; this.ticks = 0;
      this._hl = new Map();    // host id -> DHCP binding
      this._dc = new Map();    // dev|row id -> binding of a DHCP client on a device
      this._nw = new Map();    // dev|row id -> netwatch status
      this._ports = null; this._poeLast = null; this._poolErr = new Set();
      this._cam = new Map(); this._wgSince = new Map(); this._hits = new Map(); this._logged = new Map();
      this._clear();
      this._compute();
    }

    now() { return L.now(); }
    on(fn) { this._subs.add(fn); return () => this._subs.delete(fn); }
    batch(fn) {
      this._batch++;
      try { return fn(this); } finally { if (--this._batch === 0 && this._dirty) { this._dirty = false; this.changed(); } }
    }
    changed() {
      this._clear();
      if (this._batch) { this._power(); this._dirty = true; return; }
      if (this._busy) { this._again = true; return; }
      this._compute();
      for (const fn of [...this._subs]) { try { fn(this); } catch (e) { if (typeof console !== 'undefined') console.error(e); } }
    }

    // Caches: _l2 depends on cabling, bridges and interfaces only; _c also depends on addresses.
    _clear() { this.rev++; this._l2 = new Map(); this._c = new Map(); this._wgBusy = new Set(); this._taint = false; this._tidy(); }
    _tidy() {
      const s = this.state;
      s.devs = s.devs || {}; s.hosts = s.hosts || {}; s.links = s.links || []; s.isp = s.isp || {};
      for (const d in s.devs) { const x = s.devs[d]; x.cfg = x.cfg || {}; x.leases = x.leases || []; x.log = x.log || []; }
    }
    _memo(store, k, fn) { if (store.has(k)) return store.get(k); const v = fn(); store.set(k, v); return v; }

    _compute() {
      this._busy = true;
      try {
        for (let round = 0; round < 3; round++) {
          this._again = false;
          this._power();
          this._deviceClients();
          this._hostLeases();
          this._c = new Map();
          this._events();
          this._watchAll();
          if (!this._again) break;
        }
      } finally { this._busy = false; }
    }

    // ---------- raw config ----------
    _rows(dev, path) {
      const d = this.state.devs[dev], t = d && d.cfg[path];
      return Array.isArray(t) ? t.filter(r => r && typeof r === 'object') : [];
    }
    _single(dev, path) { const d = this.state.devs[dev], t = d && d.cfg[path]; return (Array.isArray(t) ? t[0] : t) || {}; }
    val0(path, row, prop) {
      const v = row ? row[prop] : undefined;
      if (v !== undefined && v !== null) return String(v);
      const p = L.SCHEMA && L.SCHEMA[path] && L.SCHEMA[path].props[prop];
      return p && p.def !== undefined ? p.def : '';
    }
    _name(id) { const h = this.state.hosts[id]; return h ? (h.label || id) : id === 'isp' ? 'the internet provider' : id; }

    // ---------- cables, power ----------
    _links() {
      return this._memo(this._l2, 'links', () => {
        const m = new Map();
        for (const l of this.state.links) { if (!Array.isArray(l) || l.length < 4) continue; m.set(key(l[0], l[1]), { node: l[2], port: l[3] }); m.set(key(l[2], l[3]), { node: l[0], port: l[1] }); }
        return m;
      });
    }
    _eth(dev) { // ports of a device: by default-name and by name
      return this._memo(this._l2, 'eth|' + dev, () => {
        const def = new Map(), name = new Map();
        for (const r of this._rows(dev, 'interface/ethernet')) { const d = r['default-name'] || r.name; def.set(d, r); name.set(r.name || d, d); }
        return { def, name };
      });
    }
    _def(dev, port) { const e = this._eth(dev); return e.def.has(port) ? port : e.name.get(port) || port; }
    portName(dev, port) { const r = this._eth(dev).def.get(this._def(dev, port)); return r ? r.name || r['default-name'] : port; }
    peerOf(node, port) {
      if (this.state.devs[node]) port = this._def(node, port);
      else if (this.state.hosts[node] && !port) port = 'nic';
      return this._links().get(key(node, port)) || null;
    }
    _portOn(node, port) {
      const s = this.state;
      if (s.devs[node]) { const r = this._eth(node).def.get(this._def(node, port)); return !!r && !off(r); }
      if (s.hosts[node]) return !s.hosts[node].unplugged && this._powered(node);
      return node === 'isp' && !!s.isp[port] && !s.isp[port].down;
    }
    linkUp(node, port) {
      const p = this.peerOf(node, port);
      return !!p && this._portOn(node, port) && this._portOn(p.node, p.port);
    }
    _powered(id) {
      const h = this.state.hosts[id];
      if (!h || h.off) return false;
      if (!h.poe) return true;
      if (h.unplugged || h.shorted) return false;
      const p = this.peerOf(id, 'nic');
      if (!p || !this.state.devs[p.node]) return false;
      const r = this._eth(p.node).def.get(p.port);
      return !!r && r['poe-out'] !== undefined && r['poe-out'] !== 'off';
    }
    _power() { // a frozen device starts fresh once it has lost power
      for (const id in this.state.hosts) { const h = this.state.hosts[id]; if (h.frozen && h.poe && !this._powered(id)) h.frozen = false; }
    }
    poe(dev, port) {
      const none = status => ({ status, volts: 0, amps: 0, watts: 0 });
      if (!this.state.devs[dev]) return none('disabled');
      const def = this._def(dev, port), r = this._eth(dev).def.get(def);
      if (!r || r['poe-out'] === undefined || r['poe-out'] === 'off') return Object.assign(none('disabled'), { supported: !!r && r['poe-out'] !== undefined });
      const p = this.peerOf(dev, def), h = p && this.state.hosts[p.node];
      if (h && h.poe && h.shorted && !h.unplugged) return none('short-circuit');
      if (!h || !h.poe || h.unplugged) return none(r['poe-out'] === 'forced-on' ? 'powered-on' : 'waiting-for-load');
      const watts = 4 + hash(p.node) % 30 / 10, volts = 53 + hash(dev) % 8 / 10;
      return { status: 'powered-on', volts: +volts.toFixed(1), amps: +(watts / volts).toFixed(3), watts: +watts.toFixed(1) };
    }
    powerCycle(dev, port) {
      const def = this._def(dev, port), name = this.portName(dev, def), before = this.poe(dev, def);
      if (before.status !== 'powered-on') return { ok: false, reason: `${name} does not deliver power now (${before.status}).` };
      const p = this.peerOf(dev, def), h = p && this.state.hosts[p.node];
      this.log(dev, 'poe-out,warning', `${name} detected poe-out status: power_reset`);
      if (this.linkUp(dev, def)) { this.log(dev, 'interface,info', `${name} link down`); this.log(dev, 'poe-out,info', `${name} detected poe-out status: powered_on`); this.log(dev, 'interface,info', `${name} link up (speed 1G, full duplex)`); }
      if (h) { h.frozen = false; this._cam.delete(p.node); }
      this.changed();
      return { ok: true };
    }

    // ---------- interfaces and bridges ----------
    _m(dev) {
      return this._memo(this._l2, 'm|' + dev, () => {
        const m = { ifs: new Map(), bridges: new Map(), vlansOn: new Map(), lists: new Map() }, d = this.state.devs[dev] || { cfg: {} };
        const add = o => { if (o.name && !m.ifs.has(o.name)) m.ifs.set(o.name, o); };
        const base = /^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(up(d.mac)) ? up(d.mac) : fakeMac(dev);
        this._rows(dev, 'interface/ethernet').forEach((r, i) => {
          const def = r['default-name'] || r.name, mac = base.slice(0, 15) + ((parseInt(base.slice(15), 16) + i) & 255).toString(16).toUpperCase().padStart(2, '0');
          add({ name: r.name || def, type: 'ether', def, row: r, disabled: off(r), mac: up(r['mac-address']) || mac, path: 'interface/ethernet' });
        });
        const simple = (path, type) => { for (const r of this._rows(dev, path)) add({ name: r.name, type, row: r, disabled: off(r), mac: base, path }); };
        simple('interface/bridge', 'bridge'); simple('interface/vlan', 'vlan'); simple('interface/wireguard', 'wg');
        for (const [name, i] of m.ifs) {
          if (i.type === 'bridge') {
            const g = p => this.val0('interface/bridge', i.row, p);
            m.bridges.set(name, { name, filtering: yes(g('vlan-filtering')), pvid: +g('pvid') || 1, ft: g('frame-types'), ingress: yes(g('ingress-filtering')), ports: new Map(), tagged: new Map(), untagged: new Map() });
          } else if (i.type === 'vlan') {
            i.vid = +i.row['vlan-id'] || 0; i.parent = i.row.interface;
            if (!m.vlansOn.has(i.parent)) m.vlansOn.set(i.parent, []);
            m.vlansOn.get(i.parent).push(i);
          }
        }
        for (const r of this._rows(dev, 'interface/bridge/port')) {
          const b = m.bridges.get(r.bridge), i = m.ifs.get(r.interface);
          if (off(r) || !b || !i || i.type === 'wg' || i.name === b.name || i.slave) continue;
          i.slave = true; i.master = b.name;
          const g = p => this.val0('interface/bridge/port', r, p);
          b.ports.set(i.name, { name: i.name, pvid: +g('pvid') || 1, ft: g('frame-types'), ingress: yes(g('ingress-filtering')), row: r });
        }
        for (const r of this._rows(dev, 'interface/bridge/vlan')) {
          const b = m.bridges.get(r.bridge);
          if (off(r) || !b) continue;
          for (const v of vids(r['vlan-ids'])) for (const side of ['tagged', 'untagged']) {
            if (!b[side].has(v)) b[side].set(v, new Set());
            for (const n of list(r[side])) b[side].get(v).add(n);
          }
        }
        for (const r of this._rows(dev, 'interface/list/member')) { if (off(r)) continue; if (!m.lists.has(r.list)) m.lists.set(r.list, new Set()); m.lists.get(r.list).add(r.interface); }
        for (const b of m.bridges.values()) { const first = [...b.ports.keys()].map(n => m.ifs.get(n)).find(i => i.type === 'ether'); if (first) m.ifs.get(b.name).mac = first.mac; }
        for (const i of m.ifs.values()) if (i.type === 'vlan') { let q = i, n = 0; while (q && q.type === 'vlan' && n++ < 8) q = m.ifs.get(q.parent); if (q) i.mac = q.mac; }
        return m;
      });
    }
    _running(dev, name, depth) {
      depth = depth || 0;
      const run = () => {
        const m = this._m(dev), i = m.ifs.get(name);
        if (!i || i.disabled || depth > 8) return false;
        if (i.type === 'ether') return this.linkUp(dev, i.def);
        if (i.type === 'vlan') return this._running(dev, i.parent, depth + 1);
        if (i.type === 'bridge') { const p = [...m.bridges.get(name).ports.keys()]; return !p.length || p.some(x => this._running(dev, x, depth + 1)); }
        return true;
      };
      return depth ? run() : this._memo(this._l2, 'run|' + dev + '|' + name, run);
    }
    _member(b, name, v) { // how a port (or the bridge itself) takes part in a VLAN: 'tagged', 'untagged' or null
      const u = b.untagged.get(v), t = b.tagged.get(v), p = name === b.name ? b : b.ports.get(name);
      if (u && u.has(name)) return 'untagged';
      if (t && t.has(name)) return 'tagged';
      return p && p.pvid === v && p.ft !== 'admit-only-vlan-tagged' ? 'untagged' : null;
    }
    vlanTable(dev, bridge) {
      const b = this._m(dev).bridges.get(bridge);
      if (!b) return [];
      const all = new Set([...b.tagged.keys(), ...b.untagged.keys(), b.pvid]);
      for (const p of b.ports.values()) all.add(p.pvid);
      return [...all].sort((x, y) => x - y).map(vid => {
        const o = { vid, tagged: [], untagged: [], dyn: !b.tagged.has(vid) };
        for (const n of [b.name, ...b.ports.keys()]) { const k = this._member(b, n, vid); if (k) o[k].push(n); }
        return o;
      });
    }

    // ---------- layer 2: where does a broadcast sent from this interface arrive? ----------
    // Result: ends = Map "node|iface" -> last path item (linked by .p), drops = why frames were refused.
    _flood(node, iface) {
      return this._memo(this._l2, 'f|' + node + '|' + iface, () => {
        const ends = new Map(), drops = [], seen = new Set(), q = [{ op: 'tx', node, iface, tags: [], p: null }], s = this.state;
        const push = o => { const k = [o.op, o.node, o.iface, o.from || '', o.tags.join('.')].join('|'); if (!seen.has(k) && o.tags.length < 4) { seen.add(k); q.push(o); } };
        const hop = (n, i, d, p, vid) => ({ node: n, iface: i, d, p, vid });
        for (let h = 0; h < q.length && h < 5000; h++) {
          const o = q[h], dev = !!s.devs[o.node];
          if (!dev) { // computer, camera or the provider: one plain untagged port
            const port = s.hosts[o.node] ? 'nic' : o.iface;
            if (o.op === 'rx') {
              if (!o.tags.length) { const k = key(o.node, port); if (!ends.has(k)) ends.set(k, hop(o.node, port, 'rx', o.p)); }
              else drops.push({ node: o.node, iface: port, vid: o.tags[0], text: `${this._name(o.node)} gets the frame with a VLAN ${o.tags[0]} tag, which it does not understand. Its port should be untagged.` });
              continue;
            }
            const peer = this.peerOf(o.node, port);
            if (peer && this.linkUp(o.node, port)) push({ op: 'rx', node: peer.node, iface: s.devs[peer.node] ? this.portName(peer.node, peer.port) : peer.port, tags: o.tags, p: hop(o.node, port, 'tx', o.p) });
            continue;
          }
          const m = this._m(o.node), i = m.ifs.get(o.iface);
          if (!i || i.disabled) continue;
          if (o.op === 'tx') {
            if (i.type === 'ether') {
              const peer = this.peerOf(o.node, i.def);
              if (peer && this.linkUp(o.node, i.def)) push({ op: 'rx', node: peer.node, iface: s.devs[peer.node] ? this.portName(peer.node, peer.port) : peer.port, tags: o.tags, p: hop(o.node, i.name, 'tx', o.p, o.vid) });
            } else if (i.type === 'vlan') push({ op: 'tx', node: o.node, iface: i.parent, tags: [i.vid, ...o.tags], p: hop(o.node, i.name, 'tx', o.p) });
            else if (i.type === 'bridge') push({ op: 'br', node: o.node, iface: i.name, from: i.name, tags: o.tags, p: hop(o.node, i.name, 'tx', o.p) });
          } else if (o.op === 'rx' || o.op === 'up') {
            if (o.op === 'rx' && i.slave) { push({ op: 'br', node: o.node, iface: i.master, from: i.name, tags: o.tags, p: hop(o.node, i.name, 'rx', o.p) }); continue; }
            const here = hop(o.node, i.name, 'rx', o.p);
            if (!o.tags.length) { const k = key(o.node, i.name); if (!ends.has(k)) ends.set(k, here); continue; }
            let taken = false;
            for (const v of m.vlansOn.get(i.name) || []) if (v.vid === o.tags[0] && !v.disabled) { taken = true; push({ op: 'rx', node: o.node, iface: v.name, tags: o.tags.slice(1), p: here }); }
            if (!taken) drops.push({ node: o.node, iface: i.name, vid: o.tags[0], text: `${o.node} has no enabled VLAN interface with vlan-id ${o.tags[0]} on ${i.name}.` });
          } else { // inside a bridge
            const b = m.bridges.get(i.name), cpu = o.from === b.name;
            if (!b.filtering) {
              for (const n of b.ports.keys()) if (n !== o.from) push({ op: 'tx', node: o.node, iface: n, tags: o.tags, p: o.p });
              if (!cpu) push({ op: 'up', node: o.node, iface: b.name, tags: o.tags, p: o.p });
              continue;
            }
            const pt = cpu ? b : b.ports.get(o.from), tagged = o.tags.length > 0, vid = tagged ? o.tags[0] : pt.pvid, rest = tagged ? o.tags.slice(1) : [];
            const no = text => drops.push({ node: o.node, iface: o.from, vid, text });
            if (tagged && pt.ft === 'admit-only-untagged-and-priority-tagged') { no(`${o.node} refuses tagged frames on ${o.from} (frame-types).`); continue; }
            if (!tagged && pt.ft === 'admit-only-vlan-tagged') { no(`${o.node} refuses untagged frames on ${o.from} (frame-types=admit-only-vlan-tagged).`); continue; }
            if (pt.ingress && !this._member(b, o.from, vid)) { no(`${o.node} drops VLAN ${vid} on ${o.from}: ${o.from} is not a member of VLAN ${vid} in the bridge VLAN table.`); continue; }
            let out = 0;
            for (const n of b.ports.keys()) {
              const k = n !== o.from && this._member(b, n, vid);
              if (k) { out++; push({ op: 'tx', node: o.node, iface: n, tags: k === 'tagged' ? [vid, ...rest] : rest, p: o.p, vid }); }
            }
            const k = !cpu && this._member(b, b.name, vid);
            if (k) { out++; push({ op: 'up', node: o.node, iface: b.name, tags: k === 'tagged' ? [vid, ...rest] : rest, p: o.p }); }
            else if (!cpu && (m.vlansOn.get(b.name) || []).some(v => v.vid === vid)) no(`On ${o.node}, VLAN ${vid} does not reach the router itself: ${b.name} is not a tagged member of VLAN ${vid} in the bridge VLAN table.`);
            if (!out) no(`On ${o.node}, no other port is a member of VLAN ${vid}.`);
          }
        }
        return { ends, drops };
      });
    }
    _path(item) { const a = []; for (let x = item; x; x = x.p) a.push(x); return a.reverse(); }
    _joined(n1, i1, n2, i2) { return this._flood(n1, i1).ends.has(key(n2, i2)) && this._flood(n2, i2).ends.has(key(n1, i1)); }

    // ---------- addresses ----------
    _hostIp(id) {
      const h = this.state.hosts[id];
      if (h.mode !== 'dhcp') return { ip: h.ip || '', len: h.len ? +h.len : 24, gw: h.gw || '', dns: list(h.dns), addressSource: h.ip ? 'static' : 'none', dhcpServer: null };
      const b = this._hl.get(id);
      if (b) return { ip: b.ip, len: b.len, gw: b.gw, dns: b.dns, addressSource: 'dhcp', dhcpServer: { dev: b.dev, server: b.server } };
      const n = hash(h.mac || id);
      return { ip: `169.254.${1 + n % 254}.${1 + (n >>> 8) % 254}`, len: 16, gw: '', dns: [], addressSource: 'none', dhcpServer: null };
    }
    _alive(id) { const h = this.state.hosts[id]; return !!h && !h.frozen && this._powered(id) && this.linkUp(id, 'nic'); }
    host(id) {
      const h = this.state.hosts[id];
      if (!h) return null;
      return this._memo(this._c, 'h|' + id, () => Object.assign({}, h, { powered: this._powered(id), link: this.linkUp(id, 'nic'), up: this._alive(id) }, this._hostIp(id)));
    }
    addrs(dev) {
      return this._memo(this._c, 'a|' + dev, () => {
        const m = this._m(dev), out = [];
        const add = (address, iface, dyn, row, dis) => {
          const c = ip.cidr(address), i = m.ifs.get(iface), on = i && i.slave ? i.master : iface, e = m.ifs.get(on);
          out.push({ address, ip: c ? c.ip : '', len: c ? c.len : 0, network: c ? ip.toStr(c.net) : '', interface: iface, on, dyn, invalid: !c || !i, disabled: dis, row, c, usable: !!c && !!e && !dis && !e.disabled && !i.disabled });
        };
        for (const r of this._rows(dev, 'ip/address')) add(String(r.address || ''), r.interface, false, r, off(r));
        for (const r of this._rows(dev, 'ip/dhcp-client')) { const b = this._bound(dev, r); if (b) add(b.address, r.interface, true, r, false); }
        return out;
      });
    }
    _local(dev) { // ip -> address entry, for addresses the device answers on
      return this._memo(this._c, 'loc|' + dev, () => { const m = new Map(); for (const a of this.addrs(dev)) if (a.usable && !m.has(a.ip)) m.set(a.ip, a); return m; });
    }
    _addrOn(dev, iface, near) { // the address a device uses on an interface; prefers the one in the same network as `near`
      const l = this.addrs(dev).filter(a => a.usable && a.on === iface);
      return (near && l.find(a => ip.inNet(near, a.c))) || l[0] || null;
    }

    // ---------- routes ----------
    routes(dev) {
      return this._memo(this._c, 'r|' + dev, () => {
        const m = this._m(dev), out = [], conn = [];
        for (const a of this.addrs(dev)) {
          if (a.invalid || a.disabled) continue;
          const r = { dst: a.network + '/' + a.len, gateway: a.on, distance: 0, active: false, connected: true, dhcp: false, dyn: true, disabled: false, iface: a.on, row: null, c: a.c, ok: a.usable && this._running(dev, a.on) };
          if (out.some(x => x.dst === r.dst && x.iface === r.iface)) continue;
          out.push(r); if (r.ok) conn.push(r);
        }
        conn.sort((x, y) => y.c.len - x.c.len);
        const local = this._local(dev);
        const add = (dst, gw, distance, dhcp, row, check) => {
          const c = ip.cidr(dst), r = { dst: c ? ip.toStr(c.net) + '/' + c.len : String(dst), gateway: gw, distance: +distance || 1, active: false, connected: false, dhcp, dyn: dhcp, disabled: !!row && !dhcp && off(row), iface: null, via: null, row: dhcp ? null : row, c, ok: false };
          const [g, forced] = String(gw).split('%');
          if (ip.toNum(g) !== null) {
            const via = conn.find(x => ip.inNet(g, x.c) && (!forced || x.iface === forced));
            r.via = g; r.iface = via ? via.iface : null; r.ok = !!via && !local.has(g);
            if (r.ok && (check === 'ping' || check === 'arp')) { const i = m.ifs.get(r.iface); if (i && i.type !== 'wg' && !this._arp(dev, r.iface, g).node) r.ok = false; }
          } else { const i = m.ifs.get(gw); r.iface = i ? (i.slave ? i.master : i.name) : null; r.ok = !!i && this._running(dev, r.iface); }
          r.ok = r.ok && !!c && !r.disabled;
          out.push(r);
        };
        for (const r of this._rows(dev, 'ip/dhcp-client')) { const b = this._bound(dev, r); if (b && b.gateway && yes(this.val0('ip/dhcp-client', r, 'add-default-route'))) add('0.0.0.0/0', b.gateway, this.val0('ip/dhcp-client', r, 'default-route-distance'), true, r); }
        for (const r of this._rows(dev, 'ip/route')) add(this.val0('ip/route', r, 'dst-address') || '0.0.0.0/0', this.val0('ip/route', r, 'gateway'), this.val0('ip/route', r, 'distance'), false, r, this.val0('ip/route', r, 'check-gateway'));
        const best = new Map();
        for (const r of out) if (r.ok && (!best.has(r.dst) || r.distance < best.get(r.dst))) best.set(r.dst, r.distance);
        for (const r of out) r.active = r.ok && r.distance === best.get(r.dst);
        return out;
      });
    }
    _lookup(dev, dst) {
      const t = this._memo(this._c, 'rt|' + dev, () => this.routes(dev).filter(r => r.active).sort((a, b) => b.c.len - a.c.len || a.distance - b.distance));
      const n = ip.toNum(dst);
      return t.find(r => n >= r.c.net && n <= r.c.bcast) || null;
    }

    // ---------- ARP: who has this address in the broadcast domain of an interface ----------
    _owns(node, iface, addr) {
      const s = this.state;
      if (s.hosts[node]) return this._alive(node) && this._hostIp(node).ip === addr;
      if (s.devs[node]) return this._local(node).has(addr) && this.addrs(node).some(x => x.usable && x.ip === addr && x.on === iface);
      return node === 'isp' && !!s.isp[iface] && s.isp[iface].address === addr;
    }
    _arp(node, iface, addr) {
      return this._memo(this._c, 'arp|' + node + '|' + iface + '|' + addr, () => {
        const f = this._flood(node, iface), found = [];
        for (const item of f.ends.values()) if (!(item.node === node && item.iface === iface) && this._owns(item.node, item.iface, addr)) found.push({ item, back: this._flood(item.node, item.iface).ends.has(key(node, iface)) });
        const hit = found.find(x => x.back);
        return hit ? { node: hit.item.node, iface: hit.item.iface, item: hit.item, others: found.filter(x => x.item.node !== hit.item.node).map(x => x.item.node) } : { node: null, half: found[0] ? found[0].item : null };
      });
    }
    _ownerOf(addr) { // any node configured with this address, reachable or not
      for (const id in this.state.hosts) if (this._hostIp(id).ip === addr) return id;
      for (const d in this.state.devs) if (this.addrs(d).some(a => a.ip === addr)) return d;
      if (PUBLIC_DNS.includes(addr) || addr === WEB || addr === BOT) return 'isp';
      for (const p in this.state.isp) if (this.state.isp[p].address === addr) return 'isp';
      return null;
    }
    _whyNoArp(node, iface, addr, half) {
      const s = this.state, who = this._name(node), ask = `${who} asks "who has ${addr}?" on ${iface}, but gets no answer.`, id = this._ownerOf(addr);
      if (!id || id === 'isp' || id === node) return `${ask} No running device in that network has this address.`;
      const n = this._name(id), h = s.hosts[id], dev = !!s.devs[node], m = dev && this._m(node).ifs.get(iface);
      if (h) {
        const p = this.peerOf(id, 'nic'), at = p && s.devs[p.node] ? `${this.portName(p.node, p.port)} on ${p.node}` : null;
        if (h.unplugged || !p) return `${ask} The cable of ${n} is unplugged.`;
        if (!this._powered(id)) return `${ask} ${n} has no power${h.poe && at ? `: the PoE status of ${at} is "${this.poe(p.node, p.port).status}"` : ''}.`;
        if (!this.linkUp(id, 'nic')) return `${ask} The link of ${n} is down${at ? `: port ${at} is disabled` : ''}.`;
        if (h.frozen) return `${ask} ${n} has power and link, but it has hung and does not respond.`;
      }
      if (dev && !this._running(node, iface)) return `${ask} The interface ${iface} on ${who} is not running.`;
      const mine = this._flood(node, iface), a = !h && this.addrs(id).find(x => x.ip === addr), theirs = h ? this._flood(id, 'nic') : a && a.on ? this._flood(id, a.on) : null;
      const want = m && m.type === 'vlan' ? m.vid : null;
      if (h) {
        const p = this.peerOf(id, 'nic'), pm = s.devs[p.node] && this._m(p.node), pn = pm && this.portName(p.node, p.port), pi = pm && pm.ifs.get(pn), b = pi && pi.slave && pm.bridges.get(pi.master);
        if (pm && !b && p.node !== node) return `${ask} Port ${pn} on ${p.node}, where ${n} is connected, is not in a bridge.`;
        if (b && b.filtering) { const pv = b.ports.get(pn).pvid; if (want && pv !== want) return `${ask} ${n} is connected to ${pn} on ${p.node}, and that port puts it into VLAN ${pv}, not VLAN ${want}.`; }
      }
      if (half) return `${ask} The question reaches ${n}, but the answer does not come back: ${((theirs && theirs.drops[0]) || { text: 'the way back is blocked in layer 2.' }).text}`;
      const d = mine.drops.find(x => !want || x.vid === want) || (theirs && theirs.drops[0]);
      return `${ask} ${n} is running, but not in the same layer 2 network.${d ? ' ' + d.text : ''}`;
    }

    // ---------- DHCP ----------
    serverInvalid(dev, row) {
      const i = this._m(dev).ifs.get(row.interface);
      if (!i) return `interface ${row.interface || ''} does not exist`;
      if (i.slave) return `${i.name} is a port of ${i.master}; the server must run on ${i.master}`;
      if (!this.addrs(dev).some(a => a.usable && a.on === i.name)) return `no IP address on ${i.name}`;
      return null;
    }
    _servers() { // "dev|iface" -> DHCP server listening there
      return this._memo(this._c, 'dhcps', () => {
        const m = new Map();
        for (const d in this.state.devs) for (const r of this._rows(d, 'ip/dhcp-server')) {
          if (off(r) || this.serverInvalid(d, r) || !this._running(d, r.interface)) continue;
          const k = key(d, r.interface);
          if (!m.has(k)) m.set(k, { dev: d, row: r });
        }
        return m;
      });
    }
    _offers(node, iface) { // servers that hear this client and that it can hear, nearest first
      const out = [], servers = this._servers();
      for (const [k, item] of this._flood(node, iface).ends) {
        if (item.node === node || !this._flood(item.node, item.iface).ends.has(key(node, iface))) continue;
        if (item.node === 'isp') { const p = this.state.isp[item.iface]; if (p && p.dhcp) out.push({ isp: item.iface }); } else if (servers.has(k)) out.push(servers.get(k));
      }
      return out;
    }
    _lease(offer, mac, hostname, near, taken) { // a DHCP server answers one client
      const { dev, row } = offer, d = this.state.devs[dev], server = row.name || '';
      mac = up(mac);
      const statics = this._rows(dev, 'ip/dhcp-server/lease').filter(l => !off(l) && ['all', '', server].includes(this.val0('ip/dhcp-server/lease', l, 'server')));
      const fixed = statics.find(l => up(l['mac-address']) === mac), old = d.leases.find(l => up(l['mac-address']) === mac && l.server === server);
      const drop = () => { d.leases = d.leases.filter(l => l !== old); };
      let addr = fixed && ip.toNum(fixed.address) !== null ? fixed.address : null, error = null;
      if (addr) { if (taken.has(addr) && taken.get(addr) !== mac) { addr = null; error = `address ${fixed.address} is in use`; } drop(); }
      else {
        const poolName = this.val0('ip/dhcp-server', row, 'address-pool'), pool = this._rows(dev, 'ip/pool').find(p => p.name === poolName);
        const ranges = pool ? list(pool.ranges).map(ip.range).filter(Boolean) : [];
        const reserved = new Set(statics.filter(l => l !== fixed && l.address).map(l => l.address));
        for (const l of d.leases) if (up(l['mac-address']) !== mac) reserved.add(l.address);
        const free = a => !reserved.has(a) && !near.has(a) && (!taken.has(a) || taken.get(a) === mac);
        if (old && free(old.address) && ranges.some(r => { const n = ip.toNum(old.address); return n >= r[0] && n <= r[1]; })) addr = old.address;
        for (let i = ranges.length - 1; i >= 0 && !addr; i--) for (let n = ranges[i][1], c = 0; n >= ranges[i][0] && c < 70000; n--, c++) { const a = ip.toStr(n); if (free(a)) { addr = a; break; } }
        if (!addr) { error = pool ? `failed to give out IP address: pool <${poolName}> is empty` : poolName === 'static-only' ? 'no static lease for this client' : `pool ${poolName} does not exist`; drop(); }
        else if (old) { old.address = addr; old['host-name'] = hostname; old.seen = this.now(); }
        else d.leases.push({ address: addr, 'mac-address': mac, 'host-name': hostname, server, seen: this.now() });
      }
      if (!addr) return { error, dev, server };
      taken.set(addr, mac);
      const net = this._rows(dev, 'ip/dhcp-server/network').map(r => ({ r, c: ip.cidr(r.address) })).filter(x => x.c && ip.inNet(addr, x.c)).sort((a, b) => b.c.len - a.c.len)[0];
      const own = this.addrs(dev).find(a => a.usable && a.on === row.interface && ip.inNet(addr, a.c)) || this._addrOn(dev, row.interface);
      const dns = net ? list(net.r['dns-server']) : [];
      return { ip: addr, len: net ? net.c.len : own ? own.len : 24, gw: net ? list(net.r.gateway)[0] || '' : '', dns: net && !dns.length ? this.dnsServers(dev).all : dns, dev, server };
    }
    _bound(dev, row) { const b = this._dc.get(key(dev, row['.id'])); return b && b.iface === row.interface && !off(row) ? b : null; }
    _deviceClients() {
      const old = this._dc, next = new Map(); this._dc = next; this._c = new Map();
      for (const pass of [0, 1]) for (const d in this.state.devs) for (const r of this._rows(d, 'ip/dhcp-client')) {
        const k = key(d, r['.id']), i = this._m(d).ifs.get(r.interface);
        if (next.has(k) || off(r) || !i || i.slave || !this._running(d, i.name)) continue;
        const o = this._offers(d, i.name)[0];
        if (!o || (o.isp === undefined) !== !!pass) continue;
        if (o.isp !== undefined) { const p = this.state.isp[o.isp]; next.set(k, { iface: r.interface, address: p.dhcp + '/' + (p.len || 24), gateway: p.address, dns: ['1.1.1.1', '8.8.8.8'], server: p.address }); }
        else { const l = this._lease(o, i.mac, d, new Set(this._local(o.dev).keys()), new Map()); if (l.ip) next.set(k, { iface: r.interface, address: l.ip + '/' + l.len, gateway: l.gw, dns: l.dns, server: (this._addrOn(l.dev, o.row.interface) || {}).ip || '' }); }
        this._c = new Map();
      }
      const dev = k => k.split('|')[0];
      for (const [k, b] of next) if ((old.get(k) || {}).address !== b.address) this.log(dev(k), 'dhcp,info', `dhcp-client on ${b.iface} got IP address ${b.address.split('/')[0]}`);
      for (const [k, b] of old) if (!next.has(k)) this.log(dev(k), 'dhcp,info', `dhcp-client on ${b.iface} lost IP address ${b.address.split('/')[0]} - lease stopped locally`);
      this._c = new Map();
    }
    dhcpClient(dev, row) {
      const i = this._m(dev).ifs.get(row.interface), none = { address: '', gateway: '', dns: [], server: '' };
      if (off(row)) return Object.assign({ status: 'disabled' }, none);
      if (!i || i.slave) return Object.assign({ status: 'invalid' }, none);
      const b = this._bound(dev, row);
      return b ? { status: 'bound', address: b.address, gateway: b.gateway, dns: b.dns, server: b.server } : Object.assign({ status: 'searching...' }, none);
    }
    _hostLeases() {
      const old = this._hl, next = new Map(), s = this.state, taken = new Map(), errs = new Set();
      for (const d in s.devs) { // forget leases of deleted servers and expired ones
        const names = new Map(this._rows(d, 'ip/dhcp-server').map(r => [r.name, seconds(this.val0('ip/dhcp-server', r, 'lease-time')) || 1800]));
        s.devs[d].leases = s.devs[d].leases.filter(l => l && names.has(l.server) && (!l.seen || this.now() - l.seen < names.get(l.server) * 1000));
        for (const a of this.addrs(d)) if (a.usable) taken.set(a.ip, d);
      }
      for (const id in s.hosts) {
        const h = s.hosts[id];
        if (h.mode !== 'dhcp' || !this._alive(id)) continue;
        const prev = old.get(id), was = o => prev && o.dev === prev.dev && o.row.name === prev.server ? 1 : 0;
        const offers = this._offers(id, 'nic').filter(o => !o.isp).sort((a, b) => was(b) - was(a));
        const near = new Set(); // fixed addresses already used in this network are never handed out
        if (offers.length) for (const e of this._flood(id, 'nic').ends.values()) { const o = s.hosts[e.node]; if (o && o.mode !== 'dhcp' && o.ip && this._alive(e.node)) near.add(o.ip); }
        for (const o of offers) {
          const l = this._lease(o, h.mac || fakeMac(id), id, near, taken);
          if (l.ip) { // a client that moved to another server of the same router gives its old lease back
            const d = s.devs[l.dev], mac = up(h.mac || fakeMac(id)); d.leases = d.leases.filter(x => up(x['mac-address']) !== mac || x.server === l.server);
            next.set(id, l); break;
          }
          const k = [l.dev, l.server, id, l.error].join('|');
          errs.add(k);
          if (!this._poolErr.has(k)) this.log(l.dev, 'dhcp,error', `${l.server}: ${l.error}`);
        }
      }
      this._poolErr = errs;
      this._hl = next;
      for (const id in s.hosts) {
        const a = old.get(id), b = next.get(id), mac = up(s.hosts[id].mac || fakeMac(id));
        if (a && b && a.ip === b.ip && a.server === b.server && a.dev === b.dev) continue;
        if (a) this.log(a.dev, 'dhcp,info', `${a.server} deassigned ${a.ip} for ${mac} ${id}`);
        if (b) this.log(b.dev, 'dhcp,info', `${b.server} assigned ${b.ip} for ${mac} ${id}`);
      }
    }
    leases(dev) {
      const d = this.state.devs[dev], out = [], live = new Map();
      if (!d) return out;
      for (const [id, b] of this._hl) if (b.dev === dev && this.state.hosts[id]) live.set(up(this.state.hosts[id].mac || fakeMac(id)), { id, b });
      for (const r of this._rows(dev, 'ip/dhcp-server/lease')) {
        const l = live.get(up(r['mac-address'])), on = !!l && !off(r) && l.b.ip === r.address;
        out.push({ address: r.address || (l ? l.b.ip : ''), 'mac-address': up(r['mac-address']), 'host-name': l ? l.id : r['host-name'] || '', server: this.val0('ip/dhcp-server/lease', r, 'server'), status: on ? 'bound' : 'waiting', seen: on ? this.now() : null, dyn: false, row: r });
      }
      for (const l of d.leases) { const x = live.get(up(l['mac-address'])), on = !!x && x.b.ip === l.address; out.push({ address: l.address, 'mac-address': up(l['mac-address']), 'host-name': l['host-name'] || '', server: l.server, status: on || !l.seen ? 'bound' : 'waiting', seen: l.seen || null, dyn: true, row: l }); }
      return out;
    }

    // ---------- firewall and NAT ----------
    _fw(dev) {
      return this._memo(this._c, 'fw|' + dev, () => {
        const m = this._m(dev), lists = new Map(), out = {};
        for (const r of this._rows(dev, 'ip/firewall/address-list')) { if (off(r)) continue; if (!lists.has(r.list)) lists.set(r.list, []); lists.get(r.list).push(r.address); }
        const neg = s => s[0] === '!' ? [true, s.slice(1).trim()] : [false, s];
        for (const table of ['filter', 'nat']) {
          const path = 'ip/firewall/' + table, chains = out[table] = new Map();
          this._rows(dev, path).forEach((r, idx) => {
            if (off(r)) return;
            const g = p => String(r[p] == null ? '' : r[p]).trim(), tests = [], act = this.val0(path, r, 'action') || 'accept';
            const rule = { row: r, idx, act, tests, table, text: `${table === 'nat' ? 'NAT' : 'Filter'} rule ${idx} "${r.comment || act + ' ' + r.chain}"` };
            for (const [p, f] of [['src-address', 'src'], ['dst-address', 'dst']]) if (g(p)) { const v = g(p); tests.push(k => ip.matches(k[f], v)); }
            for (const [p, f] of [['src-address-list', 'src'], ['dst-address-list', 'dst']]) if (g(p)) { const [n, v] = neg(g(p)), l = lists.get(v) || []; tests.push(k => l.some(a => a && ip.matches(k[f], a)) !== n); }
            if (g('protocol')) { const [n, v] = neg(g('protocol')); tests.push(k => (k.proto === v) !== n); }
            if (g('dst-port')) { const v = g('dst-port'); tests.push(k => k.proto !== 'icmp' && portMatch(v, k.dport)); }
            for (const [p, f] of [['in-interface', 'inIf'], ['out-interface', 'outIf']]) if (g(p)) { // a rule that names a deleted interface is invalid and never matches
              const [n, v] = neg(g(p)), kind = { 'all-vlan': 'vlan', 'all-ethernet': 'ether', 'all-wireguard': 'wg' }[v], type = x => (m.ifs.get(x) || {}).type;
              tests.push(m.ifs.has(v) || kind ? (k, c) => !!c[f] && (kind ? type(c[f]) === kind : c[f] === v) !== n : () => false);
            }
            for (const [p, f] of [['in-interface-list', 'inIf'], ['out-interface-list', 'outIf']]) if (g(p)) { const [n, v] = neg(g(p)), l = m.lists.get(v) || new Set(); tests.push((k, c) => !!c[f] && (v === 'all' || l.has(c[f])) !== n); }
            if (g('connection-state')) { const [n, v] = neg(g('connection-state')), l = list(v); tests.push((k, c) => l.includes(c.state) !== n); }
            if (g('connection-nat-state')) { const [n, v] = neg(g('connection-nat-state')), l = list(v); tests.push((k, c) => l.some(x => !!c.nat && !!c.nat[x]) !== n); }
            const ch = r.chain || 'forward';
            if (!chains.has(ch)) chains.set(ch, []);
            chains.get(ch).push(rule);
          });
        }
        return out;
      });
    }
    _run(dev, table, chain, k, c, ctx, depth) { // first deciding rule of a chain, or null
      if (depth > 10) return null;
      for (const r of this._fw(dev)[table].get(chain) || []) {
        if (!r.tests.every(t => t(k, c))) continue;
        ctx.rules.push({ dev, r, dir: k.reply ? 1 : 0, info: `${chain}: in:${c.inIf || '(unknown 0)'} out:${c.outIf || '(unknown 0)'}, connection-state:${c.state} proto ${k.proto.toUpperCase()}, ${k.src}${k.sport ? ':' + k.sport : ''}->${k.dst}${k.dport ? ':' + k.dport : ''}, len ${k.proto === 'icmp' ? 56 : 52}` });
        if (table === 'filter') {
          if (r.act === 'log' || r.act === 'passthrough') continue;
          if (r.act === 'return') return { back: true };
          if (r.act === 'jump') { const x = this._run(dev, table, r.row['jump-target'], k, c, ctx, depth + 1); if (x && !x.back) return x; continue; }
        }
        return r;
      }
      return null;
    }
    _filter(dev, chain, k, c, ctx, hop) {
      const r = this._run(dev, 'filter', chain, k, c, ctx, 0), ok = !r || !!r.back || r.act === 'accept' || r.act === 'fasttrack-connection';
      const inv = !ok && c.state === 'invalid' ? ` ${dev} never saw the start of this connection, so the packet counts as invalid.` : '';
      const text = r && !r.back ? `${r.text} ${ok ? (c.state === 'established' ? 'accepts it as part of a known connection.' : 'accepts it.') : r.act === 'reject' ? 'rejects it.' : 'drops it.'}${inv}` : this._fw(dev).filter.has(chain) ? `No ${chain} rule matches, so ${dev} lets it through.` : `${dev} has no ${chain} rules, so it lets it through.`;
      hop.steps.push({ ok, stage: chain === 'output' ? 'input' : chain, text });
      return ok ? null : { ok: false, at: dev, reason: `${dev}: ${text}`, error: r.act === 'reject' ? 'net unreachable' : 'timeout' };
    }

    // ---------- the packet walk ----------
    _track(ctx, dev, k) { // connection tracking for the one connection being probed
      let t = ctx.ct.get(dev); if (!t) ctx.ct.set(dev, t = []);
      const same = a => a.src === k.src && a.dst === k.dst && a.sport === k.sport && a.dport === k.dport;
      for (const e of t) { if (k.reply && same(e.r)) return { e, side: 'r', state: 'established' }; if (!k.reply && same(e.o)) return { e, side: 'o', state: 'new', old: true }; }
      if (k.reply) return { e: null, side: null, state: 'invalid' };
      const e = { o: { src: k.src, dst: k.dst, sport: k.sport, dport: k.dport }, r: { src: k.dst, dst: k.src, sport: k.dport, dport: k.sport }, nat: {} };
      t.push(e);
      return { e, side: 'o', state: 'new' };
    }
    _srcnat(ctx, dev, k, t, outIf, via, hop) {
      if (t.side === 'r') {
        if (k.src !== t.e.o.dst || k.sport !== t.e.o.dport) { hop.steps.push({ ok: true, stage: 'dstnat', text: `${dev} changes the source back from ${k.src} to ${t.e.o.dst}, because the connection was port-forwarded.` }); k.src = t.e.o.dst; k.sport = t.e.o.dport; }
        return;
      }
      if (t.side !== 'o') return;
      if (t.old && t.e.nat.srcnat) { k.src = t.e.r.dst; return; }
      const r = this._run(dev, 'nat', 'srcnat', k, { outIf, state: t.state, nat: t.e.nat }, ctx, 0);
      if (!r || !['masquerade', 'src-nat'].includes(r.act)) return;
      const own = this._addrOn(dev, outIf, via), to = r.act === 'masquerade' ? own && own.ip : (list(r.row['to-addresses'])[0] || '').split(/[-/]/)[0];
      if (!to || ip.toNum(to) === null) return;
      if (to !== k.src) hop.steps.push({ ok: true, stage: 'srcnat', text: `${r.text} changes the source address from ${k.src} to ${to}.` });
      k.src = to; t.e.r.dst = to; t.e.nat.srcnat = true;
    }
    // pkt = the packet's addresses as it arrives at a hop, pktOut = as it leaves (after NAT)
    _hop(ctx, dir, node, inIf, addr, k) { this._left(ctx, k); const h = { dir, node, in: inIf || null, out: null, ip: addr || null, steps: [], pkt: snap(k), pktOut: null }; ctx.hops.push(h); return h; }
    _left(ctx, k) { const h = ctx.hops[ctx.hops.length - 1]; if (h && !h.pktOut) h.pktOut = snap(k); }

    _walk(ctx, node, k, dir) {
      const s = this.state, fail = (hop, stage, text, error) => { hop.steps.push({ ok: false, stage, text }); return { ok: false, at: hop.node, reason: text, error: error || 'timeout' }; };
      let inIf = null;
      for (let ttl = 0; ttl < 20; ttl++) {
        const h = s.hosts[node];
        if (h) { // ---- computer or camera
          const a = this._hostIp(node), hop = this._hop(ctx, dir, node, inIf, a.ip, k), n = this._name(node);
          if (inIf) { if (k.dst === a.ip) return { ok: true, node, inIf, hop }; return fail(hop, 'route', `${n} receives a packet for ${k.dst}, but it is not a router and does not pass it on.`); }
          if (!this._powered(node)) return fail(hop, 'link', `${n} has no power.`, 'host unreachable');
          if (h.unplugged) return fail(hop, 'link', `The network cable of ${n} is unplugged.`, 'host unreachable');
          if (h.frozen) return fail(hop, 'link', `${n} has hung and does not send anything.`);
          if (!this.linkUp(node, 'nic')) { const p = this.peerOf(node, 'nic'); return fail(hop, 'link', p && s.devs[p.node] ? `${n} has no link: port ${this.portName(p.node, p.port)} on ${p.node} is disabled.` : `${n} has no link.`, 'host unreachable'); }
          if (!a.ip) return fail(hop, 'route', `${n} has no IP address.`, 'net unreachable');
          if (!k.src) hop.pkt.src = k.src = a.ip;
          if (k.dst === a.ip) return { ok: true, node, inIf: 'nic', hop };
          const net = ip.cidr(a.ip + '/' + a.len), near = ip.inNet(k.dst, net);
          if (!near && !a.gw) return fail(hop, 'route', a.addressSource === 'none' && h.mode === 'dhcp' ? `${n} got no address from DHCP (it has ${a.ip}), so it has no way out of its own network.` : `${n} has no default gateway, so it cannot reach ${k.dst}.`, 'net unreachable');
          if (!near && !ip.inNet(a.gw, net)) return fail(hop, 'route', `The gateway ${a.gw} of ${n} is not inside its own network ${a.ip}/${a.len}.`, 'net unreachable');
          hop.steps.push({ ok: true, stage: 'route', text: near ? `${k.dst} is in the same network as ${n}, so it is sent directly.` : `${k.dst} is outside the network of ${n}, so it goes to the gateway ${a.gw}.` });
          const x = this._emit(ctx, hop, node, 'nic', near ? k.dst : a.gw, k, dir);
          if (!x.ok) return x;
          node = x.node; inIf = x.inIf; continue;
        }
        if (node === 'isp') { // ---- the internet
          const hop = this._hop(ctx, dir, 'isp', inIf, inIf && s.isp[inIf] ? s.isp[inIf].address : null, k);
          ctx.ms += 4 + hash(k.dst) % 30 / 10;
          if (inIf) {
            if (PUBLIC_DNS.includes(k.dst) || k.dst === WEB || k.dst === BOT || Object.values(s.isp).some(p => p.address === k.dst)) { hop.steps.push({ ok: true, stage: 'route', text: `The internet provider delivers it to ${k.dst}.` }); return { ok: true, node, inIf, hop }; }
          } else if (!k.src) hop.pkt.src = k.src = BOT;
          if (ip.isPrivate(k.dst)) { // answered on the internet itself: no way back; sent by a site router: that router lacks a route
            const p = inIf && this.peerOf('isp', inIf), who = p && s.devs[p.node] ? p.node : null;
            return fail(hop, 'route', !inIf && k.reply ? `The answer goes to ${k.dst}, a private address, and the internet has no way back to it. Source NAT (masquerade) is missing on the way out.`
              : `The internet provider drops it: ${k.dst} is a private address that does not exist on the internet.${who ? ` ${who} sent it there because it has no better route to ${k.dst}.` : ''}`, 'net unreachable');
          }
          if (inIf && ip.isPrivate(k.src)) return fail(hop, 'route', `The internet provider drops it: the source ${k.src} is a private address. Source NAT (masquerade) is missing.`);
          const port = Object.keys(s.isp).find(p => ip.inNet(k.dst, ip.cidr(s.isp[p].address + '/' + (s.isp[p].len || 24))));
          if (!port) return fail(hop, 'route', `Nothing on the internet answers at ${k.dst}.`);
          hop.steps.push({ ok: true, stage: 'route', text: `The internet provider sends it to the line of site ${port.toUpperCase()}.` });
          const x = this._emit(ctx, hop, 'isp', port, k.dst, k, dir);
          if (!x.ok) return x;
          node = x.node; inIf = x.inIf; continue;
        }
        if (!s.devs[node]) return { ok: false, at: node, reason: `There is no device called ${node}.`, error: 'timeout' };
        // ---- router or switch
        const dev = node, first = !inIf, local = this._local(dev), inAddr = inIf && this._addrOn(dev, inIf, k.src);
        const hop = this._hop(ctx, dir, dev, inIf, inAddr ? inAddr.ip : null, k);
        ctx.ms += 0.1;
        let route = null;
        if (first && !k.src) { // choose the source address like the router does
          if (local.has(k.dst)) k.src = k.dst;
          else { route = this._lookup(dev, k.dst); const a = route && this._addrOn(dev, route.iface, route.via || k.dst); k.src = a ? a.ip : ([...local.keys()][0] || '0.0.0.0'); }
          hop.pkt.src = k.src;
        }
        const t = this._track(ctx, dev, k);
        if (!first) {
          if (t.side === 'r') { if (k.dst !== t.e.o.src || k.dport !== t.e.o.sport) { hop.steps.push({ ok: true, stage: 'srcnat', text: `${dev} knows this connection and changes the destination back from ${k.dst} to ${t.e.o.src}.` }); k.dst = t.e.o.src; k.dport = t.e.o.sport; } }
          else if (t.side === 'o' && t.old) { k.dst = t.e.r.src; k.dport = t.e.r.sport; }
          else if (t.side === 'o') {
            const r = this._run(dev, 'nat', 'dstnat', k, { inIf, state: 'new', nat: t.e.nat }, ctx, 0);
            if (r && (r.act === 'dst-nat' || r.act === 'redirect')) {
              const to = (r.act === 'redirect' ? (inAddr || {}).ip || k.dst : list(r.row['to-addresses'])[0] || k.dst).split(/[-/]/)[0], tp = parseInt(r.row['to-ports'], 10);
              if (ip.toNum(to) !== null) {
                k.dst = to; if (tp && k.proto !== 'icmp') k.dport = tp;
                t.e.r.src = k.dst; t.e.r.sport = k.dport; t.e.nat.dstnat = true;
                hop.steps.push({ ok: true, stage: 'dstnat', text: `${r.text} sends it on to ${k.dst}${k.dport ? ' port ' + k.dport : ''}.` });
              }
            }
          }
        }
        const c = { inIf, outIf: null, state: t.state, nat: t.e ? t.e.nat : null };
        if (local.has(k.dst)) {
          if (first) { hop.steps.push({ ok: true, stage: 'route', text: `${k.dst} is an address of ${dev} itself.` }); return { ok: true, node: dev, inIf: local.get(k.dst).on, hop }; }
          return this._filter(dev, 'input', k, c, ctx, hop) || { ok: true, node: dev, inIf, hop };
        }
        route = this._lookup(dev, k.dst);
        if (!route) return fail(hop, 'route', `${dev} has no route to ${k.dst}.`, first ? 'no route to host' : 'net unreachable');
        hop.out = c.outIf = route.iface;
        hop.steps.push({ ok: true, stage: 'route', text: route.connected ? `${k.dst} is in ${route.dst}, which is directly connected on ${route.iface}.` : `Route ${route.dst} sends it to ${route.via ? route.via + ' through ' : ''}${route.iface}.` });
        const bad = this._filter(dev, first ? 'output' : 'forward', k, c, ctx, hop);
        if (bad) return bad;
        this._srcnat(ctx, dev, k, t, route.iface, route.via || k.dst, hop);
        const x = this._emit(ctx, hop, dev, route.iface, route.via || k.dst, k, dir);
        if (!x.ok) return x;
        node = x.node; inIf = x.inIf;
      }
      return fail(ctx.hops[ctx.hops.length - 1], 'route', 'The packet goes round in circles between routers until its TTL runs out. Two routes point at each other.', 'TTL exceeded');
    }

    _emit(ctx, hop, node, iface, next, k, dir) { // send out of an interface to the next hop
      const i = this.state.devs[node] && this._m(node).ifs.get(iface), wires = dir === 'there' ? ctx.wt : ctx.wb;
      hop.out = iface;
      if (i && i.type === 'wg') return this._tunnel(ctx, hop, node, i, k, dir, wires);
      const a = this._arp(node, iface, next);
      if (!a.node) {
        const text = node === 'isp' ? `The provider sends it down the line of site ${iface.toUpperCase()}, but nothing there answers at ${next}.` : this._whyNoArp(node, iface, next, a.half);
        hop.steps.push({ ok: false, stage: 'arp', text });
        return { ok: false, at: node, reason: text, error: 'host unreachable' };
      }
      const path = this._path(a.item);
      let passed = '';
      for (let x = 0; x < path.length; x++) { // devices that only switch the frame get their own hop
        const p = path[x];
        wires.push([p.node, p.iface, p.d]);
        if (p.node === 'isp') ctx.wans.add(p.iface);
        if (p.d === 'rx' && x + 1 < path.length && p.node !== node && p.node !== a.node && path[x + 1].node === p.node) {
          const o = path[x + 1], h = this._hop(ctx, dir, p.node, p.iface, null, k); h.out = o.iface; h.l2 = true;
          passed = passed || p.node;
          h.steps.push({ ok: true, stage: 'link', text: `${p.node} switches it from ${p.iface} to ${o.iface}${o.vid ? ' in VLAN ' + o.vid : ''}.` });
        }
      }
      ctx.ms += 0.1 + 0.05 * path.length;
      hop.steps.push({ ok: true, stage: 'arp', text: `${next} answers on ${iface}: ${this._name(a.node)}${passed ? ', through ' + passed : ''}.${a.others.length ? ` Warning: ${a.others.map(n => this._name(n)).join(', ')} uses the same address.` : ''}` });
      return { ok: true, node: a.node, inIf: a.iface };
    }

    // ---------- WireGuard ----------
    wgKey(dev, row) {
      if (typeof row === 'string') row = this._rows(dev, 'interface/wireguard').find(r => r.name === row) || { name: row };
      if (!row) return '';
      if (row['.key']) return row['.key'];
      const k = fakeKey(dev + '/' + row.name); // stays with the interface when it is renamed
      if (this._rows(dev, 'interface/wireguard').includes(row)) row['.key'] = k;
      return k;
    }
    _peerFor(dev, iface, addr) { // longest allowed-address wins; for equal ones the last peer
      let best = null, len = -1;
      for (const r of this._rows(dev, 'interface/wireguard/peers')) if (r.interface === iface && !off(r)) for (const n of list(r['allowed-address'])) { const c = ip.cidr(n); if (c && ip.inNet(addr, c) && c.len >= len) { best = r; len = c.len; } }
      return best;
    }
    _wgPair(dev, row) { // can this peer be reached? -> {up, reason, dev, iface, row, under, from}
      const ck = 'wg|' + dev + '|' + row['.id'] + '|' + row['public-key'];
      if (this._c.has(ck)) return this._c.get(ck);
      const no = reason => ({ up: false, reason }), me = this._m(dev).ifs.get(row.interface);
      const work = () => {
        if (off(row)) return no('This peer is disabled.');
        if (!me || me.type !== 'wg') return no(`The interface ${row.interface} does not exist.`);
        if (me.disabled) return no(`${me.name} on ${dev} is disabled.`);
        let far = null;
        for (const d in this.state.devs) for (const r of this._rows(d, 'interface/wireguard')) if (!far && this.wgKey(d, r) === String(row['public-key'] || '').trim()) far = { d, r };
        if (!far) return no(`No WireGuard interface has the public key that ${dev} expects for this peer.`);
        if (far.d === dev) return no(`${dev} has its own public key in this peer. It must be the key of the other side.`);
        if (off(far.r)) return no(`${far.r.name} on ${far.d} is disabled.`);
        const mine = this.wgKey(dev, me.row), back = this._rows(far.d, 'interface/wireguard/peers').find(r => !off(r) && r.interface === far.r.name && String(r['public-key'] || '').trim() === mine);
        if (!back) return no(`${far.d} has no enabled peer with the public key of ${me.name} on ${dev}.`);
        const tries = [];
        for (const [a, r, b, bi] of [[dev, row, far.d, far.r.name], [far.d, back, dev, me.name]]) { // either side may start the tunnel
          const ep = String(r['endpoint-address'] || '').trim();
          if (!ep) continue;
          let to = ep;
          if (ip.toNum(ep) === null) { const q = this.resolve(a, ep); if (!q.ok) { tries.push(`${a} cannot resolve the endpoint ${ep}.`); continue; } to = q.ip; }
          const port = +this.val0('interface/wireguard/peers', r, 'endpoint-port');
          if (!port) { tries.push(`The peer on ${a} has no endpoint-port.`); continue; }
          const u = this._probe(a, to, { proto: 'udp', port });
          if (u.ok && u.target === b && u.svc === 'wg:' + bi) return { up: true, reason: '', dev: far.d, iface: far.r.name, row: back, under: u, from: a };
          tries.push(u.ok ? `${a} connects to ${to} port ${port}, but that is not ${bi} on ${b}.` : u.stage === 'service' ? `${a} reaches ${to}, but nothing listens on UDP port ${port} there. Compare endpoint-port and listen-port.` : `${a} cannot reach ${to} on UDP port ${port}: ${u.reason}`);
        }
        return no(tries[0] || `Neither ${dev} nor ${far.d} has an endpoint-address for the other side, so nobody can start the tunnel.`);
      };
      const bk = dev + '|' + row.interface;
      if (this._wgBusy.has(bk) || this._wgBusy.size > 6) { this._taint = true; return no('The tunnel would have to run through itself: the route to the endpoint points into the tunnel.'); }
      const outer = this._wgBusy.size === 0;
      this._wgBusy.add(bk);
      let res; try { res = work(); } finally { this._wgBusy.delete(bk); }
      if (outer) this._taint = false;
      if (!this._taint) this._c.set(ck, res);
      return res;
    }
    _tunnel(ctx, hop, dev, i, k, dir, wires) {
      const bad = (h, text) => { h.steps.push({ ok: false, stage: 'tunnel', text }); return { ok: false, at: h.node, reason: text, error: 'timeout' }; };
      const peer = this._peerFor(dev, i.name, k.dst);
      if (!peer) return bad(hop, `No peer of ${i.name} on ${dev} has ${k.dst} in its allowed-address, so WireGuard drops it.`);
      const w = this._wgPair(dev, peer);
      if (!w.up) return bad(hop, `The WireGuard tunnel ${i.name} on ${dev} to ${peer.name || peer.comment || 'this peer'} is down. ${w.reason}`);
      hop.steps.push({ ok: true, stage: 'tunnel', text: `Encrypted by ${i.name} and sent through the tunnel to ${w.dev}.` });
      wires.push([dev, i.name, 'tx']);
      for (const x of (w.from === dev ? w.under.wt : w.under.wb)) wires.push(x);
      wires.push([w.dev, w.iface, 'rx']);
      for (const x of w.under.wans) ctx.wans.add(x);
      ctx.ms += w.under.ms / 2;
      if (this._peerFor(w.dev, w.iface, k.src) !== w.row) { const a = this._addrOn(w.dev, w.iface); return bad(this._hop(ctx, dir, w.dev, w.iface, a && a.ip, k), `${w.iface} on ${w.dev} drops it after decrypting: the source ${k.src} is not in the allowed-address of the peer ${w.row.name || w.row.comment || dev}.`); }
      return { ok: true, node: w.dev, inIf: w.iface };
    }
    wgPeers(dev) { // handshake: seconds ago, or null
      return this._rows(dev, 'interface/wireguard/peers').map(row => {
        const w = this._wgPair(dev, row), k = key(dev, row['.id']);
        if (!w.up) this._wgSince.delete(k); else if (!this._wgSince.has(k)) this._wgSince.set(k, this.now() - 1000);
        return { row, up: w.up, handshake: w.up ? Math.floor((this.now() - this._wgSince.get(k)) / 1000) % 120 + 1 : null, reason: w.reason, dev: w.dev || null };
      });
    }

    // ---------- does something listen there? ----------
    _service(node, k, ctx) {
      const s = this.state, h = s.hosts[node], no = text => ({ ok: false, text }), good = text => ({ ok: true, text }), n = this._name(node);
      const what = k.proto === 'icmp' ? 'ping' : `${protoName(k.proto)} port ${k.dport}`;
      if (h) return k.proto === 'icmp' ? good(`${n} answers the ping.`) : k.proto === 'tcp' && (HOST_PORTS[h.type] || []).includes(k.dport) ? good(`${n} answers on ${what}.`) : no(`${n} is reached, but no service listens on ${what}.`);
      if (node === 'isp') {
        const web = k.dst === WEB && [80, 443].includes(k.dport) && k.proto === 'tcp', dns = PUBLIC_DNS.includes(k.dst) && (k.dport === 53 || k.dport === 443);
        return k.proto === 'icmp' || web || dns ? good(`${k.dst} answers.`) : no(`${k.dst} is reached, but no service listens on ${what}.`);
      }
      if (k.proto === 'icmp') return good(`${node} answers the ping.`);
      if (k.dport === 53) return yes(this.val0('ip/dns', this._single(node, 'ip/dns'), 'allow-remote-requests')) ? good(`The DNS server of ${node} answers.`) : no(`${node} does not answer DNS questions from others: allow-remote-requests is off.`);
      if (k.proto === 'udp') {
        for (const i of this._m(node).ifs.values()) if (i.type === 'wg' && !i.disabled && +this.val0('interface/wireguard', i.row, 'listen-port') === k.dport) { ctx.svc = 'wg:' + i.name; return good(`${i.name} on ${node} listens on UDP port ${k.dport}.`); }
        return no(`${node} is reached, but nothing listens on ${what}.`);
      }
      const r = this._svcRows(node).find(x => +x.port === k.dport && !off(x));
      if (!r) return no(`${node} is reached, but no enabled service listens on ${what}.`);
      if (r.address && !list(r.address).some(x => ip.inNet(k.src, x))) return no(`The service ${r.name} on ${node} only accepts connections from ${r.address}, not from ${k.src}.`);
      ctx.svc = r.name;
      return good(`The service ${r.name} on ${node} answers.`);
    }
    _svcRows(dev) {
      const t = this._rows(dev, 'ip/service');
      return t.length ? t.map(r => r.port ? r : Object.assign({}, r, { port: (SERVICES.find(s => s.name === r.name) || {}).port })) : SERVICES;
    }

    // ---------- connect ----------
    _probe(from, dst, o) {
      const proto = o.proto || 'icmp', port = proto === 'icmp' ? 0 : +o.port || 0, ck = ['p', from, dst, proto, port, o.src || ''].join('|');
      if (this._c.has(ck)) return this._c.get(ck);
      const taint = this._taint; this._taint = false;
      const ctx = { hops: [], rules: [], ct: new Map(), ms: 0, wans: new Set(), wt: [], wb: [], svc: null };
      const res = (ok, stage, x) => ({ ok, stage, reason: x.reason || '', at: x.at || from, target: x.target || null, error: x.error || null, ms: ctx.ms, hops: ctx.hops, rules: ctx.rules, wt: ctx.wt, wb: ctx.wb, wans: ctx.wans, svc: ctx.svc });
      const run = () => {
        if (ip.toNum(dst) === null) return res(false, 'forward', { reason: `"${dst}" is not an IP address.`, error: 'invalid address' });
        if (from !== 'isp' && !this.state.hosts[from] && !this.state.devs[from]) return res(false, 'forward', { reason: `There is no device called ${from}.` });
        const k = { src: o.src || null, dst, proto, sport: proto === 'icmp' ? 0 : 49152 + hash(ck) % 16000, dport: port }, sport = k.sport;
        const a = this._walk(ctx, from, k, 'there'); this._left(ctx, k);
        if (!a.ok) return res(false, 'forward', { reason: a.reason, at: a.at, error: a.error, target: this._ownerOf(dst) });
        const sv = this._service(a.node, k, ctx);
        a.hop.steps.push({ ok: sv.ok, stage: 'service', text: sv.text });
        if (!sv.ok) return res(false, 'service', { reason: sv.text, at: a.node, target: a.node, error: 'refused' });
        if (a.node === from && ctx.hops.length === 1) return res(true, 'reply', { target: a.node, at: a.node });
        const back = { src: k.dst, dst: k.src, proto, sport: k.dport, dport: k.sport, reply: true }, b = this._walk(ctx, a.node, back, 'back'); this._left(ctx, back);
        if (!b.ok) return res(false, 'reply', { reason: `The request arrives, but the answer does not come back. ${b.reason}`, at: b.at, target: a.node, error: 'timeout' });
        if (b.node !== from || back.src !== dst || back.dport !== sport) {
          const t = b.node !== from ? `The answer ends up at ${this._name(b.node)} instead of ${this._name(from)}.` : `The answer comes from ${back.src}, but ${this._name(from)} was talking to ${dst}, so it ignores it.`;
          b.hop.steps.push({ ok: false, stage: 'service', text: t });
          return res(false, 'reply', { reason: t, at: b.node, target: a.node, error: 'timeout' });
        }
        b.hop.steps.push({ ok: true, stage: 'service', text: `${this._name(from)} gets the answer.` });
        return res(true, 'reply', { at: a.node, target: a.node });
      };
      const r = run();
      this._count(r, 1);
      if (!this._taint) this._c.set(ck, r);
      this._taint = this._taint || taint;
      return r;
    }
    _jam(r) { for (const site of r.wans) if (this._line(site).util > 0.9) return site; return null; } // a full internet line on the way
    connect(from, dstIp, o) {
      o = o || {};
      return this._memo(this._c, ['c', from, dstIp, o.proto || 'icmp', o.port || '', o.src || ''].join('|'), () => {
        const r = this._probe(from, String(dstIp), o), jam = this._jam(r);
        return { ok: r.ok, stage: r.stage, reason: r.ok ? (jam ? `It works, but the internet line of ${jam.toUpperCase()} is full: answers are slow and some get lost.` : 'The request arrives and the answer comes back.') : r.reason, at: r.at, target: r.target, ms: +(r.ms + (jam ? 310 + hash(dstIp) % 60 : 0)).toFixed(1), loss: r.ok ? (jam ? 0.34 : 0) : 1, hops: r.hops, error: r.error };
      });
    }
    ping(from, addr, count) {
      count = Math.max(1, Math.min(100, +count || 4));
      let to = String(addr);
      if (ip.toNum(to) === null) { const q = this.resolve(from, to); if (!q.ok) return { sent: 0, received: 0, replies: [], reason: q.reason }; to = q.ip; }
      const c = this.connect(from, to, { proto: 'icmp' }), replies = [], routers = c.hops.filter(h => h.dir === 'back' && !h.l2 && this.state.devs[h.node] && h.node !== c.target && h.node !== from).length;
      const self = c.ok && c.target === from, base = c.target === 'isp' ? 58 : 64;
      for (let i = 0; i < count; i++) {
        const lost = c.loss > 0 && c.loss < 1 && (i + this.ticks) % 3 === 2, j = hash(i + ':' + this.ticks + to) % 100 / 100;
        if (c.ok && !lost) replies.push({ ok: true, ms: self ? 0 : Math.max(0.1, +(c.ms * (0.85 + j * 0.4)).toFixed(1)), ttl: Math.max(1, base - routers), from: to, error: null });
        else { const h = !c.ok && c.error !== 'timeout' && c.stage === 'forward' ? c.hops.filter(x => x.node === c.at && !x.l2).pop() : null; replies.push({ ok: false, ms: null, ttl: null, from: (h && h.ip) || null, error: lost || c.stage === 'reply' ? 'timeout' : c.error || 'timeout' }); }
      }
      if (count > 1) this._count(this._probe(from, to, { proto: 'icmp' }), count - 1);
      return { sent: count, received: replies.filter(r => r.ok).length, replies, reason: c.reason };
    }
    trace(dev, addr) {
      let to = String(addr);
      if (ip.toNum(to) === null) { const q = this.resolve(dev, to); if (!q.ok) return []; to = q.ip; }
      const c = this.connect(dev, to, { proto: 'icmp' }), out = [], there = c.hops.filter(h => h.dir === 'there' && !h.l2);
      let ms = 0;
      const add = address => out.push({ n: out.length + 1, address, ms: address ? +ms.toFixed(1) : null });
      there.forEach((h, i) => {
        if (!i) return;
        const last = i === there.length - 1; ms += h.node === 'isp' ? 4.2 : 0.4;
        if (!last) return add(h.ip);
        if (c.stage === 'forward' && !c.ok) { if (h.ip && h.ip !== to && h.steps.some(s => s.ok && s.stage === 'route')) add(h.ip); return; }
        if (h.node === 'isp' && h.ip !== to) { add(h.ip); ms += 5; }
        if (c.ok) add(to);
      });
      if (c.ok && !out.length) { ms = 0.1; add(to); }
      if (!c.ok) for (let i = 0; i < 3; i++) add(null);
      return out;
    }

    // ---------- DNS and web ----------
    dnsServers(dev) {
      const servers = list(this.val0('ip/dns', this._single(dev, 'ip/dns'), 'servers')), dynamic = [];
      for (const r of this._rows(dev, 'ip/dhcp-client')) { const b = this._bound(dev, r); if (b && yes(this.val0('ip/dhcp-client', r, 'use-peer-dns'))) for (const x of b.dns) if (!dynamic.includes(x)) dynamic.push(x); }
      return { servers, dynamic, all: [...servers, ...dynamic] };
    }
    resolve(host, name, depth) {
      depth = depth || 0;
      name = String(name || '').trim().replace(/\.$/, '');
      if (ip.toNum(name) !== null) return { ok: true, ip: name, reason: '' };
      const dev = !!this.state.devs[host], h = this.state.hosts[host], n = this._name(host), no = reason => ({ ok: false, ip: null, reason });
      if (host === 'isp') return isPublicName(name) ? { ok: true, ip: WEB, reason: '' } : no(`The name ${name} does not exist.`);
      if (!dev && !h) return no(`There is no device called ${host}.`);
      if (depth > 4) return no('The DNS servers ask each other in a circle.');
      if (dev) { const s = this._rows(host, 'ip/dns/static').find(r => !off(r) && String(r.name || '').toLowerCase() === name.toLowerCase()); if (s && s.address) return { ok: true, ip: s.address, reason: '', via: host }; }
      const servers = dev ? this.dnsServers(host).all : this._hostIp(host).dns;
      if (!servers.length) return no(`${n} has no DNS server set, so it cannot turn names into addresses.`);
      let why = '';
      for (const sv of servers) {
        const c = this._probe(host, sv, { proto: 'udp', port: 53 });
        if (!c.ok) { why = why || `${n} gets no answer from the DNS server ${sv}. ${c.reason}`; continue; }
        const q = c.target === 'isp' ? this.resolve('isp', name) : this.state.devs[c.target] ? this.resolve(c.target, name, depth + 1) : no(`${sv} is not a DNS server.`);
        if (q.ok) return { ok: true, ip: q.ip, reason: '', via: sv };
        why = why || (c.target === 'isp' ? q.reason : `The DNS server ${sv} (${c.target}) could not answer: ${q.reason}`);
        if (c.target === 'isp') break; // a clear "does not exist"
      }
      return no(why);
    }
    web(host, name) {
      const q = this.resolve(host, name || 'example.com');
      if (!q.ok) return { ok: false, stage: 'dns', reason: q.reason };
      const c = this.connect(host, q.ip, { proto: 'tcp', port: 443 });
      return { ok: c.ok, stage: 'connect', reason: c.reason, ms: c.ms };
    }

    // ---------- cameras ----------
    camLive(cam) {
      const rec = this.state.recorder, e = rec && (rec.cams || []).find(c => c.cam === cam);
      let r;
      if (!e) r = { ok: false, reason: `The recorder does not know the camera ${cam}.` };
      else {
        const c = this.connect(rec.host, e.ip, { proto: 'tcp', port: 554 });
        r = c.ok && c.target !== cam ? { ok: false, reason: `${e.ip} answers, but that is ${this._name(c.target)}, not ${this._name(cam)}.` } : { ok: c.ok, reason: c.ok ? 'Video arrives at the recorder.' : c.reason };
      }
      const old = this._cam.get(cam);
      if (!old || old.ok !== r.ok) this._cam.set(cam, { ok: r.ok, since: this.now() });
      return { ok: r.ok, reason: r.reason, since: this._cam.get(cam).since, ip: e ? e.ip : null };
    }
    recording() { const r = this.state.recorder; return r ? (r.cams || []).map(c => { const l = this.camLive(c.cam); return { cam: c.cam, ip: c.ip, ok: l.ok, reason: l.reason, since: l.since }; }) : []; }

    // ---------- traffic ----------
    _flowsBase() {
      return this._memo(this._c, 'flows', () => {
        const s = this.state, out = [], rec = s.recorder;
        const add = (p, down, o) => out.push(Object.assign({ wires: down ? p.wb : p.wt, back: down ? p.wt : p.wb, wans: p.wans, probe: p, down }, o));
        for (const c of rec ? rec.cams || [] : []) {
          const p = this._probe(rec.host, c.ip, { proto: 'tcp', port: 554 });
          if (p.ok && p.target === c.cam) add(p, true, { src: c.cam, dst: rec.host, srcIp: c.ip, dstIp: this._hostIp(rec.host).ip, proto: 'tcp', port: 554, mbps: +(CAM_MBPS.min + hash(c.cam) % 100 / 100 * CAM_MBPS.span).toFixed(2), kind: 'video' });
        }
        for (const id in s.hosts) if (s.hosts[id].type === 'pc' && this._alive(id)) {
          const p = this._probe(id, WEB, { proto: 'tcp', port: 443 });
          if (p.ok) add(p, true, { src: 'isp', dst: id, srcIp: WEB, dstIp: this._hostIp(id).ip, proto: 'tcp', port: 443, mbps: +(0.4 + hash(id) % 100 / 70).toFixed(2), kind: 'web' });
        }
        const b = s.bulk;
        if (b && s.hosts[b.host] && +b.mbps > 0) { // an upload (cloud backup) unless bulk.dir is 'down'
          const p = this._probe(b.host, WEB, { proto: 'tcp', port: 443 }), me = this._hostIp(b.host).ip, upl = b.dir !== 'down';
          if (p.ok) add(p, !upl, { src: upl ? b.host : 'isp', dst: upl ? 'isp' : b.host, srcIp: upl ? me : WEB, dstIp: upl ? WEB : me, proto: 'tcp', port: 443, mbps: +b.mbps, kind: 'bulk' });
        }
        this._shape(out);
        // a line cannot carry more than its capacity: the bulk transfer takes what is left
        for (const f of out) if (f.kind === 'bulk') for (const site of f.wans) {
          const on = (g, d) => g.wires.some(x => x[0] === 'isp' && x[1] === site && x[2] === d), w = f.wires.find(x => x[0] === 'isp' && x[1] === site), d = w && w[2];
          const rest = out.reduce((n, g) => n + (g !== f && on(g, d) ? g.mbps : 0), 0);
          f.mbps = Math.max(0.1, Math.min(f.mbps, this._cap(site) - rest));
        }
        return out;
      });
    }
    _cap(site) { const p = this.state.isp[site]; return (p && +p.capacity) || CAPACITY[site] || 100; }
    _shape(flows) { // simple queues: the first queue whose target matches shapes the flow; FastTrack (tcp and udp) goes past them
      const used = new Map();
      for (const f of flows) for (const dev of new Set(f.probe.hops.filter(h => !h.l2 && this.state.devs[h.node]).map(h => h.node))) {
        if (f.proto !== 'icmp' && f.probe.rules.some(x => x.dev === dev && x.r.act === 'fasttrack-connection')) continue;
        const ifs = new Set(f.wires.filter(w => w[0] === dev).map(w => w[1] + '|' + w[2]));
        for (const r of this._rows(dev, 'queue/simple')) {
          if (off(r)) continue;
          let dir = null; // up = sent by the target
          for (const t of list(r.target)) { const c = ip.cidr(t); if (c ? ip.inNet(f.srcIp, c) : ifs.has(t + '|rx')) dir = 'up'; else if (c ? ip.inNet(f.dstIp, c) : ifs.has(t + '|tx')) dir = 'down'; if (dir) break; }
          if (!dir) continue;
          const lim = this.val0('queue/simple', r, 'max-limit').split('/'), k = [dev, r['.id'], dir].join('|');
          if (!used.has(k)) used.set(k, { limit: rate(dir === 'up' || lim.length < 2 ? lim[0] : lim[1]) / 1e6, flows: [] });
          used.get(k).flows.push(f);
          break;
        }
      }
      for (const q of used.values()) { const sum = q.flows.reduce((n, f) => n + f.mbps, 0); if (q.limit && sum > q.limit) for (const f of q.flows) f.mbps *= q.limit / sum; }
      this._c.set('queues', used);
    }
    queueRate(dev, row) {
      this._flowsBase();
      const sum = d => { const q = this._c.get('queues').get([dev, row['.id'], d].join('|')); return q ? Math.round(q.flows.reduce((n, f) => n + f.mbps, 0) * 1e6) : 0; };
      return { up: sum('up'), down: sum('down') };
    }
    _perTick(k, fn) { const c = this._c.get(k); if (c && c.t === this.ticks) return c.v; const v = fn(); this._c.set(k, { t: this.ticks, v }); return v; }
    flows() {
      return this._perTick('live', () => this._flowsBase().map(f => ({ src: f.src, dst: f.dst, srcIp: f.srcIp, dstIp: f.dstIp, proto: f.proto, port: f.port, kind: f.kind, mbps: +(f.mbps * (f.kind === 'bulk' ? 1 : 0.93 + hash(f.src + f.dst + this.ticks) % 100 / 700)).toFixed(2), wires: f.wires, back: f.back })));
    }
    _line(site) {
      return this._memo(this._c, 'line|' + site, () => {
        let rx = 0, tx = 0;
        for (const f of this._flowsBase()) for (const [w, m] of [[f.wires, f.mbps], [f.back, f.mbps * 0.02]]) for (const x of w) if (x[0] === 'isp' && x[1] === site) { if (x[2] === 'tx') rx += m; else tx += m; }
        const capacity = this._cap(site), mbps = Math.min(capacity, Math.max(rx, tx));
        return { mbps: +mbps.toFixed(2), capacity, util: mbps / capacity, rx: +rx.toFixed(2), tx: +tx.toFixed(2) };
      });
    }
    wan(dev) {
      for (const [k, p] of this._links()) if (p.node === 'isp' && k.split('|')[0] === dev) return this._line(p.port);
      const d = this.state.devs[dev]; // a device behind another router uses the line of its site
      return d && this.state.isp[d.site] ? this._line(d.site) : { mbps: 0, capacity: 0, util: 0, rx: 0, tx: 0 };
    }
    _rates(dev) {
      return this._perTick('rates|' + dev, () => {
        const v = new Map();
        for (const f of this.flows()) for (const [w, m] of [[f.wires, f.mbps], [f.back, f.mbps * 0.02]]) for (const x of w) if (x[0] === dev) { if (!v.has(x[1])) v.set(x[1], { tx: 0, rx: 0 }); v.get(x[1])[x[2]] += Math.round(m * 1e6); }
        return v;
      });
    }
    ifaces(dev) {
      const rates = this._rates(dev);
      return [...this._m(dev).ifs.values()].map(i => {
        const r = rates.get(i.name) || { tx: 0, rx: 0 };
        return { name: i.name, type: i.type, running: this._running(dev, i.name), disabled: i.disabled, slave: !!i.slave, master: i.master || null, comment: i.row.comment || '', mac: i.mac, mtu: this.val0(i.path, i.row, 'mtu') || '1500', tx: r.tx, rx: r.rx, row: i.row, path: i.path, defaultName: i.def || null };
      });
    }
    torch(dev, iface) { // [{src, dst, srcIp, dstIp, proto, port, tx, rx}] in bit/s, biggest first
      const out = [];
      for (const f of this.flows()) {
        let tx = 0, rx = 0;
        for (const [w, m] of [[f.wires, f.mbps], [f.back, f.mbps * 0.02]]) for (const x of w) if (x[0] === dev && x[1] === iface) { if (x[2] === 'tx') tx = Math.round(m * 1e6); else rx = Math.round(m * 1e6); }
        if (tx || rx) out.push({ src: f.src, dst: f.dst, srcIp: f.srcIp, dstIp: f.dstIp, proto: f.proto, port: f.port, tx, rx });
      }
      return out.sort((a, b) => b.tx + b.rx - a.tx - a.rx);
    }

    // ---------- neighbours, ARP table, admin access ----------
    neighbors(dev) {
      return this._memo(this._c, 'nb|' + dev, () => {
        const s = this.state, out = [], seen = new Set([dev]), ifs = [...this._m(dev).ifs.values()];
        const add = (node, iface, far) => {
          if (seen.has(node) || !s.devs[node]) return;
          seen.add(node);
          const d = s.devs[node], a = this._addrOn(node, far) || this.addrs(node).find(x => x.usable), i = this._m(node).ifs.get(far);
          out.push({ interface: iface, address: a ? a.ip : '', 'mac-address': i ? i.mac : up(d.mac), identity: this.val0('system/identity', this._single(node, 'system/identity'), 'name') || node, version: d.version, board: d.model, dev: node });
        };
        for (const i of ifs) if (i.type === 'ether' && this.linkUp(dev, i.def)) { const p = this.peerOf(dev, i.def); if (s.devs[p.node]) add(p.node, i.name, this.portName(p.node, p.port)); }
        for (const i of ifs) if (!i.slave && i.type !== 'wg' && !i.disabled) for (const e of this._flood(dev, i.name).ends.values()) add(e.node, i.name, e.iface);
        return out;
      });
    }
    arp(dev) {
      return this._memo(this._c, 'at|' + dev, () => {
        const out = [], s = this.state;
        for (const r of this.routes(dev)) if (r.connected && r.active && this._m(dev).ifs.get(r.iface).type !== 'wg') for (const e of this._flood(dev, r.iface).ends.values()) {
          if (e.node === dev) continue;
          const h = s.hosts[e.node], cand = h ? [this._hostIp(e.node).ip] : s.devs[e.node] ? this.addrs(e.node).filter(a => a.usable && a.on === e.iface).map(a => a.ip) : [s.isp[e.iface].address];
          for (const a of cand) if (a && ip.inNet(a, r.c) && this._owns(e.node, e.iface, a) && this._joined(dev, r.iface, e.node, e.iface)) out.push({ address: a, 'mac-address': h ? up(h.mac || fakeMac(e.node)) : s.devs[e.node] ? this._m(e.node).ifs.get(e.iface).mac : fakeMac('isp' + e.iface), interface: r.iface, node: e.node, dyn: true, complete: true });
        }
        return out.sort((a, b) => ip.toNum(a.address) - ip.toNum(b.address));
      });
    }
    adminReach(dev) {
      return this._memo(this._c, 'adm|' + dev, () => {
        const from = 'admin-pc', no = reason => ({ ok: false, ip: null, reason });
        if (!this.state.hosts[from] || !this.state.devs[dev]) return no('There is no such device.');
        const svc = this._svcRows(dev).find(r => r.name === 'winbox'), l = [...this._local(dev).keys()];
        if (!l.length) return no(`${dev} has no IP address yet.`);
        let why = null;
        for (const a of l) {
          const c = this._probe(from, a, { proto: 'tcp', port: svc && !off(svc) ? +svc.port || 8291 : 8291 });
          if (c.ok && c.target === dev) return { ok: true, ip: a, reason: '' };
          if (!c.ok && (!why || (ip.isPrivate(a) && !why.priv))) why = { priv: ip.isPrivate(a), text: c.reason };
        }
        return no(why ? why.text : `Another device answers at the addresses of ${dev}.`);
      });
    }

    // ---------- log, events, netwatch ----------
    log(dev, topics, message) {
      const d = this.state.devs[dev];
      if (!d) return;
      d.log = d.log || [];
      d.log.push({ t: this.now(), topics, message });
      if (d.log.length > 200) d.log.splice(0, d.log.length - 200);
    }
    _events() { // link and PoE changes since the last time
      const ports = new Map(), poe = new Map();
      for (const d in this.state.devs) for (const [def, r] of this._eth(d).def) {
        const k = key(d, def), n = r.name || def, isUp = this.linkUp(d, def);
        ports.set(k, isUp);
        if (r['poe-out'] !== undefined) {
          const st = this.poe(d, def).status; poe.set(k, st);
          if (this._poeLast && this._poeLast.has(k) && this._poeLast.get(k) !== st) this.log(d, st === 'short-circuit' ? 'poe-out,warning' : 'poe-out,info', `${n} detected poe-out status: ${st.replace(/-/g, '_')}`);
        }
        if (this._ports && this._ports.has(k) && this._ports.get(k) !== isUp) this.log(d, 'interface,info', isUp ? `${n} link up (speed ${/^sfp/.test(def) ? '10G' : '1G'}, full duplex)` : `${n} link down`);
      }
      this._ports = ports; this._poeLast = poe;
      const rec = this.state.recorder;
      if (rec) for (const c of rec.cams || []) this.camLive(c.cam);
    }
    _watchAll() {
      const live = new Set();
      for (const d in this.state.devs) for (const r of this._rows(d, 'tool/netwatch')) {
        const k = key(d, r['.id']), g = p => this.val0('tool/netwatch', r, p), sig = [r.host, g('type'), g('port')].join('|');
        if (off(r)) continue;
        live.add(k);
        let w = this._nw.get(k);
        if (!w || w.sig !== sig) this._nw.set(k, w = { sig, status: 'unknown', since: this.now() });
        const st = this._probe(d, String(r.host || ''), g('type') === 'tcp-conn' ? { proto: 'tcp', port: +g('port') || 80 } : { proto: 'icmp' }).ok ? 'up' : 'down';
        if (st === w.status) continue;
        w.status = st; w.since = this.now();
        this.log(d, 'netwatch,info', `event ${st} [ ${g('name') || `type: ${g('type').replace('-', '_')}, host: ${r.host}`} ]`);
        this._script(d, g(st + '-script'));
      }
      for (const k of [...this._nw.keys()]) if (!live.has(k)) this._nw.delete(k);
    }
    _script(dev, text) { // only log commands are supported
      const re = /(?:^|[;\n{])\s*[:/]?log[\s/]+(info|warning|error|debug)\s+(?:message=)?(?:"((?:[^"\\]|\\.)*)"|([^\s;"}]+))/g;
      let m; while ((m = re.exec(String(text || '')))) this.log(dev, 'script,' + m[1], (m[2] !== undefined ? m[2] : m[3]).replace(/\\(["\\$?])/g, '$1'));
    }
    netwatch(dev) { return this._rows(dev, 'tool/netwatch').map(row => { const w = !off(row) && this._nw.get(key(dev, row['.id'])); return { row, status: w ? w.status : 'unknown', since: w ? w.since : null }; }); }

    // ---------- rule counters, attack, clock ----------
    _count(p, n, bytes) { // p.rules: every rule this packet matched on its way there (0) and back (1)
      for (const x of p.rules) {
        const k = [x.dev, x.r.table, x.r.row['.id']].join('|'), h = this._hits.get(k) || { packets: 0, bytes: 0 };
        const c = Array.isArray(n) ? n[x.dir] : n, size = bytes ? bytes[x.dir] : 60;
        if (!c) continue;
        h.packets += c; h.bytes += c * size; this._hits.set(k, h);
        if (yes(x.r.row.log) || x.r.act === 'log') { const now = this.now(); if (now - (this._logged.get(k) || 0) > 1500) { this._logged.set(k, now); const pre = x.r.row['log-prefix']; this.log(x.dev, 'firewall,info', `${pre ? pre + ' ' : ''}${x.info}`); } }
      }
    }
    fwHits(dev, table, rowId) { const h = this._hits.get([dev, String(table).replace(/^.*\//, ''), rowId].join('|')); return h ? { packets: h.packets, bytes: h.bytes } : { packets: 0, bytes: 0 }; }
    exposed(dev) {
      return this._memo(this._c, 'exp|' + dev, () => {
        const out = new Set();
        for (const a of this._local(dev).keys()) if (!ip.isPrivate(a)) {
          const open = o => { const c = this._probe('isp', a, Object.assign({ src: BOT }, o)); return c.ok && c.target === dev; };
          for (const r of this._svcRows(dev)) if (!off(r) && open({ proto: 'tcp', port: +r.port })) out.add(r.name);
          if (open({ proto: 'udp', port: 53 })) out.add('dns');
        }
        return [...out];
      });
    }
    tick() {
      this.ticks++;
      const secs = 2;
      for (const f of this._flowsBase()) { // big packets one way, small acknowledgements the other
        const big = Math.round(f.mbps * 1e6 * secs / 8 / 1400), small = Math.round(big / 2);
        this._count(f.probe, f.down ? [small, big] : [big, small], f.down ? [60, 1400] : [1400, 60]);
      }
      const a = this.state.attack;
      if (a && this.state.devs[a.dev]) {
        const via = { www: 'web', 'www-ssl': 'web' }, users = ['root', 'admin', 'ubnt', 'user', 'support', 'test'], open = this.exposed(a.dev).filter(x => x !== 'dns');
        if (open.length) { const x = open[this.ticks % open.length]; this.log(a.dev, 'system,error,critical', `login failure for user ${users[(this.ticks * 7 >> 1) % users.length]} from ${BOT} via ${via[x] || x}`); }
        const pub = [...this._local(a.dev).keys()].find(x => !ip.isPrivate(x));
        if (pub) for (const port of [23, 22, 8291]) this._count(this._probe('isp', pub, { proto: 'tcp', port, src: BOT }), 1);
      }
      if (this.ticks % 15 === 0) for (const k of this._poolErr) { const p = k.split('|'); this.log(p[0], 'dhcp,error', `${p[1]}: ${p[3]}`); }
    }
  }

  L.Sim = Sim;
})(globalThis.Lab = globalThis.Lab || {});
