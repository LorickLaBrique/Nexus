const { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType, EmbedBuilder, MessageFlags, Colors, ChannelType } = require('discord.js');
const ms = require('ms');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('quarantine')
        .setDescription('Mettre en quarantaine un utilisateur.')
        .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
        .setContexts(InteractionContextType.Guild)
        .addSubcommand(cmd => cmd
            .setName('send')
            .setDescription('Envoyer l\'utilisateur en quarantaine.')
            .addUserOption(option => option
                .setName('user')
                .setDescription('Veuillez spécifier un utilisateur.')
                .setRequired(true)
            )
            .addStringOption(option => option
                .setName('duration')
                .setDescription('Veuillez spécifier la durée (Exemple 10m, 1h, 1d | max 28d)')
                .setRequired(true)
            )
            .addStringOption(option => option
                .setName('reason')
                .setDescription('Quelle est la raison de la mise en quarantaine ?')
                .setRequired(false)
            ))
        .addSubcommand(cmd => cmd
            .setName('settings')
            .setDescription('Configurer le système de quarantaine.')
            .addChannelOption(option => option
                .setName('channel')
                .setDescription('Veuillez spécifier le salon de quarantaine.')
                .setRequired(true)
            )
        ),

    async run(interaction, db, functions) {

        const cmd = interaction.options.getSubcommand();

        let embedServer = new EmbedBuilder();
        let embedUser = new EmbedBuilder();

        switch(cmd){

            case 'send': {

                await interaction.deferReply({ flags: MessageFlags.Ephemeral });

                const user = interaction.options.getUser('user')
                const durationMs = ms(interaction.options.getString('duration'))
                const reason = interaction.options.getString('reason')

                if (!durationMs || isNaN(durationMs) || durationMs > 2419200000 || durationMs < 1000) {
                    embedServer.setDescription(`:x: Format de durée invalide (max 28j, ex: 1d, 2h).`);
                    return await interaction.followUp({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
                }

                const member = await interaction.guild.members.fetch(user.id)
                if (!member) {
                    embedServer.setDescription(`:x: l'utilisateur introuvable sur le serveur.`);
                    return await interaction.followUp({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
                }

                if (user.id === interaction.user.id) return interaction.followUp({ content: ":x: Vous ne pouvez pas vous sanctionner.", flags: MessageFlags.Ephemeral });
                if (user.bot) {
                    embedServer.setDescription(`:x: Vous ne pouvez pas sanctionner un bot.`);
                    return await interaction.followUp({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
                }

                if (!member.kickable) {
                    embedServer.setDescription(`:x: Je ne peux pas sanctionner ce membre.`);
                    return await interaction.followUp({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
                }

                db.query(`SELECT quarantine_channel_id FROM guilds WHERE guild_id = ?`, [interaction.guild.id], async (err, req) => {

                    if (err || !req || req.length === 0 || !req[0].quarantine_channel_id) {

                        embedServer.setDescription(`:x: Le système de quarantaine n'est pas configuré sur ce serveur.`)
                        return await interaction.followUp({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
                    }

                    const channel = interaction.guild.channels.cache.get(req[0].quarantine_channel_id);
                    if (!channel) {
                        embedServer.setDescription(`:x: Le salon configuré est introuvable. Veuillez vérifier la configuration.`);
                        return await interaction.followUp({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
                    }

                    try {
                        let quarantineRole = interaction.guild.roles.cache.find(r => r.name === "Quarantaine");
                        if (!quarantineRole) {
                            quarantineRole = await interaction.guild.roles.create({
                                name: "Quarantaine",
                                colors: { primaryColor: Colors.Grey },
                                reason: "Auto-quarantine system",
                                hoist: true,
                                permissions: []
                            });
                        }

                        await channel.permissionOverwrites.edit(quarantineRole, {
                            SendMessages: false,
                            ViewChannel: true,
                            ReadMessageHistory: true,
                            CreateInstantInvite: false,
                            CreatePrivateThreads: false,
                            CreatePublicThreads: false,
                            ChangeNickname: false,
                            AddReactions: false,
                            AttachFiles: false,
                            PinMessages: false,
                        });

                        const oldRoles = member.roles.cache.map(r => r.id).filter(id => id !== interaction.guild.id);
                        const rolesString = JSON.stringify(oldRoles);
                        const ID = await functions.punishmentsId("QUARANTINE");
                        const now = Date.now();
                        const end = now + durationMs;

                        db.query(`INSERT INTO quarantines (guild_id, user_id, old_roles) VALUES (?, ?, ?)`, [interaction.guild.id, user.id, rolesString]);

                        db.query(`INSERT INTO punishments (punishment_id, guild, user, moderator, reason, punish_date, end_date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [ID, interaction.guild.id, user.id, interaction.user.id, reason ? reason : "Aucune raison fournie", now, end, 'ACTIVE']);

                        await member.roles.set([quarantineRole.id]);

                        embedServer.setTitle(":warning: Quarantaine")
                            .setDescription(`${user} a été placé(e) en quarantaine.`)
                            .addFields({ 
                                name: ``, 
                                value: `**ID :** \`${ID}\`\n**Modérateur :** ${interaction.user}\n**Fin prévue :** <t:${Math.floor(end/1000)}:R>`, 
                                inline: false
                            },
                            {
                                name: `Raison :`,
                                value: `> ${reason || 'Aucune raison fournie.'}`,
                                inline: false
                            })
                            .setColor(Colors.Orange)
                            .setTimestamp();

                        await interaction.channel.send({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
                        await interaction.deleteReply();

                        embedUser.setTitle(`:warning: Santion`).setColor(Colors.Orange).setDescription(`**Vous avez été placé(e) en quarantaine.**`).setThumbnail(interaction.guild.iconURL(), {size: 128}).setTimestamp()
                        
                        embedUser.addFields({
                                name: ``,
                                value: `**ID :** \`${ID}\`\n**Modérateur :** ${interaction.user}\n**Date de la sanction :** <t:${Math.floor(Date.now() / 1000)}:f>\n**Fin prévue le :** <t:${Math.floor(end/1000)}:f>`,
                                inline: false
                            },
                            {
                                name: `Raison :`,
                                value: `> ${reason || 'Aucune raison fournie.'}`,
                                inline: false
                            });
                        try{await user.send({ embeds: [embedUser] })} catch (err) {console.log(err)}

                    } catch (error) {

                        console.error(error);
                        embedServer.setTitle(null).setDescription(`:x: Une erreur est survenue lors de l'exécution de la commande.`);
                        return await interaction.editReply({ embeds: [embedServer] });
                    }
                });
                break;
            }

            case 'settings': {

                await interaction.deferReply({ flags: MessageFlags.Ephemeral });

                const channel = interaction.options.getChannel('channel');
                if (!channel || channel.type !== ChannelType.GuildText) {
                    embedServer.setDescription(`:x: Veuillez spécifier un salon textuel valide.`);
                    return await interaction.editReply({ embeds: [embedServer] });
                }

                db.query(`UPDATE guilds SET quarantine_channel_id = ? WHERE guild_id = ?`, [channel.id, interaction.guild.id], async (err, req) => {
                    if(err) {
                        embedServer.setDescription(`:x: Une erreur est survenue lors de la configuration du système de quarantaine.`);
                        return await interaction.editReply({ embeds: [embedServer] });
                    }
                    embedServer.setDescription(`:white_check_mark: Le système de quarantaine a été configuré avec succès dans le salon ${channel}.`).setColor(Colors.Green);
                    return await interaction.editReply({ embeds: [embedServer] });
                });
                break;
            }
        }
    }
};