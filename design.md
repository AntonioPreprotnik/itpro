# ITpro: game design

**ITpro** is the game, **smallbigIT** is the company you work for. State: 29 December 2026. No code exists yet.

Points marked **(proposal)** come from Claude and are not confirmed. Everything else was decided by Antonio or accepted by him.

## 1. The idea

You are the new IT technician at smallbigIT, a small company that looks after networks, cameras and ramps for its clients. You see the world in first person. The world is blocky and simple, but the work is real: cables, switches, routers, cameras, addresses.

- **Purpose:** onboarding for new employees. They learn WinBox in the "MikroTik network lab" first, then do the job here.
- **Goal:** start with 4 clients and win all 20 before the last day.
- **The player is the only employee.** At smallbigIT there is Marko the White, the boss, and you, nobody else. No colleagues, one desk.
- **Core choice in every job:** fix it remotely, or drive there?
- **Tools:** Godot for the game, Blender for the models, both through Claude Code.

### Rules for everything we build
1. **Realism first.** If a button, menu or tool doesn't exist in real life, it doesn't exist in the game. A wrong habit learned here is worse than a missing feature.
2. **Everything explained once**, in plain words, when the player first touches it.
3. **You only walk or drive when there is something to see, touch or decide.** (proposal)
4. **All data is invented.** No real client, person, address, number plate or password. No logos of real companies. Tools the player has to learn keep their real names (WinBox, RouterOS); before the game is sold or shown in public, MikroTik has to agree to that.
5. **No 230 V work.** The right answer is always to call an electrician. (proposal)
6. **Sites are as close to real ones as possible:** rooms, racks, cable routes, devices and habits.
7. **Everything is in English:** devices and texts.

### Left out
A report for a trainer, colleagues, paperwork (work orders, signatures, invoices), driving the car yourself, mining, crafting, an open world.

## 2. A job from start to finish

1. A call, chat message or mail comes in.
2. A case is opened in the CRM.
3. Read the client's folder: what do they have, and where?
4. Check remotely through the tunnel. Many faults can be fixed from the desk.
5. If not: load the car, pick the place on the map, and drive. The clock moves by the real driving time.
6. Find the fault, make a backup, fix it.
7. **Test it.** A green light is not proof.
8. Correct the CRM if it was wrong. Tell the client. Close the case.

### Time and saving
- Everybody works **from 8:00 to 16:00**, the player and all clients. The player can stay up to 30 minutes longer, until 16:30.
- **A job that isn't fixed by the end of the day costs happiness.** It goes on the next day.
- **One working day takes about one hour of real time.** One game hour is seven and a half minutes.
- The clock runs slower at the PC, and driving skips ahead. (proposal)
- **The game saves by itself after every job and at the end of every day.** There is no manual saving. Whoever quits in the middle of a job starts that job again.
- **Completely stuck:** the boss comes and fixes it while the player watches. It costs happiness.
- On site, somebody has to let you in. (proposal)

### After a job: the look back
A short timeline shows where the first clue was, what the player tried, and what solved it.

### Training and on call (proposal)
- **Days 1 to 3 are training.** The clock stands still, the boss leads, and packets are visible in the cables.
- **From day 4 you are on call.** The clock runs, several calls can come at once, and the boss helps only when you call him. Packets are no longer visible while you work, only in the look back.

## 3. Look and feel

**In one sentence:** a tidy toy world in which the equipment is real.

### Style
- **Rooms, furniture, cars and people are blocky:** simple boxes with slightly rounded edges, flat colours, no noisy textures.
- **Devices are true to size and layout.** The number and order of ports, the lights, the plugs and the labels are like in real life, because that is what people learn from.
- Our own look. No blocks, figures, fonts or sounds copied from Minecraft or any other game.
- Walls, doors and furniture sit on a grid of 0.5 metres. Devices are modelled in real centimetres.
- Light does most of the work: soft shadows, daylight through windows, darker cellars and server rooms, glowing port lights.

### Colours
| Use | Colour |
|---|---|
| Walls and ceilings | warm white `#F2EFE8` |
| Wood and floors at HQ | light oak `#C79A66` |
| Our company: car, jacket, tool case | orange `#E8622C` |
| Server rooms | dark blue-grey `#24303D` with green lights |
| Outdoors | clear sky, dry grass, grey asphalt |

