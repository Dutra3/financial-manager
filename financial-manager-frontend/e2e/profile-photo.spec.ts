import { test, expect } from "./fixtures";

// 8x8 red PNG.
const PNG = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGP4z8CAFWEXHbQSACj/P8Fu7N9hAAAAAElFTkSuQmCC",
    "base64");

const upload = async (page: import("@playwright/test").Page) => {
    await page.goto("/profile");
    await page.locator('[data-testid="profile-photo-input"]').setInputFiles({
        name: "photo.png", mimeType: "image/png", buffer: PNG,
    });
};

test.describe("profile photo", () => {
    test("uploads, shows in the avatar and removes", async ({ authedPage: page }) => {
        await page.goto("/profile");
        await expect(page.getByRole("button", { name: "Add photo" })).toBeVisible();

        await upload(page);
        await expect(page.getByRole("button", { name: "Change photo" })).toBeVisible({ timeout: 15000 });

        const headerAvatar = page.locator(".header-avatar img");
        await expect(headerAvatar).toBeVisible();
        await expect(page.locator(".profile-header .avatar img")).toBeVisible();

        await page.getByRole("button", { name: "Remove photo" }).click();
        await expect(page.getByRole("button", { name: "Add photo" })).toBeVisible({ timeout: 15000 });
        await expect(headerAvatar).toHaveCount(0);
    });

    test("rejects a file that is not an image", async ({ authedPage: page }) => {
        await page.goto("/profile");
        await page.locator('[data-testid="profile-photo-input"]').setInputFiles({
            name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello"),
        });
        await expect(page.getByText("Choose a JPEG, PNG or WebP image.")).toBeVisible();
        await expect(page.getByRole("button", { name: "Add photo" })).toBeVisible();
    });
});
