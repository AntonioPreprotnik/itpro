/* contact = who to talk to, minutes = drive from HQ.
   The 20 customers: buildings in metres, devices with their place, networks. The game can read this file as it is.
   room = [name, x, y, width, depth, 'open' if it has no roof]; device = [type, x, y, name, VLAN if not the usual one, port if it is fixed]
   R router, O main switch, S PoE switch, A access point, C camera, N recorder, V server, P PC, T printer, K till, M machine or other device, X shop socket, B wireless bridge,
   G ramp (barrier), I intercom, Z ramp controller, L switch without power on the ports, J free wall socket.
   A device is connected to the last S before it in the list. */
const row = (t, x, y, n, dx, name, vlan) => Array.from({ length: n }, (_, i) => [t, x + i * dx, y, name, vlan]);
const grid = (t, x, y, nx, ny, dx, dy, name, vlan) => Array.from({ length: nx * ny }, (_, i) => [t, x + (i % nx) * dx, y + Math.floor(i / nx) * dy, name, vlan]);
const upperMall = (n, rooms, d) => ({ n, w: 120, h: 60, rooms: [['Walkway west', 0, 22, 50, 16], ['Switch', 50, 22, 10, 8], ['Staff', 50, 30, 10, 8], ['Escalators', 60, 22, 10, 16], ['Walkway east', 70, 22, 50, 16], ...rooms], d: [['S', 56, 27], ...d] });

