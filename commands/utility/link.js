const { SlashCommandBuilder } = require('discord.js');

module.exports = {
	data: new SlashCommandBuilder()
    .setName('link')
    .setDescription('Link a Discord account to a Minecraft username')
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
        const stmtLink  = db.prepare(`INSERT INTO linked_accounts (discord_id, discord_tag, mc_username, linked_at)
                                VALUES (@discordId, @discordTag, @mcUsername, @linkedAt)`);
        const stmtByMC  = db.prepare(`SELECT * FROM linked_accounts WHERE mc_username = ? COLLATE NOCASE`);
        const mcUsername = interaction.options.getString('minecraft_username');
        const discordUser = interaction.options.getUser('discord_username');

        // Basic Minecraft username validation (letters, numbers, underscores only)
        if (!/^[a-zA-Z0-9_]{3,16}$/.test(mcUsername)) {
          return interaction.reply({
            content: 'Invalid Minecraft username. Only letters, numbers, and underscores allowed (3-16 characters).',
            ephemeral: true,
          });
        }

        // Check if that MC name is already taken by anyone
        const existing = stmtByMC.get(mcUsername);
        if (existing) {
          return interaction.reply({
            content: `The Minecraft username **${mcUsername}** is already linked to a Discord account.`,
            ephemeral: true,
          });
        }

        stmtLink.run({
          discordId:  discordUser.id,
          discordTag: discordUser.tag,
          mcUsername,
          linkedAt:   new Date().toISOString(),
        });

        return interaction.reply({
          content: `Linked! <@${discordUser.id}> is now linked to **${mcUsername}**.`,
          ephemeral: true,
        });
        },
};