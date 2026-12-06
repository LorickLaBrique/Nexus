const  { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType, MessageFlags, EmbedBuilder, Colors } = require ('discord.js')

module.exports = {

    data: new SlashCommandBuilder()
        .setName('ban')
        .setDescription('Bannir un utilisateur du serveur.')
        .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
        .setContexts(InteractionContextType.Guild)
        .addUserOption(option => option
            .setName('user')
            .setDescription('Quel utilisateur voulez-vous bannir ?')
            .setRequired(true)
        )
        .addStringOption(option => option
            .setName('reason')
            .setDescription('Donnez une raison de pourquoi vous souhaitez bannir cet utilisateur')
            .setRequired(false)
        )
        .addStringOption(option => option
            .setName('messages')
            .setDescription('Voulez-vous supprimer les messages récents de l\'utilisateur ?')
            .setRequired(false)
            .addChoices(
                {name: 'Depuis 5 minutes', value: '5m'},
                {name: 'Depuis 1 heure', value: '1h'},
                {name: 'Depuis 12 heures', value: '12h'},
                {name: 'Depuis 1 jour', value: '24h'},
                {name: 'Depuis 3 jours', value: '3d'},
                {name: 'Depuis 1 semaine', value: '7d'}
            )
        ),

    async run (interaction, db, functions) {

        let embedServer = new EmbedBuilder();
        let embedUser = new EmbedBuilder();
        
        const user = interaction.options.getUser('user');
        if (!user) {
            embedServer.setDescription(`:x: Spécifiez un utilisateur !`).setColor(Colors.Red);
            return await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
        }
        
        let reason = interaction.options.getString('reason');
        
        let deleteMessages = interaction.options.getString('messages')

        if(!interaction.guild.members.cache.get(user.id)) return embedServer.setDescription(`:x: L'utilisateurest introuvable sur le serveur !`).setColor(Colors.Red) && await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral }); 
        
        if((await interaction.guild.bans.fetch()).get(user.id)) return embedServer.setDescription(`:x: ${user} est déjà banni(e) !`).setColor(Colors.Red) && await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
        
        if(interaction.user.id === user.id) return embedServer.setDescription(`:x: Vous ne pouvez pas vous bannir !`).setColor(Colors.Red) && await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
        
        if(user.bot) return embedServer.setDescription(`:x: Vous ne pouvez pas bannir un bot !`).setColor(Colors.Red) && await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
        
        if(interaction.member.roles.highest.comparePositionTo(interaction.guild.members.cache.get(user.id).roles.highest) <= 0) return embedServer.setDescription(`:x: Vous ne pouvez pas bannir ${user} car il/elle a un rôle égal ou plus haut que le vôtre !`).setColor(Colors.Red) && await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
        
        if(interaction.guild.members.cache.get(interaction.client.user.id).roles.highest.comparePositionTo(interaction.guild.members.cache.get(user.id).roles.highest) <= 0) return embedServer.setDescription(`:x: Je n'ai pas la permission de bannir ${user} !`).setColor(Colors.Red) && await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
        
        if(!interaction.guild.members.cache.get(user.id).bannable) return embedServer.setDescription(`:x: ${user} ne peux pas être banni(e) !`).setColor(Colors.Red) && await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
        
        let ID = await functions.punishmentsId("BAN");
        await db.query(`INSERT INTO punishments (punishment_id, guild, user, moderator, reason, punish_date, status) VALUES (?, ?, ?, ?, ?, ?, ?)`, [ID, interaction.guild.id, user.id, interaction.user.id, reason ? reason : 'Aucune raison fournie.', Date.now(), 'ACTIVE'])
        
        embedServer.setDescription(`:white_check_mark: ${user} a été **banni(e)** par ${interaction.user}${reason ? ` pour la raison suivante : **${reason}**` : ''}`).setColor(Colors.Green);
        await interaction.reply({ embeds: [embedServer] })

        embedUser.setTitle(`:warning: Santion`).setColor(Colors.Red).setDescription(`**Vous avez été banni(e).**`).setThumbnail(interaction.guild.iconURL(), {size: 128}).setTimestamp()
                
        embedUser.addFields({
                name: ``,
                value: `**ID :** \`${ID}\`\n**Modérateur :** ${interaction.user}\n**Date de la sanction :** <t:${Math.floor(Date.now() / 1000)}:f>\n`,
                inline: false
            },
            {
                name: `Raison :`,
                value: `> ${reason || 'Aucune raison fournie.'}`,
                inline: false
            });
        try{await user.send({ embeds: [embedUser] })} catch (err) {console.log(err)}
        
        switch(deleteMessages) {
        
            case ('5m'):
    
                await interaction.guild.members.cache.get(user.id).ban({ deleteMessageSeconds: 60 * 5, reason: `${reason}` });
            break;
    
            case ('1h'):
    
                await interaction.guild.members.cache.get(user.id).ban({ deleteMessageSeconds: 60 * 60, reason: `${reason}` });
            break;
    
            case ('12h'):
    
                await interaction.guild.members.cache.get(user.id).ban({ deleteMessageSeconds: 60 * 60 * 12, reason: `${reason}` });
            break;
    
            case ('24h'):
    
                await interaction.guild.members.cache.get(user.id).ban({ deleteMessageSeconds: 60 * 60 * 24, reason: `${reason}` });
            break;
    
            case ('3d'):
    
                    await interaction.guild.members.cache.get(user.id).ban({ deleteMessageSeconds: 60 * 60 * 24 * 3, reason: `${reason}` });
            break;
    
            case ('7d'):
    
                    await interaction.guild.members.cache.get(user.id).ban({ deleteMessageSeconds: 60 * 60 * 24 * 7, reason: `${reason}` });
            break;
    
            default:
    
                await interaction.guild.members.cache.get(user.id).ban({ reason: `${reason}` });
            break;
        }
    }
}