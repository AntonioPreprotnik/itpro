/* Configuration layer: live tables, validated changes, equivalent commands, undo/redo, Safe Mode and export. */
(function (L) {
  'use strict';
  const S = L.SCHEMA;
  const P = L.Sim.prototype;
  const IF_PATHS = ['interface/ethernet', 'interface/bridge', 'interface/vlan', 'interface/wireguard'];
  const IF_TYPE = { 'interface/ethernet': 'ether', 'interface/bridge': 'bridge', 'interface/vlan': 'vlan', 'interface/wireguard': 'wg' };
  const clone = o => JSON.parse(JSON.stringify(o));
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const csv = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean);

  // ---------- small formatters ----------
  const pad = n => String(n).padStart(2, '0');
  const date = t => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const clock = t => { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); };
  const stamp = t => date(t) + ' ' + clock(t);
  function span(sec) { // 93784 -> 1d2h3m4s
    sec = Math.max(0, Math.floor(sec));
    let out = '';
    for (const [u, n] of [['w', 604800], ['d', 86400], ['h', 3600], ['m', 60], ['s', 1]]) {
      const k = Math.floor(sec / n);
      if (k) out += k + u;
      sec -= k * n;
    }
    return out || '0s';
  }
  const trim = n => (n >= 100 ? n.toFixed(0) : n.toFixed(1)).replace(/\.0$/, '');
  function rate(bps) {
    bps = +bps || 0;
    if (bps >= 1e9) return trim(bps / 1e9) + 'Gbps';
    if (bps >= 1e6) return trim(bps / 1e6) + 'Mbps';
    if (bps >= 1e3) return trim(bps / 1e3) + 'kbps';
    return Math.round(bps) + 'bps';
  }
  function size(b) {
    b = +b || 0;
    if (b >= 1073741824) return trim(b / 1073741824) + 'GiB';
    if (b >= 1048576) return trim(b / 1048576) + 'MiB';
    if (b >= 1024) return trim(b / 1024) + 'KiB';
    return String(Math.round(b));
  }

  // ---------- IPv4 (kept local so this layer needs nothing from the engine to validate) ----------
  function ipNum(s) {
    const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s);
    if (!m) return null;
    let n = 0;
    for (let i = 1; i < 5; i++) { if (+m[i] > 255) return null; n = n * 256 + +m[i]; }
    return n;
  }
  const ipStr = n => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
  function cidr(s) {
    const m = /^([\d.]+)(?:\/(\d{1,2}))?$/.exec(s);
    if (!m) return null;
    const n = ipNum(m[1]), len = m[2] === undefined ? 32 : +m[2];
    if (n === null || len > 32) return null;
    const block = Math.pow(2, 32 - len);
    return { ip: ipStr(n), n, len, given: m[2] !== undefined, net: ipStr(Math.floor(n / block) * block), lo: Math.floor(n / block) * block, block };
  }

  // ---------- raw access ----------
  const device = (sim, dev) => { const d = sim.state.devs[dev]; if (!d) throw new Error('unknown device ' + dev); return d; };
  const major = d => parseInt(d.version, 10);
  // Raw rows of a path in a cfg object; alias and virtual interface tables point at their source rows.
  function table(cfg, path) {
    const s = S[path];
    if (!s) return [];
    if (path === 'interface') return [].concat(...IF_PATHS.map(p => cfg[p] || []));
    if (s.alias) return (cfg[s.alias] || []).filter(r => own(r, 'poe-out'));
    if (s.virtual) return [];
    if (s.single) return cfg[path] || (cfg[path] = {});
    return cfg[path] || (cfg[path] = []);
  }
  function giveIds(d, cfg) { // rows written straight into the state may lack an id
    for (const p in cfg) if (Array.isArray(cfg[p])) for (const r of cfg[p]) if (!r['.id']) r['.id'] = newId(d, cfg);
  }
  function newId(d, cfg) {
    const used = new Set();
    for (const p in cfg) if (Array.isArray(cfg[p])) for (const r of cfg[p]) used.add(r['.id']);
    let id;
    do { id = '*' + (d.seq = (d.seq || 0) + 1).toString(16).toUpperCase(); } while (used.has(id));
    return id;
  }
  const propDef = (path, prop) => {
    const s = S[path];
    if (s && s.props[prop]) return s.props[prop];
    if (path === 'interface/ethernet') return S['interface/ethernet/poe'].props[prop]; // poe-out can be set from /interface/ethernet too
    if (s && s.alias) return S[s.alias].props[prop];
    return undefined;
  };
  function value(path, row, prop) {
    if (row && row[prop] !== undefined) return row[prop];
    const p = propDef(path, prop);
    return p && p.def !== undefined ? p.def : '';
  }
  const ifNames = cfg => table(cfg, 'interface').map(r => r.name);
  const names = (cfg, path) => table(cfg, path).map(r => r.name);
  const isOff = r => r.disabled === 'yes';

  P.cfg = function (dev, path) { return table(device(this, dev).cfg, path); };
  P.val = function (dev, path, row, prop) {
    if (!row && S[path] && S[path].single) row = this.cfg(dev, path);
    return value(path, row, prop);
  };

  // ---------- validation of one value: returns {v} (normalised) or {e} (error) ----------
  function parseTime(s) {
    let m;
    if (/^\d+$/.test(s)) return +s;
    if ((m = /^(?:(\d+)d ?)?(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(s))) return (+m[1] || 0) * 86400 + +m[2] * 3600 + +m[3] * 60 + (+m[4] || 0);
    if ((m = /^(?:(\d+)w)?(?:(\d+)d)?(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(s)) && s) return (+m[1] || 0) * 604800 + (+m[2] || 0) * 86400 + (+m[3] || 0) * 3600 + (+m[4] || 0) * 60 + (+m[5] || 0);
    return null;
  }
  function spans(s, min, max) { // '10,20-30' -> [[10,10],[20,30]] or null
    const out = [];
    for (const part of String(s).split(',')) {
      const m = /^(\d+)(?:-(\d+))?$/.exec(part.trim());
      if (!m) return null;
      const a = +m[1], b = m[2] === undefined ? a : +m[2];
      if (a < min || b > max || a > b) return null;
      out.push([a, b]);
    }
    return out.length ? out : null;
  }
  function norm(cfg, path, prop, raw) {
    const p = propDef(path, prop);
    if (!p) return { e: 'unknown parameter ' + prop };
    let v = raw === undefined || raw === null ? '' : raw === true ? 'yes' : raw === false ? 'no' : String(raw);
    if (p.t !== 'str' && p.t !== 'script') v = v.trim();
    const noMatch = { e: 'input does not match any value of ' + prop }, bad = { e: 'invalid value for argument ' + prop };
    if (v === '') return p.req || (p.def !== '' && !['ip', 'ips', 'nets', 'str', 'script', 'key'].includes(p.t)) ? (p.t === 'str' ? { e: 'failure: ' + prop + ' can not be empty' } : bad) : { v: '' };
    let neg = '';
    if (['match', 'imatch', 'lmatch', 'ports'].includes(p.t) || p.neg) { const m = /^!\s*/.exec(v); if (m) { neg = '!'; v = v.slice(m[0].length); } }
    let c, m, list;
    switch (p.t) {
      case 'bool':
        if (/^(yes|true)$/.test(v)) return { v: 'yes' };
        return /^(no|false)$/.test(v) ? { v: 'no' } : noMatch;
      case 'num':
        if (!/^-?\d+$/.test(v)) return bad;
        if ((p.min !== undefined && +v < p.min) || (p.max !== undefined && +v > p.max)) return { e: 'value of ' + prop + ' out of range (' + (p.min || 0) + '..' + (p.max === undefined ? 4294967295 : p.max) + ')' };
        return { v: String(+v) };
      case 'ip': return ipNum(v) === null ? bad : { v: ipStr(ipNum(v)) };
      case 'ips': list = csv(v); return list.length && list.every(x => ipNum(x) !== null) ? { v: list.join(',') } : bad;
      case 'cidr': return (c = cidr(v)) ? { v: c.ip + '/' + c.len } : bad;
      case 'net': return (c = cidr(v)) ? { v: c.net + '/' + c.len } : bad;
      case 'nets': list = csv(v).map(cidr); return list.length && list.every(Boolean) ? { v: list.map(x => x.ip + '/' + x.len).join(',') } : bad;
      case 'range': {
        const out = [];
        for (const part of csv(v)) {
          if (part.includes('/')) { // a prefix is accepted and turned into a range, as RouterOS does
            if (!(c = cidr(part))) return bad;
            out.push(c.net + '-' + ipStr(c.lo + c.block - 1));
            continue;
          }
          const [a, b] = part.split('-').map(x => x.trim());
          const x = ipNum(a), y = b === undefined ? x : ipNum(b);
          if (x === null || y === null || part.split('-').length > 2) return bad;
          if (x > y) return { e: 'invalid value for argument ' + prop + ': range start is above its end' };
          out.push(b === undefined ? a : a + '-' + b);
        }
        return out.length ? { v: out.join(',') } : bad;
      }
      case 'match':
        if ((m = /^([\d.]+)\s*-\s*([\d.]+)$/.exec(v))) return ipNum(m[1]) !== null && ipNum(m[2]) !== null && ipNum(m[1]) <= ipNum(m[2]) ? { v: neg + m[1] + '-' + m[2] } : bad;
        if (!(c = cidr(v))) return bad;
        return { v: neg + (c.len === 32 ? c.ip : c.net + '/' + c.len) };
      case 'iface': return ifNames(cfg).includes(v) ? { v } : noMatch;
      case 'ifaces': list = [...new Set(csv(v))]; return list.every(x => ifNames(cfg).includes(x)) ? { v: list.join(',') } : noMatch;
      case 'imatch': return ifNames(cfg).includes(v) ? { v: neg + v } : noMatch;
      case 'lmatch': return names(cfg, 'interface/list').includes(v) ? { v: neg + v } : noMatch;
      case 'ref': return (p.extra || []).includes(v) || names(cfg, p.path).includes(v) ? { v } : noMatch;
      case 'enum':
        if (p.v.includes(v)) return { v: neg + v };
        return p.open && /^[\w.-]+$/.test(v) ? { v } : noMatch;
      case 'enums': list = [...new Set(csv(v))]; return list.length && list.every(x => p.v.includes(x)) ? { v: neg + list.join(',') } : noMatch;
      case 'ports': return spans(v, 0, 65535) ? { v: neg + csv(v).join(',') } : bad;
      case 'vids':
        if (spans(v, 1, 4094)) return { v: csv(v).join(',') };
        return spans(v, 0, 1e9) ? { e: 'value of ' + prop + ' out of range (1..4094)' } : bad;
      case 'mac': m = v.toUpperCase().replace(/-/g, ':'); return /^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(m) ? { v: m } : bad;
      case 'targets': {
        const out = [];
        for (const x of csv(v)) { if ((c = cidr(x))) out.push(c.net + '/' + c.len); else if (ifNames(cfg).includes(x)) out.push(x); else return bad; }
        return out.length ? { v: out.join(',') } : bad;
      }
      case 'time': c = parseTime(v); return c === null ? bad : { v: span(c) };
      case 'rate':
        m = /^(\d+(?:\.\d+)?[kMG]?)(?:\/(\d+(?:\.\d+)?[kMG]?))?$/.exec(v.replace(/K/g, 'k').replace(/m/g, 'M').replace(/g/g, 'G'));
        return m ? { v: m[1] + '/' + (m[2] || m[1]) } : bad;
      case 'key': return /^[A-Za-z0-9+/]{43}=$/.test(v) ? { v } : bad;
      case 'gw': return ipNum(v) !== null || ifNames(cfg).includes(v) ? { v } : bad;
      default: return { v };
    }
  }
  const ALIAS = { 'ip/service': { 'available-from': 'address' } }; // newer v7 name of the same setting
  const plainName = (path, prop) => (ALIAS[path] && ALIAS[path][prop]) || prop;
  function plainProps(path, props) { const o = {}; for (const k in props || {}) o[plainName(path, k)] = props[k]; return o; }
  L.validate = function (sim, dev, path, prop, val) { prop = plainName(path, prop); return norm(device(sim, dev).cfg, path, prop, val).e || null; };

  // ---------- rules that involve the whole row or other rows ----------
  const AUTO_NAME = { 'interface/bridge': 'bridge', 'interface/vlan': 'vlan', 'interface/wireguard': 'wireguard', 'ip/pool': 'pool', 'ip/dhcp-server': 'dhcp', 'queue/simple': 'queue', 'interface/wireguard/peers': 'peer' };
  const NAME_TAKEN = {
    'interface/list': 'failure: already have interface list with such name', 'ip/pool': 'failure: pool with such name exists',
    'ip/dhcp-server': 'failure: dhcp server with such name already exists', 'queue/simple': 'failure: already have queue with such name',
    'user': 'failure: user with the same name already exists', 'interface/wireguard/peers': 'failure: already have peer with such name'
  };
  function vlanLoops(cfg, row) { // a VLAN interface may not end up on itself
    let at = row.interface;
    for (let i = 0; i < 50; i++) {
      if (at === row.name) return true;
      const up = table(cfg, 'interface/vlan').find(r => r !== row && r.name === at);
      if (!up) return false;
      at = up.interface;
    }
    return true;
  }
  function check(cfg, path, row) {
    const others = (S[path].single ? [] : table(cfg, path)).filter(r => r !== row);
    const v = (r, k) => value(path, r, k);
    const same = (...ks) => others.some(r => ks.every(k => v(r, k) === v(row, k)));
    if (IF_PATHS.includes(path) && table(cfg, 'interface').some(r => r !== row && r.name === row.name)) return 'failure: already have interface with such name';
    if (NAME_TAKEN[path] && row.name && same('name')) return NAME_TAKEN[path];
    switch (path) {
      case 'interface/bridge/port': {
        if (same('interface')) return 'failure: device already added as bridge port';
        if (names(cfg, 'interface/bridge').includes(row.interface)) return 'failure: can not add bridge as bridge port';
        if (names(cfg, 'interface/wireguard').includes(row.interface)) return 'failure: can not add non ethernet-like interface as bridge port';
        break;
      }
      case 'interface/bridge/vlan': {
        const a = spans(row['vlan-ids'], 1, 4094) || [];
        if (others.some(r => r.bridge === row.bridge && (spans(r['vlan-ids'], 1, 4094) || []).some(x => a.some(y => x[0] <= y[1] && y[0] <= x[1])))) return 'failure: vlan already added';
        const u = csv(row.untagged);
        if (csv(row.tagged).some(x => u.includes(x))) return 'failure: interface cannot be in tagged and untagged at the same time';
        break;
      }
      case 'interface/vlan':
        if (vlanLoops(cfg, row)) return 'failure: vlan interface can not use itself as interface';
        if (same('interface', 'vlan-id')) return 'failure: already have vlan with such vlan-id on this interface';
        break;
      case 'interface/list/member': if (same('list', 'interface')) return 'failure: already have such entry'; break;
      case 'interface/wireguard/peers': if (same('interface', 'public-key')) return 'failure: already have peer with such public-key on this interface'; break;
      case 'ip/address': if (same('address')) return 'failure: already have such address'; break;
      case 'ip/dhcp-client': if (same('interface')) return 'failure: dhcp-client on that interface already exists'; break;
      case 'ip/dhcp-server': if (same('interface')) return 'failure: dhcp server on that interface already exists'; break;
      case 'ip/dhcp-server/network': if (same('address')) return 'failure: such network already exists'; break;
      case 'ip/dhcp-server/lease':
        if (!row.address && !row['mac-address']) return 'missing value(s) of argument(s) address mac-address';
        if (row.address && same('address')) return 'failure: already have static lease with this IP address';
        if (row['mac-address'] && same('mac-address', 'server')) return 'failure: already have static lease with this MAC address';
        break;
      case 'ip/firewall/address-list': if (same('list', 'address')) return 'failure: already have such entry'; break;
      case 'ip/firewall/filter': case 'ip/firewall/nat': {
        const chain = row.chain, act = v(row, 'action'), proto = v(row, 'protocol');
        if ((row['dst-port'] || row['to-ports']) && proto !== 'tcp' && proto !== 'udp') return 'failure: ports can be specified if proto is tcp,udp';
        if ((row['out-interface'] || row['out-interface-list']) && (chain === 'input' || chain === 'dstnat')) return 'failure: outgoing interface matching not possible in input and prerouting chains';
        if ((row['in-interface'] || row['in-interface-list']) && (chain === 'output' || chain === 'srcnat')) return 'failure: incoming interface matching not possible in output and postrouting chains';
        if (act === 'jump' && !row['jump-target']) return 'failure: jump-target must be specified';
        if (chain === 'dstnat' && (act === 'masquerade' || act === 'src-nat')) return 'failure: masquerade/src-nat action must be in srcnat chain';
        if (chain === 'srcnat' && (act === 'dst-nat' || act === 'redirect')) return 'failure: dst-nat/redirect action must be in dstnat chain';
        break;
      }
      case 'tool/netwatch': if (v(row, 'type') === 'tcp-conn' && !row.port) return 'missing value(s) of argument(s) port'; break;
    }
    return null;
  }

  // ---------- renaming: every reference follows ----------
  function rename(cfg, leases, path, from, to) {
    const isIf = IF_PATHS.includes(path);
    const swap = s => { const n = s[0] === '!' ? '!' : ''; return s.slice(n.length) === from ? n + to : s; };
    for (const p in cfg) {
      const s = S[p];
      if (!s) continue;
      for (const row of Array.isArray(cfg[p]) ? cfg[p] : [cfg[p]]) for (const k in s.props) {
        const d = s.props[k], cur = row[k];
        if (!cur) continue;
        if (d.t === 'ref' && d.path === path && !(d.extra || []).includes(cur)) row[k] = swap(cur);
        else if (d.t === 'lmatch' && path === 'interface/list') row[k] = swap(cur);
        else if (isIf && ['iface', 'imatch', 'gw'].includes(d.t)) row[k] = swap(cur);
        else if (isIf && ['ifaces', 'targets'].includes(d.t)) row[k] = csv(cur).map(swap).join(',');
      }
    }
    if (path === 'ip/dhcp-server') for (const l of leases) if (l.server === from) l.server = to;
  }

  // ---------- applying a change ----------
  class Refuse extends Error {}
  const refuse = m => { throw new Refuse(m); };
  function locate(cfg, path, id) { // -> { path, row } at the source table
    const paths = path === 'interface' ? IF_PATHS : [S[path].alias || path];
    for (const by of ['.id', 'name']) for (const p of paths) {
      const row = table(cfg, p).find(r => r[by] !== undefined && r[by] === id);
      if (row && !(S[path].alias && !own(row, 'poe-out'))) return { path: p, row };
    }
    return null;
  }
  const lastFull = cfg => !table(cfg, 'user').some(u => u.group === 'full' && !isOff(u));

  function assign(cfg, leases, path, row, props, isNew) {
    let deep = isNew;
    for (const k of Object.keys(props)) {
      if (k === '.id' || k === 'numbers') continue;
      const p = propDef(path, k), cur = value(path, row, k);
      if (!p) refuse('unknown parameter ' + k);
      const given = props[k] === undefined || props[k] === null ? '' : String(props[k]);
      if (given === cur && !(isNew && given !== '')) continue; // forms send every field back; untouched ones stay as they are
      if (p.ro) { if (isNew && given === '') continue; refuse('failure: ' + k + ' is read only'); }
      const r = norm(cfg, path, k, props[k]);
      if (r.e) refuse(r.e);
      if (k === 'name' && !isNew && (S[path].iftype || path === 'interface/ethernet' || ['interface/list', 'ip/pool', 'ip/dhcp-server'].includes(path)) && row.name !== r.v) {
        const old = row.name;
        if (table(cfg, IF_PATHS.includes(path) ? 'interface' : path).some(x => x !== row && x.name === r.v)) refuse(NAME_TAKEN[path] || 'failure: already have interface with such name');
        row.name = r.v;
        rename(cfg, leases, path, old, r.v);
        continue;
      }
      if (r.v === '') delete row[k]; else row[k] = r.v;
      if (k !== 'comment' && k !== 'disabled') deep = true;
    }
    if (deep) { const e = check(cfg, path, row); if (e) refuse(e); }
  }

  // Performs op on the (cloned) cfg; throws Refuse with a RouterOS-like message.
  function perform(d, cfg, leases, op) {
    const path = op.path, s = S[path], props = op.props || {}, ids = op.ids || [];
    if (!s) refuse('bad command name ' + path);
    if (s.minVersion && major(d) < s.minVersion) refuse('bad command name ' + path.split('/').find((x, i, a) => S[a.slice(0, i + 1).join('/')] && S[a.slice(0, i + 1).join('/')].minVersion));
    const noSuch = () => refuse('no such item');
    const find = id => locate(cfg, path, id) || noSuch();
    if (s.single) {
      if (op.verb !== 'set') refuse('bad command name ' + op.verb);
      if (s.readonly) refuse('bad command name set');
      assign(cfg, leases, path, table(cfg, path), props, false);
      return null;
    }
    if (s.readonly) refuse('bad command name ' + op.verb);
    if (op.verb !== 'add' && !ids.length) noSuch();
    switch (op.verb) {
      case 'add': {
        if (s.fixed || s.virtual) refuse('bad command name add');
        const rows = table(cfg, path), row = {}, given = { ...props };
        if (AUTO_NAME[path] && !given.name) { // RouterOS picks a free name itself
          const taken = s.iftype ? ifNames(cfg) : names(cfg, path);
          let n = 1; while (taken.includes(AUTO_NAME[path] + n)) n++;
          given.name = AUTO_NAME[path] + n;
        }
        const missing = Object.keys(s.props).filter(k => s.props[k].req && (given[k] === undefined || given[k] === null || given[k] === ''));
        if (missing.length) refuse('missing value(s) of argument(s) ' + missing.join(' '));
        let at = rows.length;
        if (s.ordered && op.before !== undefined && op.before !== null) { at = rows.findIndex(r => r['.id'] === op.before); if (at < 0) noSuch(); }
        row['.id'] = newId(d, cfg);
        rows.splice(at, 0, row);
        assign(cfg, leases, path, row, given, true);
        return row['.id'];
      }
      case 'set': case 'comment': case 'enable': case 'disable': {
        const want = op.verb === 'enable' ? { disabled: 'no' } : op.verb === 'disable' ? { disabled: 'yes' } : op.verb === 'comment' ? { comment: props.comment || '' } : props;
        for (const id of ids) {
          const t = find(id);
          if (own(want, 'disabled') && !propDef(t.path, 'disabled')) refuse('bad command name ' + (op.verb === 'set' ? 'disabled' : op.verb));
          if (own(want, 'comment') && !propDef(t.path, 'comment')) refuse(op.verb === 'comment' ? 'bad command name comment' : 'unknown parameter comment');
          assign(cfg, leases, t.path, t.row, want, false);
          if (t.path === 'user' && lastFull(cfg)) refuse('failure: there must be at least one enabled user with full rights');
        }
        return ids[0];
      }
      case 'remove': {
        for (const t of ids.map(find)) {
          if (S[t.path].fixed) refuse(path === 'interface' ? 'failure: can not remove ' + t.row.name + ', it is a physical port' : 'bad command name remove');
          cfg[t.path] = cfg[t.path].filter(r => r !== t.row);
        }
        if (path === 'user' && lastFull(cfg)) refuse('failure: there must be at least one enabled user with full rights');
        return ids[0];
      }
      case 'move': {
        if (!s.ordered) refuse('bad command name move');
        const moving = ids.map(id => find(id).row), rows = table(cfg, path);
        let to = op.before === undefined || op.before === null ? null : find(op.before).row;
        if (to && moving.includes(to)) to = rows.slice(rows.indexOf(to)).find(r => !moving.includes(r)) || null;
        const rest = rows.filter(r => !moving.includes(r));
        rest.splice(to ? rest.indexOf(to) : rest.length, 0, ...moving);
        cfg[path] = rest;
        return ids[0];
      }
    }
    refuse('bad command name ' + op.verb);
  }

  // Copies tables (path -> new content) into the live cfg, keeping the row objects that survive.
  function write(live, next) {
    for (const p in next) {
      if (next[p] === undefined) { delete live[p]; continue; }
      if (!Array.isArray(next[p])) { const o = live[p] || (live[p] = {}); for (const k in o) delete o[k]; Object.assign(o, next[p]); continue; }
      const old = live[p] || (live[p] = []), byId = new Map(old.map(r => [r['.id'], r]));
      const rows = next[p].map(r => {
        const keep = byId.get(r['.id']);
        if (!keep) return { ...r };
        for (const k in keep) if (!own(r, k)) delete keep[k];
        return Object.assign(keep, r);
      });
      old.splice(0, old.length, ...rows);
    }
  }

  // ---------- per-device history and Safe Mode (kept outside the saved state) ----------
  const metas = new WeakMap();
  function meta(sim, dev) {
    let m = metas.get(sim);
    if (!m || m.state !== sim.state) metas.set(sim, m = { state: sim.state, dev: {}, t0: L.now() });
    return m.dev[dev] || (m.dev[dev] = { undo: [], redo: [], safe: null });
  }
  const NOUN = {
    'interface/ethernet': 'interface', 'interface/bridge': 'bridge', 'interface/bridge/port': 'bridge port', 'interface/bridge/vlan': 'bridge vlan',
    'interface/vlan': 'vlan interface', 'interface/list': 'interface list', 'interface/list/member': 'interface list member', 'interface/wireguard': 'wireguard interface',
    'interface/wireguard/peers': 'wireguard peer', 'interface/ethernet/poe': 'poe settings', 'ip/address': 'address', 'ip/route': 'route', 'ip/dns': 'dns settings', 'ip/dns/static': 'static dns entry',
    'ip/pool': 'pool', 'ip/dhcp-client': 'dhcp client', 'ip/dhcp-server': 'dhcp server', 'ip/dhcp-server/network': 'dhcp network', 'ip/dhcp-server/lease': 'dhcp lease',
    'ip/firewall/filter': 'filter rule', 'ip/firewall/nat': 'nat rule', 'ip/firewall/address-list': 'address list entry', 'ip/service': 'ip service',
    'queue/simple': 'simple queue', 'tool/netwatch': 'netwatch entry', 'system/identity': 'system identity', 'user': 'user', 'file': 'file', 'interface': 'interface'
  };
  const PAST = { add: 'added', remove: 'removed', move: 'moved' };
  function log(sim, dev, topics, message) {
    if (typeof sim.log === 'function') return sim.log(dev, topics, message);
    const d = device(sim, dev);
    (d.log || (d.log = [])).push({ t: L.now(), topics, message });
  }
  const reaches = (sim, dev) => typeof sim.adminReach === 'function' && !!sim.adminReach(dev).ok;
  // Runs a change; every device in Safe Mode that the admin PC loses because of it goes back to where Safe Mode began.
  function guarded(sim, change) {
    const watch = Object.keys(sim.state.devs).filter(x => meta(sim, x).safe && reaches(sim, x));
    change();
    sim.changed();
    const lost = watch.filter(x => meta(sim, x).safe && !reaches(sim, x));
    for (const x of lost) dropSafe(sim, x, 'admin session lost, Safe Mode changes undone (a real router can take several minutes to notice)');
    if (lost.length) sim.changed();
    return lost;
  }
  const REAL_WAIT = 'The simulator undoes this at once. A real router first has to notice that the session is gone, which can take several minutes (up to about 15).';
  function dropSafe(sim, dev, message) {
    const m = meta(sim, dev), d = device(sim, dev), snap = JSON.parse(m.safe.cfg);
    for (const p in d.cfg) if (!own(snap, p)) snap[p] = Array.isArray(d.cfg[p]) ? [] : {};
    write(d.cfg, snap);
    m.undo.length = Math.min(m.undo.length, m.safe.depth);
    m.redo = [];
    m.safe = null;
    log(sim, dev, 'system,info', message);
  }

  P.apply = function (dev, op) {
    const d = device(this, dev), setup = op.by === 'setup';
    op = { ...op, props: plainProps(op.path, op.props), ids: op.ids ? [].concat(op.ids) : [] };
    if (op.path === 'file' && op.verb === 'remove') return removeFiles(this, dev, op);
    giveIds(d, d.cfg);
    const dynLeases = op.path === 'ip/dhcp-server/lease' ? op.ids.filter(id => /^dyn:/.test(id)) : [];
    if (dynLeases.length && op.verb === 'remove') return removeLeases(this, dev, op, dynLeases);
    if (op.ids.some(id => /^dyn:/.test(id))) return { ok: false, error: 'failure: can not change dynamic entry' };
    const next = clone(d.cfg), leases = clone(d.leases || []);
    let id;
    try { id = perform(d, next, leases, op); }
    catch (e) { if (e instanceof Refuse) return { ok: false, error: e.message }; throw e; }
    const cmd = this.toCmd(dev, op);
    const before = {}, after = {};
    for (const p in next) {
      const a = JSON.stringify(d.cfg[p]), b = JSON.stringify(next[p]);
      if (a !== b) { before[p] = a; after[p] = b; }
    }
    if (!Object.keys(after).length) return { ok: true, id, cmd };
    const commit = () => {
      write(d.cfg, parseAll(after));
      if (d.leases) d.leases.forEach((l, i) => { if (l.server !== leases[i].server) l.server = leases[i].server; });
    };
    if (setup) { commit(); this.changed(); return { ok: true, id, cmd }; }
    const what = (NOUN[op.path] || 'item') + ' ' + (PAST[op.verb] || 'changed');
    const lost = guarded(this, () => {
      commit();
      const m = meta(this, dev);
      m.undo.push({ action: what, by: op.by || 'winbox', t: L.now(), cmd, before, after });
      if (m.undo.length > 100) { m.undo.shift(); if (m.safe && m.safe.depth) m.safe.depth--; }
      m.redo = [];
      log(this, dev, 'system,info', what + ' by admin');
    });
    return lost.includes(dev) ? { ok: true, id, cmd, rolledBack: true, note: REAL_WAIT } : { ok: true, id, cmd };
  };
  const parseAll = o => { const r = {}; for (const p in o) r[p] = o[p] === undefined ? undefined : JSON.parse(o[p]); return r; };

  function removeFiles(sim, dev, op) {
    const d = device(sim, dev), live = sim.rows(dev, 'file').filter(r => op.ids.includes(r.id) || op.ids.includes(r.props.name));
    if (!op.ids.length || live.length < op.ids.length) return { ok: false, error: 'no such item' };
    const cmd = sim.toCmd(dev, op);
    d.files = d.files.filter(f => !live.some(r => r.src === f));
    if (op.by !== 'setup') log(sim, dev, 'system,info', 'file removed by admin');
    sim.changed();
    return { ok: true, id: op.ids[0], cmd };
  }
  function removeLeases(sim, dev, op, ids) { // a dynamic lease can be deleted; the client simply asks again
    if (ids.length < op.ids.length) return { ok: false, error: 'failure: remove dynamic and static leases separately' };
    const d = device(sim, dev), cmd = sim.toCmd(dev, op), before = d.leases.length;
    d.leases = d.leases.filter(l => !ids.includes(leaseId(l)));
    if (d.leases.length === before) return { ok: false, error: 'no such item' };
    if (op.by !== 'setup') log(sim, dev, 'system,info', 'dhcp lease removed by admin');
    sim.changed();
    return { ok: true, id: ids[0], cmd };
  }

  // ---------- undo, redo, Safe Mode ----------
  function step(sim, dev, from, to, key) {
    const m = meta(sim, dev), e = m[from].pop();
    if (!e) return { ok: false, error: 'nothing to ' + (from === 'undo' ? 'undo' : 'redo') };
    const lost = guarded(sim, () => {
      write(device(sim, dev).cfg, parseAll(e[key]));
      m[to].push(e);
      log(sim, dev, 'system,info', (from === 'undo' ? 'undo: ' : 'redo: ') + e.action + ' by admin');
    });
    return { ok: true, action: e.action, cmd: e.cmd, ...(lost.includes(dev) ? { rolledBack: true, note: REAL_WAIT } : {}) };
  }
  P.undo = function (dev) {
    const m = meta(this, dev);
    if (m.safe && m.undo.length < m.safe.depth) m.safe.depth = m.undo.length;
    return step(this, dev, 'undo', 'redo', 'before');
  };
  P.redo = function (dev) { return step(this, dev, 'redo', 'undo', 'after'); };
  P.canUndo = function (dev) { return meta(this, dev).undo.length > 0; };
  P.canRedo = function (dev) { return meta(this, dev).redo.length > 0; };
  P.history = function (dev) { // newest first; redoable entries (already undone) on top
    const m = meta(this, dev), show = (e, flag) => ({ action: e.action, by: e.by, t: e.t, cmd: e.cmd, flag });
    return m.redo.map(e => show(e, 'R')).concat(m.undo.slice().reverse().map(e => show(e, 'U')));
  };
  P.safe = function (dev) { return !!meta(this, dev).safe; };
  P.safeStart = function (dev) {
    const m = meta(this, dev);
    if (m.safe) return { ok: true };
    m.safe = { cfg: JSON.stringify(device(this, dev).cfg), depth: m.undo.length };
    this.changed();
    return { ok: true };
  };
  P.safeRelease = function (dev) { meta(this, dev).safe = null; this.changed(); return { ok: true }; };
  P.safeUndo = function (dev) {
    if (!meta(this, dev).safe) return { ok: false, error: 'Safe Mode is not on' };
    dropSafe(this, dev, 'Safe Mode changes undone by admin');
    this.changed();
    return { ok: true };
  };

  // ---------- equivalent command ----------
  const quote = v => {
    v = String(v);
    return v !== '' && /^[\w.:/,!*-]+$/.test(v) ? v : '"' + v.replace(/[\\"$]/g, '\\$&').replace(/\r?\n/g, '\\n') + '"';
  };
  const KEYS = { // properties that identify a row best, tried in order until one is unique
    'interface/bridge/port': [['interface']], 'interface/bridge/vlan': [['vlan-ids'], ['bridge', 'vlan-ids']], 'interface/list/member': [['list', 'interface']],
    'interface/wireguard/peers': [['name'], ['comment'], ['public-key']], 'ip/address': [['address'], ['address', 'interface']], 'ip/route': [['dst-address'], ['dst-address', 'gateway'], ['dst-address', 'gateway', 'distance']],
    'ip/dns/static': [['name'], ['name', 'address']], 'ip/dhcp-client': [['interface']], 'ip/dhcp-server/network': [['address']], 'ip/dhcp-server/lease': [['mac-address'], ['address']],
    'ip/firewall/filter': [['comment']], 'ip/firewall/nat': [['comment']], 'ip/firewall/address-list': [['list', 'address']], 'tool/netwatch': [['name'], ['host'], ['comment'], ['host', 'type']]
  };
  function selector(sim, dev, op) {
    const path = op.path, cfg = device(sim, dev).cfg;
    const live = op.by === 'setup' && !S[path].virtual ? table(cfg, path).map(r => ({ id: r['.id'], props: r })) : sim.rows(dev, path);
    const hit = op.ids.map(id => live.find(r => r.id === id) || live.find(r => r.props.name === id)).filter(Boolean);
    if (hit.length < op.ids.length || !hit.length) return op.ids.join(',');
    if (!KEYS[path] && hit.every(r => r.props.name)) return hit.map(r => quote(r.props.name)).join(',');
    if (hit.length === 1) for (const ks of KEYS[path] || []) {
      const get = (r, k) => r.props[k] === undefined ? value(path, r.props, k) : r.props[k];
      if (ks.every(k => get(hit[0], k)) && live.filter(r => ks.every(k => get(r, k) === get(hit[0], k))).length === 1) return '[find ' + ks.map(k => k + '=' + quote(get(hit[0], k))).join(' ') + ']';
    }
    return hit.map(r => live.indexOf(r)).join(',');
  }
  P.toCmd = function (dev, op) {
    const d = device(this, dev), s = S[op.path], v6 = major(d) < 7;
    op = { ...op, props: plainProps(op.path, op.props), ids: op.ids ? [].concat(op.ids) : [] };
    const verb = op.verb === 'comment' ? 'set' : op.verb;
    const head = v6 ? '/' + op.path.replace(/\//g, ' ') + ' ' + verb : '/' + op.path + '/' + verb;
    const known = Object.keys(s.props), props = op.verb === 'comment' ? { comment: (op.props || {}).comment || '' } : op.props || {};
    const rank = k => { const i = known.indexOf(k); return i < 0 ? 999 : i; };
    const args = verb === 'add' || verb === 'set' ? Object.keys(props).filter(k => k[0] !== '.' && k !== 'numbers' && props[k] !== undefined && props[k] !== null)
      .filter(k => verb === 'set' || (props[k] !== '' && (String(props[k]) !== (propDef(op.path, k) || {}).def || (k === 'action' && op.path.startsWith('ip/firewall/')))))
      .sort((a, b) => rank(a) - rank(b)).map(k => k + '=' + quote(props[k] === true ? 'yes' : props[k] === false ? 'no' : props[k])) : [];
    const parts = [head];
    if (verb !== 'add' && !s.single) parts.push(selector(this, dev, op));
    parts.push(...args);
    if (op.before !== undefined && op.before !== null && (verb === 'add' || verb === 'move')) parts.push((verb === 'add' ? 'place-before=' : 'destination=') + selector(this, dev, { path: op.path, ids: [op.before], by: op.by }));
    return parts.join(' ');
  };

  // ---------- live rows ----------
  const leaseId = l => 'dyn:lease:' + (l['mac-address'] || '') + ':' + l.address;
  const call = (sim, fn, ...a) => typeof sim[fn] === 'function' ? sim[fn](...a) : undefined;
  const text = v => v === undefined || v === null ? '' : String(v);

  function base(path, row) { // every schema property with its default, then whatever else the row holds
    const props = {}, s = S[path];
    for (const k in s.props) props[k] = value(path, row, k);
    for (const k in row) if (k !== '.id') props[k] = row[k];
    return props;
  }
  function broken(cfg, path, props) { // refers to something that no longer exists
    for (const k in S[path].props) {
      const v = text(props[k]).replace(/^!/, ''), p = S[path].props[k];
      if (!v) continue;
      if ((p.t === 'iface' || p.t === 'imatch') && !ifNames(cfg).includes(v)) return true;
      if (p.t === 'lmatch' && !names(cfg, 'interface/list').includes(v)) return true;
      if (p.t === 'ref' && !(p.extra || []).includes(v) && !names(cfg, p.path).includes(v)) return true;
      if (p.t === 'targets' && csv(v).some(x => !cidr(x) && !ifNames(cfg).includes(x))) return true;
    }
    return false;
  }
  function make(path, id, props, o) {
    o = o || {};
    const on = { X: props.disabled === 'yes', I: o.invalid && props.disabled !== 'yes', D: o.dyn, ...o.on };
    let flags = '';
    for (const f of S[path].flags || '') if (on[f]) flags += f;
    return { id, props, flags, dyn: !!o.dyn, src: o.src || null, invalid: !!o.invalid, ...(o.raw ? { raw: o.raw } : {}) };
  }

  const LIVE = {
    'interface': (sim, dev, cfg) => ifaceRows(sim, dev, cfg, 'interface', IF_PATHS),
    'interface/ethernet': (sim, dev, cfg) => ifaceRows(sim, dev, cfg, 'interface/ethernet', ['interface/ethernet']),
    'interface/bridge': (sim, dev, cfg) => ifaceRows(sim, dev, cfg, 'interface/bridge', ['interface/bridge']),
    'interface/vlan': (sim, dev, cfg) => ifaceRows(sim, dev, cfg, 'interface/vlan', ['interface/vlan']),
    'interface/wireguard': (sim, dev, cfg) => ifaceRows(sim, dev, cfg, 'interface/wireguard', ['interface/wireguard']),
    'interface/ethernet/poe': (sim, dev, cfg) => table(cfg, 'interface/ethernet/poe').map(row => {
      const props = {};
      for (const k in S['interface/ethernet/poe'].props) props[k] = value('interface/ethernet/poe', row, k);
      const p = call(sim, 'poe', dev, row['default-name'] || row.name) || {};
      Object.assign(props, { 'default-name': row['default-name'] || row.name, comment: row.comment || '', disabled: row.disabled || 'no', 'poe-out-status': text(p.status) });
      if (p.status === 'powered-on') Object.assign(props, { 'poe-out-voltage': trim(+p.volts) + 'V', 'poe-out-current': Math.round(p.amps * 1000) + 'mA', 'poe-out-power': trim(+p.watts) + 'W' });
      return make('interface/ethernet/poe', row['.id'], props, { src: row });
    }),
    'interface/bridge/port': (sim, dev, cfg) => {
      const up = running(sim, dev);
      return table(cfg, 'interface/bridge/port').map(row => {
        const props = base('interface/bridge/port', row), invalid = broken(cfg, 'interface/bridge/port', props);
        props.role = props.disabled === 'yes' || invalid ? '' : up(row.interface) ? 'designated-port' : 'disabled-port';
        return make('interface/bridge/port', row['.id'], props, { src: row, invalid });
      });
    },
    'interface/bridge/vlan': bridgeVlans,
    'interface/wireguard/peers': (sim, dev, cfg) => {
      const live = call(sim, 'wgPeers', dev) || [];
      return table(cfg, 'interface/wireguard/peers').map(row => {
        const path = 'interface/wireguard/peers', props = base(path, row), l = live.find(x => x.row === row || (x.row && x.row['.id'] === row['.id'])) || {};
        const h = l.handshake;
        props['last-handshake'] = !l.up && !h ? '' : typeof h === 'number' ? span(h) : text(h);
        return make(path, row['.id'], props, { src: row, invalid: broken(cfg, path, props), raw: { up: !!l.up, reason: l.reason || '' } });
      });
    },
    'ip/address': (sim, dev, cfg) => {
      const path = 'ip/address', live = call(sim, 'addrs', dev) || [], out = [];
      for (const row of table(cfg, path)) {
        const props = base(path, row), c = cidr(row.address), l = live.find(a => a.row === row) || {};
        props.network = c ? c.net : '';
        out.push(make(path, row['.id'], props, { src: row, invalid: !!l.invalid || broken(cfg, path, props) }));
      }
      for (const a of live) if (a.dyn) out.push(make(path, 'dyn:addr:' + a.interface, { address: a.address, network: a.network || (cidr(a.address) || {}).net, interface: a.interface, disabled: 'no', comment: '' }, { dyn: true }));
      return out;
    },
    'ip/route': (sim, dev, cfg) => {
      const path = 'ip/route', live = call(sim, 'routes', dev) || [], out = [];
      for (const row of table(cfg, path)) {
        const props = base(path, row), l = live.find(r => r.row === row) || {};
        props['immediate-gw'] = l.active && l.iface ? (ipNum(props.gateway) === null ? props.gateway : props.gateway + '%' + l.iface) : '';
        out.push(make(path, row['.id'], props, { src: row, invalid: ipNum(props.gateway) === null && !ifNames(cfg).includes(props.gateway), on: { A: l.active, s: true } }));
      }
      for (const r of live) if (r.dyn || r.connected || r.dhcp) {
        const gw = text(r.gateway || r.iface);
        out.push(make(path, 'dyn:route:' + r.dst + ':' + gw, { 'dst-address': r.dst, gateway: gw, distance: text(r.distance), 'check-gateway': 'none', 'immediate-gw': r.active && r.iface ? (gw === r.iface ? gw : gw + '%' + r.iface) : '', disabled: 'no', comment: '' }, { dyn: true, on: { A: r.active, C: r.connected, d: r.dhcp } }));
      }
      const key = r => cidr(r.props['dst-address']) || { lo: 0, len: 0 };
      return out.map((r, i) => [r, i]).sort((a, b) => key(a[0]).lo - key(b[0]).lo || key(a[0]).len - key(b[0]).len || a[0].props.distance - b[0].props.distance || a[1] - b[1]).map(x => x[0]);
    },
    'ip/dhcp-client': (sim, dev, cfg) => table(cfg, 'ip/dhcp-client').map(row => {
      const path = 'ip/dhcp-client', props = base(path, row), l = call(sim, 'dhcpClient', dev, row) || {};
      Object.assign(props, { status: isOff(row) ? 'stopped' : text(l.status), address: text(l.address), gateway: text(l.gateway), 'dhcp-server': text(l.server), 'primary-dns': text((l.dns || [])[0]) });
      return make(path, row['.id'], props, { src: row, invalid: l.status === 'invalid' || broken(cfg, path, props) });
    }),
    'ip/dhcp-server': (sim, dev, cfg) => table(cfg, 'ip/dhcp-server').map(row => {
      const path = 'ip/dhcp-server', props = base(path, row), why = call(sim, 'serverInvalid', dev, row) || '';
      return make(path, row['.id'], props, { src: row, invalid: !!why || broken(cfg, path, props), raw: { reason: why } });
    }),
    'ip/dhcp-server/lease': (sim, dev, cfg) => {
      const path = 'ip/dhcp-server/lease', rows = table(cfg, path);
      const live = call(sim, 'leases', dev) || (device(sim, dev).leases || []).map(l => ({ ...l, status: 'bound', dyn: true, row: l }));
      const seen = l => l.seen ? span((L.now() - l.seen) / 1000) : l.status === 'bound' ? '0s' : 'never';
      return rows.map(row => {
        const props = base(path, row), l = live.find(x => x.row === row) || { status: 'waiting' };
        props['host-name'] = text(l['host-name']) || props['host-name'];
        props.status = isOff(row) ? '' : l.status;
        props['last-seen'] = seen(l);
        if (l.status === 'bound') props['active-address'] = row.address || text(l.address);
        return make(path, row['.id'], props, { src: row, invalid: broken(cfg, path, props) });
      }).concat(live.filter(l => l.dyn).map(l => make(path, leaseId(l), {
        address: text(l.address), 'mac-address': text(l['mac-address']), server: text(l.server), 'host-name': text(l['host-name']), status: l.status, 'last-seen': seen(l), 'active-address': text(l.address), disabled: 'no', comment: ''
      }, { dyn: true })));
    },
    'ip/firewall/filter': (sim, dev, cfg) => fwRows(sim, dev, cfg, 'filter'),
    'ip/firewall/nat': (sim, dev, cfg) => fwRows(sim, dev, cfg, 'nat'),
    'ip/neighbor': (sim, dev) => (call(sim, 'neighbors', dev) || []).map((n, i) => make('ip/neighbor', 'dyn:nbr:' + i, {
      interface: text(n.interface || n.iface), address: text(n.address || n.ip), 'mac-address': text(n['mac-address'] || n.mac), identity: text(n.identity), version: text(n.version), board: text(n.board || n.model)
    }, { dyn: true })),
    'ip/arp': (sim, dev) => (call(sim, 'arp', dev) || []).map(a => {
      const p = { address: text(a.address || a.ip), 'mac-address': text(a['mac-address'] || a.mac), interface: text(a.interface || a.iface) };
      if (a.status) p.status = text(a.status);
      return make('ip/arp', 'dyn:arp:' + p.address + ':' + p.interface, p, { dyn: true, on: { C: !!p['mac-address'] } });
    }),
    'queue/simple': (sim, dev, cfg) => table(cfg, 'queue/simple').map(row => {
      const path = 'queue/simple', props = base(path, row), q = (!isOff(row) && call(sim, 'queueRate', dev, row)) || { up: 0, down: 0 };
      props.rate = rate(q.up) + '/' + rate(q.down);
      return make(path, row['.id'], props, { src: row, invalid: broken(cfg, path, props), raw: { up: q.up, down: q.down } });
    }),
    'tool/netwatch': (sim, dev, cfg) => {
      const path = 'tool/netwatch', live = call(sim, 'netwatch', dev) || [];
      return table(cfg, path).map(row => {
        const props = base(path, row), l = live.find(x => x.row === row || (x.row && x.row['.id'] === row['.id'])) || {};
        props.status = isOff(row) ? '' : l.status || 'unknown';
        props.since = l.since && !isOff(row) ? (typeof l.since === 'number' ? stamp(l.since) : text(l.since)) : '';
        return make(path, row['.id'], props, { src: row });
      });
    },
    'system/resource': (sim, dev) => {
      const d = device(sim, dev), m = meta(sim, dev), hw = HW[d.model] || HW.other, up = (L.now() - (d.boot || m.boot || (m.boot = metas.get(sim).t0 - hw.up * 1000))) / 1000;
      const wan = call(sim, 'wan', dev), load = Math.min(96, Math.round(hw.idle + (wan ? (+wan.util > 1.5 ? wan.util / 100 : +wan.util || 0) * 18 : 0)));
      return [make('system/resource', '*0', {
        uptime: span(up), version: d.version + ' (' + (major(d) < 7 ? 'long-term' : 'stable') + ')', 'free-memory': size(hw.mem * 0.78 * 1048576), 'total-memory': size(hw.mem * 1048576),
        cpu: hw.cpu, 'cpu-count': String(hw.cores), 'cpu-load': load + '%', 'free-hdd-space': size(hw.hdd * 0.7 * 1048576), 'total-hdd-space': size(hw.hdd * 1048576),
        'architecture-name': hw.arch, 'board-name': d.model, platform: 'MikroTik'
      }, { raw: { uptime: up, cpu: load, memUsed: 22 } })];
    },
    'ip/dns': (sim, dev, cfg) => {
      const row = table(cfg, 'ip/dns'), props = base('ip/dns', row);
      props['dynamic-servers'] = ((call(sim, 'dnsServers', dev) || {}).dynamic || []).join(',');
      return [make('ip/dns', '*0', props, { src: row })];
    },
    'file': (sim, dev) => (device(sim, dev).files || []).map((f, i) => make('file', f['.id'] || 'file:' + (f.name || i), {
      name: text(f.name), type: text(f.type), size: typeof f.size === 'number' ? size(f.size) : text(f.size), 'last-modified': f['last-modified'] ? text(f['last-modified']) : f.t ? stamp(f.t) : ''
    }, { src: f })),
    'log': (sim, dev) => {
      const today = date(L.now()), n = device(sim, dev).log || [];
      return n.map((l, i) => make('log', 'log:' + i, { time: date(l.t) === today ? clock(l.t) : stamp(l.t).slice(5), topics: text(l.topics), message: text(l.message) }, { src: l, raw: { t: l.t } }));
    }
  };
  const HW = {
    'CCR2004-16G-2S+': { cpu: 'ARM64', cores: 4, mem: 4096, hdd: 128, arch: 'arm64', idle: 3, up: 3546120 },
    'RB5009UPr+S+': { cpu: 'ARM64', cores: 4, mem: 1024, hdd: 1024, arch: 'arm64', idle: 2, up: 1213800 },
    'CRS328-24P-4S+': { cpu: 'ARMv7', cores: 1, mem: 512, hdd: 16, arch: 'arm', idle: 6, up: 8640720 },
    other: { cpu: 'ARM', cores: 1, mem: 256, hdd: 16, arch: 'arm', idle: 4, up: 86400 }
  };

  function running(sim, dev) {
    const live = call(sim, 'ifaces', dev);
    if (!live) return () => true;
    const up = new Set(live.filter(i => i.running && !i.disabled).map(i => i.name));
    return n => up.has(n);
  }
  function ifaceRows(sim, dev, cfg, path, sources) {
    const live = new Map((call(sim, 'ifaces', dev) || []).map(i => [i.name, i])), out = [];
    for (const src of sources) for (const row of table(cfg, src)) {
      const l = live.get(row.name) || {}, props = base(src, row);
      props.type = IF_TYPE[src];
      props['mac-address'] = props['mac-address'] || text(l.mac);
      props.tx = rate(l.tx); props.rx = rate(l.rx);
      props.running = l.running ? 'yes' : 'no';
      if (src === 'interface/ethernet') props.status = l.running ? 'link-ok' : 'no-link';
      if (l.master) props.master = text(l.master);
      if (src === 'interface/wireguard') props['public-key'] = row['public-key'] || text(call(sim, 'wgKey', dev, row));
      out.push(make(path, row['.id'], props, { src: row, invalid: src === 'interface/vlan' && broken(cfg, src, props), on: { R: l.running && !isOff(row), S: !!l.slave }, raw: { tx: l.tx || 0, rx: l.rx || 0 } }));
    }
    return out;
  }
  function fwRows(sim, dev, cfg, kind) {
    const path = 'ip/firewall/' + kind;
    return table(cfg, path).map(row => {
      const props = base(path, row), hit = call(sim, 'fwHits', dev, kind, row['.id']) || { packets: 0, bytes: 0 };
      props.bytes = size(hit.bytes); props.packets = String(Math.round(hit.packets));
      return make(path, row['.id'], props, { src: row, invalid: broken(cfg, path, props), raw: { bytes: hit.bytes, packets: hit.packets } });
    });
  }
  function bridgeVlans(sim, dev, cfg) {
    const path = 'interface/bridge/vlan', up = running(sim, dev), out = [], rows = table(cfg, path);
    const byPvid = br => { // pvid -> member names that send this VLAN untagged
      const map = new Map(), put = (pvid, name) => map.set(+pvid, (map.get(+pvid) || []).concat(name));
      if (!br || isOff(br) || value('interface/bridge', br, 'vlan-filtering') !== 'yes') return map;
      if (value('interface/bridge', br, 'frame-types') !== 'admit-only-vlan-tagged') put(value('interface/bridge', br, 'pvid'), br.name);
      for (const p of table(cfg, 'interface/bridge/port')) if (p.bridge === br.name && !isOff(p) && value('interface/bridge/port', p, 'frame-types') !== 'admit-only-vlan-tagged') put(value('interface/bridge/port', p, 'pvid'), p.interface);
      return map;
    };
    const covered = new Set();
    for (const row of rows) {
      const props = base(path, row), br = table(cfg, 'interface/bridge').find(b => b.name === row.bridge), ids = spans(row['vlan-ids'], 1, 4094) || [];
      const active = br && !isOff(br) && !isOff(row) && value('interface/bridge', br, 'vlan-filtering') === 'yes', un = [];
      if (active) {
        un.push(...csv(row.untagged));
        for (const [pvid, list] of byPvid(br)) if (ids.some(([a, b]) => pvid >= a && pvid <= b)) { un.push(...list); covered.add(row.bridge + ':' + pvid); }
      }
      const tagged = csv(row.tagged);
      props['current-tagged'] = active ? tagged.filter(up).join(',') : '';
      props['current-untagged'] = [...new Set(un)].filter(n => up(n) && !tagged.includes(n)).join(',');
      out.push(make(path, row['.id'], props, { src: row, invalid: broken(cfg, path, props) }));
    }
    for (const br of table(cfg, 'interface/bridge')) for (const [pvid, list] of [...byPvid(br)].sort((a, b) => a[0] - b[0])) {
      const live = list.filter(up);
      if (covered.has(br.name + ':' + pvid) || !live.length) continue;
      out.push(make(path, 'dyn:vlan:' + br.name + ':' + pvid, { bridge: br.name, 'vlan-ids': String(pvid), tagged: '', untagged: '', 'current-tagged': '', 'current-untagged': live.join(','), disabled: 'no', comment: 'added by pvid' }, { dyn: true }));
    }
    return out;
  }
  P.rows = function (dev, path) {
    const s = S[path], d = device(this, dev);
    if (!s) return [];
    giveIds(d, d.cfg);
    if (s.minVersion && major(d) < s.minVersion) return [];
    if (LIVE[path]) return LIVE[path](this, dev, d.cfg);
    const raw = table(d.cfg, path);
    if (s.single) return [make(path, '*0', base(path, raw), { src: raw })];
    return raw.map(row => { const props = base(path, row); return make(path, row['.id'], props, { src: row, invalid: broken(d.cfg, path, props) }); });
  };

  // Meaning of a flag letter: it differs per menu. `letter` is one of row.flags.
  const FLAG_TEXT = { 'interface/bridge/port': { I: 'inactive' }, 'ip/route': { I: 'inactive' }, 'ip/arp': { C: 'complete' } };
  L.flagText = (path, letter, dev) => (FLAG_TEXT[path] || {})[letter] || (path === 'ip/route' && { c: 'connect', S: 'static' }[letter]) || L.FLAGS[letter] || '';
  // The letter as that RouterOS version prints it: v7 routes use c s d, v6 routes C S. dev: device object, or version string.
  L.flagShow = (path, letter, dev) => {
    if (path !== 'ip/route') return letter;
    const v6 = parseInt((dev && dev.version) || dev || '7', 10) < 7;
    return v6 ? (letter === 's' ? 'S' : letter) : letter === 'C' ? 'c' : letter;
  };

  // ---------- seen menus, files, export ----------
  P.look = function (dev, path) {
    const seen = this.state.seen || (this.state.seen = {}), k = dev + ':' + path;
    if (seen[k]) return;
    seen[k] = true;
    this.changed();
  };
  P.saveFile = function (dev, name, type) {
    const d = device(this, dev), script = type === 'script' || type === 'export' || type === 'rsc' || /\.rsc$/.test(name || '');
    const ext = script ? '.rsc' : type === 'backup' || !type ? '.backup' : '';
    name = String(name || device(this, dev).id + '-' + date(L.now()).replace(/-/g, '') + '-' + clock(L.now()).slice(0, 5).replace(':', ''));
    if (ext && !name.endsWith(ext)) name += ext;
    const body = this.export(dev), f = { name, type: script ? 'script' : type || 'backup', size: script ? body.length : 18000 + body.length * 3, 'last-modified': stamp(L.now()) };
    if (script) f.content = body;
    d.files = (d.files || []).filter(x => x.name !== name).concat(f);
    this.changed();
    return f;
  };

  const ORDER = ['interface/bridge', 'interface/ethernet', 'interface/vlan', 'interface/wireguard', 'interface/list', 'ip/pool', 'ip/dhcp-server', 'queue/simple', 'interface/bridge/port', 'interface/bridge/vlan',
    'interface/list/member', 'interface/wireguard/peers', 'ip/address', 'ip/dhcp-client', 'ip/dhcp-server/lease', 'ip/dhcp-server/network', 'ip/dns', 'ip/dns/static', 'ip/firewall/address-list',
    'ip/firewall/filter', 'ip/firewall/nat', 'ip/route', 'ip/service', 'system/identity', 'tool/netwatch']; // user accounts are never part of an export
  const SERVICE = { ftp: ['21', 'no'], ssh: ['22', 'no'], telnet: ['23', 'no'], www: ['80', 'no'], 'www-ssl': ['443', 'yes'], winbox: ['8291', 'no'], api: ['8728', 'no'], 'api-ssl': ['8729', 'no'] };
  function wrap(line) { // long lines continue after a backslash, as in a real export
    const out = []; let cur = '', word = '', q = false;
    const words = [];
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '\\' && q) { word += ch + (line[++i] || ''); continue; }
      if (ch === '"') q = !q;
      if (ch === ' ' && !q) { words.push(word); word = ''; } else word += ch;
    }
    words.push(word);
    for (const w of words) {
      if (cur && cur.length + w.length + 3 > 80) { out.push(cur + ' \\'); cur = '    ' + w; } else cur = cur ? cur + ' ' + w : w;
    }
    return out.concat(cur).join('\n');
  }
  P.export = function (dev, path) {
    const d = device(this, dev), out = ['# ' + stamp(L.now()) + ' by RouterOS ' + d.version, '#', '# model = ' + d.model];
    path = (path || '').replace(/^\//, '').replace(/ /g, '/');
    for (const p of ORDER) {
      const s = S[p];
      if (path && p !== path && !p.startsWith(path + '/')) continue;
      if (s.minVersion && major(d) < s.minVersion) continue;
      const args = (row, skip) => Object.keys(s.props).concat(p === 'interface/ethernet' ? ['poe-out', 'poe-priority'] : [])
        .filter(k => !(propDef(p, k).ro) && !(skip || []).includes(k) && (k === 'ingress-filtering' && major(d) < 7 || row[k] !== undefined && row[k] !== '' && row[k] !== propDef(p, k).def)).map(k => k + '=' + quote(value(p, row, k)));
      const lines = [], raw = table(d.cfg, p);
      if (s.single) { const a = args(raw); if (a.length) lines.push('set ' + a.join(' ')); }
      else for (const row of raw) {
        if (p === 'interface/ethernet') {
          const a = args(row, row.name === row['default-name'] ? ['name'] : []);
          if (a.length) lines.push('set [ find default-name=' + (row['default-name'] || row.name) + ' ] ' + a.join(' '));
        } else if (p === 'ip/service') {
          const def = SERVICE[row.name] || [], a = [];
          if (row.address) a.push('address=' + quote(row.address));
          if ((row.disabled || 'no') !== (def[1] || 'no')) a.push('disabled=' + (row.disabled || 'no'));
          if (row.port !== undefined && row.port !== def[0]) a.push('port=' + row.port);
          if (a.length) lines.push('set ' + row.name + ' ' + a.join(' '));
        } else lines.push('add ' + args(row).join(' '));
      }
      if (lines.length) out.push('/' + p.replace(/\//g, ' '), ...lines.map(wrap));
    }
    return out.join('\n') + '\n';
  };

  L.fmt = Object.assign(L.fmt || {}, { rate, size, span, stamp, clock }); // shared by the terminal and the views
})(globalThis.Lab = globalThis.Lab || {});
