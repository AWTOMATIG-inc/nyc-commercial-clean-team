# Task: Trash (soft delete), Activity Log and delete alerts for Bookings and Quotes

Read `memory.md` and `CLAUDE.md` first. Full plan with reasoning: `C:\Users\user\.claude\plans\deep-rolling-pascal-of-d801172c-747c-43f8-b59f-4ea178c7f5ea.md` (this file is the executable summary).

## Why

The client says "enquiries/bookings get deleted automatically". Investigation: nothing in the app deletes on its own (no TTL, cron or `deleteMany`). Every loss was a manual `DELETE` from a logged-in admin, and we can't tell who, and there are no DB backups (Atlas free tier). Make deletes reversible, attributable, and emailed.

## Decisions (already made by the user, don't re-ask)

- Bookings + Quotes get Trash and Restore. Users stay hard-deleted, but each user delete is logged with a snapshot (no password hash).
- "Delete forever" only from inside the Trash, behind a type-`DELETE` confirm, logged.
- New **Activity Log** sidebar page. No Overview widget.
- Email the admin (`process.env.EMAIL`) on every booking/quote delete (soft and permanent). No email on restore or on new quotes.

## Rules

- **Never run the app with the production `.env`.** It holds production credentials. For local runs make a gitignored `.env.local` with a test `DATABASE_URL`, a dummy `JWT_SECRET` and `EMAIL`. Ask the user for a test DB URL if you need one. (Atlas only accepts the VPS IP now, so prod is unreachable locally anyway.)
- Do NOT push. Commit only; the user pushes after review. No Claude attribution in commit messages.
- Do NOT add any new route to `PUBLIC_ROUTES` in `src/proxy.js`. Restore and activity routes must stay admin-only.
- Mongoose gotcha: a filter value of `undefined` is sent as `null` and matches nothing. Always build filters explicitly (this caused the earlier empty-dashboard bug).
- Use `America/New_York` for any time shown or emailed. Do NOT reuse `GetTime` (it uses `Asia/Dhaka`).

## Steps

### 0. nginx header check (ask the user to run on the VPS, paste the output)
`grep -rn proxy_set_header /etc/nginx/sites-enabled/ /etc/nginx/conf.d/`
- nginx sets `X-Real-IP $remote_addr`: use `x-real-ip`.
- Otherwise it only appends `$proxy_add_x_forwarded_for`: use the LAST entry of `x-forwarded-for` (the first is client-spoofable).
- Fall back to `"unknown"`.

### 1. Models + helper (commit 1)
- `src/database/models/bookingModel.js`, `quoteModel.js`: add `deletedAt: { type: Date, default: null, index: true }` and `deletedBy: { id: String, name: String, email: String }`. No migration needed: `{ deletedAt: null }` matches old docs where the field is missing.
- New `src/database/models/activityLogModel.js`: `action` enum (`booking.delete|restore|purge`, `quote.delete|restore|purge`, `user.delete`), `entityType`, `entityId`, `entityLabel` (e.g. `#014 Jane Doe`), `snapshot` (Mixed), `actor {id,name,email}`, `ip`, `userAgent`, timestamps. No update or delete API for it.
- New `src/lib/audit.js`: `getAdmin(request)` (cookie `token` through `verifyToken`, same as `src/app/api/users/[id]/route.js`; JWT has `id`, `name`, `email`), `getClientIp(request)`, `logActivity(...)`, `sendDeleteAlert(...)`. Alert uses `transporter` (`src/lib/transporter.js`) and `escapeHtml` (`src/lib/sanitize.js`), escapes admin and customer names, is wrapped in try/catch so mail failure never fails the delete.

