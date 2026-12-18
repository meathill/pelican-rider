import { colors } from "./bird";
import { escapeText } from "./dialogs";
import { scoreboard, fetchBoard } from "./platform";
import type { Replay } from "./replay";
import { score, type Match, type Action } from "./match";
import { settings, results, resultArt } from "./dialogs";
import { prefs } from "./audio";
import {
	main,
	menu,
	choose,
	top,
	btn,
	tr,
	panel,
	mapPanel,
	help,
	tool,
} from "./menu";
import { multiplayer, type Party } from "./party";
import { sketch } from "./controls";
export function screen(
	next: string,
	m: Match | undefined,
	seat: number,
	party: Party | undefined,
	map: number,
	diff: number,
	eraser: boolean,
	act: (a: Action) => void,
	replay: Replay,
) {
	const dialog = next;
	const r = m?.riders[seat];
	let html = top(prefs.mute);
	if (!m) html += menu(map, diff);
	else if (m.phase === "result") html += results(m, replay.url);
	else {
		html +=
			'<div class="row tools">' +
			btn(
				"draw",
				"Q · " + tr("draw"),
				"pencil-simple",
				eraser ? "" : "yellow",
			) +
			btn("erase", "E · " + tr("erase"), "eraser", eraser ? "yellow" : "") +
			"</div>";
		html += replay.control();
		html +=
			'<div class="row follow"><span>' +
			choose("Follow", "追踪") +
			"</span>" +
			m.riders
				.map(
					(o) =>
						'<button data-follow="' +
						o.id +
						'" style="--hue:' +
						colors[o.id] +
						'"><b>' +
						(o.id + 1) +
						"</b>" +
						escapeText(o.id === seat ? tr("you") : o.name.slice(0, 7)) +
						"</button>",
				)
				.join("") +
			"</div>";

		if (r?.down && !dialog)
			html +=
				'<section class="box crash"><h2>' +
				tr(r.off ? "fall" : "crash") +
				"</h2><p>#" +
				(m.order().indexOf(r) + 1) +
				" · " +
				score(r).toFixed(1) +
				' m</p><div class="row">' +
				btn("here", "R · " + tr("here"), "", "yellow") +
				btn("restart", tr("restart"), "flag") +
				"</div></section>";
	}
	if (next === "settings") html += settings(m);
	if (next === "help") html += help();
	if (next === "maps") html += mapPanel(map, diff);
	if (next === "sketch" && r)
		html += panel(
			tr("sketch"),
			'<canvas id="art" width="440" height="320"></canvas><div class="row"><button class="small" data-color="red"></button><button class="small" data-color="black"></button><button id="clear">' +
				tr("clear") +
				"</button>" +
				btn("back", tr("done"), "check", "yellow") +
				"</div>",
		);
	if (next === "party") html += multiplayer();
	if (next === "board" || next === "online")
		html += scoreboard(next === "online");
	if (next === "lobby" && party) html += party.lobby();
	if (next === "voice" && party?.voice) html += party.mic();
	if (m && party && !dialog)
		html +=
			'<div class="mic">' + tool("voice", tr("voice"), "microphone") + "</div>";
	main.innerHTML = html;
	if (next === "board" || next === "online") void fetchBoard(next === "online");
	if (m?.phase === "result") resultArt(m, seat);
	if (next === "sketch" && r) sketch(seat, r.art, act);
}
