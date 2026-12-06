const { Events } = require('discord.js')

module.exports = {

    name: Events.GuildMemberRemove,
    once: false,

    async run (client, member) {

        client.db.query(`SELECT * FROM punishments WHERE guild = ? AND user = ? AND status = 'ACTIVE' AND punishment_id LIKE 'QUARANTINE-%'`, [member.guild.id, member.id], async (err, req) => {

            if (err) return console.error(`[EVENTS] GuildMemberRemove => :`, err);

            if (req && req.length > 0) {

                console.log(`[PUNISHMENTS] Punishment => ${member.user.displayName} left the server during the quarantine. The punishment ${req[0].punishment_id} remains ACTIVE.`);
                
            }

        });

    }
}