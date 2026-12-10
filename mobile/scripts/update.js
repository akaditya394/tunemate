/**
 * Publish an over-the-air update: `npm run update:preview -- "message"` (or update:production).
 * APP_ENV must match the build's flavour, because it changes the app config and so the runtime fingerprint;
 * eas.json sets it for builds, but `eas update` doesn't read build profiles, so this sets it here.
 */
const { spawnSync } = require("node:child_process");

const [channel, message] = process.argv.slice(2);
if (!["preview", "production"].includes(channel) || !message) {
  console.error('Usage: npm run update:<preview|production> -- "what changed"');
  process.exit(1);
}
// Through a shell (npx is a .cmd on Windows), so the message is quoted as one argument.
const r = spawnSync(
  "npx",
  ["eas-cli", "update", "--channel", channel, "--environment", channel, "--platform", "android", "--message", JSON.stringify(message.replace(/"/g, "")), "--non-interactive"],
  { stdio: "inherit", shell: process.platform === "win32", env: { ...process.env, APP_ENV: channel } },
);
process.exit(r.status ?? 1);
