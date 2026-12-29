# ITpro: game design

**ITpro** is the game, **smallbigIT** is the company you work for. This document describes the world: what it looks like, what is in it, and how it behaves. How it is built is in `instructions.md`.

Points marked **(proposal)** come from Claude and are not confirmed. Everything else was decided by Antonio or accepted by him.

## 1. The idea

You are the new IT technician at smallbigIT, a small company that looks after networks, cameras and ramps for its clients. You see the world in first person. The world is blocky and simple, but the work is real: cables, switches, routers, cameras, addresses.

- **Purpose:** an internal training tool, for the onboarding of new employees. It is not sold. They learn WinBox in the "MikroTik network lab" first, then do the job here.
- **Goal:** start with 4 clients and win all 20 before the last day.
- **The player is the only employee.** At smallbigIT there is Marko the White, the boss, and you, nobody else. No colleagues, one desk.
- **Core choice in every job:** fix it remotely, or drive there?

### Rules of this world
1. **Realism first.** If a button, menu or tool doesn't exist in real life, it doesn't exist in the game. A wrong habit learned here is worse than a missing feature.
2. **Everything explained once**, in plain words, when the player first touches it.
3. **You only walk or drive when there is something to see, touch or decide.** (proposal)
4. **All data is invented.** No real client, person, address, number plate or password. No logos of real companies. Tools the player has to learn keep their real names (WinBox, RouterOS).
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

**In one sentence:** everything is built from blocks, the equipment too. What is real about it is how it works, not how it is drawn.

### One style for everything
A cable, a switch, a desk, a car and Marko must look as if the same person made them on the same day. **Nothing in the world is drawn more realistically than the rest.**

- **Everything consists of boxes.** No round pipes, no smooth curves, no soft shapes. A cable has a square cross-section and bends in short straight pieces. A coffee cup is square. Marko is made of boxes.
- **Only two block sizes.** Big things (walls, furniture, cars, people) sit on a grid of 1/16 metre. Small things (devices, plugs, cables, tools, phone) sit on a grid of half a centimetre. Nothing in between and nothing finer. If the hands need to see something smaller, such as the eight wires in a plug, it is shown as a large model in a close view, built from the same blocks.
- **Flat colours only,** all from one palette. No photos, no scratches, no wood grain, no brushed metal, no shine or mirror effects. Metal is a grey, glass is a light blue you can see through.
- **All edges are the same:** sharp, without outlines.
- **The same light falls on everything.** No thing has its own effects. Only port lights, screens and lamps glow.
- **Lettering in the world** (port numbers, labels, signs) uses one single plain font.
- **Movement fits too:** short and simple. Doors turn, plugs slide in, people have few movements. Nothing swings or wobbles like in a film.

**What stays true to life in blocks:** the size of the devices, the number and order of the ports, where the lights are, and which plug fits where. That is what people learn from. A switch with 24 ports has 24 square holes in two rows, in the same flat colours as the desk it stands beside.

**The only exception is what is shown on a screen.** Windows, WinBox and the phone look real there, because people have to recognise them. The monitor and the phone themselves are blocks like everything else.

**When in doubt, simpler.** If one thing looks better made than its neighbour, it is made simpler, not the neighbour finer.

- Our own look. No blocks, figures, fonts or sounds copied from Minecraft or any other game.
- Walls and doors are placed on a grid of 0.5 metres, furniture on the big grid.
- **Heights:** walls 2.8 metres, doors 2.1, desks 0.75, wall sockets 0.3, cameras 2.5. Access points hang on the ceiling. One rack unit is 4.45 cm. All of these are rounded to the nearest step of their grid.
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
- Cables hang in steps, and stay where you left them.

