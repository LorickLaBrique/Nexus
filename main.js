const { Client, Collection, IntentsBitField } = require ('discord.js');
const client = new Client({ intents: new IntentsBitField(53608447)});
const { token } = require('./config');
const loadEvents = require('./loaders/loadEvents');
const loadCommands = require('./loaders/loadCommands');
const loadDatabase = require('./loaders/loadDatabase');

client.commands = new Collection();
client.functions = {
    punishmentsId: require('./functions/punishmentsId'),
    unpunish: require('./functions/checkPunishments'),
    generateCaptcha: require("./functions/generateCaptcha")
};

(async () => {
    try {
        loadCommands(client);
        loadEvents(client);

        client.db = await loadDatabase()

        await client.login(token);
    } catch (error) {
        console.error("[MAIN] Bot => Error during the initialization of the bot :", error);
    }
})();