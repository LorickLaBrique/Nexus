const { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType, EmbedBuilder } = require('discord.js')

module.exports = {

    data: new SlashCommandBuilder()
        .setName('settings')
        .setDescription('Gérer les paramètres du serveur.')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .setContexts(InteractionContextType.Guild),

    async run (interaction, db) {

        let embed = new EmbedBuilder()
        await interaction.deferReply()

        db.query(`SELECT * FROM guilds WHERE guild_id = ?`, [interaction.guild.id], async (err, req) => {

            if(err) {
                console.log(`[COMMAND] /infos => An error has occured : ${err}`)
                embed.setDescription(`:x: Une erreur est survenue lors de l'exécution de la commande.`).setColor(Colors.Red)
                return await interaction.followUp({ embeds: [embed], flags: MessageFlags.Ephemeral })
            }

            if(!req?.length) {
                embed.setDescription(`:x: La base de données ne donne aucun résultat à propos de votre serveur.`).setColor(Colors.Red)
                return await interaction.followUp({ embeds: [embed], flags: MessageFlags.Ephemeral })
            }

            const { guild_id: guildId, captcha_channel_id: isCaptchaEnabled, captcha_role_id: roleId, punish_channel_id: punishmentChannel, quarantine_channel_id: quarantineChannel} = req[0]
            
            embed.setTitle("Paramètres du serveur").addFields(
                {
                name: "📜Logs du bot",
                value: ``,
                inline: false
                },
                {
                name: "👋Message de bienvenue ?",
                value: "",
                inline: false
                },
                {
                name: "🔐Vérification ?",
                value: `${isCaptchaEnabled ? `Activé dans ${interaction.guild.channels.cache.get(isCaptchaEnabled)}, donnant le rôle ${interaction.guild.roles.cache.get(roleId)}` : `Désactivé`}`,
                inline: false
                },
                {
                name: "🛡️Quarantaine ?",
                value: `${quarantineChannel ? `Activé dans ${interaction.guild.channels.cache.get(quarantineChannel)}` : `Désactivé`}`,
                inline: false
                },
            )
            .setColor("#f55600")
            .setTimestamp();

            await interaction.followUp({ embeds: [embed] })
        })
    }
}