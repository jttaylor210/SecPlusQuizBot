const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require('discord.js');
const { DOMAINS, DOMAIN_KEYS, domainLabel } = require('../quiz/domains');
const {
  createSoloSession,
  createDuelSession,
  startMessagePayload,
  DISCLAIMER,
} = require('../quiz/session');
const { pickSessionQuestions } = require('../quiz/questions');
const {
  getUserStats,
  getLeaderboard,
  getAdminStats,
  enqueueStudyBuddy,
  leaveStudyBuddyQueue,
  createDuel,
  ensureUser,
} = require('../db');
const { weakestDomain, weakspotAdvice } = require('../roles');
const {
  buildFeedbackModal,
  submitFeedback,
  listFeedback,
  setFeedbackStatus,
  isFeedbackAdmin,
} = require('../feedback');

const domainChoices = [
  { name: 'Mixed (exam-weighted)', value: 'mixed' },
  ...DOMAIN_KEYS.map((k) => ({
    name: `${k} ${DOMAINS[k].name}`,
    value: k,
  })),
];

const data = new SlashCommandBuilder()
  .setName('secplus')
  .setDescription('BITA Security+ (SY0-701) practice — quiz, duel, study together')
  .addSubcommand((sub) =>
    sub
      .setName('start')
      .setDescription('Start a short practice session')
      .addStringOption((opt) =>
        opt
          .setName('domain')
          .setDescription('Focus domain or mixed')
          .addChoices(...domainChoices)
          .setRequired(false)
      )
      .addIntegerOption((opt) =>
        opt
          .setName('count')
          .setDescription('Number of questions (default 5)')
          .addChoices(
            { name: '5 questions', value: 5 },
            { name: '10 questions', value: 10 }
          )
          .setRequired(false)
      )
  )
  .addSubcommand((sub) =>
    sub
      .setName('duel')
      .setDescription('Challenge another member to a Sec+ quiz duel')
      .addUserOption((opt) =>
        opt.setName('opponent').setDescription('Who to challenge').setRequired(true)
      )
      .addIntegerOption((opt) =>
        opt
          .setName('count')
          .setDescription('Questions in the duel (default 5)')
          .addChoices(
            { name: '5 questions', value: 5 },
            { name: '10 questions', value: 10 }
          )
          .setRequired(false)
      )
  )
  .addSubcommand((sub) =>
    sub
      .setName('stats')
      .setDescription('View Sec+ practice stats')
      .addUserOption((opt) =>
        opt.setName('user').setDescription('Member to view (default: you)').setRequired(false)
      )
  )
  .addSubcommand((sub) =>
    sub
      .setName('leaderboard')
      .setDescription('See top Sec+ practicers')
      .addStringOption((opt) =>
        opt
          .setName('scope')
          .setDescription('This week or all time')
          .addChoices(
            { name: 'This week', value: 'week' },
            { name: 'All time', value: 'all' }
          )
          .setRequired(false)
      )
  )
  .addSubcommand((sub) =>
    sub
      .setName('studybuddy')
      .setDescription('Get paired with another member studying Security+')
      .addBooleanOption((opt) =>
        opt
          .setName('leave')
          .setDescription('Leave the study buddy queue')
          .setRequired(false)
      )
  )
  .addSubcommand((sub) =>
    sub.setName('weakspots').setDescription('See your weakest domain and what to review')
  )
  .addSubcommand((sub) =>
    sub
      .setName('feedback')
      .setDescription('Send feedback on the Sec+ quiz bot (opens a form)')
  )
  .addSubcommand((sub) =>
    sub
      .setName('feedback-list')
      .setDescription('Staff: list recent feedback items')
      .addStringOption((opt) =>
        opt
          .setName('status')
          .setDescription('Filter by status')
          .addChoices(
            { name: 'New', value: 'new' },
            { name: 'Triaged', value: 'triaged' },
            { name: 'Done', value: 'done' },
            { name: 'All', value: 'all' }
          )
          .setRequired(false)
      )
  )
  .addSubcommand((sub) =>
    sub
      .setName('feedback-status')
      .setDescription('Staff: update a feedback item status')
      .addIntegerOption((opt) =>
        opt.setName('id').setDescription('Feedback ID').setRequired(true)
      )
      .addStringOption((opt) =>
        opt
          .setName('status')
          .setDescription('New status')
          .addChoices(
            { name: 'New', value: 'new' },
            { name: 'Triaged', value: 'triaged' },
            { name: 'Done', value: 'done' }
          )
          .setRequired(true)
      )
  )
  .addSubcommand((sub) =>
    sub
      .setName('admin-stats')
      .setDescription('Staff: usage totals and weekly unique practicers')
  );

