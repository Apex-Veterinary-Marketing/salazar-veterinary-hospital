// /llms.txt — business summary plus every page of the ported Webflow site (with its live meta
// description), the services under /services-2/, and the latest blog posts. Generated on every build.
import type { APIRoute } from "astro";
import { getSiteInfo } from "../lib/data/site";
import { getAllPosts, postHref } from "../lib/data/blog";
import { webflowPages, staticWebflowRoutes } from "../lib/webflow";

export const GET: APIRoute = async ({ site }) => {
  const url = (path: string) => new URL(path, site!).href;
  const info = await getSiteInfo();
  const routes = staticWebflowRoutes().filter((r) => r !== "/404");
  const services = routes.filter((r) => r.startsWith("/services-2/"));
  const pages = ["/", ...routes.filter((r) => r !== "/" && !r.startsWith("/services-2/"))];
  const line = (r: string) => {
    const m = webflowPages[r];
    return `- [${m.title}](${url(r)})${m.description ? `: ${m.description}` : ""}`;
  };
  const posts = (await getAllPosts()).slice(0, 25);

  const lines = [
    `# ${info.practiceName}`,
    "",
    `> ${[info.businessDescription, [info.address, info.addressLine2].filter(Boolean).join(", "), info.phoneNumber].filter(Boolean).join(" · ")}`,
    "",
    "## Pages",
    ...pages.map(line),
    "",
    "## Services",
    ...services.map(line),
    ...(posts.length ? ["", "## Latest blog posts", ...posts.map((p) => `- [${p.data.name.trim()}](${url(postHref(p))})${p.data.metaDescription ? `: ${p.data.metaDescription}` : ""}`)] : []),
  ];
  return new Response(lines.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
