import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    setupFiles: ["tests/setup.ts"],
    // Placeholders only. Real keys in .env.local are never loaded by the tests.
    env: {
      OPENAI_API_KEY: "test-openai-key",
      OPENAI_BASE_URL: "https://api.openai.com/v1",
      UNSPLASH_ACCESS_KEY: "test-unsplash-key",
      NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: "test-google-key",
    },
  },
});
