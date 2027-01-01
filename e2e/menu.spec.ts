import { test, expect } from "@playwright/test";

test.use({ channel: "chrome" });
test("Foto menu Kasir Mini dan filter kategori", async ({ page }) => {
    await page.goto("http://127.0.0.1:8129/pos");
    const photos = page.locator(".product .menu-photo");
    await expect(photos).toHaveCount(8);
    await photos.evaluateAll((nodes) =>
        Promise.all(nodes.map((node) => (node as HTMLImageElement).decode())),
    );
    for (const width of [360, 1023, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        expect(
            await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
        await expect(photos.first()).toBeVisible();
        const chat = await page.locator(".chat-launch").boundingBox();
        expect(chat!.x + chat!.width).toBeCloseTo(width - 16, 0);
        expect(chat!.y + chat!.height).toBe(880);
        await expect(page.locator(".mobile-meta")).toHaveCount(0);
        const prices = page.locator(".product code");
        expect((await prices.nth(0).boundingBox())!.y).toBeCloseTo(
            (await prices.nth(1).boundingBox())!.y,
            0,
        );
        const panel = page.locator(".pos > aside");
        if (width >= 1024) {
            const catalog = page.locator(".pos-catalog");
            const filter = page.getByRole("button", {
                name: "Semua",
                exact: true,
            });
            const fixed = [panel, filter, page.locator("main h1")];
            const positions = () =>
                Promise.all(
                    fixed.map((el) =>
                        el.evaluate((node) => node.getBoundingClientRect().top),
                    ),
                );
            const before = await positions();
            await catalog.evaluate((el) => (el.scrollTop = 400));
            expect(
                await catalog.evaluate((el) => el.scrollTop),
            ).toBeGreaterThan(0);
            expect(await positions()).toEqual(before);
            expect(
                await page.evaluate(
                    () => document.documentElement.scrollHeight,
                ),
            ).toBeLessThanOrEqual(900);
        } else {
            await expect(panel).toHaveCSS("position", "static");
        }
    }
    await page
        .getByRole("button", { name: "Paket Promo", exact: true })
        .click();
    await expect(photos).toHaveCount(2);
    await expect(photos.first()).toHaveAttribute(
        "src",
        "/menu/paket-pagi-hujan.webp",
    );
    await photos.first().click();
    await expect(page.locator(".pos aside")).toContainText("Paket Pagi Hujan");
});
