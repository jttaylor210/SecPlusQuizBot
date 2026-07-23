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
| `/secplus feedback` | Opens feedback form (also appears as a button after each quiz) |
| `/secplus feedback-list` | Staff: list feedback |
| `/secplus feedback-status` | Staff: mark feedback triaged/done |
| `/secplus admin-stats` | Staff: usage totals + weekly unique practicers |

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

## Community launch (v1 → real BITA Discord)

Full playbook with announce/feedback copy: **[docs/COMMUNITY_LAUNCH.md](docs/COMMUNITY_LAUNCH.md)**

```bash
# 1. Set GUILD_ID to BITA server ID in .env (not the test server)
# 2. Prep guild: register /secplus, channels, roles, pin
npm run launch

# 3. Deploy on Railway with the same env vars, then stop local npm start
# 4. Trusted UAT → soft announce (copy in COMMUNITY_LAUNCH.md)
```  

## Question bank

- `data/questions.json` — **110** scenario-style SY0-701 practice items (exam-weighted at runtime).  
- `data/objectives.json` — numbered SY0-701 objectives mapped from CompTIA’s public outline (titles + short topic hints).  
- Each question has `objectiveId` (e.g. `4.8`) aligned to that outline.  
- Choices are **shuffled at quiz time** so the correct letter is not predictable.  
- Scores and streaks persist in `data/store.json` (created automatically; not committed).  
- Unofficial study aid — not CompTIA exam content. Always verify against the [official SY0-701 objectives PDF](https://assets.ctfassets.net/82ripq7fjls2/6TYWUym0Nudqa8nGEnegjG/0f9b974d3b1837fe85ab8e6553f4d623/CompTIA-Security-Plus-SY0-701-Exam-Objectives.pdf).

```bash
npm run check-bank   # letter bias + valid objectiveId
npm run coverage     # writes docs/OBJECTIVE_COVERAGE.md (gaps for mentors)
```

**Mentor workflow:** open [docs/OBJECTIVE_COVERAGE.md](docs/OBJECTIVE_COVERAGE.md) → pick a thin/uncovered ID → add a scenario question with matching `objectiveId` → re-run `coverage` / `check-bank`.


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
  data/objectives.json
  docs/OBJECTIVE_COVERAGE.md
  package.json
  .env.example
```

## Support

Built for [Black IT Academy](https://blackitacademy.org/) — free community learning for the Black diaspora in tech.
