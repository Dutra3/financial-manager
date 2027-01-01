import { test, expect, CATEGORY } from "./fixtures";

const month = (offset: number) => {
    const d = new Date(new Date().getFullYear(), new Date().getMonth() + offset, 15);
    return { iso: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-15`, label: d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }) };
};

test.describe("monthly closing", () => {
    test("summarizes a past month and compares with the previous one", async ({ authedPage: page, user }) => {
        const previous = month(-2);
        const target = month(-1);
        await user.api.createTransaction({ name: "Old salary", amount: 4000, paymentDate: previous.iso, categoryId: CATEGORY.salary });
        await user.api.createTransaction({ name: "Pay", amount: 5000, paymentDate: target.iso, categoryId: CATEGORY.salary });
        await user.api.createTransaction({ name: "Market", amount: 1500, paymentDate: target.iso, categoryId: CATEGORY.food });

        await page.goto("/closing");
        await page.getByRole("button", { name: "Previous month" }).click();

        await expect(page.locator(".closing-month-label")).toHaveText(new RegExp(target.label, "i"));
        await expect(page.locator(".closing-kpi", { hasText: "Income" })).toContainText("$5,000.00");
        await expect(page.locator(".closing-kpi", { hasText: "Income" })).toContainText("+25.0% vs last month");
        await expect(page.locator(".closing-kpi", { hasText: "Expenses" })).toContainText("$1,500.00");
        await expect(page.locator(".closing-kpi", { hasText: "Net result" })).toContainText("$3,500.00");
        await expect(page.locator(".closing-kpi", { hasText: "Savings rate" })).toContainText("70.0%");
        await expect(page.getByText("Top expenses")).toBeVisible();
    });

    test("shows an empty state for a month without transactions", async ({ authedPage: page }) => {
        await page.goto("/closing");
        await expect(page.getByText("No transactions in this month.")).toBeVisible();
    });

    test("archives a month, blocks edits and reopens it", async ({ authedPage: page, user }) => {
        const target = month(-1);
        await user.api.createTransaction({ name: "Rent", amount: 1200, paymentDate: target.iso, categoryId: CATEGORY.food });

        await page.goto("/closing");
        await page.getByRole("button", { name: "Previous month" }).click();
        await page.getByRole("button", { name: "Close month" }).click();
        await expect(page.getByText(/Viewing the archived closing/)).toBeVisible();

        // The archived month is listed and marked as closed.
        await expect(page.getByText("Closed months")).toBeVisible();
        await expect(page.getByText(/closed/).first()).toBeVisible();

        // Editing a transaction inside the closed month is refused by the API.
        const list = await user.api.send("GET", `/transactions/${user.userId}?page=0&size=100`);
        const rent = list.body.content.find((t: any) => t.name === "Rent");
        const blocked = await user.api.send("PUT", `/transactions/${rent.id}`, {
            id: rent.id, name: "Rent", description: "", amount: 1300, paymentDate: rent.paymentDate, categoryId: CATEGORY.food, userId: user.userId,
        });
        expect(blocked.status).toBe(409);

        // Creating a new transaction in the closed month is refused too.
        const blockedCreate = await user.api.send("POST", "/transactions", {
            name: "Late bill", description: "", amount: 50, paymentDate: rent.paymentDate, categoryId: CATEGORY.food, userId: user.userId,
        });
        expect(blockedCreate.status).toBe(409);

        // Reopen restores editing.
        await page.getByRole("button", { name: "Reopen month" }).first().click();
        await expect(page.getByText("This month is closed.")).toHaveCount(0);
    });
});

test.describe("financial calendar", () => {
    test("keeps future items out of realized totals and lists a day on click", async ({ authedPage: page, user }) => {
        const today = new Date();
        const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        const future = { iso: `${lastDay.getFullYear()}-${String(lastDay.getMonth() + 1).padStart(2, "0")}-${String(lastDay.getDate()).padStart(2, "0")}` };
        const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
        await user.api.createTransaction({ name: "Spent today", amount: 40, paymentDate: todayIso, categoryId: CATEGORY.food });
        test.skip(todayIso >= future.iso, "on the last day of the month nothing can still be scheduled");
        await user.api.createTransaction({ name: "Planned pay", amount: 2000, paymentDate: future.iso, categoryId: CATEGORY.salary });

        await page.goto("/calendar");

        await expect(page.locator(".calendar-summary")).toContainText("Income$0.00");
        await expect(page.locator(".calendar-summary")).toContainText("Expenses$40.00");
        await expect(page.locator(".calendar-summary")).toContainText("+$2,000.00");

        await page.getByLabel(future.iso).click();
        await expect(page.locator(".calendar-day-list")).toContainText("Planned pay");
        await expect(page.locator(".calendar-day-list")).toContainText("Scheduled");
    });

    test("marks the payday from the profile", async ({ authedPage: page }) => {
        await page.goto("/calendar");
        await expect(page.locator(".calendar-payday")).toHaveCount(1);
    });
});
