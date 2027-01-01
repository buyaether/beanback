import { test, expect } from "@playwright/test";

test.use({ channel: "chrome" });
test("Tanya AI dalam mode simulasi lokal", async ({ page }) => {
    for (const width of [360, 1023, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto("http://127.0.0.1:8129/command-center");
        const launch = page.getByRole("button", { name: "Tanya AI" });
        await launch.click();
        await expect(page.getByLabel("Pertanyaanmu")).toBeFocused();
        await expect(page).toHaveURL(/8129\/$/);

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