### What it should feel like
- **Every action answers.** A plug clicks, a light comes on, a screen fills with life. This is the reward, not points or coins.
- **In real order:** click first, then two seconds of nothing, then the light, then the address. A router or switch needs one to two minutes of game time to start. The player learns to wait and look.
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
- Faces are simple and flat. They show five moods, one for every two points of happiness.
- Everyone is recognisable by one thing: **Marko the White**, the boss, by his white hair and white coffee cup, the CNC boss by his ear protectors, the lawyer by her stack of files.
- Short sentences. Clients are laymen and describe what they see.
- Robert Vidas, manager of the mall, is the difficult one: always on the phone, everything is urgent, and he forgets to say what he changed himself.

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

18 by 12 metres, with your desk, the boss's office, closet, server room, kitchen, entrance, and the car park in front.

### Desk: Windows PC
| Program | What it does |
|---|---|
| Terminal | `ipconfig`, `ping`, `tracert` and so on |
| WinBox | Manage all MikroTik devices, as in the lab |
| CRM website, like EspoCRM | Clients, cases, network details |
| Online mail, like SOGo | Read and reply |
| Easy7 Smart Client Express | One program for the Tiandy cameras of all clients: watch live, search recordings, add devices |
| Browser | Web pages of cameras and recorders, CRM, mail, ordering website |
| KeePassXC (proposal) | Password manager. Passwords are kept out of the CRM |
| Ordering website | Order parts, with specifications and delivery time |
| Ramp software | Our own program for all ramps |
| AnyDesk | Work on a client's PC |

**The PC looks and behaves like a real Windows PC:** desktop, taskbar, windows, Start menu, the same places and names for settings. Only the tools needed for the jobs can be opened, for example network settings, printers, Device Manager and Task Manager. The Windows logo and Microsoft's own icons are replaced by similar ones of our own.

The desk also has ports to connect and set up a switch, router or camera before taking it to a client.

### CRM
Looks and works like EspoCRM, so that new employees recognise it.

- **Accounts:** clients. **Branches:** their sites. **Contacts:** who to call and who has the key.
- **Cases:** the jobs. **Tasks and Calendar:** planned work.
- **Knowledge Base:** one folder per client with addresses, networks, devices, ports and admin accounts.
- Not included: Leads, Opportunities, Meetings.
- **Records can be wrong (proposal).** The player checks them against the real device and corrects them before closing the case.
- **Admin account names are in the CRM, passwords are not (proposal).** They are in the password manager.

### Closet
All cables, components and connectors a technician needs.

- **Cables:** patch cables, indoor cable reel, outdoor cable reel, fibre, USB console cable, HDMI, power cords
- **Connectors:** RJ45 plugs, wall sockets, couplers, SFP modules, camera power plugs, waterproof joints
- **Tools:** crimper, cable stripper, punch-down tool, cable tester, screwdrivers, ladder, label printer, tone tracer, PoE tester, multimeter, drill, fish tape, laser meter, torch
- **Spare devices:** PoE switch, camera, router, access point, recorder, disk, PoE injector, power supplies, UPS battery, fibre converter, LTE router
- **PC parts:** SSD, RAM, power supply, keyboard, mouse, monitor, Windows USB stick, external disk, USB network adapter
- **Mounting and safety:** junction boxes, brackets, screws, cable ties, trunking, cage nuts, sealant, gloves, goggles, helmet, vest, antistatic strap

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

- **Your desk stands against the wall under the window. Beside it are two wall sockets:** 07 goes to the LAN switch and is for the PC. 08 goes to the PoE switch and is for setting up cameras and access points.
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
The PC is on, but the CRM and mail don't open. By the end of the day the PC and phone are connected, and the player has seen why each step was needed. If something is plugged in wrong, it simply doesn't work, and the boss shows how to see why.

#### How to read the lines
- **B** = Marko the White, the boss, in the RPG box with his face. One row = one box, 140 characters at most.
- **K** = key hint, a small box without a face.
- **R** = what he says when something else happens. Each R line comes once, the second time only its last sentence.
- **Done when:** the goal is really reached, no matter in which order. If the player is faster than the boss, the finished steps are skipped (R20).
- Between the boxes, the current task stands in one short line under the clock.
- No clock runs on this day, and nothing costs happiness.

