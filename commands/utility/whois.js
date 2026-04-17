const { SlashCommandBuilder } = require('discord.js');

module.exports = {
	data: new SlashCommandBuilder()
    .setName('whois')
    .setDescription('Look up a linked account')
   .addStringOption(opt =>
      opt.setName('minecraft_username')
        .setDescription('Minecraft username to look up')
        .setRequired(false)
    )
    .addUserOption(opt =>
      opt.setName('discord_user')
        .setDescription('Discord user to look up')
        .setRequired(false)
    ),

	async execute(interaction, db) {
        const stmtByMC      = db.prepare(`SELECT * FROM linked_accounts WHERE mc_username = ? COLLATE NOCASE`);
        const stmtGetAll    = db.prepare(`SELECT * FROM linked_accounts WHERE discord_id = ? ORDER BY linked_at ASC`);

        const mcUsername  = interaction.options.getString('minecraft_username');
        const discordUser = interaction.options.getUser('discord_user');

        if (mcUsername) {
          const row = stmtByMC.get(mcUsername);
          if (!row) {
            return interaction.reply({ content: 'Username not found in database.', ephemeral: true });
          }
          const linkedDate = new Date(row.linked_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
          return interaction.reply({
            content: [
              `**Linked Account**`,
              `Discord: <@${row.discord_id}> (${row.discord_tag})`,
              `Minecraft: ${row.mc_username}`,
              `Linked on: ${linkedDate}`,
            ].join('\n'),
            ephemeral: true,
          });
        } else if (discordUser) {
          const rows = stmtGetAll.all(discordUser.id);
          if (!rows.length) {
            return interaction.reply({ content: 'That Discord user has no linked Minecraft accounts.', ephemeral: true });
          }
          const accountLines = rows.map(r => {
            const linkedDate = new Date(r.linked_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
            return `• **${r.mc_username}** (linked ${linkedDate})`;
          });
          return interaction.reply({
            content: [
              `**Linked Accounts for <@${discordUser.id}> (${rows[0].discord_tag})**`,
              ...accountLines,
            ].join('\n'),
            ephemeral: true,
          });
        } else {
          return interaction.reply({ content: 'Make sure to fill in one of the options.', ephemeral: true });
        }
        },
};