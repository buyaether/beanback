import { test, expect } from "@playwright/test";
test.use({ channel: "chrome", baseURL: "http://127.0.0.1:8128" });
for (const width of [360, 1023, 1024, 1440]) {
    test("Pengaturan Owner " + width, async ({ page }) => {
        const password = process.env.BEANBACK_TEST_PASSWORD;
        test.skip(!password, "Gunakan akun Owner di database uji terpisah");
        await page.setViewportSize({ width, height: 900 });
        await page.goto("/login");
        await page.locator("[name=email]").fill("owner@example.test");
        await page.locator("[name=password]").fill(password!);
        await page.getByRole("button", { name: "Masuk" }).click();
        await page.getByRole("link", { name: "Pengaturan toko" }).click();
        await expect(page).toHaveURL(/\/settings$/);
        await page.getByRole("link", { name: "Tambah anggota" }).click();
        await page.reload();
        await page.getByText("Batal").click();
        await page.getByRole("link", { name: "Tambah anggota" }).click();
        await page.locator("[name=name]").fill("Pegawai " + width);
        await page
            .locator("[name=email]")
            .fill("staff" + width + "@example.test");
        await page.locator("[name=password]").fill(password!);
        await page.locator("[name=password_confirmation]").fill(password!);
        await page.getByText("Simpan").click();
        const row = page
            .locator(".employee")
            .filter({ hasText: "Pegawai " + width });
        await row.getByText("Nonaktifkan").click();
        await row.getByText("Aktifkan", { exact: true }).click();
        await page.getByRole("link", { name: "Kelola Toko" }).click();
        await page.reload();
        await expect(page).toHaveURL(/settings\/store$/);
        await page.getByText("Batal").click();
        await page.getByRole("link", { name: "Kelola Toko" }).click();
        await page.locator("[name=store]").fill("   ");
        await page.getByText("Simpan").click();
        await expect(page.getByRole("alert")).toBeVisible();
        await page.locator("[name=store]").fill("Kopi " + width);
        await page.getByText("Simpan").click();
        await expect(
            page.getByText("Kopi " + width, { exact: false }).first(),
        ).toBeVisible();
        expect(await page.evaluate(() => document.body.scrollWidth)).toBe(
            width,
        );
    });
}
