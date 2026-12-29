# ITpro: tools and how to use them

For Claude Code. This document says **with which tools and in which order** the game is built. What the world looks like and how it behaves is only in `design.md`. If something is missing there, ask; don't decide it here.

## 1. Tools

**ITpro is a native Windows program.** No browser, no web pages, no web export, no server. Everything on the screens in the game, WinBox too, is drawn by Godot itself.

| Tool | For what | Install |
|---|---|---|
| **Godot 4.5 or later, .NET edition** | The game. Renderer Forward+ | From godotengine.org, the download marked **.NET**. The normal edition can't run C# |
| **.NET SDK 8 or later**, 64 bit | Builds the C# parts | From dotnet.microsoft.com |
| **Jint**, NuGet package | Runs the network simulation inside the program | `dotnet add package Jint` in the folder with the `.csproj` |
| **Blender** through MCP | The models, exported as `.glb` | Blender and its MCP connection for Claude Code |
| **Godot** through MCP | Starting the game, screenshots, looking into scenes | A Godot MCP connection for Claude Code |
| **Git with LFS** | One commit for each approved step | `git lfs install` once after installing |
| **Node.js** | Only for the quick network test while building. It is not part of the game | |

## 2. Files

| File | What it is | May you change it? |
|---|---|---|
| `design.md` | The world | Only after asking. Points marked (proposal) are not confirmed |
| `clients.js` | HQ and 20 clients: rooms, devices, networks, people | Add what is missing. Keep the rest |
| `hq-setup.js` | The running network of HQ, and the class `World` | Extend it. Keep the names of the functions |
| `core/` | The network simulation | Only for a real fault, and only with a test that shows it |
| `test/day1.test.js` | Plays day 1 without 3D | Add checks. Never remove one to make it pass |
| `src/Network.cs` | The way from C# to the network. Knows nothing about Godot | Extend it |
| `reference/winbox/` | The look of WinBox 4.5: five pictures and `look.json`, which says what was measured on the real program, what was seen in pictures of it, and what is only assumed. The menu icons in the pictures are placeholders. `winbox-lab.js` has titles and details; where it differs from `look.json`, `look.json` counts. Only to look at, nothing in it is run | Correct what is assumed when there is a real picture |
| `reference/screens.md` | All other screens: Tiandy camera, recorder and Easy7, CRM, mail, AnyDesk, KeePassXC, printer, UPS, intercom. Links to real pictures, colours, layout, and what is still unknown | Correct it when there is a newer real picture |
| `reference/real/` | For real screenshots, only on your PC. Git ignores it | Put in what you like |
| `assets/icons/winbox/`, `assets/fonts/` | The icons and fonts of WinBox, ready for Godot. The icons are white, so that Godot can colour them | Add more in the same style |

**Read `design.md` only where you need it:**

| You work on | Section |
|---|---|
| anything, once at the beginning | 1 |
| models, light, colours, sound | 3 |
| keys, hands, items, PC and laptop | 4 |
| HQ, rack, closet, phone, programs | 5 |
| day 1: every line, trigger and mistake | 6 |
| dialogue box and notepad | 3 |
| clients, happiness, jobs | 7 |
| addresses, networks, equipment | 8 |

## 3. How to work

1. **The network core decides what works.** The 3D side tells it what is plugged in and asks what happens. Never switch on a light, open a page or give out an address on your own.
2. **Small steps.** After each one start the game, take a screenshot, and look at it before you go on.
3. **Test after every change:** `node test/day1.test.js`. The last line must be `all good`.
4. **Say what doesn't work.** Don't hide a problem behind a pretty picture.
5. **Commit only after a step was approved.** The repository is public: nothing real goes into it, no screenshots of real systems either.

## 4. The network: `src/Network.cs`

The simulation is written in JavaScript (`core/`, `clients.js`, `hq-setup.js`). Jint runs these files inside the program.

**Tested on 29 December 2026:** a C# program without Godot, .NET 10 on Linux, Jint built from its source; all checks passed. **Not tested:** inside Godot, on Windows, with .NET 8 and with the finished NuGet package. Step 0 tests that.

- In Godot: `new Network(path => FileAccess.GetFileAsString("res://" + path))`.
- Building a new network takes about 2 seconds, loading a saved one 0.2. Build it in the background while the title screen is visible. Plugging in a cable takes about 20 milliseconds.
- After that, call it from one thread only.
- **For the Windows export:** add `*.js` to the filter for non-resource files, otherwise the simulation is missing in the finished program.

An end of a cable is written `thing:port`:

| End | Meaning |
|---|---|
| `pc-you:nic`, `pc-boss:nic`, `server:nic`, `printer:nic` | network port of a computer or device |
| `wall:7` | wall socket 07 |
| `panel:7` | number 07 on the patch panel. The cable inside the wall is already there |
| `hq-lan:ether7` | port 7 of the LAN switch |
| `hq-poe:ether8` | port 8 of the PoE switch |
| `hq-gw:ether4` | port 4 of the router |

