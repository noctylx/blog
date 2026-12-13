import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { site } from "./site.config";
import { readingFonts } from "./scripts/reading-fonts";

// Keep existing bookmarks working after moving to one Chinese publication.
const redirects: Record<string, string> = { "/note": "/archive", "/jotting": "/archive" };
for (const locale of ["en", "ja"]) {
  for (const route of ["", "/preface", "/about", "/policy", "/jotting", "/note"]) {
    redirects[`/${locale}${route}`] = redirects[route] ?? (route || "/");
  }
}

export default defineConfig({
  site: site.url,
  trailingSlash: "never",
  redirects,
  integrations: [readingFonts, sitemap({
    filter: url => !(new URL(url).pathname in redirects) && !url.endsWith("/404"),
  })],
  markdown: { shikiConfig: { theme: "github-light" } },
});
