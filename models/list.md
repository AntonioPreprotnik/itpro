# The models

Write a line here **before** you build a model, and show new lines to the person first. `tools/check_models.gd` reads this table and measures every finished `assets/models/<name>.glb` against it.

- Sizes in centimetres. **Grid `big`** = 6.25 (1/16 metre), **`small`** = 0.5. Every corner lies on the grid. Sizes from `design.md` are rounded to it: door 2.1 metres becomes 212.5.
- **Zero point:** `floor` = middle of the underside, `wall` = middle of the back, `middle` = middle of the thing, for what lies in the hand.
- Front looks to +Z in Godot. In Blender that is -Y.
- **Size from:** `design`, `standard` (a fixed measure such as 19 inches), or `check` = my estimate, look it up at the maker before you build it, and correct it here.
- **At most** = triangles. A box has 12.

## For the look test (step 1)

| Name | Wide | Deep | High | Grid | Zero point | At most | Size from | What must be recognised at once |
|---|---|---|---|---|---|---|---|---|
| `desk` | 150 | 75 | 75 | big | floor | 300 | design | light oak top, two legs |
| `chair` | 50 | 50 | 100 | big | floor | 400 | check | seat, back, five feet simplified to a cross |
| `monitor` | 60 | 18 | 45 | small | floor | 200 | check | dark frame, bright screen, foot |
| `pc` | 18 | 40 | 40 | small | floor | 400 | check | network port and power at the back |
| `keyboard` | 44 | 14 | 2.5 | small | floor | 1500 | check | rows of keys |
| `mouse` | 6 | 11 | 3.5 | small | floor | 100 | check | two buttons |
| `closet` | 100 | 50 | 200 | big | floor | 600 | check | doors open, shelves, orange boxes |
| `rack` | 62.5 | 81.25 | 200 | big | floor | 800 | standard | open front, rails with holes |
| `patch-panel` | 48.5 | 4 | 4.5 | small | middle | 1500 | standard | 24 ports with numbers |
| `switch-lan` | 44.5 | 14.5 | 4.5 | small | middle | 2500 | check | 24 ports in two rows, a light for each |
| `switch-poe` | 44.5 | 30 | 4.5 | small | middle | 2500 | check | like the LAN switch, but deeper, marked PoE |
| `router` | 22 | 12.5 | 2.5 | small | middle | 1000 | check | 8 ports in one row, one port for fibre |
| `wall-socket` | 8 | 4 | 8 | small | wall | 300 | standard | two ports, number above them |
| `plug` | 1.5 | 2.5 | 1.5 | small | middle | 200 | check | clip on top, see-through front |
| `boss` | 50 | 25 | 181.25 | big | floor | 600 | check | white hair, white coffee cup, orange jacket |

Cables are not models: Godot builds them from short straight boxes, 0.5 thick.

## Later
Add the lines when their step begins.