async function execute(interaction) {
  const sub = interaction.options.getSubcommand();

  switch (sub) {
    case 'start':
      return handleStart(interaction);
    case 'duel':
      return handleDuel(interaction);
    case 'stats':
      return handleStats(interaction);
    case 'leaderboard':
      return handleLeaderboard(interaction);
    case 'studybuddy':
      return handleStudyBuddy(interaction);
    case 'weakspots':
      return handleWeakspots(interaction);
    case 'feedback':
      return handleFeedbackCommand(interaction);
    case 'feedback-list':
      return handleFeedbackList(interaction);
    case 'feedback-status':
      return handleFeedbackStatus(interaction);
    case 'admin-stats':
      return handleAdminStats(interaction);
    default:
      return interaction.reply({ content: 'Unknown subcommand.', ephemeral: true });
  }
}

async function handleStart(interaction) {
  const domain = interaction.options.getString('domain') || 'mixed';
  const count = interaction.options.getInteger('count') || 5;

  const session = createSoloSession(
    interaction.user.id,
    interaction.user.username,
    count,
    domain
  );

  if (!session) {
    return interaction.reply({
      content: 'No questions available. Check that data/questions.json is loaded.',
      ephemeral: true,
    });
  }

  ensureUser(interaction.user.id, interaction.user.username);

  const payload = startMessagePayload(session);
  payload.content = `Starting **${count}** question${count === 1 ? '' : 's'} (${domain === 'mixed' ? 'exam-weighted mix' : domainLabel(domain)}). Good luck!`;
  return interaction.reply(payload);
}

async function handleDuel(interaction) {
  const opponent = interaction.options.getUser('opponent');
  const count = interaction.options.getInteger('count') || 5;

  if (opponent.bot) {
    return interaction.reply({ content: 'You cannot duel a bot.', ephemeral: true });
  }
  if (opponent.id === interaction.user.id) {
    return interaction.reply({
      content: 'Challenge someone else — or use `/secplus start` for solo practice.',
      ephemeral: true,
    });
  }

  const questions = pickSessionQuestions(count, 'mixed');
  if (questions.length === 0) {
    return interaction.reply({ content: 'No questions available.', ephemeral: true });
  }

  const duelId = createDuel(
    interaction.user.id,
    opponent.id,
    interaction.channelId,
    questions.map((q) => q.id)
  );

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`duelaccept:${duelId}:${interaction.user.id}:${opponent.id}`)
      .setLabel('Accept duel')
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId(`dueldecline:${duelId}`)
      .setLabel('Decline')
      .setStyle(ButtonStyle.Secondary)
  );

  const embed = new EmbedBuilder()
    .setColor(0xff9900)
    .setTitle('⚔️ Sec+ Duel Challenge')
    .setDescription(
      `${interaction.user} challenged ${opponent} to a **${count}-question** Security+ duel!\n\nBoth players get the **same** questions. First to finish waits for the other — then we crown a winner.\n\n${DISCLAIMER}`
    );

  return interaction.reply({
    content: `${opponent}`,
    embeds: [embed],
    components: [row],
  });
}

async function handleStats(interaction) {
  const target = interaction.options.getUser('user') || interaction.user;
  const stats = getUserStats(target.id);

  if (!stats || stats.total_asked === 0) {
    return interaction.reply({
      content: `${target.id === interaction.user.id ? 'You have' : `${target.username} has`} no quiz history yet. Try \`/secplus start\`!`,
      ephemeral: true,
    });
  }

  const pct =
    stats.total_asked > 0
      ? Math.round((stats.total_correct / stats.total_asked) * 100)
      : 0;

  const domainLines =
    stats.domains.length > 0
      ? stats.domains
          .map((d) => {
            const p = d.asked ? Math.round((d.correct / d.asked) * 100) : 0;
            return `**${domainLabel(d.domain)}** — ${d.correct}/${d.asked} (${p}%)`;
          })
          .join('\n')
      : '_No domain breakdown yet_';

  const embed = new EmbedBuilder()
    .setColor(0x1a5f4a)
    .setTitle(`📊 Sec+ stats — ${stats.username || target.username}`)
    .addFields(
      {
        name: 'Overall',
        value: `${stats.total_correct}/${stats.total_asked} correct (${pct}%)`,
        inline: true,
      },
      { name: 'Streak', value: `${stats.streak_days} day(s)`, inline: true },
      { name: 'By domain', value: domainLines }
    )
    .setFooter({ text: DISCLAIMER });

  return interaction.reply({ embeds: [embed], ephemeral: true });
}

