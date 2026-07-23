# Ready-to-post messages (BITA v1)

## Community announce

```
**BITA Sec+ Quiz — soft launch (v1)**

We're testing a free Security+ practice bot built for this community.

Try it in #secplus-quiz:
• `/secplus start` — 5 quick questions
• `/secplus duel @friend` — head-to-head
• `/secplus studybuddy` — find a study partner

When you finish a quiz, tap **Send feedback** (opens a short form — no command typing).
Or anytime: `/secplus feedback`

No signup. No tokens. Just practice + tell us what to fix.
```

## Feedback thread (#secplus-study)

```
Sec+ bot v1 feedback (this week):
Prefer the in-bot form: finish a quiz → **Send feedback**, or `/secplus feedback`.
Also discuss here:
1. Any wrong / confusing questions?
2. Did duel / studybuddy feel useful?
3. Too much noise in channels?
4. What topic should we add next for job-ready Sec+?
```

## Staff triage

- Create private `#secplus-feedback` (bot posts each submission)
- Set `FEEDBACK_CHANNEL=#secplus-feedback` in `.env`
- `/secplus feedback-list` / `/secplus feedback-status` / `/secplus admin-stats` (Manage Server or `Sec+ Bot Admin`)

## Trusted UAT checklist

- [ ] `/secplus start` (5 mixed)
- [ ] `/secplus start` (domain + 10)
- [ ] `/secplus stats` + `/secplus weakspots`
- [ ] `/secplus duel`
- [ ] `/secplus studybuddy`
- [ ] `/secplus leaderboard` week
- [ ] Session end shows **Send feedback** → modal works
- [ ] `/secplus feedback` opens the same form
- [ ] `Sec+ Starter` role after 10 answers
- [ ] Members never need tokens
