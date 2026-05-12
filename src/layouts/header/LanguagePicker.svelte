<script lang="ts">
import { onMount } from "svelte";
import { SvelteMap } from "svelte/reactivity";
import config from "$config";
import i18nit from "$i18n";

let { locale }: { locale: string } = $props();

type Locales = (typeof config.i18n.locales)[number];

const urls = new SvelteMap<Locales, string>();

function localedURLs() {
	let links = document.head.querySelectorAll<HTMLAnchorElement>('link[rel="alternate"][hreflang]');
	links.forEach(link => {
		let locale = link.getAttribute("hreflang") as Locales;
		// In development, replace the production URL with current origin
		let url = link.href;
		if (import.meta.env.DEV) {
			try {
				url = new URL(new URL(link.href).pathname, window.location.origin).href;
			} catch {
				url = link.href;
			}
		}
		urls.set(locale, url);
	});
}

onMount(() => {
	// Initialize the URLs map
	localedURLs();

	/** Register route update hook */
	const register = () => window.swup?.hooks.on("content:replace", localedURLs);

	// Register the hook immediately if swup is already enabled, otherwise wait for the enable event
	window.swup ? register() : document.addEventListener("swup:enable", register, { once: true });
});
</script>

{#each config.i18n.locales as target}
	<a data-no-swup href={urls.get(target)} lang={target} aria-current={locale === target ? "page" : undefined} class={locale === target ? "font-bold sm:bg-primary sm:text-background pointer-events-none" : ""}>{i18nit(target)("language")}</a>
{/each}
