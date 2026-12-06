const { Events, PresenceUpdateStatus, ActivityType } = require ('discord.js')

module.exports = {

    name: Events.ClientReady,
    once: true,

    async run (client) {
        
        await client.application.commands.set(client.commands.map(command => command.data));
        
        await client.user.setPresence({ activities: [{ name: '/ping', type: ActivityType.Watching }], status: PresenceUpdateStatus.DoNotDisturb });
        console.log(`[EVENT] Ready => ${client.user.username} is online !`);
        
        setInterval(async () => {
            
            const now = Date.now();

            client.db.query(`SELECT * FROM punishments WHERE status = 'ACTIVE' AND end_date IS NOT NULL AND end_date <= ?`, [now], async (err, req) => {

                if (err) return console.error(`[CHECKER SQL] Error:`, err);
                if (!req || req.length === 0) return;

                for (const sanction of req) {

                    await client.functions.unpunish(client, sanction);
                }
            });

        }, 30000);
    }
}