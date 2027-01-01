import { test, expect } from "@playwright/test";
test.use({ channel: "chrome" });
for (const width of [360, 1023, 1024, 1440]) {
    test("Kelola menu " + width, async ({ page }) => {
        test.setTimeout(60000);
        await page.setViewportSize({ width, height: 900 });
        await page.goto("http://127.0.0.1:8129/pos");
        const link = (name: string) =>
            page.getByRole("link", { name, exact: true });
        const button = (name: string) =>
            page.getByRole("button", { name, exact: true });
        await link("Kelola Menu").click();
        await link("Tambah Menu").click();
        await expect(page).toHaveURL(/pos\/menu\/create$/);
        await page.reload();
        await link("Batal").click();
        await link("Tambah Menu").click();
        await page.getByLabel("Nama menu").fill("Susu Dingin");
        await page.getByLabel("Harga jual").fill("15000");
        await page.getByLabel("Kategori").selectOption("Non-Kopi");
        await button("Simpan").click();
        await expect(page.getByRole("alert")).toContainText("takaran");
        await expect(page.getByLabel("Nama menu")).toHaveValue("Susu Dingin");
        await page.locator('[name="recipe0"]').fill("200");
        await button("Simpan").click();
        await link("Edit Susu Dingin").click();
        await expect(page).toHaveURL(/menu\/\d+\/edit$/);
        await page.reload();
        await expect(page.locator('[name="recipe0"]')).toHaveValue("200");
        await page.getByLabel("Nama menu").fill("Susu Hangat");
        await button("Simpan").click();
        await expect(link("Edit Susu Hangat")).toBeVisible();
        expect(
            await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
        await page.locator(".pageTitle a").click();
        await button("Non-Kopi").click();
        await page.getByText("Susu Hangat", { exact: true }).click();
        await expect(page.locator(".pos aside")).toContainText("Susu Hangat");
        await link("Kelola Menu").click();
        await button("Hapus Susu Hangat").click();
        await button("Batal").click();
        await button("Hapus Susu Hangat").click();
        await button("Hapus").click();
        await expect(link("Edit Susu Hangat")).toHaveCount(0);
        await page.reload();
        await expect(link("Edit Americano")).toBeVisible();
        await expect(link("Edit Susu Hangat")).toHaveCount(0);
    });
}
