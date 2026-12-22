# Agent Office

A [Claude Code mod](https://code.claude.com/docs/en/plugins/mods/overview) that puts a small pixel-art worker on every subagent's row under the prompt. What the worker does is what the agent is doing.

![Five pixel-art workers: one types at a desk, one searches a bookcase, one hammers iron, one reads, one thinks](assets/office.gif)

## What you get

| | The agent | The worker |
| --- | --- | --- |
| ![Reading a book](assets/reading.gif) | Reads a file or a page (`Read`, `WebFetch`, `cat`, `git diff`) | Reads a book and turns its pages |
| ![Typing at a desk](assets/writing.gif) | Writes or edits (`Edit`, `Write`, `echo … > file`) | Types at a desk while code scrolls on the screen |
| ![Hammering iron](assets/running.gif) | Runs a command (`npm test`, a build, most other tools) | Hammers hot iron on an anvil |
| ![Searching a bookcase](assets/searching.gif) | Searches (`Grep`, `WebSearch`, `rg`, `find`, `ls`) | Moves a magnifier over a bookcase |
| ![Thinking](assets/thinking.gif) | Thinks or waits | Holds their chin under a thought bubble |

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

## The pictures

The people are in `hooks/people.ts` and the scenes in `hooks/scenes.ts`, one character or call to a pixel. After a change, `node scripts/draw-previews.mjs` (Node 22.18 or later) draws the GIFs above again from the same code.

## Install

Built and tested on Claude Code v2.1.355.

```
claude plugin marketplace add borabiricik/claude-mods
claude plugin install agent-office@borabiricik-mods
```

## License

[MIT](../../LICENSE)
