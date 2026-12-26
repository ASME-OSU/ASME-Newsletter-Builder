# ASME at OSU Newsletter Builder

A static newsletter builder for creating ASME at Ohio State campaigns and copying email-safe HTML into Brevo.

**Open the builder:** [asme-osu.github.io/ASME-Newsletter-Builder](https://asme-osu.github.io/ASME-Newsletter-Builder/)

**Officer instructions:** [Read the short user guide](USER_GUIDE.md)

## Build a newsletter

The sidebar follows four steps. Each step badge shows how many items still need attention.

1. **Plan**: run **Auto-fill issue** or pick events in **Calendar**, then set the issue dates, subject and inbox preview in **Subject & dates**.
2. **Write**: edit Featured, Events, Announcement and Quick links. **Sections** sets the email's order and adds a Spotlight, Opportunities list or Photo recap. Event type, accent color and image sit under **Style & image** on each event card.
3. **Review**: work through **Must fix before sending**, run **Check links**, and look at the phone and dark previews.
4. **Send**: copy the subject, the inbox preview and then the HTML into a new Brevo campaign (**Design → Code your own**), and send yourself a test. Nothing is sent from the builder.

**Setup** (the gear) holds Design, Organization defaults, and saved issues and layouts.

The builder auto-saves in the current browser. Drafts are not automatically shared between computers.

## Semester plan

**Plan → Calendar → Semester plan** (also in **Tools**) sets up a whole semester of issues from the chapter calendar.

- The first and last dates come from the calendar's first and last day of classes. Issues can go out every 1 to 4 weeks. Each issue covers the days until the next one, so skipping or combining issues never drops an event.
- **Create all drafts** fills each issue that has ASME events, using the open draft's branding, design and quick links. Empty issues are left for an officer to skip or use.
- The plan flags events without a location or a useful description, events with under three days' notice, and events that no issue covers.
- When the calendar or an issue date changes, affected drafts show **Review changes**. Nothing changes until an officer applies it. Text an officer edited starts unticked, and declined changes are not offered again.
- Planned drafts are kept in **Saved issues** (30 at most) and save as you edit. Changing a draft from the plan first puts the old version in revision history.
- **Copied to Brevo** means the HTML was copied and has not been edited since. The builder cannot tell whether Brevo sent it.
- **Export plan** saves the plan and its drafts in one file for the next officer to import. Plans are stored in one browser and are not synced.

## Newsletter themes

**Setup → Design → Theme** changes the header for one issue. Standard shows only the logo and issue bar. Welcome back, Halloween, Fall, Winter, Engineers Week, Finals week and Spring each add soft artwork behind the logo, in the top right and bottom left corners, and a small sign-off drawing above the footer; bars and buttons stay scarlet in every theme. Each works with Light and Navy Dark. The theme that suits the send date is labeled, but nothing changes until an officer picks it. New issues and planned drafts start with Standard, so a seasonal theme never carries over.

- Colors, dates and artwork names are in `newsletter-themes.js`. Artwork is drawn by `scripts/build-email-art.mjs`; every theme has a `top`, a `bottom` and an `end` piece for each appearance, with a transparent background.
- To add a theme, add its ID to `EMAIL_THEMES` in `newsletter-core.js`, its entry in `newsletter-themes.js` and its drawing in the script. When artwork changes, raise `ART_VERSION`.
- Artwork is two background images on nested cells around the logo, so screen readers skip it. Mail apps that do not show background images, such as classic Outlook on Windows, show the plain header. Do not put a background color on those cells; the dark-mode protection would cover the artwork.
- Keep the drawing light toward the middle, where the logo sits. Phones size the pieces separately in the email's style block. Do not use `url()` in that block: Gmail can drop the whole block.
- The two chapter logos hosted on Brevo have different margins. Emails use matched copies from `assets/email-art/`, so both appear the same size. Other logo URLs are used as given.
- Publish artwork before sending an email that uses it. Do not rename or delete files used by past issues; files named only for a theme and appearance (`fall-light.jpg`) are from earlier versions.

## Calendar importing

The **Calendar** tab lists upcoming events from the public ASME Google Calendar. Clicking **Import Event** creates a normal editable newsletter event containing the calendar title, date, time, location, description, and source link. Editing the imported copy does not change Google Calendar.

The browser reads `calendar-events.json` from the same GitHub Pages site. An hourly GitHub Actions workflow refreshes that file from the public Google iCal feed. This avoids requiring officers to sign in to Google or exposing an API key in browser code.

If an imported event changes in Google Calendar, the builder marks it **Calendar update available**. Use **Update Imported Event** on that calendar card or **Sync Imported Events** to review available changes. The review shows the current and calendar values; uncheck fields to keep newsletter-specific copy, then apply the selected changes. Updating refreshes the calendar-owned title, date, time, location, description, event type, and link while preserving newsletter images. Changes are never applied silently, so newsletter-specific edits are not overwritten without a click. If an imported event is cancelled or removed, its editor card is marked **No longer on Calendar**.

## Faster editing and recovery

- Use an event card’s **Actions → Use as featured** to copy its details, image and button into Featured. The original stays in the Events list, and the email shows it once, as Featured. Replacing featured content asks first and supports Undo.
- **View Checks → Fix** opens the relevant section and focuses the field needing attention.
- Major changes and preset fills expose an immediate **Undo** button as well as revision history.
- An optional **Calendar date (for sorting)** stores the year separately from the editable display date. Calendar imports fill it automatically.
- Image status reports actual preview loading failures and image dimensions; failures also appear in readiness.
- **Templates → Saved issues** keeps up to 30 named issues in this browser. Use Open, Update, or Delete on saved entries. Export JSON for off-device backup or handoff.
- JSON and HTML exports use the issue subject in their filenames.
- Fictional practice events retain a dedicated readiness warning after duplication, detaching from Calendar, featured copying, and draft handoff.

## Share an editable draft

Use **Templates → Export Draft .json** to download the entire editable issue. Another officer can use **Import Draft .json** to continue editing it. The builder keeps one quick previous-draft backup and up to 20 dated revision snapshots before major changes. Restoring a revision first saves the current version, so it is safe to move backward and forward.

Finished `.html` exports are email previews, not editable builder projects. Share the draft JSON when collaboration is required.

## Main features

- Google Calendar event importing
- Editable featured event and upcoming event cards
- Add, duplicate, remove, and reorder events
- Chronological event sorting, optional auto-sort, duplicate detection, and same-time conflict warnings
- Optional images and event buttons
- Announcement and quick-link sections
- Built-in and user-saved templates
- Readable Light and Navy Dark email appearances
- Reusable organization defaults for logos, footer, website, quick links, social accounts, and the default [ASME GroupMe](https://groupme.com/join_group/95825283/iaBgk5Ld)
- Live send-readiness score, subject/preheader counters, and shared final checklist
- Inbox, desktop, mobile, and approximate email-client dark-mode previews
- On-demand link checker with reachable, redirected, broken, invalid, and browser-blocked results
- Browser autosave, previous-draft recovery, and 20-version revision history
- Versioned editable draft import/export
- Brevo-ready HTML and downloadable HTML export
- URL, placeholder, image-alt, duplicate, schedule-conflict, unsubscribe, and footer checks before copying
- Resizable desktop editor with a three-dot drag handle, saved width, keyboard controls and responsive compact mode
- Clear primary/secondary actions, directly available list tools and in-flow event action menus
- Right-side preview rail on desktop, full-width phone preview with a dark-mode toggle
- Larger illustrated guide with SVG workflow art and direct navigation shortcuts
- Calendar search and two-way event expansion
- Responsive editor and keyboard-visible focus states

## Brevo and footer requirements

The unsubscribe field should contain exactly `{{ unsubscribe }}`. Brevo replaces that placeholder when sending.

The footer is prefilled with the ASME office address at Scott Laboratory, Office N147, 201 W 19th Ave, Columbus, OH 43210. It remains editable under Design. The old bundled placeholder is upgraded automatically; custom addresses are preserved. The checklist warns when an edited footer does not resemble a complete postal address.

## Organization defaults and browser storage

Update the quick links under **Links**, the footer under **Design**, and branding/contact fields under **Settings**. Then select **Settings → Save as Defaults**. New issues on that browser will reuse the saved logo, website, social accounts, GroupMe, footer, and three quick links. **Restore ASME Defaults** resets and saves the official values bundled with the builder.

Drafts, custom templates, organization defaults, auto-sort preference, and revision history use browser local storage. They are not synced between computers; export a draft JSON for handoff or backup. Clearing site data removes those local records.

## Link-check limitations

The link checker validates every enabled newsletter destination and attempts a network request. Some sites reject browser-based automated checks because of CORS or bot protection. Those are reported as **Could not verify**, not broken; open them manually before sending. Brevo's `{{ unsubscribe }}` placeholder is validated separately because it does not become a real link until Brevo sends the campaign.

## Local development

Requirements: Node.js 24 or newer.

```bash
npm install
npm run check
npm run sync:calendar
```

Serve the repository with a local web server when testing calendar imports. Opening `index.html` directly still supports the editor, but browsers generally block a `file://` page from fetching `calendar-events.json`.

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Repository structure

- `index.html` and `styles.css` — builder markup and responsive styling
- `newsletter-layout.js` — pointer/keyboard sidebar resizing and saved layout preferences
- `newsletter-editor.js` — editor actions, the preview frame and readiness navigation
- `newsletter-calendar.js` — calendar feed, batch imports and reviewed updates
- `newsletter-storage.js` — autosave, revision history and draft handoff
- `newsletter-email.js` — the one email renderer (export and preview) and the preview-only dark simulation
- `newsletter-readiness.js` — pure validation and field destinations
- `newsletter-links.js` — link-check invalidation and async race protection
- `newsletter-themes.js` — seasonal themes: artwork, colors, suggested dates and matched logos
- `scripts/build-email-art.mjs` — draws the theme artwork in `assets/email-art/`
- `newsletter-planner.js` — semester plan rules: dates, coverage, drafts, calendar changes and the plan file
- `newsletter-semester.js` — the semester plan dialog and its links to the editor and saved issues
- `newsletter-library.js` — named local issue storage
- `assets/guide-workflow.svg` — original workflow illustration for the in-app guide
- `assets/hub-theme.css` — latest shared ASME editor theme, with bundled fonts under `assets/fonts/`
- The builder interface uses locally hosted Inter to match the ASME Officer Hub; its open font license is in `assets/fonts/INTER-OFL.txt`. DM Serif Display remains the heading font.
- `newsletter-workflows.js` — issue planning, next-issue preparation, copy freshness, event digest and image-link guidance
- `newsletter-core.js` — state validation, escaping, draft schema, and calendar mapping helpers
- `calendar-events.json` — generated public event feed used by the hosted builder
- `scripts/sync-calendar.mjs` — Google iCal synchronization script
- `test/` — Node tests for state, security, draft, and calendar behavior
- `.github/workflows/` — tests and hourly calendar synchronization

## Practice calendar cleanup

The preview accepts either a starting year such as `2027` or its complete academic year, `2027-2028`. **Remove fictional events** leaves fictional mode immediately, restores the chapter source and refreshes its generated JSON. Loading and failure messages remain visible; a failed refresh keeps any available chapter snapshot. Choose **Upcoming** afterward to clear the year filter and show chapter events. Removing preview events does not delete editable newsletter cards already imported into a draft.

### Asset versions

All script and stylesheet URLs in `index.html` share a release version. Bump it when shipping changed assets so returning browsers load a consistent release. The shared test fixture and HTML checks resolve the versioned URLs to local files.


## Issue planning and repeat newsletters

**Settings → Issue dates** optionally saves a planned send date and coverage range with the editable draft. Readiness highlights events ending before the planned send date, events outside the range, and dates that cannot be checked. Featured has an optional calendar date for the same review. Calendar’s existing date filters remain independent; choose **More filters & tools → Use saved issue dates** to apply the saved range explicitly.

**Tools → Start next issue** shows a cleanup summary before replacing the current issue. It retains future/ongoing events and undated events requiring review, removes dated events ending before the new send date, preserves branding/design/quick links, clears the subject/preheader/featured content, and retains the announcement switched off. A recovery copy must succeed before applying, and toolbar Undo restores the prior issue. This starts from the current draft and does not mark a campaign as sent. Imported multi-day events retain an inclusive end date; manual dates without an end are treated as single-day events.

The Brevo copy dialog reports whether its HTML has changed since the last successful copy on this browser. Copy failures and subject/message copying do not update that record. It does not verify that HTML was pasted into Brevo. The record contains only a compact content fingerprint and timestamp, not another copy of the newsletter.

**Tools → Copy event digest** opens an editable plain-text message for review and manual pasting into a chat app. These message-only edits do not modify the draft. Unsafe links are omitted, practice content remains marked, and nothing is sent automatically.

Image fields identify common Google Drive, Google Docs and Dropbox sharing-page URLs with inline guidance and readiness warnings. This is a URL-pattern hint, not proof that a remote image will or will not render; image loading and email tests remain separate checks.


## Prepare an issue in one review

Choose **Calendar → Auto-fill issue** (also in **Tools**). It suggests an editable subject based on event titles and a newsletter date covering 14 chapter-calendar dates, starting on the selected planned send date. Events overlapping that window are checked automatically, independently of the Calendar tab’s search and filters. Review the choices and edit the subject/date before choosing **Fill issue**.

By default the checked events replace the current event list. **Keep other current events too** instead adds them without duplicating matching calendar imports. Existing authored copy and images are retained for matching imports. A recovery copy must succeed before applying, and one toolbar Undo restores the whole prior draft. Other newsletter sections stay unchanged and should be reviewed before export. This uses the saved Calendar snapshot, not a live Google query or an AI service, and does not send anything.

## Send safety (v2 phase 1)

Readiness separates **Must fix before sending** from suggestions. Blockers are: sample text from the first-run issue or a built-in layout, events or a featured event dated before the issue (or before today when no issue dates are set), fictional practice content, placeholder copy, a missing subject and an incorrect Brevo unsubscribe variable. Copy HTML still works with blockers, labelled **Copy anyway**, so officers can send themselves a test.

When an issue has dates, the board message must be confirmed for that issue (edit it or choose **Still current**). Auto-fill picks ASME events only (Ohio State dates appear unticked), chooses a featured event or keeps a current one, and suggests a subject and inbox preview. The subject uses a weekday for events within a week of the send date and a calendar date after that. A sample board message is switched off by default. Review also flags event descriptions under five words. **Tools → New issue…** replaces the separate New Issue and Start next issue commands. The phased v2 plan is in [docs/V2_PLAN.md](docs/V2_PLAN.md).

## Calendar tags and RSVP links (v2 phase 2)

Add `RSVP: https://…` (or `Register:`, `Sign up:`, `Tickets:`, `Apply:`, `Link:`) on its own line in a Google Calendar event description to give that event a button in the newsletter. Tags `#featured`, `#asme`, `#university` and `#skip-newsletter` steer Auto-fill. Ohio State dates are hidden in Calendar unless **Show Ohio State dates** is ticked. Events without an RSVP line import with no button. Details: [docs/calendar-conventions.md](docs/calendar-conventions.md).

The hourly sync rewrites `calendar-events.json` only when events change or every six hours, so unchanged calendars no longer commit every hour. The builder warns that the calendar is overdue after eight hours.

## Guided steps (v2 phase 3)

Plan → Write → Review → Send replaces the eight equal tabs; the existing section panels are regrouped, so Fix buttons and saved focus still land on the right field. Subject, inbox preview and issue dates moved from Settings to **Plan → Subject & dates**. On phones the header buttons show short labels and the section picker is grouped by step.

## Flexible sections (v2 phase 4)

Drafts are schema v5: `state.sections` is the ordered list of `{id, type, enabled}` and `state.blocks` holds added sections' content. Older drafts and JSON exports migrate to the default order (Featured, Events, Board message, Quick links). In **Write → Sections**, officers reorder sections, turn them on or off, and add up to six:

- **Spotlight**: a sponsor, officer or member, with name, role, text, optional photo or logo, and button.
- **Opportunities**: up to six items with title, organization, deadline and link.
- **Photo recap**: one photo with a description, caption and optional button.

The email, preview, chat digest, link checker, image checks, readiness and sample-text detection all cover added sections. Past opportunity deadlines are flagged. **New issue → Continue** keeps the order and opportunities but turns spotlights and recaps off. The Sponsor Spotlight layout uses a real Spotlight and an Opportunities list.

## Team drafts and Brevo draft campaigns (v2 phase 5, removed)

Phase 5 added an optional Google Apps Script page for sharing drafts and creating Brevo draft campaigns. It was removed on December 10, 2026: the chapter sends through Brevo by hand (**Send** copies the subject, inbox preview and HTML), so it can switch email services without changing the builder. The code remains in git history (merge commits for PRs #22 and #24) if it is ever wanted again.

## One renderer and email checks (v2 phase 6)

The preview is the exported email itself: `renderEmailHTML(state, {preview: true})` is written into a sandboxed frame (`allow-same-origin` only, so nothing inside it runs scripts). Preview mode changes only two things: icons, artwork and the chapter logos load from the local `assets/` copies, and **Email dark mode** recolors light surfaces and dark text the way many mail clients do. Surfaces the email deliberately keeps (the logo backplate and dark brand colors) stay as sent. Image load failures are recorded by listeners the editor attaches to the frame's images, so the email never carries `onload`/`onerror` attributes.

Readiness reports the email's size and warns above 90 KB, because Gmail clips messages at about 102 KB. Tests check, for every theme with every optional section on, that the email has no scripts or inline handlers, every image has `alt`, and every link is `http(s)`, `mailto` or a Brevo variable such as `{{ unsubscribe }}`.

Event cards carry `data-action` and `data-field` attributes; one set of delegated listeners on `#event-list` handles their buttons, fields and open/closed state, so rebuilt cards contain no inline handlers.

A real Brevo test send is still the only check of Outlook and Gmail rendering.
