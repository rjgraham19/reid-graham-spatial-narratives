/* Spacing check: finds near misses on the project pages, i.e. things that are
 * almost aligned but not quite, and leaves anything clearly deliberate alone.
 *
 *   node scripts/audit/spacing.mjs [slug,slug] [width,width] [origin]
 *
 * The page is read as rows of visible content (images by their frame, text by
 * its block). A row is reported when:
 *  - CENTRE: its middle is 2–24px off the page's middle. Further off than that
 *    is a deliberate left/right placement.
 *  - GAP: a paragraph between two assets has more space on one side than the
 *    other by 3px or more, but less than double. Double or more is deliberate.
 * It only reports; the fix belongs in the page's own spacing.
 */
import { createRequire } from "node:module";
import fs from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const [, , only, widths = "1440,1707", origin = "http://localhost:8091"] = process.argv;
const src = fs.readFileSync(new URL("../../src/lib/projects.ts", import.meta.url), "utf8");
const pages = [...src.matchAll(/\n    slug: "([^"]+)",([\s\S]*?)(?=\n    slug: "|$)/g)]
  .filter(([, , body]) => body.includes("credits: ["))
  .map(([, slug, body]) => [slug, body.match(/hub: "([^"]+)"/)?.[1] ?? "production-scenic"])
  .filter(([slug]) => !only || only.split(",").includes(slug));

const measure = () => {
  const page = document.body.getBoundingClientRect(); // without the scrollbar
  const mid = (page.left + page.right) / 2;
  const items = [];
  const shown = (e) => e.checkVisibility({ visibilityProperty: true }) && !e.closest("nav, header, footer, .fixed, [role=dialog]");
  const add = (type, r, name, hero = false) => r.width > 8 && r.height > 5 && items.push({ type, name, hero, l: r.left, r: r.right, t: r.top + scrollY, b: r.bottom + scrollY });
  for (const e of document.querySelectorAll("img, video, canvas, svg")) {
    const box = (e.closest(".optical-frame, button, .overflow-hidden") ?? e).getBoundingClientRect();
    const own = e.getBoundingClientRect();
    if (shown(e) && own.width > 120) add("asset", own.width < box.width || own.height < box.height ? own : box, (e.alt || e.tagName).slice(0, 40), !!e.closest(".split-photo"));
  }
  for (const e of document.querySelectorAll("button, .asset-control, [class*=glass-button]")) if (shown(e) && !e.closest(".pc") && !e.querySelector("img, video, canvas, svg[viewBox][width=\"100%\"]")) add("control", (e.closest("[aria-label='Model views']") ?? e).getBoundingClientRect(), "controls");
  for (const e of document.querySelectorAll("p, h1, h2, figcaption, .pc-in > *")) {
    if (!shown(e) || !e.textContent.trim() || (e.closest(".pc-in") && !e.matches(".pc-in > *"))) continue;
    const range = document.createRange();
    range.selectNodeContents(e);
    // Height from the letters, width from the block: ragged lines aren't misaligned.
    const ink = range.getBoundingClientRect(), box = e.getBoundingClientRect();
    add(e.matches("p") && e.textContent.length > 60 ? "text" : "label", new DOMRect(box.x, ink.y, box.width, ink.height), e.textContent.trim().slice(0, 40));
  }
  items.sort((a, b) => a.t - b.t);
  const rows = [];
  for (const i of items) {
    const row = rows.at(-1);
    if (row && i.t < row.b - 1) { row.items.push(i); row.b = Math.max(row.b, i.b); row.l = Math.min(row.l, i.l); row.r = Math.max(row.r, i.r); }
    else rows.push({ t: i.t, b: i.b, l: i.l, r: i.r, items: [i] });
  }
  const out = [];
  rows.forEach((row, n) => {
    const name = row.items[0].name;
    const off = (row.l + row.r) / 2 - mid;
    // Side-by-side heroes bleed off the left edge on purpose.
    const hero = row.items.some((i) => i.hero);
    if (!hero && Math.abs(off) >= 2 && Math.abs(off) <= 24 && row.items.some((i) => i.type !== "label")) out.push(`CENTRE ${off.toFixed(1)}px  "${name}"`);
    const above = rows[n - 1], below = rows[n + 1];
    if (row.items.every((i) => i.type === "text") && above && below && [above, below].every((r) => r.items.some((i) => i.type !== "label"))) {
      const up = row.t - above.b, down = below.t - row.b, big = Math.max(up, down), small = Math.min(up, down);
      if (big - small >= 3 && big < small * 2) out.push(`GAP above ${up.toFixed(0)} / below ${down.toFixed(0)}  "${name}"`);
    }
  });
  return out;
};

const browser = await chromium.launch();
const jobs = pages.flatMap((p) => widths.split(",").map((w) => [...p, Number(w)]));
let found = 0;
await Promise.all([0, 1, 2].map(async () => {
  for (let job; (job = jobs.shift()); ) {
    const [slug, hub, width] = job;
    const page = await browser.newPage({ viewport: { width, height: 850 }, reducedMotion: "reduce" });
    await page.goto(`${origin}/work/${hub}/${slug}`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(3500);
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < height; y += 700) { await page.evaluate((y) => scrollTo(0, y), y); await page.waitForTimeout(150); }
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(600);
    const issues = await page.evaluate(measure);
    found += issues.length;
    console.log(`${slug} @${width}: ${issues.length ? "\n   " + issues.join("\n   ") : "ok"}`);
    await page.close();
  }
}));
await browser.close();
console.log(`${found} near ${found === 1 ? "miss" : "misses"}`);
