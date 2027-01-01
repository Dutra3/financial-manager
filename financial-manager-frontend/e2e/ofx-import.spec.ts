import path from "node:path";
import { test, expect } from "./fixtures";

const statement = path.resolve("e2e/fixtures/statement.ofx");

test.describe("OFX import", () => {
    test("imports a statement and skips everything already imported by FITID", async ({ authedPage: page, user }) => {
        await user.api.createAccount("Checking E2E");
        await page.goto("/transactions");

        const importStatement = async () => {
            await page.getByRole("button", { name: "Import OFX" }).click();
            await page.locator('input[type="file"]').setInputFiles(statement);
            await expect(page.getByText("3 transactions found (2 expenses, 1 income).")).toBeVisible();

            await page.getByRole("combobox", { name: "Category for expenses" }).click();
            await page.getByRole("option", { name: "Food" }).click();
            await page.getByRole("combobox", { name: "Category for income" }).click();
            await page.getByRole("option", { name: "Salary" }).click();
            await page.getByRole("combobox", { name: "Account" }).click();
            await page.getByRole("option", { name: "Checking E2E" }).click();
            await page.getByRole("button", { name: "Import", exact: true }).click();
        };

        await importStatement();
        await expect(page.getByText("Imported 3 transactions, skipped 0 duplicates.")).toBeVisible();
        await page.getByRole("button", { name: "Close" }).click();
        await expect(page.locator("tr", { hasText: "PADARIA CENTRAL" })).toHaveCount(2);
        await expect(page.locator("tr", { hasText: "SALARIO" })).toContainText("+$5,000.00");

        await importStatement();
        await expect(page.getByText("Imported 0 transactions, skipped 3 duplicates.")).toBeVisible();
    });

    test("does not allow importing before an account is chosen", async ({ authedPage: page, user }) => {
        await user.api.createAccount("Checking E2E");
        await page.goto("/transactions");
        await page.getByRole("button", { name: "Import OFX" }).click();
        await page.locator('input[type="file"]').setInputFiles(statement);

        await page.getByRole("combobox", { name: "Category for expenses" }).click();
        await page.getByRole("option", { name: "Food" }).click();
        await page.getByRole("combobox", { name: "Category for income" }).click();
        await page.getByRole("option", { name: "Salary" }).click();

        await expect(page.getByRole("button", { name: "Import", exact: true })).toBeDisabled();
    });
});
