# ITpro: how to use the prepared files

For Claude Code. Read this first, then `design.md`, then `day1.md`.

ITpro is a first-person game in Godot 4 about an IT technician. The decisions are made, the network already runs, and the dialogue of day 1 is written. What is missing is everything you can see: the 3D world, the screens and the sounds.

## 1. The files

| File | What it is | May you change it? |
|---|---|---|
| `design.md` | All decisions about the game | Only after asking. Points marked (proposal) are not confirmed |
| `day1.md` | Every line of day 1, when it comes, and what happens after mistakes | Texts: no. Triggers: only after asking |
| `clients.js` | HQ and 20 clients: rooms, devices, networks, people | Add missing things (heights, doors). Keep the rest |
| `hq-setup.js` | The running network of HQ, and the class `World` | Extend it. Keep the names of the functions |
| `core/` | The network simulation | Only for a real fault, and only with a test that shows it |
| `test/day1.test.js` | Plays day 1 without 3D | Add checks. Never remove one to make it pass |
| `plans.html` | Drawings of all buildings, reads `clients.js`. Open it in a browser | no |
| `test/browser.html` | Shows that everything also runs in a web page | no |
| `from-lab/` | WinBox windows as a web page, to be reused | Copy from it. Not playable by itself |

Test after every change: `node test/day1.test.js`. The last line must be `all good`.

## 2. Rules

1. **The network core decides what works.** The 3D world tells it what is plugged in and asks what happens. Never switch on a light, open a page or give out an address on your own.
2. **Realism first.** No button, menu or tool that doesn't exist in real life.
3. **Only invented data.** No real companies, people, addresses or logos.
4. **Small steps.** After each one start the game, take a screenshot, and look at it before you go on.
5. **Ask before you add something** that isn't in `design.md`.
6. **Say what doesn't work.** Don't hide a problem behind a pretty picture.

## 3. The network: `World`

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

**What `World` doesn't know, and Godot has to do**
- **Cable length:** check whether the cable reaches before you call `put`.
- **Waiting:** the core answers at once. Show 2 seconds between click and light, and 1 to 2 minutes of game time until a router or switch has started.
- **Mobile data of the phone:** when it is on, pages open even without Wi-Fi. That is trap R18 in `day1.md`.
- **Text of `ipconfig` and `ping`:** write it like Windows does, with the values from `World`.
- **Items:** what is in the closet, the bag and the hands.

## 4. The buildings: `clients.js`

- `HQ` and `CLIENTS` use metres. `x` goes to the right, `y` goes down on the plan. In Godot: `x` stays `x`, and `y` becomes `z`.
- Room `[name, x, y, width, depth, 'open']`. `'open'` = no roof.
- Device `[type, x, y, name, network, port]`. The types are explained at the top of the file.
- `HQ` also has `doors`, `windows`, `things` (furniture), `rack` (from top to bottom, with power sockets), `sockets` (wall sockets) and `spots` (where people and the car stand).
- Build walls from the rooms by script. Two rooms that touch share one wall.
- On the plan the devices of the rack stand side by side. In the game they are in **one rack** at `HQ.rack`, in the order of `units`.
- **Heights are missing.** Use: walls 2.8, doors 2.1, desk 0.75, wall sockets 0.3, cameras 2.5, access point on the ceiling. A rack unit is 4.45 cm high.
- `build(client)` gives every device with address, switch and port.

## 5. The dialogue: `day1.md`

- Read the tables with a small script and turn them into data. Don't type the texts again.
- `B` = Marko in the box with his face, `K` = key hint, `R` = reaction to something else.
- `{pc}`, `{phone}`: put in `address('pc-you')` and `address('phone-you')`. `{pc-end}`, `{phone-end}`: only the last number.
- **"Done when" is asked from `World`**, not from the order of clicks. Example, scene 3: `light('pc-you:nic')` is true and the cable is in the LAN switch.
- How the box and the notepad work: `design.md`, section 3.

## 6. The screens

- PC and phone are web pages on a surface in 3D, shown by an addon. First choice: Godot CEF from the Asset Library (Godot 4.5 or later). **Not tested yet.**
- `World` runs inside that page. The page must stay loaded when nobody looks at it.
- WinBox: reuse `from-lab/winbox.js` and `from-lab/ui.js`. `index.html` and `app.js` show how the lab starts them. Remove the lab's own help strip and texts.
- If the addon is too slow or doesn't take the keyboard: stop and say so, before you build something else.

## 7. The order of work

Stop after every step and show the result.

0. **Screen test.** Empty room, table, monitor. A page with a text field and a button. `E` gives keyboard and mouse to the page, `Esc` held for one second gives them back. Then load `World` in the page, plug in two cables from Godot, and show the light as a green lamp in 3D.
1. **Look test.** One corner of HQ with desk, closet and rack, as in `design.md`, section 3.
2. **HQ from the data:** all rooms, doors, windows, furniture, walking.
3. **Hands and cables:** closet, inventory, both hands, plugging in and pulling out, lights.
4. **Dialogue box, notepad and Marko.**
5. **PC:** desktop, terminal, browser with CRM, mail, WinBox to look at.
6. **Phone:** Wi-Fi, mobile data, chat.
7. **Day 1 from start to finish**, with all reactions. Then the checklist in `design.md`, section 11.

Never start step 2 before step 1 has been approved.
