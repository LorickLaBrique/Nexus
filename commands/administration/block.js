const { SlashCommandBuilder, InteractionContextType, MessageFlags, EmbedBuilder } = require('discord.js');

module.exports = {

    data: new SlashCommandBuilder()
        .setName('block')
        .setDescription(`Restreindre l'accès aux commandes de Naxus à un utilisateur.`)
        .setDefaultMemberPermissions(null)
        .setContexts(InteractionContextType.Guild, InteractionContextType.BotDM)
        .addSubcommand(cmd => cmd
            .setName('add')
            .setDescription(`Ajouter un utilisateur à la liste des utilisateurs bloqués.`)
            .addUserOption(option => option
                .setName('user')
                .setDescription(`Veuillez spécifier un utilisateur.`)
                .setRequired(true)
            )
        )
        .addSubcommand(cmd => cmd
            .setName('remove')
            .setDescription(`Retirer un utilisateur de la liste des utilisateurs bloqués.`)
            .addUserOption(option => option
                .setName('user')
                .setDescription(`Veuillez spécifier un utilisateur.`)
                .setRequired(true)
            )
        )
        .addSubcommand(cmd => cmd
            .setName('list')
            .setDescription(`Afficher la liste des utilisateurs bloqués.`)
        ),
    
    ownerOnly: true,

    async run(interaction, db) {
    
        const cmd = interaction.options.getSubcommand();
        const user = interaction.options.getUser('user');
        const reason = interaction.options.getString('reason');

        switch(cmd) {

            case 'add': 

                if(interaction.user.id === user.id) return await interaction.reply({ embeds: [new EmbedBuilder().setDescription(`:x: Il est impossible de vous blacklist.`)], flags: MessageFlags.Ephemeral}) 
                db.query(`SELECT * FROM blacklist WHERE user = ?`, [user.id], async (err, req) => {

                    if(req.length === 0) {
                        db.query(`INSERT INTO blacklist (user, reason, date) VALUES (?, ?, ?)`, [user.id, reason ? reason : 'Aucune raison spécifiée.', Date.now()], async (err, req) => {
                            if(err) {
                                console.error(err);
                                return await interaction.reply({ embeds: [new EmbedBuilder().setDescription(`:x: Une erreur est survenue lors de l'ajout de ${user} à la blacklist.`)], flags: MessageFlags.Ephemeral });
                            } else {
                                return await interaction.reply({ embeds: [new EmbedBuilder().setDescription(`:white_check_mark: L'utilisateur ${user} a été ajouté à la blacklist.`)], flags: MessageFlags.Ephemeral });
                            }
                        });
                    } else {
                        return await interaction.reply({ embeds: [new EmbedBuilder().setDescription(`:x: ${user} est déjà blacklisté.`)], flags: MessageFlags.Ephemeral });
                    }
                });
                break;
                
            case 'remove':

                db.query(`SELECT * FROM blacklist WHERE user = ?`, [user.id], async (err, req) => {
                    if(req.length === 0) {
                        return await interaction.reply({ embeds: [new EmbedBuilder().setDescription(`:x: ${user} n'est pas blacklisté.`)], flags: MessageFlags.Ephemeral });
                    } else {
                        db.query(`DELETE FROM blacklist WHERE user = ?`, user.id, async (err, req) => {
                            if(err) {
                                console.error(err);
                                return await interaction.reply({ embeds: [new EmbedBuilder().setDescription(`:x: Une erreur est survenue lors du retrait de ${user} à la blacklist.`)], flags: MessageFlags.Ephemeral });
                            } else {
                                return await interaction.reply({ embeds: [new EmbedBuilder().setDescription(`:white_check_mark: L'utilisateur ${user} a été retiré de la blacklist.`)], flags: MessageFlags.Ephemeral });
                            }
                        });
                    }
                });
                break;

            case 'list':
                
                break;
        }
    }
}