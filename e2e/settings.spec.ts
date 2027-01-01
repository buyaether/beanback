import { test, expect } from "@playwright/test";
test.use({ channel: "chrome", baseURL: "http://127.0.0.1:8128" });
for (const width of [360, 1023, 1024, 1440]) {
    test("Pengaturan Owner " + width, async ({ page }) => {
        const password = process.env.BEANBACK_TEST_PASSWORD;
        test.skip(!password, "Gunakan akun Owner di database uji terpisah");
        await page.setViewportSize({ width, height: 900 });
        async function checkFormLayout() {
            const back = await page.getByRole("link", { name: "← Kembali" }).boundingBox();
            const title = await page.locator("h1").boundingBox();
            const card = await page.locator(".access .paper").boundingBox();
            expect(card!.y).toBeGreaterThan(back!.y + back!.height);
            if (width > 900) {
                expect(card!.y).toBeCloseTo(title!.y, 0);
            } else {
                expect(card!.y).toBeGreaterThan(title!.y + title!.height);
            }
            expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width);
        }
        async function checkLayout() {
            const heading = await page.locator("h1").boundingBox();
            const panel = await page.locator(".store-settings .paper").boundingBox();
            expect(panel!.y).toBeGreaterThan(heading!.y + heading!.height);
            expect(panel!.x).toBeCloseTo(heading!.x, 0);
        }
        async function checkAccount() {
            const trigger = page.getByRole("button", { name: "Menu akun" });
            const brand = await page.locator(".top .brand").boundingBox();
            const account = await trigger.boundingBox();
            expect(brand!.x + brand!.width).toBeLessThanOrEqual(account!.x);
            await trigger.click();
            const dialog = page.getByRole("dialog", { name: "Akun" });
            await expect(dialog.locator("strong")).toHaveText(process.env.BEANBACK_TEST_NAME ?? "Owner");
            await expect(dialog.getByText("Peran · Owner")).toBeVisible();
            await expect(dialog.getByRole("link", { name: "Profil" })).toHaveAttribute("href", "/profile");
            await expect(dialog.getByRole("button", { name: "Keluar" })).toBeVisible();
            await page.keyboard.press("Escape");
            await expect(trigger).toBeFocused();
        }
        await page.emulateMedia({ reducedMotion: "reduce" });
        for (const path of ["/forgot-password", "/reset-password/test", "/login"]) {
            await page.goto(path);
            await checkFormLayout();
        }
        await page.locator("[name=email]").fill("owner@example.test");
        await page.locator("[name=password]").fill(password!);
        await page.getByRole("button", { name: "Masuk" }).click();
        await checkAccount();
        await page.goto("/profile");
        await page.reload();
        await checkFormLayout();
        const preview = page.locator(".profile-preview img");
        await expect(preview).toBeHidden();
        await page.locator("input[name=photo]").setInputFiles("public/menu/americano.webp");
        await expect(preview).toHaveAttribute("src", /^blob:/);
        await expect(preview).toHaveCSS("border-radius", "50%");
        await expect.poll(() => preview.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
        await page.getByText("Simpan").click();
        await expect(page.locator(".top .profile-photo")).toBeVisible();
        await page.getByRole("button", { name: "Menu akun" }).click();
        await expect(page.locator(".account-summary img")).toHaveJSProperty("naturalWidth", 192);
        await page.getByRole("link", { name: "Profil", exact: true }).click();
        await expect(preview).toHaveJSProperty("naturalWidth", 192);
        await page.getByLabel("Hapus foto profil").check();
        await expect(preview).toBeHidden();
        await page.getByText("Simpan").click();
        await expect(page).toHaveURL(/dashboard$/);
        await expect(page.locator(".top .profile-photo")).toHaveCount(0);
        await page.getByRole("link", { name: "Pengaturan toko" }).click();
        await checkAccount();
        await expect(page).toHaveURL(/\/settings$/);
        await checkLayout();
        await page.getByRole("link", { name: "Tambah anggota" }).click();
        await page.reload();
        await checkFormLayout();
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
        await checkLayout();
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
