const family = '440 18px "Noto Serif SC Variable"';
const hints = (page: Document) => page.querySelector<HTMLMetaElement>('meta[name="reading-fonts"]');

async function loadFonts(text: string) {
  try {
    await document.fonts.load(family, text);
  } catch {
    // A failed font request must never prevent reading or navigation.
  }
}

async function prepareFonts(page: Document, budget: number) {
  const text = import.meta.env.DEV
    ? page.querySelector("main")?.textContent?.replace(/[\u0000-\u02ff]/g, "")
    : hints(page)?.content;
  if (!text || !document.fonts || document.fonts.check(family, text)) return;
  const body = page.body;
  await Promise.race([
    loadFonts(text),
    new Promise(resolve => setTimeout(resolve, budget)),
  ]);
  // Keep a slow or failed download from restyling an article mid-read.
  if (!document.fonts.check(family, text)) body.dataset.systemSerif = "";
}

void prepareFonts(document, 80);

document.addEventListener("astro:page-load", async () => {
  const meta = hints(document);
  const next = meta?.dataset.next;
  const { connection } = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  if (!next || !document.fonts || connection?.saveData || /2g|3g/.test(connection?.effectiveType ?? "")) return;
  await document.fonts.ready;
  const pending = Array.from(next);
  while (pending.length) {
    await new Promise<void>(resolve => {
      if (window.requestIdleCallback) window.requestIdleCallback(() => resolve());
      else setTimeout(resolve, 250);
    });
    if (!meta.isConnected || document.hidden) return;
    await loadFonts(pending.splice(0, 4).join(""));
  }
});

document.addEventListener("astro:before-preparation", event => {
  const load = event.loader;
  event.loader = async () => {
    await load();
    if (event.defaultPrevented || event.signal.aborted) return;
    const page = event.newDocument;
    // Hard loads use link preloads. Here the existing document already owns the FontFace objects.
    page.querySelectorAll("link[data-reading]").forEach(link => link.remove());
    await prepareFonts(page, 160);
  };
});
