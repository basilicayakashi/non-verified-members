require('dotenv').config();
const { Client, GatewayIntentBits, PermissionsBitField } = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
  ],
});

const TOKEN = process.env.DISCORD_TOKEN;
const GUILD_ID = process.env.GUILD_ID;
const UNVERIFIED_ROLE_ID = process.env.UNVERIFIED_ROLE_ID;

function hasNoUsefulRole(member) {
  return member.roles.cache.size === 1; // seulement @everyone
}

client.once('ready', async () => {
  console.log(`Connecté en tant que ${client.user.tag}`);
  console.log('Serveurs visibles par le bot :');

  for (const guild of client.guilds.cache.values()) {
    console.log(`- ${guild.name} (${guild.id})`);
  }

  const guild = client.guilds.cache.get(GUILD_ID);

  if (!guild) {
    console.error(`Serveur introuvable pour GUILD_ID=${GUILD_ID}`);
    return;
  }

  try {
    console.log('Récupération des membres...');
    await guild.members.fetch();
    console.log(`Membres en cache : ${guild.members.cache.size}`);

    const botMember = guild.members.me;
    const targetRole = guild.roles.cache.get(UNVERIFIED_ROLE_ID);

    if (!targetRole) {
      console.error(`Rôle introuvable pour UNVERIFIED_ROLE_ID=${UNVERIFIED_ROLE_ID}`);
      return;
    }

    if (!botMember.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
      console.error("Le bot n'a pas la permission Gérer les rôles.");
      return;
    }

    if (botMember.roles.highest.position <= targetRole.position) {
      console.error("Le rôle du bot doit être au-dessus du rôle UNVERIFIED.");
      return;
    }

    let count = 0;

    for (const [, member] of guild.members.cache) {
      if (member.user.bot) continue;

      const alreadyHasUnverified = member.roles.cache.has(UNVERIFIED_ROLE_ID);

      if (hasNoUsefulRole(member) && !alreadyHasUnverified) {
        try {
          await member.roles.add(
            UNVERIFIED_ROLE_ID,
            'Rattrapage auto du rôle unverified'
          );
          console.log(`Rôle ajouté à ${member.user.tag}`);
          count++;
        } catch (err) {
          console.error(`Impossible d'ajouter le rôle à ${member.user.tag}:`, err.message);
        }
      }
    }

    console.log(`Rattrapage terminé : ${count} membres mis en @unverified`);
  } catch (err) {
    console.error('Erreur pendant le rattrapage :', err);
  }
});

client.on('guildMemberAdd', async (member) => {
  try {
    if (member.user.bot) return;

    if (hasNoUsefulRole(member) && !member.roles.cache.has(UNVERIFIED_ROLE_ID)) {
      await member.roles.add(
        UNVERIFIED_ROLE_ID,
        'Attribution auto du rôle unverified'
      );
      console.log(`@unverified ajouté à ${member.user.tag}`);
    }
  } catch (err) {
    console.error(`Erreur sur guildMemberAdd pour ${member.user.tag}:`, err);
  }
});

client.login(TOKEN);