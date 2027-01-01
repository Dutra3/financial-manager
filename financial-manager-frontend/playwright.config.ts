import { defineConfig, devices } from "@playwright/test";

// The specs talk to a real backend (default http://localhost:8080/api, started with a
// JWT_SECRET and a migrated Postgres). Each test creates its own throwaway user, so runs
// never depend on or pollute existing data. Every test logs in, so start the backend with a
// raised auth rate limit (default is 20 requests/minute per IP):
//   JWT_SECRET=<any 32+ char secret> RATELIMIT_AUTH_MAX_REQUESTS=1000 mvn spring-boot:run
export default defineConfig({
    testDir: "./e2e",
    fullyParallel: true,
    retries: 0,
    reporter: [["list"]],
    use: {
        baseURL: process.env.E2E_BASE_URL ?? "http://localhost:5173",
        trace: "retain-on-failure",
    },
    projects: [
        { name: "desktop", use: { ...devices["Desktop Chrome"] }, grepInvert: /@mobile/ },
        { name: "mobile", use: { ...devices["Pixel 7"] }, grep: /@mobile/ },
    ],
    webServer: {
        command: "yarn dev --port 5173",
        url: "http://localhost:5173",
        reuseExistingServer: true,
        timeout: 60_000,
    },
});
