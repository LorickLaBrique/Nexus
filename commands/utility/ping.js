const { EmbedBuilder } = require('@discordjs/builders');
const { SlashCommandBuilder, InteractionContextType, Colors, MessageFlags, AllowedMentionsTypes, ApplicationIntegrationType, PermissionFlagsBits } = require ('discord.js')

module.exports = {

    data: new SlashCommandBuilder()
        .setName('ping')
        .setDescription('Affiche le ping et la latence du bot.')
        .setDefaultMemberPermissions(PermissionFlagsBits.SendMessages)
        .setContexts([
            InteractionContextType.Guild, 
            InteractionContextType.BotDM, 
            InteractionContextType.PrivateChannel
        ]),
    
    async run (interaction) {
        
        await interaction.deferReply({flags: MessageFlags.Ephemeral});
        
        const reply = await interaction.fetchReply();

        const ping = reply.createdTimestamp - interaction.createdTimestamp;

        const embed = new EmbedBuilder()
            .setTitle('Ping et Latence du bot')
            .setDescription('Voici le ping et la latence du bot :')
            .addFields({name: '🏓 Ping du bot', value: `${ping}ms`, inline: true})
            .addFields({ name: '\u200B', value: '\u200B', inline: true })
            .addFields({name: '📶 Latence de l\'API', value: `${interaction.client.ws.ping}ms`, inline: true})
            .setColor(Colors.Purple)
            .setTimestamp()
            .setFooter({ iconURL: `${interaction.user.displayAvatarURL()}`, text: `Commande /ping` });

        await interaction.followUp({ embeds: [embed] });

    }
};