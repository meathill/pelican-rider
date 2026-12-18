import type { Action } from "./match";
export function keyboard(
	act: (a: Action) => void,
	shortcut: (key: string) => void,
	canRide: () => boolean,
	talk: (on: boolean) => void,
	stop: () => void,
) {
	const keys = new Set<string>();
	function ride(hop = false) {
		act({
			type: "ride",
			lean:
				Number(keys.has("KeyA") || keys.has("ArrowLeft")) -
				Number(keys.has("KeyD") || keys.has("ArrowRight")),
			hop,
		});
	}
	window.onkeydown = (e) => {
		if (document.querySelector("dialog[open]")) return;
		if (
			e.target instanceof HTMLInputElement ||
			e.target instanceof HTMLSelectElement ||
			e.ctrlKey ||
			e.metaKey ||
			e.altKey
		)
			return;
		if (e.code === "KeyV") talk(true);
		if (e.code === "Escape" && !e.repeat) {
			e.preventDefault();
			shortcut(e.code);
			return;
		}
		if (!canRide()) return;
		if (e.code === "Space" || e.code === "F9") e.preventDefault();
		if (e.repeat) return;
		if (["KeyA", "KeyD", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
			keys.add(e.code);
			ride(e.code === "Space");
		} else shortcut(e.code);
	};
	window.onkeyup = (e) => {
		if (e.code === "KeyV") talk(false);
		if (keys.delete(e.code)) ride();
	};
	window.onblur = () => {
		talk(false);
		stop();
		keys.clear();
		ride();
	};
	return keys;
}
