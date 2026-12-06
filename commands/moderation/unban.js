const  { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType, MessageFlags, EmbedBuilder, Colors, messageLink, CommandInteractionOptionResolver } = require ('discord.js')

module.exports = {

    data: new SlashCommandBuilder()
        .setName('unban')
        .setDescription('Unban an user')
        .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
        .setContexts(InteractionContextType.Guild)
        .addStringOption(option => option
            .setName('user')
            .setDescription('Quel utilisateur voulez-vous débannir ? (Indiquez son ID ou son nom d\'utilisateur)')
            .setRequired(true)
        )
        .addStringOption(option => option
            .setName('reason')
            .setDescription('Donnez une raison de pourquoi vous souhaitez débannir cet utilisateur.')
            .setRequired(false)
        ),

    async run (interaction, db) {

        const embed = new EmbedBuilder();
        
        const user = interaction.options.getString('user');
        if(!user) return embed.setDescription(`:x: Vous devez spécifier un utilisateur à débannir !`).setColor(Colors.Red) && await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
        
        let reason = interaction.options.getString('reason');

        await interaction.guild.bans.fetch().then(async bans => {

            if (bans.size === 0) {
                embed.setDescription(`:x: Il n'y a aucun bannissement sur ce serveur !`).setColor(Colors.Red);
                return await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
            }
            let bannedUser = bans.find(ban => ban.user.username === user || ban.user.id === user);
            if (!bannedUser) {
                embed.setDescription(`:x: Cet utilisateur n'est actuellement pas banni !`).setColor(Colors.Red);
                return await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
            }
            
            db.query(`SELECT * FROM punishments WHERE guild = ? AND user = ? AND status = 'ACTIVE' AND punishment_id LIKE 'BAN-%' ORDER BY punish_date DESC LIMIT 1`, [interaction.guild.id, bannedUser.user.id], async (err, req) => {
            
                if (req && req.length > 0) {
                    db.query(`UPDATE punishments SET status = 'REVOKED' WHERE punishment_id = ?`, [req[0].punishment_id]);
                }

                await interaction.guild.bans.remove(bannedUser.user.id, reason);

                embed.setDescription(`:white_check_mark: ${bannedUser.user.tag} a été **débanni(e)** par ${interaction.user}${reason ? ` pour la raison suivante : **${reason}**` : "."}`).setColor(Colors.Green);
                await interaction.reply({ embeds: [embed] });
            });
        })
    }
}