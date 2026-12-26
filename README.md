# JoaoVictor AI Bot 🤖⛏️

Autonomous Minecraft **Bedrock** AI bot — 100% open source (MIT).
Bot autônomo de Minecraft **Bedrock** — 100% código aberto (MIT).

Built with [PrismarineJS bedrock-protocol](https://github.com/PrismarineJS/bedrock-protocol)
(supports Bedrock 1.21.x and 1.26.x protocol versions, per the library README).
Node.js + JavaScript, optimized for Termux on Samsung Galaxy A05s (low CPU:
AI tick 500 ms, movement tick 100 ms, no background processes).

> ⚠️ **Honest status / Status honesto:** unit tests pass locally, but this bot
> has **NOT been tested against a real Bedrock server yet**. Connection, chat
> commands, entity tracking and movement use the documented bedrock-protocol
> API (`createClient`, `join`/`spawn`/`text` events, `queue('text', …)`).
> Block breaking/placing and crafting need version-specific packets
> (`player_auth_input` block actions, `item_stack_request` with server recipe
> ids) plus decoded chunk/world data, which bedrock-protocol alone does not
> provide — so `!mine`, `!build` and crafting currently produce real plans
> (blueprint, mine steps, next-craft decision) and gather walks to dropped
> items, but block actions are **experimental and untested**. See Limitations.

## Features

- Join a supported Bedrock server (online Microsoft/Xbox auth via library
  device-code flow, or offline mode **only** where the server allows it)
- Autonomous brain with priorities: escape danger → low health → command →
  find food → gather building materials → build shelter → tools → return to
  player → explore (`ai.js`, unit-tested)
- Follow / come / explore / defend / stop, threat detection + fleeing
- Entity + dropped-item tracking, inventory tracking, task memory
- Chat commands: `!follow !stop !explore !gather !mine !build !defend !come !status !help`
  (only from `ownerNames` if configured)
- Reconnect (optional), stuck detection with detours

## Install — Termux (Android, Galaxy A05s)

```bash
pkg update && pkg upgrade
pkg install nodejs-lts git unzip
# copy JoaoVictor-AI-Bot.zip to the phone, then:
unzip JoaoVictor-AI-Bot.zip
cd JoaoVictor-AI-Bot
npm install
npm test        # unit tests (no server needed)
```

## Configure / Configurar

Edit `config.json` (see `config.example.json`):

```json
{
  "host": "127.0.0.1",
  "port": 19132,
  "username": "JoaoVictorBot",
  "offline": true,
  "version": "",
  "allowConnect": false,
  "ownerNames": ["JoaoVictor128730"]
}
```

- `allowConnect` must be set to `true` by you — the bot never connects by
  accident. Only connect to servers **you own or have permission** to use a
  bot on. Never bypass authentication or anti-cheat.
- `offline: true` only works on servers configured for offline auth.
  For online servers set `"offline": false` and sign in with your own
  legitimate Microsoft/Xbox account when the library shows a device code.
- **Never** put passwords/tokens in config or code.
- `version`: leave `""` to auto-match the server, or set e.g. `"1.21.50"`.
- `movementMode`: `"auto"` (player_auth_input, fallback move_player),
  `"auth"`, `"move_player"`, or `"none"`.

Run: `npm start` — then in game chat type `!help`, `!follow`, `!status`…

## Project structure

`index.js` (connection, packets, commands) · `ai.js` (brain/priorities) ·
`navigation.js` (steering, stuck detours) · `movement.js` (auth-input /
move_player packets) · `mining.js` · `gathering.js` · `inventory.js` ·
`crafting.js` · `building.js` (5×5 house blueprint) · `survival.js`
(hostiles, flee) · `combat.js` · `memory.js` · `config.js`/`config.json` ·
`tests/bot.test.js` · `LICENSE` (MIT)

## Limitations (technical, honest)

1. **No voxel world:** bedrock-protocol parses packets; it does not decode
   chunks into blocks. Without a world provider there is no block-aware A*
   pathfinding, tree/stone finding, or reliable block breaking/placing.
   Navigation is straight-line steering + stuck detours.
2. **Movement packets are version-sensitive:** `player_auth_input` field
   shapes change between protocol versions; servers with authoritative
   movement may correct/reject predicted positions. Try `movementMode`
   options and report your server version.
3. **Crafting** needs `item_stack_request` + recipe ids from `crafting_data`.
4. **Realms / featured servers** may block bots; use your own BDS/LAN server.
5. Physics (gravity, collision, swimming) is approximated — expect the bot
   to get stuck sometimes; `!stop` / `!come` recover it.

Next steps to make it fully autonomous: add a chunk decoder/world provider,
implement block actions inside `player_auth_input`, and `item_stack_request`
crafting, testing each against a local Bedrock Dedicated Server.

## Troubleshooting

| Problem | Fix |
|---|---|
| `allowConnect=false` | Set it `true` in config.json (your server / permission only) |
| `Missing dependency` | Run `npm install` (needs internet once) |
| Connection timeout | Check host/port (default UDP 19132), server online, same Wi-Fi for LAN |
| Auth error online | `offline:false` + complete Microsoft device-code sign-in; offline only if server allows |
| Kicked: outdated client | Set `version` to your server version; `npm update bedrock-protocol` |
| Bot joins but doesn't move | Try `movementMode: "move_player"`; check console `[movement]` logs |
| Commands ignored | Your in-game name must be in `ownerNames` |
| Termux kills bot | `termux-wake-lock`, keep Termux in foreground, disable battery optimization |

## Testing

`npm test` — 16 unit tests (AI priorities, memory, inventory, config,
navigation, survival, combat, crafting, blueprint). `npm run check` —
syntax-checks every JS file. **Server connection/auth/spawn/movement are
not yet tested** — test on your own local Bedrock server first.

## License

MIT for this project's code. Dependencies keep their own licenses
(bedrock-protocol: MIT). No proprietary game assets included.
