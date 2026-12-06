import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  // CommonJS config files (Tailwind, PostCSS) load their plugins with require().
  { files: ["*.config.cjs"], rules: { "@typescript-eslint/no-require-imports": "off" } },
  globalIgnores([".next/**", "out/**", "build/**", "dist/**", ".vinext/**", ".cloudflare/**", "next-env.d.ts"]),
]);
