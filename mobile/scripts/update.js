/**
 * Publish an over-the-air update: `node scripts/update.js preview "what changed"` (or production).
 * Run it with node, not as an npm script: package.json scripts are part of the runtime fingerprint, so adding one
 * would make every installed build stop accepting updates.
 * APP_ENV must match the build's flavour, because it changes the app config and so the runtime fingerprint;
 * eas.json sets it for builds, but `eas update` doesn't read build profiles, so this sets it here.
 */
const { spawnSync } = require("node:child_process");

const [channel, message] = process.argv.slice(2);
if (!["preview", "production"].includes(channel) || !message) {
  console.error('Usage: node scripts/update.js <preview|production> "what changed"');
  process.exit(1);
}
// Through a shell (npx is a .cmd on Windows), so the message is quoted as one argument.
const r = spawnSync(
  "npx",
  ["eas-cli", "update", "--channel", channel, "--environment", channel, "--platform", "android", "--message", JSON.stringify(message.replace(/"/g, "")), "--non-interactive"],
  { stdio: "inherit", shell: process.platform === "win32", env: { ...process.env, APP_ENV: channel } },
);
process.exit(r.status ?? 1);
