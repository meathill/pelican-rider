import { askEditor } from "./editor-prompt";
import { Draft } from "./draft";
import { board, type Tool } from "./editor-board";
import { btn, choose, tr } from "./menu";
import {
	courses,
	parseCourse,
	FILE_LIMIT,
	saveCourse,
	type Course,
	type MapChoice,
} from "./course";
import "./editor.css";
type Trial = (map: Course, back: () => void) => void;
export function editMap(
	selection: MapChoice,
	trial: Trial,
	select: (course: Course) => void,
) {
	const root = document.createElement("dialog");
	root.className = "editor";
	root.setAttribute("aria-label", choose("Track editor", "地图创作"));
	const tools: [Tool, string, string][] = [
		["pencil", "Q · " + tr("draw"), "pencil-simple"],
		["line", choose("L · Line", "L · 直线"), ""],
		["erase", "E · " + tr("erase"), "eraser"],
		["pan", choose("Pan", "平移"), ""],
	];
	root.innerHTML =
		"<header>" +
		btn("exit", tr("back"), "arrow-left") +
		'<select id="library" aria-label="' +
		choose("Open track", "打开地图") +
		'"></select><input id="course-name" maxlength="32" aria-label="' +
		choose("Track name", "地图名称") +
		'">' +
		btn("save", choose("Save", "保存")) +
		btn("copy", choose("Save as", "另存为")) +
		btn("import", choose("Import", "导入")) +
		btn("export", choose("Export", "导出"), "download-simple") +
		'<input hidden type="file" accept=".json,application/json">' +
		btn("trial", choose("Test ride", "试骑"), "play", "yellow") +
		'</header><canvas id="draft"></canvas><footer>' +
		tools.map(([id, label, icon]) => btn(id, label, icon)).join("") +
		btn("undo", choose("Undo", "撤销")) +
		btn("redo", choose("Redo", "重做")) +
		btn("reset", choose("Start", "回起点"), "flag") +
		'<output aria-live="polite"></output></footer>';
	document.body.append(root);
	const name = root.querySelector<HTMLInputElement>("#course-name")!;
	const library = root.querySelector<HTMLSelectElement>("#library")!;
	const file = root.querySelector<HTMLInputElement>("[type=file]")!;
	const message = root.querySelector("output")!;
	const find = (key: string) =>
		root.querySelector<HTMLButtonElement>('[data-id="' + key + '"]')!;
	const canvas = root.querySelector("canvas")!;
	let draft = new Draft();
	const view = board(canvas, () => draft, refresh);
	let initial = "";
	function refresh() {
		find("undo").disabled = !draft.undo.length;
		find("redo").disabled = !draft.redo.length;
		for (const [mode] of tools)
			find(mode).setAttribute("aria-pressed", String(mode === view.mode));
		message.value = choose(
			"Shift + drag to pan · Wheel to zoom",
			"Shift 拖动平移 · 滚轮缩放",
		);
		view.render();
	}
	function list() {
		library.replaceChildren(
			new Option(choose("+ New track", "＋ 新建地图"), ""),
		);
		for (const c of courses()) library.add(new Option(c.name, c.name));
		library.value = draft.name;
	}
	function unique(base: string) {
		const names = new Set(courses().map((c) => c.name));
		if (!names.has(base)) return base;
		let i = 2;
		while (names.has(base.slice(0, 26) + " " + i)) i++;
		return base.slice(0, 26) + " " + i;
	}
	function open(map?: Course) {
		draft = new Draft(map);
		initial = name.value = map?.name ?? unique(choose("My track", "我的地图"));
		list();
		view.reset();
		refresh();
	}
	async function discard() {
		return (
			(JSON.stringify(draft.lines) === draft.saved && name.value === initial) ||
			(await askEditor()) !== null
		);
	}
	async function close() {
		if (view.busy || !(await discard())) return;
		observer.disconnect();
		root.close();
		root.remove();
	}
	root.oncancel = (e) => {
		e.preventDefault();
		close();
	};
	library.onchange = async () => {
		if (!(await discard())) {
			library.value = draft.name;
			return;
		}
		open(courses().find((c) => c.name === library.value));
	};
	function report(e: unknown) {
		message.value =
			e instanceof Error && e.message === "duplicate"
				? choose("Name in use", "名称已存在，请换个名字")
				: choose(
						"Check name, format and size (96 KB max)",
						"请检查名称、地图格式和容量（上限 96 KB）",
					);
	}
	function save(next: Course, previous?: string) {
		const persisted = saveCourse(next, previous);
		initial = name.value = draft.name = next.name;
		draft.saved = JSON.stringify(draft.lines);
		list();
		select(next);
		message.value = persisted
			? choose("Saved locally", "已保存在本机")
			: choose("Session only · export to keep", "仅本页有效，请导出备份");
	}
	file.onchange = async () => {
		const f = file.files?.[0];
		if (!f) return;
		file.value = "";
		try {
			if (f.size > FILE_LIMIT) throw Error("size");
			const data = parseCourse(await f.text());
			if (!(await discard())) return;
			data.name = unique(data.name);
			const persisted = saveCourse(data);
			open(data);
			select(data);
			message.value = persisted
				? choose("Imported", "已导入本机")
				: choose("Session only", "仅本页有效");
		} catch (e) {
			report(e);
		}
	};
	async function action(key: string) {
		if (view.busy) return;
		try {
			if (key === "exit") return close();
			if (key === "import") return file.click();
			if (key === "reset") return view.reset();
			if (key === "trial") {
				const map = draft.snapshot(name.value);
				root.close();
				trial(map, () => {
					root.showModal();
					refresh();
				});
				return;
			}
			if (key === "save") return save(draft.snapshot(name.value), draft.name);
			if (key === "copy") {
				const next = await askEditor(unique(name.value));
				if (next !== null) save(draft.snapshot(next));
				return;
			}
			if (key === "export") {
				const map = draft.snapshot(name.value);
				const a = document.createElement("a");
				a.download = map.name + ".json";
				a.href = URL.createObjectURL(
					new Blob([JSON.stringify(map)], { type: "application/json" }),
				);
				a.click();
				setTimeout(() => URL.revokeObjectURL(a.href), 1000);
				return;
			}
			if (key === "undo" || key === "redo") draft.move(key === "undo");
			for (const [mode] of tools) if (key === mode) view.mode = mode;
			refresh();
		} catch (e) {
			report(e);
		}
	}
	root.onclick = (e) => {
		const key = (e.target as HTMLElement).closest("button")?.dataset.id;
		if (key) action(key);
	};
	root.onkeydown = (e) => {
		if (e.target === name || e.target === library) return;
		if (e.metaKey || e.ctrlKey) {
			if (e.code === "KeyZ") {
				e.preventDefault();
				action(e.shiftKey ? "redo" : "undo");
			}
			if (e.code === "KeyS") {
				e.preventDefault();
				action("save");
			}
		} else if (e.code === "KeyQ") action("pencil");
		else if (e.code === "KeyE") action("erase");
		else if (e.code === "KeyL") action("line");
	};
	const observer = new ResizeObserver(view.render);
	observer.observe(canvas);
	root.showModal();
	open(typeof selection === "number" ? undefined : selection);
}
