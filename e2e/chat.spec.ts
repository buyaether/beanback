import { test, expect } from "@playwright/test";

test.use({ channel: "chrome" });
test("Tanya AI dalam mode simulasi lokal", async ({ page }) => {
    for (const width of [360, 1023, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto("http://127.0.0.1:8129/command-center");
        const launch = page.getByRole("button", { name: "Tanya AI" });
        if (width === 360) {
            await page.mouse.move(320, 856);
            await page.mouse.down();
            await page.mouse.move(40, 500, { steps: 8 });
            await page.mouse.up();
            await expect(page.getByLabel("Pertanyaanmu")).toBeHidden();
            const moved = await launch.boundingBox();
            expect(moved!.x).toBe(16);
            await page.evaluate(() => window.scrollBy(0, 400));
            expect(await launch.boundingBox()).toEqual(moved);
        }
        await launch.click();
        await expect(page.getByLabel("Pertanyaanmu")).toBeFocused();
        await expect(page).toHaveURL(/command-center$/);
        const panel = page.locator("#assistant");
        await expect(panel).toHaveCSS("border-radius", "24px 0px 0px 24px");
        await expect(panel.locator(".chat-body")).toHaveCSS("border-radius", "0px");
        await expect(panel.locator(".chat-body")).toHaveCSS("border-top-width", "0px");
        const bounds = await panel.boundingBox();
        expect(bounds!.x).toBeGreaterThan(0);
        expect(bounds!.x + bounds!.width).toBeCloseTo(width, 0);

        await page.getByLabel("Pertanyaanmu").fill("stok");
        await page.getByRole("button", { name: "Kirim" }).click();
        await expect(page.getByRole("log")).toContainText(
            "Stok layak hari ini",
        );
        expect(
            await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
        await page.keyboard.press("Escape");
        await expect(page.getByLabel("Pertanyaanmu")).toBeHidden();
        await launch.click();
        await expect(page.getByRole("log")).toContainText(
            "Stok layak hari ini",
        );
        await page.getByText("Bersihkan chat").click();
        await expect(page.getByRole("log")).toBeEmpty();
        await page.getByRole("button", { name: "Tutup chat" }).click();
        await expect(launch).toBeFocused();
    }
});
