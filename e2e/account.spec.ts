import { test, expect, chromium } from "@playwright/test";
test("Dashboard dan formulir akses", async () => {
    test.setTimeout(120000);
    const browser = await chromium.launch({ channel: "chrome" });
    try {
        const page = await browser.newPage({
            baseURL: "http://127.0.0.1:8000",
        });
        const errors: string[] = [];
        page.on("pageerror", (e) => errors.push(e.message));
        await page.goto("/login");
        await page.getByText("Coba Demo Tanpa Login").click();
        await expect(page.getByText("Rp178.000")).toBeVisible();
        await page.getByText("30 hari", { exact: true }).click();
        await expect(page.locator(".bars div")).toHaveCount(30);
        for (const path of [
            "/dashboard",
            "/login",
            "/register",
            "/forgot-password",
            "/",
        ]) {
            await page.goto(path);
            await page.locator("h1").waitFor();
            for (const width of [360, 1023, 1024, 1440]) {
                await page.setViewportSize({ width, height: 900 });
                expect(
                    await page.evaluate(
                        () => document.documentElement.scrollWidth,
                    ),
                    path,
                ).toBeLessThanOrEqual(width);
                if (width === 1440 && path === "/dashboard")
                    await page.screenshot({
                        path: "storage/app/dashboard.png",
                        fullPage: true,
                    });
            }
        }
        expect(errors).toEqual([]);
    } finally {
        await browser.close();
    }
});
