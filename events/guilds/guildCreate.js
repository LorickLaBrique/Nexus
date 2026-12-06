const { Events, Colors } = require('discord.js')

module.exports = {

    name: Events.GuildCreate,
    once: false,

    async run (client, guild) {

        client.db.query(`SELECT * FROM guilds WHERE guild_id = ?`, [guild.id], async (err, req) => {

            if (err) return console.error(err);

            if (req.length < 1) {

                try {

                    await client.db.query(`INSERT INTO guilds (guild_id, owner_id) VALUES (?, ?)`, [guild.id, guild.ownerId]);

                } catch (error) {

                    console.log(`[DATABASE] Guilds => An error occured while inserting new guild ! Error => ${error}`);

                }
            }
        })

        let quarantineRole = guild.roles.cache.find(r => r.name === "Quarantaine");
        if (!quarantineRole) {
            quarantineRole = await guild.roles.create({
                name: "Quarantaine",
                colors: { primaryColor: Colors.Grey },
                reason: "Auto-quarantine system",
                hoist: true,
                permissions: []
            });
        }
    }
}