**At the start:** 8:00, player at the front door, boss in the entrance. PC switched on, not connected. Panel 07 is free. The boss's PC has the address 10.100.10.199. RouterOS gives out addresses from the top of the range downwards, so the next ones are 198 and 197. Phone: mobile data on, Wi-Fi not set up.

**Placeholders:** `{pc}` and `{phone}` are the real addresses at that moment, `{pc-end}` and `{phone-end}` only their last number. In the normal order that is 10.100.10.198 and 10.100.10.197. If somebody connects the phone first, it is the other way round.

#### Scene 1: arrival
Task: *Follow the boss to your desk.* Done when: the CRM page was opened and failed.

| Line | When | Text |
|---|---|---|
| K01 | start | W A S D: walk. Mouse: look around. E: next. |
| B01 | start | Good morning, and welcome to smallbigIT. I'm Marko, the boss. You are the whole IT department. |
| B02 | at the desk | This is your desk. The computer is new, and nobody has connected it yet. |
| K02 | at the desk | E: sit down. Hold Esc for one second: stand up. |
| B03 | sitting | Open the CRM. That is our program with all clients and all jobs. |
| B04 | page fails | It doesn't open, because it runs on our server, and your computer can't reach the server yet. |
| B05 | then | A computer needs two things to talk to others: a connection and an address. The connection comes first. |

The browser shows its normal error page, "This site can't be reached".

#### Scene 2: the cable
Task: *Connect the PC to wall socket 07.* Done when: a cable runs from the PC to socket 07.

| Line | When | Text |
|---|---|---|
| B06 | standing | Go to the closet and take a patch cable. That is a network cable with a finished plug at both ends. |
| B07 | in the closet | Take the 3 metre one. Better a bit too long than too short. |
| K03 | in the closet | E: pick up. I: inventory. Left click there: left hand. Right click: right hand. |
| B08 | cable in hand | Never bend it hard. Inside are eight thin wires, and one broken wire is enough to cause trouble. |
| B09 | then | Plug one end into the computer and the other into wall socket 07, next to your desk. |
| K04 | at the PC | Mouse button: use the thing in that hand. E on a plug: pull it out. |
| B10 | both ends in | Now look at the small light next to the plug. It is dark. Something is missing, and it isn't at your desk. |

#### Scene 3: the server room
Task: *Connect panel 07 to port 7 of the LAN switch.* Done when: the PC has a link to the LAN switch.

| Line | When | Text |
|---|---|---|
| B11 | then | Come to the server room. Every wall socket in this office is the end of a cable that comes from there. |
| B12 | at the rack | This row of numbers is the patch panel. Number 07 is the other end of your wall socket, nothing more. |
| B13 | then | Below it is the LAN switch. A switch connects the devices in a building, so that they can talk to each other. |
| B14 | then | The second switch also sends power through the cable. That one is for cameras. We get to it tomorrow. |
| B15 | then | Take a short patch cable from the hook next to the rack. Plug it from panel 07 to port 7 on the LAN switch. |
| B16 | then | A port is simply one of these holes. Same number on both sides, so that anybody can find a cable quickly. |
| B17 | light on | Wait a moment. There, green. It means that both ends hear each other. |
| B18 | then | It says nothing about the internet. Many people see green and go home too early. |
| B19 | then | Leave the other cables alone. Behind every cable is somebody's work, and when you pull it, somebody stops. |

After the click, 2 seconds of nothing, then the light.

#### Scene 4: the address
Task: *Test from near to far.* Done when: both pings were answered and the CRM is open.

