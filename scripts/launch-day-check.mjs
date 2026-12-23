// Launch-day checks for this site. See docs/LAUNCH-DAY.md.
//   node scripts/launch-day-check.mjs dns [nameserver]  mail/verification records; pass the new Cloudflare
//                                                      nameserver to check it BEFORE the switch
//   node scripts/launch-day-check.mjs live             the real domain, after the switch
import { Resolver } from "node:dns/promises";
import { readFileSync } from "node:fs";
import { siteInfo } from "../src/data/site.ts";

const ORIGIN = siteInfo.url;
const DOMAIN = new URL(ORIGIN).hostname;
const [mode = "live", nameserver] = process.argv.slice(2);
let failed = 0;
const check = (ok, label, detail = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "✔" : "✖"} ${label}${ok || !detail ? "" : ` — ${detail}`}`);
};

async function dns() {
  // The records table in the guide is the single source of truth.
  const guide = readFileSync(new URL("../docs/LAUNCH-DAY.md", import.meta.url), "utf8");
  const rows = [...guide.matchAll(/^\| `([^`]+)` \| (MX|TXT) \| `([^`]+)` \|/gm)].map(([, name, type, value]) => ({ name, type, value }));
  const resolver = new Resolver();
  if (nameserver) resolver.setServers(await new Resolver().resolve4(nameserver));
  else resolver.setServers(["1.1.1.1", "8.8.8.8"]);
  check(rows.length === 8, "guide lists 8 records to keep", `found ${rows.length}`);
  for (const { name, type, value } of rows) {
    const host = name === "@" ? DOMAIN : `${name}.${DOMAIN}`;
    let got = [];
    try {
      got = type === "MX"
        ? (await resolver.resolveMx(host)).map((r) => `${r.priority} ${r.exchange.toLowerCase()}`)
        : (await resolver.resolveTxt(host)).map((parts) => parts.join(""));
    } catch (e) { got = [e.code]; }
    check(got.includes(value), `${type} ${name} ${value.slice(0, 50)}`, `got ${got.join(" ; ").slice(0, 160)}`);
  }
}

const get = (url, redirect = "manual") =>
  fetch(url, { redirect, signal: AbortSignal.timeout(20000) }).catch((e) => ({ status: 0, headers: new Headers(), text: async () => "", url: String(e) }));
async function each(items, fn, size = 12) {
  const bad = [];
  for (let i = 0; i < items.length; i += size) bad.push(...(await Promise.all(items.slice(i, i + size).map(fn))).filter(Boolean));
  return bad;
}

async function live() {
  const home = await get(ORIGIN + "/");
  const html = await home.text();
  check(home.status === 200, "home page loads", `status ${home.status}`);
  // not data-wf-site: the port keeps that attribute
  check(!home.headers.has("x-wf-region") && !html.includes("website-files.com"), "served by the new site, not Webflow");
  check(html.includes(`<link rel="canonical" href="${ORIGIN}/"`), "canonical is the real domain");
  check(!/<meta[^>]+noindex/i.test(html), "home page can be indexed");
  check(html.includes("GTM-P89B3WD"), "Google Tag Manager is on the page");
  for (const from of [`https://www.${DOMAIN}/`, `http://${DOMAIN}/`]) {
    const r = await get(from);
    check([301, 308].includes(r.status) && r.headers.get("location")?.startsWith(ORIGIN), `${from} → ${ORIGIN}/`, `${r.status} ${r.headers.get("location")}`);
  }

  const pages = [...(await (await get(`${ORIGIN}/sitemap.xml`)).text()).matchAll(/<loc>([^<]+)/g)].map((m) => m[1]);
  check(pages.length > 0 && pages.every((u) => u.startsWith(ORIGIN)), `sitemap lists ${pages.length} pages on the real domain`);
  const badPages = await each(pages, async (u) => {
    const r = await get(u);
    return r.status === 200 && !r.headers.has("x-wf-region") ? null : `${r.status}${r.headers.has("x-wf-region") ? " (Webflow cache)" : ""} ${u}`;
  });
  check(!badPages.length, "every sitemap page loads from the new site", badPages.slice(0, 5).join(" ; "));

  const rules = readFileSync(new URL("../public/_redirects", import.meta.url), "utf8").split(/\r?\n/)
    .filter((l) => l.startsWith("/")).map((l) => l.trim().split(/\s+/));
  const badRules = await each(rules, async ([from, to]) => {
    const r = await get(ORIGIN + from);
    const where = r.headers.get("location") && new URL(r.headers.get("location"), ORIGIN).href;
    return r.status === 301 && where === ORIGIN + to ? null : `${from} gave ${r.status} ${where}`;
  });
  check(!badRules.length, `all ${rules.length} old-URL redirects work`, `${badRules.length} wrong: ${badRules.slice(0, 5).join(" ; ")}`);
}

await (mode === "dns" ? dns() : live());
console.log(failed ? `\n${failed} check(s) failed` : "\nAll checks pass");
process.exitCode = failed ? 1 : 0;
