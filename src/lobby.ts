import type { Party } from "./party";
import { back, btn, tr, panel, tool, mapName, choose } from "./menu";
import { escapeText } from "./dialogs";
export function lobby(room: Party) {
	const title = room.quick
		? tr("match") + " · " + room.left
		: tr("code") + " " + room.code;
	const people = Array.from(
		{ length: 4 },
		(_, i) =>
			'<div class="between"><b>#' +
			(i + 1) +
			"</b>" +
			escapeText(
				room.players[i]?.name ??
					["…", "Pete · AI", "Billie · AI", "Salty · AI"][i],
			) +
			"</div>",
	).join("");
	return panel(
		title,
		people +
			(room.quick
				? ""
				: btn("copy", tr("copy"), "link") +
					(room.owner
						? btn("maps", mapName(room.map), "map-trifold") +
							(room.ready
								? btn("begin", tr("start"), "play", "yellow")
								: "<p>" + choose("Sending track…", "正在同步地图…") + "</p>")
						: "<p>" + mapName(room.map) + " · " + tr("waiting") + "</p>")) +
			'<div class="row">' +
			btn("home", tr("back"), "arrow-left") +
			(room.quick || !room.voice
				? ""
				: btn("voice", tr("voice"), "microphone")) +
			"</div>",
	);
}
export function mic(room: Party) {
	const v = room.voice!;
	return panel(
		tr("voice"),
		btn(
			"mic",
			v.stream ? tr("mute") : tr("voice"),
			v.stream ? "microphone-slash" : "microphone",
			"yellow",
		) +
			(v.stream ? btn("mode", v.open ? tr("open") : tr("talk"), "swap") : "") +
			room.players
				.map((p, i) =>
					p.id && p.id !== room.me
						? '<div class="between">' +
							escapeText(p.name) +
							tool(
								"silent" + i,
								tr("mute"),
								v.muted.has(p.id) ? "speaker-slash" : "speaker-high",
							) +
							"</div>"
						: "",
				)
				.join("") +
			back(),
	);
}
