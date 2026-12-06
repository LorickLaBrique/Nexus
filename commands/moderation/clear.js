const { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType, MessageFlags, ChannelType, inlineCode, EmbedBuilder, Colors, CommandInteractionOptionResolver } = require ('discord.js');

module.exports = {

    data: new SlashCommandBuilder()
        .setName('clear')
        .setDescription('Effacer des messages.')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
        .setContexts(InteractionContextType.Guild)
        .addIntegerOption(option => option
            .setName('amount')
            .setDescription('Veuillez spécifier le nombre de messages à supprimer (1-99)')
            .setRequired(true),
        )
        .addUserOption(option => option
            .setName('user')
            .setDescription('Souhaitez-vous supprimer les messages d\'un utilisateur en particulier ?')
            .setRequired(false),
        ),

    async run (interaction) {

        let amount = interaction.options.getInteger("amount");
        if(!amount) return await interaction.reply({ content: `:x: Veuillez spécifier le nombre de message à supprimer !`, flags: MessageFlags.Ephemeral });
        if(amount < 1) return await interaction.reply({ content: `:x: Vous devez spécifier un nombre supérieur ou égal à 1 !`, flags: MessageFlags.Ephemeral });
        if(amount > 99) return await interaction.reply({ content: `:x: Vous devez spécifier un nombre inférieur ou égal à 99 !`, flags: MessageFlags.Ephemeral });

        const user = interaction.options.getUser("user");
        const messages = await interaction.channel.messages.fetch({ limit: amount + 1 })

        const embed = new EmbedBuilder()
            .setColor(Colors.Green);

        const filtered = [];
        let toOldMessages = 0;
        const fourteenDays = 14 * 24 * 60 * 60 * 1000;

        let i = 0;
        (await messages).filter((msg) => {

            if(amount > i) {

                if(user && msg.author.id !== user.id) return;
                if (Date.now() - msg.createdTimestamp > fourteenDays) {
                    toOldMessages++;
                } else {
                    filtered.push(msg);
                    i++;
                }
            }
        });

        await interaction.channel.bulkDelete(filtered).then(async messages => {
            
            embed.setDescription(`:white_check_mark: ${messages.size} message(s) ${user ? `de ${user}` : ``} ont été supprimés.${(toOldMessages - 1) > 0 ? `\n:warning: ${toOldMessages - 1} message(s) trop ancien(s) n'ont pas été supprimés.` : ``}`);
            await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
        })
    }
}