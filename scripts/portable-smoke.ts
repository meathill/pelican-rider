import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
	const page = await browser.newPage({
		viewport: { width: 1440, height: 880 },
		locale: "zh-CN",
		offline: true,
	});
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("request", (r) => {
		if (/^https?:/.test(r.url())) errors.push(r.url());
	});
	await page.goto(
		new URL("../output/pelican-rider.html", import.meta.url).href,
	);
	await page.evaluate(() => document.fonts.ready);
	await page.waitForTimeout(380);
	const click = (id: string) =>
		page
			.locator('[data-id="' + id + '"]')
			.first()
			.click({ timeout: 2000 });
	await page.screenshot({ path: "output/playwright/final.png" });
	await click("maps");
	await page.locator('[data-map="3"]').click();
	await page.locator("#diff").selectOption("2");
	await page.locator("dialog [data-confirm]").click();
	await click("solo");
	await page.waitForTimeout(900);
	await page.screenshot({ path: "output/playwright/portable-prep.png" });
	await page.waitForTimeout(18200);
	await page.screenshot({ path: "output/playwright/loop.png" });
	assert.deepEqual(errors, []);
	console.log("Offline file passed");
} finally {
	await browser.close();
}
