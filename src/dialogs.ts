import { personalBest } from "./course";
import { prefs } from "./audio";
import { tr, choose, btn, panel } from "./menu";
import { colors, bird } from "./bird";
import { label } from "./paper";
import { score, type Match } from "./match";
export function settings(m?: Match) {
	return panel(
		tr("settings"),
		(["volume", "sound", "music", "voice"] as const)
			.map(
				(k) =>
					"<label>" +
					tr(k) +
					'<input type="range" id="' +
					k +
					'" min="0" max="1" step=".01" value="' +
					prefs[k] +
					'"></label>',
			)
			.join("") +
			(["auto", "include"] as const)
				.map(
					(k) =>
						"<label>" +
						tr(k) +
						'<input type="checkbox" id="' +
						k +
						'" ' +
						(prefs[k] ? "checked" : "") +
						"></label>",
				)
				.join("") +
			btn("back", m ? tr("resume") : tr("back"), "arrow-left", "yellow") +
			(m ? btn("home", tr("home"), "house") : ""),
	);
}
export function results(game: Match, url: string) {
	const order = game.order();
	const most = [...order].sort((a, b) => b.spent - a.spent)[0];
	const fall = [...order].sort((a, b) => b.falls - a.falls)[0];
	const prize = most.spent
		? choose("Eraser champion", "拆桥王") + " · " + most.name
		: fall.falls
			? choose("Crash champion", "翻车王") + " · " + fall.name
			: "";
	return panel(
		tr("result"),
		'<canvas width="640" height="200" id="podium"></canvas><div id="ranking"></div><p id="award"></p><div class="row">' +
			btn("again", tr("again"), "arrows-clockwise", "yellow") +
			(game.course
				? "<span>" +
					tr("local") +
					" " +
					personalBest(game.course).toFixed(1) +
					" m</span>"
				: btn("board", tr("board"), "trophy")) +
			btn("home", tr("home"), "house") +
			"</div>" +
			(url ? btn("download", tr("download"), "download-simple") : ""),
		"result",
	).replace('id="award"></p>', 'id="award">' + escapeText(prize) + "</p>");
}
export function escapeText(t: string) {
	const node = document.createElement("span");
	node.textContent = t;
	return node.innerHTML;
}
export function resultArt(game: Match, seat: number) {
	const ctx = document
		.querySelector<HTMLCanvasElement>("#podium")
		?.getContext("2d");
	if (!ctx) return;
	const rows = document.querySelector("#ranking")!;
	rows.innerHTML =
		'<div class="between"><span>' +
		choose("Rider", "选手") +
		"</span><span>" +
		choose("Score · Best · Erased · Falls", "成绩 · 最远 · 擦除 · 摔车") +
		"</span></div>";
	game.order().forEach((r, i) => {
		const x = [245, 85, 405, 555][i],
			y = 141 + i * 11;
		ctx.fillStyle = colors[r.id];
		ctx.fillRect(x - 66, y, 132, 90);
		label(ctx, String(i + 1), x, y + 13, 22);
		ctx.save();
		ctx.translate(x, y - 39);
		ctx.scale(0.56, 0.56);
		bird(ctx, r.id, 1, i, r.art, 0, i === 3 ? 0.8 : 0);
		ctx.restore();
		rows.innerHTML +=
			'<div class="between"><b style="color:' +
			colors[r.id] +
			'">#' +
			(i + 1) +
			" " +
			escapeText(r.id === seat ? tr("you") : r.name) +
			"</b><span>" +
			score(r).toFixed(1) +
			" m · " +
			r.best.toFixed(1) +
			(r.spent >= 0.05 ? " m · −" : " m · ") +
			r.spent.toFixed(1) +
			" m · " +
			r.falls +
			"</span></div>";
	});
}
