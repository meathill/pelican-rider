import type { Page, WebSocketRoute } from "playwright";
// 只在显式指定时替代外部 Nostr 信令。浏览器之间的 WebRTC 连接和比赛数据仍走真实通道。
const listeners = new Map<WebSocketRoute, Map<string, string[]>>();
export async function routeSignals(page: Page) {
	if (!process.argv.includes("--local-relay")) return;
	await page.routeWebSocket(/^wss:/, (socket) => {
		const subscriptions = new Map<string, string[]>();
		listeners.set(socket, subscriptions);
		socket.onClose(() => {
			listeners.delete(socket);
		});
		socket.onMessage((raw) => {
			const [type, data, filter] = JSON.parse(raw.toString());
			if (type === "REQ") {
				subscriptions.set(data, filter["#x"]);
				socket.send(JSON.stringify(["EOSE", data]));
			} else if (type === "CLOSE") subscriptions.delete(data);
			else if (type === "EVENT") {
				socket.send(JSON.stringify(["OK", data.id, true, ""]));
				for (const [peer, subs] of listeners) {
					if (peer === socket || peer.url() !== socket.url()) continue;
					for (const [id, topics] of subs)
						if (topics.includes(data.tags[0][1]))
							peer.send(JSON.stringify(["EVENT", id, data]));
				}
			}
		});
	});
}
