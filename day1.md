# ITpro: day 1, every line of the boss

Belongs to `design.md`. The building is `HQ` in `clients.js`. Changing a text here changes nothing else.

## How to read this
- **B** = Marko the White, the boss, in the RPG box with his face. One row = one box, 140 characters at most.
- **K** = key hint, a small box without a face.
- **R** = what he says when something else happens. Each R line comes once, the second time only its last sentence.
- **Done when** is decided by the network core, never by the order of clicks. If the player is faster than the boss, the finished steps are skipped (R20).
- Between the boxes, the current task stands in one short line under the clock.
- No clock runs on this day, and nothing costs happiness.

**At the start:** 8:00, player at the front door, boss in the entrance. PC switched on, not connected. Panel 07 is free. The boss's PC has the address 10.100.10.199. RouterOS gives out addresses from the top of the range downwards, so the next ones are 198 and 197. Phone: mobile data on, Wi-Fi not set up.

**Placeholders:** `{pc}` and `{phone}` are the real addresses at that moment, `{pc-end}` and `{phone-end}` only their last number. In the normal order that is 10.100.10.198 and 10.100.10.197. If somebody connects the phone first, it is the other way round.

## Scene 1: arrival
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

## Scene 2: the cable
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

## Scene 3: the server room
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

## Scene 4: the address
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

## Scene 5: the phone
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

## Scene 6: a look into WinBox
Task: *Look at the list of addresses.* Done when: the player has opened IP > DHCP Server > Leases.

| Line | When | Text |
|---|---|---|
| B40 | sitting | One last thing. Open WinBox. That is the program for all our routers and switches. |
| B41 | connected | Click IP, then DHCP Server, then Leases. That is the list of all addresses the router has given out. |
| B42 | list open | {pc-end} is your computer, {phone-end} is your phone. You brought both of them in today. |
| B43 | then | Only look. One wrong click in here can cut off a whole company. Tomorrow I show you how to do it safely. |
| B44 | then | That's all for today. Tomorrow we get your tools ready. If you forget something, call me and I'll say it again. |

Screen: "Day 1 done", then the look back: what was connected, in which order, and how long each step took.

## When something else happens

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

## Calling the boss on day 1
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
