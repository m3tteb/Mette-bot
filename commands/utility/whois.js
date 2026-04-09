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

    const mcUsername   = interaction.options.getString('minecraft_username');
    const discordUser  = interaction.options.getUser('discord_user');

    let row;

    if (mcUsername) {
      row = stmtByMC.get(mcUsername);
    } else if (discordUser) {
      row = stmtGet.get(discordUser.id);
    } else{
         return interaction.reply({
        content: 'Make sure to fill in one of the options',
        ephemeral: true,
      });
    }

    if (!row) {
      return interaction.reply({
        content: 'Username not found in DataBase',
        ephemeral: true,
      });
    }

    const linkedDate = new Date(row.linked_at).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
    });

    return interaction.reply({
      content: [
        `**Linked Account**`,
        `Discord: <@${row.discord_id}> (${row.discord_tag})`,
        `Minecraft: ${row.mc_username}`,
        `Linked on: ${linkedDate}`,
      ].join('\n'),
      ephemeral: true,
    });
        },
};