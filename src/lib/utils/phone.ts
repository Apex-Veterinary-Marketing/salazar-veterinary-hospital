// Phone links. Every call link dials the call-tracking
// number (site.callTrackingNumber) so calls from the website are attributed;
// the number SHOWN to visitors is always site.phoneNumber (the business line).
// Use phoneHref() for every href="tel:…" and site.phoneNumber for the text.
import type { SiteInfo } from "../../data/site";

export const toTelHref = (num?: string) => (num ? `tel:${num.replace(/[^\d+]/g, "")}` : undefined);

/** tel: link for any "call us" link or button: the tracking number when set. */
export function phoneHref(site: Pick<SiteInfo, "phoneNumber" | "callTrackingNumber">) {
  return toTelHref(site.callTrackingNumber || site.phoneNumber);
}

const last10 = (s?: string) => (s ?? "").replace(/\D/g, "").slice(-10);

/** Rewrites the practice's own tel: links (its number, the tracking number, or a 000 placeholder) to the
 *  tracking number. Other businesses' numbers (e.g. the after-hours hospitals on /emergency-care) are left
 *  as they are, so those calls still reach the right hospital. */
export function withTrackingPhone(html: string, site: Pick<SiteInfo, "phoneNumber" | "callTrackingNumber" | "ownNumberAliases">) {
  const href = phoneHref(site);
  if (!href) return html;
  const own = new Set([last10(site.phoneNumber), last10(site.callTrackingNumber), "0000000000", ...(site.ownNumberAliases ?? []).map(last10)].filter(Boolean));
  const raw = new Set(site.ownNumberAliases ?? []); // malformed placeholders (e.g. "+trackingnumber") match as written
  return html.replace(/href="tel:([^"]*)"/g, (m, num) => (own.has(last10(num)) || raw.has(num) ? `href="${href}"` : m));
}
