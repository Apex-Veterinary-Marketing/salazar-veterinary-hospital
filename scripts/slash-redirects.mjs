#!/usr/bin/env node
/**
 * Post-build step (runs after `astro build` in `npm run build`).
 *
 * Pages are served at their canonical URL with a trailing slash (/contact-us/). Cloudflare's
 * auto-trailing-slash answers the slashless URL (/contact-us) with a 307, which is TEMPORARY,
 * and the old Webflow URLs were all slashless. So every built page gets a permanent 301 from
 * /page to /page/ in dist/_redirects, which Cloudflare serves before any page.
 * Skips the home page, meta-refresh redirect pages, paths already redirected in public/_redirects,
 * and paths with characters that need URL-encoding.
 * Dynamic rules (a * splat or :placeholder in the source) are moved to the end of the file:
 * Cloudflare counts every rule from the first dynamic one on toward its 100-dynamic-rule limit,
 * and the deploy fails once that limit is passed.
 */
import fs from "node:fs";
import path from "node:path";

const dist = process.argv[2] || "dist";
const file = path.join(dist, "_redirects");
const existing = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
const sources = new Set(
  existing.split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith("#")).map((l) => l.trim().split(/\s+/)[0]),
);

const rules = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) { walk(p); continue; }
    if (entry.name !== "index.html" || dir === dist) continue;
    if (/http-equiv="refresh"/.test(fs.readFileSync(p, "utf8"))) continue;
    const route = "/" + path.relative(dist, dir).split(path.sep).join("/");
    if (!/^[A-Za-z0-9/_.-]+$/.test(route) || sources.has(route)) continue;
    rules.push(`${route} ${route}/ 301`);
  }
})(dist);
rules.sort();

const isDynamic = (line) => {
  const t = line.trim();
  return t !== "" && !t.startsWith("#") && /[*:]/.test(t.split(/\s+/)[0]);
};
const lines = existing.split(/\r?\n/);
while (lines.length && lines[lines.length - 1] === "") lines.pop();
const staticLines = lines.filter((l) => !isDynamic(l));
const dynamicLines = lines.filter(isDynamic);
const out = [
  ...staticLines,
  "# Every page without its trailing slash -> the canonical /page/ (301; Cloudflare's own redirect is a 307).",
  ...rules,
  ...(dynamicLines.length ? ["# Dynamic rules last (Cloudflare limit: 100 rules from the first dynamic one on).", ...dynamicLines] : []),
];
fs.writeFileSync(file, out.join("\n") + "\n");
console.log(`slash-redirects: ${rules.length} rules added to ${file}${dynamicLines.length ? `, ${dynamicLines.length} dynamic rules moved last` : ""}`);
