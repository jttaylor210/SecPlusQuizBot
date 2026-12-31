const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require('discord.js');
const { domainLabel, DOMAINS } = require('./domains');
const { pickSessionQuestions, getPreparedById } = require('./questions');
const { recordAnswer } = require('../db');
const { randomTip, randomCta } = require('./tips');
const { maybeAssignMilestoneRoles } = require('../roles');
const { buildFeedbackButton } = require('../feedback');

/** In-memory active sessions: sessionId -> session state */
const sessions = new Map();

const DISCLAIMER =
  'Unofficial study aid for SY0-701. Always verify against CompTIA exam objectives.';

function sessionId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function choiceLetter(index) {
  return String.fromCharCode(65 + index); // A, B, C, D
}

function buildQuestionEmbed(session, questionIndex, { showTopic = false } = {}) {
  const q = session.questions[questionIndex];
  const embed = new EmbedBuilder()
    .setColor(0x1a5f4a)
    .setTitle(
      session.mode === 'duel'
        ? `⚔️ Duel Q${questionIndex + 1}/${session.questions.length}`
        : `🛡️ Sec+ Practice Q${questionIndex + 1}/${session.questions.length}`
    )
    .setDescription(q.stem)
    .addFields({
      name: 'Choices',
      value: q.choices.map((c, i) => `**${choiceLetter(i)}.** ${c}`).join('\n'),
    })
    .setFooter({ text: DISCLAIMER });

  // The objective often names the answer, so it stays hidden until the question is answered.
  if (showTopic) {
    embed.addFields(
      { name: 'Domain', value: domainLabel(q.domain), inline: true },
      { name: 'Objective', value: q.objective || '—', inline: true }
    );
  }

  return embed;
}

function buildAnswerButtons(sid, questionIndex, disabled = false) {
  const row = new ActionRowBuilder();
  for (let i = 0; i < 4; i++) {
    row.addComponents(
      new ButtonBuilder()
        .setCustomId(`quiz:${sid}:${questionIndex}:${choiceLetter(i)}`)
        .setLabel(choiceLetter(i))
        .setStyle(ButtonStyle.Primary)
        .setDisabled(disabled)
    );
  }
  return row;
}

function createSoloSession(userId, username, count, domain) {
  const questions = pickSessionQuestions(count, domain);
  if (questions.length === 0) return null;

  const sid = sessionId();
  const session = {
    id: sid,
    mode: 'solo',
    private: true,
    userId,
    username,
    domain,
    questions,
    index: 0,
    correct: 0,
    answered: new Set(),
  };
  sessions.set(sid, session);
  return session;
}

function createDuelSession(userId, username, duelId, role, questionIds) {
  const questions = questionIds
    .map((id) => getPreparedById(id, `duel:${duelId}:${id}`))
    .filter(Boolean);
  if (questions.length === 0) return null;

  const sid = sessionId();
  const session = {
    id: sid,
    mode: 'duel',
    private: true,
    userId,
    username,
    duelId,
    duelRole: role, // 'challenger' | 'opponent'
    questions,
    index: 0,
    correct: 0,
    answered: new Set(),
  };
  sessions.set(sid, session);
  return session;
}

function getSession(sid) {
  return sessions.get(sid) || null;
}

function deleteSession(sid) {
  sessions.delete(sid);
}