| Line | When | Text |
|---|---|---|
| B20 | sitting | Open the terminal. That is the window where you type commands. Type ipconfig and press Enter. |
| B21 | output | Your computer has the address {pc}. Every device in a network needs its own, like a house number. |
| B22 | then | You didn't type it in. It came by itself, from a service called DHCP that hands out free addresses. |
| B23 | then | DHCP runs on our router. The router is the box that connects our office with the rest of the world. |
| B24 | then | Its address is 10.100.10.1. In your window the line is called Default Gateway. |
| B25 | then | Type ping 10.100.10.1. Ping sends a small message and waits for an answer. |
| B26 | 4 replies | Four answers. So the cable, the switch and the router are fine. That is half of the way. |
| B27 | then | Now type ping 1.1.1.1. That is a computer far away on the internet. |
| B28 | 4 replies | It answers too. With only the first answer, the fault would be behind our router and not at your desk. |
| B29 | then | Cable, light, address, router, internet. Always in this order. It finds almost every fault. |
| K06 | then | Mark a text here with the mouse and right-click: Make a note. N: notepad. |
| B30 | then | That order is worth a note. Now open the CRM again. |
| B31 | page opens | There they are, our four clients. A lawyers' office, a school, a factory and a mall. |

A mail arrives:

> **From:** Marko
> **Subject:** Welcome
>
> Good that you can read this. It means your cable works.
> Your accounts are ready: CRM, mail and WinBox.
> There is coffee in the kitchen. The machine is not on the network, so if it breaks, it isn't your fault.

#### Scene 5: the phone
Task: *Connect your phone to the staff Wi-Fi.* Done when: Wi-Fi Staff is connected, mobile data is off and a message was sent.

| Line | When | Text |
|---|---|---|
| B32 | mail read | Now your phone. It has no cable, so it needs Wi-Fi. |
| K05 | then | P: phone. |
| B33 | then | The white box on the ceiling is the access point. It does the same as a wall socket, only by radio. |
| B34 | then | Open Settings, then Wi-Fi, and choose smallbigIT Staff. The password is coffee-at-eight. |
| B35 | then | I tell you that in person. Passwords don't belong in mails or on notes on the screen. |
| B36 | connected | Tap the network. Your phone has {phone}. Same street as your computer, only another house number. |
| B37 | then | Now switch off mobile data. That is the internet from the phone company. |
| B38 | then | Phones change over to it without telling you. With it on, you never know what you are really testing. |
| B39 | data off | Write me a message. Anything you like. |

The boss answers in the chat: "Got it. That came over our Wi-Fi."

#### Scene 6: a look into WinBox
Task: *Look at the list of addresses.* Done when: the player has opened IP > DHCP Server > Leases.

| Line | When | Text |
|---|---|---|
| B40 | sitting | One last thing. Open WinBox. That is the program for all our routers and switches. |
| B41 | connected | Click IP, then DHCP Server, then Leases. That is the list of all addresses the router has given out. |
| B42 | list open | {pc-end} is your computer, {phone-end} is your phone. You brought both of them in today. |
| B43 | then | Only look. One wrong click in here can cut off a whole company. Tomorrow I show you how to do it safely. |
| B44 | then | That's all for today. Tomorrow we get your tools ready. If you forget something, call me and I'll say it again. |

Screen: "Day 1 done", then the look back: what was connected, in which order, and how long each step took.

#### When something else happens

