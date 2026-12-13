import type { Sound } from "./audio";
import { choose, tr, tool } from "./menu";
import { clock } from "./locale";
export class Replay {
	recorder?: MediaRecorder;
	mime =
		typeof MediaRecorder === "undefined" ||
		!HTMLCanvasElement.prototype.captureStream
			? ""
			: [
					"video/webm;codecs=vp9,opus",
					"video/webm;codecs=vp8,opus",
					"video/mp4",
				].find((m) => MediaRecorder.isTypeSupported(m));
	url = "";
	started = 0;
	slow = 0;
	get active() {
		return this.recorder?.state === "recording";
	}
	control() {
		return this.mime
			? '<div class="rec">' +
					tool(
						"rec",
						tr("record") + " (F9)",
						this.active ? "stop-circle" : "record",
						this.active ? "red" : "",
					) +
					'<b id="elapsed"></b></div>'
			: "";
	}
	update(delta: number, notify: (s: string) => void) {
		if (!this.active) return;
		const el = document.getElementById("elapsed");
		if (el)
			el.textContent = clock(
				Math.floor((performance.now() - this.started) / 1000),
			);
		this.slow = delta > 33 ? this.slow + 1 : 0;
		if (this.slow === 75)
			notify(choose("Slow recording · F9 to stop", "录像卡顿 · F9 停止"));
	}
	toggle(canvas: HTMLCanvasElement, sound: Sound, done: () => void) {
		if (!this.mime) return;
		if (this.active) {
			this.recorder?.stop();
			return;
		}
		this.clear();
		const stream = canvas.captureStream(30);
		for (const track of sound.mix?.stream.getAudioTracks() ?? [])
			stream.addTrack(track);
		const rec = (this.recorder = new MediaRecorder(stream, {
			mimeType: this.mime,
			videoBitsPerSecond: 4000000,
			audioBitsPerSecond: 96000,
		}));
		const chunks: Blob[] = [];
		rec.ondataavailable = (e) => {
			if (e.data.size) chunks.push(e.data);
		};
		rec.onstop = () => {
			stream.getVideoTracks().forEach((t) => t.stop());
			if (this.recorder !== rec || !chunks.length) return;
			this.url = URL.createObjectURL(new Blob(chunks, { type: this.mime }));
			done();
		};
		rec.start(1000);
		this.started = performance.now();
	}
	download() {
		if (!this.url) return;
		const a = document.createElement("a");
		a.href = this.url;
		a.download =
			"pelican-rider-" +
			new Date().toISOString().replace(/\D/g, "").slice(0, 12) +
			(this.mime?.includes("mp4") ? ".mp4" : ".webm");
		a.click();
	}
	clear() {
		if (this.active) this.recorder?.stop();
		this.recorder = undefined;
		if (this.url) URL.revokeObjectURL(this.url);
		this.url = "";
	}
}