- **Every client has one colour of its own**, so you know where you are at once: lawyers dark green, school yellow, CNC factory blue, mall red.
- On the training days, cables glow in the network colours of the plans: office blue, cameras red, guests amber, special green, ramps teal, management grey. From day 4 they look like normal cables.
- Never by colour alone. Port, network and state are also written or shown by a symbol.

### Camera
- First person, eye height 1.7 metres, calm walking speed. No jumping, no fighting, no falling damage.
- No head movement while walking by default, and the field of view can be changed. Many new employees will not be gamers, and some get motion sick.
- Keys and hands are in section 4.
- **Step close:** look at a rack, wall socket or the back of a PC and press `E`. A camera on the wall is close enough from the ladder; there, `E` takes hold of it. The view moves in front of it, so that ports and labels are large and easy to read. Both hands work there as usual.
- Cables hang and bend, and stay where you left them.

### What it should feel like
- **Every action answers.** A plug clicks, a light comes on, a screen fills with life. This is the reward, not points or coins.
- **In real order:** click first, then a moment of nothing, then the light, then the address. The player learns to wait and look.
- **Calm, not frantic.** The pressure comes from a ringing phone and a client standing behind you, not from a red countdown.
- **Dry humour** in what people say, never in how the technology works.
- When something fails, it fails as in real life: silently. No "wrong!" on the screen.

### On the screen
- Almost nothing: a small dot in the middle, the time, and the current case.
- What you hold in the left and right hand is visible at the bottom left and right.
- No arrows to the fault and no glowing objects. On the training days, the boss says where to go.
- PC and phone fill the screen when used. They look like the real thing, down to the layout and names of the settings. Only logos and icons are our own.
- Text is never smaller than 16 pixels on a 1080p screen.

### Talking: the RPG box
Everything people say appears in a box like in a role-playing game, at the bottom of the screen. The same for the boss, clients on site and calls.
- On the left the face with its mood, above the text the name, on a call also a phone symbol.
- The text appears letter by letter. `E` shows it all at once, `E` again goes on. Nothing disappears by itself.
- 140 characters at most in one box, in large type.
- **Answers and questions of the player** are a list of up to four, chosen with `1` to `4` or the mouse. While the box is open, the number keys don't change tools.
- What you choose counts: a good question to a client gives a clue, a useless one costs time.
- No recorded voices, only a soft sound for each letter, with its own pitch for every person. That saves recording thousands of sentences. (proposal)

### Notepad
While a talking box is open, the mouse pointer is visible. **Mark any part of the text, right-click, and choose "Make a note".** The note stores by itself:
- the marked text, word for word
- **who** said it
- **when:** day and time
- **where:** client and room, or "on the phone"

Example:
> "It stopped after the electrician was here"
> Lawyer, day 6, 9:40, lawyers' office, reception

Proposals:
- `N` opens the notepad. The newest note is on top, and notes can be searched and sorted by client.
- You can add a line of your own to a note, or write a note without marking anything.
- The same notes are in a window on the PC and laptop, so that an address can be copied into WinBox instead of typed.
- The game never says that something is worth a note. In the look back after a job you see which sentence was the clue, and whether you had written it down.
- Passwords can't be noted. They belong in the password manager.

### Sound
- **Rooms:** fans in the server room get loud when you open the door, machines in the factory, children in the school, wind in the quarry.
- **Hands:** plug click, crimper, screwdriver, ladder, car boot.
- **Phone:** its own ringtone, the most important sound in the game.
- Quiet music at HQ and in the car. None on site, because there you listen.

### People
- Blocky figures with simple faces that show five moods, one for every two points of happiness.
- Everyone is recognisable by one thing: **Marko the White**, the boss, by his white hair and white coffee cup, the CNC boss by his ear protectors, the lawyer by her stack of files.
- Short sentences. Clients are laymen and describe what they see.
- Robert Vidas, manager of the mall, is the difficult one: always on the phone, everything is urgent, and he forgets to say what he changed himself.

### Limits for the models
- It must run on a normal office PC without a gaming graphics card. Goal: 60 pictures per second at 1080p.
- One shared colour palette for all models instead of a texture for each.
- Reuse: one desk, one chair, one door, one rack, in different colours.

### Look test before anything else
Build **one corner only**: the desk with the PC, the open closet and the rack, with final light, colours and sound of one plug. Judge it from a screenshot and by playing for two minutes. Only when that corner looks and feels right are more models made. If it doesn't, change the style here, not in 200 finished models.

