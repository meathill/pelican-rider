// 从同一入口生成可双击的单文件版本，不依赖本地 HTTP 服务器。
import { build } from "vite";
import { mkdir, readFile, writeFile } from "node:fs/promises";
const result = await build({
	build: {
		write: false,
		assetsInlineLimit: 1000000,
		rolldownOptions: { output: { codeSplitting: false } },
	},
});
const files = (Array.isArray(result) ? result[0] : result).output;
const js = files.find((f) => f.type === "chunk" && f.isEntry);
const css = files.find((f) => f.fileName.endsWith(".css"));
if (js?.type !== "chunk" || css?.type !== "asset")
	throw Error("找不到构建入口");
const license = await readFile("public/third-party.txt", "utf8");
const template = await readFile("index.html", "utf8");
const html = template
	.replace("</head>", () => "<style>" + css.source + "</style></head>")
	.replace(
		/<script[^>]+><\/script>/,
		() =>
			'<script type="module">' +
			js.code.replace(/<\/script/gi, "<\\/script") +
			"</script>",
	);
await mkdir("output", { recursive: true });
await writeFile(
	"output/pelican-rider.html",
	html + "\n<!--\n" + license + "\n-->",
);
