# ITpro: tools and how to use them

For Claude Code. This document says **with which tools and in which order** the game is built. What the world looks like and how it behaves is only in `design.md`. If something is missing there, ask; don't decide it here.

## 1. Tools

| Tool | For what |
|---|---|
| **Godot 4.5 or later**, renderer Forward+ | The game |
| **Blender** through MCP | The models, exported as `.glb` |
| **Godot CEF**, addon from the Asset Library | Shows web pages on surfaces in 3D: the screens of the PC and phone. Not tested in this project yet |
| **Node.js** | Runs the network test |
| **Git with LFS** | One commit for each approved step |

## 2. Files

| File | What it is | May you change it? |
|---|---|---|
| `design.md` | The world | Only after asking. Points marked (proposal) are not confirmed |
| `day1.md` | Every line of day 1 with its trigger | Texts: no. Triggers: only after asking |
| `clients.js` | HQ and 20 clients: rooms, devices, networks, people | Add what is missing. Keep the rest |
| `hq-setup.js` | The running network of HQ, and the class `World` | Extend it. Keep the names of the functions |
| `core/` | The network simulation | Only for a real fault, and only with a test that shows it |
| `test/day1.test.js` | Plays day 1 without 3D | Add checks. Never remove one to make it pass |
| `test/browser.html` | Shows that everything also runs in a web page | no |
| `plans.html` | Drawings of all buildings, reads `clients.js` | no |
| `from-lab/` | WinBox windows as a web page, to be reused | Copy from it. Not playable by itself |

**Read `design.md` only where you need it:**

| You work on | Section |
|---|---|
| anything, once at the beginning | 1 |
| models, light, colours, sound | 3 |
| keys, hands, items, PC and laptop | 4 |
| HQ, rack, closet, phone, programs | 5 |
| dialogue box and notepad | 3 |
| clients, happiness, jobs | 7 |
| addresses, networks, equipment | 8 |

## 3. How to work

1. **The network core decides what works.** The 3D side tells it what is plugged in and asks what happens. Never switch on a light, open a page or give out an address on your own.
2. **Small steps.** After each one start the game, take a screenshot, and look at it before you go on.
3. **Test after every change:** `node test/day1.test.js`. The last line must be `all good`.
4. **Say what doesn't work.** Don't hide a problem behind a pretty picture.
5. **Commit only after a step was approved.** The repository is public: nothing real goes into it, no screenshots of real systems either.

## 4. The network: `World`

In Node: `const { World } = require('./hq-setup.js')`.
In a web page, load in this order: `core/engine.js`, `core/schema.js`, `core/config.js`, `core/cli.js`, `clients.js`, `hq-setup.js`. Then `new ITpro.World()`. `test/browser.html` shows it.

An end of a cable is written `thing:port`:

| End | Meaning |
|---|---|
| `pc-you:nic`, `pc-boss:nic`, `server:nic`, `printer:nic` | network port of a computer or device |
| `wall:7` | wall socket 07 |
| `panel:7` | number 07 on the patch panel. The cable inside the wall is already there |
| `hq-lan:ether7` | port 7 of the LAN switch |
| `hq-poe:ether8` | port 8 of the PoE switch |
| `hq-gw:ether4` | port 4 of the router |

```js
const w = new World();                      // 8:00 on day 1: HQ runs, the player's PC is not connected
const id = w.plug('pc-you:nic');            // one end in, the other end is in the hand
w.put(id, 'wall:7');                        // the other end into the wall socket
w.light('pc-you:nic');                      // false: nothing is connected at the panel yet
w.plug('panel:7', 'hq-lan:ether7');         // both ends at once
w.light('pc-you:nic');                      // true
w.address('pc-you');                        // '10.100.10.198'
w.ping('pc-you', '1.1.1.1');                // 4 = four answers of four
w.opens('pc-you', 'crm');                   // true. Also 'mail'
```

| Function | What it does |
|---|---|
| `plug(a, b)` | New cable. Returns its number, or `null` if a port is taken. Without `b` one end stays in the hand |
| `put(id, end)` | Free end into a port. `false` if that isn't possible |
| `unplug(end)` | Pulls one end. Returns the number of the cable |
| `taken(end)` | Is something in this port? |
| `cord(thing, true or false)` | Power cord in or out: `provider`, `hq-gw`, `hq-lan`, `hq-poe`, `server`, `recorder`, `pc-boss`, `pc-you`, `printer`, `screen` |
| `joinWifi('staff')` | Phone: `'staff'`, `'guest'` or `null` |
| `light(end)` | Is the link light on? |
| `address(host)`, `ping(host, to)`, `opens(host, page)` | `169.254.x.x` means: no answer from DHCP |
| `winbox(host, address)` | Can WinBox reach this device? |
| `picture(camera)` | `cam-entrance`, `cam-parking`, `cam-server` |
| `terminal(device, command)` | Lines of the RouterOS terminal. The player may only look until `setUser('full')` |
| `mayChange(device)` | For WinBox: may the player change something? |
| `clock(day, hour, minute)` | Set this whenever the clock of the game moves. Logs and leases use it |
| `save()`, `World.load(text)` | The whole network as text for the save file |

