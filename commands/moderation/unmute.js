const { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType, Embed, EmbedBuilder, Colors, MessageFlags, Message } = require ('discord.js')
const ms = require ('ms')

module.exports = {

    data: new SlashCommandBuilder()
        .setName('unmute')
        .setDescription('Redonner la parole à un utilisateur.')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .setContexts(InteractionContextType.Guild)
        .addUserOption(option => option
            .setName('user')
            .setDescription('À quel utilisateur voulez-vous redonner la voix ?')
            .setRequired(true)
        )
        .addStringOption(option => option
            .setName('reason')
            .setDescription('Donnez une raison pour laquelle vous souhaitez redonner la voix à cet utilisateur.')
            .setRequired(false)
        ),
    
    async run (interaction, db) {

        let embedServer = new EmbedBuilder();
        let embedUser = new EmbedBuilder();

        const user = interaction.options.getUser('user')
        if(!user) {

            embedServer.setDescription(`:x: Veuillez spécifier un utilisateur !`).setColor(Colors.Red);
            await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral })
        }

        const reason = interaction.options.getString('reason')

        if(!interaction.guild.members.cache.get(user.id).isCommunicationDisabled()) return embedServer.setDescription(`:x: L'utilisateur n'est actuellement pas réduit au silence !`).setColor(Colors.Red) && await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral }); 
                
        if(interaction.guild.members.cache.get(interaction.client.user.id).roles.highest.comparePositionTo(interaction.guild.members.cache.get(user.id).roles.highest) <= 0) return embedServer.setDescription(`:x: Je n'ai pas la permission de redonner la voix à ${user} !`).setColor(Colors.Red) && await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral });

        db.query(`SELECT * FROM punishments WHERE guild = ? AND user = ? AND status = 'ACTIVE' AND punishment_id LIKE 'MUTE-%' ORDER BY punish_date DESC LIMIT 1`, [interaction.guild.id, user.id], async (err, req) => {
            
            if (req && req.length > 0) {
                db.query(`UPDATE punishments SET status = 'REVOKED' WHERE punishment_id = ?`, [req[0].punishment_id]);
            }

            await interaction.guild.members.cache.get(user.id).timeout(null)

            embedServer.setDescription(`:white_check_mark: ${user} a **retrouvé la voix** grâce à ${interaction.user}${reason ? ` pour la raison suivante : **${reason}**` : "."}`).setColor(Colors.Green);
            await interaction.reply({ embeds: [embedServer] });
        });

        embedUser.setTitle(`:information_source: Information`).setColor(Colors.Blue).setDescription(`**Un modérateur a révoqué votre sanction.**\nVous pouvez à nouveau discuter.`).setThumbnail(interaction.guild.iconURL(), {size: 128}).setTimestamp()
        embedUser.addFields({
                name: ``,
                value: `**Modérateur :** ${interaction.user}`,
                inline: false
            },
            {
                name: `Raison :`,
                value: `> ${reason || 'Aucune raison fournie.'}`,
                inline: false
            });
        try{await user.send({ embeds: [embedUser] })} catch (err) {console.log(err)}
    }
}