const CLIENTS = [
{ no: 101, id: 'lawyers', contact: 'Jasna Perkov, lawyer', minutes: 10, name: "Lawyers' office", from: null, place: 'Ground floor of a small office building', line: 'One fibre line',
  floors: [{ n: 'Ground floor', w: 16, h: 10, rooms: [['Reception', 0, 0, 6, 5], ['Meeting room', 6, 0, 5, 5], ['Lawyer 1', 11, 0, 5, 5], ['Corridor', 0, 5, 16, 1.5], ['Lawyer 2', 0, 6.5, 5, 3.5], ['Lawyer 3', 5, 6.5, 5, 3.5], ['Archive, rack', 10, 6.5, 3, 3.5], ['Kitchen, WC', 13, 6.5, 3, 3.5]],
    d: [['R', 10.6, 8], ['S', 12.3, 8], ['N', 10.6, 9.3], ['V', 12.3, 9.3], ['P', 3, 3.6], ['P', 14, 3.4], ['P', 1.5, 9], ['P', 3.6, 9], ['P', 7.5, 9], ['T', 5.2, 3.6], ['A', 8.5, 5.75], ['C', .7, 4.2, 'Entrance'], ['C', 15.3, 5.75, 'Corridor']] }],
  sys: { 10: '5 PCs, printer, file server', 20: '2 cameras, recorder', 30: 'Clients in the waiting area', 99: 'Router, switch, access point' },
  care: 'Everything is confidential. A guest on the Wi-Fi must never see the file server.', hard: 'There is no spare for anything. If the switch dies, the whole office stops.' },

{ no: 102, id: 'school', contact: 'Dubravka Lisak, head teacher', minutes: 15, name: 'School', from: null, place: 'Two floors, eight classrooms', line: 'One fibre line', guest: ['10.102.32.0/22', 1022],
  floors: [
  { n: 'Ground floor', w: 40, h: 16, rooms: [['Entrance hall', 0, 0, 8, 9], ['Staff room', 8, 0, 9, 7], ['Head', 17, 0, 6, 7], ['Secretary', 23, 0, 6, 7], ['Classroom 1', 29, 0, 11, 7], ['Corridor', 8, 7, 32, 2], ['Rack room', 0, 9, 4, 7], ['WC', 4, 9, 6, 7], ['Classroom 2', 10, 9, 10, 7], ['Classroom 3', 20, 9, 10, 7], ['Classroom 4', 30, 9, 10, 7]],
    d: [['R', 1, 12], ['S', 2.9, 12], ['N', 1, 14.6], ['V', 2.9, 14.6], ...row('P', 9.5, 5.6, 4, 1.8), ['P', 20, 5], ['P', 25, 5], ['T', 15, 3], ['T', 27.5, 5], ['A', 13, 8], ['A', 31, 8], ['C', 1, 4, 'Main door'], ['C', 7, 7.6, 'Entrance hall'], ['C', 20, 8, 'Corridor'], ['C', 25, 8, 'Corridor'], ['C', 39, 8, 'Back door']] },
  { n: 'Upper floor', w: 40, h: 16, rooms: [['Computer room', 0, 0, 14, 7], ['Classroom 5', 14, 0, 9, 7], ['Classroom 6', 23, 0, 9, 7], ['Stairs', 32, 0, 8, 7], ['Corridor', 0, 7, 40, 2], ['Switch', 0, 9, 3, 7], ['Classroom 7', 3, 9, 12, 7], ['Classroom 8', 15, 9, 12, 7], ['Science lab', 27, 9, 13, 7]],
    d: [['S', 1.5, 13], ...grid('P', 1.5, 2.2, 8, 2, 1.55, 2.6, 'Pupil PC', 40), ['A', 11, 8], ['A', 30, 8], ['C', 5, 8, 'Corridor'], ['C', 24, 8, 'Corridor'], ['C', 38.6, 5, 'Stairs']] }],
  sys: { 10: '6 staff PCs, 2 printers, server', 20: '8 cameras, recorder', 30: "Pupils' Wi-Fi", 40: 'Computer room, 16 PCs', 99: 'Router, 2 switches, 4 access points' },
  care: 'Work only outside lessons. No cameras in classrooms, and pupils never reach the staff network.', hard: 'Open wall sockets. Sooner or later a pupil plugs both ends of one cable into the wall.' },

{ no: 103, id: 'cnc', contact: 'Stipe Grgas, owner', minutes: 25, name: 'CNC factory', from: null, place: 'Office block with one large hall', line: 'Fibre line, LTE as backup',
  floors: [{ n: 'Ground floor', w: 60, h: 30, rooms: [['Reception', 0, 0, 7, 8], ['Boss', 7, 0, 7, 8], ['Design office', 0, 8, 14, 9], ['Meeting room', 0, 17, 8, 6], ['Rack room', 8, 17, 6, 6], ['Changing rooms', 0, 23, 14, 7], ['Machine hall', 14, 0, 34, 30], ['Store', 48, 0, 12, 14], ['Loading bay', 48, 14, 12, 16]],
    d: [['R', 9.3, 20], ['S', 12, 20], ['N', 9.3, 22], ['V', 12, 22], ['P', 3, 5.5], ['P', 10.5, 5.5], ...row('P', 2, 13.5, 5, 2.4), ['P', 4, 21], ['A', 9, 10.8], ['C', 1, 7, 'Entrance'], ['C', 13, 15.8, 'Design office'],
      ['S', 16, 15, 'Hall cabinet'], ...grid('M', 22, 8, 3, 2, 9, 14, 'CNC machine'), ['P', 18.5, 26, 'Programming PC', 40], ['A', 31, 15], ['C', 15.2, 5, 'Hall'], ['C', 46.8, 28, 'Hall'], ['C', 58.6, 7, 'Store'], ['C', 58.6, 24, 'Loading bay']] }],
  sys: { 10: '8 office PCs, file server with drawings', 20: '6 cameras, recorder', 30: 'Visitors', 40: '6 CNC machines and the programming PC. No internet, only the file server', 99: 'Router, 2 switches, 2 access points' },
  care: 'Never restart anything while a machine is cutting. Ask in the hall first, every time.', hard: 'Old PCs in the machines, dust, and motors that disturb copper cable. That is why the hall is connected by fibre.' },

{ no: 104, id: 'mall', contact: 'Robert Vidas, manager', minutes: 15, name: 'Mall', from: null, place: 'Garage and three floors, 120 by 60 metres', line: 'Two fibre lines from different providers', router: 'CCR2004', guest: ['10.104.32.0/21', 2046],
  floors: [
  upperMall('Garage', [['Parking north', 0, 0, 120, 22], ['Parking south', 0, 38, 120, 22]], [['Z', 53, 27], ['C', 4, 9, 'Way in, number plates', 50], ['G', 9, 15, 'Way in'], ['I', 4, 18, 'Way in'], ['C', 4, 54, 'Way out, number plates', 50], ['G', 9, 48, 'Way out'], ['I', 4, 44, 'Way out'], ['C', 60, 10, 'Parking north'], ['C', 60, 50, 'Parking south'], ['C', 105, 14, 'Parking north'], ['C', 105, 46, 'Parking south']]),
  { n: 'Ground floor', w: 120, h: 60, rooms: [['Supermarket', 0, 0, 50, 22], ['Shoes', 50, 0, 35, 22], ['Phones', 85, 0, 35, 22], ['Walkway west', 0, 22, 50, 16], ['Server room', 50, 22, 10, 8], ['Security', 50, 30, 10, 8], ['Escalators', 60, 22, 10, 16], ['Walkway east', 70, 22, 50, 16], ['Clothes', 0, 38, 45, 22], ['Main entrance', 45, 38, 30, 22], ['Deliveries', 75, 38, 45, 22]],
    d: [['R', 51.5, 26.4], ['O', 54, 26.4], ['S', 56.4, 26.4], ['V', 58.7, 26.4], ['N', 52.5, 28.8], ['N', 57.5, 28.8], ['P', 53, 36, 'Security PC', 40], ['P', 57, 36, 'Security PC', 40], ['X', 46, 18, 'Supermarket'], ['X', 60, 18, 'Shoes'], ['X', 92, 18, 'Phones'], ['X', 38, 42, 'Clothes'], ['A', 25, 30], ['A', 95, 30], ['C', 4, 30, 'Walkway'], ['C', 40, 26, 'Walkway'], ['C', 74, 34, 'Walkway'], ['C', 114, 30, 'Walkway'], ['C', 65, 35, 'Escalators'], ['C', 48, 56, 'Main entrance'], ['C', 72, 56, 'Main entrance'], ['C', 108, 48, 'Deliveries']] },
  upperMall('First floor', [['Fashion', 0, 0, 60, 22], ['Sports', 60, 0, 60, 22], ['Drugstore', 0, 38, 60, 22], ['Toilets, storage', 60, 38, 60, 22]], [['X', 50, 18, 'Fashion'], ['X', 66, 18, 'Sports'], ['X', 50, 42, 'Drugstore'], ['A', 25, 30], ['A', 95, 30], ['C', 4, 30, 'Walkway'], ['C', 40, 34, 'Walkway'], ['C', 74, 26, 'Walkway'], ['C', 114, 30, 'Walkway'], ['C', 65, 35, 'Escalators']]),
  upperMall('Second floor', [['Cinema', 0, 0, 70, 22], ['Restaurant', 70, 0, 50, 22], ['Toys', 0, 38, 50, 22], ['Mall offices', 50, 38, 40, 22], ['Plant room', 90, 38, 30, 22]], [['X', 60, 18, 'Cinema'], ['X', 76, 18, 'Restaurant'], ['X', 45, 42, 'Toys'], ...grid('P', 56, 47, 3, 2, 12, 7), ['A', 25, 30], ['A', 95, 30], ['C', 4, 30, 'Walkway'], ['C', 40, 34, 'Walkway'], ['C', 74, 26, 'Walkway'], ['C', 114, 30, 'Walkway'], ['C', 65, 35, 'Escalators']])],
  sys: { 10: '6 office PCs, server', 20: '22 cameras, 2 recorders', 30: 'Visitors in the walkways', 40: 'Security room: 2 PCs and the camera wall. Only the recorders', 50: '2 ramps, 2 number plate cameras, 2 intercoms, controller', 99: 'Router, main switch, 4 floor switches, 6 access points', '201-210': 'One network for each of the 10 shops. Internet and nothing else' },
  care: 'Work in the server room before 9:00. One mistake there hits every shop.', hard: 'Everything goes through one main switch. There is no second one.', ramp: 'Two hours are free, then the driver pays at the machine. If the way out stays shut on a Saturday, the queue reaches the third row in minutes.' },

{ no: 105, id: 'notary', contact: 'Božidar Hren, notary', minutes: 10, name: 'Notary', from: 'lawyers', place: "First floor, above the lawyers", line: 'One fibre line',
  floors: [{ n: 'First floor', w: 16, h: 10, rooms: [['Waiting room', 0, 0, 6, 5], ['Notary', 6, 0, 5, 5], ['Clerks', 11, 0, 5, 5], ['Corridor', 0, 5, 16, 1.5], ['Archive', 0, 6.5, 6, 3.5], ['Rack', 6, 6.5, 3, 3.5], ['Kitchen, WC', 9, 6.5, 7, 3.5]],
    d: [['R', 6.7, 8], ['S', 8.3, 8], ['N', 6.7, 9.3], ['V', 8.3, 9.3], ['P', 8.5, 3.2], ['P', 12, 3.2], ['P', 13.6, 3.2], ['P', 15.2, 3.2], ['T', 3, 9], ['A', 8, 5.75], ['C', .7, 4, 'Entrance'], ['C', 5.2, 8, 'Archive']] }],
  sys: { 10: '4 PCs, printer, server', 20: '2 cameras, recorder', 30: 'Waiting room', 99: 'Router, switch, access point' },
  care: 'Documents must never be lost. The server is copied every night to a second place.', hard: 'The copy has run every night for years, and nobody has ever tried to restore one.' },

{ no: 106, id: 'accountant', contact: 'Mirela Tomac, owner', minutes: 10, name: 'Accountant', from: 'lawyers', place: 'Second floor, same building', line: 'One fibre line',
  floors: [{ n: 'Second floor', w: 16, h: 10, rooms: [['Open office', 0, 0, 10, 5], ['Boss', 10, 0, 6, 5], ['Corridor', 0, 5, 16, 1.5], ['Rack', 0, 6.5, 3, 3.5], ['Meeting room', 3, 6.5, 6, 3.5], ['Kitchen, WC', 9, 6.5, 7, 3.5]],
    d: [['R', .7, 8], ['S', 2.2, 8], ['N', .7, 9.3], ['V', 2.2, 9.3], ...grid('P', 1.2, 2, 3, 2, 2.6, 1.8), ['P', 13, 3], ['P', 6, 8.6], ['T', 9.2, 2], ['T', 9.2, 3.8], ['A', 8, 5.75], ['C', 15.3, 5.75, 'Entrance'], ['C', 3, 5.75, 'Corridor']] }],
  sys: { 10: '8 PCs, 2 printers, server', 20: '2 cameras, recorder', 30: 'Visitors', 99: 'Router, switch, access point' },
  care: 'From the 25th to the end of the month nothing may be changed. That is when wages are paid.', hard: 'Two people work from home through a WireGuard tunnel to the office. Their home networks are part of the problem.' },

{ no: 107, id: 'kindergarten', contact: 'Anita Pavlek, head', minutes: 15, name: 'Kindergarten', from: 'school', place: 'One floor with a garden', line: 'One fibre line',
  floors: [{ n: 'Ground floor', w: 30, h: 22, rooms: [['Entrance', 0, 0, 6, 8], ['Office', 6, 0, 5, 8], ['Group 1', 11, 0, 9.5, 8], ['Group 2', 20.5, 0, 9.5, 8], ['Corridor', 0, 8, 30, 2], ['Kitchen', 0, 10, 7, 6], ['Rack', 7, 10, 3, 6], ['Group 3', 10, 10, 10, 6], ['Gym', 20, 10, 10, 6], ['Garden', 0, 16, 30, 6, 'open']],
    d: [['R', 7.8, 12.6], ['S', 9.2, 12.6], ['N', 8.5, 14.8], ['P', 7.2, 4], ['P', 9.6, 4], ['P', 3.5, 14], ['T', 8.4, 6.6], ['A', 8.5, 9], ['A', 22, 9], ['C', 1, 5, 'Entrance'], ['C', 29, 17, 'Garden gate'], ['C', 1, 20.5, 'Garden']] }],
  sys: { 10: '3 PCs, printer', 20: '3 cameras, recorder', 30: 'Parents at events', 99: 'Router, switch, 2 access points' },
  care: 'Cameras only at the entrance and in the garden, never in the group rooms.', hard: 'Nobody there knows anything about computers. All descriptions on the phone are wrong but friendly.' },

{ no: 108, ros: 6, id: 'library', contact: 'Vlasta Rukavec, librarian', minutes: 20, name: 'Library', from: 'school', place: 'One floor in an old town building', line: 'One fibre line',
  floors: [{ n: 'Ground floor', w: 28, h: 18, rooms: [['Front desk', 0, 0, 10, 7], ['Public PCs', 0, 7, 10, 5], ['Reading hall', 10, 0, 18, 12], ['Children', 0, 12, 12, 6], ['Office', 12, 12, 8, 6], ['Rack', 20, 12, 3, 6], ['WC', 23, 12, 5, 6]],
    d: [['R', 20.8, 14.6], ['S', 22.2, 14.6], ['N', 21.5, 16.8], ['P', 3, 4], ['P', 6, 4], ['P', 15, 16], ...grid('P', 1.4, 9, 4, 2, 2.4, 1.9, 'Public PC', 40), ['T', 8.7, 4], ['T', 18, 16], ['A', 19, 4], ['A', 7, 15], ['C', .8, 6, 'Entrance'], ['C', 27, 10.8, 'Reading hall'], ['C', 11, 10.8, 'Reading hall']] }],
  sys: { 10: '3 staff PCs, 2 printers', 20: '3 cameras, recorder', 30: 'Visitors', 40: '8 public PCs. Internet only', 99: 'Router, switch, 2 access points' },
  care: 'Old protected building. You may not drill into the walls, so cables run in trunking.', hard: 'Thick stone walls eat the Wi-Fi, and strangers sit at the public PCs all day.' },

{ no: 109, id: 'sportshall', contact: 'Dražen Kolak, caretaker', minutes: 20, name: 'Sports hall', from: 'school', place: 'Hall with stands for 600 people', line: 'One fibre line', guest: ['10.109.32.0/22', 1022],
  floors: [{ n: 'Ground floor', w: 44, h: 52, rooms: [['Car park', 0, 30, 44, 22, 'open'], ['Court', 0, 0, 32, 24], ['Stands', 0, 24, 32, 6], ['Entrance', 32, 0, 12, 8], ['Tickets', 32, 8, 12, 4], ['Changing rooms', 32, 12, 12, 10], ['Rack', 32, 22, 5, 8], ['Office', 37, 22, 7, 8]],
    d: [['R', 33.2, 25], ['S', 35.6, 25], ['N', 34.4, 28], ['P', 39, 26], ['P', 42, 26], ['P', 41, 10.4, 'Tickets'], ['T', 40.5, 28.6], ['M', 16, 1.6, 'Scoreboard'], ['A', 8, 12], ['A', 24, 12], ['A', 16, 27], ['C', 43, 5, 'Entrance'], ['C', 1, 5, 'Court'], ['C', 31, 5, 'Court'], ['C', 1, 28.5, 'Stands'], ['C', 30.8, 28.5, 'Stands'], ['C', 33, 11.2, 'Tickets'], ['C', 2, 34, 'Car park'], ['Z', 36.2, 28], ['C', 26, 49.6, 'Way in, number plates', 50], ['G', 29, 45, 'Way in'], ['I', 32, 49.6, 'Way in'], ['C', 41, 49.6, 'Way out, number plates', 50], ['G', 38, 45, 'Way out']] }],
  sys: { 10: '3 PCs, printer', 20: '7 cameras, recorder', 30: 'Visitors, up to 600 at once', 40: 'Scoreboard', 50: '2 ramps, 2 number plate cameras, intercom, controller', 99: 'Router, switch, 3 access points' },
  care: 'No work during a match. No camera in the changing rooms or facing their doors.', hard: 'The access points hang 9 metres up. A ladder is not enough, you need a lift platform and a date.', ramp: 'Quiet all week, then 200 cars leave in ten minutes after a match. On match days the ramp is set to stay open.' },

{ no: 110, id: 'metal', contact: 'Zvonko Bakar, owner', minutes: 30, name: 'Metal workshop', from: 'cnc', place: 'One hall with a small office', line: 'One fibre line',
  floors: [{ n: 'Ground floor', w: 40, h: 20, rooms: [['Office', 0, 0, 8, 10], ['Rack', 0, 10, 4, 5], ['WC', 4, 10, 4, 5], ['Changing room', 0, 15, 8, 5], ['Workshop', 8, 0, 22, 20], ['Store', 30, 0, 10, 20]],
    d: [['R', 1, 12.4], ['S', 3, 12.4], ['N', 1, 14.2], ['V', 3, 14.2], ['P', 2, 4], ['P', 5, 4], ['P', 2, 8], ['T', 6, 8], ['M', 13, 6, 'Laser cutter'], ['M', 24, 6, 'Press'], ['M', 18, 15, 'Welding robot'], ['A', 6.8, 6], ['A', 19, 10], ['C', 7.2, 1.6, 'Entrance'], ['C', 9, 18.8, 'Workshop'], ['C', 29, 1.4, 'Workshop'], ['C', 38.8, 18.6, 'Store']] }],
  sys: { 10: '3 PCs, printer, server', 20: '4 cameras, recorder', 30: 'Visitors', 40: 'Laser cutter, press, welding robot', 99: 'Router, switch, 2 access points' },
  care: 'Helmet and goggles in the workshop. Look away from the welding light.', hard: 'A connection drops for seconds whenever somebody welds. The cable runs next to the power line.' },

{ no: 111, id: 'haulage', contact: 'Nikolina Šimac, dispatcher', minutes: 30, name: 'Haulage company', from: 'cnc', place: 'Office, workshop and a yard for 40 lorries', line: 'Fibre line, LTE as backup',
  floors: [{ n: 'Whole site', w: 100, h: 60, rooms: [['Office', 0, 0, 16, 12], ['Dispatch', 16, 0, 14, 12], ['Rack', 30, 0, 6, 12], ['Workshop', 36, 0, 24, 12], ['Fuel station', 60, 0, 40, 12, 'open'], ['Lorry yard', 0, 12, 86, 48, 'open'], ['Gate', 86, 12, 14, 48, 'open']],
    d: [['R', 31.5, 5.5], ['S', 34.4, 5.5], ['N', 31.5, 9.5], ['V', 34.4, 9.5], ...row('P', 2.5, 8, 4, 3.4), ...row('P', 18, 8, 4, 3.2, 'Dispatch'), ['T', 13.6, 4], ['Z', 33, 7.6], ['A', 22, 4.6], ['A', 34, 24, 'Yard mast'], ['A', 60, 30, 'Yard mast'], ['C', 1, 14, 'Office door'], ['C', 30, 30, 'Yard'], ['C', 64, 10, 'Fuel station'], ['C', 40, 50, 'Yard'], ['C', 58, 10, 'Workshop'],
      ['S', 92, 34, 'Gate cabinet'], ['C', 89, 22, 'Way in, number plates', 50], ['G', 95, 26, 'Way in'], ['I', 97, 32, 'Way in'], ['C', 89, 46, 'Way out, number plates', 50], ['G', 95, 44, 'Way out'], ['C', 84, 54, 'Yard']] }],
  sys: { 10: '8 PCs, printer, server', 20: '6 cameras, recorder', 30: 'Drivers', 50: '2 ramps, 2 number plate cameras, intercom, controller', 99: 'Router, 2 switches, 3 access points' },
  care: 'They drive day and night. There is no good time for an outage, only a less bad one.', hard: 'The gate is more than 100 metres of cable away, so it has its own switch and a fibre in the ground. Diggers love it.', ramp: 'It opens by itself for the 40 lorries on the list. Strange lorries ring the intercom.' },

{ no: 112, id: 'quarry', contact: 'Ante Buljan, foreman', minutes: 45, name: 'Quarry', from: 'cnc', place: 'Open ground, 400 by 250 metres', line: 'LTE only, there is no cable to the site', open: true,
  floors: [{ n: 'Whole site', w: 400, h: 250, rooms: [['Office', 20, 20, 34, 24], ['Weighbridge', 62, 20, 34, 24, 'open'], ['Workshop', 20, 54, 50, 26], ['Crusher', 180, 90, 60, 45, 'open'], ['Pit', 270, 20, 120, 210, 'open']],
    d: [['R', 26, 32], ['S', 34, 32], ['N', 30, 39], ['P', 42, 32], ['P', 48, 32], ['P', 34, 72, 'Workshop'], ['M', 80, 36, 'Scale'], ['A', 50, 39], ['A', 60, 66], ['C', 22, 48, 'Office'], ['C', 66, 40, 'Number plates in'], ['C', 92, 40, 'Number plates out'], ['C', 66, 76, 'Workshop'], ['B', 40, 16, 'To crusher'], ['B', 48, 16, 'To pit'],
      ['S', 206, 112, 'Crusher cabinet'], ['B', 196, 112, 'To office'], ['C', 186, 128, 'Crusher'], ['C', 234, 128, 'Crusher'],
      ['S', 300, 130, 'Pit mast'], ['B', 290, 130, 'To office'], ['C', 300, 116, 'Pit'], ['C', 300, 144, 'Pit']] }],
  sys: { 10: '3 PCs', 20: '8 cameras, recorder', 30: 'Not switched on', 40: 'Weighbridge scale', 99: 'Router, 3 switches, 2 access points, 2 wireless bridges' },
  care: 'Before a blast everybody leaves the pit, you too. Helmet and vest always.', hard: 'Crusher and pit hang on two wireless bridges. Dust on the antenna or a new heap of stone in between, and they are gone.' },

{ no: 113, ros: 6, id: 'sawmill', contact: 'Josip Hodak, owner', minutes: 45, name: 'Sawmill', from: 'cnc', place: 'Saw hall, drying kiln and timber yard', line: 'One fibre line',
  floors: [{ n: 'Whole site', w: 80, h: 40, rooms: [['Office', 0, 0, 14, 10], ['Rack', 14, 0, 6, 10], ['Drying kiln', 20, 0, 20, 10], ['Saw hall', 0, 10, 40, 30], ['Timber yard', 40, 0, 40, 40, 'open']],
    d: [['R', 15.4, 5], ['S', 18.4, 5], ['N', 17, 8.4], ['P', 2.5, 6], ['P', 6, 6], ['P', 9.5, 6], ['T', 12.4, 6], ['M', 14, 24, 'Saw line'], ['M', 24, 6, 'Kiln control'], ['M', 32, 6, 'Kiln alarm'], ['A', 12.4, 2.4], ['A', 22, 18], ['C', 1, 8.6, 'Office door'], ['C', 1.6, 38, 'Saw hall'], ['C', 38.4, 12, 'Saw hall'], ['C', 42, 20, 'Timber yard'], ['C', 60, 4, 'Timber yard'], ['C', 60, 38, 'Timber yard']] }],
  sys: { 10: '3 PCs, printer', 20: '6 cameras, recorder', 30: 'Visitors', 40: 'Saw line, kiln control, kiln alarm', 99: 'Router, switch, 2 access points' },
  care: 'Sawdust burns. No open cabinet in the hall, and no drilling without the foreman.', hard: 'The kiln alarm must get out at night too. A quiet phone can mean that the alarm itself is broken.' },

{ no: 114, id: 'restaurant', contact: 'Lucija Barun, owner', minutes: 15, name: 'Restaurant', from: 'mall', place: 'Second floor of the mall', line: 'Through the mall network, VLAN 209', inMall: true,
  floors: [{ n: 'Second floor of the mall', w: 50, h: 22, rooms: [['Dining room', 0, 0, 28, 22], ['Bar', 28, 0, 8, 10], ['WC', 28, 10, 8, 12], ['Kitchen', 36, 0, 14, 14], ['Office, rack', 36, 14, 7, 8], ['Store', 43, 14, 7, 8]],
    d: [['R', 37.6, 17.6], ['S', 41.2, 17.6], ['N', 37.6, 20.4], ['P', 41.2, 20.4], ['K', 25, 4, 'Till'], ['K', 32, 4, 'Till at the bar'], ['M', 34, 7.6, 'Order printer'], ['M', 40, 5, 'Order printer'], ['A', 9, 11], ['A', 21, 11], ['C', 1.4, 3.6, 'Entrance'], ['C', 26.6, 19.6, 'Dining room'], ['C', 30, 7.6, 'Bar']] }],
  sys: { 10: 'Office PC', 20: '3 cameras, recorder', 30: 'Guests', 40: '2 tills, 2 order printers, tablets of the waiters', 99: 'Router, switch, 2 access points' },
  care: 'Come after 14:30. At noon nobody has time for you.', hard: 'If the kitchen printer fails, no order arrives. And the fault may be in the mall network, which you look after as well.' },

{ no: 115, id: 'cinema', contact: 'Filip Zorko, manager', minutes: 15, name: 'Cinema', from: 'mall', place: 'Second floor of the mall, three screens', line: 'Through the mall network, VLAN 208', inMall: true,
  floors: [{ n: 'Second floor of the mall', w: 70, h: 22, rooms: [['Foyer', 0, 0, 16, 22], ['Screen 1', 16, 0, 18, 15], ['Screen 2', 34, 0, 18, 15], ['Screen 3', 52, 0, 18, 15], ['Projection corridor', 16, 15, 42, 7], ['Office, rack', 58, 15, 12, 7]],
    d: [['R', 60, 18.2], ['S', 63, 18.2], ['N', 66, 18.2], ['V', 60, 20.8, 'Film server', 40], ['P', 63, 20.8], ['P', 66, 20.8], ...row('K', 4, 11, 3, 4, 'Till'), ['M', 25, 18.6, 'Projector 1'], ['M', 43, 18.6, 'Projector 2'], ['M', 54, 18.6, 'Projector 3'], ['A', 8, 6], ['A', 36, 20], ['C', 1.6, 4, 'Entrance'], ['C', 14.4, 19.6, 'Foyer'], ['C', 18, 20.4, 'Corridor'], ['C', 32, 13, 'Exit 1'], ['C', 68, 13, 'Exit 3']] }],
  sys: { 10: '2 PCs', 20: '5 cameras, recorder', 30: 'Guests in the foyer', 40: '3 tills, 3 projectors, film server', 99: 'Router, switch, 2 access points' },
  care: 'Never touch anything during a film. The first one starts at 14:00.', hard: 'Films are huge files that arrive at night. If the line is slow, Friday has no premiere.' },

{ no: 116, id: 'supermarket', contact: 'Sanja Lovrek, branch manager', minutes: 15, name: 'Supermarket', from: 'mall', place: 'Ground floor of the mall', line: 'Through the mall network, VLAN 201', inMall: true,
  floors: [{ n: 'Ground floor of the mall', w: 50, h: 22, rooms: [['Sales floor', 0, 0, 36, 16], ['Checkouts', 0, 16, 36, 6], ['Cold room', 36, 0, 14, 7], ['Store', 36, 7, 14, 7], ['Office, rack', 36, 14, 8, 8], ['Staff', 44, 14, 6, 8]],
    d: [['R', 37.6, 17.4], ['S', 40, 17.4], ['N', 42.6, 17.4], ['P', 37.6, 20.4], ['P', 40, 20.4], ['T', 42.6, 20.4], ...row('K', 8, 19.4, 6, 4.4, 'Till'), ['M', 12, 3.4, 'Scale'], ['M', 18, 3.4, 'Scale'], ['M', 43, 4.6, 'Temperature alarm'], ['A', 7, 9], ['A', 18, 9], ['A', 29, 9], ['C', 1.4, 5, 'Sales floor'], ['C', 34.6, 2, 'Sales floor'], ['C', 13, 14.4, 'Sales floor'], ['C', 24, 14.4, 'Sales floor'], ['C', 3.6, 20.6, 'Entrance'], ['C', 34.6, 17.4, 'Checkouts'], ['C', 48.6, 12.6, 'Store']] }],
  sys: { 10: '2 PCs, printer', 20: '7 cameras, recorder', 30: 'Not switched on', 40: '6 tills, 2 scales, temperature alarm', 99: 'Router, switch, 3 access points for hand scanners' },
  care: 'Only one till at a time, never when people are waiting in line.', hard: 'All 24 ports: 23 are used. The next device needs a second switch, and somebody will bring a cheap one from home.' },

{ no: 117, id: 'hotel', contact: 'Teo Marinac, manager', minutes: 15, name: 'Hotel', from: 'mall', place: 'Four floors, 48 rooms, next to the mall', line: 'Fibre line, LTE as backup', guest: ['10.117.32.0/22', 1022],
  floors: [
  { n: 'Ground floor', w: 50, h: 16, rooms: [['Reception', 0, 0, 12, 9], ['Breakfast room', 12, 0, 18, 9], ['Kitchen', 30, 0, 10, 9], ['Conference', 40, 0, 10, 9], ['Corridor', 0, 9, 50, 2], ['Rack', 0, 11, 6, 5], ['Offices', 6, 11, 10, 5], ['Laundry', 16, 11, 10, 5], ['Spa', 26, 11, 24, 5]],
    d: [['R', 1.4, 13], ['S', 4.2, 13], ['N', 1.4, 15], ['V', 4.2, 15], ['P', 4, 4], ['P', 7, 4], ['P', 10, 13], ['P', 12, 13], ['P', 14, 13], ['T', 10, 4], ['T', 14, 15], ['K', 14, 6.6, 'Till'], ['K', 28, 14, 'Till'], ['A', 21, 5], ['A', 45, 5], ['A', 20, 10], ['C', 1, 7, 'Entrance'], ['C', 11, 7.6, 'Reception'], ['C', 28.6, 7.6, 'Breakfast room'], ['C', 38, 7.6, 'Deliveries'], ['C', 30, 10, 'Corridor'], ['C', 49, 10, 'Back door'], ['Z', 2.8, 15]] },
  { n: 'Floors 1 to 3, all the same', times: 3, w: 50, h: 16, rooms: [...Array.from({ length: 8 }, (_, i) => ['Room ' + (i + 1), i * 6, 0, 6, 7]), ['Lift', 48, 0, 2, 7], ['Corridor', 0, 7, 50, 2], ...Array.from({ length: 8 }, (_, i) => ['Room ' + (i + 9), i * 6, 9, 6, 7]), ['Rack', 48, 9, 2, 7]],
    d: [['S', 49, 13.6], ...row('M', 4.6, 4.6, 8, 6, 'TV'), ...row('M', 4.6, 14, 8, 6, 'TV'), ...row('A', 7, 8, 4, 12), ['C', 4.4, 8, 'Corridor'], ['C', 48.6, 8, 'Lift']] },
  { n: 'Car park', w: 50, h: 28, rooms: [['Car park', 0, 0, 50, 28, 'open']],
    d: [['S', 25, 5, 'Outdoor cabinet'], ['A', 25, 14], ['C', 2, 24, 'Car park'], ['C', 48, 24, 'Car park'], ['C', 2, 5, 'Way in, number plates', 50], ['G', 7, 9, 'Way in'], ['I', 11, 5, 'Way in'], ['C', 48, 5, 'Way out, number plates', 50], ['G', 43, 9, 'Way out']] }],
  sys: { 10: '5 PCs, 2 printers, server', 20: '14 cameras, recorder', 30: 'Hotel guests, up to 300 devices', 40: '48 room TVs, 2 tills', 50: '2 ramps, 2 number plate cameras, intercom, controller', 99: 'Router, 5 switches, 16 access points' },
  care: 'Never knock at a guest room yourself. Reception decides which room is free, and when.', hard: 'Guests must not see each other. And every complaint is about the Wi-Fi, even when their phone is the problem.', ramp: 'Reception types in the number plate at check-in. The car park hangs on the switch of the first floor, so a fault upstairs also stops the ramp.' },

{ no: 118, id: 'dentist', contact: 'Goran Petrak, dentist', minutes: 20, name: 'Dental clinic', from: 'accountant', place: 'Own small house', line: 'One fibre line',
  floors: [{ n: 'Ground floor', w: 20, h: 12, rooms: [['Reception', 0, 0, 7, 6], ['Waiting room', 7, 0, 5, 6], ['X-ray', 12, 0, 4, 6], ['Rack, store', 16, 0, 4, 6], ['Surgery 1', 0, 6, 6.5, 6], ['Surgery 2', 6.5, 6, 6.5, 6], ['Office', 13, 6, 7, 6]],
    d: [['R', 17, 2.8], ['S', 19, 2.8], ['N', 17, 4.8], ['V', 19, 4.8], ['P', 2.4, 3], ['P', 5, 3], ['P', 4.6, 9, 'Surgery 1', 40], ['P', 11, 9, 'Surgery 2', 40], ['P', 16, 9], ['T', 18.4, 9], ['M', 14, 3.6, 'X-ray machine'], ['A', 9.6, 3], ['C', 1, 5, 'Entrance'], ['C', 19, 11, 'Back door']] }],
  sys: { 10: '3 PCs, printer, server', 20: '2 cameras, recorder', 30: 'Waiting room', 40: 'X-ray machine, 2 surgery PCs', 99: 'Router, switch, access point' },
  care: 'Patient records. You see as little as possible, and no camera looks into a surgery.', hard: 'The X-ray software runs only on one old Windows version. Updating it is not your decision.' },

{ no: 119, id: 'coldstore', contact: 'Igor Matijaš, shift leader', minutes: 35, name: 'Cold store', from: 'haulage', place: 'Two chambers at minus 25 degrees', line: 'Fibre line, LTE as backup',
  floors: [{ n: 'Ground floor', w: 90, h: 40, rooms: [['Loading bays', 0, 0, 20, 40], ['Cold chamber 1', 20, 0, 30, 25], ['Cold chamber 2', 50, 0, 30, 25], ['Lorries', 80, 0, 10, 40, 'open'], ['Corridor', 20, 25, 60, 5], ['Office', 20, 30, 18, 10], ['Rack', 38, 30, 8, 10], ['Cooling machines', 46, 30, 34, 10]],
    d: [['R', 40, 35], ['S', 44, 35], ['N', 42, 38.6], ...row('P', 23, 36, 4, 3.6), ['T', 36.4, 33], ['M', 30, 8, 'Temperature'], ['M', 42, 18, 'Temperature'], ['M', 60, 8, 'Temperature'], ['M', 72, 18, 'Temperature'], ['A', 10, 20], ['A', 35, 13], ['A', 65, 13], ['A', 50, 27.5], ['C', 2, 5, 'Loading bays'], ['C', 2, 36, 'Loading bays'], ['C', 18, 26, 'Loading bays'], ['C', 48, 3, 'Chamber 1'], ['C', 52, 3, 'Chamber 2'], ['C', 78, 27.5, 'Corridor'], ['C', 82, 20, 'Lorries'], ['C', 60, 38, 'Cooling machines']] }],
  sys: { 10: '4 PCs, printer', 20: '8 cameras, recorder', 30: 'Not switched on', 40: '4 temperature sensors, hand scanners', 99: 'Router, switch, 4 access points' },
  care: 'Warm jacket, and never alone in a chamber. Tell somebody before you go in.', hard: 'Normal cameras and cables do not like minus 25. If the temperature alarm cannot get out, a lorry load of food is lost.' },

{ no: 120, id: 'campsite', contact: 'Nives Orlić, owner', minutes: 120, name: 'Campsite', from: 'hotel', place: 'By the sea, 500 by 300 metres', line: 'Fibre line, LTE as backup', router: 'CCR2004', guest: ['10.120.32.0/21', 2046], open: true,
  floors: [{ n: 'Whole site', w: 500, h: 300, rooms: [['Reception', 20, 12, 40, 28], ['Shop', 66, 12, 40, 28], ['Pitches A', 20, 50, 95, 225, 'open'], ['Toilets', 118, 110, 24, 40], ['Pitches B', 145, 50, 95, 225, 'open'], ['Toilets', 243, 110, 40, 30], ['Pool', 243, 205, 50, 36, 'open'], ['Pitches C', 297, 50, 78, 225, 'open'], ['Toilets', 378, 110, 24, 40], ['Pitches D', 405, 50, 85, 160, 'open'], ['Beach bar', 382, 222, 50, 34], ['Beach', 0, 280, 500, 20, 'open']],
    d: [['R', 26, 30], ['S', 34, 30, 'Reception'], ['N', 42, 34], ['V', 50, 34], ['P', 34, 21], ['P', 43, 21], ['P', 52, 21], ['T', 57, 30], ['Z', 26, 38], ['K', 76, 32, 'Till in the shop'], ['A', 57, 38], ['A', 90, 30], ['C', 5, 12, 'Way in, number plates', 50], ['G', 13, 18, 'Way in'], ['I', 5, 28, 'Way in'], ['C', 5, 44, 'Way out, number plates', 50], ['G', 13, 38, 'Way out'], ['C', 24, 20, 'Reception'], ['C', 100, 34, 'Shop'],
      ...[[67, 100], [67, 210], [192, 100], [192, 210]].flatMap(([x, y]) => [['S', x, y, 'Cabinet'], ['A', x - 28, y - 30], ['A', x + 28, y - 30], ['A', x - 28, y + 30], ['A', x + 28, y + 30], ['A', x, y - 20]]),
      ...[[337, 100], [337, 210]].flatMap(([x, y]) => [['S', x, y, 'Cabinet'], ['A', x - 24, y - 30], ['A', x + 24, y - 30], ['A', x - 24, y + 30], ['A', x + 24, y + 30]]),
      ['C', 288, 210, 'Pool'], ['C', 288, 234, 'Pool'],
      ['S', 447, 130, 'Cabinet'], ...grid('A', 422, 76, 2, 4, 50, 34),
      ['S', 400, 242, 'Beach bar'], ['K', 408, 236, 'Till'], ['K', 416, 236, 'Till'], ['A', 424, 250], ['A', 366, 264, 'Beach'], ['C', 386, 252, 'Beach bar'], ['C', 428, 236, 'Beach webcam']] }],
  sys: { 10: '3 PCs, printer, server', 20: '6 cameras, recorder', 30: 'Guests, about 800 in July', 40: '3 tills', 50: '2 ramps, 2 number plate cameras, intercom, controller', 99: 'Router, 9 switches, 40 access points' },
  care: 'Build in winter. From June to September you only repair.', hard: 'Distance, trees, metal caravans and people. Too few access points leave holes, too many disturb each other.', ramp: 'It opens for booked number plates from the day of arrival to the day of departure. Saturday is change-over day.' }
];
// HQ of smallbigIT, client number 100. Built first, so it already has doors, windows, furniture, the rack and the wall sockets.
// door and window = [x, y of the middle, 'h' in a horizontal wall or 'v' in a vertical one, name]; thing = [name, x, y, width, depth]
const HQ = {
  no: 100, id: 'hq', name: 'HQ of smallbigIT', from: null, place: 'One floor with a car park in front', line: 'One fibre line', star: true,
  floors: [{ n: 'Ground floor', w: 18, h: 20,
    rooms: [["Boss's office", 0, 0, 5, 5], ['Closet', 5, 0, 4, 5], ['Server room', 9, 0, 4, 5], ['Kitchen, WC', 13, 0, 5, 5], ['Office', 0, 5, 13, 7], ['Entrance', 13, 5, 5, 7], ['Car park', 0, 12, 18, 8, 'open']],
    doors: [[15.5, 12, 'h', 'Front door'], [13, 8.5, 'v', 'Office'], [2.5, 5, 'h', 'Boss'], [7, 5, 'h', 'Closet'], [11, 5, 'h', 'Server room'], [15.5, 5, 'h', 'Kitchen']],
    windows: [[0, 2.5, 'v'], [0, 8.5, 'v'], [3.5, 12, 'h'], [9.5, 12, 'h'], [15.5, 0, 'h']],
    things: [['Your desk', 1.8, 11.2, 3.4, .8], ['His desk', 1, 2.5, 2.4, 1], ['Shelves', 5.1, .9, .7, 3.8], ['Shelves', 8.2, .9, .7, 3.8], ['Car', 3, 14.5, 4.6, 2]],
    d: [['R', 10, 1.8], ['L', 11.2, 1.8], ['P', 1.6, 3, "Boss's desk", 10, 1], ['T', 9, 5.5, 'Office', 10, 3], ['M', 6.5, 11.5, 'Monitoring screen', 10, 4], ['P', 2.6, 11.6, 'Your desk', 10, 7], ['V', 10.6, 3.3, '', 10, 23],
      ['S', 12.4, 1.8], ['A', 9, 8.4, 'Office', 99, 5], ['J', 1.4, 12, 'Your desk, socket 08', 40, 8], ['C', 17.3, 6, 'Entrance', 20, 9], ['C', 11, 12.6, 'Car park', 20, 10], ['C', 12.5, 4.3, 'Server room', 20, 11], ['N', 11.8, 3.3, '', 20, 23]] }],
  sys: { 10: '2 PCs, printer, server, monitoring screen, staff Wi-Fi', 20: '3 cameras, recorder', 30: 'Visitors', 40: 'Workbench: socket 08 at your desk, for setting up new devices. No internet', 99: 'Router, LAN switch, PoE switch, access point' },
  care: 'Panel number and port number are always the same: panel 07 goes to port 7. Keep it that way.', hard: 'If HQ is down, you are blind: no CRM, no mail and no tunnel to any client.',
  // The rack from top to bottom. power = socket on the power strip.
  rack: { x: 11.2, y: 1.2, units: [['Patch panel, 24 numbers', 1], ["Provider's box", 1, { power: 6 }], ['Router', 1, { power: 1 }], ['LAN switch, 24 ports', 1, { power: 2 }], ['PoE switch, 24 ports', 1, { power: 3 }], ['Server', 2, { power: 4 }], ['Recorder', 2, { power: 5 }], ['Power strip, 8 sockets', 1], ['UPS', 2]] },
  // Wall sockets: number on the panel = number on the wall. [name, switch, patched = there is already a cable from the panel to the switch, x and y on the wall]
  // 1 and 2, 7 and 8 share one plate. 5 is in the ceiling, 9 to 11 are beside their cameras.
  sockets: { 1: ['Boss', 'LAN', true, 0, 3.8], 2: ['Boss', '', false, 0, 3.8], 3: ['Printer', 'LAN', true, 9.5, 5], 4: ['Monitoring screen', 'LAN', true, 6.5, 12], 5: ['Access point', 'PoE', true, 9, 8.4], 6: ['Kitchen', '', false, 18, 2.5],
    7: ['Your desk', 'LAN', false, 1.4, 12], 8: ['Your desk', 'PoE', true, 1.4, 12], 9: ['Camera entrance', 'PoE', true, 18, 6], 10: ['Camera car park', 'PoE', true, 11, 12], 11: ['Camera server room', 'PoE', true, 13, 4.3], 12: ['Entrance', '', false, 18, 9] },
  spots: { start: [15.5, 11], boss: [14.5, 9.5], bossSeat: [2.2, 1.8], yourChair: [3.4, 10.8], carDoor: [5, 14.2] }
};

