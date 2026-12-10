import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

const config = [
  { ignores: [".next/**", "node_modules/**", "mobile/**", "next-env.d.ts", "scripts/_*.ts"] },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      // Responses from YouTube, Spotify and Google are parsed loosely on purpose; flag new `any`s without failing CI.
      "@typescript-eslint/no-explicit-any": "warn",
      // A leading underscore marks a value that is deliberately unused (destructuring it away).
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", destructuredArrayIgnorePattern: "^_" }],
    },
  },
];

export default config;
