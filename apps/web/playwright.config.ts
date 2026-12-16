import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  retries: 0,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:4310",
    channel: "chrome",
    headless: true,
    trace: "off",
  },
  webServer: [
    {
      command:
        "uv run --no-sync --directory ../api uvicorn app.main:app --host 127.0.0.1 --port 8000",
      url: "http://127.0.0.1:8000/health",
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        CORS_ORIGINS:
          '["http://localhost:3000","http://127.0.0.1:4310","http://localhost:4310"]',
      },
    },
    {
      command: "npm run start -- --port 4310",
      url: "http://127.0.0.1:4310",
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        API_INTERNAL_BASE_URL: "http://127.0.0.1:8000",
      },
    },
  ],
});
