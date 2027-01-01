import { test, expect, CATEGORY } from "./fixtures";

test.describe("mobile layout @mobile", () => {
    test("uses the bottom bar and renders transactions as cards", async ({ authedPage: page, user }) => {
        await user.api.createTransaction({ name: "Card view", amount: 15, paymentDate: "2026-11-03", categoryId: CATEGORY.food });
        await page.goto("/transactions");

        await expect(page.locator(".bottom-nav")).toBeVisible();
        await expect(page.locator(".transaction-card", { hasText: "Card view" })).toBeVisible();
        await expect(page.locator(".transaction-table")).toBeHidden();
    });

    test("reaches secondary pages through the More menu", async ({ authedPage: page }) => {
        await page.locator(".bottom-nav button").click();
        await page.getByRole("menuitem", { name: /Calendar/ }).click();
        await expect(page).toHaveURL(/\/calendar/);
    });
});