### 2. Bookings (commit 2)
- `src/app/api/booking/[id]/route.js`
  - `DELETE` = soft delete via `findOneAndUpdate({ _id: id, deletedAt: null }, { deletedAt: new Date(), deletedBy })`; already trashed -> 404; log + alert.
  - `DELETE ?permanent=true` only if already trashed; write the audit row (full snapshot) FIRST, abort if that fails, then `findByIdAndDelete`, then alert.
  - `PUT` on a trashed booking -> 409, no customer email.
  - Invalid ObjectId -> 404 (not 500).
- New `src/app/api/booking/[id]/restore/route.js` (`POST`): `deletedAt: null, deletedBy: null`, log.
- `src/app/api/booking/route.js`: GET default filter `deletedAt: null`; `?deleted=true` returns only trashed; fix `total` to `countDocuments(searchQuery)`. POST bookingId: keep counting trashed docs; better, next id = highest existing `bookingId` (trashed included) + 1 so permanent deletes can't create duplicate ids.
- `src/app/(dashboard)/dashboard/bookings/page.jsx`: Trash (n) tab (fetches `/api/booking?deleted=true&limit=100`); delete confirm "Move this booking to Trash? You can restore it later."; after delete a toast with an Undo button that calls restore; in Trash the row actions are Restore and Delete forever (modal, must type `DELETE`). Hide `BookingDrawer` Cancel/Confirm for trashed bookings.

### 3. Quotes + stats (commit 3)
- Same pattern for `src/app/api/quote/route.js` (combine the existing `$or` for old status-less quotes with the trash filter using `$and`), `src/app/api/quote/[id]/route.js` (`PATCH` on a trashed quote -> 409), new `src/app/api/quote/[id]/restore/route.js`.
- `src/app/(dashboard)/dashboard/quotes/page.jsx`: Trash tab (server-paginated, pass `deleted=true` with `page` and `limit`), restore, delete forever.
- `src/app/(dashboard)/dashboard/pages/page-name/page.jsx` is a second copy of the quote list UI; update its delete confirm text (works unchanged against the soft-delete API).
- `src/app/api/dashboard/stats/route.js`: add `deletedAt: null` to the booking and quote counts and the "recent" queries.

### 4. Activity Log + users (commit 4)
- `src/app/api/activity/route.js`: GET, paged, `?type=` filter, read only.
- `src/app/(dashboard)/dashboard/activity/page.jsx`: table (Time in New York, Action, Record, Admin, IP) + "View copy" drawer for the snapshot; filters All / Deleted / Restored / Permanently deleted. Reuse `DataTable`, `Pagination`, `StatusBadge`, existing slate/`#1d2f64` styling.
- Sidebar (`src/components/dashboard/layout/Sidebar.jsx`): new "SECURITY" group, icon `lucide:history`. Update `Breadcrumbs.jsx` if it has a title map.
- `src/app/api/users/[id]/route.js` DELETE: load the user without `password`, `logActivity({ action: "user.delete", snapshot })`, then delete.

## Out of scope (don't fix here)

`GET /api/booking/[id]` populating a nonexistent `author`; the stray `console.log(UserModel)`; `pendingQuotes` counting all quotes; the sidebar's `pendingBookings` actually being the total; an admin self-delete guard.

## Verify

1. `npm run lint` and `npm run build` pass.
2. On a test DB: create a booking via `/booking`; delete it (leaves All, shows in Trash, Activity Log row has the right admin, New York time and IP, alert email arrives, Overview totals and sidebar badge drop); restore it (same status, restore row logged); trash again, then Delete forever (needs typing DELETE, audit row keeps the full snapshot, record gone from DB). Repeat for quotes.
3. `PUT` status on a trashed booking returns 409. `DELETE ?permanent=true` on a non-trashed booking is refused.
4. `/api/activity` and the restore routes return 401 with no login cookie.
5. Run `codegraph sync`. Add a short `memory.md` entry: the Trash model, and the rule that every new Booking or Quote query must add `deletedAt: null`.
6. Do not push. After the user pushes and it deploys, smoke test on production with a clearly named test booking and then permanently delete it.
