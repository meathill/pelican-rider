// 内嵌页面可能禁用站点存储，仍保留当前页面的选择。
const session = new Map<string, string>();
export const storage = {
	getItem(key: string) {
		if (session.has(key)) return session.get(key);
		try {
			return localStorage.getItem(key);
		} catch {
			return null;
		}
	},
	setItem(key: string, value: string) {
		session.set(key, value);
		try {
			localStorage.setItem(key, value);
			return true;
		} catch {
			return false;
		}
	},
};
