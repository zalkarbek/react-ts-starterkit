import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

// Dedicated vitest config. We DON'T load the React Router vite plugin here —
// it's for the dev/build server, not unit tests. We only need the React plugin
// (JSX/Fast Refresh transform) plus the `@` alias to match the app.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    globals: false, // we import { describe, it, expect } from "vitest" explicitly
    setupFiles: ["./src/test/setup.ts"],
    // Tests run against the HTTP transport so MSW can intercept (the app default
    // is the `demo` transport, which would bypass the network).
    env: {
      VITE_API_TRANSPORT: "http",
      VITE_API_URL: "http://localhost:3000/api",
    },
    css: false,
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.{test,spec}.{ts,tsx}", "src/test/**", "src/**/*.d.ts"],
    },
  },
});
