# Where we are

Read at the beginning of every conversation, updated at the end of every step. Short: one line for each point, remove what is no longer true.

**Next:** step 0, setup and technical test.

## Decided
"Person" = the person said so, it stays unless they change it. "Claude" = a suggestion that was built in, it may be questioned. Never turn the second into the first.

| Day | What | By |
|---|---|---|
| 29 Dec 2026 | Native Windows program, no browser and no web page | Person |
| 29 Dec 2026 | Only for internal training. The repository is public, so nothing real goes into it | Person |
| 29 Dec 2026 | Blocky look like Minecraft, everything in one style | Person |
| 29 Dec 2026 | Every program and device page looks like the real one. Makers and models don't matter, take a newer one | Person |
| 29 Dec 2026 | `design.md` = the world, `instructions.md` = the tools. They never overlap | Person |
| 29 Dec 2026 | Claude Code does the whole setup | Person |
| 29 Dec 2026 | No sets of ready-made agents. The PC screens are not left until late | Person |
| 29 Dec 2026 | C#, with the network simulation running through Jint | Claude |
| 29 Dec 2026 | Models are scripts, measured against `models/list.md` | Claude |
| 29 Dec 2026 | Plugin `csharp-lsp` added. Plugins and connectors of the claude.ai account off in this project, no skill packs | Claude |
| 30 Dec 2026 | Follow Anthropic's setup skill (`claude-code-setup`) as much as possible. It stays on | Person |
| 30 Dec 2026 | From it: two hooks, `/next-step` and `/approved`, context7, questions before changes to `design.md` and `core/`. No agents | Claude |

## Known faults
- `tools/setup.ps1` has only run with stand-ins for the Windows programs, never on a real Windows PC.
- The connection to Godot has never been used with this project.
- The hooks have never run on Windows.
- The C# check (`csharp-ls`) has never run with this project.

## Tried, didn't work
Nothing yet.
