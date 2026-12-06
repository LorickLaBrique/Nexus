const { Events, AttachmentBuilder, EmbedBuilder } = require('discord.js')

module.exports = {

    name: Events.GuildMemberAdd,
    once: false,

    async run (client, member) {

        let embedUser = new EmbedBuilder()

        client.db.query(`SELECT * FROM punishments WHERE guild = ? AND user = ? AND status = 'ACTIVE' AND punishment_id LIKE 'QUARANTINE-%'`, [member.guild.id, member.id], async (err, req) => {

            if (err) return console.error(`[ERROR] GuildMemberAdd SQL :`, err);

            if (req && req.length > 0) {

                client.db.query(`SELECT quarantine_channel_id FROM guilds WHERE guild_id = ?`, [member.guild.id], async (err, guildReq) => {

                    let quarantineRole = member.guild.roles.cache.find(r => r.name === "Quarantaine");

                    await member.roles.set([quarantineRole.id], "Utilisateur toujours en quarantaine (Anti-leave)");

                });
            }
        });

        client.db.query(`SELECT * FROM guilds WHERE guild_id = ? AND captcha_channel_id IS NOT NULL`, [member.guild.id], async (err, req) => {
            
            if (err) return console.error(`[ERROR] GuildMemberAdd SQL :`, err);
            if(!req?.length) return

            const { captcha_channel_id: channelId, captcha_role_id: roleId} = req[0]
            const channel = member.guild.channels.cache.get(channelId)
            const role = member.guild.roles.cache.get(roleId)


            let captcha = await client.functions.generateCaptcha()
            let msg = await channel.send({content: `${member}, vous avez 2 minutes pour effectuer cette vérification !`, files: [new AttachmentBuilder((await captcha.canvas).toBuffer(), {name: "captcha.png"})]})
            
            try {
            
                let filter = m => m.author.id === member.user.id;
                let response = (await channel.awaitMessages({filter, max: 1, time: 120000, errors: ["time"]})).first()
            
                if(response.content === captcha.text) {

                    await msg.delete()
                    await response.delete()
                    try {await member.user.send(`Vous avez réussi la vérification !`)} catch (err) {}
                    await member.roles.set([role])
                } else {

                    await msg.delete()
                    await response.delete()
                    try {await member.user.send("Vous avez échoué(e) la vérification !")} catch (err) {}
                    await member.kick(`L'utilisateur a échoué la vérification.`)
                }

            } catch (err) {

                await msg.delete()
                try {await member.user.send(`La vérification n'a pas été effectuée.`)} catch (err) {}
                await member.kick(`L'utilisateur n'a pas été vérifié.`)
            }
        })
    }
}