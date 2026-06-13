// src/test/setup.ts
//
// Global test setup, loaded once by vitest (see vitest.config.ts → setupFiles).
//   - extends `expect` with jest-dom matchers (toBeInTheDocument, ...),
//   - starts/stops the MSW server and resets handlers between tests,
//   - auto-cleans the React Testing Library DOM after each test.

import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";
import { server } from "./msw/server";

// `error` → fail tests that hit an un-mocked endpoint (catches typos early).
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));

afterEach(() => {
  cleanup();
  server.resetHandlers();
});

afterAll(() => server.close());
