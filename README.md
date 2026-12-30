# Discord Rich Presence, Medrunner

> [!IMPORTANT]
> **Privacy corrections branch (`privacy-defaults`).** This branch changes the defaults after staff raised an OpSec concern about broadcasting live duty status and class on Discord profiles. The project is stats-only by default, and anything live is opt-in. See "About this branch" before enabling any `SHOW_*` flag, and check with staff before using this tool.

> [!NOTE]
> **Alpha:** this project is in an early stage. Expect rough edges and breaking changes, and the Medrunner API may change without notice.

Discord Rich Presence for [Medrunner](https://www.medrunner.space) staff members. It reads your profile through the official [Medrunner API](https://medrunner.dev) and shows it on your Discord profile, updating live.

> Unofficial community project, not affiliated with or endorsed by Medrunner Services or Discord.

> [!WARNING]
> **Built with AI assistance (Claude).** Review the code before running it, especially anything that touches your API key. This goes for any project you find on GitHub, including this one.

## What it shows

**By default (stats-only):**
- Lifetime completed rescues and success rate, refreshed every 30 minutes
- Buttons linking to Medrunner and the API docs

**Optional, off by default** (these reveal live activity, read [Privacy](#privacy) first):
- `SHOW_DUTY_STATUS`: on a rescue operation, standing by or off duty
- `SHOW_CLASS`: your active class (Medic, Security, Pilot, Dispatch...)
- `SHOW_TIMER`: an elapsed-time counter

Live flags use the API's WebSocket (`PersonUpdate` event). Stats-only mode doesn't open one.

## Requirements

- Node.js 20.6 or newer
- Discord **desktop** app running on the same machine as the script (Rich Presence uses a local IPC socket; it won't work on a headless server or Discord web)
- A Medrunner API key (Staff Portal → Profile → API Tokens)
- A Discord application ID (discord.com/developers/applications)

## Setup

```bash
git clone https://github.com/Sintaxytb/Medrunner-RPC.git
cd Medrunner-RPC
npm install
cp .env.example .env     # then paste your API key into .env
```

Then, paste the Medrunner API key, and the Discord application ID in .env  In the developer portal under **Rich Presence → Art Assets**, upload a square image named `medrunner` for the large icon.

## Run

```bash
npm start
```

Press Ctrl+C to stop.

## Reliability

- **Circuit breaker:** in stats-only mode, after 3 failed refreshes in a row the script skips the next two, then tries again. The last known stats stay on your profile in the meantime.
- **Graceful shutdown:** on Ctrl+C (`SIGINT`) or `SIGTERM`, the script closes its Discord and WebSocket connections, then exits within 5 seconds even if one of them fails to close. Press Ctrl+C again to exit at once.
- **Discord reconnection:** if Discord closes or restarts, the script keeps running and your presence comes back once Discord is open again (it checks every 5 to 60 seconds).
- **Live updates reconnection:** when the script detects that the WebSocket dropped, it hides your duty status and class so that an old status doesn't linger. A connection that dies silently can take about 30 seconds to detect. Your live status returns once the connection is back and your profile has been fetched again.

Startup is not covered: Discord must be open and the Medrunner API reachable when you launch the script, otherwise it exits with an error.

## Tests

```bash
npm test
```

This uses Node's built-in test runner (`node --test`), which picks up the files in `test/`. The tests cover the circuit breaker, the shutdown (`reliability.js`) and reconnection (`connections.js`), not the presence display itself. No API key or Discord app is needed.

## Configuration

Copy `.env.example` to `.env`. All settings are in that file:

| Variable | Default | Notes |
|---|---|---|
| `MEDRUNNER_API_KEY` | required | Keep it secret; it's a permanent refresh token |
| `DISCORD_CLIENT_ID` | required | Your Discord application ID |
| `SHOW_STATS` | `true` | Lifetime rescues and success rate |
| `SHOW_DUTY_STATUS` | `false` | **Live.** Broadcasts when you're on duty |
| `SHOW_CLASS` | `false` | **Live.** Broadcasts your current class |
| `SHOW_TIMER` | `false` | Shows how long the script has been running |
| `STATS_REFRESH_MINUTES` | `30` | Minimum 5. Ignored in live mode |
| `LARGE_IMAGE_KEY` | `medrunner` | Art asset name in your Discord app |
| `BUTTON1_*` / `BUTTON2_*` | see `.env.example` | Label max 32 characters, https URLs only |

## Privacy

Discord activity is visible on **every server you share with other people**, not just the Medrunner one. Think before enabling anything live:

- `SHOW_DUTY_STATUS` tells anyone watching your profile when you're out on a rescue.
- `SHOW_CLASS` tells them what role you're playing and could be used to target specific roles.
- Together over time, live data reveals your activity patterns.
- `SHOW_TIMER` hints at when you're online.

  ## About the `privacy-defaults` branch

This branch addresses feedback from Medrunner staff and is intended to replace the behavior on `main` once reviewed.

**Problem:** the earlier version showed live duty status ("on a rescue operation, currently on-grid"), the active class (Medic, Security, Pilot, Dispatch...) and an elapsed timer on the user's Discord profile, visible on every server they share. That could reveal when someone is out on a rescue, what role they play, and their activity patterns over time.

**Changes:**
- Stats-only by default (lifetime rescues and success rate, refreshed every 30 minutes, no WebSocket)
- Live duty status, class and timer are opt-in flags, off by default
- The "Staff" role fallback is removed
- All settings moved to `.env`, and `DISCORD_CLIENT_ID` is no longer hard-coded
- Input limits enforced, and refresh errors are caught instead of crashing
- Repeated refresh failures pause API calls, and Ctrl+C closes connections cleanly (see [Reliability](#reliability))
- Dropped Discord and WebSocket connections are restored, and live status is hidden in the meantime
- Automated tests, run with `npm test`

**Upgrading from `main`:** set `DISCORD_CLIENT_ID` in `.env`. Without any `SHOW_*` flags you'll get the stats-only presence.


## Troubleshooting

- **Nothing shows in Discord:** check Settings → Activity Privacy, make sure you're not Invisible, and run the script on the machine where the Discord desktop app is open.
- **You can't see your own buttons:** Discord hides them from you; check from another account.
- **`INVALID_PAYLOAD`:** a text field is too long (labels 32, details/state 128 characters).
- **Image shows a "?":** the art asset name doesn't match `largeImageKey`, or it hasn't propagated yet.
- **`Could not connect` / `ENOENT ... discord-ipc-0`:** Discord isn't running on this machine, or you're on a headless server. Run the script on your desktop.
- **"Missing MEDRUNNER_API_KEY or DISCORD_CLIENT_ID":** fill in both in `.env`.
- **"Too many failures in a row, skipping the next two refreshes":** the Medrunner API failed 3 times in a row. The script tries again by itself; if it keeps happening, check your connection and API key.
- **"Shutdown timed out, exiting anyway":** a connection didn't close within 5 seconds. The script exits anyway, so there's nothing to do.

## License

This project is covered under the MIT license.

## Contributing

Issues and PRs are welcome. Please use [Gitmoji](https://gitmoji.dev/) in commit messages, run `npm test` before opening a PR, and add an entry to [CHANGELOG.md](CHANGELOG.md).
