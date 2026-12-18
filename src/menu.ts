import { storage } from "./storage";
import { names, text, type Key } from "./locale";
import { maps } from "./maps";
export const main = document.querySelector("main")!;
export let zh = (storage.getItem("lang") ?? navigator.language).startsWith(
	"zh",
);
export const tr = (key: Key) => text(key, zh);
export const choose = (en: string, cn: string) => (zh ? cn : en);
export function language() {
	zh = !zh;
	storage.setItem("lang", zh ? "zh" : "en");
}
export const icon = (name: string) =>
	'<i aria-hidden="true" class="ph-bold ph-' + name + '"></i>';
export function btn(key: string, label: string, symbol = "", cls = "") {
	return (
		'<button type="button" data-id="' +
		key +
		'" class="' +
		cls +
		'">' +
		(symbol ? icon(symbol) : "") +
		label +
		"</button>"
	);
}
export function tool(key: string, label: string, symbol: string, cls = "") {
	return (
		'<button data-id="' +
		key +
		'" class="small ' +
		cls +
		'" aria-label="' +
		label +
		'" title="' +
		label +
		'">' +
		icon(symbol) +
		"</button>"
	);
}
export function top(mute: boolean) {
	return (
		'<div class="top">' +
		btn("lang", tr("lang"), "translate") +
		tool("mute", tr("mute"), mute ? "speaker-slash" : "speaker-high") +
		tool("settings", tr("settings"), "gear-six") +
		"</div>"
	);
}
export const mapName = (map: number) =>
	map === 5 ? tr("random") : (zh ? names : maps)[map];
export function menu(map: number, diff: number) {
	return (
		'<div class="play">' +
		btn("solo", tr("solo") + icon("arrow-right"), "play", "yellow") +
		btn("party", tr("party") + icon("arrow-right"), "users-three") +
		'<div class="row">' +
		btn("maps", mapName(map), "map-trifold", "plain") +
		btn(
			"maps",
			tr((["easy", "normal", "hard"] as const)[diff]),
			"gauge",
			"plain",
		) +
		'</div></div><div class="bottom row">' +
		btn("help", tr("help"), "question", "plain") +
		btn("board", tr("board"), "trophy", "plain") +
		"</div>"
	);
}
export function panel(title: string, html: string, cls = "") {
	return (
		'<div class="shade"></div><section class="box ' +
		cls +
		'"><h2>' +
		title +
		"</h2>" +
		html +
		"</section>"
	);
}
export function options(key: Key, id: string, data: string[], value: number) {
	return (
		"<label>" +
		tr(key) +
		'<select id="' +
		id +
		'">' +
		data
			.map(
				(s, i) =>
					'<option value="' +
					i +
					'" ' +
					(i === value ? "selected" : "") +
					">" +
					s +
					"</option>",
			)
			.join("") +
		"</select></label>"
	);
}
export const back = () => btn("back", tr("back"), "arrow-left");
export function mapPanel(map: number, diff: number) {
	return panel(
		tr("map"),
		options(
			"map",
			"map",
			Array.from({ length: 6 }, (_, i) => mapName(i)),
			map,
		) +
			options(
				"difficulty",
				"diff",
				[tr("easy"), tr("normal"), tr("hard")],
				diff,
			) +
			btn("back", tr("done"), "check", "yellow"),
	);
}
export function help() {
	return panel(
		tr("help"),
		"<p>" +
			choose(
				"Four pelicans. Two minutes. Highest score wins!",
				"四只鹈鹕，两分钟内成绩最高的获胜！",
			) +
			"</p>" +
			[
				["A / D", choose("Lean back / forward", "后仰 / 前倾")],
				["Space", tr("jump")],
				["LMB", choose("Draw a shared track", "按住左键画路，所有人可骑")],
				["Q / E", choose("Pencil / eraser", "铅笔 / 橡皮")],
				["RMB", choose("Hold to erase", "按住右键擦除")],
				["1–4", choose("Follow a rider", "切换追踪")],
				["Shift + LMB", choose("Pan camera", "拖动画面")],
				["R", tr("here")],
				["Esc", tr("settings")],
			]
				.map(([a, b]) => '<div class="between"><b>' + a + "</b>" + b + "</div>")
				.join("") +
			"<p>" +
			choose(
				"Erase your lines for free. Score = farthest distance − other track erased.",
				"擦自己的线免费。成绩 = 最远距离 − 擦掉的其他轨道长度。",
			) +
			"</p>" +
			back(),
	);
}
