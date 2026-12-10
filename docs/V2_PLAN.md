# Newsletter Builder v2 — phased design

Written December 7, 2026, from a live audit of https://asme-osu.github.io/ASME-Newsletter-Builder/ and the current source on `main` (124 passing tests). Work happens on the `v2-guided-workflow` branch. Each phase leaves the builder shippable, keeps saved browser drafts readable, and ends with `npm run check` passing.

## What the audit found

| # | Problem | Evidence |
| --- | --- | --- |
| A1 | Starter content looks real and passes readiness | First visit opens a May 2026 issue with a fictional "Industry Night" naming Honda, Rolls-Royce and P&G; readiness scores 82% and flags only subject/preheader. Built-in layouts carry the same May 2026 copy. |
| A2 | Auto-fill only replaces events | After Auto-fill for Dec 7–20 the featured event stayed on May 29 and the board message still said "kick off the year". Readiness only asked to "add its calendar date". |
| A3 | University dates fill the issue | 4 of 5 auto-filled events were last day of classes, finals ×2 and commencement. The feed has no category. |
| A4 | Every event button is identical | All feed events link to the calendar embed, so each card shows the same "See calendar" button. No way to supply an RSVP link. |
| A5 | Weak generated subject | "ASME OSU: Study Tables + 4 more". No suggested preheader. |
| A6 | Overlapping entry points | Auto-fill in Calendar and Tools; New Issue / Start next issue / Templates; Brevo button and Export → Copy HTML for Brevo. |
| A7 | Eight equal tabs, no workflow | Subject and preheader (the first readiness failures) hide in Settings. |
| A8 | Readiness dialog | "Back to editing" and "Close" do the same thing; "Close" is brand red. Copying never distinguishes blockers from suggestions. |
| A9 | Heavy event cards | Six type chips, preset button, four accents, image toggle, link toggle on every card. |
| A10 | Fixed email structure | Featured → Events → Board → Links → Footer only; no reordering or other section types. |
| A11 | Single-browser drafts | Handoff is a downloaded JSON file; no shared draft or review state. |
| A12 | Two renderers | `renderPreview()` and `renderEmailHTML()` build different markup, so the preview can drift from what Brevo receives. |
| A13 | Calendar sync noise | `checkedAt` is rewritten every run, so the hourly job commits to `main` even when no event changed. |
| A14 | No email-size or client checks | Gmail clips messages over ~102 KB; nothing measures it. |

## Guiding constraints

- Static GitHub Pages site, no build step, no framework migration. New code is plain ES5-compatible modules like the existing ones.
- Browser drafts migrate forward (schema v4 → v5). Old JSON drafts still import.
- Nothing sends email from the builder. Sending stays a deliberate step in Brevo.
- Google integration follows the Officer Hub's [settings write contract](https://github.com/ASME-OSU/ASME-HUB/blob/main/integrations/apps-script/SETTINGS_WRITE_CONTRACT.md): no shared passwords or public tokens, Google pages run as the signed-in officer, and nothing is deployed from this repository.

---

## Phase 1 — Content safety

Goal: an officer cannot unknowingly send sample, practice or out-of-date content.

1. **Starter-text detection.** Move the built-in layouts and the first-run sample into `newsletter-starters.js`. Readiness compares every authored field and event against that catalogue and reports *"Starter text still in place"* with Fix. Matching is by normalized text, so it survives reordering and also catches layouts loaded later. (A1)
2. **Blockers vs. suggestions.** Readiness items gain `severity: "blocker" | "warning"`. Blockers: starter text, practice events, content dated before the issue, invalid unsubscribe variable, missing subject. The readiness card shows a blocker count; Copy HTML with blockers asks for an explicit "Copy anyway". (A1, A8)
3. **Freshness.** Featured dates are inferred from the display text when no calendar date is stored. With issue dates set, the featured event, events and announcement are checked against the issue window; without them, against today. (A2)
4. **Board-message confirmation.** New field `ann-confirmed-for`. When an issue has dates and the announcement is on, readiness asks to confirm it's still current unless it was edited or confirmed for this issue's start date. A "Still current" button sets it. (A2)
5. **Auto-fill covers the whole issue.** The dialog adds: featured-event choice (defaults to the first chapter event; "Keep current" and "No featured event" options), suggested preheader, and an announcement choice (keep for review / turn off). University-looking dates start unticked in a separate group. (A2, A3, A5)
6. **Readiness dialog cleanup.** One neutral "Back to editing" in review mode; the primary button exists only in copy mode. (A8)
7. **Remove duplicate entry points.** Auto-fill leaves the Tools menu (stays in Calendar and the guide; moves to Plan in Phase 3). New Issue and Start next issue merge into one "New issue" dialog with *Continue from this issue* and *Blank issue*. The top-bar Brevo button moves into the Export dialog / Send step. (A6)

