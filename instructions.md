# ITpro: tools and how to use them

For Claude Code. This document says **with which tools and in which order** the game is built. What the world looks like and how it behaves is only in `design.md`. If something is missing there, ask; don't decide it here.

## 1. Tools

**ITpro is a native Windows program.** No browser, no web pages, no web export, no server. Everything on the screens in the game, WinBox too, is drawn by Godot itself.

### Setting up: you do it, not the person

At the start of the first session, and again whenever a tool is missing or fails:

1. Run `powershell -ExecutionPolicy RemoteSigned -File tools/setup.ps1` in the background and look at its output now and then: the downloads are almost 1 GB. If it is interrupted, run it again, it goes on where it stopped. When everything is there, it needs less than a minute. It checks every version, installs what is missing or too old, switches on the add-on in Blender, installs the C# check and writes `.mcp.json` for the three connections: Godot, Blender and context7.
2. Say beforehand: "Windows will ask a few times whether a program may be installed. Click Yes." That, one restart of Claude Code, and allowing the three connections is all the person does. Never hand them a list of downloads or commands.
3. The last line says what comes next: `READY`, `READY AFTER A RESTART`, or `NOT READY` with the names. If something is not ready, find the reason and repair it yourself. Ask only if you need a password or a decision.
4. After the restart check the connections once: Godot with `list_projects`, Blender with `get_scene_info` (start Blender first). context7 needs no account; if it doesn't answer, go on without it.

| Tool | For what | At least |
|---|---|---|
| **Godot, .NET edition** | The game. Renderer Forward+ | 4.8 |
| **.NET SDK**, 64 bit | Builds the C# parts. Godot 4.8 does not work with 8 or 9 | 10 |
| **Jint**, NuGet package | Runs the network simulation inside the program | 4.19 |
| **Blender** | The models, exported as `.glb` | 4.2 |
| **Git with LFS** | One commit for each approved step | 3 |
| **Node.js** | The quick network test, and the connection to Godot. Not part of the game | 20 |
| **uv** | The connection to Blender | 0.4 |
| **csharp-ls** with the plugin `csharp-lsp` | Shows you C# mistakes right after an edit. Only in the terminal, and only an extra: without it `dotnet build` finds the same | newest |

The script leaves two variables with the full paths: `GODOT_PATH` and `BLENDER_PATH`.

**Switched off in this project,** in `.claude/settings.json`: the plugins and connectors from the person's claude.ai account. They cost tokens in every conversation, and one of them demands its own way of working. Leave them off, and don't install skill packs. One exception: if the game stays slow after `profile_project`, suggest switching on `godot-optimization@synced` for that conversation.

### Which tool when

Take the first line that fits. The cheap check always comes before the expensive one.

| You want to | Use | Not |
|---|---|---|
| know whether the network does the right thing | `node test/day1.test.js` | the running game |
| know whether the C# is right | `dotnet build --nologo -v q` | `validate` of the Godot connection, it can't check C# |
| know the exact C# name of something in Godot | search in `GodotSharp/Api/Debug/GodotSharp.xml`, in the folder of `GODOT_PATH`, see below | your memory, the web |
| know how to do something in Godot, Blender's Python or Jint | context7: `resolve-library-id` once, then a narrow question | reading web pages |
| write scripts, scenes, themes, data | edit the files directly, `.tscn` and `.tres` are text | the scene tools of the connection. Only for what is hard to write as text |
| know whether a button works or which text is shown | Godot connection: `simulate_input`, `get_ui_elements` with a filter | a screenshot |
| see how it looks | Godot connection: `take_screenshot` | describing it from the code |
| find an error of the running game | `get_debug_output` | guessing |
| know whether a model has the right size, grid and zero point | `"$GODOT_PATH" --headless --path . --script tools/check_models.gd` | a picture |
| know why it is slow | `run_project` with `profiling`, then `profile_project` | |
| make or change a model | a script `models/<name>.py`, run with Blender in the background | building it by hand through the connection |
| look at a model from all sides, or show it to the person | Blender connection: `look` | |
| know how a real device looks | `reference/screens.md`, then `reference/real/`, then the web | your memory |

**Exact names in Godot**
- `GodotSharp.xml` has every C# name of the installed version with its explanation. Search only for the lines that define something: `member name=".:Godot\.Viewport\.PushInput`. Without `member name=` you get a hundred long lines. For the explanation read the 10 lines after the hit.
- `M:` is a function, `P:` a property, `E:` a signal, `T:` a class, `F:` a fixed value.