| Line | What the player does | What really happens | The boss says |
|---|---|---|---|
| R01 | takes a fibre cable | plug doesn't fit | That is fibre. It carries light instead of electricity, and its plug doesn't fit here. Take a patch cable. |
| R02 | takes cable from the reel | no plugs on it | That one has no plugs yet. We make those tomorrow. Take a patch cable from the hook. |
| R03 | 0.5 metre cable at the desk | doesn't reach | Too short. A cable must never be under tension. Take the 3 metre one. |
| R04 | PC into socket 08 | green light, address 10.100.40.x, no internet | Green, but 08 is your workbench for new devices. It has no internet on purpose. Yours is 07. |
| R05 | cable into an empty panel number | no light | No light. Nothing is connected at the other end of that number. Yours is 07. |
| R06 | panel 07 into the PoE switch | light, no address from DHCP | The light is on, but that is the other switch. Its free ports belong to no network. Use the LAN switch. |
| R07 | `ipconfig` shows 169.254.x.x | nobody answered | 169.254 means: I asked for an address, and nobody answered. The computer made this one up by itself. |
| R08 | panel 07 into another LAN port | works | It works there too. But our rule is the same number on both sides. Move it to port 7. |
| R09 | cable into the router | no light, port is disabled | No light. The free ports on the router are switched off, so that nobody plugs in by accident. Use the LAN switch. |
| R10 | both ends into one switch | switch blocks one port | Both ends are in the same switch. That is a loop. Ours blocks it, many cheap ones don't. Pull it out. |
| R11 | pulls the boss's cable | his PC is offline | My internet just went off. Put that cable back where it was. |
| R12 | pulls a camera cable | camera goes dark | One camera is gone. Put the cable back. Look at the number next to it. |
| R13 | pulls the server cable | CRM and mail are down | Now the CRM is down. Put that cable back where it was. |
| R14 | pulls a power cord | that device goes off and starts again later | That was the power. Plug it back in and wait. Such a device needs a minute or two to start. |
| R15 | types a command wrong | the normal error of the terminal | The terminal takes every letter seriously. Check it: the word, then a space, then the address. |
| R16 | joins the guest Wi-Fi | internet works, CRM doesn't | That is the network for visitors. It has internet, but it can't see our CRM. Choose Staff. |
| R17 | wrong Wi-Fi password | phone can't connect | All small letters, with two hyphens: coffee-at-eight. |
| R18 | writes with mobile data on | message goes out, but not over Wi-Fi | It arrived, but over the phone company. Switch off mobile data and write again. |
| R19 | tries to change something in WinBox | no permission, account may only read | Your account can only look today. That is on purpose. |
| R24 | tries to note the Wi-Fi password | "Make a note" is grey | Not the password. That one stays in your head, or in the password manager. |
| R20 | is faster than the boss | step already done | You have done this before. Good, then we go on. |
| R21 | leaves through the front door | door opens, car is locked | The car stays here today. First you get a network. |
| R22 | does nothing for one minute | nothing | (repeats the last line that contains the task) |
| R23 | does nothing for two minutes | the boss walks to the right place | Follow me, I'll show you where. |

#### Calling the boss on day 1
He stands beside you, so he doesn't pick up: his phone rings in the room. From day 2 on, a call opens a list, and he repeats the lines given here:

| You choose | Lines |
|---|---|
| What is the patch panel for? | B12 |
| What does a switch do? | B13, B14 |
| What does the green light mean? | B17, B18 |
| Where does my address come from? | B21, B22, B23 |
| How do I use ping? | B25, B26, B28 |
| In which order do I search for a fault? | B29 |
| Why switch off mobile data? | B37, B38 |

### Day 2: the tools (proposal)
1. The CRM and the first case: the entrance camera at the lawyers' office is dead.
2. Crimp a cable and test it.
3. Prepare the new camera at the desk. In socket 07 it stays dark, in socket 08 it gets power. A new camera has the address `192.168.1.2` and no password yet: find it, activate it with a password, give it its address, save the password.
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
- About 6 jobs for each client, 120 in all.

### All 20 clients

