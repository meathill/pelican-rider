import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
	for (const locale of ["zh-CN", "en-US"]) {
		const page = await browser.newPage({
			locale,
			viewport:
				locale === "zh-CN"
					? { width: 1440, height: 880 }
					: { width: 1100, height: 700 },
		});
		const errors: string[] = [];
		page.on("pageerror", (e) => errors.push(e.message));
		const click = (id: string) =>
			page
				.locator('[data-id="' + id + '"]')
				.first()
				.click();
		await page.goto(
			new URL("../output/pelican-rider.html", import.meta.url).href,
		);
		await click("maps");
		assert.equal(await page.locator("dialog [data-map]").count(), 6);
		await page.screenshot({
			path: "output/playwright/maps-" + locale + ".png",
		});
		await page.locator('[data-map="3"]').click();
		await page.keyboard.press("Escape");
		await click("maps");
		assert.equal(
			await page.locator('[data-map="0"]').getAttribute("aria-pressed"),
			"true",
		);
		await page.locator('[data-map="1"]').click();
		await page.locator("dialog [data-confirm]").click();
		await click("solo");
		const art = page.locator("#art");
		await art.waitFor();
		await page.locator('[data-color="3"]').click();
		const box = (await art.boundingBox())!;
		await page.mouse.move(box.x + 50, box.y + 60);
		await page.mouse.down();
		await page.mouse.move(box.x + 130, box.y + 70, { steps: 12 });
		await page.mouse.up();
		const value = () => page.evaluate(() => localStorage.getItem("doodle"));
		const drawn = await value();
		assert.ok(drawn?.includes('"color":3'));
		await page.locator("#clear").click();
		assert.equal(await value(), "[]");
		await page.locator("#undo-art").click();
		assert.equal(await value(), drawn);
		await page.reload();
		await click("solo");
		await art.waitFor();
		await page.waitForTimeout(700);
		await page.screenshot({
			path: "output/playwright/paint-" + locale + ".png",
		});
		assert.equal(await value(), drawn);
		assert.deepEqual(errors, []);
		await page.close();
	}
} finally {
	await browser.close();
}
