const { DISCORD_APP_ID: app, DISCORD_BOT_TOKEN: token, DISCORD_GUILD_ID: guild } = process.env;
if (!app || !token) {
  console.error("Set DISCORD_APP_ID and DISCORD_BOT_TOKEN in .env.local first.");
  process.exit(1);
}
const where = guild ? `guilds/${guild}/commands` : "commands";
const res = await fetch(`https://discord.com/api/v10/applications/${app}/${where}`, {
  method: "PUT",
  headers: { Authorization: `Bot ${token}`, "Content-Type": "application/json" },
  body: JSON.stringify([
    {
      name: "wrapped",
      description: "How many people have used Commit Wrapped",
      type: 1,
      default_member_permissions: "32",
      contexts: [0],
    },
  ]),
});
console.log(res.ok ? "Added /wrapped. Type it in your server." : `Discord said ${res.status}: ${await res.text()}`);