## Phase 2 — Calendar data

Goal: the calendar feed says which events belong in a newsletter and where each one links.

> **As built (Dec 7):** tag, category and RSVP parsing live in `NewsletterCore.parseEventDescription` / `sanitizeCalendarEvent`, applied in the browser when the feed loads, rather than in the sync script. One implementation serves the builder and its tests, and the existing feed benefits without regeneration. The sync script only gained the quieter heartbeat. Officer guide: [calendar-conventions.md](calendar-conventions.md).

1. **Categories.** `scripts/sync-calendar.mjs` adds `category: "chapter" | "university"` per event. Officers can force either with `#asme` / `#university` (or `#skip-newsletter`) in the Google event description; otherwise title keywords (classes, exams, commencement, break, holiday, registration, university closed…) mark university dates. (A3)
2. **RSVP links.** A line such as `RSVP: https://…` (also `Register:`, `Sign up:`, `Link:`) in the event description becomes `link` + `linkLabel`. Tag lines are stripped from the imported description. `#featured` marks the default featured event. (A4)
3. **Client use.** Imports use the RSVP link and label when present; generic calendar links import with the button **off** (the Calendar quick link already covers them). Calendar tab gains a *Chapter events / All* filter, defaulting to chapter events. (A3, A4)
4. **Better suggestions.** Subject leads with the featured or first chapter event and its weekday ("Industry Night Thu + 3 more ASME events"), ≤65 characters. Preheader lists the next events with dates, ≤100 characters. (A5)
5. **Quieter sync.** `checkedAt` is rewritten only when events change or the previous check is ≥ 6 hours old; the client's overdue threshold moves from 6 to 8 hours. Cuts heartbeat commits from up to 24/day to at most 4. (A13)
6. **Docs.** `docs/calendar-conventions.md` explains tags for officers.

## Phase 3 — Guided workflow

Goal: the sidebar reads as the order of work.

> **As built (Dec 7):** Write is the starting step. Each step remembers its last section. Plan holds Calendar and a new **Subject & dates** panel. Review and Send are new panels (inline checklist; copy subject → preview → HTML with a "Copy anyway" state while blockers remain). Setup is a gear button containing Design, Organization and Saved & layouts. Event Auto-fill stays in Plan rather than its own panel.

1. **Four steps replace eight tabs:** **Plan** (Auto-fill, Calendar, issue dates, subject, preheader) → **Write** (Featured, Events, Announcement, Quick links, added sections) → **Review** (readiness checklist inline, link check, image checks, device/dark preview) → **Send** (copy subject, preheader, HTML; open Brevo; download; chat digest). Design, organization defaults and saved issues/templates move to a **Setup** step. Existing `tab-*` panels are regrouped, not rewritten, so Fix navigation and saved focus keep working. (A7)
2. **Step status.** Each step shows done / needs attention from readiness (e.g. Plan ✓, Write 2 to fix).
3. **Lighter event cards.** Title, date, time, location, description and button stay visible. Event type, accent, preset, and image move under "Style & image". (A9)
4. **Phone header labels.** Icon buttons gain short visible labels; Send is reachable from the step picker. (A6)

## Phase 4 — Flexible sections

Goal: officers can shape an issue beyond the fixed layout.

> **As built (Dec 7):** the built-in sections keep their `show*` flags as the source of truth; `sections` adds order. Added sections are edited inline in **Write → Sections** (max 6; block ids are per type, e.g. `spotlight-1`). New section types use one shared renderer (`renderBlockHTML`) for both the email and the preview, a first step toward Phase 6. Starting the next issue turns spotlights and recaps off and keeps opportunities.

1. **Section order (schema v5).** `state.sections` is an ordered list of `{id, type, enabled}`. Migration produces `featured, events, announce, links`. A *Layout* list in Write reorders and toggles sections; the email and digest follow it. (A10)
2. **New section types** stored in `state.blocks[id]`:
   - **Spotlight** — sponsor, officer or member: name, role/tagline, photo URL + alt, text, button.
   - **Opportunities** — up to six items: title, organization, deadline, link (internships, competitions, scholarships).
   - **Photo recap** — image + alt, caption, optional link.
