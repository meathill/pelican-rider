import type { Room } from "trystero";
import type { Sound } from "./audio";
export class Voice {
	room: Room;
	sound: Sound;
	stream?: MediaStream;
	open = false;
	closed = false;
	muted = new Set<string>();
	nodes = new Map<string, MediaStreamAudioSourceNode>();
	meters = new Map<string, AnalyserNode>();
	targets: () => string[];
	constructor(room: Room, sound: Sound, targets: () => string[]) {
		this.targets = targets;
		this.room = room;
		this.sound = sound;
		room.onPeerStream((s, { peerId }) => {
			if (!s.getAudioTracks().length || !targets().includes(peerId)) return;
			sound.init();
			const a = new Audio();
			a.srcObject = s;
			a.muted = true;
			this.attach(peerId, s);
		});
		room.onPeerJoin(({ peerId }) => {
			this.share(peerId);
		});
	}
	share(id: string) {
		if (this.stream && this.targets().includes(id))
			void this.room.addStream(this.stream, { target: id }).catch(() => {});
	}
	attach(id: string, s: MediaStream) {
		const ctx = this.sound.ctx!;
		const node = ctx.createMediaStreamSource(s),
			meter = ctx.createAnalyser();
		this.nodes.get(id)?.disconnect();
		this.nodes.set(id, node);
		meter.fftSize = 256;
		node.connect(meter);
		this.meters.set(id, meter);
		this.route(id);
	}
	route(id: string) {
		const n = this.nodes.get(id);
		if (!n) return;
		n.disconnect();
		n.connect(this.meters.get(id)!);
		if (id === "self") {
			if (this.sound.mix && this.include) n.connect(this.sound.mix);
		} else if (!this.muted.has(id)) n.connect(this.sound.voice!);
	}
	include = false;
	toggleMute(id: string) {
		if (this.muted.has(id)) this.muted.delete(id);
		else this.muted.add(id);
		this.route(id);
	}
	active(id: string) {
		const meter = this.meters.get(id);
		if (!meter || this.muted.has(id)) return false;
		const a = new Uint8Array(256);
		meter.getByteTimeDomainData(a);
		return a.some((v) => Math.abs(v - 128) > 7);
	}
	async enable() {
		const stream = await navigator.mediaDevices.getUserMedia({
			audio: {
				echoCancellation: true,
				noiseSuppression: true,
				autoGainControl: true,
			},
		});
		if (this.closed || this.stream) {
			stream.getTracks().forEach((a) => a.stop());
			return;
		}
		this.stream = stream;
		this.talk(false);
		this.attach("self", stream);
		try {
			if (this.targets().length)
				await this.room.addStream(stream, { target: this.targets() });
		} catch (e) {
			this.stop();
			throw e;
		}
	}
	talk(v: boolean) {
		for (const a of this.stream?.getTracks() ?? []) a.enabled = this.open || v;
	}
	stop() {
		if (!this.stream) return;
		const s = this.stream;
		this.stream = undefined;
		s.getTracks().forEach((a) => a.stop());
		this.room.removeStream(s);
		this.nodes.get("self")?.disconnect();
	}
	close() {
		this.closed = true;
		this.stop();
		this.nodes.forEach((n) => n.disconnect());
	}
}
