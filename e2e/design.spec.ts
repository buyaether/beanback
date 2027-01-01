import { test, expect as baseExpect, chromium } from "@playwright/test";

const expect = baseExpect.configure({ timeout: 15000 });
test.setTimeout(120000);

test("Navigasi, persetujuan dan penerimaan simulasi", async () => {
    const browser = await chromium.launch({
        channel: "chrome",
        headless: true,
    });
    try {
        const page = await browser.newPage({
            viewport: { width: 1440, height: 1000 },
            baseURL: "http://127.0.0.1:8000",
        });
        page.setDefaultTimeout(5000);
        page.on("pageerror", (e) => console.error(e.message));
        page.on("dialog", async (d) => {
            console.log(d.message());
            await d.dismiss();
        });
        await page.goto("/command-center");
        await expect(page.getByText("Rp2.006.000")).toBeVisible();
        await expect(
            page.getByText(/surplus 10 L senilai Rp210.000/),
        ).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({
            path: "storage/app/desktop.png",
            fullPage: true,
        });
        const button = (name: string) =>
            page.getByRole("button", { name, exact: true });
        await button("Lihat Jejak Agen").click();
        await expect(page.getByRole("dialog")).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(button("Lihat Jejak Agen")).toBeFocused();
        await button("Jalankan Misi Pengadaan").click();
        await expect(
            page.getByText("Memproses", { exact: true }),
        ).toBeVisible();
        await expect(button("Setujui & Eksekusi")).toBeVisible({
            timeout: 30000,
        });
        await expect(
            page.getByText("Rp2.006.000", { exact: true }),
        ).toBeVisible();
        await button("Setujui & Eksekusi").click();
        await page.getByRole("dialog").getByText("Setujui & Eksekusi").click();
        await page.getByText("Buka PO & Audit Log").click();
        await page.getByLabel("Cari PO atau pemasok").fill("PO-002");
        await expect(button("Pratinjau")).toHaveCount(1);
        await page.getByLabel("Cari PO atau pemasok").clear();
        await button("Pratinjau").first().click();
        await button("PO-002").click();
        await page.setViewportSize({ width: 1024, height: 800 });
        await expect(page.locator("dialog section")).toHaveCount(2);
        await button("PO-003").click();
        await expect(
            page.getByRole("dialog").getByText("Dairy Lokal B"),
        ).toHaveCount(0);
        await page.setViewportSize({ width: 1023, height: 800 });
        await expect(page.locator("dialog section")).toHaveCount(1);
        await page.keyboard.press("Escape");
        const url = await page
            .getByText("Unduh PDF")
            .first()
            .getAttribute("href");
        expect(
            (await page.request.get(url!)).headers()["content-type"],
        ).toContain("application/pdf");
        const other = await browser.newContext({
            baseURL: "http://127.0.0.1:8000",
        });
        expect((await other.request.get(url!)).status()).toBe(404);
        await page
            .getByRole("link", { name: "Konfirmasi Barang Diterima" })
            .first()
            .click();
        await expect(page).toHaveURL(/receipts\/create$/);
        await expect(page.locator("dialog")).toHaveCount(0);
        await page.locator("main form input").first().fill("12");
        for (const date of await page
            .locator("main form input[type=date]")
            .all())
            await date.fill("2030-01-15");
        await button("Catat penerimaan").click();
        await expect(page.getByText(/Diterima sebagian/)).toBeVisible();
        await button("Reset Demo").click();
        await page
            .getByRole("dialog")
            .getByText("Reset Demo", { exact: true })
            .click();
        await expect(page.locator("h1")).toHaveText("Command Center");
        for (const width of [360, 1023, 1024, 1440]) {
            await page.setViewportSize({ width, height: 850 });
            for (const path of [
                "/command-center",
                "/inventory",
                "/suppliers",
                "/orders",
                "/pos",
            ]) {
                await page.goto(path);
                await page.locator("main").waitFor();
                expect(
                    await page.evaluate(
                        () => document.documentElement.scrollWidth,
                    ),
                    width + path,
                ).toBeLessThanOrEqual(width);
                if (width === 360 && path === "/command-center")
                    await page.screenshot({
                        path: "storage/app/mobile.png",
                        fullPage: true,
                    });
            }
        }
        await button("Paket Promo").click();
        await expect(
            page.getByText("Paket Pagi Hujan", { exact: true }),
        ).toBeVisible();
        await button("Semua").click();
        await page.getByText("Caffè Latte").click();
        await expect(
            page.getByText(/#FM-04 · Fresh Milk −250 mL/),
        ).toBeVisible();
        await button("Catat Pesanan").click();
        await expect(page.getByText("Pesanan kasir dicatat")).toBeVisible();
        await page.goto("/suppliers");
        const toggle = page.getByRole("checkbox").nth(1);
        await toggle.click();
        await expect(toggle).toBeChecked();
        await expect(page.getByRole("status")).toContainText(
            "Katalog diperbarui",
        );
        await page.goto("/command-center");
        await expect(
            page.getByText("Data berubah", { exact: true }),
        ).toBeVisible();
        await button("Jalankan Misi Pengadaan").click();
        await expect(
            page.getByText(/Pemasok tidak tersedia untuk Oat Milk/),
        ).toBeVisible({ timeout: 30000 });
        await expect(button("Setujui & Eksekusi")).toHaveCount(0);
    } finally {
        await browser.close();
    }
});

test("Formulir punya URL sendiri, validasi sebaris, simpan dan batal", async () => {
    const browser = await chromium.launch({
        channel: "chrome",
        headless: true,
    });
    try {
        const page = await browser.newPage({
            baseURL: "http://127.0.0.1:8000",
            viewport: { width: 1440, height: 900 },
        });
        page.setDefaultTimeout(6000);
        const link = (name: string) =>
            page.getByRole("link", { name, exact: true }).first().click();
        const button = (name: string) =>
            page.getByRole("button", { name, exact: true }).click();
        const field = (name: string) =>
            page.locator(`main form [name="${name}"]`);
        const check = async (url: string) => {
            await expect(page).toHaveURL("http://127.0.0.1:8000" + url);
            await expect(page.locator("main form")).toBeVisible();
            await expect(page.locator("dialog")).toHaveCount(0);
            expect(
                await page.evaluate(() => document.documentElement.scrollWidth),
            ).toBeLessThanOrEqual(page.viewportSize()!.width);
        };
        await page.goto("/suppliers");
        await link("Tambah Pemasok");
        await check("/suppliers/create");
        await page.reload();
        await check("/suppliers/create");
        await page.screenshot({ path: "storage/app/supplier-form.png" });
        await field("name").fill("Mitra Baru");
        await button("Simpan");
        await expect(page.locator("#err-city")).toBeVisible();
        await expect(field("name")).toHaveValue("Mitra Baru");
        await field("city").fill("Bogor");
        await field("lead").fill("1");
        await field("shipping").fill("15000");
        await button("Simpan");
        await expect(page).toHaveURL(/\/suppliers$/);
        await expect(
            page.getByText("Mitra Baru", { exact: true }),
        ).toBeVisible();
        await page.setViewportSize({ width: 360, height: 800 });
        await page
            .getByRole("link", { name: "Tambah Item Katalog" })
            .last()
            .click();
        await check("/suppliers/4/catalog/create");
        await field("price").fill("22000");
        await field("min").fill("1");
        await field("pack").fill("2");
        await button("Simpan");
        await page
            .getByRole("link", { name: "Edit item Fresh Milk" })
            .last()
            .click();
        await check("/suppliers/4/catalog/0/edit");
        await expect(field("price")).toHaveValue("22000");
        await link("Batal");
        await expect(page).toHaveURL(/\/suppliers$/);
        await page.goto("/inventory");
        await link("Tambah Bahan / Batch");
        await check("/inventory/create");
        await field("qty").fill("2");
        await field("expiry").fill("2030-01-15");
        await button("Simpan");
        await expect(page).toHaveURL(/\/inventory$/);
        await expect(page.getByText("#BB-6")).toBeVisible();
        await link("Tambah Bahan / Batch");
        await field("item").selectOption("-1");
        await field("name").fill("Kakao");
        await field("unit").selectOption("kg");
        await field("qty").fill("1.25");
        await page.getByRole("checkbox").check();
        await field("roast").fill("2026-12-01");
        await button("Simpan");
        await expect(page.getByText("Kakao", { exact: true })).toBeVisible();
        await page.reload();
        await expect(page.getByText("Kakao", { exact: true })).toBeVisible();
        await page.goto("/command-center");
        await button("Jalankan Misi Pengadaan");
        await expect(
            page.getByRole("link", { name: "Revisi dengan Catatan" }),
        ).toBeVisible({ timeout: 30000 });
        await link("Revisi dengan Catatan");
        await check("/missions/revise");
        await field("note").fill("Cek ongkir");
        await button("Hitung ulang");
        await expect(page.getByText(/Catatan revisi · Cek ongkir/)).toBeVisible(
            { timeout: 30000 },
        );
    } finally {
        await browser.close();
    }
});
