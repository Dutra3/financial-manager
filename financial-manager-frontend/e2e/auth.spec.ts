import { test, expect } from "./fixtures";

test.describe("authentication", () => {
    test("registers a new account through the UI and logs in", async ({ page }) => {
        const email = `e2e-ui-${Date.now()}@test.com`;

        await page.goto("/create-account");
        await page.getByPlaceholder("Enter your email").fill(email);
        await page.getByPlaceholder("Enter your password").fill("E2eTest123!");
        await page.getByPlaceholder("Confirm your password").fill("E2eTest123!");
        await page.getByRole("button", { name: "Create Account" }).click();
        await expect(page.getByText(/Account created successfully/)).toBeVisible();

        await expect(page).toHaveURL(/\/login/);
        await page.getByPlaceholder("Enter your email").fill(email);
        await page.getByPlaceholder("Enter your password").fill("E2eTest123!");
        await page.getByRole("button", { name: "Login", exact: true }).click();

        // A brand-new account has no profile yet, so the first stop is profile setup.
        await expect(page).toHaveURL(/\/setup-profile/);
    });

    test("keeps Create Account disabled until the password meets the rules", async ({ page }) => {
        await page.goto("/create-account");
        const submit = page.getByRole("button", { name: "Create Account" });
        await expect(page.getByText(/8\+ chars, 1 uppercase, 1 number, 1 special character/)).toBeVisible();

        await page.getByPlaceholder("Enter your email").fill("weak@test.com");
        await page.getByPlaceholder("Enter your password").fill("password");
        await page.getByPlaceholder("Confirm your password").fill("password");
        await expect(submit).toBeDisabled();

        await page.getByPlaceholder("Enter your password").fill("E2eTest123!");
        await expect(submit).toBeDisabled();

        await page.getByPlaceholder("Confirm your password").fill("E2eTest123!");
        await expect(submit).toBeEnabled();
    });

    test("shows an error for wrong credentials", async ({ page, user }) => {
        await page.goto("/login");
        await page.getByPlaceholder("Enter your email").fill(user.email);
        await page.getByPlaceholder("Enter your password").fill("Wrong123!");
        await page.getByRole("button", { name: "Login", exact: true }).click();

        await expect(page.getByText("Invalid email or password")).toBeVisible();
    });

    test("redirects unauthenticated visitors to login", async ({ page }) => {
        await page.goto("/transactions");
        await expect(page).toHaveURL(/\/login/);
    });

    test("logs out from the avatar menu", async ({ authedPage: page }) => {
        await page.getByRole("button", { name: "User menu" }).click();
        await page.getByRole("menuitem", { name: "Sair" }).click();
        await expect(page).toHaveURL(/\/login/);
    });
});
