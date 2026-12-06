const  { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType, MessageFlags, EmbedBuilder, Colors } = require ('discord.js')

module.exports = {

    data: new SlashCommandBuilder()
        .setName('kick')
        .setDescription('Expulser un utilisateur du serveur.')
        .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
        .setContexts(InteractionContextType.Guild)
        .addUserOption(option => option
            .setName('user')
            .setDescription('Quel utilisateur souhaitez-vous expulser ?')
            .setRequired(true)
        )
        .addStringOption(option => option
            .setName('reason')
            .setDescription('Souhaitez-vous fournir une raison pour cette expulsion ?')
            .setRequired(false)
        ),

    async run (interaction, db, functions) {

        let embedServer = new EmbedBuilder();
        let embedUser = new EmbedBuilder();
        
        const user = interaction.options.getUser('user');
        if(!user) return embedServer.setDescription(`:x: Vous devez spécifier un utilisateur à expulser !`).setColor(Colors.Red) && await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
        
        let reason = interaction.options.getString('reason');

        if(!interaction.guild.members.cache.get(user.id)) return embedServer.setDescription(`:x: L'utilisateur n'existe pas ou est introuvable sur le serveur !`).setColor(Colors.Red) && await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral }); 
            
        if(interaction.user.id === user.id) return embedServer.setDescription(`:x: Vous ne pouvez pas vous expulsez vous-même !`).setColor(Colors.Red) && await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral });

        if(interaction.guild.members.cache.get(user.id).user.bot) return embedServer.setDescription(`:x: Vous ne pouvez pas expulser un bot !`).setColor(Colors.Red) && await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
        
        if(interaction.member.roles.highest.comparePositionTo(interaction.guild.members.cache.get(user.id).roles.highest) <= 0) return embedServer.setDescription(`:x: Vous ne pouvez pas expulser ${user} car il/elle a un rôle égal ou supérieur au vôtre !`).setColor(Colors.Red) && await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
            
        if(interaction.guild.members.cache.get(interaction.client.user.id).roles.highest.comparePositionTo(interaction.guild.members.cache.get(user.id).roles.highest) <= 0) return embedServer.setDescription(`:x: Je n'ai pas la permission d'expulser ${user} !`).setColor(Colors.Red) && await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
        
        if(!interaction.guild.members.cache.get(user.id).kickable) return embedServer.setDescription(`:x: ${user} ne peux pas être expulsé(e) !`).setColor(Colors.Red) && await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
        
        let ID = await functions.punishmentsId("KICK");
        await db.query(`INSERT INTO punishments (punishment_id, guild, user, moderator, reason, punish_date) VALUES ('${ID}', '${interaction.guild.id}', '${user.id}', '${interaction.user.id}', '${reason ? `${reason}` : 'Aucune raison fournie.'}', '${Date.now()}')`)
        
        embedServer.setDescription(`:white_check_mark: ${user} a été **expulsé(e)** par ${interaction.user}${reason ? ` pour la raison suivante : **${reason}**` : '.'}`).setColor(Colors.Orange);
        await interaction.reply({ embeds: [embedServer] })
        
        embedUser.setTitle(`:warning: Santion`).setColor(Colors.Orange).setDescription(`**Vous avez été expulsé(e).**`).setThumbnail(interaction.guild.iconURL(), {size: 128}).setTimestamp()
                
        embedUser.addFields({
                name: ``,
                value: `**ID :** \`${ID}\`\n**Modérateur :** ${interaction.user}\n**Date de la sanction :** <t:${Math.floor(Date.now() / 1000)}:f>`,
                inline: false
            },
            {
                name: `Raison :`,
                value: `> ${reason || 'Aucune raison fournie.'}`,
                inline: false
            });
        try{await user.send({ embeds: [embedUser] })} catch (err) {console.log(err)}
        
        await interaction.guild.members.cache.get(user.id).kick(reason);
    }
}