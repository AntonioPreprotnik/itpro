/* Shared description of every simulated RouterOS menu. Used by the config layer, the terminal and the WinBox-style windows. */
(function (L) {
  'use strict';
  // Property types (t):
  //  str   free text            bool  yes/no               num   integer (min,max)
  //  ip    1.2.3.4              ips   comma list of ip     cidr  1.2.3.4/24
  //  net   0.0.0.0/0 prefix     range a-b[,c-d]            match [!] ip | cidr | a-b
  //  iface name of any interface on the device             ifaces comma list of interfaces
  //  imatch [!] interface       lmatch [!] interface list  ref   name of a row in another menu (path,key)
  //  enum  one of v             enums comma list of v (each may be negated as a whole with leading !)
  //  ports 80 | 80,443 | 1-10   vids  10 | 10,20 | 10-20   mac   AA:BB:CC:DD:EE:FF
  //  nets  comma list of prefixes      targets comma list of ip, prefix or interface
  //  time  10s 1m 1h            rate  20M/20M (0/0 = unlimited)     key   base64 key
  //  script RouterOS script text                           gw    ip or interface name
  // Flags: req = must be given on add; ro = read only; def = default value (string); g = group heading in the form
  const bool = def => ({ t: 'bool', def });
  const dis = { disabled: { t: 'bool', def: 'no' }, comment: { t: 'str', def: '' } };
  const S = {};

  S['interface'] = {
    title: 'Interfaces', virtual: true, // rows are built from ethernet + bridge + vlan + wireguard; set/enable/disable act on the source row
    props: { name: { t: 'str', ro: true }, type: { t: 'str', ro: true }, mtu: { t: 'num', ro: true, def: '1500' }, ...dis },
    cols: ['name', 'type', 'mtu', 'tx', 'rx'], flags: 'XRS'
  };
  S['interface/ethernet'] = {
    title: 'Ethernet', fixed: true, // no add or remove
    props: { name: { t: 'str', req: true }, 'default-name': { t: 'str', ro: true }, 'mac-address': { t: 'mac', ro: true }, mtu: { t: 'num', def: '1500', min: 68, max: 9570 }, ...dis },
    cols: ['name', 'mtu', 'mac-address'], flags: 'XRS'
  };
  S['interface/ethernet/poe'] = {
    title: 'PoE', fixed: true, alias: 'interface/ethernet', // same rows as ethernet, only those with a poe-out property
    props: { name: { t: 'str', ro: true }, 'poe-out': { t: 'enum', v: ['auto-on', 'forced-on', 'off'], def: 'auto-on' }, 'poe-priority': { t: 'num', def: '10', min: 0, max: 99 } },
    cols: ['name', 'poe-out', 'poe-priority', 'poe-out-status'], flags: ''
  };
  S['interface/bridge'] = {
    title: 'Bridge', iftype: 'bridge',
    props: {
      name: { t: 'str', req: true }, 'vlan-filtering': bool('no'), pvid: { t: 'num', def: '1', min: 1, max: 4094 },
      'frame-types': { t: 'enum', v: ['admit-all', 'admit-only-vlan-tagged', 'admit-only-untagged-and-priority-tagged'], def: 'admit-all' },
      'ingress-filtering': bool('yes'), 'protocol-mode': { t: 'enum', v: ['none', 'rstp', 'stp', 'mstp'], def: 'rstp' }, ...dis
    },
    cols: ['name', 'vlan-filtering', 'pvid', 'protocol-mode'], flags: 'XR'
  };
  S['interface/bridge/port'] = {
    title: 'Ports',
    props: {
      interface: { t: 'iface', req: true }, bridge: { t: 'ref', path: 'interface/bridge', key: 'name', req: true },
      pvid: { t: 'num', def: '1', min: 1, max: 4094 },
      'frame-types': { t: 'enum', v: ['admit-all', 'admit-only-vlan-tagged', 'admit-only-untagged-and-priority-tagged'], def: 'admit-all' },
      'ingress-filtering': bool('yes'), ...dis
    },
    cols: ['interface', 'bridge', 'pvid', 'frame-types'], flags: 'XI'
  };
  S['interface/bridge/vlan'] = {
    title: 'VLANs',
    props: { bridge: { t: 'ref', path: 'interface/bridge', key: 'name', req: true }, 'vlan-ids': { t: 'vids', req: true }, tagged: { t: 'ifaces', def: '' }, untagged: { t: 'ifaces', def: '' }, ...dis },
    cols: ['bridge', 'vlan-ids', 'tagged', 'untagged', 'current-tagged', 'current-untagged'], flags: 'XD'
  };
  S['interface/vlan'] = {
    title: 'VLAN', iftype: 'vlan',
    props: { name: { t: 'str', req: true }, 'vlan-id': { t: 'num', req: true, min: 1, max: 4094 }, interface: { t: 'iface', req: true }, mtu: { t: 'num', def: '1500' }, ...dis },
    cols: ['name', 'mtu', 'vlan-id', 'interface'], flags: 'XR'
  };
  S['interface/list'] = { title: 'Interface lists', props: { name: { t: 'str', req: true }, comment: dis.comment }, cols: ['name'], flags: '' };
  S['interface/list/member'] = {
    title: 'List members',
    props: { list: { t: 'ref', path: 'interface/list', key: 'name', req: true }, interface: { t: 'iface', req: true }, ...dis },
    cols: ['list', 'interface'], flags: 'X'
  };
  S['interface/wireguard'] = {
    title: 'WireGuard', iftype: 'wg', minVersion: 7,
    props: { name: { t: 'str', req: true }, 'listen-port': { t: 'num', def: '13231', min: 1, max: 65535 }, mtu: { t: 'num', def: '1420' }, 'public-key': { t: 'key', ro: true }, ...dis },
    cols: ['name', 'mtu', 'listen-port', 'public-key'], flags: 'XR'
  };
  S['interface/wireguard/peers'] = {
    title: 'Peers', minVersion: 7,
    props: {
      name: { t: 'str', def: '' }, interface: { t: 'ref', path: 'interface/wireguard', key: 'name', req: true }, 'public-key': { t: 'key', req: true },
      'allowed-address': { t: 'nets', req: true }, 'endpoint-address': { t: 'str', def: '' }, 'endpoint-port': { t: 'num', def: '0', min: 0, max: 65535 },
      'persistent-keepalive': { t: 'time', def: '' }, ...dis
    },
    cols: ['name', 'interface', 'public-key', 'endpoint-address', 'endpoint-port', 'allowed-address', 'last-handshake'], flags: 'X'
  };
  S['ip/address'] = {
    title: 'Addresses',
    props: { address: { t: 'cidr', req: true }, network: { t: 'ip', ro: true }, interface: { t: 'iface', req: true }, ...dis },
    cols: ['address', 'network', 'interface'], flags: 'XID'
  };
  S['ip/route'] = {
    title: 'Routes',
    props: {
      'dst-address': { t: 'net', def: '0.0.0.0/0' }, gateway: { t: 'gw', req: true }, distance: { t: 'num', def: '1', min: 1, max: 255 },
      'check-gateway': { t: 'enum', v: ['none', 'ping', 'arp'], def: 'none' }, ...dis
    },
    cols: ['dst-address', 'gateway', 'distance'], flags: 'XADCsd'
  };
  S['ip/dns'] = {
    title: 'DNS', single: true,
    props: { servers: { t: 'ips', def: '' }, 'dynamic-servers': { t: 'ips', ro: true, def: '' }, 'allow-remote-requests': bool('no'), 'cache-size': { t: 'num', def: '2048' } }
  };
  S['ip/dns/static'] = { title: 'Static', props: { name: { t: 'str', req: true }, address: { t: 'ip', req: true }, ...dis }, cols: ['name', 'address'], flags: 'X' };
  S['ip/pool'] = { title: 'IP pool', props: { name: { t: 'str', req: true }, ranges: { t: 'range', req: true }, comment: dis.comment }, cols: ['name', 'ranges'], flags: '' };
  S['ip/dhcp-client'] = {
    title: 'DHCP client',
    props: { interface: { t: 'iface', req: true }, 'add-default-route': bool('yes'), 'use-peer-dns': bool('yes'), 'default-route-distance': { t: 'num', def: '1' }, ...dis },
    cols: ['interface', 'use-peer-dns', 'add-default-route', 'status', 'address'], flags: 'XI'
  };
  S['ip/dhcp-server'] = {
    title: 'DHCP',
    props: { name: { t: 'str', req: true }, interface: { t: 'iface', req: true }, 'address-pool': { t: 'ref', path: 'ip/pool', key: 'name', def: 'static-only', extra: ['static-only'] }, 'lease-time': { t: 'time', def: '30m' }, ...dis },
    cols: ['name', 'interface', 'address-pool', 'lease-time'], flags: 'XI', newEnabled: true
  };
  S['ip/dhcp-server/network'] = {
    title: 'Networks',
    props: { address: { t: 'net', req: true }, gateway: { t: 'ips', def: '' }, 'dns-server': { t: 'ips', def: '' }, domain: { t: 'str', def: '' }, comment: dis.comment },
    cols: ['address', 'gateway', 'dns-server'], flags: ''
  };
  S['ip/dhcp-server/lease'] = {
    title: 'Leases',
    props: { address: { t: 'ip', def: '' }, 'mac-address': { t: 'mac', def: '' }, server: { t: 'ref', path: 'ip/dhcp-server', key: 'name', def: 'all', extra: ['all'] }, 'host-name': { t: 'str', ro: true, def: '' }, ...dis },
    cols: ['address', 'mac-address', 'host-name', 'server', 'status', 'last-seen'], flags: 'XD'
  };
  const fw = {
    'src-address': { t: 'match', def: '' }, 'dst-address': { t: 'match', def: '' },
    'src-address-list': { t: 'str', def: '' }, 'dst-address-list': { t: 'str', def: '' },
    protocol: { t: 'enum', v: ['tcp', 'udp', 'icmp', 'gre', 'ipsec-esp'], def: '', neg: true }, 'dst-port': { t: 'ports', def: '' },
    'in-interface': { t: 'imatch', def: '' }, 'out-interface': { t: 'imatch', def: '' },
    'in-interface-list': { t: 'lmatch', def: '' }, 'out-interface-list': { t: 'lmatch', def: '' }
  };
  S['ip/firewall/filter'] = {
    title: 'Filter rules', ordered: true, detail: true,
    props: {
      chain: { t: 'enum', v: ['input', 'forward', 'output'], req: true, open: true }, // open: custom chain names allowed
      ...fw, 'connection-state': { t: 'enums', v: ['established', 'related', 'untracked', 'new', 'invalid'], def: '', neg: true },
      'connection-nat-state': { t: 'enums', v: ['srcnat', 'dstnat'], def: '', neg: true },
      action: { t: 'enum', v: ['accept', 'drop', 'reject', 'fasttrack-connection', 'log', 'passthrough', 'jump', 'return'], def: 'accept' },
      'jump-target': { t: 'str', def: '' }, log: bool('no'), 'log-prefix': { t: 'str', def: '' }, ...dis
    },
    cols: ['chain', 'action', 'src-address', 'dst-address', 'protocol', 'dst-port', 'in-interface', 'out-interface', 'in-interface-list', 'out-interface-list', 'connection-state', 'bytes', 'packets'], flags: 'XID'
  };
  S['ip/firewall/nat'] = {
    title: 'NAT', ordered: true, detail: true,
    props: {
      chain: { t: 'enum', v: ['srcnat', 'dstnat'], req: true, open: true }, ...fw,
      action: { t: 'enum', v: ['accept', 'masquerade', 'src-nat', 'dst-nat', 'redirect'], def: 'accept' },
      'to-addresses': { t: 'ip', def: '' }, 'to-ports': { t: 'ports', def: '' }, ...dis
    },
    cols: ['chain', 'action', 'src-address', 'dst-address', 'protocol', 'dst-port', 'in-interface', 'out-interface', 'out-interface-list', 'to-addresses', 'to-ports', 'bytes', 'packets'], flags: 'XID'
  };
  S['ip/firewall/address-list'] = { title: 'Address lists', props: { list: { t: 'str', req: true }, address: { t: 'match', req: true }, ...dis }, cols: ['list', 'address'], flags: 'XD' };
  S['ip/service'] = {
    title: 'Services', fixed: true,
    props: { name: { t: 'str', ro: true }, port: { t: 'num', min: 1, max: 65535 }, address: { t: 'nets', def: '' }, disabled: dis.disabled },
    cols: ['name', 'port', 'address'], flags: 'XI'
  };
  S['ip/neighbor'] = { title: 'Neighbors', virtual: true, readonly: true, props: {}, cols: ['interface', 'address', 'mac-address', 'identity', 'version', 'board'], flags: '' };
  S['ip/arp'] = { title: 'ARP', virtual: true, readonly: true, props: {}, cols: ['address', 'mac-address', 'interface'], flags: 'DC' };
  S['queue/simple'] = {
    title: 'Simple queues', ordered: true,
    props: { name: { t: 'str', req: true }, target: { t: 'targets', req: true }, 'max-limit': { t: 'rate', def: '0/0' }, ...dis }, // max-limit is upload/download seen from the target
    cols: ['name', 'target', 'max-limit', 'rate'], flags: 'XI'
  };
  S['tool/netwatch'] = {
    title: 'Netwatch',
    props: {
      name: { t: 'str', def: '' }, host: { t: 'ip', req: true }, type: { t: 'enum', v: ['simple', 'icmp', 'tcp-conn'], def: 'simple' }, port: { t: 'num', def: '', min: 1, max: 65535 },
      interval: { t: 'time', def: '10s' }, timeout: { t: 'time', def: '3s' }, 'up-script': { t: 'script', def: '' }, 'down-script': { t: 'script', def: '' }, ...dis
    },
    cols: ['name', 'host', 'type', 'interval', 'status', 'since'], flags: 'X'
  };
  S['system/identity'] = { title: 'Identity', single: true, props: { name: { t: 'str', def: 'MikroTik' } } };
  S['system/resource'] = { title: 'Resources', single: true, readonly: true, virtual: true, props: {} };
  S['user'] = {
    title: 'Users',
    props: { name: { t: 'str', req: true }, group: { t: 'enum', v: ['full', 'write', 'read'], req: true }, address: { t: 'nets', def: '' }, 'last-logged-in': { t: 'str', ro: true, def: '' }, ...dis },
    cols: ['name', 'group', 'address', 'last-logged-in'], flags: 'X'
  };
  S['file'] = { title: 'Files', virtual: true, readonly: true, removable: true, props: {}, cols: ['name', 'type', 'size', 'last-modified'], flags: '' };
  S['log'] = { title: 'Log', virtual: true, readonly: true, props: {}, cols: ['time', 'topics', 'message'], flags: '' };

  L.SCHEMA = S;
  L.FLAGS = { X: 'disabled', I: 'invalid', D: 'dynamic', A: 'active', C: 'connect', R: 'running', S: 'slave', s: 'static', d: 'dhcp' };

  // Menu tree of the WinBox-style window. Each leaf opens one window; several paths become tabs in that window.
  L.MENU = [
    { label: 'Interfaces', tabs: ['interface', 'interface/list/member', 'interface/ethernet', 'interface/vlan'] },
    { label: 'WireGuard', tabs: ['interface/wireguard', 'interface/wireguard/peers'] },
    { label: 'Bridge', tabs: ['interface/bridge', 'interface/bridge/port', 'interface/bridge/vlan'] },
    { label: 'IP', sub: [
      { label: 'ARP', tabs: ['ip/arp'] }, { label: 'Addresses', tabs: ['ip/address'] }, { label: 'DHCP Client', tabs: ['ip/dhcp-client'] },
      { label: 'DHCP Server', tabs: ['ip/dhcp-server', 'ip/dhcp-server/network', 'ip/dhcp-server/lease'] }, { label: 'DNS', tabs: ['ip/dns', 'ip/dns/static'] },
      { label: 'Firewall', tabs: ['ip/firewall/filter', 'ip/firewall/nat', 'ip/firewall/address-list'] }, { label: 'Neighbors', tabs: ['ip/neighbor'] },
      { label: 'Pool', tabs: ['ip/pool'] }, { label: 'Routes', tabs: ['ip/route'] }, { label: 'Services', tabs: ['ip/service'] }] },
    { label: 'Queues', tabs: ['queue/simple'] },
    { label: 'Tools', sub: [{ label: 'Netwatch', tabs: ['tool/netwatch'] }, { label: 'Ping', app: 'ping' }, { label: 'Torch', app: 'torch' }, { label: 'Traceroute', app: 'traceroute' }] },
    { label: 'System', sub: [{ label: 'Identity', tabs: ['system/identity'] }, { label: 'Resources', tabs: ['system/resource'] }, { label: 'Users', tabs: ['user'] }] },
    { label: 'Files', tabs: ['file'] }, { label: 'Log', tabs: ['log'] }, { label: 'New Terminal', app: 'terminal' },
    { label: 'Interface Lists', tabs: ['interface/list'], hidden: true } // opened with the button Lists on the tab Interface List
  ];
})(globalThis.Lab = globalThis.Lab || {});