## 4. Hands, items and interaction

### Keys
| Key | What it does |
|---|---|
| `W A S D` | Walk |
| Mouse | Look around |
| `E` | Interact: open, sit down, talk, climb, press, pick up |
| `I` | Inventory |
| `P` | Phone |
| `N` | Notepad (proposal) |
| Left mouse button | Use what is in the left hand (proposal) |
| Right mouse button | Use what is in the right hand (proposal) |
| Mouse wheel | Turn the thing you are about to place (proposal) |
| `1` to `5` | Favourite tools, straight into the right hand |
| `Esc` | Back, menu |

### Two hands
- The player has a left and a right hand. **Anything in the inventory can be put into either hand**, also big things such as the ladder.
- **`E` is for the world, the mouse buttons are for the hands.** `E` opens the cabinet door. The mouse button uses the screwdriver on its screw.
- Inventory with `I`: sorted like the closet. Left click puts a thing into the left hand, right click into the right hand. What was in that hand goes back into the inventory. (proposal)
- Things picked up with `E` go into a free hand, otherwise into the inventory. (proposal)
- Under the dot in the middle stands the name of what you look at, for example "Port 7" or "Wall socket 07". Never whether it is right or wrong. (proposal)

**Both hands matter.** Some work needs one hand to hold and the other to act. That is the puzzle of the body, next to the puzzle of the network:

| Job | One hand | Other hand |
|---|---|---|
| Take down a camera | holds the camera | turns the screwdriver |
| Mount a switch in the rack | holds the switch | turns the screwdriver |
| Make a plug | holds the cable | stripper, then crimper |
| Connect a wall socket | holds the socket | punch-down tool |
| Test a cable | holds the tester | plugs in the cable |
| Find one cable in a bundle | holds the cable apart | tone tracer |

If nobody holds the camera when the last screw comes out, it falls. On concrete it is broken, and that costs a camera and some happiness. (proposal)

### How each kind of item works (proposal)
| Item | In use |
|---|---|
| **Patch cable** | Click a port: one end goes in, and the other end stays in the hand. Click the second port. Too short is too short: it does not reach. |
| **Cable reel** | Click the starting point, walk, and the cable unrolls along the way. Cut it at the end. Both ends still need a plug. |
| **RJ45 plug and crimper** | Close view with eight coloured wires. Put them in order, then crimp. The only small puzzle by hand in the game. |
| **Screwdriver** | Hold the button until the screw is out, about a second for each. Screws are kept automatically. |
| **Ladder** | A pale outline shows where it will stand. Click to place it, `E` to climb. On top, both hands are free. `E` at the bottom folds it. |
| **Cable tester** | One part on each end. Eight lights run through; a dark or swapped one shows the fault. |
| **Label printer** | Type a text, click where it goes. |
| **Laptop** | Click a table or the top of the rack to put it down, connect it with a cable, `E` to use it. Works like the PC at HQ. |
| **Devices** (switch, camera, access point) | Click the place where it belongs: rack, bracket, wall, table. Then screws, then cable. |
| **Pulling a plug** | `E` with a free hand. The clip clicks, and the end is in your hand. |

### What every item remembers
- **Kind and model**, for example "patch cable, 3 m" or "PoE switch, 24 ports"
- **Place:** closet, bag, left hand, right hand, lying somewhere, installed
- **State:** new, used, broken
- **Connections:** which end is in which port of which device
- For cables: length and the order of the wires at both ends. For devices: their settings. A camera that was set up at HQ still has its address when it is mounted.

The network core only gets the connections and states. It then decides what works.

### PC and laptop
- `E` at the PC: you sit down, and **your real keyboard and mouse become those of the PC in the game.** You type in the terminal, drag windows in WinBox and click links in the CRM, as on a real computer.
- That means `W`, `E`, `I`, `P` and `N` are normal letters there. **Hold `Esc` for one second to stand up**; a short `Esc` belongs to the PC, because WinBox uses it to close windows. A small button at the edge of the screen does the same. (proposal)
- The phone lies next to the screen. If it rings, click it to answer. You can talk and type at the same time, as in real life. (proposal)
- Copy and paste work inside the PC, also from the CRM to WinBox. (proposal)
- Time goes on while you sit there.

