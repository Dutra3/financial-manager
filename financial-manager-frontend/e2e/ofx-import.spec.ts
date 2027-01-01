import path from "node:path";
import { test, expect, CATEGORY } from "./fixtures";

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

test.describe("OFX category rules", () => {
    test("applies a saved memo rule over the default expense category", async ({ authedPage: page, user }) => {
        const accountId = await user.api.createAccount("Checking E2E");
        await user.api.createImportRule({ pattern: "PADARIA", categoryId: CATEGORY.transport, accountId });
        await page.goto("/transactions");

        await page.getByRole("button", { name: "Import OFX" }).click();
        await page.locator('input[type="file"]').setInputFiles(statement);
        await expect(page.getByText("3 transactions found (2 expenses, 1 income).")).toBeVisible();

        await page.getByRole("combobox", { name: "Account" }).click();
        await page.getByRole("option", { name: "Checking E2E" }).click();
        await expect(page.getByText("2 of 3 transactions will use a saved category rule.")).toBeVisible();

        await page.getByRole("combobox", { name: "Category for expenses" }).click();
        await page.getByRole("option", { name: "Food" }).click();
        await page.getByRole("combobox", { name: "Category for income" }).click();
        await page.getByRole("option", { name: "Salary" }).click();
        await page.getByRole("button", { name: "Import", exact: true }).click();

        await expect(page.getByText("Imported 3 transactions, skipped 0 duplicates.")).toBeVisible();
        await page.getByRole("button", { name: "Close" }).click();

        const padariaRows = page.locator("tr", { hasText: "PADARIA CENTRAL" });
        await expect(padariaRows).toHaveCount(2);
        await expect(padariaRows.first()).toContainText("Transport");
        await expect(padariaRows.first()).not.toContainText("Food");
        await expect(page.locator("tr", { hasText: "SALARIO" })).toContainText("Salary");
    });

    test("saves a new rule from the modal and applies it on the next import", async ({ authedPage: page, user }) => {
        await user.api.createAccount("Checking E2E");
        await page.goto("/transactions");
        await page.getByRole("button", { name: "Import OFX" }).click();
        await page.locator('input[type="file"]').setInputFiles(statement);

        await page.getByRole("combobox", { name: "Account" }).click();
        await page.getByRole("option", { name: "Checking E2E" }).click();

        await page.getByLabel("Text in memo or name").fill("SALARIO");
        await page.getByRole("combobox", { name: "Rule direction" }).click();
        await page.getByRole("option", { name: "Income" }).click();
        await page.getByRole("combobox", { name: "Category", exact: true }).last().click();
        await page.getByRole("option", { name: "Transport" }).click();
        await page.getByRole("button", { name: "Add rule" }).click();
        await expect(page.getByText('contains "SALARIO"')).toBeVisible();

        await page.getByRole("combobox", { name: "Category for expenses" }).click();
        await page.getByRole("option", { name: "Food" }).click();
        await page.getByRole("combobox", { name: "Category for income" }).click();
        await page.getByRole("option", { name: "Salary" }).click();
        await page.getByRole("button", { name: "Import", exact: true }).click();
        await expect(page.getByText("Imported 3 transactions, skipped 0 duplicates.")).toBeVisible();
        await page.getByRole("button", { name: "Close" }).click();

        await expect(page.locator("tr", { hasText: "SALARIO" })).toContainText("Transport");
    });
});
