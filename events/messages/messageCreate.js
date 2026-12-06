const { Events } = require('discord.js');

module.exports = {
    name: Events.MessageCreate,
    once: false,

    async run(client, message) {

        if (message.author.bot) return;

        const regex = /\b(b+o+n+j+o+u+r+|b+o+n+s+o+i+r+|s+a+l+u+t+|h+e+l+o+|h+i+|c+o+u+c+o+u+|y+o+)\b/i;

        if (regex.test(message.content)) {

            try {

                await message.react('👋');

            } catch (error) {

                console.error('Erreur réaction :', error);

            }
        }

        if (message.guild) {

            client.db.query(`SELECT * FROM guilds WHERE guild_id = ?`, [message.guild.id], async (err, req) => {

                if (err) return console.error(err);

                if (req.length < 1) {

                    try {

                        await client.db.query(`INSERT INTO guilds (guild_id, owner_id) VALUES (?, ?)`, [message.guild.id, message.guild.ownerId]);

                    } catch (error) {

                        console.log(`[DATABASE] Guilds => An error occured while inserting new guild ! Error => ${error}`);

                    }
                }
            });
        }
    }
}