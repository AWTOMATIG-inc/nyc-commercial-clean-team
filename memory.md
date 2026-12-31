# Project memory

Site: nyccleantinc.com. Next.js App Router + MongoDB, self-hosted on a VPS (PM2 app `nyc-clean`, port 3005, nginx). A push to `main` auto-deploys to production.

## Site structure (don't re-derive)

- 3 page systems: static constant-driven routes (`services/*`, `service-area/*`, `industries/*`), a MongoDB blog (`BlogModel`), and 81 MongoDB CMS landing pages (`PageModel`; the original 74 plus 7 power washing pages) at root slugs like `/janitorial-services-nyc` via `src/app/(quotes)/[slug]/page.jsx`.
- All 74 original CMS pages stay; the redirect plan was dropped (client reversed it, Dec 2026). To stop Google grouping them as duplicates, each page gets unique text through two optional `PageModel` fields, `contentTitle` (max 70) and `contentBody` (max 2000, plain text, blank line = paragraph). Edited in the dashboard `PageForm`, rendered by `src/components/quote/PageContentSection.jsx` after the stats band, hidden when empty. Features and stats still repeat across pages. Index them all; expect some long-tail ones to stay unindexed.
- Content rollout for the 74 pages is open and blocked on client input (neighborhoods, property types, services, local experience). Don't invent facts. A CSV-to-DB script must not run against production without the user's go-ahead.
- Internal links block (`RelatedPages.jsx`, `relatedPages.js`) was redesigned as two cards. Links carry `{ href, label, fullLabel }`: short `label` on screen, `fullLabel` in `title` and `aria-label`.
- Canonical service URLs: `/services/{category}/{slug}` (recurring, specialty, surface, support). Old flat routes 301 to these.
- `services/specialty.js` exports `speciality` (that spelling).
- **Homepage hero still (30 Dec 2026):** `public/images/hero-poster.webp` is the first frame of the hero video. It is used as the `poster` in `HeroSection.jsx` and preloaded in `src/app/page.js`. When the hero video changes, replace this image too, or the old picture flashes on load.

## GSC indexing fix (Sep 2026): done

- All CMS pages, static routes and blogs have metadata, canonical and og:url. Bad slugs return 404, not 500.
- `sitemap.js` covers every URL family (~162 URLs). `/booking/thankyou` is noindex.
- Duplicate routes retired with redirects in `next.config.mjs`.
- Old WordPress URLs that GSC still listed as 404 now redirect (Nov 2026). Junk probe URLs (`$`, `&`, `*`, wp-admin) stay 404 on purpose.
- Optional later: `Service`/`LocalBusiness` schema with `areaServed` and borough cross-links, only if GSC data shows many of the 74 pages unindexed.

## SEO work (Oct–Nov 2026)

Done: merged competing office/day porter/window pages, www → non-www, footer service-area links, cross-links on the 74 pages, 5 related posts per blog, shorter titles, one H1 per page, HSTS, `public/llms.txt`, LocalBusiness on homepage, NAP in footer, homepage and Blogs page slimmed (715 KB → 117 KB, 230 KB → 59 KB), more text on Contact and About.

- **HSTS on www (VPS nginx, 18 Dec 2026, not in git):** the www → non-www 308 comes from `next.config.mjs` `redirects()` and never carried the `headers()` HSTS header (Semrush Notice). Fixed in the 443 block of `/etc/nginx/sites-available/nyccleantinc.com`, right after `server_name`: `proxy_hide_header Strict-Transport-Security;` and `add_header Strict-Transport-Security "max-age=31536000" always;` (hide stops a double header on the main domain). Checked live: both hosts send it once, `/api` still 401. Old config: `~/nyccleantinc.com.nginx.bak-2026-12-18` on the VPS. Re-add after any VPS rebuild or aw-deploy rerun.
- **Blog title ≠ H1 (21 Dec 2026, af64a83):** Semrush "duplicate H1 and title" (51 posts). `src/utility/blogMetaTitle.js` adds " | nyccleantinc" if ≤70 chars, else " | NYC", else shortens; never returns the raw post title. Live check after deploy: 0 of 72 posts match the H1, none over 70.
- **Blog SEO, client request A3 (22 Dec 2026):** post pages have BlogPosting + BreadcrumbList JSON-LD, per-post og:/twitter: tags, "Published · Last Updated" line. Optional `imageAlt` on `BlogModel` (dashboard field; falls back to title). `GetTime` is now America/New_York (also booking emails, feedback dates). Comment add/remove uses `timestamps: false` so it doesn't bump `updatedAt`. The Quill editor adds `target="_blank"` to every link on save; the post page strips it from internal links at render time. FAQ schema waits on the client (editor per post?). Tested locally only; after deploy check a live post in Rich Results Test and an OG preview tool.