// Video. rec = where each recorder can be watched from; live = cameras that are only watched and never stored, and from where.
// LAN = only inside the building or through the tunnel from HQ. WAN = also from outside, through a forwarded port in the router.
const VIDEO = {
  hq: { rec: ['LAN'], live: { 'Server room': 'LAN' }, why: 'The server room camera is only watched. The other two are stored.' },
  lawyers: { rec: ['LAN'], live: { Corridor: 'LAN' }, why: 'Nothing leaves the building, because clients of a lawyer are confidential.' },
  school: { rec: ['LAN'], live: { 'Entrance hall': 'LAN' }, why: 'The secretary watches the entrance hall live. Pictures of children never go outside.' },
  cnc: { rec: ['LAN'], live: { Hall: 'WAN' }, why: 'The boss watches the machines from home at night. The hall is not stored, so that workers are not recorded all day.' },
  mall: { rec: ['LAN', 'WAN'], live: { Escalators: 'LAN' }, second: ['Parking north', 'Parking south', 'Deliveries', 'Main entrance'], why: 'Recorder 2 has the garage and the entrances. A security company watches it from outside at night. Recorder 1 has the walkways and stays inside.' },
  notary: { rec: ['LAN'], live: {}, why: 'Everything is stored and nothing is visible from outside.' },
  accountant: { rec: ['LAN'], live: { Corridor: 'LAN' }, why: 'Only the entrance is stored.' },
  kindergarten: { rec: ['LAN'], live: { Garden: 'LAN' }, why: 'The garden is only watched, never stored. Nothing is visible from outside.' },
  library: { rec: ['LAN'], live: { 'Reading hall': 'LAN' }, why: 'The front desk watches the reading hall. Only the entrance is stored.' },
  sportshall: { rec: ['WAN'], live: { Court: 'WAN' }, why: 'The two court cameras show matches to the club from outside. The caretaker opens the recorder from home.' },
  metal: { rec: ['WAN'], live: { Workshop: 'LAN' }, why: 'The owner checks the entrance and store from home. The foreman watches the workshop on site.' },
  haulage: { rec: ['WAN'], live: { Workshop: 'LAN' }, why: 'Dispatchers also work from home at night and need the yard.' },
  quarry: { rec: ['LAN'], live: { Crusher: 'LAN', Pit: 'LAN' }, why: 'The LTE line has no public address of its own, so no port can be forwarded. From outside it only works through the tunnel.' },
  sawmill: { rec: ['LAN'], live: { 'Saw hall': 'WAN' }, why: 'The owner looks into the saw hall from outside at night because of the danger of fire.' },
  restaurant: { rec: ['WAN'], live: {}, why: 'The owner wants to look from home. The port must be forwarded twice: in the mall router and in his own.' },
  cinema: { rec: ['LAN'], live: { Foyer: 'LAN' }, why: 'The manager watches the queue in the foyer. Exits, corridor and entrance are stored.' },
  supermarket: { rec: ['LAN'], live: { Store: 'LAN' }, why: 'Only the branch manager may see the recordings, on site.' },
  hotel: { rec: ['LAN'], live: { 'Breakfast room': 'LAN' }, why: 'Guests expect that nobody outside sees them. HQ gets in only through the tunnel.' },
  dentist: { rec: ['LAN'], live: {}, why: 'Medical practice. Everything stays inside.' },
  coldstore: { rec: ['WAN'], live: { 'Cooling machines': 'WAN' }, why: 'Customers check their loads from outside, and the cooling company looks at the machines before it drives out.' },
  campsite: { rec: ['LAN'], live: { 'Beach webcam': 'WAN', Pool: 'LAN' }, why: 'The beach webcam shows only sea and sky for the website. The lifeguard watches the pool on site.' }
};
// The three clients in the mall have no public address of their own, and the quarry has none at all.
const publicAddress = c => c.inMall ? 'the public address of the mall' : c.id === 'quarry' ? '' : '203.0.113.' + c.no;

