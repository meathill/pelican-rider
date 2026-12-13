import { Track, type Point } from "./track";
import { Bike } from "./bike";
import { bird, poly, ink } from "./bird";
const c = document.querySelector("canvas")!.getContext("2d")!,
	track = new Track(),
	bike = new Bike(track, [0, 1]);
track.draw(-1, [
	[-10, 0],
	[15, 0],
]);
let last: Point | undefined;
window.onpointermove = (e) => {
	const p: Point = [
		(e.clientX - innerWidth / 3) / 50 + bike.frame.getPosition().x,
		(innerHeight * 0.6 - e.clientY) / 50,
	];
	if (last && e.buttons) track.draw(0, [last, p]);
	last = p;
};
function frame(t: number) {
	c.canvas.width = innerWidth;
	c.canvas.height = innerHeight;
	bike.drive(0, false);
	track.world.step(1 / 60);
	const { x, y } = bike.frame.getPosition();
	c.translate(innerWidth / 3 - x * 50, innerHeight * 0.6);
	for (const l of track.lines.values())
		poly(
			c,
			l.points.map(([a, b]) => [a * 50, -b * 50]),
			ink,
			4,
		);
	c.translate(x * 50, -y * 50);
	c.rotate(-bike.frame.getAngle());
	c.scale(0.68, 0.68);
	bird(c, 0, t / 1000, -bike.wheels[0].getAngle());
	requestAnimationFrame(frame);
}
frame(0);