### Example: replacing the camera at the lawyers' office
1. `I`: ladder into the left hand. Place it under the camera.
2. `E`: climb up. `I`: screwdriver into the right hand. The left hand is free.
3. `E` on the plug: pull the cable. Now it hangs there.
4. `E` on the camera: the left hand holds it. Right mouse button on each screw.
5. The old camera goes into the inventory, the new one into the left hand. Hold it in place, put in the screws.
6. Plug in the cable. Click, a moment of nothing, then the light.
7. `E`: climb down. Laptop on the table, look at the picture.

## 5. HQ

The plan is `HQ` in `clients.js`: 18 by 12 metres with your desk, the boss's office, closet, server room, kitchen, entrance, and the car park in front. It already has doors, windows, furniture, the order in the rack and all wall sockets.

### Desk: Windows PC
| Program | What it does | First version |
|---|---|---|
| Terminal | `ipconfig`, `ping`, `tracert` and so on | yes |
| WinBox | Manage all MikroTik devices, as in the lab | yes |
| CRM website | Clients, cases, network details | yes |
| Online mail | Read and reply | simple |
| Camera software | One program for all clients: watch live, later also search recordings and add cameras to a recorder | watch only |
| Password manager (proposal) | Passwords, kept out of the CRM | simple |
| Ordering website | Order parts, with specifications and delivery time | later |
| Ramp software | Our own program for all ramps | later |
| Remote connection | Work on a client's PC | later |

**The PC looks and behaves like a real Windows PC:** desktop, taskbar, windows, Start menu, the same places and names for settings. Only the tools needed for the jobs can be opened, for example network settings, printers, Device Manager and Task Manager. A tool is added when a job needs it. The Windows logo and Microsoft's own icons are replaced by similar ones of our own.

The desk also has ports to connect and set up a switch, router or camera before taking it to a client.

### CRM
Same structure as the company's real CRM, so that new employees recognise it.

- **Accounts:** clients. **Branches:** their sites. **Contacts:** who to call and who has the key.
- **Cases:** the jobs. **Tasks and Calendar:** planned work.
- **Knowledge Base:** one folder per client with addresses, networks, devices, ports and admin accounts.
- Not included: Leads, Opportunities, Meetings.
- **Records can be wrong (proposal).** The player checks them against the real device and corrects them before closing the case.
- **Admin account names are in the CRM, passwords are not (proposal).** They are in the password manager.

### Closet
All cables, components and connectors a technician needs. **Bold** = first version.

- **Cables:** **patch cables**, **indoor cable reel**, outdoor cable reel, fibre, USB console cable, HDMI, power cords
- **Connectors:** **RJ45 plugs**, **wall sockets**, couplers, SFP modules, camera power plugs, waterproof joints
- **Tools:** **crimper**, **cable stripper**, **punch-down tool**, **cable tester**, **screwdrivers**, **ladder**, **label printer**, tone tracer, PoE tester, multimeter, drill, fish tape, laser meter, torch
- **Spare devices:** **PoE switch**, **camera**, router, access point, recorder, disk, PoE injector, power supplies, UPS battery, fibre converter, LTE router
- **PC parts:** SSD, RAM, power supply, keyboard, mouse, monitor, Windows USB stick, external disk, USB network adapter
- **Mounting and safety:** **junction boxes**, brackets, screws, cable ties, trunking, cage nuts, sealant, gloves, goggles, helmet, vest, antistatic strap

**Bag and car boot are infinite.** What limits the player is stock in the closet, time, and using the wrong part. Used parts are gone until new ones are ordered. The bag is sorted like the closet. (stock: proposal)

### Other rooms
- **Boss's office:** he helps when you're stuck and reprimands you when a job takes too long. Hints come in steps: where to look, what to check, then the solution. (steps: proposal) He explains things once by himself. If you forgot, call him again and he repeats it.
- **Server room:** one rack, described below, plus cooling and the internet line. HQ can break too. (proposal)
- **Car:** in front of the office, loaded with equipment from the closet.

### The rack at HQ
Decided: **one switch for the local network, one PoE switch, and one set of power sockets.** The details are a proposal.

| In the rack, from top to bottom | What it is for |
|---|---|
| Patch panel, 24 numbers | The other end of every wall socket in the office |
| Provider's box | Here the fibre from the street ends. It belongs to the provider, and the router is connected to it |
| Router | Internet, tunnels to the clients |
| **LAN switch**, 24 ports, no power on the ports | PCs, printer, server |
| **PoE switch**, 24 ports that also give power | Access point, cameras, recorder, test socket at your desk |
| Server and recorder | Mail, CRM, video |
| **Power strip**, 8 sockets | Provider's box, router, both switches, server and recorder. Two are free |
| UPS | Feeds the power strip when the power fails |

