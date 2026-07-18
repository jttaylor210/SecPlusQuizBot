require('dotenv').config();
const { REST, Routes } = require('discord.js');
const { data } = require('./commands/secplus');

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.DISCORD_CLIENT_ID;
const guildId = process.env.GUILD_ID;

if (!token || !clientId) {
  console.error('Missing DISCORD_TOKEN or DISCORD_CLIENT_ID in .env');
  process.exit(1);
}

const rest = new REST({ version: '10' }).setToken(token);

(async () => {
  try {
    const body = [data.toJSON()];
    if (guildId) {
      console.log(`Registering guild commands to ${guildId}...`);
      await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body });
      console.log('Guild slash commands registered (instant).');
    } else {
      console.log('Registering GLOBAL commands (may take up to ~1 hour)...');
      await rest.put(Routes.applicationCommands(clientId), { body });
      console.log('Global slash commands registered.');
    }
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
})();
