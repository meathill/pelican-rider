import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
	const page = await browser.newPage({
		locale: "zh-CN",
		viewport: { width: 1280, height: 720 },
	});
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.setDefaultTimeout(7000);
	const url = new URL("../output/pelican-rider.html", import.meta.url).href;
	await page.goto(url);
	const click = (id: string) =>
		page
			.locator('[data-id="' + id + '"]')
			.first()
			.click();
	const edit = (id: string) =>
		page.locator('dialog [data-id="' + id + '"]').click();
	await click("editor");
	await page.fill("#course-name", "断桥试骑");
	await edit("line");
	const rect = (await page.locator("#draft").boundingBox())!;
	const x = rect.x + rect.width / 2 - 140,
		y = rect.y + rect.height / 2 + 56;
	async function draw(a: number, b: number, c: number, d: number) {
		await page.mouse.move(a, b);
		await page.mouse.down();
		await page.mouse.move(c, d, { steps: 18 });
		await page.mouse.up();
	}
	await draw(x, y, x + 225, y - 20);
	await edit("pencil");
	await draw(x + 330, y + 25, x + 580, y);
	await edit("erase");
	await draw(x + 400, y - 30, x + 400, y + 45);
	await edit("undo");
	await edit("redo");
	await edit("undo");
	await edit("save");
	const read = () =>
		page.evaluate(() =>
			JSON.parse(localStorage.getItem("pelican-courses") ?? "[]"),
		);
	const saved = await read();
	assert.equal(saved[0].lines.length, 2);
	await page.screenshot({ path: "output/playwright/editor.png" });
	await edit("trial");
	await page.locator(".trial").waitFor();
	await draw(600, 420, 850, 420);
	await page.waitForTimeout(500);
	await page.keyboard.press("Escape");
	await page.waitForTimeout(300);
	await page.screenshot({ path: "output/playwright/editor-return.png" });
	await edit("save");
	assert.deepEqual(await read(), saved);
	assert.equal(
		await page.evaluate(() =>
			Object.keys(localStorage).some((key) => key.startsWith("course-best-")),
		),
		false,
	);
	const download = page.waitForEvent("download");
	await edit("export");
	const path = await (await download).path();
	const peer = await browser.newPage({
		locale: "en-US",
		viewport: { width: 1100, height: 700 },
	});
	peer.on("pageerror", (e) => errors.push(e.message));
	await peer.goto(url);
	await peer.click('[data-id="editor"]');
	await peer.locator("input[type=file]").setInputFiles(path);
	await peer.getByText("Imported", { exact: true }).waitFor({ timeout: 5000 });
	assert.deepEqual(
		await peer.evaluate(() =>
			JSON.parse(localStorage.getItem("pelican-courses")!),
		),
		saved,
	);
	await peer.locator("input[type=file]").setInputFiles({
		name: "bad.json",
		mimeType: "application/json",
		buffer: Buffer.from("{}"),
	});
	await peer.getByText(/Check name/).waitFor({ timeout: 3000 });
	await edit("copy");
	await page.fill(".editor-prompt input", "副本");
	await page.locator(".editor-prompt .yellow").click();
	await page
		.locator("#library option")
		.filter({ hasText: "副本" })
		.waitFor({ state: "attached" });
	assert.equal((await read()).length, 2);
	await edit("undo");
	await edit("exit");
	await page.locator(".editor-prompt .yellow").click();
	await page.locator(".editor").waitFor({ state: "detached" });
	await page.reload();
	await click("maps");
	await page.locator('[data-map="6"]').click();
	await page.waitForTimeout(200);
	await page.screenshot({ path: "output/playwright/library.png" });
	await page.locator("dialog [data-confirm]").click();
	await click("solo");
	await page.waitForTimeout(800);
	await page.screenshot({ path: "output/playwright/custom.png" });
	assert.deepEqual(errors, []);
	console.log("编辑、试骑、撤销重做、导入导出和正式开赛通过");
} finally {
	await browser.close();
}