async function handleLeaderboard(interaction) {
  const scope = interaction.options.getString('scope') || 'week';
  const rows = getLeaderboard(scope, 10);

  if (rows.length === 0) {
    return interaction.reply({
      content:
        scope === 'week'
          ? 'No scores this week yet — be the first with `/secplus start`!'
          : 'No scores yet — start practicing!',
      ephemeral: true,
    });
  }

  const lines = rows.map((r, i) => {
    const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `**${i + 1}.**`;
    const pct = r.asked ? Math.round((r.correct / r.asked) * 100) : 0;
    return `${medal} <@${r.user_id}> — **${r.correct}** correct (${r.asked} asked, ${pct}%)`;
  });

  const embed = new EmbedBuilder()
    .setColor(0x4493f8)
    .setTitle(scope === 'week' ? '📅 Weekly Sec+ Leaderboard' : '🏆 All-Time Sec+ Leaderboard')
    .setDescription(lines.join('\n'))
    .setFooter({ text: 'Consistency wins — come back tomorrow to keep your streak!' });

  return interaction.reply({ embeds: [embed] });
}

async function handleStudyBuddy(interaction) {
  const leave = interaction.options.getBoolean('leave') || false;

  if (leave) {
    const removed = leaveStudyBuddyQueue(interaction.user.id);
    return interaction.reply({
      content: removed
        ? 'You left the study buddy queue.'
        : 'You were not in the queue.',
      ephemeral: true,
    });
  }

  const result = enqueueStudyBuddy(
    interaction.user.id,
    interaction.user.username,
    interaction.channelId
  );

  if (result.status === 'already_queued') {
    return interaction.reply({
      content:
        'You are already in the queue. Wait for a match, or use `/secplus studybuddy leave:True` to leave.',
      ephemeral: true,
    });
  }

  if (result.status === 'queued') {
    return interaction.reply({
      content:
        'You are in the study buddy queue! When another member runs `/secplus studybuddy`, you will be paired. Meanwhile, try `/secplus start`.',
      ephemeral: true,
    });
  }

  // Matched
  const partner = result.partner;
  const study = process.env.STUDY_CHANNEL || '#secplus-study';

  let threadNote = '';
  try {
    if (interaction.channel && interaction.channel.isTextBased() && interaction.channel.threads) {
      const thread = await interaction.channel.threads.create({
        name: `secplus-${interaction.user.username}-${partner.username}`.slice(0, 90),
        autoArchiveDuration: 1440,
        reason: 'BITA Sec+ study buddy match',
      });
      await thread.send({
        content: `🤝 Study buddies matched: <@${interaction.user.id}> and <@${partner.userId}>!\n\n**Suggested plan:**\n1. Each run \`/secplus start count:5\`\n2. Share one missed question here\n3. Challenge each other with \`/secplus duel\`\n\nDiscuss deeper questions in ${study} too.`,
      });
      threadNote = `\nThread created: ${thread}`;
    }
  } catch {
    threadNote =
      '\n(Could not create a thread here — hop into a text channel and introduce yourselves!)';
  }

  await interaction.reply({
    content: `🤝 Matched with <@${partner.userId}>!${threadNote}`,
  });

  // Notify partner's channel if different
  if (partner.channelId && partner.channelId !== interaction.channelId) {
    const ch = await interaction.client.channels.fetch(partner.channelId).catch(() => null);
    if (ch) {
      await ch.send({
        content: `🤝 <@${partner.userId}> — you matched with <@${interaction.user.id}> for Security+ study! Check the channel where they ran the command.`,
      });
    }
  }
}

async function handleWeakspots(interaction) {
  const stats = getUserStats(interaction.user.id);
  if (!stats || stats.total_asked === 0) {
    return interaction.reply({
      content: 'No data yet. Complete a session with `/secplus start` first.',
      ephemeral: true,
    });
  }

  const weak = weakestDomain(stats);
  if (!weak) {
    return interaction.reply({
      content:
        'Answer at least **3 questions** in a domain so we can spot a weak area. Keep going with `/secplus start`!',
      ephemeral: true,
    });
  }

  const pct = Math.round(weak.pct * 100);
  const embed = new EmbedBuilder()
    .setColor(0xf85149)
    .setTitle('🎯 Your Sec+ weak spot')
    .setDescription(
      `**${domainLabel(weak.domain)}** — ${weak.correct}/${weak.asked} (${pct}%)\n\n${weakspotAdvice(weak.domain)}`
    )
    .setFooter({ text: DISCLAIMER });

  return interaction.reply({ embeds: [embed], ephemeral: true });
}

