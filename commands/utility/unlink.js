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
        const user=interaction.user
        const stmtLink    = db.prepare(`INSERT INTO linked_accounts (discord_id, discord_tag, mc_username, linked_at)
                                VALUES (@discordId, @discordTag, @mcUsername, @linkedAt)
                                ON CONFLICT(discord_id) DO UPDATE SET
                                  mc_username = excluded.mc_username,
                                  discord_tag = excluded.discord_tag,
                                  linked_at   = excluded.linked_at`);
const stmtGet     = db.prepare(`SELECT * FROM linked_accounts WHERE discord_id = ?`);
const stmtUnlink  = db.prepare(`DELETE FROM linked_accounts WHERE discord_id = ?`);
const stmtByMC    = db.prepare(`SELECT * FROM linked_accounts WHERE mc_username = ? COLLATE NOCASE`);
		const mcUsername = interaction.options.getString('minecraft_username');

        // Basic Minecraft username validation (letters, numbers, underscores only)
        if (!/^[a-zA-Z0-9_]{3,16}$/.test(mcUsername)) {
        return interaction.reply({
            content: 'Invalid Minecraft username. Only letters, numbers, and underscores allowed (3-16 characters).',
            ephemeral: true,
        });
        }

//         // Check if that MC name is already taken by someone else
//         const existing = stmtByMC.get(mcUsername);
//         console.log(existing)
//         if (existing) {
//         return interaction.reply({
//             content: `The Minecraft username **${mcUsername}** is already linked to another Discord account.`,
//             ephemeral: true,
//         });
//         }
// console.log(interaction.options.getUser('discord_username'))

//         const existingDiscord=stmtGet.get(interaction.options.getUser('discord_username').id)
//          if (existingDiscord) {
//         return interaction.reply({
//             content: `The Discord user is already linked to a Minecraft account.`,
//             ephemeral: true,
//         });
//         }

        // stmtLink.run({
        // discordId:  interaction.options.getUser('discord_username').id,
        // discordTag: interaction.options.getUser('discord_username').tag,
        // mcUsername,
        // linkedAt:   new Date().toISOString(),
        // });

            const row = stmtGet.get(interaction.options.getUser('discord_username').id);
    if (!row) {
      return interaction.reply({
        content: 'That Discord username is not in the DataBase',
        ephemeral: true,
      });
    }
 const existing = stmtByMC.get(mcUsername);
        if (!existing) {
        return interaction.reply({
            content: `That Minecraft username is not in the DataBase`,
            ephemeral: true,
        });
        }
    stmtUnlink.run(interaction.options.getUser('discord_username').id)
   

        return interaction.reply({
        content: `Unlinked! That Discord account is now unlinked from **${mcUsername}**.`,
        ephemeral: true,
        });
        },
};