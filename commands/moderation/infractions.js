const { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType, MessageFlags, EmbedBuilder, Colors, Message } = require('discord.js');

module.exports = {

    data: new SlashCommandBuilder()
        .setName('infractions')
        .setDescription('Liste les sanctions d\'un utilisateur.')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .setContexts(InteractionContextType.Guild)
        .addSubcommand(cmd => cmd
            .setName('list')
            .setDescription('Afficher la liste des infractions de l\'utilisateur.')
            .addUserOption(option => option
                .setName('user')
                .setDescription('Pour quel utilisateur voulez-vous voir les sanctions ?')
                .setRequired(true)
            )
        ).addSubcommand(cmd => cmd
            .setName('purge')
            .setDescription('Purger les infractions de l\'utilisateur.')
            .addUserOption(option => option
                .setName('user')
                .setDescription('Pour quel utilisateur voulez-vous purger la liste des sanctions ?')
                .setRequired(true)
            )
        ).addSubcommand(cmd => cmd
            .setName('remove')
            .setDescription('Effacer une infraction spécifique d\'un utilisateur.')
            .addUserOption(option => option
                .setName('user')
                .setDescription('Pour quel utilisateur voulez-vous purger la liste des sanctions ?')
                .setRequired(true)
            ).addStringOption(option => option
                .setName('id')
                .setDescription('Veuillez spécifier l\'identifiant de la sanction.')
                .setRequired(true)
            )
        ),
    
    async run(interaction, db) {

        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        const cmd = interaction.options.getSubcommand();
        const user = interaction.options.getUser('user')
        if(!user) return interaction.followUp({ content: `:x: Vous devez spécifier un utilisateur !`, flags: MessageFlags.Ephemeral });

        let embedServer = new EmbedBuilder().setColor(Colors.Purple);

        switch(cmd) {

            case 'list': 

                db.query(`SELECT * FROM punishments WHERE guild = ? AND user = ?`, [interaction.guild.id, user.id], async (err, req) => {
                    if (err || !req?.length) {
                        embedServer.setDescription(`:x: ${user} n'a commis aucune infraction.`);
                        return await interaction.followUp({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
                    }

                    // Plus récente -> plus ancienne (pour plus ancienne -> plus récente : a - b)
                    req.sort((a, b) => Number(b.punish_date) - Number(a.punish_date));

                    const perPage = 3;
                    const totalPages = Math.ceil(req.length / perPage);
                    let currentPage = 0;

                    const {
                        ActionRowBuilder,
                        ButtonBuilder,
                        ButtonStyle,
                        ComponentType
                    } = require('discord.js');

                    const buildPageEmbed = (pageIndex) => {
                        const pageEmbed = new EmbedBuilder()
                            .setColor(Colors.Purple)
                            .setTitle(`Infractions de ${user.displayName}`)
                            .setThumbnail(user.displayAvatarURL())
                            .setFooter({
                                text: `Infractions de ${user.displayName} • Page ${pageIndex + 1}/${totalPages} (${req.length} au total)`
                            });

                        const start = pageIndex * perPage;
                        const items = req.slice(start, start + perPage);

                        for (const item of items) {
                            const cachedMod = interaction.client.users.cache.get(item.moderator);
                            const modDisplay = cachedMod ? `${cachedMod} (\`${item.moderator}\`)` : `<@${item.moderator}>`;

                            const startTimestamp = Math.floor(Number(item.punish_date) / 1000);
                            const endTimestamp = item.end_date ? `<t:${Math.floor(Number(item.end_date) / 1000)}:f>` : null;

                            const rawType = item.punishment_id.split('-')[0] || 'Inconnu';
                            const cleanType = rawType.charAt(0).toUpperCase() + rawType.slice(1).toLowerCase();

                            let state;
                            switch (item.status) {
                                case 'EXPIRED':
                                    state = 'Sanction expirée';
                                    break;
                                case 'REVOKED':
                                    state = `~~${endTimestamp ? `Fin prévue le ${endTimestamp}\n` : 'Sanction permanente'}~~ Sanction révoquée par un modérateur`;
                                    break;
                                case 'ACTIVE':
                                    state = endTimestamp ? `Fin prévue le ${endTimestamp}` : 'Sanction permanente';
                                    break;
                                default:
                                    state = 'Sanction permanente';
                                    break;
                            }

                            pageEmbed.addFields(
                                {
                                    name: '───────────────',
                                    value: `**Type :** ${cleanType}\n**ID :** \`${item.punishment_id}\`\n**Statut :** ${state}\n**Modérateur :** ${modDisplay}\n**Date de la sanction :** <t:${startTimestamp}:d> (<t:${startTimestamp}:R>)`,
                                    inline: false
                                },
                                {
                                    name: 'Raison :',
                                    value: `> ${item.reason || 'Aucune raison fournie.'}`,
                                    inline: false
                                }
                            );
                        }

                        return pageEmbed;
                    };

                    const buildButtonsRow = (pageIndex, disabled = false) => {
                        if (totalPages <= 1) return [];

                        const buttonsRow = new ActionRowBuilder().addComponents(
                            new ButtonBuilder()
                                .setCustomId('infractions_prev')
                                .setLabel('Précédent')
                                .setStyle(ButtonStyle.Secondary)
                                .setDisabled(disabled || pageIndex === 0),
                            new ButtonBuilder()
                                .setCustomId('infractions_next')
                                .setLabel('Suivant')
                                .setStyle(ButtonStyle.Secondary)
                                .setDisabled(disabled || pageIndex >= totalPages - 1)
                        );

                        return [buttonsRow];
                    };

                    try {
                        const replyMessage = await interaction.followUp({
                            embeds: [buildPageEmbed(currentPage)],
                            components: buildButtonsRow(currentPage, false),
                            flags: MessageFlags.Ephemeral
                        });

                        if (totalPages <= 1) return;

                        const collector = replyMessage.createMessageComponentCollector({
                            time: 120_000
                        });

                        collector.on('collect', async (compInteraction) => {
                            if (compInteraction.user.id !== interaction.user.id) {
                                return await compInteraction.reply({
                                    content: `:x: Seul l'auteur de la commande peut utiliser ces contrôles.`,
                                    flags: MessageFlags.Ephemeral
                                });
                            }

                            if (compInteraction.componentType === ComponentType.Button) {
                                if (compInteraction.customId === 'infractions_prev' && currentPage > 0) {
                                    currentPage--;
                                } else if (compInteraction.customId === 'infractions_next' && currentPage < totalPages - 1) {
                                    currentPage++;
                                }
                            }

                            await compInteraction.update({
                                embeds: [buildPageEmbed(currentPage)],
                                components: buildButtonsRow(currentPage, false)
                            });
                        });

                        collector.on('end', async () => {
                            await interaction.editReply({
                                components: buildButtonsRow(currentPage, true)
                            }).catch(() => {});
                        });
                    } catch (e) {
                        await interaction.editReply({ content: `:x: Une erreur est survenue.` }).catch(() => {});
                        return console.error(`[COMMAND] /infractions ${cmd} => Error:`, e);
                    }
                });
                
                break;
            
            case 'remove':
                
                const id = interaction.options.getString('id')
                db.query(`SELECT * FROM punishments WHERE guild = ? AND user = ? AND punishment_id = ?`, [interaction.guild.id, user.id, id], async (err, req) => {
                    if (err) {
                        console.error(err);
                        embedServer.setDescription(`:x: Une erreur est survenue lors de la recherche de l'infraction.`);
                        return await interaction.followUp({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
                    }

                    if (!req?.length) {
                        embedServer.setDescription(`:x: Il n'existe aucune infraction liée à ${user} avec l'identifiant donné.`);
                        return await interaction.followUp({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
                    }
                    
                    db.query(`DELETE FROM punishments WHERE guild = ? AND user = ? AND punishment_id = ?`, [interaction.guild.id, user.id, id], async (deleteErr) => {
                        if (deleteErr) {
                            console.error(deleteErr);
                            embedServer.setDescription(`:x: Impossible de supprimer l'infraction.`);
                            return await interaction.followUp({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
                        }

                        embedServer.setTitle(`Infractions de ${user.displayName}`)
                            .setDescription(`:white_check_mark: L'infraction \`${id}\` de ${user} a bien été supprimée.`)
                            .setFooter({ iconURL: user.displayAvatarURL(), text: `Infractions de ${user.displayName}` })
                            .setTimestamp();

                        return await interaction.followUp({ embeds: [embedServer], flags: MessageFlags.Ephemeral });
                    })
                })
                    
                break;
            
            case 'purge':
            
                db.query(`SELECT * FROM punishments WHERE guild = ? AND user = ?`, [interaction.guild.id, user.id], async (err, req) => {
                    if(err) {
                        embedServer.setDescription(`:x: Une erreur est survenue lors de la recherche des infractions de ${user}`)
                        return await interaction.followUp({ embeds: [embedServer], flags: MessageFlags.Ephemeral })
                    }
                    if(!req?.length) {
                        embedServer.setDescription(`:x: ${user} n'a commis aucune infraction.`)
                        return await interaction.followUp({ embeds: [embedServer], flags: MessageFlags.Ephemeral })
                    }

                    db.query(`DELETE FROM punishments WHERE guild = ? AND user = ?`, [interaction.guild.id, user.id], async (err, req) => {
                        if(err) {
                            embedServer.setDescription(`:x: Une erreur est survenue lors de la purge des infractions de ${user}`)
                            return await interaction.followUp({ embeds: [embedServer], flags: MessageFlags.Ephemeral })
                        }

                        embedServer.setTitle(`Infractions de ${user.displayName}`)
                            .setDescription(`:white_check_mark: Toutes les infractions de ${user} ont été effacées.`)
                            .setFooter({ iconURL: user.displayAvatarURL(), text: `Infractions de ${user.displayName}` })
                            .setTimestamp();

                        return await interaction.followUp({ embeds: [embedServer], flags: MessageFlags.Ephemeral })
                    })
                })

                break;
        }
    }
}