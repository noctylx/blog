import siteConfig from "./src/lib/config";

const config = siteConfig({
	title: "Noctyl's Blog",
	prologue: "Font-end Developer | Tech Enthusiast | Content Creator",
	author: {
		name: "Noctyl",
		email: "Noctylx@outlook.com",
		link: "https://github.com/noctylx"
	},
	description: "A personal blog sharing insights on front-end development and technology.",
	copyright: {
		type: "CC BY-NC-ND 4.0",
		year: "2025"
	},
	timezone: "Asia/Shanghai",
	i18n: {
		locales: ["en", "zh-cn", "ja"],
		defaultLocale: "zh-cn"
	},
	pagination: {
		note: 10,
		jotting: 24
	},
	heatmap: {
		unit: "day",
		weeks: 20
	},
	feed: {
		section: "*",
		limit: 20
	},
	latest: "*"
});

export const monolocale = Number(config.i18n.locales.length) === 1;

export default config;