- **Blog upgrade (24 Dec 2026):** drafts, admin-only preview, editable URLs with redirects, SEO title and meta description, Tiptap editor with tables (Quill removed). All new `BlogModel` fields are optional, no migration, no new index. Live since 24 Dec 2026 (110da90), checked on production. DB backup from before: `~/backups/pre-blog-upgrade-2026-12-24-1050.gz` on the VPS. Image compression is still open (see the `sharp` rule below).
  - **Rule: every public blog query must use `PUBLIC_BLOG`** (`src/utility/blogRules.js`, status is not "draft"). Never filter on `status: "published"`: older posts have no status. Dashboard reads use `getBlogsAdmin.js` after `requireAdmin()`.
  - **Rollback warning:** code from before this change ignores `status`, so reverting makes drafts public. Export and delete drafts first.
  - Renaming a live post saves the old URL in `previousSlugs`, and the post page answers it with a 308. A URL used now or before by another post is refused. Show dates with `blogDate()` (`publishedAt`, else `createdAt`).
  - Editor content rules are in `src/components/dashboard/editor/editorExtensions.js`. Anything not listed there is dropped when a post is edited. An unchanged post keeps its stored HTML exactly. Article styles are `.post-content` in `globals.css`, shared by editor, preview and live page.
  - **Never import `sharp` in this app:** the VPS processor lacks x86-64-v2, so `sharp` fails to load and `next build` stops (24 Dec 2026 deploy failure, site down for a few minutes). Blog uploads are saved as they are, without compression. Test any new native package on the VPS before pushing. `deploy.sh` deletes `.next` before building, so a failed build breaks the live site. Images removed from an article stay in `uploads/blog`.
  - **Open items (24 Dec 2026):**
    1. Blog image compression (client request, not delivered, client not told yet). `sharp` can't run on the VPS. Idea: resize and convert in the browser before the upload. Until then uploads are stored as they are, including photo metadata such as GPS.
    2. Safer `deploy.sh` (on the VPS): it deletes `.next` before building, so a failed build breaks the live site. Build first, swap and restart only if the build worked.
  - Local test DB with the 72 live posts: `nyc-blog-test` in the `nyc-test-mongo` container. Set `DATABASE_URL` in the shell to use it.

