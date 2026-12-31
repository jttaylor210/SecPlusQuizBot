# BITA v1 community launch

Replace test-server setup with the real Black IT Academy Discord and collect UAT feedback.

Repo: https://github.com/jttaylor210/SecPlusQuizBot  
Branch: `cursor/secplus-discord-quiz-bot`

## Done already

- [x] Local `npm` run
- [x] Smoke tests on private test Discord

## 1. Brand the Discord application

In [Developer Portal](https://discord.com/developers/applications) → your app:

| Field | Suggested value |
|-------|-----------------|
| Application / Bot name | `BITA Sec+ Quiz` |
| Description | Free Security+ (SY0-701) practice for Black IT Academy — `/secplus start` |
| Icon | BITA logo |

Also enable **Server Members Intent** (Bot → Privileged Gateway Intents).

Or run (sets username via API if rate limits allow):

```bash
npm run launch
```

## 2. Replace test env with BITA values

Edit **`.env` only** (never commit):

```bash
GUILD_ID=<BITA_SERVER_ID>          # right-click BITA server → Copy Server ID
STUDY_CHANNEL="#secplus-study"
WINS_CHANNEL="#wins"
# DISCORD_TOKEN / DISCORD_CLIENT_ID stay the same bot unless you created a new app
```

Copy the same variables into **Railway** → Project → Variables.

## 3–5. Register, invite, channels, roles, pin

```bash
npm run launch
```

This will:

1. Register `/secplus` on `GUILD_ID`
2. Print an **invite URL** (open it if the bot is not in BITA yet)
3. Create roles: `Sec+ Starter`, `Sec+ Grinder`, `Sec+ Domain Ace`
4. Create `#secplus-quiz`, `#secplus-study`, `#wins`
5. Post + pin v1 UAT instructions in `#secplus-quiz`

Then in Server Settings → Roles: keep the **bot role above** the three Sec+ roles.

## 6. Deploy always-on (Railway)

1. [railway.app](https://railway.app) → New Project → Deploy from GitHub `jttaylor210/SecPlusQuizBot`
2. Select branch `cursor/secplus-discord-quiz-bot` (or `main` after merge)
3. Add env vars matching `.env` (BITA `GUILD_ID`)
4. Start command: `npm start` (see `railway.json`)
5. Confirm bot is **Online** in BITA
6. **Stop** local `npm start` so only one instance runs

## 7. Trusted UAT checklist (2–3 members)

In `#secplus-quiz`:

- [ ] `/secplus start` — 5 mixed; buttons + explanations work
- [ ] `/secplus start` — domain + 10 questions
- [ ] `/secplus stats` and `/secplus weakspots`
- [ ] `/secplus duel @member` — accept, both finish, winner posts
- [ ] `/secplus studybuddy` — match + thread
- [ ] `/secplus leaderboard` scope: week
- [ ] After 10 answers, `Sec+ Starter` role appears
- [ ] Members never need tokens

## 8. Community announce (copy/paste)

Post in announcements / cyber / general:

```
**Sec+ practice bot is live (v1)**
Jump into #secplus-quiz and run `/secplus start`.
Challenge someone: `/secplus duel` · Study together: `/secplus studybuddy`
This is a BITA community tool — tell us what to improve this week in #secplus-study.
```

### Feedback prompts (pin or thread in #secplus-study)

```
Sec+ bot v1 feedback (this week):
1. Any wrong / confusing questions?
2. Did duel / studybuddy feel useful?
3. Too much noise in channels?
4. What topic should we add next for job-ready Sec+?
```

Collect for ~7 days. Track weekly unique quizzers, duels, studybuddy matches, wins posts.

## Quick commands

```bash
npm install
npm run register   # slash commands only
npm run launch     # full BITA guild prep
npm start          # run bot (prefer Railway for community)
```
