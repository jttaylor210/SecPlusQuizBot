#!/usr/bin/env node
/**
 * BITA v1 community launch helper
 * - Validates env
 * - Updates bot username for community branding
 * - Prints OAuth invite URL
 * - Registers /secplus for GUILD_ID
 * - Ensures #secplus-quiz, #secplus-study channels + milestone roles
 *
 * Usage: node scripts/community-launch.js
 * Requires .env with DISCORD_TOKEN, DISCORD_CLIENT_ID, GUILD_ID
 */
require('dotenv').config();

const {
  Client,
  GatewayIntentBits,
  ChannelType,
  PermissionFlagsBits,
  REST,
  Routes,
} = require('discord.js');
const { data } = require('../src/commands/secplus');

const TOKEN = process.env.DISCORD_TOKEN;
const CLIENT_ID = process.env.DISCORD_CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID;
const STUDY = (process.env.STUDY_CHANNEL || '#secplus-study').replace(/^#/, '');
const WINS = (process.env.WINS_CHANNEL || '#wins').replace(/^#/, '');
const ROLE_STARTER = process.env.ROLE_STARTER || 'Sec+ Starter';
const ROLE_GRINDER = process.env.ROLE_GRINDER || 'Sec+ Grinder';
const ROLE_DOMAIN_ACE = process.env.ROLE_DOMAIN_ACE || 'Sec+ Domain Ace';
const BOT_USERNAME = process.env.BOT_USERNAME || 'BITA Sec+ Quiz';

function fail(msg) {
  console.error(`ERROR: ${msg}`);
  process.exit(1);
}

if (!TOKEN) fail('DISCORD_TOKEN missing in .env');
if (!CLIENT_ID) fail('DISCORD_CLIENT_ID missing in .env');
if (!GUILD_ID) fail('GUILD_ID missing in .env — set this to the BITA server ID');

const PERMS =
  PermissionFlagsBits.SendMessages |
  PermissionFlagsBits.EmbedLinks |
  PermissionFlagsBits.UseApplicationCommands |
  PermissionFlagsBits.ManageRoles |
  PermissionFlagsBits.CreatePublicThreads |
  PermissionFlagsBits.ReadMessageHistory |
  PermissionFlagsBits.ViewChannel;

const inviteUrl = `https://discord.com/api/oauth2/authorize?client_id=${CLIENT_ID}&permissions=${PERMS}&scope=bot%20applications.commands`;

async function registerCommands() {
  const rest = new REST({ version: '10' }).setToken(TOKEN);
  console.log(`Registering /secplus on guild ${GUILD_ID}...`);
  await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), {
    body: [data.toJSON()],
  });
  console.log('Slash commands registered.');
}

async function brandBot(client) {
  try {
    if (client.user.username !== BOT_USERNAME) {
      await client.user.setUsername(BOT_USERNAME);
      console.log(`Bot username set to: ${BOT_USERNAME}`);
    } else {
      console.log(`Bot username already: ${BOT_USERNAME}`);
    }
  } catch (err) {
    console.warn(
      `Could not set username (Discord rate-limits renames): ${err.message}`
    );
    console.warn('Set name/icon/description manually in the Developer Portal.');
  }
  try {
    await client.user.setActivity('Sec+ v1 | /secplus start', { type: 3 });
  } catch {
    /* ignore */
  }
}

async function ensureRole(guild, name) {
  let role = guild.roles.cache.find((r) => r.name === name);
  if (role) {
    console.log(`Role exists: ${name}`);
    return role;
  }
  role = await guild.roles.create({
    name,
    reason: 'BITA Sec+ Quiz v1 community launch',
    mentionable: false,
  });
  console.log(`Created role: ${name}`);
  return role;
}

async function ensureTextChannel(guild, name, topic) {
  let ch = guild.channels.cache.find(
    (c) => c.type === ChannelType.GuildText && c.name === name
  );
  if (ch) {
    console.log(`Channel exists: #${name}`);
    return ch;
  }
  ch = await guild.channels.create({
    name,
    type: ChannelType.GuildText,
    topic,
    reason: 'BITA Sec+ Quiz v1 community launch',
  });
  console.log(`Created channel: #${name}`);
  return ch;
}

