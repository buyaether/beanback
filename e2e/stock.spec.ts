import { expect, test } from "@playwright/test";

test.use({ channel: "chrome" });
for (const width of [360, 1023, 1024, 1440]) {
    test("Koreksi stok " + width, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto("http://127.0.0.1:8129/inventory");
        const edit = page.getByRole("link", { name: "Edit batch FM-04" });
        await edit.click();
        await expect(page).toHaveURL(/inventory\/\d+\/edit$/);
        await page.reload();
        await page.getByText("Batal", { exact: true }).click();
        await edit.click();
        const qty = page.locator('[name="qty"]');
        await qty.fill("-1");
        await page.getByRole("button", { name: "Simpan" }).click();
        await expect(qty).toHaveValue("-1");
        await qty.fill("4.25");
        await page.getByRole("button", { name: "Simpan" }).click();
        await expect(
            page.locator(".record").filter({ hasText: "FM-04" }),
        ).toContainText("4,25 L");
        expect(
            await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
        const remove = page.getByRole("button", { name: "Hapus batch FM-04" });
        await remove.click();
        await page
            .getByRole("dialog")
            .getByRole("button", { name: "Batal" })
            .click();
        await remove.click();
        await page
            .getByRole("dialog")
            .getByRole("button", { name: "Hapus", exact: true })
            .click();
        await expect(edit).toHaveCount(0);
        await page.reload();
        await expect(page.getByText("#OM-12")).toBeVisible();
        await expect(edit).toHaveCount(0);
    });
}
