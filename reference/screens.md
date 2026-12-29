# What every screen looks like

One section for each program or device page in the game. WinBox has its own folder, `winbox/`.

**How to use it**
- Before you build a screen, open the real pictures under "Pictures" and look at them. This text only says what is in them.
- Save pictures, also screenshots of your own, into `reference/real/`. Git ignores that folder, so nothing in it reaches the public repository.
- Newer real picture against this text: the picture counts. Correct the text.
- Colours are read from compressed pictures, so they can be a little off. "Exact" means: from the source code or a sharp screenshot.
- Our own logo or a plain word in place of every maker's logo.

| Screen | Kind | State |
|---|---|---|
| WinBox 4.5 | Windows program | known, see `winbox/look.json` |
| Tiandy camera | web page | known from the manual of about 2020. **Newer firmware may look different** |
| Tiandy recorder, on its own monitor | screen of the device | known from the manual of about 2020 |
| Tiandy recorder | web page | **no picture yet** |
| Easy7 Smart Client Express | Windows program | known from version 8.5. The current one is 8.19.2 |
| Tiandy search tool, finds cameras and changes addresses | Windows program | **no picture yet** |
| CRM like EspoCRM | web page | known, colours exact |
| Mail like SOGo 5 | web page | known, colours exact |
| AnyDesk | Windows program | known from version 7. The current one is 9.8 |
| Windows, Android | system | take screenshots of the real ones |
| KeePassXC | Windows program | known, colours exact. Pictures from 2.7, the current one is 2.8 |
| HP LaserJet Pro MFP 4102 | web page | menus known, **look not seen yet** |
| APC Network Management Card 3, UPS | web page | menus known, **look not seen yet** |
| 2N IP Verso 2.0, intercom | web page | menus known, **look not seen yet** |
| Ramp software, ordering website | our own | no real one to copy |

## Tiandy camera, web page

