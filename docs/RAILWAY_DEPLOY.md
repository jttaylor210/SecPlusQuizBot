# Railway deploy (always-on for BITA)

The community bot must stay online without your laptop.

## Steps

1. Go to https://railway.app and sign in (GitHub).
2. **New Project** → **Deploy from GitHub repo** → `jttaylor210/SecPlusQuizBot`.
3. Select branch `cursor/secplus-discord-quiz-bot` (or `main` after you merge).
4. Open **Variables** and add (same as local `.env`, never commit these):

| Variable | Value |
|----------|--------|
| `DISCORD_TOKEN` | Bot token from Developer Portal |
| `DISCORD_CLIENT_ID` | Application ID |
| `GUILD_ID` | BITA server ID |
| `STUDY_CHANNEL` | `#secplus-study` |
| `WINS_CHANNEL` | `#wins` |
| `BOT_USERNAME` | `BITA Sec+ Quiz` |
| `ROLE_STARTER` | `Sec+ Starter` |
| `ROLE_GRINDER` | `Sec+ Grinder` |
| `ROLE_DOMAIN_ACE` | `Sec+ Domain Ace` |

5. Settings → Deploy → Start Command: `npm start` (already in `railway.json`).
6. Wait for deploy success. In BITA member list, bot should show **Online**.
7. Stop any local `npm start` / `npm run dev` so only Railway runs the bot.

## After deploy

```bash
# From your laptop (uses .env) — safe to re-run anytime
npm run launch
```

Then do trusted UAT and the soft announce from [ANNOUNCE_AND_FEEDBACK.md](ANNOUNCE_AND_FEEDBACK.md) / [COMMUNITY_LAUNCH.md](COMMUNITY_LAUNCH.md).