function pinContent() {
  return [
    '**BITA Sec+ Quiz Bot (v1 UAT)**',
    'Practice Security+ with `/secplus start` — no signup, no tokens.',
    'Try a duel: `/secplus duel @friend` · Find a partner: `/secplus studybuddy`',
    `Feedback: reply here or post in #${STUDY} (what worked / what broke / what you want next).`,
    '',
    '_Unofficial SY0-701 study aid — verify against CompTIA objectives._',
  ].join('\n');
}

async function main() {
  console.log('--- BITA v1 community launch ---');
  console.log(`Client ID: ${CLIENT_ID}`);
  console.log(`Guild ID:  ${GUILD_ID}`);
  console.log(`Invite URL (open this if Missing Access / bot not in BITA):\n${inviteUrl}\n`);

  const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
  });

  await client.login(TOKEN);
  await new Promise((resolve) => client.once('ready', resolve));
  console.log(`Logged in as ${client.user.tag}`);

  await brandBot(client);

  const guilds = [...client.guilds.cache.values()].map((g) => `${g.name} (${g.id})`);
  console.log(`Bot is currently in ${guilds.length} server(s):`);
  for (const line of guilds) console.log(`  - ${line}`);

  const guild = await client.guilds.fetch(GUILD_ID).catch(() => null);
  if (!guild) {
    console.error('\nBOT NOT IN TARGET GUILD YET.');
    console.error('1. Open the Invite URL above while logged into Discord as a BITA admin.');
    console.error('2. Select the Black IT Academy server and authorize.');
    console.error('3. Re-run: npm run launch');
    console.error('\nWrote invite URL also to docs/INVITE_URL.txt');
    const fs = require('fs');
    const path = require('path');
    fs.writeFileSync(
      path.join(__dirname, '..', 'docs', 'INVITE_URL.txt'),
      `${inviteUrl}\n`
    );
    client.destroy();
    process.exit(2);
  }

  await guild.fetch();
  console.log(`\nTarget server: ${guild.name}`);

  try {
    await registerCommands();
  } catch (err) {
    console.error(`Command registration failed: ${err.message}`);
    console.error('Ensure the bot was invited with the applications.commands scope (use the Invite URL).');
    client.destroy();
    process.exit(3);
  }

  await ensureRole(guild, ROLE_STARTER);
  await ensureRole(guild, ROLE_GRINDER);
  await ensureRole(guild, ROLE_DOMAIN_ACE);

  const me = await guild.members.fetchMe();
  const botRole = me.roles.highest;
  console.log(
    `Bot highest role: ${botRole.name} (position ${botRole.position}). ` +
      'In Server Settings → Roles, keep this ABOVE Sec+ Starter / Grinder / Domain Ace.'
  );

  const quiz = await ensureTextChannel(
    guild,
    'secplus-quiz',
    'BITA Security+ practice — use /secplus start here'
  );
  await ensureTextChannel(
    guild,
    STUDY,
    'Discuss Sec+ misses, ask questions, share study tips'
  );
  try {
    await ensureTextChannel(guild, WINS || 'wins', 'Share Sec+ quiz wins and streaks');
  } catch (err) {
    console.warn(`Could not ensure #${WINS || 'wins'}: ${err.message}`);
  }

  try {
    const messages = await quiz.messages.fetch({ limit: 20 });
    const already = messages.find(
      (m) => m.author.id === client.user.id && m.content.includes('v1 UAT')
    );
    if (already) {
      console.log('Launch instructions already posted in #secplus-quiz');
      if (!already.pinned) {
        await already.pin().catch(() => {});
      }
    } else {
      const msg = await quiz.send({ content: pinContent() });
      await msg.pin().catch((err) => {
        console.warn(`Posted launch message but could not pin: ${err.message}`);
      });
      console.log('Posted + pinned launch instructions in #secplus-quiz');
    }
  } catch (err) {
    console.warn(`Could not post/pin in #secplus-quiz: ${err.message}`);
  }

  const fs = require('fs');
  const path = require('path');
  const announcePath = path.join(__dirname, '..', 'docs', 'ANNOUNCE_AND_FEEDBACK.md');
  fs.writeFileSync(
    announcePath,
    [
      '# Ready-to-post messages',
      '',
      '## Community announce',
      '',
      '```',
      '**Sec+ practice bot is live (v1)**',
      'Jump into #secplus-quiz and run `/secplus start`.',
      'Challenge someone: `/secplus duel` · Study together: `/secplus studybuddy`',
      'This is a BITA community tool — tell us what to improve this week in #secplus-study.',
      '```',
      '',
      '## Feedback thread (#secplus-study)',
      '',
      '```',
      'Sec+ bot v1 feedback (this week):',
      '1. Any wrong / confusing questions?',
      '2. Did duel / studybuddy feel useful?',
      '3. Too much noise in channels?',
      '4. What topic should we add next for job-ready Sec+?',
      '```',
      '',
      '## Trusted UAT checklist',
      '',
      '- [ ] /secplus start (5 mixed)',
      '- [ ] /secplus start (domain + 10)',
      '- [ ] /secplus stats + weakspots',
      '- [ ] /secplus duel',
      '- [ ] /secplus studybuddy',
      '- [ ] /secplus leaderboard week',
      '- [ ] Sec+ Starter role after 10 answers',
      '',
    ].join('\n')
  );
  console.log(`Wrote ${announcePath}`);

  // Soft-announce + feedback prompt for UAT (idempotent)
  async function postOnce(channelName, marker, content) {
    const ch = guild.channels.cache.find(
      (c) => c.type === ChannelType.GuildText && c.name === channelName
    );
    if (!ch) {
      console.log(`No #${channelName} found — skip auto-post (paste from docs/ANNOUNCE_AND_FEEDBACK.md).`);
      return false;
    }
    const recent = await ch.messages.fetch({ limit: 30 }).catch(() => null);
    if (recent && [...recent.values()].some((m) => m.author.id === client.user.id && m.content.includes(marker))) {
      console.log(`Already posted in #${channelName} (${marker})`);
      return true;
    }
    await ch.send({ content });
    console.log(`Posted in #${channelName}`);
    return true;
  }

  await postOnce(
    STUDY,
    'Sec+ bot v1 feedback',
    [
      '**Sec+ bot v1 feedback (this week):**',
      '1. Any wrong / confusing questions?',
      '2. Did duel / studybuddy feel useful?',
      '3. Too much noise in channels?',
      '4. What topic should we add next for job-ready Sec+?',
      '',
      '_Reply in thread or below — BITA admins are watching this UAT._',
    ].join('\n')
  );

  const announceChannels = ['announcements', 'announcement', 'cybersecurity', 'cyber', 'general'];
  let announced = false;
  for (const name of announceChannels) {
    const ok = await postOnce(
      name,
      'Sec+ practice bot is live (v1)',
      [
        '**Sec+ practice bot is live (v1)**',
        'Jump into #secplus-quiz and run `/secplus start`.',
        'Challenge someone: `/secplus duel` · Study together: `/secplus studybuddy`',
        `This is a BITA community tool — tell us what to improve this week in #${STUDY}.`,
      ].join('\n')
    );
    if (ok) {
      announced = true;
      break;
    }
  }
  if (!announced) {
    console.log('Could not auto soft-announce — paste community announce from docs/ANNOUNCE_AND_FEEDBACK.md');
  }

  console.log('\n--- Launch prep complete ---');
  console.log('Next: Deploy Railway (always-on), stop local bot, invite 2–3 trusted members for UAT.');
  console.log('UAT checklist: docs/ANNOUNCE_AND_FEEDBACK.md');

  client.destroy();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
