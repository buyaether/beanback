import { test, expect } from "@playwright/test";
test.use({ channel: "chrome" });
for (const width of [360, 1023, 1024, 1440]) {
    test("Halaman pengenalan " + width, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await page.goto("http://127.0.0.1:8129/");
        await expect(page.locator("h1")).toBeVisible({ timeout: 3000 });
        await expect(page.locator(".demo")).toHaveAttribute(
            "href",
            "/dashboard",
        );
        expect(await page.evaluate(() => document.body.scrollWidth)).toBe(
            width,
        );
        expect(
            await page.evaluate(() => document.getAnimations().length),
        ).toBeGreaterThan(0);
        await page.keyboard.press("End");
        await expect(page.locator("article").last()).toHaveCSS("opacity", "1");
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.reload();
        expect(await page.evaluate(() => document.getAnimations().length)).toBe(
            0,
        );
        await page.getByText("Masuk", { exact: true }).click();
        await expect(page).toHaveURL(/login$/);
        await page
            .getByText("← Kembali", { exact: true })
            .click({ timeout: 3000 });
        await expect(page).toHaveURL("http://127.0.0.1:8129/");
    });
}