**Godot connection**
- Order: `dotnet build`, then `run_project` with `background`, then test, then `stop_project`. It doesn't build C# for you, so without the build you test the old version.
- **Read the log after every run,** and search it for `ERROR`. Godot can end without an error code although a script is broken.
- Keep the Godot editor closed while you change scenes, otherwise both write to the same file.
- **Test the PC and phone while they fill the window,** and keep their SubViewport as large as the window then. On the monitor in the 3D room the connection can read the text, but it clicks beside the buttons.
- It asks the person once per session whether it may start the project. Leave that question switched on.
- Its tools for scenes don't work while the game runs.

**Blender**
- Every model is a script in the repository, so it can be made again at any time: `"$BLENDER_PATH" --background --factory-startup --python-exit-code 1 --python models/desk.py`. It writes `assets/models/desk.glb` and a small picture, `.mcp/models/desk.png`.
- Boxes, colours, ports, markers and export come from the shared file `models/kit.py`. It was tested with Blender 5.3.1 and Godot 4.8. Its first lines say how to use it.
- The connection only works while Blender is open. Start it yourself, and close it when the models are done.
- The tools that load or generate finished models are blocked in `.claude/settings.json`. They break the style, and some cost money. Leave them blocked.

### Don't waste tokens

Everything you read stays in the conversation and is paid for again with every further message.

1. **Never read these as a whole**, search in them and read only the lines you need: `GodotSharp.xml` (millions), `core/` (about 67,000 tokens), `reference/winbox/winbox-lab.js` (30,000), `design.md` (13,000), `clients.js` (11,000), `reference/screens.md` (5,500). For `design.md` use the table in section 2. A hook refuses more than 200 lines at once.
2. **Pictures:** first test with text, then one picture at the end. The small preview is enough, `full` only when you have to judge small type. After a change one new picture, not one from every side.
3. **Output:** show only what matters: `node test/day1.test.js | tail -1`, and the lines with `FAIL` when it isn't `all good`. Builds quiet. Long logs with a filter.
4. **Change files, don't write them again.** No file contents in your answers.
5. **Three tries.** If the same thing fails three times, stop, say what you tried and what you suspect.
6. **No subagents**, unless the person asks. Never two at once on Godot or Blender, there is only one of each.
7. **Web:** only for a gap that is named in `screens.md`, at most five searches for one screen. Write the result down there, so nobody searches twice.
8. **One step, one conversation.** The person approves a step with `/approved`: that updates `progress.md`, commits and pushes. Then `/clear` and `/next-step`. If they say it in words, do what `.claude/skills/approved/SKILL.md` says.
9. **Models and program in separate conversations,** when a step needs more than three new models. First the models, then `/clear`, then the program.
10. **Answers:** what works, what doesn't, what the person has to decide. Nothing else.

## 2. Files

| File | What it is | May you change it? |
|---|---|---|
| `design.md` | The world | Only after asking. Points marked (proposal) are not confirmed |
| `clients.js` | HQ and 20 clients: rooms, devices, networks, people | Add what is missing. Keep the rest |
| `hq-setup.js` | The running network of HQ, and the class `World` | Extend it. Keep the names of the functions |
| `core/` | The network simulation | Only for a real fault, and only with a test that shows it |
| `test/day1.test.js` | Plays day 1 without 3D | Add checks. Never remove one to make it pass |
| `src/Network.cs` | The way from C# to the network. Knows nothing about Godot | Extend it |
| `progress.md` | Where we are, what was decided and by whom, known faults | Yes, at the end of every step |
| `.claude/hooks/` | Two checks that run by themselves: `read.js` keeps big files from being read whole, `network.js` runs the network test after a change to the network | Only for a real fault |
| `.claude/skills/` | `/next-step` and `/approved`, typed by the person | Yes, but show it first |
| `tools/setup.ps1` | Checks and installs all tools, see section 1 | Yes, when something about the setup is wrong |
| `models/list.md` | Every model with size, grid, zero point and limit | Yes, but show new lines first |
| `models/kit.py` | What all model scripts share, see section 1 | Extend it. Keep its checks |
| `models/<name>.py` | One script for each model. Made from step 1 on | Yes |
| `tools/check_models.gd` | Measures the finished models against the list | Only for a real fault |
| `reference/look.md` | Pictures from Minecraft and what we learn from them | Add better ones |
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
2. **First the plan.** Before each step of section 9, say in at most ten lines what you will build, in which order, and what you are not sure about. Begin when the person agrees.
3. **Small steps.** After each one check it, with the tool from section 1 that fits, before you go on.
4. **Test after every change:** `node test/day1.test.js`. The last line must be `all good`. After a change with Edit or Write to the network or its data this runs by itself and only speaks up when something is broken.
5. **Say what doesn't work.** Don't hide a problem behind a pretty picture.
6. **Judge the look only through the eyes of the player,** 1.7 metres high, never from above or in the editor. Five fixed views, always the same: sitting at the desk; the office from the entrance; in the closet in front of the shelves; close to the rack; a cable in the hand in front of the wall socket. One key in the test version jumps from one to the next.
7. **Commit only after a step was approved.** The repository is public: nothing real goes into it, no screenshots of real systems either.

