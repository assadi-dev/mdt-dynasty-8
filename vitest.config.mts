import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["**/tests/**/*.test.{ts,tsx}"],
    exclude: [
      "**/node_modules/**",
      "**/.next/**",
      "**/*.e2e.ts",
      // L'outil d'import de la V1 (Tauri) a son propre projet, ses propres tests et ses propres alias.
      "dynasty-backup/**",
    ],
  },
})
