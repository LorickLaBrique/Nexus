const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, InteractionContextType } = require('discord.js')

module.exports = {

    data: new SlashCommandBuilder()
        .setName('infos')
        .setDescription('Information du serveur.')
        .setDefaultMemberPermissions(PermissionFlagsBits.SendMessages)
        .setContexts(InteractionContextType.Guild),

    async run (interaction) {

        let embed = new EmbedBuilder()
        await interaction.deferReply()

        const admins = interaction.guild.members.cache.filter(member => !member.user.bot && member.permissions.has(PermissionFlagsBits.Administrator))
        const roles = interaction.guild.roles.cache.filter(role => role.id !== interaction.guild.id)

        embed.setTitle("Informations du serveur").setDescription(`**Nom du serveur** : ${interaction.guild.name}\n**Propriétaire** : ${interaction.guild.members.cache.get(interaction.guild.ownerId)}\n**ID** : \`${interaction.guild.id}\`\n**Nombre de membres** : ${interaction.guild.memberCount}\n**Nombre de rôles** : ${roles.size}\n**Date de création** : <t:${Math.floor(interaction.guild.createdTimestamp/1000)}:R>`)
        .addFields(
            {
            name: "Administrateurs",
            value: `${admins.size > 0 ? admins.map(member => `${member}`).join(', ') : 'Aucun administrateur trouvé sur ce serveur.'}`,
            inline: false
            },
            {
            name: "Rôles",
            value: `${roleList = roles.size > 0 ? roles.map(role => `${role}`).join(', ') : 'Aucun rôle supplémentaire.'}`,
            inline: false
            }
        )
        .setThumbnail(interaction.guild.iconURL()).setColor("#0052f5").setFooter({ iconURL: `${interaction.user.displayAvatarURL()}`, text: `Commande /infos`, }).setTimestamp();

        await interaction.followUp({ embeds: [embed] })
    }
}