- **FAQs on the 74 CMS pages (23 Dec 2026, tested locally, pushed 23 Dec 2026 in e2d4e21; FAQ texts added 23 Dec 2026):** optional `faqs [{question, answer}]` on `PageModel` (no default, no migration). Rule in `src/utility/pageFaqs.js`: 0 or exactly 3 complete pairs (Q ≤60, A ≤300, user's choice, close to the homepage FAQ lengths), shared by the API, yup and the page. PUT/POST set `faqs` only when the key is sent. Dashboard `PageForm` has 3 fixed Q/A pairs. `src/components/quote/PageFAQs.jsx` renders after Professional Care, together with FAQPage JSON-LD, and only when there are 3 complete FAQs. FAQ texts (23 Dec 2026): `scripts/data/page-faqs.json`, 104 questions. Each page has 2 FAQs shared by its service and 1 local FAQ taken from its own `contentBody`. The 5 single-page services have all 3 to themselves. The client gave no facts, so only claims already on the live pages are used, and quotes are "within 24 to 48 hours" like the homepage FAQ. `scripts/check-page-faqs.mjs` validates the file. `scripts/import-page-faqs.mjs <json> [--commit] [--env file]` sets only `faqs`, only on pages with none, and doesn't touch `updatedAt`. It's a dry run by default and reads `.env` (production!) unless you pass `--env .env.local`. Run it on the VPS after a mongodump. **Loaded to production on 23 Dec 2026: 74 pages, checked live.** Backup from before the run: `~/backups/pre-faqs-2026-12-23.gz` on the VPS. Later FAQ edits are done in the dashboard. Known, pre-existing: browser textareas send `\r\n`, so any dashboard save rewrites `contentBody` line endings (renders the same).

Open (code): Service schema, LocalBusiness on contact page, better titles and links on industry pages (restaurant, retail).

Open (not code): content writing, Google Business Profile, directory listings, backlinks (Authority Score 9).

Left alone on purpose: low text-to-HTML ratio warnings, low word count on privacy, terms and about.

## Blocked

- Real before/after photos for the 74 CMS pages. Until they arrive, some showcase titles are still "lorem ipsum" or placeholder text. The page hides a placeholder title (`/lorem|ipsum|loram|ipsam|placeholder/i`) and still shows the images. Showcase title is optional.

## Google reviews (Dec 2026): done

- 38 five-star Google reviews (English, with text) are in the `feedbacks` collection, with profile photos in `uploads/feedback/` on the VPS. Source data: `scripts/data/google-reviews-2026-12-04.json` (Apify scrape, 57 reviews, 4.9 stars).
- `scripts/import-google-reviews.mjs <json> [--commit]` replaces ALL existing reviews. Dry run by default. Run it on the VPS, not on a dev machine: photos go to local `uploads/` and `.env` points at production. It backs up the old reviews to `backups/` first.
- `getFeedback(seed, limit)` in `src/utility/getFeedback.js`: no seed gives the newest 12 (homepage). A seed (the page slug) gives a stable sample, so each CMS page shows different reviews (9). About uses seed `about` (6).
- Dates show as "Sep 2026" (`formatReviewDate`). The admin API `GET /api/feedback` returns every review (the 10 limit was removed).
- Stat copy now reads "57 Google reviews, 4.9 stars". Update it by hand when the Google count changes, in `QuoteForm.jsx`, `ManagerReview.jsx` and the About page. To refresh reviews later, scrape again and re-run the script.
- The About page no longer has hard-coded reviews. Do not use "25+ years" or any company-age claim: removed site-wide 15 Dec 2026 at the user's request (it hurt trust). "500+ facilities" and "200+ happy customers" were confirmed true by the client.
- Long Island restroom supply page text was edited by hand in the dashboard. Do not overwrite it from `content-74-pages.md`.

## Chatbot (Jul 2026): done

- Floating widget on every page. LLM is Groq (`openai/gpt-oss-120b`, `GROQ_API_KEY`), knowledge hardcoded in the system prompt, history in sessionStorage only.
- Collects quotes and posts them to `/api/quote`. Booking requests link to `/booking`.
- `facilityType` must match `industryOptions` in `src/constant/booking/booking.js`.
- The bot is named Olivia (29 Dec 2026): header and greeting in `ChatWidget.jsx`, name in `systemPrompt.js`. The client chose one short greeting for desktop and phones, without "virtual assistant" (31 Dec 2026).
- `/api/chat` has a rate limiter.
- **Quote emails (live since 30 Dec 2026, 844daf6; the user confirmed that the team alert and the customer confirmation both arrive from production):** `POST /api/quote` (website form and chat) sends a team alert to `process.env.EMAIL` and a confirmation to the customer. Code: `src/lib/quoteEmails.js`, run with `after()`, so a mail failure is only logged and never fails the quote. Confirmations are limited to one per address per hour and stop above 30 quotes per hour on the whole site; team alerts have no limit.
- Olivia's picture is `public/images/olivia.jpg` (30 Dec 2026, AI-generated photo, 256px). The broom clears the chat with one click at the client's request; don't add a confirm step back.
- Typing "cancel" (or stop, never mind) ends the quote flow at any step. Idle timer: nudge at 3 minutes, close at 10, typing resets it; a chat nobody used closes after 2.5.
- **Quote and booking forms (30 Dec 2026):** both check `res.ok`, so a failed save shows an error instead of success. A failed booking no longer opens the thank-you page or fires `booking_form_submit`. Both forms and the chat check emails with `isSingleEmail` (`src/lib/sanitize.js`), because yup's `.email()` accepts `jane@company` and the model rejects it. The footer newsletter form checks `res.ok` too.
- Local mail test: put a Gmail address and its app password in `EMAIL` and `PASS` in `.env.local`, then restart the dev server.

## Admin quote status (Dec 2026): done

- Admin Quote Requests page can change status from the table row and the drawer (`QuoteStatusSelect`). Values: `pending`, `reviewed`, `approved` (`QUOTE_STATUSES` in `quoteModel.js`).
- `QuoteModel` had no `status` field before, so nothing could save. Old quotes have none stored; the pending filter in `GET /api/quote` treats a missing status as pending.
- `PATCH /api/quote/[id]` validates the status. Auth comes from `src/proxy.js` (all non-public `/api` routes need the admin token).
- Pagination total now respects the active tab filter.
- Not browser-tested before push (commit 141bbd5). Verify on the live page.

## Trash and Activity Log (Dec 2026): live, pushed 14 Dec 2026 (171aa11), smoke-tested on production

- Local test on Docker MongoDB passed: API (401s, 409s, trash/restore/purge, legacy docs without `deletedAt`, stats, id continuity, user delete snapshot without password) and UI (Trash tabs, Undo toast, type-DELETE modal, Activity Log, View copy). Not verifiable locally: alert email delivery (dummy Gmail creds). Production smoke test passed 14 Dec 2026: trash, restore, status change, trash, delete forever, all 4 Activity Log rows with admin, New York time and real client IP.
- Email facts (checked 14 Dec 2026): Gmail login for `admin@nyccleantinc.com` works from the VPS, and the status-change email reached an outside inbox. Booking and delete alerts go from `admin@nyccleantinc.com` to itself; we have no access to that inbox; the user decided not to pursue it (14 Dec 2026). Customers get no email when they submit a booking (never built); they only get one on a status change.
- Known, out of scope: booking status PUT returns 500 when Gmail fails even though the save worked (`await transporter.sendMail` not in try/catch; the booking POST was fixed 30 Dec 2026). `npm run lint` fails on 20 older errors (none from these commits); build passes.

- Client reported "bookings get deleted automatically". Nothing deletes on its own; every loss was a manual admin DELETE, untraceable, and Atlas free tier has no backups. Fix: deletes are reversible, logged and emailed.
- Bookings and Quotes have `deletedAt` (null = live) and `deletedBy {id,name,email}`. `DELETE /api/{booking|quote}/[id]` moves to Trash. `?permanent=true` only works on a trashed record; it writes the audit row with a full snapshot first and aborts if that fails. `POST /api/{booking|quote}/[id]/restore` brings it back. Status change on a trashed record returns 409.
- **Rule: every new Booking or Quote query must add `deletedAt: null`** (or `{ $ne: null }` for Trash). Old docs have no field; `{ deletedAt: null }` matches them too. Build filters explicitly: an `undefined` value matches nothing.
- `ActivityLogModel` is append-only (no update or delete API). Actions: `booking|quote.delete|restore|purge`, `user.delete` (users stay hard-deleted, snapshot without password). Dashboard page `/dashboard/activity` (sidebar group SECURITY), read API `GET /api/activity?type=delete|restore|purge`.
- Helpers in `src/lib/audit.js`. Client IP: nginx sets `X-Real-IP $remote_addr` for nyccleantinc.com (checked Dec 2026); fallback is the last `X-Forwarded-For` entry. Times shown or emailed use `formatNewYorkTime` (`src/utility/nyTime.js`), not `GetTime` (Asia/Dhaka).
- Every booking/quote delete (Trash and forever) emails `process.env.EMAIL`. Mail failure never fails the delete.
- New booking ids continue from the highest numeric `bookingId` ever stored, so a permanent delete can't cause a duplicate id.

## Production DB lost and rebuilt (14 Dec 2026)

- The client's Atlas project was deleted by mistake; no backups (M0). New M0 cluster `cluster0.skhycyc`, org `awtomatig`, project `nyc-clean-production`, db `nyc`, user `nycclean`, network access only the VPS. VPS `.env` updated; old one in `~/env-backup-2026-12-14`.
- Restored: 74 landing pages, 38 Google reviews, 9 of 72 blog posts, one admin. Recovery kit and server backup: `C:\Users\user\Desktop\nyc-recovery\` (not in git).
- Blog posts: done 15 Dec 2026. All 72 are live at their original URLs (63 bodies rewritten, sources in the git-ignored `blog-rewrites/`). Dashboard edits no longer change a URL. DB copy from just before the import: `~/backups/pre-blog-golive-2026-12-15.gz` on the VPS. Dashboard edit of a rewritten post tested on production: URL, text and lists stay the same.
- Open: MongoDB support ticket, re-promote other admins when they register. Closed: `nycclean` password rotated; bookings and quotes are kept in the client's email, no rebuild needed; staying on free M0 by choice, so the nightly `mongodump` cron on the VPS is the only backup.
- **Local testing uses a local MongoDB in Docker, never Atlas.** Container `nyc-test-mongo` (`mongo:7`, bound to 127.0.0.1:27017; `docker start nyc-test-mongo`). `.env.local` with `DATABASE_URL=mongodb://127.0.0.1:27017/nyc-test` must override EVERY key in `.env` with a dummy value (Next merges both files). `JWT_TOKEN_EXPIRED` is seconds (86400), not `7d`.
- **Nightly DB backup (set up 14 Dec 2026):** VPS crontab `45 3 * * *` (UTC) runs `~/backup-nyc.sh`: `~/bin/mongodump` (Database Tools 100.20.1, no sudo) reads `DATABASE_URL` from the app `.env`, writes `~/backups/nyc-db/nyc-db-YYYY-MM-DD.gz` (mode 600), keeps 14 days, log `~/backups/nyc-db.log`. First dump 108 KB, all 10 collections. Restore: `~/bin/mongorestore --uri "<DATABASE_URL>" --gzip --archive=<file>` (ask first). Backups live on the same VPS only; an off-server copy is still open.
- **Open items (kept by the user, 14 Dec 2026):** (1) customer confirmation email when a booking is submitted (today customers only get mail on a status change); (2) off-server copy of the nightly DB backups.

## Power washing pages (28 Dec 2026): live, linked from 3 blogs

- 7 CMS pages created in the dashboard, DB only, no code: `/power-washing-nyc` plus `-manhattan`, `-brooklyn`, `-queens`, `-bronx`, `-staten-island`, `-long-island`.
- **Blog links added 29 Dec 2026 in the dashboard, checked live** (one sentence per post): `commercial-power-washing-in-nyc-a-guide-for-businesses` links to all 7 pages; `dumpster-pad-and-restaurant-exterior-power-washing-in-nyc` and `sidewalk-and-storefront-power-washing-for-nyc-businesses` link to `/power-washing-nyc`. Copies of the 3 posts from before the edit: `C:\Users\user\Desktop\nyc-recovery\blog-links-before-2026-12-29\three-posts-before.json` (not in git).
- User's decision (29 Dec 2026): no nav or footer links, and the pages stay as they are for now.
- **Services page (29 Dec 2026):** the Surfaces section is a Swiper carousel (3 s autoplay, pauses on hover, off for reduced motion) with a 4th card linking to `/power-washing-nyc`. That card has no `slug` in `surfaces.js` on purpose: there is no `/services/surface/` page for it. Its image is AI-generated.
- Text and images are AI-generated. The text covers indoor work (garages, loading docks, trash rooms, warehouse floors), while the 3 blogs and `careServices` in `quoteServices.js` describe mostly exterior work. The client has not confirmed the scope or the areas.
- Before/after images are captioned "Illustrative example: ...", but the shared line "Real results from real NYC facilities we service." in `src/app/(quotes)/[slug]/page.jsx` contradicts them. Open.
- Each page has its own image copies. In `PageForm`, replacing a banner or clicking an image's red X deletes the file.
- The dashboard page name list was empty before this (likely the 14 Dec DB rebuild) and now has only these 7 names. Editing an older page whose name is missing from the list is untested.
- Open, needs the client: scope and areas, real photos.

## Live Tracking demo (Dec 2026): pushed to production 18 Dec 2026 at the user's request

- Client wanted "live employee tracking" for a showcase, no brief. It is a **frontend-only demo with made-up data**; a real system comes after the scope is settled. No DB, no models, no API routes. Pages carry a "Simulated data" pill.
- `/dashboard/tracking`: MapLibre (Carto positron) map, 6 crews cycling HQ → en route → on site → returning along hand-traced road waypoints, speed ×20, positions from the clock (no randomness). Crew list with search, status and borough filters, a crew drawer, and a count badge for people per crew.
- `/dashboard/employees`: CRUD in localStorage only (`nyc-demo-employees-v1`), "Reset demo data" button. Marking people absent lowers the crew count on the map; a crew with nobody active shows as Off duty at HQ.
- Files: `src/constant/tracking/demoData.js` (all fake data), `src/lib/tracking/simulation.js`, `src/hook/useDemoEmployees.js`, `src/components/dashboard/tracking/*`, `src/components/dashboard/employees/EmployeeModal.jsx`, 2 entries under OPERATIONS in `Sidebar.jsx`.
- Phase 2 ideas for the client: dispatch a job from the map, day timeline replay, geofence alerts, real GPS from a phone app.

## GTM: done

`src/lib/gtm.js` plus the snippet in `src/app/layout.js`, using `NEXT_PUBLIC_GTM_ID`.

## Next project: Phase 1 work order (signed 12 Oct 2026)

Extend this site into a full customer-to-payment flow over 12 weeks: customer accounts with companies and properties, service intake, admin quotes with revisions, one-off Stripe payment, QuickBooks sync, scheduling, emails at each step. No saved cards, no subscriptions. The PDF at the repo root is the authoritative version.

## Rules

- Commit only, never push. The user pushes after review.
- Don't regress performance. Build was ~22–30 s.
- Never start the app with `.env` as-is. It holds production credentials.
