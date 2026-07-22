require('dotenv').config();

const {
  Client,
  GatewayIntentBits,
  Events,
  Partials,
} = require('discord.js');
const { loadQuestions, getBankStats } = require('./quiz/questions');
const { handleAnswerInteraction } = require('./quiz/session');
const secplus = require('./commands/secplus');

const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error('Missing DISCORD_TOKEN. Copy .env.example to .env and fill in BITA bot credentials.');
  process.exit(1);
}

const count = loadQuestions();
const bank = getBankStats();
console.log(`Loaded ${count} Security+ questions:`, bank.byDomain);

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
  partials: [Partials.Channel],
});

client.once(Events.ClientReady, (c) => {
  console.log(`BITA Sec+ bot online as ${c.user.tag}`);
  c.user.setActivity('Sec+ v1 | /secplus start', { type: 3 });
});

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === 'secplus') {
        await secplus.execute(interaction);
      }
      return;
    }

    if (interaction.isModalSubmit()) {
      if (interaction.customId.startsWith('feedback:modal:')) {
        await secplus.handleFeedbackModal(interaction);
      }
      return;
    }

    if (interaction.isButton()) {
      if (interaction.customId.startsWith('quiz:')) {
        await handleAnswerInteraction(interaction, interaction.guild);
        return;
      }
      if (interaction.customId.startsWith('feedback:open:')) {
        await secplus.handleFeedbackButton(interaction);
        return;
      }
      if (
        interaction.customId.startsWith('duelaccept:') ||
        interaction.customId.startsWith('dueldecline:')
      ) {
        await secplus.handleDuelButton(interaction);
        return;
      }
    }
  } catch (err) {
    console.error('Interaction error:', err);
    const msg = { content: 'Something went wrong. Try again in a moment.', ephemeral: true };
    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(msg).catch(() => {});
    } else {
      await interaction.reply(msg).catch(() => {});
    }
  }
});

client.login(token);
