import { it, expect } from "vitest";
import { text, clock } from "../src/locale";
it("双语、倒计时", () => {
	expect(text("solo", false)).toBe("Play Solo");
	expect(text("solo", true)).toBe("单人开赛");
	expect(clock(61)).toBe("1:01");
});
