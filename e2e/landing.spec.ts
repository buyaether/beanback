import { test, expect } from "@playwright/test";
const base = process.env.LANDING_URL ?? "http://127.0.0.1:8129/";
test.use({ channel: "chrome" });
for (const width of [360, 390, 768, 1023, 1024, 1440]) {
    test("Halaman pengenalan " + width, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await page.goto(base);
        await expect(page.locator("h1")).toBeVisible({ timeout: 3000 });
        await expect(page.locator(".demo")).toHaveAttribute(
            "href",
            process.env.DEMO_MODE === "false" ? "/login" : "/dashboard",
        );
        expect(await page.evaluate(() => document.body.scrollWidth)).toBe(
            width,
        );
        expect(
            await page.evaluate(() => document.getAnimations().length),
        ).toBeGreaterThan(0);
        const wave = page.locator(".wave");
        await expect(wave).toHaveCSS("animation-name", "pour");
        await page.reload();
        await expect(wave).toHaveCSS("animation-name", "pour");
        const heights = await wave.evaluate(el => {
            const pour = el.getAnimations().find(
                a => a instanceof CSSAnimation && a.animationName === "pour",
            )!;
            const duration = Number(pour.effect!.getTiming().duration);
            const samples = [0, 0.5, 1].map(progress => {
                pour.currentTime = duration * progress;
                return el.getBoundingClientRect().height;
            });
            pour.finish();
            return samples;
        });
        expect(heights[0]).toBe(0);
        expect(heights[1]).toBeGreaterThan(0);
        expect(heights[2]).toBeGreaterThan(heights[1]);
        const curve = wave.locator("path");
        await expect(curve).toHaveCSS("animation-name", "ripple");
        const shape = () => curve.evaluate(el => getComputedStyle(el).d);
        const initial = await shape();
        await expect.poll(shape).not.toBe(initial);
        await page.keyboard.press("End");
        await expect(page.locator("article").last()).toHaveCSS("opacity", "1");
        await page.emulateMedia({ reducedMotion: "reduce" });
        await expect(curve).toHaveCSS("animation-name", "none");
        await page.reload();
        expect(await page.evaluate(() => document.getAnimations().length)).toBe(
            0,
        );
        await page.getByText("Masuk", { exact: true }).click();
        await expect(page).toHaveURL(/login$/);
        await page.reload();
        await expect(page.locator(".access form")).toBeVisible();
        expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width);
        await page.getByRole("button", { name: "Masuk" }).click();
        await expect(page.locator('input[type="email"]')).toBeFocused();
        await page.getByText("Lupa kata sandi?").click();
        await expect(page).toHaveURL(/forgot-password$/);
        await page.goBack();
        await page
            .getByText("← Kembali", { exact: true })
            .click({ timeout: 3000 });
        await expect(page).toHaveURL(base);
    });
}
