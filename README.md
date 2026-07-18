# BITA Security+ Discord Quiz Bot

Black IT Academy’s Discord bot for **CompTIA Security+ (SY0-701)** practice. Members quiz, duel, climb weekly leaderboards, and find study buddies — with **zero setup** on their side. BITA hosts the bot and holds the Discord token.

## What members get

| Command | Purpose |
|---------|---------|
| `/secplus start` | 5 or 10 practice questions (mixed or by domain) |
| `/secplus duel @user` | Same question set head-to-head |
| `/secplus stats` | Per-domain scoreboard + streak |
| `/secplus leaderboard` | Weekly or all-time standings |
| `/secplus studybuddy` | Pair with another Sec+ learner |
| `/secplus weakspots` | Weakest domain + what to review |

Milestone roles (create in Discord; bot assigns when earned):

- **Sec+ Starter** — 10+ questions answered  
- **Sec+ Grinder** — 7-day streak  
- **Sec+ Domain Ace** — ≥80% in a domain with ≥10 attempts  

## Prerequisites

- Node.js 18+
- A Discord application + bot ([Developer Portal](https://discord.com/developers/applications))
- Permission to invite the bot to a **test server** first, then BITA

## Quick start (local)

1. **Create the Discord app** → Bot → copy token. Copy **Application ID** (Client ID).

2. **Invite the bot** (scopes `bot` + `applications.commands`) with permissions:
   - Send Messages, Embed Links, Use Application Commands  
   - Manage Roles, Create Public Threads  
   - Server Members Intent optional (enable in Portal if you use role assignment heavily)

3. Create roles named exactly (or override via env):
   - `Sec+ Starter`, `Sec+ Grinder`, `Sec+ Domain Ace`  
   Place the **bot’s role above** these roles.

4. Create channels `#secplus-quiz` and `#secplus-study` (and `#wins` if you use it).

5. Install and configure:

```bash
cp .env.example .env
# Edit .env: DISCORD_TOKEN, DISCORD_CLIENT_ID, GUILD_ID (test server)

npm install
npm run register   # registers /secplus slash commands to your guild
npm start
```

6. In Discord, run `/secplus start` in your test server.

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DISCORD_TOKEN` | Yes | Bot token (BITA only — never share with members) |
| `DISCORD_CLIENT_ID` | Yes | Application ID |
| `GUILD_ID` | Recommended | Server ID for instant command registration |
| `STUDY_CHANNEL` | No | Default `#secplus-study` |
| `WINS_CHANNEL` | No | Default `#wins` |
| `ROLE_STARTER` / `ROLE_GRINDER` / `ROLE_DOMAIN_ACE` | No | Override role names |
| `DATABASE_PATH` | No | JSON store path (default `data/store.json`) |

## Deploy on Railway (always-on)

1. Push this repo to GitHub.  
2. Create a Railway project → Deploy from GitHub.  
3. Set the same env vars as `.env`.  
4. Start command: `npm start` (Railway runs `npm install` automatically).  
5. After first deploy, either:
   - Run `npm run register` once locally against production credentials, **or**
   - Add a one-off Railway run / release command that executes `node src/register-commands.js`.

The bot process must stay running; Railway (or Fly/VPS) keeps it online when your laptop is closed.

## Soft-launch checklist (BITA)

- [ ] Bot tested on a private server  
- [ ] Invited to BITA Discord  
- [ ] Channels `#secplus-quiz`, `#secplus-study` exist; pin: “Use `/secplus start` to practice”  
- [ ] Milestone roles created; bot role ranked above them  
- [ ] Slash commands visible (`/secplus`)  
- [ ] Announce in community: practice → duel a friend → share a win in `#wins`  
- [ ] Optional: weekly “Sec+ Sunday” reminder to run a 5-question session  

## Question bank

- `data/questions.json` — **96** original educational items across SY0-701 domains (weighted toward Operations & Threats at runtime).  
- Scores and streaks persist in `data/store.json` (created automatically; not committed).  
- Unofficial study aid — not CompTIA exam content. Members should still use official objectives and ethical study materials.

## Project layout

```
bita-secplus-bot/
  src/
    index.js              # bot entry
    register-commands.js  # slash command registration
    db.js                 # JSON persistence (scores, duels, queue)
    roles.js              # milestones + weakspots
    commands/secplus.js   # /secplus subcommands
    quiz/                 # domains, bank loader, sessions, tips
  data/questions.json
  package.json
  .env.example
```

## Support

Built for [Black IT Academy](https://blackitacademy.org/) — free community learning for the Black diaspora in tech.