```csharp
var net = new Network(path => FileAccess.GetFileAsString("res://" + path));  // 8:00 on day 1
int? cable = net.Plug("pc-you:nic");         // one end in, the other end is in the hand
net.Put(cable.Value, "wall:7");              // the other end into the wall socket
net.Light("pc-you:nic");                     // false: nothing is connected at the panel yet
net.Plug("panel:7", "hq-lan:ether7");        // both ends at once
net.Light("pc-you:nic");                     // true
net.Address("pc-you");                       // "10.100.10.198"
net.Ping("pc-you", "1.1.1.1");               // 4 = four answers of four
net.Opens("pc-you", "crm");                  // true. Also "mail"
```

| Function | What it does |
|---|---|
| `Plug(a, b)` | New cable. Gives its number, or null if a port is taken. Without `b` one end stays in the hand |
| `Put(cable, end)` | Free end into a port. False if that isn't possible |
| `Unplug(end)` | Pulls one end. Gives the number of the cable |
| `Taken(end)` | Is something in this port? |
| `Cord(thing, true or false)` | Power cord in or out: `provider`, `hq-gw`, `hq-lan`, `hq-poe`, `server`, `recorder`, `pc-boss`, `pc-you`, `printer`, `screen` |
| `JoinWifi("staff")` | Phone: `"staff"`, `"guest"` or null |
| `Light(end)` | Is the link light on? |
| `Address(host)`, `Ping(host, to)`, `Opens(host, page)` | An address `169.254.x.x` means: no answer from DHCP |
| `WinBox(host, address)` | Can WinBox reach this device? |
| `Picture(camera)` | `cam-entrance`, `cam-parking`, `cam-server` |
| `Terminal(device, command)` | Lines of the RouterOS terminal. The player may only look until `SetUser("full")` |
| `MayChange(device)` | For WinBox: may the player change something? |
| `Clock(day, hour, minute)` | Set this whenever the clock of the game moves. Logs and leases use it |
| `Save()`, `Load(text)` | The whole network as text for the save file |
| `Json(expression)` | Everything else as JSON, for example `Json("Lab.MENU")` |

**What the network can't do, so Godot does it**
- **Cable length:** check whether the cable reaches before you call `Put`.
- **Waiting times:** the core answers at once.
- **Mobile data of the phone:** when it is on, pages open even without Wi-Fi.
- **Text of `ipconfig` and `ping`:** write it like Windows does, with the values from `Network`.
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

## 6. The dialogue

- All lines of day 1 are in the tables of `design.md`, section 6. Read them with a small script and turn them into a data file of the game. Don't type the texts again. If a text changes, change it in `design.md` and run the script again.
- Placeholders: `{pc}` is `Address("pc-you")`, `{phone}` is `Address("phone-you")`.
- Ask `Network` whether a scene is done, never the order of clicks. Example, scene 3: `Light("pc-you:nic")` is true and the cable is in the LAN switch.

## 7. The screens

- PC and phone are Godot interfaces made of Control nodes. Show them on the monitor in 3D through a SubViewport, and full screen as soon as the player sits down. It is the same interface both times.
- One theme for Windows (desktop, taskbar, settings, terminal) and one for each program or page. WinBox doesn't look like a Windows program inside, only its outer frame does.
- **WinBox looks like the real WinBox 4.5.** The target is the real program first, then the pictures in `reference/winbox/`. Turn `look.json` into one Godot theme and take every colour, size and font from there. If a real picture and the reference differ, the real one counts.
- **All other screens** work the same way: read the section in `reference/screens.md`, open the real pictures, build one theme for each program. If a picture is missing there, search for one yourself, a newer version is always fine. If there is none, follow the manual of the device and write down in `screens.md` what is assumed. Never invent menus or buttons.
- **Check it by comparing:** open the same window as in the picture, take a screenshot at 1280 x 760, put both side by side, and correct the difference.
- **What is in the windows** comes from data: the left menu has all entries of `look.json` in that order, `Json("Lab.MENU")` says which of them can be opened, `core/schema.js` the fields and columns. Write one list window and one form window that build themselves from that, not a window for every menu.
- The CRM and mail are also Godot interfaces that only look like pages in a browser window. Whether they open is decided by `Opens`.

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

0. **Technical test.** A Godot .NET project with one empty room, a table and a monitor. On the monitor a window with a text field and a button, first in 3D, then full screen, with the keys from `design.md`, section 4. Then `Network`: two buttons plug in the two cables of the example above, and `Light` switches a green lamp in 3D. At the end export it as a Windows program and start that. Write down what works, what feels slow, and whether text is easy to read.
1. **Look test.** Only one corner of HQ: the desk with the PC, the open closet and the rack, with final light and colours and the sound of one plug, as in `design.md`, section 3. Judge the style scene as well: does everything look as if one person made it? If it doesn't look right, the style is changed here and not in 200 finished models.
2. **HQ from the data:** all rooms, doors, windows, furniture, walking.
3. **Hands and cables:** closet, inventory, both hands, plugging in and pulling out, lights. Only patch cables for now.
4. **Dialogue box, notepad and Marko.**
5. **PC:** desktop, terminal, CRM, simple mail, WinBox to look at. Compare WinBox with the pictures.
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
