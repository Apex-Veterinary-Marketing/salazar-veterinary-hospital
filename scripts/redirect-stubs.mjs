#!/usr/bin/env node
/**
 * Post-build step for sites that may be hosted somewhere that ignores _redirects
 * (GitHub Pages). Runs after `astro build` and BEFORE slash-redirects.mjs.
 *
 * For every static 301/302/308 rule in dist/_redirects whose source is a local path, writes
 * dist/<source>/index.html: an instant meta-refresh + location.replace to the target, a
 * canonical link to the target, and noindex. Google treats an instant meta refresh as a
 * permanent redirect.
 *
 * On Cloudflare Workers nothing changes: _redirects is applied before static assets, so these
 * pages are never served there. slash-redirects.mjs skips meta-refresh pages, so it adds no
 * /old -> /old/ rule for them.
 *
 * Skips dynamic rules (* or :placeholder), external targets, and sources that already have a
 * built page.
 */
import fs from "node:fs";
import path from "node:path";

const dist = process.argv[2] || "dist";
const file = path.join(dist, "_redirects");
if (!fs.existsSync(file)) { console.log("redirect-stubs: no _redirects, nothing to do"); process.exit(0); }

let site = process.env.SITE_URL || "";
if (!site) {
  for (const f of ["src/data/site.ts", "src/data/site.js"]) {
    if (!fs.existsSync(f)) continue;
    const m = fs.readFileSync(f, "utf8").match(/\burl:\s*["'`](https?:\/\/[^"'`]+)["'`]/);
    if (m) { site = m[1]; break; }
  }
}
site = site.replace(/\/+$/, "");

const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
let n = 0;
const seen = new Set();
for (const raw of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
  const line = raw.trim();
  if (!line || line.startsWith("#")) continue;
  const [from, to, code = "301"] = line.split(/\s+/);
  if (!from || !to || !/^30[128]$/.test(code)) continue;
  if (!from.startsWith("/") || /[*:]/.test(from) || /[*:]/.test(to.replace(/^https?:/, ""))) continue;
  if (!/^[A-Za-z0-9/_.-]+$/.test(from)) continue;
  const dir = path.join(dist, ...from.replace(/^\/+|\/+$/g, "").split("/"));
  if (dir === dist || seen.has(dir)) continue;
  seen.add(dir);
  const out = path.join(dir, "index.html");
  if (fs.existsSync(out)) continue;
  const abs = /^https?:\/\//.test(to) ? to : site + to;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    out,
    `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Redirecting…</title>` +
      `<meta name="robots" content="noindex"><link rel="canonical" href="${esc(abs)}">` +
      `<meta http-equiv="refresh" content="0; url=${esc(to)}">` +
      `<script>location.replace(${JSON.stringify(to)}+location.search+location.hash)</script>` +
      `</head><body><a href="${esc(to)}">Continue</a></body></html>\n`,
  );
  n++;
}
console.log(`redirect-stubs: ${n} redirect page(s) written`);
