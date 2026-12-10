// Metro: the app compiles TuneMate's shared code (../packages/core) from source, the same files the website uses.
// The tsconfig "paths" entry maps `@tunemate/core/*` to it; Metro must also watch the folder, since it sits
// outside this project. Core has zero runtime dependencies, so nothing is resolved from the web's node_modules.
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
config.watchFolders = [...(config.watchFolders ?? []), path.resolve(__dirname, "../packages/core")];

module.exports = config;