- **The desk has two wall sockets:** 07 goes to the LAN switch and is for the PC. 08 goes to the PoE switch and is for setting up cameras and access points.
- **The difference is learned by trying:** a camera in the LAN switch stays dark, because it gets no power. In the PoE switch it starts. A PC works in both.
- **Power is a real connection too.** Every device has a power cord that must be in a socket. Pull the wrong one and something goes off.

### Phone
Works like an Android phone, with two apps and Wi-Fi.
- **Calls:** boss, clients, provider, electrician, supplier
- **Chat app:** works like WhatsApp, with its own name and icon. Photos are taken and sent here.
- **Wi-Fi:** the phone is a real device in the network simulation. It gets an address, shows signal and "Connected, no internet". Mobile data can be switched off for an honest test.

### Ramp software
Our own program on the HQ PC that controls the ramps of all clients. Decided, after the real one:
- **Raise** and **lower** the ramp
- **Ramp power** off and on
- **Relay for the network** of the ramp, to restart its network equipment from a distance

Proposals:
- List of sites with the live picture beside the buttons. Look before you lower.
- The network relay switches back on by itself after ten seconds. Otherwise the player cuts the very connection needed to switch it on again.
- Log of who did what and when.
- A ramp never closes on a car, and it opens on a fire alarm.

### Monitoring screen
A large screen on the wall shows all clients, green or red, and since when. The player can see a fault before the client calls.

## 6. The first three days

There are no tickets at the start. The boss teaches, then steps back a little more each day.

### Day 1: connect your PC and phone
Every sentence of the boss, and what he says when something goes wrong, is in `day1.md`. In short:

The PC is on, but the CRM and mail don't open.
1. Fetch a patch cable from the closet.
2. PC to wall socket **07**. Still nothing.
3. Server room: the socket ends at patch panel 07. A second cable goes from there to port 7 of the LAN switch.
4. The port light turns green. The cable is good, but that says nothing about the internet yet.
5. `ipconfig` shows `10.100.10.198`. The boss explains who gave out that address.
6. Ping the router, then an address on the internet.
7. The CRM and mail open. First mail: a welcome from the boss.
8. Phone: join the staff Wi-Fi, check the address, switch off mobile data, test again, write to the boss.
9. The boss shows both devices in WinBox. The player only looks.

No clock and no reprimand on day 1. If something is plugged in wrong, it simply doesn't work, and the boss shows how to see why.

### Day 2: the tools (proposal)
1. The CRM and the first case: the entrance camera at the lawyers' office is dead.
2. Crimp a cable and test it.
3. Prepare the new camera at the desk. In socket 07 it stays dark, in socket 08 it gets power. Then find it, give it its address, save the password.
4. On a practice router, lock yourself out. Then do the same with Safe Mode.
5. Load the car.

### Day 3: the first visit, with the boss (proposal)
1. Say what you're going to do before touching anything.
2. Compare the rack with the CRM and correct the one wrong record.
3. Backup. The old switch port is dead, and it took the camera with it. So the new camera goes to the next free port.
4. The light is on, but there's no picture: a free port isn't in the camera network yet. Set it in WinBox.
5. Check the recorder, show the client, update the CRM, close the case.
6. The boss: "Tomorrow you're on your own."

## 7. Clients, happiness and winning

- **Start:** lawyers' office, school, CNC factory, mall.
- **Happiness goes from 1 to 10.** The numbers below are a proposal:

| | Happiness |
|---|---|
| A new client starts at | 6 |
| Job done on the same day | +1 |
| Job not done by the end of the day | -1 |
| Outage caused by the player | -2 |
| The boss had to fix it | -1 |
| **Recommends friends from** | **8** |
| **Leaves at** | **1** |

- Harder clients recommend more friends.
- **Only happiness unlocks a client.** The moment the client who recommends reaches 8, the friends can call. There is no fixed day for it.
- **The game ends in one of three ways:**
  - **Won:** all 20 clients, kept for one week.
  - **Last day:** the game has a fixed number of days. After that it ends and shows how many clients you have. Planned: 40 days, enough for about 120 jobs. (number: proposal)
  - **Lost:** all clients have left.
