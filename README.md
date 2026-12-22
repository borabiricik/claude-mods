# claude-mods

[Claude Code mods](https://code.claude.com/docs/en/plugins/mods/overview) by Bora Biricik, published as a plugin marketplace.

| Mod | What it does |
| --- | --- |
| [typing-speed](plugins/typing-speed) | A live typing speedometer above the prompt, offline spell check in your system language, a result card after each prompt (WPM, CPM, accuracy, typos, personal bests) and a `/typing` stats pane |
| [agent-office](plugins/agent-office) | A small pixel-art worker on every subagent's row that reads, types, hammers, searches or thinks as the agent itself does, beside its current tool, model, time and context use |

![Agent Office: five pixel-art workers, one for each kind of work](plugins/agent-office/assets/office.gif)

## Install

Requires Claude Code v2.1.287 or later.

```
claude plugin marketplace add borabiricik/claude-mods
claude plugin install typing-speed@borabiricik-mods
claude plugin install agent-office@borabiricik-mods
```

A mod runs inside Claude Code with your permissions. Each mod's README says what it can reach, and `claude plugin validate <mod folder>` lists every event it hooks and every call it makes.

## License

[MIT](LICENSE)
