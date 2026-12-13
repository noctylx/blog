import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";
import { parse, type DefaultTreeAdapterTypes } from "parse5";
import subsetFont from "subset-font";
import ranges from "@fontsource-variable/noto-serif-sc/unicode.json" with { type: "json" };
import { site } from "../site.config";

const marker = '<meta name="reading-fonts">';
const fontDirectory = new URL("./files/", import.meta.resolve("@fontsource-variable/noto-serif-sc"));
const idleBytes = 192 * 1024;
const idleFiles = 24;
const cjk = /[\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}\u3000-\u303f\uff01-\uffef]/u;

// Read rendered Markdown, including HTML entities, and ignore code and UI text.
function readPage(html: string) {
  const links = new Set<string>();
  const characters = new Set<string>();
  let path = "";
  function visit(node: DefaultTreeAdapterTypes.Node, reading = false) {
    if ("value" in node && reading) {
      for (const char of node.value) if (cjk.test(char)) characters.add(char);
    }
    if ("tagName" in node) {
      if (["script", "style", "pre", "code", "svg", "template", "footer", "dialog"].includes(node.tagName)) return;
      const attr = (name: string) => node.attrs.find(a => a.name === name)?.value;
      if (node.tagName === "meta" && attr("property") === "og:url") path = new URL(attr("content")!).pathname;
      const href = attr("href");
      if (node.tagName === "a" && href?.startsWith("/") && !href.startsWith("//")) {
        links.add(new URL(href, site.url).pathname);
      }
      if (["h1", "h2", "strong"].includes(node.tagName) || /\b(signal-prose|lead)\b/.test(attr("class") ?? "")) {
        reading = true;
      }
    }
    if ("childNodes" in node) for (const child of node.childNodes) visit(child, reading);
  }
  visit(parse(html));
  return { path, links, characters };
}

// Use the package's own partition boundaries so different pages share one face per glyph.
function sourceFiles() {
  const sources = new Map<string, string>();
  for (const [name, range] of Object.entries(ranges)) {
    const id = name.replace(/^\[(\d+)\]$/, "$1");
    for (const part of range.split(",")) {
      const [first, last = first] = part.slice(2).split("-").map(hex => parseInt(hex, 16));
      for (let code = first; code <= last; code++) sources.set(String.fromCodePoint(code), id);
    }
  }
  return sources;
}

interface Slice {
  href: string;
  bytes: number;
  sample: string;
}

function warmup(current: Slice[], links: Set<string>, byPath: Map<string, Slice[]>) {
  const seen = new Set(current);
  const next = [];
  let remaining = idleBytes;
  for (const link of links) {
    for (const slice of byPath.get(link) ?? []) {
      if (seen.has(slice) || slice.bytes > remaining) continue;
      seen.add(slice);
      remaining -= slice.bytes;
      next.push(slice.sample);
      if (next.length === idleFiles) return next.join("");
    }
  }
  return next.join("");
}

async function buildFonts(dir: URL) {
  const root = fileURLToPath(dir);
  const pages = [];
  for (const file of await readdir(root, { recursive: true })) {
    if (!file.endsWith(".html")) continue;
    const filename = join(root, file);
    const html = await readFile(filename, "utf8");
    if (html.includes(marker)) pages.push({ filename, html, ...readPage(html) });
  }
  const home = pages.find(page => page.path === "/");
  if (!home) throw new Error("Missing reading-fonts marker on the blog homepage");

  const sources = sourceFiles();
  const groups = new Map<string, Set<string>>();
  for (const { characters } of pages) {
    for (const char of characters) {
      const source = sources.get(char);
      if (!source) continue;
      const key = home.characters.has(char) ? `${source}-home` : source;
      if (!groups.has(key)) groups.set(key, new Set());
      groups.get(key)!.add(char);
    }
  }

  async function asset(data: Buffer | string, extension: string) {
    const hash = createHash("sha256").update(data).digest("hex").slice(0, 12);
    const filename = `/_astro/serif-${hash}.${extension}`;
    await writeFile(join(root, filename), data);
    return filename;
  }

  const slices = new Map<string, Slice>();
  const rules = [];
  for (const [key, group] of [...groups].sort()) {
    const id = key.split("-")[0];
    const chars = [...group].sort();
    const source = await readFile(new URL(`noto-serif-sc-${id}-wght-normal.woff2`, fontDirectory));
    const font = await subsetFont(source, chars.join(""), { targetFormat: "woff2" });
    const href = await asset(font, "woff2");
    const slice = { href, bytes: font.length, sample: chars[0] };
    for (const char of chars) slices.set(char, slice);
    const range = chars.map(char => `U+${char.codePointAt(0)!.toString(16)}`).join(",");
    rules.push(`@font-face{font-family:"Noto Serif SC Variable";font-weight:200 900;font-display:fallback;src:url(${href}) format("woff2");unicode-range:${range}}`);
  }
  const css = await asset(rules.join("\n"), "css");
  const byPath = new Map(pages.map(({ path, characters }) => {
    const fonts = new Set<Slice>();
    for (const char of characters) {
      const slice = slices.get(char);
      if (slice) fonts.add(slice);
    }
    return [path, [...fonts]];
  }));

  // One representative character per unicode-range lets the browser resolve and reuse each face.
  for (const { path, filename, html, links } of pages) {
    const current = byPath.get(path)!;
    const next = warmup(current, links, byPath);
    const hints = [];
    let remaining = 128 * 1024;
    for (const { href, bytes } of current) {
      if (hints.length >= 16 || bytes > remaining) break;
      remaining -= bytes;
      hints.push(`<link rel="preload" as="font" type="font/woff2" href="${href}" crossorigin data-reading>`);
    }
    const samples = current.map(font => font.sample).join("");
    const meta = `<meta name="reading-fonts" content="${samples}" data-next="${next}">`;
    await writeFile(filename, html.replace(marker, `${hints.join("")}<link rel="stylesheet" href="${css}">${meta}`));
  }
}

export const readingFonts: AstroIntegration = {
  name: "reading-fonts",
  hooks: {
    "astro:config:setup"({ command, injectScript }) {
      if (command === "dev") injectScript("page-ssr", 'import "@fontsource-variable/noto-serif-sc";');
    },
    "astro:build:generated": ({ dir }) => buildFonts(dir),
  },
};
