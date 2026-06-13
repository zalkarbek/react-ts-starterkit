// src/test/msw/server.ts
//
// MSW server for the Node/vitest environment. Wired into the global test setup
// (src/test/setup.ts) so every test runs against the shared handlers, and any
// per-test override is reset between tests.

import { setupServer } from "msw/node";
import { handlers } from "./handlers";

export const server = setupServer(...handlers);
