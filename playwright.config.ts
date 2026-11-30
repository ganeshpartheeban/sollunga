import { defineConfig, devices } from "@playwright/test";

// End-to-end test of the whole visit in a real browser, keyless, with a fake microphone so
// the hands-free screen can arm. `npm run build && npm run test:e2e`, or point it at a running
// instance with SOLLUNGA_URL=http://localhost:3000 npm run test:e2e.
const base = process.env.SOLLUNGA_URL ?? "http://127.0.0.1:3210";
// PW_CHANNEL=chrome uses the installed Google Chrome (needed where Playwright has no Chromium build,
// e.g. macOS 13). The MacAppCodeSignClone feature is turned off because each launch otherwise
// leaves a 1.5 GB clone of the app under /private/var/folders.
const channel = process.env.PW_CHANNEL;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  retries: 0,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: base,
    ...devices["Desktop Chrome"],
    permissions: ["microphone"],
    ...(channel ? { channel } : {}),
    launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required", "--disable-features=MacAppCodeSignClone"] },
    trace: "retain-on-failure",
  },
  webServer: process.env.SOLLUNGA_URL ? undefined : {
    command: "npx next start -p 3210",
    url: `${base}/api/status`,
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
