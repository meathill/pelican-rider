import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
	const page = await browser.newPage({
		locale: "zh-CN",
		viewport: { width: 1440, height: 880 },
	});
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	await page.goto(
		new URL("../output/pelican-rider.html", import.meta.url).href,
	);
	await page.locator("[data-id=solo]").click();
	const selected = () =>
		page
			.locator("[data-follow][aria-pressed=true]")
			.getAttribute("data-follow");
	assert.equal(await selected(), "0");
	await page.keyboard.press("3");
	assert.equal(await selected(), "2");
	await page.locator('[data-follow="1"]').click();
	assert.equal(await selected(), "1");
	await page.keyboard.press("e");
	await page.keyboard.press("e");
	assert.equal(await page.locator("[data-id=erase].yellow").count(), 1);
	await page.keyboard.press("q");
	assert.equal(await page.locator("[data-id=draw].yellow").count(), 1);
	await page.mouse.move(700, 500);
	await page.keyboard.down("Shift");
	await page.mouse.down();
	await page.mouse.move(320, 530, { steps: 7 });
	await page.mouse.up();
	await page.keyboard.up("Shift");
	await page.waitForTimeout(200);
	assert.equal(
		await page.locator("[data-follow][aria-pressed=true]").count(),
		0,
	);
	await page.keyboard.press("1");
	await page.waitForTimeout(600);
	await page.screenshot({ path: "output/playwright/camera-prep.png" });
	await page.waitForTimeout(16000);
	await page.keyboard.press("3");
	await page.mouse.move(510, 450);
	await page.mouse.down();
	await page.mouse.move(915, 398, { steps: 12 });
	await page.screenshot({ path: "output/playwright/camera-draw.png" });
	await page.mouse.up();
	assert.equal(await selected(), "2");
	assert.deepEqual(errors, []);
	console.log("镜头与工具切换通过");
} finally {
	await browser.close();
}
