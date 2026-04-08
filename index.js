const fs = require('node:fs');
const path = require('node:path');
require('dotenv').config()
const { Client, Collection, Events, GatewayIntentBits, MessageFlags, REST, Routes, EmbedBuilder, Partials } = require('discord.js');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMessageReactions,
    ],
    partials: [Partials.Message, Partials.Channel, Partials.Reaction],
});

const Database = require('better-sqlite3');
const db = new Database('linked_accounts.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS linked_accounts (
    discord_id   TEXT PRIMARY KEY,
    discord_tag  TEXT NOT NULL,
    mc_username  TEXT NOT NULL UNIQUE,
    linked_at    TEXT NOT NULL
  )
`);

// const stmtLink    = db.prepare(`INSERT INTO linked_accounts (discord_id, discord_tag, mc_username, linked_at)
//                                 VALUES (@discordId, @discordTag, @mcUsername, @linkedAt)
//                                 ON CONFLICT(discord_id) DO UPDATE SET
//                                   mc_username = excluded.mc_username,
//                                   discord_tag = excluded.discord_tag,
//                                   linked_at   = excluded.linked_at`);
// const stmtGet     = db.prepare(`SELECT * FROM linked_accounts WHERE discord_id = ?`);
// const stmtUnlink  = db.prepare(`DELETE FROM linked_accounts WHERE discord_id = ?`);
// const stmtByMC    = db.prepare(`SELECT * FROM linked_accounts WHERE mc_username = ? COLLATE NOCASE`);

const LinkCommand=require('./commands/utility/link')
const UnlinkCommand=require('./commands/utility/unlink')
const WhoisCommand=require('./commands/utility/whois')

client.once('ready', async () => {

    //Commands registration for bot
    const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
    try {
        await rest.put(
            Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
            { body: commandsJSON }
        );
        console.log(`Registered ${commandsJSON.length} slash commands.`);
    } catch (err) {
        console.error('Command registration failed:', err);
    }

    console.log(`Logged in as ${client.user.tag}`);
});

client.commands = new Collection(); 
client.commands.set(LinkCommand.data.name, LinkCommand)
client.commands.set(UnlinkCommand.data.name, UnlinkCommand)
client.commands.set(WhoisCommand.data.name, WhoisCommand)
const commandsJSON=[
    LinkCommand.data.toJSON(),
    UnlinkCommand.data.toJSON(),
    WhoisCommand.data.toJSON(),
]

const foldersPath = path.join(__dirname, 'commands');
const commandFolders = fs.readdirSync(foldersPath);

for (const folder of commandFolders) {
	const commandsPath = path.join(foldersPath, folder);
	const commandFiles = fs.readdirSync(commandsPath).filter((file) => file.endsWith('.js'));
	for (const file of commandFiles) {
		const filePath = path.join(commandsPath, file);
		const command = require(filePath);
		// Set a new item in the Collection with the key as the command name and the value as the exported module
		if ('data' in command && 'execute' in command) {
			client.commands.set(command.data.name, command);
		} else {
			console.log(`[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`);
		}
	}
}

client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);
    if (!command) return;

    try {
        await command.execute(interaction, db);
    } catch (err) {
        console.error(err);
        await interaction.reply({
            content: 'Smth went wrong',
            ephemeral: true,
        });
    }
});

client.login(process.env.DISCORD_TOKEN);