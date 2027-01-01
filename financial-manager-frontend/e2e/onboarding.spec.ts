import { test, expect, login } from "./fixtures";

const completeSetup = async (page: import("@playwright/test").Page, payDay?: string) => {
    await page.getByLabel("Full name").fill("Ana Souza");
    await page.getByLabel("Profession").fill("Designer");
    await page.getByLabel("Net salary").fill("500000");
    if (payDay) await page.getByLabel(/Payday/).fill(payDay);
    await page.getByLabel("Initial balance").fill("100000");
    await page.getByLabel("Financial goal").fill("2000000");
    await page.getByRole("button", { name: "Continue" }).click();
};

test.describe("mandatory profile", () => {
    test("sends a user without a profile to setup from any page", async ({ page, bareUser }) => {
        await page.goto("/login");
        await page.getByPlaceholder("Enter your email").fill(bareUser.email);
        await page.getByPlaceholder("Enter your password").fill(bareUser.password);
        await page.getByRole("button", { name: "Login", exact: true }).click();
        await expect(page).toHaveURL(/\/setup-profile/);

        await page.goto("/transactions");
        await expect(page).toHaveURL(/\/setup-profile/);
        await page.goto("/calendar");
        await expect(page).toHaveURL(/\/setup-profile/);
    });

    test("cannot continue until every required field is filled", async ({ page, bareUser }) => {
        await page.goto("/login");
        await page.getByPlaceholder("Enter your email").fill(bareUser.email);
        await page.getByPlaceholder("Enter your password").fill(bareUser.password);
        await page.getByRole("button", { name: "Login", exact: true }).click();

        await page.getByLabel("Full name").fill("Ana Souza");
        await page.getByRole("button", { name: "Continue" }).click();

        await expect(page).toHaveURL(/\/setup-profile/);
    });

    test("treats an empty payday as zero: saved, shown as a dash and no calendar marker", async ({ page, bareUser }) => {
        await page.goto("/login");
        await page.getByPlaceholder("Enter your email").fill(bareUser.email);
        await page.getByPlaceholder("Enter your password").fill(bareUser.password);
        await page.getByRole("button", { name: "Login", exact: true }).click();

        await completeSetup(page);
        await expect(page).toHaveURL("/");

        await page.goto("/profile");
        await expect(page.locator(".info-item", { hasText: "Payday" })).toContainText("—");
        await expect(page.locator(".info-item", { hasText: "Net Salary" })).toContainText("$5,000.00");

        await page.goto("/calendar");
        await expect(page.locator(".calendar-grid")).toBeVisible();
        await expect(page.locator(".calendar-payday")).toHaveCount(0);
    });

    test("keeps a given payday and marks it on the calendar", async ({ page, bareUser }) => {
        await page.goto("/login");
        await page.getByPlaceholder("Enter your email").fill(bareUser.email);
        await page.getByPlaceholder("Enter your password").fill(bareUser.password);
        await page.getByRole("button", { name: "Login", exact: true }).click();

        await completeSetup(page, "10");
        await expect(page).toHaveURL("/");

        await page.goto("/profile");
        await expect(page.locator(".info-item", { hasText: "Payday" })).toContainText("10");
        await page.goto("/calendar");
        await expect(page.locator(".calendar-payday")).toHaveCount(1);
    });

    test("a user who already has a profile is sent away from setup", async ({ authedPage: page }) => {
        await page.goto("/setup-profile");
        await expect(page).toHaveURL("/");
    });

    test("the registration flow ends in profile setup", async ({ page }) => {
        const email = `e2e-flow-${Date.now()}@test.com`;
        await page.goto("/create-account");
        await page.getByPlaceholder("Enter your email").fill(email);
        await page.getByPlaceholder("Enter your password").fill("E2eTest123!");
        await page.getByPlaceholder("Confirm your password").fill("E2eTest123!");
        await page.getByRole("button", { name: "Create Account" }).click();
        await expect(page).toHaveURL(/\/login/);

        await login(page, { email, password: "E2eTest123!" }).catch(() => {});
        await expect(page).toHaveURL(/\/setup-profile/);
    });
});
