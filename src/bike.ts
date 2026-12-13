import { Vec2, WheelJoint, Box, Circle, type Body } from "planck";
import { clamp, type Point, type Track } from "./track";
export const wrap = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));
const material = {
	density: 1,
	filterCategoryBits: 2,
	filterMaskBits: 5,
	friction: 1.2,
};
function contact(body: Body, sensor = false) {
	for (let c = body.getContactList(); c; c = c.next) {
		const h = c.contact;
		if (
			h.isTouching() &&
			(h.getFixtureA().isSensor() || h.getFixtureB().isSensor()) === sensor
		) {
			return (
				h.getFixtureA().getBody() === body ? h.getFixtureB() : h.getFixtureA()
			).getUserData() as number;
		}
	}
}
export class Bike {
	frame: Body;
	wheels: Body[];
	cooldown = 0;
	motor: WheelJoint;
	constructor(t: Track, [x, y]: Point) {
		const w = t.world;
		const f = (this.frame = w.createDynamicBody({
			position: Vec2(x, y),
			angularDamping: 3,
			bullet: true,
		}));
		f.createFixture(Box(0.64, 0.14), { ...material, density: 5 });
		f.createFixture(Circle(Vec2(0.13, 0.86), 0.32), {
			...material,
			isSensor: true,
		});
		f.createFixture(Circle(Vec2(0.33, 1.48), 0.31), {
			...material,
			isSensor: true,
		});
		const wheels = [-0.81, 0.81].map((dx) => {
			const p = Vec2(x + dx, y - 0.43);
			const wheel = w.createDynamicBody({ position: p, bullet: true });
			wheel.createFixture(Circle(0.43), material);
			const joint = new WheelJoint(
				{
					frequencyHz: 10,
					dampingRatio: 0.9,
					enableMotor: dx < 0,
					maxMotorTorque: 13,
					motorSpeed: -28,
				},
				f,
				wheel,
				p,
				Vec2(0, 1),
			);
			w.createJoint(joint);
			return { wheel, joint };
		});
		this.motor = wheels[0].joint;
		this.wheels = wheels.map((p) => p.wheel);
	}
	destroy() {
		for (const b of [this.frame, ...this.wheels]) b.getWorld().destroyBody(b);
	}
	get hit() {
		return contact(this.frame, true) !== undefined;
	}
	get floor() {
		return this.wheels.map((b) => contact(b));
	}
	drive(lean: number, jump: boolean) {
		const f = this.frame;
		const [back, front] = this.floor;
		const grounded = front !== undefined && back !== undefined;
		const a = wrap(f.getAngle());
		const speed = f.getLinearVelocity();
		this.motor.setMotorSpeed(
			-Math.max(
				28,
				Math.min(56, (speed.x * Math.cos(a) + speed.y * Math.sin(a)) / 0.43),
			),
		);
		f.applyTorque(
			clamp(
				lean * (grounded ? 7 : 10) -
					(grounded ? 0 : Math.sin(a) * 4) -
					f.getAngularVelocity() * 1.2,
				-12,
				12,
			),
			true,
		);
		this.cooldown--;
		if (jump && grounded && this.cooldown <= 0) {
			for (const b of [f, ...this.wheels])
				b.setLinearVelocity(Vec2(b.getLinearVelocity().x, 7.8));
			this.cooldown = 36;
			return true;
		}
		return false;
	}
}
