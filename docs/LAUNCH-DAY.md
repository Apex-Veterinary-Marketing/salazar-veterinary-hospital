# Launch day: salazarveterinaryhospital.com

Prepared 2026-12-23. **Not live yet:** the domain still points at Webflow. The site itself is ready on `main`
(content audit, QA, redirects, forms and tags are done). What is missing is the domain.

**Do not downgrade the Webflow plan until `launch-day-check.mjs live` passes.** Webflow is what visitors see today.

## Facts

| | |
|---|---|
| Final address | `https://salazarveterinaryhospital.com` (no www; www redirects to it, same as today) |
| Worker | `salazar-veterinary-hospital` (production branch `main`) |
| Preview | https://salazar-veterinary-hospital.apex-veterinary-marketing.workers.dev |
| Registrar | Squarespace Domains (formerly Google Domains). We have no access: the client must invite us or make the change |
| Nameservers today | `ns-cloud-c1` to `ns-cloud-c4.googledomains.com` |
| In our Cloudflare account? | No, it has to be added |

## DNS records to keep

The clinic's email runs on Google Workspace. If one of these is missing after the switch, their email can break.
Read from public DNS on 2026-12-23; public lookups can't list every record, so compare with the record list inside
Squarespace too.

| Name | Type | Value |
|---|---|---|
| `@` | MX | `1 aspmx.l.google.com` |
| `@` | MX | `5 alt1.aspmx.l.google.com` |
| `@` | MX | `5 alt2.aspmx.l.google.com` |
| `@` | MX | `10 alt3.aspmx.l.google.com` |
| `@` | MX | `10 alt4.aspmx.l.google.com` |
| `@` | TXT | `v=spf1 include:_spf.google.com ~all` |
| `@` | TXT | `google-site-verification=6xzc9SIbAMaUmbsZ-bwkgPpy43wy78Wp8brxBn0rmEg` |
| `google._domainkey` | TXT | `v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAy7jFW6uHqaqIHdprKDomDd48g0x2ziI+8knlY83p7WEFmYsv1gTMaJkuCi4MDDAI30CzfGqOmJp/YhzKWWr1bha7eNXxu/uhYcWJCMccofAAATdojqrQhtA9wkPw75hhOicCzdXuFzycIs4KkhXoXr3ftjQkz4vEL3YWkrokAlC9PSGwHERvgRgS9NT0doeWWt1ZMokFvi70FRDncWM4uzwmbugWk+CQjr3AzOT3Yhz9hAvum9/mmgG//0JFxmWL83LtE45ScJ7icKCiVa4mYhANz31vXQhzDjsmRiJ8PfYVXrbR01TcYnCPXJXi4XYPGm6hIOWmmJVJelmFKs5W8QIDAQAB` |

Webflow records, the only ones to remove (they are also the way back if something goes wrong):

| Name | Type | Value |
|---|---|---|
| `@` | A | `198.202.211.1` |
| `www` | CNAME | `cdn.webflow.com` |

There is no DMARC record and DNSSEC is off. DNSSEC must still be off when the nameservers change.

## Before the switch (does not affect the live site)

1. Cloudflare → Domains → Add domain → `salazarveterinaryhospital.com` → Free plan.
2. Compare the imported records with the first table and add any that are missing. Leave the two Webflow records in
   place for now, set to **DNS only**, so the site keeps working while the nameservers change.
3. Write down the two nameservers Cloudflare gives and check them:
   `node scripts/launch-day-check.mjs dns <one-of-the-nameservers>`
4. If Webflow was edited after 2026-12-23, bring those changes here first.

## The switch

1. In Squarespace: Domains → the domain → DNS → Nameservers → use custom nameservers → paste the two from Cloudflare.
   The client can do this step. Nothing else changes there.
2. Wait until Cloudflare shows the domain as **Active**, then run `node scripts/launch-day-check.mjs dns`.
3. Cloudflare → DNS: delete only the two Webflow records.
4. Right away: Worker → Domains → Add Domain → `salazarveterinaryhospital.com`, then `www.salazarveterinaryhospital.com`.
5. Rules → template **Redirect from WWW to root** → keep the query string → Deploy.
6. SSL/TLS → Edge Certificates → **Always Use HTTPS** on.
7. Caching → Configuration → **Purge Everything** (old Webflow pages can stay in the cache).

## After the switch

1. `node scripts/launch-day-check.mjs live` (site, www, HTTPS, sitemap, every old URL)
2. By hand, on a computer and a phone:
   - the accessibility button shows up (it was not seen on the preview)
   - the Google reviews widget loads
   - these forms load: Contact Us, New Client, Prescription Refill, Careers
   - ask the clinic to confirm that email still arrives
3. Search Console: submit `https://salazarveterinaryhospital.com/sitemap.xml` and request removal of the prefix
   `https://salazarveterinaryhospital.com/blog/` (old blog removed 2026-12-23; every old post redirects to the home page).
4. Only now: downgrade the Webflow plan and mark the site as launched.

## Going back

Before the Webflow plan is downgraded: remove the two domains from the Worker, turn off the www redirect rule and add
the two Webflow records again (DNS only). The Webflow site is untouched and comes back.

## Worth knowing

- There is no call-tracking number, on Webflow or here: links dial the clinic's own number. The after-hours number in
  the footer belongs to another clinic and is correct as it is.
- The Prescription Refill page had its form hidden on Webflow. It is visible here on purpose.