// Every device with its network, address, switch and port. Devices of a repeated floor are counted once per floor.
const KIND = { R: 'Router', O: 'Main switch', S: 'PoE switch', A: 'Access point', C: 'Camera', N: 'Recorder', V: 'Server', P: 'PC', T: 'Printer', K: 'Till', M: 'Device', X: 'Shop', B: 'Wireless bridge', G: 'Ramp', I: 'Intercom', Z: 'Ramp controller', L: 'LAN switch', J: 'Free wall socket' };
const NET = { R: 99, O: 99, S: 99, A: 99, B: 99, C: 20, N: 20, V: 10, P: 10, T: 10, K: 40, M: 40, G: 50, I: 50, Z: 50, L: 99, J: 40 };
function build(c) {
  const next = {}, out = [], count = {}, v = VIDEO[c.id]; let shop = 200, outside = 8000;
  const take = (net, from) => { const k = net + '.' + from; next[k] = (next[k] ?? from - 1) + 1; return `10.${c.no}.${net}.${next[k]}`; };
  c.floors.forEach((f, fi) => { for (let t = 0; t < (f.times || 1); t++) {
    const first = f.d.find(d => 'SL'.includes(d[0])); let cur = first; const ports = new Map();
    f.d.forEach((d, i) => {
      const [k, x, y, name, vlan, fixed] = d; if ('SL'.includes(k)) cur = d;
      const net = k === 'X' ? ++shop : vlan || NET[k];
      const n = count[k] = (count[k] || 0) + 1;
      const address = k === 'R' ? `10.${c.no}.99.1` : 'PJ'.includes(k) ? 'by DHCP' : k === 'X' || k === 'O' || k === 'S' || k === 'L' || k === 'N' || k === 'V' || k === 'Z' ? take(net, 2) : k === 'T' ? take(net, 11) : take(net, 11);
      let port = 0, cable = 0;
      if (!'RSOL'.includes(k)) { port = fixed || (ports.get(cur) || 0) + 1; ports.set(cur, port); cable = Math.round(Math.abs(cur[1] - x) + Math.abs(cur[2] - y) + 6); }
      let store = '', seen = '', forward = 0;
      if (k === 'N') { seen = v.rec[n - 1]; store = 'stores'; }
      if (k === 'C') {
        if (net === 50) { store = 'plate'; seen = 'LAN'; }
        else if (v.live[name]) { store = 'live'; seen = v.live[name]; }
        else { store = v.second && v.second.includes(name) ? 'recorder 2' : 'recorder 1'; seen = v.rec[store === 'recorder 2' ? 1 : 0]; }
      }
      if (seen === 'WAN' && (k === 'N' || store === 'live')) forward = ++outside;
      out.push({ kind: k, store, seen, forward, n, name: k === 'M' ? name : KIND[k] + ' ' + n, where: k === 'M' ? '' : name || '', floor: f.times ? 'Floor ' + (t + 1) : f.n, fi, i, t, x, y, net, address, port, cable, sw: cur });
    });
    out.filter(o => o.fi === fi && o.t === t).forEach(o => { o.swName = (out.find(q => 'SL'.includes(q.kind) && q.fi === fi && q.t === t && f.d[q.i] === o.sw) || {}).name; });
  } });
  return out;
}
if (typeof module !== 'undefined') module.exports = { HQ, CLIENTS, VIDEO, build: c => build(c) };
