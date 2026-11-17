// Blog post template in the live Webflow site's markup (src/webflow/blog-post.html, written by
// client-docs/webflow/tools/import-blog-html.mjs). Salazar's live site has no blog index page — posts are
// reached from search/sitemap only — so there is no list or card markup here.
import postTemplate from "../webflow/blog-post.html?raw";

export { postTemplate };

/** Webflow's "MMMM D, YYYY" date, in UTC (posts are dated T00:00Z). */
export const wfDate = (d: Date) => d.toLocaleDateString("en-US", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" });
