/* HQ of smallbigIT as a running network: settings of all devices, and the link between the 3D world and the network core.
   Everything runs except what the player does on day 1: his PC is not connected, panel 07 has no cable to the switch, his phone is not on the Wi-Fi.
   Needs core/engine.js, core/schema.js, core/config.js, core/cli.js and clients.js. */
globalThis.Lab = globalThis.Lab || {};
// In the game, src/Network.cs loads the files in this order: core/engine, schema, config, cli, clients.js, then this one. The Node test loads them itself.
if (typeof require !== 'undefined') for (const f of ['engine', 'schema', 'config', 'cli']) require('./core/' + f + '.js');
globalThis.ITpro = (function () {
const L = globalThis.Lab, hq = typeof require !== 'undefined' ? require('./clients.js').HQ : HQ;

const ether = (n, poe, from = 1) => Array.from({ length: n }, (_, i) => ({ name: 'ether' + (i + from), poe }));
const DEVICES = [
  { id: 'hq-gw', model: 'RB5009UG+S+', version: '7.25', mac: '02:5B:10:01', ports: [...ether(8, false), { name: 'sfp-sfpplus1' }] },
  { id: 'hq-lan', model: 'CRS326-24G-2S+', version: '7.25', mac: '02:5B:10:02', ports: [...ether(24, false), { name: 'sfp-sfpplus1' }, { name: 'sfp-sfpplus2' }] },
  { id: 'hq-poe', model: 'CRS328-24P-4S+', version: '7.25', mac: '02:5B:10:03', ports: [...ether(24, true), ...[1, 2, 3, 4].map(i => ({ name: 'sfp-sfpplus' + i }))] },
  // Stand-in for Wi-Fi: joining a network = a link to a free port staff1..8 or guest1..8 of the access point.
  { id: 'hq-ap', model: 'cAP ax', version: '7.25', mac: '02:5B:10:04', poeIn: true, ports: [{ name: 'ether1' }, ...['staff', 'guest'].flatMap(w => [1, 2, 3, 4, 5, 6, 7, 8].map(i => ({ name: w + i })))] }
];
// id, label, type for the core, fixed address or '' for DHCP, network, powered by the cable
const HOSTS = [
  ['pc-boss', "Marko's PC", 'pc', '', 10], ['pc-you', 'Your PC', 'pc', '', 10], ['phone-you', 'Your phone', 'pc', '', 10],
  ['printer', 'Printer', 'printer', '10.100.10.11', 10], ['screen', 'Monitoring screen', 'pc', '10.100.10.12', 10], ['server', 'Server', 'server', '10.100.10.2', 10],
  ['recorder', 'Recorder', 'nvr', '10.100.20.2', 20],
  ['cam-entrance', 'Camera entrance', 'cam', '10.100.20.11', 20, true], ['cam-parking', 'Camera car park', 'cam', '10.100.20.12', 20, true], ['cam-server', 'Camera server room', 'cam', '10.100.20.13', 20, true]
];
const NAMES = { crm: 'crm.smallbigit.example', mail: 'mail.smallbigit.example' };
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => 'ether' + (a + i));
const access = (ports, vlan) => ports.map(p => `/interface/bridge/port/add bridge=bridge1 interface=${p} pvid=${vlan} frame-types=admit-only-untagged-and-priority-tagged`).join('\n');
const trunk = (p, c) => `/interface/bridge/port/add bridge=bridge1 interface=${p} frame-types=admit-only-vlan-tagged comment="${c}"`;
const vlan = (id, tagged, untagged, c) => `/interface/bridge/vlan/add bridge=bridge1 vlan-ids=${id} tagged=${tagged}${untagged && untagged.length ? ' untagged=' + untagged.join(',') : ''} comment="${c}"`;
const mgmt = ip => `/interface/vlan/add name=vlan99-mgmt vlan-id=99 interface=bridge1
/interface/bridge/set bridge1 vlan-filtering=yes
/ip/address/add address=${ip}/24 interface=vlan99-mgmt comment="management"
/ip/route/add dst-address=0.0.0.0/0 gateway=10.100.99.1
/ip/dns/set servers=10.100.99.1`;
const users = `/user/add name=marko group=full comment="Marko"
/user/add name=technician group=read comment="read only until day 2"
/ip/service/disable telnet,ftp,www,api,api-ssl`;
const NETS = [[10, 'office'], [20, 'cameras'], [30, 'guests'], [40, 'workbench'], [99, 'mgmt']];
const dhcp = (n, c) => `/ip/pool/add name=pool-${c} ranges=10.100.${n}.100-10.100.${n}.199
/ip/dhcp-server/add name=dhcp-${c} interface=vlan${n}-${c} address-pool=pool-${c} lease-time=8h
/ip/dhcp-server/network/add address=10.100.${n}.0/24 gateway=10.100.${n}.1 dns-server=10.100.${n}.1 comment="${c}"`;

const SCRIPTS = {
  'hq-gw': `
/system/identity/set name=hq-gw
/interface/ethernet/set [find default-name=ether1] comment="internet, provider's box"
/interface/ethernet/set [find default-name=ether2] comment="LAN switch"
/interface/ethernet/set [find default-name=ether3] comment="PoE switch"
/interface/ethernet/disable ether4,ether5,ether6,ether7,ether8,sfp-sfpplus1
/interface/bridge/add name=bridge1
${trunk('ether2', 'LAN switch')}
${trunk('ether3', 'PoE switch')}
${NETS.map(([n, c]) => vlan(n, 'bridge1,ether2,ether3', null, c)).join('\n')}
${NETS.map(([n, c]) => `/interface/vlan/add name=vlan${n}-${c} vlan-id=${n} interface=bridge1`).join('\n')}
/interface/bridge/set bridge1 vlan-filtering=yes
/interface/list/add name=WAN comment="towards the internet"
/interface/list/member/add list=WAN interface=ether1
/ip/address/add address=203.0.113.202/30 interface=ether1 comment="internet"
${NETS.map(([n, c]) => `/ip/address/add address=10.100.${n}.1/24 interface=vlan${n}-${c} comment="${c}"`).join('\n')}
/ip/route/add dst-address=0.0.0.0/0 gateway=203.0.113.201 comment="internet"
/ip/dns/set servers=1.1.1.1,9.9.9.9 allow-remote-requests=yes
/ip/dns/static/add name=${NAMES.crm} address=10.100.10.2
/ip/dns/static/add name=${NAMES.mail} address=10.100.10.2
${[[10, 'office'], [30, 'guests'], [40, 'workbench']].map(x => dhcp(...x)).join('\n')}
/interface/wireguard/add name=wg1 listen-port=13231 comment="tunnels to the clients"
/ip/address/add address=10.255.0.1/24 interface=wg1 comment="tunnels"
/ip/firewall/filter/add chain=input action=accept connection-state=established,related,untracked comment="accept established"
/ip/firewall/filter/add chain=input action=drop connection-state=invalid comment="drop invalid"
/ip/firewall/filter/add chain=input action=accept protocol=icmp comment="accept ping"
/ip/firewall/filter/add chain=input action=accept protocol=tcp dst-port=8291 in-interface=vlan10-office comment="WinBox from the office"
/ip/firewall/filter/add chain=input action=accept protocol=udp dst-port=53 in-interface-list=!WAN comment="DNS for our networks"
/ip/firewall/filter/add chain=input action=accept protocol=tcp dst-port=53 in-interface-list=!WAN comment="DNS for our networks over tcp"
/ip/firewall/filter/add chain=input action=accept protocol=udp dst-port=13231 in-interface-list=WAN comment="WireGuard"
/ip/firewall/filter/add chain=input action=drop comment="drop input"
/ip/firewall/filter/add chain=forward action=accept connection-state=established,related,untracked comment="accept established"
/ip/firewall/filter/add chain=forward action=drop connection-state=invalid comment="drop invalid"
/ip/firewall/filter/add chain=forward action=accept in-interface=vlan10-office out-interface-list=WAN comment="office to internet"
/ip/firewall/filter/add chain=forward action=accept in-interface=vlan30-guests out-interface-list=WAN comment="guests to internet only"
/ip/firewall/filter/add chain=forward action=accept in-interface=vlan10-office out-interface=vlan99-mgmt comment="office to switches and access point"
/ip/firewall/filter/add chain=forward action=accept in-interface=vlan10-office out-interface=vlan40-workbench comment="office to workbench"
/ip/firewall/filter/add chain=forward action=accept in-interface=vlan10-office dst-address=10.100.20.2 protocol=tcp dst-port=443 comment="office to recorder"
/ip/firewall/filter/add chain=forward action=drop comment="drop forward"
/ip/firewall/nat/add chain=srcnat action=masquerade out-interface-list=WAN comment="hide our networks behind the public address"
${users}`,
  // Every port of the LAN switch belongs to the office.
  'hq-lan': `
/system/identity/set name=hq-lan
/interface/ethernet/set [find default-name=ether24] comment="router"
/interface/bridge/add name=bridge1
${trunk('ether24', 'router')}
${access(range(1, 23), 10)}
${vlan(10, 'ether24', range(1, 23), 'office')}
${vlan(99, 'bridge1,ether24', null, 'management')}
${mgmt('10.100.99.2')}
${users}`,
  // Free ports of the PoE switch are in no network: light, but no address.
  'hq-poe': `
/system/identity/set name=hq-poe
/interface/ethernet/set [find default-name=ether5] comment="access point"
/interface/ethernet/set [find default-name=ether8] comment="workbench"
/interface/ethernet/set [find default-name=ether24] comment="router"
/interface/bridge/add name=bridge1
${trunk('ether24', 'router')}
${trunk('ether5', 'access point')}
${access(['ether8'], 40)}
${access(['ether9', 'ether10', 'ether11', 'ether23'], 20)}
${vlan(10, 'ether24,ether5', null, 'office')}
${vlan(20, 'ether24', ['ether9', 'ether10', 'ether11', 'ether23'], 'cameras')}
${vlan(30, 'ether24,ether5', null, 'guests')}
${vlan(40, 'ether24', ['ether8'], 'workbench')}
${vlan(99, 'bridge1,ether24,ether5', null, 'management')}
${mgmt('10.100.99.3')}
${users}`,
  'hq-ap': `
/system/identity/set name=hq-ap
/interface/bridge/add name=bridge1
${trunk('ether1', 'PoE switch')}
${access([1, 2, 3, 4, 5, 6, 7, 8].map(i => 'staff' + i), 10)}
${access([1, 2, 3, 4, 5, 6, 7, 8].map(i => 'guest' + i), 30)}
${vlan(10, 'ether1', [1, 2, 3, 4, 5, 6, 7, 8].map(i => 'staff' + i), 'office')}
${vlan(30, 'ether1', [1, 2, 3, 4, 5, 6, 7, 8].map(i => 'guest' + i), 'guests')}
${vlan(99, 'bridge1,ether1', null, 'management')}
${mgmt('10.100.99.11')}
${users}`
};

// What stands where. "wall:7" and "panel:7" are the two ends of a cable that nobody can pull out.
const PLUGGED = [
  ['hq-gw:ether1', 'provider:1'], ['hq-gw:ether2', 'hq-lan:ether24'], ['hq-gw:ether3', 'hq-poe:ether24'],
  ['server:nic', 'hq-lan:ether23'], ['recorder:nic', 'hq-poe:ether23'],
  ['pc-boss:nic', 'wall:1'], ['printer:nic', 'wall:3'], ['screen:nic', 'wall:4'], ['hq-ap:ether1', 'wall:5'],
  ['cam-entrance:nic', 'wall:9'], ['cam-parking:nic', 'wall:10'], ['cam-server:nic', 'wall:11'],
  ...Object.entries(hq.sockets).filter(([, s]) => s[2]).map(([n, s]) => ['panel:' + n, (s[1] === 'LAN' ? 'hq-lan' : 'hq-poe') + ':ether' + n])
];
const CORDS = ['provider', 'hq-gw', 'hq-lan', 'hq-poe', 'server', 'recorder', 'pc-boss', 'pc-you', 'printer', 'screen'];

function blank(d) {
  const cfg = {}; for (const [p, s] of Object.entries(L.SCHEMA)) if (!s.virtual && !s.alias) cfg[p] = s.single ? {} : [];
  const dev = { id: d.id, site: 'hq', model: d.model, version: d.version, mac: d.mac + ':00:00', cfg, leases: [], log: [], files: [], seq: 1 };
  const add = (p, r) => cfg[p].push({ '.id': '*' + (dev.seq++).toString(16).toUpperCase(), ...r });
  d.ports.forEach((p, i) => add('interface/ethernet', { name: p.name, 'default-name': p.name, 'mac-address': d.mac + ':00:' + (i + 1).toString(16).toUpperCase().padStart(2, '0'), disabled: 'no', ...(p.poe ? { 'poe-out': 'auto-on' } : {}) }));
  for (const [name, port, off] of [['ftp', 21], ['ssh', 22], ['telnet', 23], ['www', 80], ['www-ssl', 443, true], ['winbox', 8291], ['api', 8728], ['api-ssl', 8729]]) add('ip/service', { name, port: String(port), disabled: off ? 'yes' : 'no' });
  add('user', { name: 'admin', group: 'full', comment: 'system default user', disabled: 'no' });
  cfg['system/identity'] = { name: 'MikroTik' };
  return dev;
}

let WorldTime = new Date(2027, 2, 1, 8, 0).getTime(); // 1 March 2027 is a Monday
L.now = () => WorldTime;

/* The 3D world talks only to this class. Ends are written "thing:port", for example "pc-you:nic", "wall:7", "panel:7", "hq-lan:ether7". */
class World {
  constructor() {
    this.cables = new Map(); this.next = 1; this.power = new Set(CORDS); this.wifi = null; this.mobileData = true;
    const st = { v: 1, devs: {}, hosts: {}, links: [], isp: { hq: { address: '203.0.113.201', len: 30 } }, recorder: { host: 'recorder', cams: HOSTS.filter(h => h[2] === 'cam').map(h => ({ cam: h[0], ip: h[3] })) }, seen: {} };
    for (const d of DEVICES) st.devs[d.id] = blank(d);
    HOSTS.forEach(([id, label, type, ip, net, poe], i) => st.hosts[id] = { id, label, type, site: 'hq', mode: ip ? 'static' : 'dhcp', ip, len: ip ? 24 : 0, gw: ip ? `10.100.${net}.1` : '', dns: ip ? [`10.100.${net}.1`] : [], mac: '02:5B:AA:00:00:' + (i + 1).toString(16).toUpperCase().padStart(2, '0'), poe: !!poe, frozen: false, unplugged: false });
    this.sim = new L.Sim(st); this.errors = [];
    this.sim.batch(() => { for (const [d, t] of Object.entries(SCRIPTS)) for (const line of t.trim().split('\n')) { const r = L.cli.run(this.sim, d, line); if (r && r.error || /failure|expected|bad command|syntax|invalid value/i.test(JSON.stringify(r || ''))) this.errors.push(d + ': ' + line + ' -> ' + JSON.stringify(r)); } });
    for (const [a, b] of PLUGGED) this.plug(a, b);
  }
  /** Put a cable in. b may be left out: then the other end stays in the hand. Returns the number of the cable, or null if a port is taken. */
  plug(a, b) {
    if (this.taken(a) || (b && this.taken(b)) || a === b) return null;
    const id = this.next++; this.cables.set(id, [a, b || null]); this._wire(); return id;
  }
  /** Put the free end of a cable into a port. false if the port is taken or the cable has no free end. */
  put(id, end) { const c = this.cables.get(id), i = c ? c.indexOf(null) : -1; if (i < 0 || this.taken(end)) return false; c[i] = end; this._wire(); return true; }
  taken(end) { for (const c of this.cables.values()) if (c.includes(end)) return true; return false; }
  /** Pull the cable out of one end. The other end stays in. Returns the number of the cable, or null if nothing was there. */
  unplug(end) {
    for (const [id, c] of this.cables) if (c.includes(end)) { c[c.indexOf(end)] = null; if (!c[0] && !c[1]) this.cables.delete(id); this._wire(); return id; }
    return null;
  }
  /** The clock of the game: day 1, 8:00 and so on. WinBox, logs and leases use it. */
  clock(day, hour, minute) { WorldTime = new Date(2027, 2, day, hour, minute || 0).getTime(); }
  /** May this user change something on the device? The player's account is read-only until setUser(..., 'full'). */
  mayChange(dev, user = 'technician') { const u = (this.sim.state.devs[dev].cfg.user || []).find(x => x.name === user); return !!u && u.group !== 'read'; }
  setUser(group, user = 'technician') { for (const d of Object.values(this.sim.state.devs)) { const u = d.cfg.user.find(x => x.name === user); if (u) u.group = group; } }
  /** A command in the terminal of a router or switch. Returns the lines to show. */
  terminal(dev, cmd, user = 'technician') {
    if (!this.mayChange(dev, user) && !/^\s*\/?[\w\/ -]*\b(print|export|ping|monitor|torch|traceroute)\b/.test(cmd)) return ['failure: not enough permissions (9)'];
    try { return (L.cli.run(this.sim, dev, cmd).out || []).map(o => o.text); } catch (x) { return [String(x.cause ? x.cause.message : x.message)]; }
  }
  /** Everything needed to go on later, as plain JSON. */
  save() { return JSON.stringify({ v: 1, time: WorldTime, next: this.next, cables: [...this.cables], power: [...this.power], wifi: this.wifi, mobileData: this.mobileData, state: this.sim.state }); }
  static load(json) {
    const d = JSON.parse(json), w = Object.create(World.prototype);
    Object.assign(w, { errors: [], next: d.next, cables: new Map(d.cables), power: new Set(d.power), wifi: d.wifi, mobileData: d.mobileData }); WorldTime = d.time;
    const logs = Object.entries(d.state.devs).map(([id, x]) => [id, x.log.slice()]);
    w.sim = new L.Sim(d.state); w._wire(); for (const [id, log] of logs) w.sim.state.devs[id].log = log; return w; // loading leaves no traces in the logs
  }
  cord(thing, on) { on ? this.power.add(thing) : this.power.delete(thing); this._wire(); }
  /** 'staff', 'guest' or null */
  joinWifi(net) { this.wifi = net; this._wire(); }
  _far(end) { for (const c of this.cables.values()) { if (c[0] === end) return c[1]; if (c[1] === end) return c[0]; } return null; }
  _end(end) { // follow the cable through the wall
    const m = /^(wall|panel):(\d+)$/.exec(end || ''); if (!m) return end;
    return this._end(this._far((m[1] === 'wall' ? 'panel:' : 'wall:') + m[2]));
  }
  _on(id) { return !CORDS.includes(id) || this.power.has(id); }
  _wire() {
    const links = [], seen = new Set();
    for (const c of this.cables.values()) for (const e of c) {
      if (!e || /^(wall|panel):/.test(e) || seen.has(e)) continue;
      const far = this._end(this._far(e)); if (!far || far === e) continue;
      seen.add(e); seen.add(far); let [a, ap] = e.split(':'), [b, bp] = far.split(':');
      if (!this._on(a) || !this._on(b)) continue;
      if (a === 'provider') { a = 'isp'; ap = 'hq'; } if (b === 'provider') { b = 'isp'; bp = 'hq'; }
      links.push([a, ap, b, bp]);
    }
    if (this.wifi && links.some(l => l.includes('hq-ap') && l.includes('hq-poe'))) links.push(['hq-ap', this.wifi + '1', 'phone-you', 'nic']);
    this.sim.state.links = links; this.sim.changed();
  }
  /** Is the light at this end on? */
  light(end) { const [n, p] = (/^(wall|panel):/.test(end) ? this._end(end) || ':' : end).split(':'); return !!n && this.sim.linkUp(n, p); }
  address(host) { return this.sim.host(host).ip; }
  ping(host, to) { return this.sim.ping(host, to, 4).received; }
  /** 'crm' or 'mail' in the browser */
  opens(host, page) { const q = this.sim.resolve(host, NAMES[page] || page); return q.ok && this.sim.connect(host, q.ip, { proto: 'tcp', port: 443 }).ok; }
  winbox(host, to) { return this.sim.connect(host, to || '10.100.10.1', { proto: 'tcp', port: 8291 }).ok; }
  picture(cam) { return this.sim.camLive(cam).ok; }
}
return { World, SCRIPTS, NAMES, Lab: L };
})();
if (typeof module !== 'undefined') module.exports = globalThis.ITpro;
