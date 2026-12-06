const { EmbedBuilder } = require("discord.js");

module.exports = async (client, sanction) => {

    const guild = client.guilds.cache.get(sanction.guild);
    if (!guild) return;

    try {

        const member = await guild.members.fetch(sanction.user).catch(() => null);
        const type = sanction.punishment_id.split('-')[0].toUpperCase();
        let embedUser = new EmbedBuilder()

        switch (type) {

            case 'MUTE':
                if (member && member.communicationDisabledUntilTimestamp) {
                    await member.timeout(null, "Fin de sanction automatique (sanction expirée).");
                }
                break;

            case 'QUARANTINE':
                client.db.query(`SELECT old_roles FROM quarantines WHERE guild_id = ? AND user_id = ?`, [sanction.guild, sanction.user], async (err, req) => {
                    
                    if (req?.length > 0 && member) {
                        const roles = JSON.parse(req[0].old_roles);
                        await member.roles.set(roles, "Fin de quarantaine automatique");
                    }

                    client.db.query(`DELETE FROM quarantines WHERE guild_id = ? AND user_id = ?`, [sanction.guild, sanction.user]);

                });
                break;

            case 'TEMPBAN':
                const ban = await guild.bans.fetch(sanction.user).catch(() => null);
                if (ban) {
                    await guild.members.unban(sanction.user, "Fin de bannissement temporaire");
                }
                break;
        }

        client.db.query(`UPDATE punishments SET status = 'EXPIRED' WHERE punishment_id = ?`, [sanction.punishment_id]);
        console.log(`[PUNISHMENTS] Punishment => ${sanction.punishment_id} expired.`);
        // try { await member.send({ embeds: [embedUser] }) } catch (err) { console.log(err) }
                    
    } catch (error) {

        console.error(`[ERROR] Punishments => Unable to deal with the record ${sanction.punishment_id} :`, error);
        
    }
}