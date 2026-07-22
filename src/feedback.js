const fs = require('fs');
const path = require('path');
const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  PermissionFlagsBits,
} = require('discord.js');

const dataDir = path.join(__dirname, '..', 'data');
const storePath = path.join(dataDir, 'feedback.json');

const CATEGORIES = ['bug', 'question', 'idea', 'other'];

function loadStore() {
  try {
    if (fs.existsSync(storePath)) {
      return JSON.parse(fs.readFileSync(storePath, 'utf8'));
    }
  } catch (err) {
    console.error('Failed to load feedback store:', err.message);
  }
  return { nextId: 1, items: [] };
}

function saveStore(store) {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  const tmp = `${storePath}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2));
  fs.renameSync(tmp, storePath);
}

function addFeedback({ userId, username, category, message, source }) {
  const store = loadStore();
  const id = store.nextId++;
  const item = {
    id,
    userId,
    username,
    category: CATEGORIES.includes(category) ? category : 'other',
    message: String(message || '').trim().slice(0, 1000),
    source: source || 'slash',
    status: 'new',
    createdAt: new Date().toISOString(),
  };
  store.items.push(item);
  saveStore(store);
  return item;
}

function listFeedback(status = 'new', limit = 15) {
  const store = loadStore();
  return store.items
    .filter((i) => (status === 'all' ? true : i.status === status))
    .sort((a, b) => b.id - a.id)
    .slice(0, limit);
}

function setFeedbackStatus(id, status) {
  const store = loadStore();
  const item = store.items.find((i) => i.id === Number(id));
  if (!item) return null;
  if (!['new', 'triaged', 'done'].includes(status)) return null;
  item.status = status;
  item.updatedAt = new Date().toISOString();
  saveStore(store);
  return item;
}

function buildFeedbackButton(userId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`feedback:open:${userId}`)
      .setLabel('Send feedback')
      .setEmoji('💬')
      .setStyle(ButtonStyle.Primary)
  );
}

function buildFeedbackModal(userId, source = 'slash') {
  const modal = new ModalBuilder()
    .setCustomId(`feedback:modal:${userId}:${source}`)
    .setTitle('Sec+ quiz feedback');

  const category = new TextInputBuilder()
    .setCustomId('category')
    .setLabel('Category: bug | question | idea | other')
    .setStyle(TextInputStyle.Short)
    .setPlaceholder('bug')
    .setRequired(true)
    .setMaxLength(20);

  const message = new TextInputBuilder()
    .setCustomId('message')
    .setLabel('What should we improve?')
    .setStyle(TextInputStyle.Paragraph)
    .setPlaceholder('e.g. Question about MFA was unclear / wrong answer felt off')
    .setRequired(true)
    .setMaxLength(1000);

  modal.addComponents(
    new ActionRowBuilder().addComponents(category),
    new ActionRowBuilder().addComponents(message)
  );
  return modal;
}

function normalizeCategory(raw) {
  const v = String(raw || '')
    .trim()
    .toLowerCase();
  if (CATEGORIES.includes(v)) return v;
  if (v.startsWith('bug')) return 'bug';
  if (v.startsWith('quest')) return 'question';
  if (v.startsWith('idea')) return 'idea';
  return 'other';
}

async function mirrorToFeedbackChannel(client, guild, item) {
  const name = (process.env.FEEDBACK_CHANNEL || '#secplus-feedback').replace(/^#/, '');
  if (!guild) return;

  let channel = guild.channels.cache.find(
    (c) => c.isTextBased?.() && c.name === name
  );
  if (!channel) {
    try {
      const chans = await guild.channels.fetch();
      channel = chans.find((c) => c && c.isTextBased?.() && c.name === name);
    } catch {
      return;
    }
  }
  if (!channel || !channel.isTextBased()) return;

  const embed = new EmbedBuilder()
    .setColor(0x4493f8)
    .setTitle(`Feedback #${item.id} (${item.category})`)
    .setDescription(item.message)
    .addFields(
      { name: 'From', value: `<@${item.userId}> (${item.username})`, inline: true },
      { name: 'Source', value: item.source, inline: true },
      { name: 'Status', value: item.status, inline: true }
    )
    .setTimestamp(new Date(item.createdAt));

  await channel.send({ embeds: [embed] }).catch((err) => {
    console.warn('Could not mirror feedback to channel:', err.message);
  });
}

async function submitFeedback(interaction, { category, message, source }) {
  const item = addFeedback({
    userId: interaction.user.id,
    username: interaction.user.username,
    category: normalizeCategory(category),
    message,
    source,
  });

  await mirrorToFeedbackChannel(interaction.client, interaction.guild, item);

  return item;
}

function isFeedbackAdmin(member) {
  if (!member) return false;
  if (member.permissions?.has(PermissionFlagsBits.ManageGuild)) return true;
  const adminRole = process.env.FEEDBACK_ADMIN_ROLE || 'Sec+ Bot Admin';
  return member.roles?.cache?.some((r) => r.name === adminRole) || false;
}

module.exports = {
  CATEGORIES,
  addFeedback,
  listFeedback,
  setFeedbackStatus,
  buildFeedbackButton,
  buildFeedbackModal,
  submitFeedback,
  isFeedbackAdmin,
  normalizeCategory,
};
