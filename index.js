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
        GatewayIntentBits.GuildMembers,
    ],
    partials: [Partials.Message, Partials.Channel, Partials.Reaction],
});

const Database = require('better-sqlite3');
const db = new Database('linked_accounts.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS linked_accounts (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    discord_id   TEXT NOT NULL,
    discord_tag  TEXT NOT NULL,
    mc_username  TEXT NOT NULL,
    linked_at    TEXT NOT NULL,
    UNIQUE(mc_username),
    UNIQUE(discord_id, mc_username)
  )
`);

// Migrate old schema (discord_id PRIMARY KEY) to new multi-account schema if needed
const tableInfo = db.prepare('PRAGMA table_info(linked_accounts)').all();
const isOldSchema = tableInfo.some(col => col.name === 'discord_id' && col.pk === 1);
if (isOldSchema) {
  db.exec(`
    ALTER TABLE linked_accounts RENAME TO linked_accounts_old;
    CREATE TABLE linked_accounts (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      discord_id   TEXT NOT NULL,
      discord_tag  TEXT NOT NULL,
      mc_username  TEXT NOT NULL,
      linked_at    TEXT NOT NULL,
      UNIQUE(mc_username),
      UNIQUE(discord_id, mc_username)
    );
    INSERT INTO linked_accounts (discord_id, discord_tag, mc_username, linked_at)
      SELECT discord_id, discord_tag, mc_username, linked_at FROM linked_accounts_old;
    DROP TABLE linked_accounts_old;
  `);
  console.log('Migrated linked_accounts to multi-account schema.');
}

// const stmtLink    = db.prepare(`INSERT INTO linked_accounts (discord_id, discord_tag, mc_username, linked_at)
//                                 VALUES (@discordId, @discordTag, @mcUsername, @linkedAt)
//                                 ON CONFLICT(discord_id) DO UPDATE SET
//                                   mc_username = excluded.mc_username,
//                                   discord_tag = excluded.discord_tag,
//                                   linked_at   = excluded.linked_at`);
// const stmtGet     = db.prepare(`SELECT * FROM linked_accounts WHERE discord_id = ?`);
// const stmtUnlink  = db.prepare(`DELETE FROM linked_accounts WHERE discord_id = ?`);
// const stmtByMC    = db.prepare(`SELECT * FROM linked_accounts WHERE mc_username = ? COLLATE NOCASE`);

const registerLeaveHandler = require('./commands/utility/leave')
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

registerLeaveHandler(client, db);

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