- Because the days are limited, nobody can get stuck in a game that can't be won any more.
- **There is no money.** Parts are free, and only the waiting time for them counts.

**Proposals**
- Happiness falls through delay, ignored calls, outages and faults that return. It rises through speed, warning people before an outage, and honesty.
- Bad news travels: when a client is furious, the mood of the friends drops too.
- A new client can be postponed. A lost client can be won back once.
- With 20 clients, only prevention works: updates, backups, monitoring. A good technician is the one whose phone stays quiet.

### Jobs
Every job is written by hand and tied to a day. On that day the game checks the conditions, and the job starts only if all of them are met.

- **The day** is a day of the game, the same for every player. The first possible day for a client's jobs is the first day on which a player can have unlocked him, if everything before went well. That follows from the jobs of the client who recommends him.
- **Conditions:** the client is unlocked, and the happiness is high enough. If a condition is not met on that day, the job does not happen.
- **A bad mood has its own events.** If the client is angry, the printer still dies, but he doesn't call. The next day you see that somebody else fixed it, and what they broke.
- **What you did earlier can be a condition.** With a backup, a dead switch takes ten minutes. Without one, everything is set up again from zero.

Example, only to show the form:

| Field | Example |
|---|---|
| Client and day | Dentist, day 10 |
| Conditions | unlocked, happiness 5 or more |
| How it arrives | Call: "Nothing comes out, and I have patients waiting" |
| Real cause | Power supply of the printer is dead |
| Solved when | The printer answers and prints a page |
| Time limit | End of the day |
| Result | Solved: happiness up. Too late or ignored: down |

**Decided for the jobs**
- **Labels and tidy cables count.** What you labelled is found in seconds months later. A mess is still a mess when you come back.
- **The false caller:** somebody friendly "from the provider" calls and wants a password. One of the written jobs.
- **Old routers:** the library and sawmill still run RouterOS 6. Some menus differ, and there is no WireGuard.

**Proposals**
- If too many jobs fall on one day, the less urgent ones move to the next.
- About 6 jobs for each client, 120 in all. For the first version, 10 at the lawyers' office.

### All 20 clients

| No. | Client | Contact | Drive (min) | Recommended by | Cameras | Access points | Switches | Ramp | WAN video | What makes it hard |
|---|---|---|---|---|---|---|---|---|---|---|
| 101 | Lawyers' office | Jasna Perkov, lawyer | 10 | from the start | 2 | 1 | 1 |  |  | There is no spare for anything. If the switch dies, the whole office stops. |
| 102 | School | Dubravka Lisak, head teacher | 15 | from the start | 8 | 4 | 2 |  |  | Open wall sockets. Sooner or later a pupil plugs both ends of one cable into the wall. |
| 103 | CNC factory | Stipe Grgas, owner | 25 | from the start | 6 | 2 | 2 |  | camera 3, camera 4 | Old PCs in the machines, dust, and motors that disturb copper cable. That is why the hall is connected by fibre. |
| 104 | Mall | Robert Vidas, manager | 15 | from the start | 24 | 6 | 5 | yes | recorder 2 | Everything goes through one main switch. There is no second one. |
| 105 | Notary | Božidar Hren, notary | 10 | Lawyers' office | 2 | 1 | 1 |  |  | The copy has run every night for years, and nobody has ever tried to restore one. |
| 106 | Accountant | Mirela Tomac, owner | 10 | Lawyers' office | 2 | 1 | 1 |  |  | Two people work from home through a WireGuard tunnel to the office. Their home networks are part of the problem. |
| 107 | Kindergarten | Anita Pavlek, head | 15 | School | 3 | 2 | 1 |  |  | Nobody there knows anything about computers. All descriptions on the phone are wrong but friendly. |
| 108 | Library | Vlasta Rukavec, librarian | 20 | School | 3 | 2 | 1 |  |  | Thick stone walls eat the Wi-Fi, and strangers sit at the public PCs all day. |
| 109 | Sports hall | Dražen Kolak, caretaker | 20 | School | 9 | 3 | 1 | yes | recorder, camera 2, camera 3 | The access points hang 9 metres up. A ladder is not enough, you need a lift platform and a date. |
| 110 | Metal workshop | Zvonko Bakar, owner | 30 | CNC factory | 4 | 2 | 1 |  | recorder | A connection drops for seconds whenever somebody welds. The cable runs next to the power line. |
| 111 | Haulage company | Nikolina Šimac, dispatcher | 30 | CNC factory | 8 | 3 | 2 | yes | recorder | The gate is more than 100 metres of cable away, so it has its own switch and a fibre in the ground. Diggers love it. |
| 112 | Quarry | Ante Buljan, foreman | 45 | CNC factory | 8 | 2 | 3 |  |  | Crusher and pit hang on two wireless bridges. Dust on the antenna or a new heap of stone in between, and they are gone. |
| 113 | Sawmill | Josip Hodak, owner | 45 | CNC factory | 6 | 2 | 1 |  | camera 2, camera 3 | The kiln alarm must get out at night too. A quiet phone can mean that the alarm itself is broken. |
| 114 | Restaurant | Lucija Barun, owner | 15 | Mall | 3 | 2 | 1 |  | recorder | If the kitchen printer fails, no order arrives. And the fault may be in the mall network, which you look after as well. |
| 115 | Cinema | Filip Zorko, manager | 15 | Mall | 5 | 2 | 1 |  |  | Films are huge files that arrive at night. If the line is slow, Friday has no premiere. |
| 116 | Supermarket | Sanja Lovrek, branch manager | 15 | Mall | 7 | 3 | 1 |  |  | All 24 ports: 23 are used. The next device needs a second switch, and somebody will bring a cheap one from home. |
| 117 | Hotel | Teo Marinac, manager | 15 | Mall | 16 | 16 | 5 | yes |  | Guests must not see each other. And every complaint is about the Wi-Fi, even when their phone is the problem. |
| 118 | Dental clinic | Goran Petrak, dentist | 20 | Accountant | 2 | 1 | 1 |  |  | The X-ray software runs only on one old Windows version. Updating it is not your decision. |
| 119 | Cold store | Igor Matijaš, shift leader | 35 | Haulage company | 8 | 4 | 1 |  | recorder, camera 8 | Normal cameras and cables do not like minus 25. If the temperature alarm cannot get out, a lorry load of food is lost. |
| 120 | Campsite | Nives Orlić, owner | 120 | Hotel | 8 | 40 | 9 | yes | camera 8 | Distance, trees, metal caravans and people. Too few access points leave holes, too many disturb each other. |

