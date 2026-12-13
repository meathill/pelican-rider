import { names, text, type Key } from "./locale";
import { maps } from "./maps";
export const main = document.querySelector("main")!;
export let zh = (localStorage.getItem("lang") ?? navigator.language).startsWith(
	"zh",
);
export const tr = (key: Key) => text(key, zh);
export const choose = (en: string, cn: string) => (zh ? cn : en);
export function language() {
	zh = !zh;
	localStorage.setItem("lang", zh ? "zh" : "en");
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
				"normal",
				"diff",
				[tr("easy"), tr("normal"), tr("hard")],
				diff,
			).replace(
				">" + tr("normal") + "<select",
				">" + choose("Difficulty", "难度") + "<select",
			) +
			btn("back", tr("done"), "check", "yellow"),
	);
}
export function help() {
	return panel(
		tr("help"),
		"<p>" +
			choose(
				"Four pelicans. Two minutes. Farthest wins!",
				"四只鹈鹕，两分钟内跑得最远的获胜！",
			) +
			"</p>" +
			[
				["A / D", choose("Lean back / forward", "后仰 / 前倾")],
				["Space", tr("jump")],
				["LMB", choose("Draw a shared track", "按住左键画路，所有人可骑")],
				["RMB / E", choose("Erase / switch tool", "按住右键擦除 / 切换工具")],
				["R", tr("here")],
				["Esc", tr("settings")],
			]
				.map(([a, b]) => '<div class="between"><b>' + a + "</b>" + b + "</div>")
				.join("") +
			"<p>" +
			choose(
				"Erase your lines for free. Ride 1 m to erase 1 m of another track.",
				"擦自己的线免费。每骑 1 米，可以擦除其他轨道 1 米。",
			) +
			"</p>" +
			back(),
	);
}
