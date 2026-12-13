import { storage } from "./storage";
type Results = { best: number; runs: number[] };
export function saveRun(old: Results, meters: number) {
	const value = Math.round(meters * 10) / 10;
	return {
		best: Math.max(old.best, value),
		runs: [value, ...old.runs].slice(0, 10),
	};
}
export function load(key: string): Results {
	try {
		return JSON.parse(storage.getItem(key) ?? "null") ?? { best: 0, runs: [] };
	} catch {
		return { best: 0, runs: [] };
	}
}