3. Readiness, starter detection, digest, link checker and image checks cover the new types. The Sponsor Spotlight layout uses a real Spotlight section.

Not included: countdown timers (need an external image service and break in many clients).

## Phase 5 — Team drafts and Brevo through Google

> **Removed (Dec 10, 2026):** the team page, its Apps Script files and the builder's Team review card were taken out so the chapter isn't tied to Brevo's API; sending stays a manual copy into Brevo. See git history for the implementation.

Goal: drafts and Brevo campaigns can move through the chapter's Google account without passwords or tokens in the browser.

> **As built (Dec 9):** the uploaded file is a *team draft*, meaning the draft plus the exact email HTML, subject and preheader, so approval covers exactly what Brevo receives and no separate HTML upload is needed. The journal is append-only and hash-chained, with its head in Script Properties, so direct Sheet edits or deleted rows pause writes (contract item 4). Brevo creation writes a pending record first. An unknown outcome is settled by finding the request's 8-character name code in Brevo's draft list (no campaign tag: Brevo's free plan refuses tags with HTTP 405), or by an officer confirming it is absent, never by blind retry. By default the uploader cannot approve their own revision. The rules live in `NewsletterTeamEngine.gs.example` and are tested in Node. Not deployed.

Design, matching the Hub's contract:

- A Google Apps Script web app (`integrations/apps-script/NewsletterTeam.gs.example`, `NewsletterTeamPage.html.example`, manifest example) deployed **execute as user accessing**, with access limited to signed-in Google accounts and an officer allowlist (the chapter account is personal Gmail, so there is no domain to restrict to). It is its own page; the builder links to it. No cross-origin writes from GitHub Pages.
- **Team drafts:** officers upload the builder's draft JSON. The script validates kind/version, stores it in a configured Drive folder, and records `{requestId, issueName, status, editor, serverTime, revision}` in a private sheet under `LockService`. Statuses: Draft → Ready for review → Approved. Approval is recorded with the signed-in identity; a stale `baseRevision` returns a conflict instead of overwriting. Drafts download back into the builder with Import Draft.
- **Brevo campaign draft:** upload the exported HTML. The script creates a Brevo *draft* campaign (never sends) using an API key held in Script Properties by the chapter account owner, then can send a test to the configured chapter inbox only (changed from the signed-in officer at the user's request, Dec 9). Campaign ID is recorded for archive and stats.
- **Archive:** a read-only `?view=archive` page lists approved/sent issues with links to their stored HTML (web version).
- **Builder side:** a "Team drafts" card in Setup holds the deployed page URL (stored as an organization default; hidden until set). Export names files with issue and status so uploads are recognisable.
- Nothing is deployed by this change. Setup, owner verification and rehearsal steps are documented in `integrations/apps-script/NEWSLETTER_TEAM.md`. (A11)

## Phase 6 — Engineering and verification

1. **One renderer.** The preview shows `renderEmailHTML()` output in a sandboxed `iframe srcdoc`; `renderPreview()`'s parallel markup is removed. Image-load and dark-simulation hooks move to the iframe document. (A12)
2. **Event delegation.** Generated event cards use `data-action` attributes and one delegated listener instead of inline `onclick` strings.
3. **Email checks.** Readiness reports email size and warns above 90 KB (Gmail clips ≈102 KB). A test asserts generated HTML has no `<script>`, every `<img>` has `alt`, and links are http(s), mailto or Brevo variables.
4. **Asset version bump, README, USER_GUIDE and in-app guide** updated for the four-step flow.
5. **Verification:** `npm run check`, plus a browser pass of the main path (Auto-fill → Write → Review → Copy) at desktop and phone widths. Real Outlook/Gmail rendering still needs a Brevo test send.

**As built (December 9, 2026):** the preview writes `renderEmailHTML(state, {preview: true})` into a sandboxed frame with `document.write` rather than `srcdoc`, so the frame is ready synchronously (and testable in JSDOM). Preview mode only swaps in local icon copies, the preview logo and the dark simulation, which now recolors the email's own inline styles instead of matching parallel `.pv-*` classes. The frame refits its height with a `ResizeObserver` and keeps its previous height while images load, so typing does not make the editor jump. The size check is reported in Review on every issue. All event-card handlers, including inputs and disclosure toggles, are delegated. The browser pass covered Auto-fill → Write → Review → Copy at phone width and the preview at 1440 px.

## Out of scope

Framework or build tooling, a hosted backend outside Google, sending email from the builder, live multi-user editing.
