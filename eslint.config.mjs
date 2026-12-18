import { defineConfig, globalIgnores } from "eslint/config"
import tseslint from "typescript-eslint"
import nextVitals from "eslint-config-next/core-web-vitals"
import nextTs from "eslint-config-next/typescript"

export default defineConfig([
  {
    files: ["apps/web/**/*.{js,jsx,ts,tsx}"],
    settings: { next: { rootDir: "apps/web" } },
    extends: [...nextVitals, ...nextTs],
    rules: { "@next/next/no-html-link-for-pages": "off" },
  },
  {
    files: ["apps/api/**/*.ts", "packages/**/*.ts"],
    extends: [...tseslint.configs.recommended],
  },
  globalIgnores([
    "**/node_modules/**",
    "**/.next/**",
    "**/dist/**",
    "**/build/**",
    "**/.turbo/**",
    "apps/web/next-env.d.ts",
    "apps/api/src/generated/**",
  ]),
])
