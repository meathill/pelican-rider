import { routeSignals } from "./test-relay.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
	channel: "chrome",
	args: [
		"--disable-background-timer-throttling",
		"--disable-renderer-backgrounding",
	],
});
try {
	const errors: string[] = [];
	const pages = await Promise.all(
		[1, 2].map(async (i) => {
			const page = await browser.newPage({
				viewport: { width: 1366, height: 768 },
				locale: "en-US",
			});
			await page.addInitScript(() => {
				Object.defineProperty(window, "MediaRecorder", { value: undefined });
				Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
					value: async () => {
						throw new Error("Denied");
					},
				});
			});
			await routeSignals(page);
			page.on("pageerror", (e) => errors.push(e.message));
			await page.goto("http://localhost:5195/");
			await page.locator("[data-id=party]").click();
			await page.locator("#name").fill("Rider" + i);
			return page;
		}),
	);
	const [a, b] = pages;
	await a.locator("[data-id=match]").click();
	await a.waitForTimeout(500);
	await b.locator("[data-id=match]").click();
	await Promise.all(
		pages.map((p) => p.locator("[data-id=draw]").waitFor({ timeout: 18000 })),
	);
	assert.equal(await a.locator("[data-id=rec]").count(), 0);
	await a.locator("[data-id=voice]").click();
	assert.equal(await a.locator("[data-id=silent1]").count(), 1);
	await a.locator("[data-id=mic]").click();
	await a.getByText("Microphone unavailable").waitFor({ timeout: 2300 });
	await a.locator("[data-id=back]").click();
	await a.close();
	await b.getByText("Host left").waitFor({ timeout: 16000 });
	assert.deepEqual(errors, []);
	console.log("Quick match, host disconnect and media fallbacks passed");
} finally {
	await browser.close();
}
