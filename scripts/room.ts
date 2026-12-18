import { chromium } from "playwright";
import assert from "node:assert/strict";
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
			page.on("pageerror", (e) => errors.push(e.message));
			page.on("console", (msg) => {
				if (
					msg.type() === "error" &&
					!msg.text().includes("WebSocket connection")
				)
					console.log(i, msg.text().slice(0, 110));
			});
			await page.goto("http://localhost:5195/");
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
		await b.locator("#code").fill(code);
		await b.locator("[data-id=join]").click();
		await b.getByText("Bird1", { exact: false }).waitFor({ timeout: 13000 });
	}
	console.log("connected", await a.locator(".box").innerText());
	await a.locator(".box [data-id=maps]").click();
	await a.locator('[data-map="0"]').click();
	await a.locator("dialog [data-confirm]").click();
	await a.locator("[data-id=begin]").click();
	await b.locator("[data-id=draw]").waitFor({ timeout: 4000 });
	await b.mouse.move(600, 405);
	await b.mouse.down();
	await b.mouse.move(900, 350, { steps: 20 });
	await b.mouse.up();
	await b.waitForTimeout(600);
	await a.screenshot({ path: "output/playwright/host.png" });
	await b.screenshot({ path: "output/playwright/peer.png" });
	await b.locator("[data-id=voice]").click();
	await b.locator("[data-id=mic]").click();
	await b.locator("[data-id=mode]").waitFor({ timeout: 5000 });
	await b.locator("[data-id=back]").click();
	console.log("voice");
	await a.locator("#ranking").waitFor({ timeout: 190000 });
	await b.locator("#ranking").waitFor({ timeout: 4000 });
	const rows = await a.locator("#ranking").innerText();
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
	console.log(rows, errors);
	assert.deepEqual(errors, []);
} finally {
	await browser.close();
}
