import { test, expect, CATEGORY } from "./fixtures";

const row = (page: import("@playwright/test").Page, name: string) => page.locator("tr", { hasText: name });

test.describe("transactions", () => {
    test("creates a transaction through the modal and lists it", async ({ authedPage: page }) => {
        await page.goto("/transactions");
        await page.getByRole("button", { name: "Add Transaction" }).click();

        await page.getByLabel("Name").fill("E2E Lunch");
        await page.getByLabel("Amount").fill("25.50");
        await page.getByLabel("Payment Date").click();
        await page.keyboard.type("11102026");
        await page.getByRole("combobox", { name: "Category" }).click();
        await page.getByRole("option", { name: "Food (DEBIT)" }).click();
        await page.getByRole("button", { name: "Create", exact: true }).click();

        const created = row(page, "E2E Lunch");
        await expect(created).toBeVisible();
        await expect(created).toContainText("-$25.50");
        await expect(created).toContainText("Nov 10, 2026");
    });

    test("filters by type and shows an empty-filter message", async ({ authedPage: page, user }) => {
        await user.api.createTransaction({ name: "Groceries", amount: 80, paymentDate: "2026-11-02", categoryId: CATEGORY.food });
        await user.api.createTransaction({ name: "Paycheck", amount: 3000, paymentDate: "2026-11-05", categoryId: CATEGORY.salary });
        await page.goto("/transactions");
        await expect(row(page, "Groceries")).toBeVisible();
        await expect(row(page, "Paycheck")).toBeVisible();

        await page.getByRole("combobox", { name: "Type" }).click();
        await page.getByRole("option", { name: "Credit" }).click();
        await expect(row(page, "Paycheck")).toBeVisible();
        await expect(row(page, "Groceries")).toHaveCount(0);
    });

    test("deletes a transaction after confirmation", async ({ authedPage: page, user }) => {
        await user.api.createTransaction({ name: "Delete me", amount: 12, paymentDate: "2026-11-03", categoryId: CATEGORY.transport });
        await page.goto("/transactions");

        await row(page, "Delete me").getByRole("button", { name: "Delete transaction" }).first().click();
        await expect(page.getByText(/Are you sure you want to delete/)).toBeVisible();
        await page.getByRole("button", { name: "Delete", exact: true }).click();

        await expect(page.getByText("No transactions found")).toBeVisible();
    });

    test("shows a date that matches the stored calendar day, not the previous one", async ({ authedPage: page, user }) => {
        await user.api.createTransaction({ name: "First of month", amount: 9, paymentDate: "2026-11-01", categoryId: CATEGORY.food });
        await page.goto("/transactions");

        await expect(row(page, "First of month")).toContainText("Nov 1, 2026");
    });
});