Restaurant, cinema and supermarket are inside the mall building. The notary and accountant are above the lawyers.

**Totals:** 134 cameras (95 stored, 29 live only, 10 for number plates), 21 recorders, 99 access points, 20 routers, 41 switches, 5 sites with ramps.

## 8. Network rules, the same at every client

- **Address:** `10.client.network.device`, for example `10.102.20.11` = school, cameras, first camera. HQ is client 100.
- **Router** is always `.1` in each network, fixed devices use `.2` to `.99`, DHCP gives `.100` to `.199`.

| Network (VLAN) | Use |
|---|---|
| 10 | Office: PCs, printers, servers, staff Wi-Fi |
| 20 | Cameras and recorders |
| 30 | Guest Wi-Fi: internet only. Bigger range where crowds come |
| 40 | Special: machines, tills, public PCs |
| 50 | Ramps |
| 99 | Management: routers, switches, access points. Only through the tunnel from HQ |
| 201 to 210 | Mall only: one per shop |

- Library and sawmill have RouterOS 6 and use L2TP with IPsec instead of WireGuard.
- Every other client has a WireGuard tunnel to HQ: `10.255.0.client`, HQ is `10.255.0.1`.
- Copper cable 100 metres at most. Fibre between switches; wireless bridges at the quarry.

### Video
- Every camera is either **stored** on a recorder or **live only**.
- Every camera and recorder is either **LAN only** or visible from outside (**WAN**).
- WAN means one forwarded port that accepts only known addresses. (proposal)
- Restaurant: the port must be forwarded twice, in the mall router and its own. Quarry: LTE without a public address, so only the tunnel works.

### Ramps
Mall, sports hall, haulage company, hotel and campsite. Each has a way in and out, two number plate cameras, an intercom and a controller on site, so the ramp also works without internet.

### Campsite
The Wi-Fi exam: 40 access points over 500 by 300 metres. It needs a simple radio model with distance, obstacles and channels. Test it first in the CNC hall with two or three access points. (proposal)

## 9. Data file: `clients.js`

All 20 buildings, devices and networks are in this file. Don't draw them again by hand; read them from here.

