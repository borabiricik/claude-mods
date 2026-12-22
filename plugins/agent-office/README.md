# Agent Office

A [Claude Code mod](https://code.claude.com/docs/en/plugins/mods/overview) that puts a small pixel-art worker on every subagent's row under the prompt. What the worker does is what the agent is doing.

## What you get

| The agent | The worker |
| --- | --- |
| Reads a file or a page (`Read`, `WebFetch`, `cat`, `git diff`) | Reads a book and turns its pages |
| Writes or edits (`Edit`, `Write`, `echo … > file`) | Types at a desk while code scrolls on the screen |
| Runs a command (`npm test`, a build, most other tools) | Hammers hot iron on an anvil |
| Searches (`Grep`, `WebSearch`, `rg`, `find`, `ls`) | Moves a magnifier over a bookcase |
| Thinks or waits | Holds their chin under a thought bubble |

Beside the worker are three lines: the agent's name and progress summary, the tool it is using and on what (`reading register.ts`), and its model, effort, elapsed time, tokens and context use. The context figure turns to the warning color at 60% and to the error color at 80%.

Each row stays an agent's own, so you select, open and stop agents as before.

## How it works

- **The scene follows the tools**, not the model and not chance. A shell command is told apart by what it runs, and a tool the mod does not know by its name: one with `search`, `find`, `list` or `query` in it is a search, any other is a command.
- **A scene stays 4 seconds** after its tool is done, since many tools finish in a blink.
- **Six people** take turns in the order the agents arrive, and an agent keeps its worker until it ends.
- **More than four agents** at work, and every row goes back to Claude Code's own single line.
- The animation rests while the terminal window is not focused and when reduced motion is on.

It draws in the terminal only; other surfaces keep their own rows.

## What it can reach

It watches the rows subagents add to their conversations (`session.append`) to learn which tool runs, and passes each on unchanged. The start of a command, a file's name or a search pattern is shown on the agent's row. It has no network, file or process access and stores nothing beyond the session.

## Install

Built and tested on Claude Code v2.1.355.

```
claude plugin marketplace add borabiricik/claude-mods
claude plugin install agent-office@borabiricik-mods
```

## License

[MIT](../../LICENSE)
