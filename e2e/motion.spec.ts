import { chromium, expect, test } from "@playwright/test";

for (const reducedMotion of ["no-preference", "reduce"] as const) {
    test("Logo, gerak dan fokus BeanBack · " + reducedMotion, async () => {
        test.setTimeout(120000);
        const browser = await chromium.launch({ channel: "chrome" });
        try {
            const page = await browser.newPage({
                baseURL:
                    process.env.BEANBACK_TEST_URL ?? "http://127.0.0.1:8000",
                reducedMotion,
            });
            const errors: string[] = [];
            page.on("pageerror", (e) => errors.push(e.message));
            for (const path of [
                "/login",
                "/dashboard",
                "/inventory",
                "/suppliers",
                "/orders",
                "/pos",
                "/command-center",
            ]) {
                await page.goto(path);
                await page.locator("h1").waitFor();
                const logo = page.locator(".brand img");
                await expect(logo).toHaveAttribute("src", "/beanback.svg");
                await expect(page.locator("link[rel=icon]")).toHaveAttribute(
                    "href",
                    "/beanback.svg",
                );
                await logo.evaluate((img: HTMLImageElement) => img.decode());
                await page.evaluate(() => document.fonts.ready);
                for (const width of [360, 390, 768, 1023, 1024, 1440]) {
                    await page.setViewportSize({ width, height: 850 });
                    expect(
                        await page.evaluate(
                            () => document.documentElement.scrollWidth,
                        ),
                        path + width,
                    ).toBeLessThanOrEqual(width);
                    expect(await logo.boundingBox()).toMatchObject({
                        width: 40,
                        height: 40,
                    });
                }
            }
            const track = page.locator(".tabs .selection-line");
            const initial = await track.boundingBox();
            const tab = page.getByRole("button", {
                name: "Perubahan DB",
                exact: true,
            });
            await tab.click();
            const target = await tab.boundingBox();
            expect(target!.x).toBeGreaterThan(initial!.x);
            await expect
                .poll(async () =>
                    Math.abs((await track.boundingBox())!.x - target!.x),
                )
                .toBeLessThan(2);
            await expect(page.getByText("Aktivitas sesi demo")).toBeVisible();
            const trigger = page.getByRole("button", {
                name: "Lihat Jejak Agen",
            });
            const panel = page.getByRole("dialog");
            await trigger.click();
            await expect(panel).toHaveCSS(
                "transition-duration",
                reducedMotion === "reduce" ? "0s" : "0.5s",
            );
            await panel.getByRole("button", { name: "Tutup" }).click();
            await expect(trigger).toBeFocused();
            await trigger.click();
            await expect(panel).toBeVisible();
            await page.keyboard.press("Tab");
            expect(
                await panel.evaluate((el) =>
                    el.contains(document.activeElement),
                ),
            ).toBe(true);
            await page.keyboard.press("Escape");
            await expect(trigger).toBeFocused();
            await page.keyboard.press("Enter");
            await expect(panel).toHaveCSS("transition-duration", "0s");
            await page.keyboard.press("Escape");
            await expect(page.locator("dialog")).toHaveCount(0);
            await page.setViewportSize({ width: 360, height: 800 });
            await page.getByRole("button", { name: "Buka navigasi" }).click();
            await panel.getByRole("link", { name: "Kasir Mini" }).click();
            await expect(page.locator(".product .menu-photo")).toHaveCount(8);
            await page.route("**/api/sales/preview?*", async (route) => {
                await new Promise((resolve) => setTimeout(resolve, 350));
                await route.fulfill({ status: 503, body: "" });
            });
            await page.getByText("Caffè Latte", { exact: true }).click();
            await expect(page.getByText("Menghitung…")).toBeVisible();
            await expect(page.getByText(/Pratinjau gagal/)).toBeVisible();
            await page.goBack();
            await expect(trigger).toBeVisible();
            expect(errors).toEqual([]);
        } finally {
            await browser.close();
        }
    });
}