- `HQ`: the home base, same form as a client, with `doors`, `windows`, `things`, `rack`, `sockets` and `spots` (where people and the car stand).
- `CLIENTS`: one entry per client with `no`, `id`, `name`, `from` (who recommends them), `line`, `floors`, `sys` (networks), `care` (rule on site), `hard` (what makes it hard), `contact` and `minutes` (drive from HQ).
- **Floor:** `n` name, `w` and `h` in metres, `times` if several floors are the same, `rooms`, `d` devices.
- **Room:** `[name, x, y, width, depth, 'open']`. `'open'` means no roof.
- **Device:** `[type, x, y, name, network]`. The network is given only when it's not the usual one.
- `VIDEO`: which cameras are live or stored, LAN or WAN, and why.
- `build(client)`: returns every device with address, switch, port, cable length and video setting.

Missing for the 20 clients: doors, windows, stairs, furniture, the provider's box, wall sockets and **the settings of their routers and switches** (HQ has them). Without settings, no client network runs in the core. Missing everywhere: heights.

## 10. Technical plan (proposal)

- **The network core is ready for day 1.** It comes from the lab and needs no browser: `core/engine.js`, `schema.js`, `config.js`, `cli.js`.
- **`hq-setup.js`** holds the settings of the router, both switches and the access point at HQ, and the class `World`. The 3D world talks only to `World`. How to use it, and all other prepared files, is in `instructions.md`.
- **At the start of the game HQ already runs:** Marko's PC, printer, server, monitoring screen, cameras, recorder and Wi-Fi. Only the player's part is missing: his PC, the cable from panel 07 to the switch, and his phone.
- **`test/day1.test.js`** plays day 1 and all network mistakes from `day1.md`. Run it after every change: `node test/day1.test.js`.
- **The screens of the PC and phone are web pages inside Godot**, shown by an addon such as Godot CEF (Godot 4.5 and later). Then the lab's WinBox can be reused instead of being built again, and the network core runs in the same page. No second program is needed. **Not tested yet: this is the first thing to try.**
- **If the addon doesn't work well:** the core runs as a small local program (Node) beside Godot, and the screens are built in Godot.
- **The core doesn't do:** the text of the Windows commands (it only delivers the values), how long a device takes to start, and mobile data of the phone. Godot does those.
- **One truth:** lights, pings, pictures and case checks all come from the core. The 3D world never decides by itself whether something works.
- **PC and phone screens** go full screen when used, so that the text stays readable.
- **Rooms come from the data**, built from one set of walls, floors and doors.
- **Few network models:** RB5009 and CCR2004 routers, CRS328 (PoE), CRS326 (LAN switch at HQ) and CRS317 switches, cAP ax, one outdoor access point, one wireless bridge, one LTE router. Check ports and power on MikroTik's website before modelling, and leave the logo off.

## 11. Build order

0. **The screen test:** a plain cube with a web page on it in Godot. Typing, clicking and reading must work, and the page must be able to talk to Godot.
1. **The look test** from section 3: one corner of HQ.
2. **Day 1 at HQ, nothing else.** Office, closet, server room, PC with terminal, CRM and mail as simple pages, WinBox to look at, phone with Wi-Fi and chat, the boss.
3. Day 2, with WinBox working fully.
4. Day 3: lawyers' office, map and car.
5. The first jobs alone, happiness and the four starting clients: lawyers, school, factory, mall.
6. Recommendations and the other 16 clients, campsite last.

### Day 1 is finished when
- [ ] A person who has never seen the game connects the PC and phone without outside help.
- [ ] Every wrong plug gives the result it would give in real life.
- [ ] Unplugging any cable stops the internet on the PC, and the light goes out.
- [ ] Picking up a cable, putting it into a hand and plugging it in works without thinking after three tries.
- [ ] Typing and clicking on the PC feels like a real PC, and everybody finds the way to stand up again.
- [ ] Text on the PC and phone is easy to read.
- [ ] The boss explains every term once.
- [ ] Nothing on the screen exists only in the game.

**Then decide:** is plugging in cables by hand fun, and is the PC comfortable to use? If not, change that before building any client.

## 12. Open questions

1. The router and switch settings of the lawyers' office, then of the other clients.
2. The lines for days 2 and 3. The jobs from day 4 are written as we go.
3. Settings: volume, mouse speed, text size, pause.
4. "ITPro" is already the name of an IT news site and of training products. Fine inside the company; check it before the game is sold or shown in public.
