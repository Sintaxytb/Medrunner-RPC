# Discord Rich Presence, Medrunner

> [!NOTE]
> **Alpha:** this project is in an early stage. Expect rough edges and breaking changes, and the Medrunner API may change without notice. Bug reports and feedback are welcome via [issues](https://github.com/Sintaxytb/Medrunner-RPC/issues).
> Please use [Gitmoji](https://gitmoji.dev/) when doing a commit.

Discord Rich Presence for [Medrunner](https://www.medrunner.space) staff members. It reads your profile through the official [Medrunner API](https://medrunner.dev) and shows it on your Discord profile, updating live.

> Unofficial community project, not affiliated with or endorsed by Medrunner Services or Discord.

## What it shows

- **Status:** on a rescue operation, standing by, or off duty
- **Class:** your active class (Medic, Security, Pilot, Dispatch...)
- **Stats:** completed rescues and success rate
- **Buttons:** links to Medrunner and the API docs

Updates arrive in real time through the API's WebSocket (`PersonUpdate` event), so there's no polling.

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
cp env.example .env     # then paste your API key into .env with nano .env or the preffered editor of choice.
```

Then, paste the Medrunner API key, and the Discord application ID in .env  In the developer portal under **Rich Presence → Art Assets**, upload a square image named `medrunner` for the large icon.

## Run

```bash
npm start
```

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

## Privacy

Discord activity is visible on **every server you share with other people**, not just the Medrunner one. Think before enabling anything live:

- `SHOW_DUTY_STATUS` tells anyone watching your profile when you're out on a rescue.
- `SHOW_CLASS` tells them what role you're playing and could be used to target specific roles.
- Together over time, live data reveals your activity patterns.
- `SHOW_TIMER` hints at when you're online.


> [!WARNING]
> **Built with AI assistance (Claude).** Review the code before running it, especially anything that touches your API key.

> [!IMPORTANT]
> **Do NOT trust random projects that you don't understand, it could be malware !**

## Troubleshooting

- **Nothing shows in Discord:** check Settings → Activity Privacy, make sure you're not Invisible, and run the script on the machine where the Discord desktop app is open.
- **You can't see your own buttons:** Discord hides them from you; check from another account.
- **`INVALID_PAYLOAD`:** a text field is too long (labels 32, details/state 128 characters).
- **Image shows a "?":** the art asset name doesn't match `largeImageKey`, or it hasn't propagated yet.
- **Tested on:** Linux Mint, and Arch linux (should work everywhere, very basic script)
- **"Missing MEDRUNNER_API_KEY or DISCORD_CLIENT_ID":** fill in both in `.env`.

## License

This project is covered under the MIT license.