async function handleDuelButton(interaction) {
  const id = interaction.customId;
  const { getDuel } = require('../db');

  if (id.startsWith('dueldecline:')) {
    const duelId = id.split(':')[1];
    const duel = getDuel(Number(duelId));
    if (duel && ![duel.challenger_id, duel.opponent_id].includes(interaction.user.id)) {
      await interaction.reply({
        content: 'Only the two players can decline this duel.',
        ephemeral: true,
      });
      return true;
    }
    await interaction.update({
      content: `Duel #${duelId} declined.`,
      embeds: [],
      components: [],
    });
    return true;
  }

  if (id.startsWith('duelaccept:')) {
    const [, duelId, challengerId, opponentId] = id.split(':');

    if (interaction.user.id !== opponentId) {
      await interaction.reply({
        content: 'Only the challenged member can accept this duel.',
        ephemeral: true,
      });
      return true;
    }

    const duel = getDuel(Number(duelId));
    if (!duel || duel.status !== 'active') {
      await interaction.reply({ content: 'This duel is no longer available.', ephemeral: true });
      return true;
    }

    await interaction.update({
      content: `⚔️ Duel #${duelId} accepted! <@${challengerId}> vs <@${opponentId}> — answer your private question prompts.`,
      embeds: [],
      components: [],
    });

    const challengerUser = await interaction.client.users
      .fetch(challengerId)
      .catch(() => null);

    const challengerSession = createDuelSession(
      challengerId,
      challengerUser?.username || 'challenger',
      Number(duelId),
      'challenger',
      duel.question_ids
    );
    const opponentSession = createDuelSession(
      opponentId,
      interaction.user.username,
      Number(duelId),
      'opponent',
      duel.question_ids
    );

    if (opponentSession) {
      const oppPayload = startMessagePayload(opponentSession);
      await interaction.followUp({
        content: 'Your duel questions (same set as your opponent):',
        embeds: oppPayload.embeds,
        components: oppPayload.components,
        ephemeral: true,
      });
    }

    if (challengerSession) {
      const chalPayload = startMessagePayload(challengerSession);
      const dmBody = {
        content: `Your Sec+ duel vs <@${opponentId}> is on! Answer below:`,
        embeds: chalPayload.embeds,
        components: chalPayload.components,
      };
      let delivered = false;
      if (challengerUser) {
        try {
          await challengerUser.send(dmBody);
          delivered = true;
        } catch {
          delivered = false;
        }
      }
      if (!delivered) {
        await interaction.followUp({
          content: `<@${challengerId}> I could not DM you (enable DMs from server members). Your duel questions:`,
          embeds: chalPayload.embeds,
          components: chalPayload.components,
        });
      }
    }

    return true;
  }

  return false;
}

async function handleFeedbackCommand(interaction) {
  return interaction.showModal(buildFeedbackModal(interaction.user.id));
}

async function handleFeedbackList(interaction) {
  if (!isFeedbackAdmin(interaction.member)) {
    return interaction.reply({
      content: 'Staff only (Manage Server or Sec+ Bot Admin role).',
      ephemeral: true,
    });
  }
  const status = interaction.options.getString('status') || 'new';
  const items = listFeedback(status, 15);
  if (items.length === 0) {
    return interaction.reply({
      content: `No feedback with status **${status}**.`,
      ephemeral: true,
    });
  }
  const lines = items.map(
    (i) =>
      `**#${i.id}** [${i.category}/${i.status}] <@${i.userId}> — ${i.message.slice(0, 120)}${i.message.length > 120 ? '…' : ''}`
  );
  return interaction.reply({
    embeds: [
      new EmbedBuilder()
        .setColor(0x4493f8)
        .setTitle(`Feedback (${status})`)
        .setDescription(lines.join('\n')),
    ],
    ephemeral: true,
  });
}

async function handleFeedbackStatus(interaction) {
  if (!isFeedbackAdmin(interaction.member)) {
    return interaction.reply({
      content: 'Staff only (Manage Server or Sec+ Bot Admin role).',
      ephemeral: true,
    });
  }
  const id = interaction.options.getInteger('id');
  const status = interaction.options.getString('status');
  const item = setFeedbackStatus(id, status);
  if (!item) {
    return interaction.reply({ content: `Could not update feedback #${id}.`, ephemeral: true });
  }
  return interaction.reply({
    content: `Updated feedback **#${item.id}** → **${item.status}**.`,
    ephemeral: true,
  });
}

