const { SlashCommandBuilder, PermissionFlagsBits, ChannelType, EmbedBuilder, Colors, MessageFlags, Role, RoleManager } = require('discord.js')

module.exports = {

    data: new SlashCommandBuilder()
        .setName('verification')
        .setDescription(`Gérer le système de vérification.`)
        .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
        .addSubcommand(cmd => cmd
            .setName('activate')
            .setDescription('Activer le système de vérification (captcha).')
            .addChannelOption(option => option
                .setName('channel')
                .setDescription('Veuillez spécifier le salon dans lequel la vérification sera effectuée.')
                .setRequired(false)
            ).addRoleOption(option => option
                .setName('role')
                .setDescription('Quel rôle le système doit attribuer à l\'utilisateur après la vérification ?')
                .setRequired(false)
            )
        ).addSubcommand(cmd => cmd
            .setName('deactivate')
            .setDescription('Désactiver le système de vérification.')
        ),

    async run (interaction, db) {

        const cmd = interaction.options.getSubcommand()
        let embed = new EmbedBuilder()
        await interaction.deferReply({ flags: MessageFlags.Ephemeral })

        switch(cmd) {

            case 'activate':

                let role = interaction.options.getRole('role')
                if(!role) {
                    role = await interaction.guild.roles.create({
                        name: `Vérifié(e)`,
                        reason: `Création du rôle automatique car rôle non spécifié lors de la mise en place du système de vérification.`,
                        colors: {
                            primaryColor: Colors.Grey
                        }
                    })
                }
                let channel = interaction.options.getChannel('channel')
                if(!channel) {
                    try {

                        channel = await interaction.guild.channels.create({ 
                            name: `🔐vérification`,
                            type: ChannelType.GuildText, 
                            reason: `Création automatique du salon de vérification (salon non spécifié à l'activation du système)`,
                            permissionOverwrites: [
                                {
                                    id: interaction.guild.id,
                                    allow: [PermissionFlagsBits.SendMessages, PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory]
                                },
                                {
                                    id: role.id,
                                    deny: [PermissionFlagsBits.ViewChannel]
                                },
                            ],
                        })

                    } catch (err) {
                        console.log(err)
                        embed.setDescription(`:x: Le salon de vérification n'a pas pu être créé automatiquement. Veuillez vérifier les permissions du bot.`).setColor(Colors.Red)
                        return await interaction.followUp({ embeds: [embed] })
                    }
                }

                db.query(`UPDATE guilds SET captcha_channel_id = ?, captcha_role_id = ? WHERE guild_id = ?`, [channel.id, role.id, interaction.guild.id], async (err, req) => {
                    if(err) {
                        console.log(err)
                        embed.setDescription(`:x: Une erreur est survenue durant la mise en place du système de vérification.`)
                        return await interaction.followUp({ embeds: [embed] })
                    }

                    if(!req || req.affectedRows === 0) {
                        embed.setDescription(`:x: Le serveur n'est pas encore renseigné dans la base de données.`)
                        return await interaction.followUp({ embeds: [embed] })
                    }

                    embed.setDescription(`:white_check_mark: Le système de vérification a bien été activé dans le salon ${channel} et donnera le rôle ${role} !`).setColor(Colors.Green)
                    await interaction.followUp({ embeds: [embed] })
                })

                break;

            case 'deactivate':

                db.query(`SELECT * FROM guilds WHERE guild_id = ? AND captcha_channel_id IS NOT NULL`, [interaction.guild.id], async (err, req) => {
                    if(err) {
                        console.log(err)
                        embed.setDescription(`:x: Une erreur est survenue durant la suppression du système de vérification sur le serveur.`)
                        return await interaction.followUp({ embeds: [embed] })
                    }

                    if(!req || req.length === 0) {
                        embed.setDescription(`:x: Le système de vérification n'est pas en service sur ce serveur.`)
                        await interaction.followUp({ embeds: [embed] })
                    }

                    const { captcha_channel_id: channelId, captcha_role_id: roleId } = req[0];

                    try {
                        if (channelId && interaction.guild.channels.cache.has(channelId)) {
                            await interaction.guild.channels.delete(channelId, `Désactivation du système de vérification.`);
                        }

                        if (roleId && roleId !== interaction.guild.id && interaction.guild.roles.cache.has(roleId)) {
                            await interaction.guild.roles.delete(roleId, `Désactivation du système de vérification.`);
                        }
                    } catch (err) {
                        console.log(err)
                        embed.setDescription(`Une erreur est survenue durant la suppression automatique du salon/rôle de vérification`)
                        return await interaction.followUp({ embeds: [embed] })
                    }

                    db.query(`UPDATE guilds SET captcha_channel_id = ?, captcha_role_id = ? WHERE guild_id = ?`, [null, null, interaction.guild.id], async (err, req) => {
                        if(err || !req || req.affectedRows === 0) {
                            console.log(err)
                            embed.setDescription(`:x: Une erreur est survenue durant la suppression du système de vérification sur le serveur.`)
                            return await interaction.followUp({ embeds: [embed] })
                        }

                        embed.setDescription(`:white_check_mark: Le système de vérification a bien été désactivé !`).setColor(Colors.Green)
                        await interaction.followUp({ embeds: [embed] })
                    })
                })

                break;
        }
    }
}