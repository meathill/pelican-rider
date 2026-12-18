import { recordBest } from "./course";
import { score, type Match } from "./match";
import { storage } from "./storage";
import { og } from "@opengamehq/sdk";
import { saveRun, load } from "./scores";
import { choose, tr, back, btn, panel } from "./menu";
import { escapeText } from "./dialogs";
let hosted = false;
const key = (online: boolean) =>
	online ? "best_distance_online" : "best_distance_solo";
export async function init(
	pause: (p: boolean) => void,
	mute: (p: boolean) => void,
	join: (s: string) => void,
) {
	if (window.parent === window) return;
	try {
		const result = await Promise.race([
			og.init(),
			new Promise<undefined>((resolve) => setTimeout(resolve, 3000)),
		]);
		if (!result?.connected) return;
		hosted = true;
		og.onPause(pause);
		og.audio.onHostMute(mute);
		mute(og.audio.muted);
		og.ready();
		if (og.invite.code) join(og.invite.code);
	} catch {}
}
export const player = () => (hosted ? og.player.handle : null);
export const inviteLink = (code: string) =>
	(hosted ? og.invite.link(code) : null) ??
	location.href.split("?")[0] + "?join=" + code;
export function scoreboard(online: boolean) {
	const log = load(key(online));
	return panel(
		tr("board"),
		'<div class="row">' +
			btn("board", tr("solo"), "", online ? "" : "yellow") +
			btn("online", tr("party"), "", online ? "yellow" : "") +
			"</div><h3>" +
			tr("local") +
			" · " +
			log.best.toFixed(1) +
			' m</h3><div id="scores">' +
			tr("offline") +
			"<p>" +
			(log.runs.map((s) => s.toFixed(1) + " m").join(" · ") || "—") +
			"</p></div>" +
			back(),
	);
}
export async function fetchBoard(online: boolean) {
	const el = document.getElementById("scores");
	if (!el || !hosted) return;
	try {
		const board = og.leaderboard(key(online));
		const [res, me] = await Promise.all([board.top({ limit: 10 }), board.me()]);
		if (res.ok)
			el.innerHTML =
				res.value.entries
					.map(
						(r) =>
							'<div class="between"><span>#' +
							r.rank +
							" " +
							escapeText(r.name ?? "Pelican") +
							"</span><b>" +
							r.score.toFixed(1) +
							" m</b></div>",
					)
					.join("") +
				(me.ok && me.value ? tr("you") + " · #" + me.value.rank : "");
	} catch {}
}
export async function submitResult(
	game: Match,
	seat: number,
	online: boolean,
	notify: (s: string) => void,
) {
	const meters = score(game.riders[seat]);
	if (game.course) {
		if (!recordBest(game.course, meters))
			notify(choose("Session scores only", "成绩仅保留在当前页面"));
		return;
	}
	const id = key(online),
		log = saveRun(load(id), meters);
	try {
		if (!storage.setItem(id, JSON.stringify(log)))
			notify(choose("Session scores only", "成绩仅保留在当前页面"));
	} catch {
		notify(choose("Storage unavailable", "本地存储不可用"));
	}
	if (!hosted) return;
	try {
		if ((await og.leaderboard(id).submit(log.runs[0])).ok) return;
	} catch {}
	notify(tr("saveScore"));
}
