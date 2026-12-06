const { Events, InteractionType, MessageFlags, EmbedBuilder } = require ('discord.js')

module.exports = {

    name: Events.InteractionCreate,
    once: false,

    async run (client, interaction) {

        if(interaction.type === InteractionType.ApplicationCommand) {

            const command = client.commands.get(interaction.commandName);
            if(!command) return;

            const owner = '850027307401740350';

            if(command.ownerOnly && interaction.user.id !== owner) {

                return await interaction.reply({ content: `:x: Cette commande est réservée aux utilisateurs autorisés.`, flags: MessageFlags.Ephemeral });
            };
            
            try {
                
                client.db.query(`SELECT * FROM blacklist WHERE user = ?`, [interaction.user.id], async (err, req) => {
                    if (err) {
                        return console.error(err);
                    }

                    if (req && req.length >= 1) {
                        return await interaction.reply({
                            embeds: [
                                new EmbedBuilder().setColor('#FF0000').setDescription(`:warning: L'utilisation de Nexus a été restreinte sur votre compte.`)
                            ],
                            flags: MessageFlags.Ephemeral
                        });
                    }

                    await command.run(interaction, client.db, client.functions);
                })
            } catch (error) {
                    
                console.error(error);
                return await interaction.reply({ content: "Une erreur est survenue lors de l'exécution de la commande.", flags: MessageFlags.Ephemeral });
            };

        }
    }
};