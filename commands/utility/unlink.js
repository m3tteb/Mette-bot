const { SlashCommandBuilder } = require('discord.js');

module.exports = {
	data: new SlashCommandBuilder()
    .setName('unlink')
    .setDescription('Unlink a Discord account from a Minecraft username')
    .addStringOption(opt =>
      opt.setName('minecraft_username')
        .setDescription('A Minecraft Java/Bedrock username')
        .setRequired(true)
        .setMinLength(3)
        .setMaxLength(16)
    )
    .addUserOption(opt =>
      opt.setName('discord_username')
        .setDescription('A discord username')
        .setRequired(true)
    ),

	async execute(interaction, db) {
        const stmtUnlink = db.prepare(`DELETE FROM linked_accounts WHERE discord_id = ? AND mc_username = ? COLLATE NOCASE`);
        const stmtByMC   = db.prepare(`SELECT * FROM linked_accounts WHERE mc_username = ? COLLATE NOCASE`);
        const mcUsername  = interaction.options.getString('minecraft_username');
        const discordUser = interaction.options.getUser('discord_username');

        // Basic Minecraft username validation (letters, numbers, underscores only)
        if (!/^[a-zA-Z0-9_]{3,16}$/.test(mcUsername)) {
          return interaction.reply({
            content: 'Invalid Minecraft username. Only letters, numbers, and underscores allowed (3-16 characters).',
            ephemeral: true,
          });
        }

        // Check the MC username exists and belongs to this Discord user
        const existing = stmtByMC.get(mcUsername);
        if (!existing) {
          return interaction.reply({
            content: `That Minecraft username is not in the database.`,
            ephemeral: true,
          });
        }
        if (existing.discord_id !== discordUser.id) {
          return interaction.reply({
            content: `**${mcUsername}** is not linked to that Discord account.`,
            ephemeral: true,
          });
        }

        stmtUnlink.run(discordUser.id, mcUsername);

        return interaction.reply({
          content: `Unlinked! <@${discordUser.id}> is now unlinked from **${mcUsername}**.`,
          ephemeral: true,
        });
        },
};