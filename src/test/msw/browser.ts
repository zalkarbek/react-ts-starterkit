// src/test/msw/browser.ts
//
// OPTIONAL: MSW worker for running the app in the browser with mocked APIs
// (great for frontend-first development before the backend exists).
//
// To enable:
//   1) npx msw init public/ --save     (generates public/mockServiceWorker.js)
//   2) in main/root, during dev:
//        if (env.VITE_API_TRANSPORT === "mock") await worker.start();

import { setupWorker } from "msw/browser";
import { handlers } from "./handlers";

export const worker = setupWorker(...handlers);
