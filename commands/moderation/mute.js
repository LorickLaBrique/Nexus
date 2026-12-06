const { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType, Embed, EmbedBuilder, Colors, MessageFlags } = require ('discord.js')
const ms = require ('ms')

module.exports = {

    data: new SlashCommandBuilder()
        .setName('mute')
        .setDescription('Réduire au silence un utilisateur.')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .setContexts(InteractionContextType.Guild)
        .addUserOption(option => option
            .setName('user')
            .setDescription('Quel utilisateur voulez-vous réduire au silence ?')
            .setRequired(true)
        )
        .addStringOption(option => option
            .setName('duration')
            .setDescription('Combien de temps voulez-vous réduire au silence cet utilisateur ?')
            .setRequired(true)
        )
        .addStringOption(option => option
            .setName('reason')
            .setDescription('Donnez une raison pour laquelle vous souhaitez réduire au silence cet utilisateur.')
            .setRequired(false)
        ),
    
    async run (interaction, db, functions) {

        let embedServer = new EmbedBuilder();
        let embedUser = new EmbedBuilder();

        const user = interaction.options.getUser('user')
        if(!user) {

            embedServer.setDescription(`:x: Veuillez spécifier un utilisateur !`).setColor(Colors.Red);
            await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral })
        }

        let duration = interaction.options.getString('duration')
        if(!duration) {

            embedServer.setDescription(`:x: Veuillez indiquer le temps de l'exclusion !`).setColor(Colors.Red);
            await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral })
        }
        if(isNaN(ms(duration))) return embedServer.setDescription(`:x: Veuillez indiquer le temps dans le bon format ! Minimum: 1s, maximum: 28d ...`).setColor(Colors.Red) && await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
        if(ms(duration) > 2419200000) return embedServer.setDescription(`:x: La durée de l'exclusion ne peut durer plus de 28 jours !`).setColor(Colors.Red) && await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral });

        const reason = interaction.options.getString('reason')

        if(!interaction.guild.members.cache.get(user.id)) return embedServer.setDescription(`:x: L'utilisateur n'existe pas ou est introuvable sur le serveur !`).setColor(Colors.Red) && await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral }); 
                
        if((await interaction.guild.members.cache.get(user.id).isCommunicationDisabled())) return embedServer.setDescription(`:x: ${user} est déjà réduit(e) au silence !`).setColor(Colors.Red) && await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
                
        if(interaction.user.id === user.id) return embedServer.setDescription(`:x: Vous ne pouvez pas vous réduire au silence !`).setColor(Colors.Red) && await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
                
        if(interaction.client.user.id === user.id) return embedServer.setDescription(`:x: Vous ne pouvez pas me réduire au silence.`).setColor(Colors.Red) && await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
               
        if(interaction.member.roles.highest.comparePositionTo(interaction.guild.members.cache.get(user.id).roles.highest) <= 0) return embedServer.setDescription(`:x: Vous ne pouvez pas réduire au silence ${user} car il/elle a un rôle égal ou supérieur au vôtre !`).setColor(Colors.Red) && await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
                
        if(interaction.guild.members.cache.get(interaction.client.user.id).roles.highest.comparePositionTo(interaction.guild.members.cache.get(user.id).roles.highest) <= 0) return embedServer.setDescription(`:x: Je n'ai pas la permission de réduire au silence ${user} !`).setColor(Colors.Red) && await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
                
        if(!interaction.guild.members.cache.get(user.id).moderatable) return embedServer.setDescription(`:x: ${user} ne peux pas être exclu(e) !`).setColor(Colors.Red) && await interaction.reply({ embeds: [embedServer], flags: MessageFlags.Ephemeral }); 

        let ID = await functions.punishmentsId("MUTE");
        await db.query(`INSERT INTO punishments (punishment_id, guild, user, moderator, reason, punish_date, end_date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [ID, interaction.guild.id, user.id, interaction.user.id, reason ? `${reason}` : 'Aucune raison fournie.', Date.now(), Date.now() + ms(duration), 'ACTIVE'])

        embedServer.setTitle(`${user.displayName} a été réduit(e) au silence.`).setThumbnail(user.displayAvatarURL(), {size: 128}).setColor(Colors.Orange).setTimestamp();

        embedServer.addFields({
                name: ``,
                value: `**ID :** \`${ID}\`\n**Modérateur :** ${interaction.user}\n**Date de la sanction :** <t:${Math.floor(Date.now() / 1000)}:f>\n**Fin prévue le :** <t:${Math.floor((Date.now() + ms(duration))/1000)}:f>`,
                inline: false
            },
            {
                name: `Raison :`,
                value: `> ${reason || 'Aucune raison fournie.'}`,
                inline: false
            });

        await interaction.reply({ embeds: [embedServer] });

        embedUser.setTitle(`:warning: Santion`).setColor(Colors.Orange).setDescription(`**Vous avez été réduit(e) au silence.**`).setThumbnail(interaction.guild.iconURL(), {size: 128}).setTimestamp()
                
        embedUser.addFields({
                name: ``,
                value: `**ID :** \`${ID}\`\n**Modérateur :** ${interaction.user}\n**Date de la sanction :** <t:${Math.floor(Date.now() / 1000)}:f>\n**Fin prévue le :** <t:${Math.floor((Date.now() + ms(duration))/1000)}:f>`,
                inline: false
            },
            {
                name: `Raison :`,
                value: `> ${reason || 'Aucune raison fournie.'}`,
                inline: false
            });
        try{await user.send({ embeds: [embedUser] })} catch (err) {console.log(err)}
        
        await interaction.guild.members.cache.get(user.id).timeout(ms(duration), reason)
    }
}