**What `World` can't do, so Godot does it**
- **Cable length:** check whether the cable reaches before you call `put`.
- **Waiting times:** the core answers at once.
- **Mobile data of the phone:** when it is on, pages open even without Wi-Fi.
- **Text of `ipconfig` and `ping`:** write it like Windows does, with the values from `World`.
- **Items:** what is in the closet, the bag and the hands.

## 5. The buildings: `clients.js`

- Everything is in metres. `x` goes to the right, `y` goes down on the plan. In Godot `x` stays `x`, and `y` becomes `z`.
- Floor: `n` name, `w` and `h` size, `times` if several floors are the same, `rooms`, `d` devices.
- Room: `[name, x, y, width, depth, 'open']`. `'open'` = no roof.
- Device: `[type, x, y, name, network, port]`. The types are explained at the top of the file.
- A client also has `no`, `from` (who recommends him), `contact`, `minutes` (drive), `line`, `sys` (networks), `care` (rule on site), `hard`.
- `HQ` also has `doors`, `windows`, `things` (furniture), `rack` (from top to bottom, with power sockets), `sockets` (wall sockets) and `spots` (where people and the car stand).
- `build(client)` gives every device with address, switch, port and cable length. `VIDEO` says which cameras are live, stored, LAN or WAN.
- Build walls from the rooms by script. Two rooms that touch share one wall.
- On the plan the devices of the rack stand side by side. Put them into **one rack** at `HQ.rack`, in the order of `units`.
- **Missing for the 20 clients:** doors, windows, stairs, furniture, wall sockets, the provider's box, and the settings of routers and switches. Without settings, no client network runs.

## 6. The dialogue: `day1.md`

- Read the tables with a small script and turn them into data. Don't type the texts again.
- Placeholders: `{pc}` is `address('pc-you')`, `{phone}` is `address('phone-you')`.
- Ask `World` whether a scene is done, never the order of clicks. Example, scene 3: `light('pc-you:nic')` is true and the cable is in the LAN switch.

## 7. The screens

- The addon can load pages from the project (`res://`) and pass messages between the page and Godot in both directions.
- `World` runs inside that page. The page must stay loaded when nobody looks at it.
- WinBox: reuse `from-lab/winbox.js` and `from-lab/ui.js`. `index.html` and `app.js` show how the lab starts them. Remove the lab's own help strip and texts.
- If the addon is too slow or doesn't take the keyboard: stop and say so. The other way would be to run the core as a small Node program beside Godot and build the screens in Godot. Don't start that without asking.

## 8. The models

- **Before every model:** read "One style for everything" in `design.md`, section 3.
- **The style scene:** one Godot scene in which every finished model stands beside the others, under the same light: desk, chair, rack, switch, cable, plug, crimper, phone, car, Marko. After each new model, put it in there and take a screenshot of all of them together. If one stands out, change that one before you go on.
- One material with the shared palette for all models. A model never brings its own material or texture.
- In Blender: only boxes on the grid, flat shading, no bevel, no subdivision, no smooth shading.
- Never load finished models from the internet or a library. They always look different.
- Build a thing once and use it again: one desk, one chair, one door, one rack, in different colours.
- Check ports, lights and size of a network device on the maker's website before you model it. Leave the logo off.
- It must run on an office PC without a gaming graphics card: 60 pictures per second at 1080p.

## 9. The order of work

**Stop after every step and show the result. Go on only after it was approved.**

0. **Screen test.** Empty room, table, monitor. A page with a text field and a button, and the keyboard and mouse go to the page and back, with the keys from `design.md`, section 4. Then load `World` in the page, plug in two cables from Godot, and show the light as a green lamp in 3D. Write down what works, what feels slow, and whether text is easy to read.
1. **Look test.** Only one corner of HQ: the desk with the PC, the open closet and the rack, with final light and colours and the sound of one plug, as in `design.md`, section 3. Judge the style scene as well: does everything look as if one person made it? If it doesn't look right, the style is changed here and not in 200 finished models.
2. **HQ from the data:** all rooms, doors, windows, furniture, walking.
3. **Hands and cables:** closet, inventory, both hands, plugging in and pulling out, lights. Only patch cables for now.
4. **Dialogue box, notepad and Marko.**
5. **PC:** desktop, terminal, browser with CRM, simple mail, WinBox to look at.
6. **Phone:** Wi-Fi, mobile data, chat.
7. **Day 1 from start to finish**, with all reactions, then the checklist below.
8. **Day 2:** the tools for cables, WinBox to change things, password manager, camera software to watch.
9. **Day 3:** lawyers' office with its router settings, map and car, ladder and screwdriver.
10. **The first jobs alone** at the four starting clients. Ordering website, ramp software and remote connection when a job needs them.
11. **The other 16 clients.** Test the Wi-Fi signal in the CNC hall before the campsite, which comes last.

### Checklist for day 1
- [ ] A person who has never seen the game connects the PC and phone without outside help.
- [ ] Every wrong plug gives the result it would give in real life.
- [ ] Unplugging any cable stops the internet on the PC, and the light goes out.
- [ ] Picking up a cable and plugging it in works without thinking after three tries.
- [ ] Typing and clicking on the PC feels like a real PC, and everybody finds the way to stand up again.
- [ ] Text on the PC and phone is easy to read.
- [ ] Nothing on the screen exists only in the game.