## 4. The network: `src/Network.cs`

The simulation is written in JavaScript (`core/`, `clients.js`, `hq-setup.js`). Jint runs these files inside the program.

**Tested on 29 December 2026:** every function below, in a C# project of Godot 4.8 with .NET 10 on Linux, Jint 4.19.0 built from its source. **Not tested:** Windows, Jint from NuGet, the exported program. Step 0 tests that.

`project.godot` and `ITpro.csproj` belong into the main folder of the repository, beside `core/`. This project file worked:

```xml
<Project Sdk="Godot.NET.Sdk/4.8.0">
  <PropertyGroup><TargetFramework>net10.0</TargetFramework><EnableDynamicLoading>true</EnableDynamicLoading><Nullable>enable</Nullable></PropertyGroup>
  <ItemGroup><PackageReference Include="Jint" Version="4.19.0" /></ItemGroup>
</Project>
```

Also in `project.godot`: `[dotnet]` with `project/assembly_name="ITpro"`.

- In Godot: `new Network(path => FileAccess.GetFileAsString("res://" + path))`.
- Building a new network takes about 2 seconds, loading a saved one 0.2. Build it in the background while the title screen is visible. Plugging in a cable takes about 50 milliseconds, so three pictures are lost: do it in the background, there are two seconds until the light anyway.
- Always call it from one and the same thread.
- **Decimal point:** Windows in Croatia writes 1,5, and then C# reads the text `1.5` as 15. So the first line of the program is `CultureInfo.CurrentCulture = CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;`. Tested with Croatian settings, also in the background. Where Windows on the PC in the game would show a comma, write it on purpose.
- **For the Windows export:** `include_filter="*.js"` in `export_presets.cfg`, otherwise the simulation is missing in the finished program (tested both ways). Export into `builds/`, with an empty file `.gdignore` in it.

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
- The floor of `HQ` also has `doors`, `windows` and `things` (furniture). `HQ` itself has `rack` (from top to bottom, with power sockets), `sockets` (wall sockets with their place) and `spots` (where people and the car stand).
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

- **Before every model:** read "One style for everything" in `design.md`, section 3, and write its line in `models/list.md`.
- **After every model:** `tools/check_models.gd`. The last line must be `models good`.
- **The style scene:** one Godot scene in which every finished model stands beside the others, under the same light, and one cable. In the look test these are the models of `models/list.md`, later also crimper, phone and car. Put every new model in there, and after a few of them take one screenshot of all together. If one stands out, change that one before you go on.
- One shared material for all models: the colours of `kit.py` are in the corners of the model, the material in Godot only shows them. A model never brings its own material or texture. Lights, screens and glass are added in Godot at the markers.
- Two boxes never show a face in the same place, it flickers. `kit.py` stops with a message. Ports are real holes: `plate`.
- Every model is a script, see section 1. Only boxes on the grid, flat shading, no bevel, no subdivision, no smooth shading.
- Never load finished models from the internet or a library. They always look different.
- Build a thing once and use it again: one desk, one chair, one door, one rack, in different colours.
- Check ports, lights and size of a network device on the maker's website before you model it. Leave the logo off.
- It must run on an office PC without a gaming graphics card: 60 pictures per second at 1080p.

## 9. The order of work

**Stop after every step and show the result. Go on only after it was approved.**

0. **Setup and technical test.** First the setup from section 1. Then a Godot .NET project with one empty room, a table and a monitor, all from plain boxes in Godot, without Blender. On the monitor a window with a text field and a button, first in 3D, then full screen, with the keys from `design.md`, section 4. Then `Network`: two buttons plug in the two cables of the example above, and `Light` switches a green lamp in 3D. At the end run `tools/setup.ps1 -Templates`, export it as a Windows program and start that. Write into `progress.md` what works, what feels slow, and whether text is easy to read.
1. **Look test.** Only one corner of HQ: the desk with the PC and the wall socket, one shelf from the closet, and the rack with panel, switches and router, all in one room for this test, with final light and colours and the sound of one plug, as in `design.md`, section 3, and `reference/look.md`. Everything for it is in `models/list.md`. The cable in the hand is only a fixed picture of it, hands come in step 3. **Show it twice, from the same five views: with flat colours, and with coarse pixels.** Both use the same models: the pixels come from the shared material, a slightly lighter or darker tone for each step of the grid the thing is built on. The person chooses, then write the decision into `design.md` and `progress.md`. Judge the style scene as well: does everything look as if one person made it? If it doesn't look right, the style is changed here and not in 200 finished models.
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
