import { choose, tr } from "./menu";

export function askEditor(value?: string) {
	const popup = document.createElement("dialog");
	popup.className = "editor-prompt";
	const save = value !== undefined;
	popup.innerHTML =
		'<form method="dialog"><h3>' +
		(save
			? choose("Save as", "另存为")
			: choose("Discard unsaved changes?", "放弃未保存的更改？")) +
		"</h3>" +
		(save
			? '<input aria-label="' +
				choose("New name", "新名称") +
				'" maxlength="32" required>'
			: "") +
		'<div class="row"><button type="button">' +
		choose("Cancel", "取消") +
		'</button><button class="yellow" value="accept">' +
		(save ? tr("done") : choose("Discard", "放弃更改")) +
		"</button></div></form>";
	const input = popup.querySelector("input");
	if (input) input.value = value ?? "";
	popup.querySelector("button")!.onclick = () => popup.close();
	document.body.append(popup);
	return new Promise<string | null>((resolve) => {
		popup.onclose = () => {
			resolve(popup.returnValue === "accept" ? (input?.value ?? "") : null);
			popup.remove();
		};
		popup.showModal();
		input?.select();
	});
}