async function handleAnswerInteraction(interaction, guild) {
  const parts = interaction.customId.split(':');
  // quiz:sid:qIndex:LETTER
  if (parts.length !== 4 || parts[0] !== 'quiz') return false;

  const [, sid, qIndexStr, letter] = parts;
  const session = getSession(sid);
  if (!session) {
    await interaction.reply({
      content: 'This quiz session expired. Start a new one with `/secplus start`.',
      ephemeral: true,
    });
    return true;
  }

  if (interaction.user.id !== session.userId) {
    await interaction.reply({
      content: 'This quiz belongs to someone else — start your own with `/secplus start`!',
      ephemeral: true,
    });
    return true;
  }

  const qIndex = Number(qIndexStr);
  if (qIndex !== session.index) {
    await interaction.reply({
      content: 'That question was already answered. Use the latest prompt.',
      ephemeral: true,
    });
    return true;
  }

  if (session.answered.has(qIndex)) {
    await interaction.reply({ content: 'Already answered.', ephemeral: true });
    return true;
  }

  const q = session.questions[qIndex];
  const isCorrect = letter === q.answer;
  session.answered.add(qIndex);
  if (isCorrect) session.correct += 1;

  const stats = recordAnswer(session.userId, session.username, q.domain, isCorrect);

  const verdict = isCorrect ? '✅ Correct!' : `❌ Incorrect — answer was **${q.answer}**`;
  const explainEmbed = new EmbedBuilder()
    .setColor(isCorrect ? 0x2ea043 : 0xf85149)
    .setTitle(verdict)
    .setDescription(q.explanation || 'No explanation available.')
    .setFooter({ text: DISCLAIMER });

  const isLast = qIndex >= session.questions.length - 1;

  if (guild) {
    await maybeAssignMilestoneRoles(guild, interaction.member || interaction.user, stats);
  }

  if (isLast) {
    session.index = session.questions.length;

    const study = process.env.STUDY_CHANNEL || '#secplus-study';
    const wins = process.env.WINS_CHANNEL || '#wins';
    const total = session.questions.length;
    const pct = total ? Math.round((session.correct / total) * 100) : 0;
    const summary = new EmbedBuilder()
      .setColor(0x4493f8)
      .setTitle(session.mode === 'duel' ? '⚔️ Duel round complete' : '🏁 Session complete')
      .setDescription(
        `**${session.correct}/${total}** correct (${pct}%)\n\n${randomTip()}\n\n💬 ${randomCta(study, wins)}\n\n⬇️ **Tap Send feedback** (opens a form — no slash command needed).`
      )
      .setFooter({ text: DISCLAIMER });

    // Put the feedback button on THIS message so it is not buried in a second ephemeral
    await interaction.update({
      embeds: [buildQuestionEmbed(session, qIndex, { showTopic: true }), explainEmbed, summary],
      components: [buildFeedbackButton(session.userId)],
    });

    await finalizeDuelIfNeeded(interaction, session);
    deleteSession(session.id);
    return true;
  }

  // Disable buttons on the original message
  await interaction.update({
    embeds: [buildQuestionEmbed(session, qIndex, { showTopic: true }), explainEmbed],
    components: [buildAnswerButtons(sid, qIndex, true)],
  });

  session.index += 1;

  const nextEmbed = buildQuestionEmbed(session, session.index);
  await interaction.followUp({
    embeds: [nextEmbed],
    components: [buildAnswerButtons(sid, session.index)],
    ephemeral: session.private !== false,
  });

  return true;
}

async function finalizeDuelIfNeeded(interaction, session) {
  if (session.mode !== 'duel') return;

  const { updateDuelScore, finishDuelIfComplete } = require('../db');
  updateDuelScore(session.duelId, session.duelRole, session.correct);
  const duel = finishDuelIfComplete(session.duelId);
  if (!duel || duel.status !== 'finished') return;

  let winnerText;
  if (duel.challenger_score > duel.opponent_score) {
    winnerText = `<@${duel.challenger_id}> wins ${duel.challenger_score}–${duel.opponent_score}!`;
  } else if (duel.opponent_score > duel.challenger_score) {
    winnerText = `<@${duel.opponent_id}> wins ${duel.opponent_score}–${duel.challenger_score}!`;
  } else {
    winnerText = `It's a tie at ${duel.challenger_score}–${duel.opponent_score}!`;
  }

  const channel = await interaction.client.channels.fetch(duel.channel_id).catch(() => null);
  if (channel) {
    await channel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(0xff9900)
          .setTitle('⚔️ Sec+ Duel Results')
          .setDescription(
            `${winnerText}\n\nChallenger: **${duel.challenger_score}** | Opponent: **${duel.opponent_score}**\n\nRematch with \`/secplus duel\`!`
          ),
      ],
    });
  }
}

async function finishSession(interaction, session) {
  // Kept for compatibility; last-question path now embeds the feedback button in-update.
  const study = process.env.STUDY_CHANNEL || '#secplus-study';
  const wins = process.env.WINS_CHANNEL || '#wins';
  const total = session.questions.length;
  const pct = total ? Math.round((session.correct / total) * 100) : 0;

  const summary = new EmbedBuilder()
    .setColor(0x4493f8)
    .setTitle(session.mode === 'duel' ? '⚔️ Duel round complete' : '🏁 Session complete')
    .setDescription(
      `**${session.correct}/${total}** correct (${pct}%)\n\n${randomTip()}\n\n💬 ${randomCta(study, wins)}\n\n⬇️ **Tap Send feedback** below.`
    )
    .setFooter({ text: DISCLAIMER });

  const payload = {
    embeds: [summary],
    components: [buildFeedbackButton(session.userId)],
    ephemeral: session.private !== false,
  };

  await interaction.followUp(payload);
  await finalizeDuelIfNeeded(interaction, session);
  deleteSession(session.id);
}

function startMessagePayload(session) {
  return {
    embeds: [buildQuestionEmbed(session, 0)],
    components: [buildAnswerButtons(session.id, 0)],
    ephemeral: session.private !== false,
  };
}

module.exports = {
  createSoloSession,
  createDuelSession,
  getSession,
  handleAnswerInteraction,
  startMessagePayload,
  DISCLAIMER,
  DOMAINS,
};
