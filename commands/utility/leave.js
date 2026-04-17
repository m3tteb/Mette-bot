module.exports = function registerLeaveHandler(client, db) {
    const stmtByDiscord = db.prepare(`SELECT mc_username FROM linked_accounts WHERE discord_id = ?`);

    client.on('guildMemberRemove', async member => {
        const accounts = stmtByDiscord.all(member.id);
        if (accounts.length === 0) return;

        const channel = member.guild.channels.cache.get(process.env.CHANGELOGS_CHANNEL_ID);
        if (!channel) {
            console.warn('Leave handler: changelogs channel not found. Check CHANGELOGS_CHANNEL_ID in .env');
            return;
        }

        const names = accounts.map(r => `**${r.mc_username}**`).join(' & ');
        await channel.send(
            `<@${member.id}> (\`${member.user.tag}\`) left the server and had the following Minecraft account(s) linked: ${names}. Feel free to remove them from the whitelist.`
        );
    });
};
