import { routeSignals } from "./test-relay.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const custom = process.argv.includes("--custom");
const tag =
	(custom ? "custom-" : "") +
	(process.argv.includes("--four") ? "four" : "two");
const browser = await chromium.launch({
	channel: "chrome",
	args: [
		"--disable-background-timer-throttling",
		"--disable-renderer-backgrounding",
		"--disable-backgrounding-occluded-windows",
		"--use-fake-device-for-media-stream",
		"--use-fake-ui-for-media-stream",
	],
});
try {
	const errors: string[] = [];
	const pages = await Promise.all(
		(process.argv.includes("--four") ? [1, 2, 3, 4] : [1, 2]).map(async (i) => {
			const page = await browser.newPage({
				viewport: { width: 1100, height: 700 },
				locale: "en-US",
			});
			await routeSignals(page);
			page.on("pageerror", (e) => errors.push(e.message));
			page.on("console", (msg) => {
				if (
					msg.type() === "error" &&
					!msg.text().includes("WebSocket connection")
				)
					console.log(i, msg.text().slice(0, 110));
			});
			await page.goto("http://localhost:5195/");
			if (custom && i === 1)
				await page.evaluate(() =>
					localStorage.setItem(
						"pelican-courses",
						JSON.stringify([
							{
								version: 1,
								name: "Test Bridge",
								lines: [
									[
										[0, 0],
										[18, 0],
									],
									[
										[25, 0],
										[60, 0],
									],
								],
							},
						]),
					),
				);
			await page.locator("[data-id=party]").click();
			await page.locator("#name").fill("Bird" + i);
			return page;
		}),
	);
	const [a, b] = pages;
	await a.locator("[data-id=create]").click();
	await a.locator("[data-id=begin]").waitFor({ timeout: 6000 });
	const code = (await a.locator("h2").innerText()).slice(-6);
	for (const b of pages.slice(1)) {
		if (process.argv.includes("--invite") && b === pages[1]) {
			await b.evaluate(() => localStorage.setItem("name", "Bird2"));
			await b.goto("http://localhost:5195/?join=" + code);
		} else {
			await b.locator("#code").fill(code);
			await b.locator("[data-id=join]").click();
		}
		await b.getByText("Bird1", { exact: false }).waitFor({ timeout: 13000 });
	}
	console.log("connected", await a.locator(".box").innerText());
	await a.locator(".box [data-id=maps]").click();
	await a.locator(custom ? '[data-map="6"]' : '[data-map="0"]').click();
	await a.locator("dialog [data-confirm]").click();
	if (custom)
		await b
			.getByText("Test Bridge", { exact: false })
			.waitFor({ timeout: 12000 });
	await a.locator("[data-id=begin]").click();
	await b.locator("[data-id=draw]").waitFor({ timeout: 4000 });
	await b.locator('[data-color="2"]').click();
	const box = (await b.locator("#art").boundingBox())!;
	await b.mouse.move(box.x + 35, box.y + 75);
	await b.mouse.down();
	await b.mouse.move(box.x + 100, box.y + 50, { steps: 10 });
	await b.mouse.up();
	// 在起跑区上方画线，避免脚本意外封死所有选手的出路。
	await b.mouse.move(600, 212);
	await b.mouse.down();
	await b.mouse.move(720, 197, { steps: 20 });
	await b.mouse.up();
	await b.waitForTimeout(600);
	await a.screenshot({ path: "output/playwright/" + tag + "-host.png" });
	await b.screenshot({ path: "output/playwright/" + tag + "-peer.png" });
	await b.locator("[data-id=voice]").click();
	await b.locator("[data-id=mic]").click();
	await b.locator("[data-id=mode]").waitFor({ timeout: 5000 });
	await b.locator("[data-id=back]").click();
	console.log("voice");
	await a.locator("#ranking").waitFor({ timeout: 190000 });
	await b.locator("#ranking").waitFor({ timeout: 4000 });
	const rows = await a.locator("#ranking").innerText();
	assert.match(rows, /\b[1-9]\d*\.\d m/);
	assert.equal(
		rows.replace("You", "Bird1"),
		(await b.locator("#ranking").innerText()).replace("You", "Bird2"),
	);
	for (const [i, p] of pages.entries()) {
		await p.locator("#ranking").waitFor({ timeout: 6000 });
		assert.equal(
			rows.replace("You", "Bird1"),
			(await p.locator("#ranking").innerText()).replace(
				"You",
				"Bird" + (i + 1),
			),
		);
	}
	await a.screenshot({ path: "output/playwright/" + tag + "-results.png" });
	if (custom)
		for (const p of pages)
			assert.equal(
				await p.evaluate(
					() =>
						Object.keys(localStorage).some((key) =>
							key.startsWith("course-best-"),
						) && !localStorage.getItem("best_distance_online"),
				),
				true,
			);
	console.log(rows, errors);
	assert.deepEqual(errors, []);
} finally {
	await browser.close();
}
