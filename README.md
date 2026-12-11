# Discord Rich Presence, Medrunner

> [!NOTE]
> **Alpha:** this project is in an early stage. Expect rough edges and breaking changes, and the Medrunner API may change without notice. Bug reports and feedback are welcome via [issues](https://github.com/Sintaxytb/Medrunner-RPC/issues).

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
nano presence.js        # then paste the App ID from the bot (discord developpers portal)
```

Edit `presence.js` and set `CLIENT_ID` to your Discord application ID. In the developer portal under **Rich Presence → Art Assets**, upload a square image named `medrunner` for the large icon.

## Run

```bash
npm start
```

## Configuration

| Setting | Where | Notes |
|---|---|---|
| `MEDRUNNER_API_KEY` | `.env` | Keep it secret; it's a permanent refresh token |
| `CLIENT_ID` | `presence.js` | Your Discord application ID |
| Button labels | `presence.js` | Max 32 characters each, max 2 buttons, https URLs only |

## Privacy

Only your own aggregate status is displayed. No client names, locations or mission details are ever shown. Your API key is never logged or sent anywhere except the Medrunner API.

> [!WARNING]
> **Built with AI assistance (Claude).** Review the code before running it, especially anything that touches your API key.

> [!IMPORTANT]
> **Do NOT trust random projects that you don't understand, could be malware !**

## Troubleshooting

- **Nothing shows in Discord:** check Settings → Activity Privacy, make sure you're not Invisible, and run the script on the machine where the Discord desktop app is open.
- **You can't see your own buttons:** Discord hides them from you; check from another account.
- **`INVALID_PAYLOAD`:** a text field is too long (labels 32, details/state 128 characters).
- **Image shows a "?":** the art asset name doesn't match `largeImageKey`, or it hasn't propagated yet.
- **Tested on:** Linux Mint, and Arch linux (should work everywhere, very basic script)

## License

This project is covered under the MIT license.