| No. | Client | Contact | Drive (min) | Recommended by | What makes it hard |
|---|---|---|---|---|---|
| 101 | Lawyers' office | Jasna Perkov, lawyer | 10 | from the start | There is no spare for anything. If the switch dies, the whole office stops. |
| 102 | School | Dubravka Lisak, head teacher | 15 | from the start | Open wall sockets. Sooner or later a pupil plugs both ends of one cable into the wall. |
| 103 | CNC factory | Stipe Grgas, owner | 25 | from the start | Old PCs in the machines, dust, and motors that disturb copper cable. That is why the hall is connected by fibre. |
| 104 | Mall | Robert Vidas, manager | 15 | from the start | Everything goes through one main switch. There is no second one. |
| 105 | Notary | Božidar Hren, notary | 10 | Lawyers' office | The copy has run every night for years, and nobody has ever tried to restore one. |
| 106 | Accountant | Mirela Tomac, owner | 10 | Lawyers' office | Two people work from home through a WireGuard tunnel to the office. Their home networks are part of the problem. |
| 107 | Kindergarten | Anita Pavlek, head | 15 | School | Nobody there knows anything about computers. All descriptions on the phone are wrong but friendly. |
| 108 | Library | Vlasta Rukavec, librarian | 20 | School | Thick stone walls eat the Wi-Fi, and strangers sit at the public PCs all day. |
| 109 | Sports hall | Dražen Kolak, caretaker | 20 | School | The access points hang 9 metres up. A ladder is not enough, you need a lift platform and a date. |
| 110 | Metal workshop | Zvonko Bakar, owner | 30 | CNC factory | A connection drops for seconds whenever somebody welds. The cable runs next to the power line. |
| 111 | Haulage company | Nikolina Šimac, dispatcher | 30 | CNC factory | The gate is more than 100 metres of cable away, so it has its own switch and a fibre in the ground. Diggers love it. |
| 112 | Quarry | Ante Buljan, foreman | 45 | CNC factory | Crusher and pit hang on two wireless bridges. Dust on the antenna or a new heap of stone in between, and they are gone. |
| 113 | Sawmill | Josip Hodak, owner | 45 | CNC factory | The kiln alarm must get out at night too. A quiet phone can mean that the alarm itself is broken. |
| 114 | Restaurant | Lucija Barun, owner | 15 | Mall | If the kitchen printer fails, no order arrives. And the fault may be in the mall network, which you look after as well. |
| 115 | Cinema | Filip Zorko, manager | 15 | Mall | Films are huge files that arrive at night. If the line is slow, Friday has no premiere. |
| 116 | Supermarket | Sanja Lovrek, branch manager | 15 | Mall | All 24 ports: 23 are used. The next device needs a second switch, and somebody will bring a cheap one from home. |
| 117 | Hotel | Teo Marinac, manager | 15 | Mall | Guests must not see each other. And every complaint is about the Wi-Fi, even when their phone is the problem. |
| 118 | Dental clinic | Goran Petrak, dentist | 20 | Accountant | The X-ray software runs only on one old Windows version. Updating it is not your decision. |
| 119 | Cold store | Igor Matijaš, shift leader | 35 | Haulage company | Normal cameras and cables do not like minus 25. If the temperature alarm cannot get out, a lorry load of food is lost. |
| 120 | Campsite | Nives Orlić, owner | 120 | Hotel | Distance, trees, metal caravans and people. Too few access points leave holes, too many disturb each other. |

Restaurant, cinema and supermarket are inside the mall building. The notary and accountant are above the lawyers.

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
The Wi-Fi exam: 40 access points over 500 by 300 metres. Distance, obstacles and neighbours on the same channel weaken the signal. (proposal)

### Equipment
Few models, used again everywhere: RB5009 and CCR2004 routers, CRS328 (PoE), CRS326 (LAN switch at HQ) and CRS317 switches, cAP ax access points, one outdoor access point, one wireless bridge, one LTE router.

| Other devices | Model |
|---|---|
| Camera under a ceiling | Tiandy TC-C34KS, dome |
| Camera on a wall inside | Tiandy TC-C38XN, turret |
| Camera outside, also for number plates | Tiandy TC-C387N, bullet |
| Camera that can be moved | Tiandy TC-H3C3C |
| Recorder, up to 10 cameras | Tiandy TC-R3110 |
| Recorder, more than 10 cameras | Tiandy TC-R3440 |
| Printer | HP LaserJet Pro MFP 4102 |
| UPS | APC Smart-UPS with Network Management Card 3 |
| Intercom at the ramps | 2N IP Verso 2.0 |

The models only decide how things look and which pages they have. Another one of the same maker is just as good.

**The provider's box** has lights and ports, but no page for the player. It belongs to the provider: if its light is red, he calls them.

**Every program and every device page looks and works like the real one.** Same place, same names, same steps. Nothing is simplified so that it fits the game. What the player can't use here is still visible.

## 9. Open questions

1. The lines for days 2 and 3. The jobs from day 4 are written as we go.
2. What the settings menu offers: volume, mouse speed, text size, pause.
3. Flat colours, as in section 3, or coarse pixels as in Minecraft. The look test shows both.
