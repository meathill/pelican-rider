import { storage } from "./storage";
import type { Effect } from "./match";
export const prefs = {
	volume: 0.65,
	music: 0.22,
	sound: 0.75,
	voice: 0.85,
	mute: false,
	auto: false,
	include: false,
	...(JSON.parse(storage.getItem("options") || "{}") as Partial<
		Record<"volume" | "music" | "sound" | "voice", number>
	>),
};
export function save() {
	storage.setItem("options", JSON.stringify(prefs));
}
export class Sound {
	ctx?: AudioContext;
	out?: GainNode;
	mix?: MediaStreamAudioDestinationNode;
	music?: GainNode;
	sfx?: GainNode;
	voice?: GainNode;
	hostMute = false;
	last = 0;
	beat = 0;
	init() {
		if (this.ctx) {
			if (this.ctx.state === "suspended") void this.ctx.resume();
			return;
		}
		const ctx = (this.ctx = new AudioContext());
		this.out = ctx.createGain();
		this.mix = ctx.createMediaStreamDestination();
		this.out.connect(ctx.destination);
		this.sfx = ctx.createGain();
		this.music = ctx.createGain();
		this.voice = ctx.createGain();
		for (const g of [this.sfx, this.music]) {
			g.connect(this.out);
			g.connect(this.mix);
		}
		this.update();
	}
	update() {
		if (!this.out) return;
		this.out.gain.value = prefs.mute || this.hostMute ? 0 : prefs.volume;
		this.sfx!.gain.value = prefs.sound;
		this.music!.gain.value = prefs.music;
		this.voice!.gain.value = prefs.voice;
		this.voice!.disconnect();
		this.voice!.connect(this.out);
		if (prefs.include) this.voice!.connect(this.mix!);
		save();
	}
	tone(
		from: number,
		to: number,
		duration: number,
		wave: OscillatorType = "sine",
		music = false,
		wait = 0,
	) {
		const ctx = this.ctx;
		if (!ctx) return;
		const o = ctx.createOscillator(),
			g = ctx.createGain(),
			s = ctx.currentTime + wait;
		o.type = wave;
		o.frequency.setValueAtTime(from, s);
		o.frequency.exponentialRampToValueAtTime(to, s + duration);
		g.gain.setValueAtTime(0.0001, s);
		g.gain.linearRampToValueAtTime(0.16, s + 0.01);
		g.gain.exponentialRampToValueAtTime(0.0001, s + duration);
		o.connect(g);
		g.connect(music ? this.music! : this.sfx!);
		o.start(s);
		o.stop(s + duration);
	}
	effect(e: Effect) {
		if (e === "crash" || e === "fall") {
			this.tone(355, 117, 0.38, "sawtooth");
			this.tone(420, 160, 0.24, "square", false, 0.12);
		} else if (e === "jump") this.tone(220, 720, 0.26);
		else if (e === "land") this.tone(130, 42, 0.19);
		else if (e === "finish" || e === "start")
			[330, 440, 550, 660].forEach((n, i) =>
				this.tone(n, n, 0.38, "triangle", false, i * 0.1),
			);
		else if (e === "beep") this.tone(680, 680, 0.17);
		else this.tone(520, 200, 0.12, "triangle");
	}
	noise(duration: number, volume: number) {
		const ctx = this.ctx;
		if (!ctx) return;
		const a = ctx.createBuffer(
				1,
				Math.floor(ctx.sampleRate * duration),
				ctx.sampleRate,
			),
			d = a.getChannelData(0);
		for (let i = 0; i < d.length; i++)
			d[i] = volume * (Math.random() - 0.5) * (1 - i / d.length);
		const s = ctx.createBufferSource();
		s.buffer = a;
		s.connect(this.sfx!);
		s.start();
	}
	play(fast: boolean, speed: number) {
		const t = this.ctx?.currentTime;
		if (!t || t < this.last) return;
		this.last = t + (fast ? 0.135 : 0.19);
		const n = [
			330, 0, 392, 440, 523, 0, 392, 0, 294, 330, 392, 0, 262, 330, 294, 0,
		][this.beat++ % 16];
		if (n) this.tone(n, n, 0.21, "triangle", true);
		if (this.beat % 2)
			this.tone(this.beat % 4 === 1 ? 131 : 98, 72, 0.23, "sine", true);
		if (speed > 1) this.noise(0.03, Math.min(0.09, speed / 240));
	}
}
