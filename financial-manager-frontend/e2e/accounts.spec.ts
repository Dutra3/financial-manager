import { test, expect, CATEGORY } from "./fixtures";

test.describe("bank accounts", () => {
    test("deletes an account that has no transactions", async ({ authedPage: page, user }) => {
        await user.api.createAccount("Empty Account");
        await page.goto("/profile");

        await page.getByRole("button", { name: "Delete Empty Account" }).click();
        await expect(page.getByText("Empty Account")).toHaveCount(0);
    });

    test("refuses to delete an account that has transactions and explains why", async ({ authedPage: page, user }) => {
        const accountId = await user.api.createAccount("Used Account");
        await user.api.createTransaction({ name: "Has account", amount: 10, paymentDate: "2026-11-03", categoryId: CATEGORY.food, accountId });
        await page.goto("/profile");

        await page.getByRole("button", { name: "Delete Used Account" }).click();

        await expect(page.getByText("Cannot delete a bank account that has transactions.")).toBeVisible();
        await expect(page.getByText("Used Account")).toBeVisible();
    });
});