async function handleAdminStats(interaction) {
  if (!isFeedbackAdmin(interaction.member)) {
    return interaction.reply({
      content: 'Staff only (Manage Server or Sec+ Bot Admin role).',
      ephemeral: true,
    });
  }

  const s = getAdminStats();
  const allTimePct = s.totalAsked
    ? Math.round((s.totalCorrect / s.totalAsked) * 100)
    : 0;
  const weekPct = s.weekAsked ? Math.round((s.weekCorrect / s.weekAsked) * 100) : 0;

  const domainLines =
    Object.keys(s.domainTotals).length > 0
      ? Object.keys(s.domainTotals)
          .sort()
          .map((dom) => {
            const d = s.domainTotals[dom];
            const p = d.asked ? Math.round((d.correct / d.asked) * 100) : 0;
            return `**${domainLabel(dom)}** — ${d.asked} asked (${p}% correct)`;
          })
          .join('\n')
      : '_No domain data yet_';

  let feedbackLine = '_n/a_';
  try {
    const fs = require('fs');
    const path = require('path');
    const fbPath = path.join(__dirname, '..', '..', 'data', 'feedback.json');
    if (fs.existsSync(fbPath)) {
      const fb = JSON.parse(fs.readFileSync(fbPath, 'utf8'));
      const items = fb.items || [];
      const neu = items.filter((i) => i.status === 'new').length;
      feedbackLine = `${items.length} total · **${neu}** new`;
    } else {
      feedbackLine = '0 (no feedback file yet)';
    }
  } catch {
    feedbackLine = '_could not read feedback.json_';
  }

  const embed = new EmbedBuilder()
    .setColor(0x1a5f4a)
    .setTitle('BITA Sec+ usage (admin)')
    .setDescription(`Week **${s.weekKey}** · data from this bot's \`store.json\` on the host`)
    .addFields(
      {
        name: 'This week',
        value: [
          `**${s.weeklyUniqueUsers}** unique practicers`,
          `**${s.weekAsked}** answers (${weekPct}% correct)`,
          `**${s.activeToday}** active today`,
        ].join('\n'),
        inline: true,
      },
      {
        name: 'All time',
        value: [
          `**${s.usersWithAnswers}** users with answers`,
          `**${s.totalAsked}** answers (${allTimePct}% correct)`,
          `**${s.totalUsers}** user records`,
        ].join('\n'),
        inline: true,
      },
      {
        name: 'Social',
        value: [
          `Duels finished: **${s.finishedDuels}** (${s.activeDuels} in progress)`,
          `Study buddy queue: **${s.queuedBuddies}**`,
          `Feedback: ${feedbackLine}`,
        ].join('\n'),
      },
      { name: 'Answers by domain', value: domainLines }
    )
    .setFooter({ text: 'Staff only · /secplus leaderboard for member-facing ranks' });

  return interaction.reply({ embeds: [embed], ephemeral: true });
}

async function handleFeedbackButton(interaction) {
  if (!interaction.customId.startsWith('feedback:open:')) return false;
  const userId = interaction.customId.split(':')[2];
  if (interaction.user.id !== userId) {
    await interaction.reply({
      content: 'That feedback button is for the person who finished the quiz.',
      ephemeral: true,
    });
    return true;
  }
  await interaction.showModal(buildFeedbackModal(userId, 'session-button'));
  return true;
}

async function handleFeedbackModal(interaction) {
  if (!interaction.customId.startsWith('feedback:modal:')) return false;
  const parts = interaction.customId.split(':');
  const userId = parts[2];
  const source = parts[3] || 'slash';
  if (interaction.user.id !== userId) {
    await interaction.reply({ content: 'This form is not yours.', ephemeral: true });
    return true;
  }

  const category = interaction.fields.getTextInputValue('category');
  const message = interaction.fields.getTextInputValue('message');

  const item = await submitFeedback(interaction, { category, message, source });

  await interaction.reply({
    content: `Thanks — feedback **#${item.id}** saved (${item.category}). The BITA team will review it.`,
    ephemeral: true,
  });
  return true;
}

module.exports = {
  data,
  execute,
  handleDuelButton,
  handleFeedbackButton,
  handleFeedbackModal,
};