Pictures: [login](https://www.cctvfirmware.com/wp-content/uploads/2023/06/word-image-1158-36.jpeg), [live view](https://www.cctvfirmware.com/wp-content/uploads/2023/06/word-image-1158-44.jpeg), [playback](https://www.cctvfirmware.com/wp-content/uploads/2023/06/word-image-1158-49.jpeg), [log](https://www.cctvfirmware.com/wp-content/uploads/2023/06/word-image-1158-51.jpeg), [configuration](https://www.cctvfirmware.com/wp-content/uploads/2023/06/word-image-1158-52.jpeg). Text: [manual](https://pliki.genway.pl/Monitoring-IP/Tiandy/Instrukcje/EN_Instrukcja_Tiandy_IPC.pdf), chapter 5.

**Behaviour**
- New camera: address `192.168.1.2`. The PC needs an address in the same network to reach it.
- First visit: window "Equipment activation" with User Name, Password, Password Strength, Password Confirm. Then "Activation succeeded, please log in again."
- Port for programs and recorders: 3000. Web page: 80. RTSP: 554.

**Colours:** green `#26c109`, ground `#fafafa`, left menu `#ecf5f2`, its entries `#d3e2d7`, table head `#a0a0a0` with dark text, footer `#ececec`, text black, thin grey borders. Small sans-serif type.

- **Login:** logo in the middle, three fields one below the other with an icon on the left: user, password, port. Wide green button "Login", green line at the bottom.
- **Top row on every page:** logo, then Live View, Playback, Log, Configuration. The open one is a green block with white text. On the right: user name, log out, help.
- **Live View:** large picture. Above it on the right: 1st Stream, 2nd Stream, 3rd Stream. Below it round buttons, on the left the two for the size of the picture, on the right snapshot, record, talk, sound, zoom, information, full screen. Right column: arrows in eight directions, speed, Zoom, Focus, Iris, then Preset, Image (Day, Night), Quick Scene. A camera that can't move has fewer of these.
- **Playback:** black picture, time line below it with + and -, colours: Schedule blue, Event red, Manual green. Calendar on the right.
- **Log:** on the left Channel No., Log Type, Start Time, End Time, button Query. Table: No., Channel, Type, Time, User, Content.
- **Configuration:** left menu Basic Set, Audio Video Set, Network, Event Schedule, VCA, Storage, System.
  - *Basic Set* is one long page with the blocks Network, Video, Audio, OSD, Motion, Users. Network: box DHCP, then IPv4 Address, IPv4 Subnet Mask, Gateway, DNS in one row, below them HTTP Port and RTSP Port.
  - Buttons at the bottom: Save, Cancel, Import, Export, Basic Restore (cut off in the picture, name assumed), Reboot.
  - *Network*: Basic set (TCP/IP, DDNS, UPnP), Advanced Set (IP Filter, Email, PPPoE and more), Safety management.
  - *Storage*: Schedule Recording, Snapshot, Disk management, NFS. *System*: System, Users, Maintenance, Local PC Settings.

## Tiandy recorder, on its own monitor

Pictures: [manual](https://pliki.genway.pl/Monitoring-IP/Tiandy/Instrukcje/EN_Instrukcja_Tiandy_NVR.pdf), page 45 activation, page 64 channels.

**Colours:** top row `#020617`, green `#319e21`, left menu `#2a3139`, ground `#222328`, panel `#292933`, table `#212121`, text white, open tab with green text, buttons dark with a thin grey border.

- **First start:** "Equipment activation" with the tabs 1.Set password, 2.Graphical password, 3.Set code protection. Then a wizard: language, login, time, network, searching cameras, formatting the disk, phone app.
- **Main menu, top row with icons:** Playback, Backup, Alert Management, VCA, Cameras, Storage Setting, Alarm Setting, System Setting, System Maintenance. Right: bell and power.
- **Cameras, left menu:** Channels, Stream Setting, Three Smarts Setting, Video Setting, OSD, Motion, Mask Alarm, Alarm Input, Video Loss, PTZ Setting.
- **Channels, tabs:** Basic Configuration, Config, IPC Central Management, POE Power Information.
- **Adding a camera:** Basic Configuration, Search, then Add. Or Custom Add: channel, Enable, connection (private protocol, RTSP or ONVIF), address, user, password.
- **System Setting:** General Setting, Network Setting, Disk Management, Array Management, User Management and more.

## Easy7 Smart Client Express, Windows program

Pictures: [home page](https://www.dvrcms.com/wp-content/uploads/2023/06/word-image-1151-12.jpeg), [live view](https://www.dvrcms.com/wp-content/uploads/2023/06/word-image-1151-56.jpeg), [playback](https://www.dvrcms.com/wp-content/uploads/2023/06/word-image-1151-84.jpeg), [device management](https://www.dvrcms.com/wp-content/uploads/2023/06/word-image-1151-30.jpeg). All others: [manual 8.5](https://www.tiandy.sk/subory/navody/Easy7%20Smart%20Client%20Express%20for%20Windows%20V8.5.pdf), page 36 the device window.

**Colours:** ground `#14192d`, title row `#1c2039`, panels and cards `#262e45`, table `#222a41`, table head `#2c3959`, title of a small window `#364467`, fields `#1f273a`, main button and selected row blue `#125bc8`, open tab `#182d4c` with light blue text, "On-line" green, text white.

- **Frame:** no Windows title bar. Logo on the left, open functions as tabs beside it, Home page first. Right: small icons and the time. Bottom row: alarm triangle on the left, user on the right.
- **Home page, Common functions:** eight cards with a coloured icon, name and one line of text: Live View, Playback, Device management, System configuration, Alarm management, TV Wall, Inlet and outlet management, ElectronicMap. **Basic functions:** User management, Operation logs, Data statistics, Alarm configuration, Intelligent search, Face recognition.
- **Live View:** on the left Device List with search and a tree, below it closed: View, PTZ Control, Advanced Function. In the middle the pictures, 2 by 2, empty ones black with a small camera sign. Rows of buttons below.
- **Playback:** same list on the left, below it Query with Time Range, blue button Query and "Time-based download". In the middle the picture, below it the time line with green where a recording exists, then the buttons.
- **Device management:** tabs Device and Group. Buttons: Auto Search, Add, Modify, Delete, Invert Selection, Refresh. Columns: Name, Device Type, IP address, Port, Video Channel, Connection status, Operation.
- **Add Device:** Add Mode (IP), Off-line Add, Device Name, Device IP, Port (3000), User Name, Password, Video Channel, Import to Group, Alarm Input, Alarm Output.

## CRM, like EspoCRM

Pictures: [demo](https://www.espocrm.com/demo/). Source of the look: [frontend/less](https://github.com/espocrm/espocrm/tree/master/frontend/less), themes in `application/Espo/Resources/metadata/themes`.

**Exact:** ground and top row `#f1f3f5`, open menu entry `#dee1e7`, panels and fields white, lines `#e0e2e3`, tag "Draft" `#eaeaea`, text of the menu `#262626`. Font Inter, 14 px, lines 22 px, fields 36 px high, table cells 8 px space, panels with 14 px space inside.

- **Top row:** logo, then the entries, each with a small coloured icon: Accounts, Branches, Contacts, Knowledge Base, Cases, Tasks, Emails, Calendar, "...". On the right: search, last viewed, plus, bell, menu.
- **Knowledge Base:** search on top, then folders in six columns, below them a white panel with the articles: box, Name, Status, Categories, Modified At, Created At, and a small arrow at the end of each row. Above it on the right "1-12 / 12" and two arrows.

## Mail, like SOGo 5

Pictures: [sogo.nu](https://www.sogo.nu/), a little further down. Source: [Common.app.js](https://github.com/Alinto/sogo/blob/master/UI/WebServerResources/js/Common/Common.app.js), [UIxMailMainFrame.wox](https://github.com/Alinto/sogo/blob/master/UI/Templates/MailerUI/UIxMailMainFrame.wox).

**Exact:** top row `#4d8080`, left column `#639997`, light parts `#fafafa`, green for buttons `#56b04c`, white text on the dark parts. Material Design.

- **Three columns:** folders, list of mails, the open mail.
- **Left column on top:** round picture, name, address, gear for the settings. Below it the account with its folders.
- **Menu of a folder:** Mark Folder Read, New Subfolder..., Rename, Move To, Compact, Delete, Export, Search, Sharing...
- Nothing open: "No mailbox selected".

## AnyDesk, Windows program

Picture: [main window](https://support.anydesk.com/docs/anydesk-overview).

- Light window. Title row with tabs, "New Session" first. Below it one long field for the address of the other PC.
- In the middle "Your Address" with the own number in red.
- Below it: News, Favorites, Recent Sessions, Discovered. Known PCs are tiles with a small picture of their desktop.

## KeePassXC, Windows program

Pictures: [docs/images](https://github.com/keepassxreboot/keepassxc/tree/develop/docs/images), above all `database_view.png`, `edit_entry.png`, `open_database.png`. Colours: `src/gui/styles/light/LightStyle.cpp`.

**Exact:** window `#f7f7f7`, lists `#f9f9f9`, every second row `#ecf3e8`, selected row `#507f1f` with white text, selected group, window not active `#a6be8e`, buttons `#d4d5dd`, text `#1d1d20`, grey text `#71727d`.

- Normal Windows title bar, menu Database, Entries, Groups, Tools, View, Help. Below it one row of icons, on the right the search field.
- **Left:** tree of groups, below it Searches and Tags. **Right:** the list with Title, Username, URL, Created, Modified, below it the selected entry with General, Advanced, Autotype. The password shows as dots with an eye beside it.
- **Edit entry:** on the left Entry, Advanced, Icon, Auto-Type. Fields Title, Username, Password (with buttons for making one and for the eye), URL, Tags, Expires, Notes. OK is green.
- **Start:** Create Database, Open Database, Import File, and the recent databases. Opening one needs the main password.

## Printer, HP LaserJet Pro MFP 4102, web page

HP calls it Embedded Web Server. Text: [user guide, chapter 8](https://www.manualowl.com/m/Hewlett-Packard/LaserJet-Pro-MFP-4101-4104dw/Manual/668715?page=91).

- Opened with the address of the printer, which its own display shows. Tabs on top, the entries of the tab on the left.
- **Tools:** Product Information, Reports, Utilities, Backup and Restore, Printer Restart. **Settings:** Printer Updates, Power Management, Preferences, Supplies, Control Panel Customization, Security, Email Alerts, Restore Defaults, Firewall. **Networking:** with IPv4 Configuration. More tabs on page 90 of the guide.

## UPS, APC Network Management Card 3, web page

Text: [user guide](https://media.bechtle.com/asrc/180712/1c4b3d4ee288fc9434f5175bf56070570/c3/-/86d39569c3ef4aada1d3656d93ec32bc/apc-network-management-card-3-manual).

- Gets its address by DHCP. First login `apc` / `apc`, then a new password must be set.
- **Home:** alarms, the latest events, More Events. The state (No Alarms, Warning, Critical) is at the upper right of every page.
- **Menus:** Status (UPS, Outlet Groups, Battery System, Universal I/O, Network), Control (UPS, Outlet Groups, Security, Network), Configuration, Tests, Logs, About.

## Intercom, 2N IP Verso 2.0, web page

Text: [configuration manual](https://www.2n.com/en-US/download-manual/169840-3_1).

- Gets its address by DHCP. First login `Admin` / `2n`, then a new password must be set before anything else can be changed.
- **Menus:** Directory, Calling, Calls, Access, Integration, Customization, System.
- **Address:** System > Network Connection > Basic Settings: DHCP on or off, address, mask, gateway, DNS. Changing to a fixed address restarts it.
