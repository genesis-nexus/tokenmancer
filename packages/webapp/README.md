# tokenmancer

[![npm version](https://img.shields.io/npm/v/tokenmancer?color=9EFF3D&labelColor=0A0D13)](https://www.npmjs.com/package/tokenmancer)
[![MIT license](https://img.shields.io/npm/l/tokenmancer?labelColor=0A0D13)](https://github.com/genesis-nexus/tokenmancer/blob/main/LICENSE)
![Node version](https://img.shields.io/node/v/tokenmancer?labelColor=0A0D13)

Track GitHub Copilot and Claude Code usage and cost. A local-first meter that prices every agent step live: Copilot in AI-Credits from its agent debug log, Claude Code in dollars from its session transcripts. Runs entirely on your machine — the browser is just the UI.

**Homepage:** https://genesis-nexus.github.io/tokenmancer/

```bash
npx tokenmancer --open
```

Prints a loopback URL with a per-run token. Pick a workspace and hit **Tail live**, or open **Past sessions** to replay a recorded run.

## Flags

| Flag | Effect |
|---|---|
| `--open` | Open the browser automatically. |
| `--port <n>` | Port (default 7878, must be 1024–65535). |
| `--tail <path>` | Tail a specific `main.jsonl` up front. |
| `--redact-prompts` | Replace prompt text with an opaque tag. For screenshares. |
| `--show-tool-queries` | Include shell commands and search strings (blanked by default). |
| `--expose-paths` | Include absolute project paths in the workspace list. |
| `--hide-paths` | Record no file targets at all. |
| `--budget-month <n>` | Alert at 50/80/100% of `n` credits per month. |
| `--no-alerts` | Meter only; never interrupt. |
| `--config <path>` | Use a specific config file. |

## Budgets and config

Month-to-date spend is written to an append-only ledger under `~/.tokenmancer/state/`, so it survives a restart. Config layers, lowest first: defaults → `~/.tokenmancer/config.json` (created on first run) → `<repo>/.tokenmancer.json` → `TOKENMANCER_*` env → the flags above. `TOKENMANCER_HOME` relocates the state directory.

Tokenmancer records **which** repo-relative files the agent touched, never their contents, and never an absolute path.

Claude Code needs no setup: its transcripts are read from `~/.claude/projects` (or `$CLAUDE_CONFIG_DIR/projects`).

For GitHub Copilot, enable its agent debug log in VS Code settings:

```json
"github.copilot.chat.agentDebugLog.fileLogging.enabled": true
```

(The older `agentDebugLog.enabled` setting is deprecated as of Copilot Chat 0.48 and folded into the one above.)

Loopback-only, token-gated, shell commands blanked by default, zero runtime dependencies. MIT-licensed. Part of [Tokenmancer](https://github.com/genesis-nexus/tokenmancer).
