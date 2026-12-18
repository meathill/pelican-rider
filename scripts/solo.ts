import { chromium } from "playwright";
import assert from "node:assert/strict";
import { stat } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome" });
try {
	const page = await browser.newPage({
		viewport: { width: 1440, height: 880 },
		locale: "en-US",
	});
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("request", (r) => {
		if (
			!r.url().startsWith("http://localhost:5195/") &&
			!r.url().startsWith("data:")
		)
			errors.push(r.url());
	});
	await page.goto("http://localhost:5195/");
	await page.evaluate(() => document.fonts.ready);
	const shot = async (name: string) =>
		page.screenshot({ path: "output/playwright/" + name + ".png" });
	const click = async (id: string) =>
		page
			.locator('[data-id="' + id + '"]')
			.first()
			.click();
	async function draw(x: number, y: number, u: number, v: number) {
		await page.mouse.move(x, y);
		await page.mouse.down();
		await page.mouse.move(u, v, { steps: 10 });
		await page.mouse.up();
	}
	await shot("cover");
	await page.context().setOffline(true);
	await click("lang");
	await page.setViewportSize({ width: 1280, height: 720 });
	await shot("zh");
	await click("solo");
	await page.waitForTimeout(850);
	await shot("start");

	await page.locator("#art").waitFor({ timeout: 2500 });
	const box = (await page.locator("#art").boundingBox())!;
	await draw(box.x + 50, box.y + 85, box.x + 145, box.y + 60);
	await shot("art");
	await draw(734, 353, 974, 367);
	await page.keyboard.press("F9");
	await page.waitForTimeout(2600);
	await page.keyboard.press("F9");
	await page.locator("#art").waitFor({ state: "detached", timeout: 30000 });
	await page.locator(".crash").waitFor({ timeout: 45000 });
	await shot("crash");
	await page.keyboard.press("r");
	await page.keyboard.press("e");
	await page.waitForTimeout(800);
	await shot("play");
	await page.keyboard.press("Escape");
	await shot("settings");
	await click("back");
	const fps = await page.evaluate(async () => {
		const start = performance.now();
		for (let i = 0; i < 180; i++) await new Promise(requestAnimationFrame);
		return 180000 / (performance.now() - start);
	});
	console.log("fps", fps);
	await page.locator("#ranking").waitFor({ timeout: 160000 });
	await shot("result");
	const download = page.waitForEvent("download", { timeout: 4000 });
	await click("download");
	const d = await download;
	const bytes = (await stat(await d.path())).size;
	console.log(d.suggestedFilename(), bytes);
	assert.ok(bytes > 5000);
	await click("board");
	await shot("scores");
	await click("back");
	await click("again");
	await page.locator("[data-id=draw]").waitFor();
	console.log("errors", errors);
	assert.deepEqual(errors, []);
} finally {
	await browser.close();
}
