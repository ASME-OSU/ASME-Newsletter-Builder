# Newsletter team page (team drafts and Brevo draft campaigns)

An optional Google Apps Script page where officers share builder drafts, review and approve them, and turn an approved issue into a **draft** campaign in Brevo. It follows the Officer Hub's [settings write contract](https://github.com/ASME-OSU/ASME-HUB/blob/main/integrations/apps-script/SETTINGS_WRITE_CONTRACT.md):

- Each officer signs in with their own Google account. There is no shared password, public token, JSONP or GET writer, and the builder never writes to it across origins. It only links to the page.
- Mutations run through `google.script.run` (authenticated POST with Google's XSRF protection). Each one carries a `requestId`; repeating an ID returns the first result instead of acting twice.
- Revisions are counted by the server. A stale `baseRevision` returns a conflict and the current state without changing anything.
- Every change is a row in a private, append-only journal with the editor, server time, revision and request ID. Rows are hash-chained and the latest link is kept in Script Properties, so an edited, reordered or deleted row pauses all writes until the owner reconciles it.
- Nothing is sent to members. Brevo calls are limited to creating a draft campaign, listing draft campaigns (to settle an unknown outcome), and sending a test to the one chapter inbox named in the settings (`testEmail`).

**Nothing in this repository is deployed.** The files are examples for the chapter account owner.

| File | Becomes |
| --- | --- |
| `NewsletterTeamEngine.gs.example` | `NewsletterTeamEngine.gs`: the rules, tested in `test/v2-team-drafts.test.mjs` |
| `NewsletterTeam.gs.example` | `NewsletterTeam.gs`: identity checks and the Google/Brevo adapters |
| `NewsletterTeamPage.html.example` | `NewsletterTeamPage.html`: the page officers use |
| `NewsletterTeam.appsscript.json.example` | `appsscript.json`: runs as the signed-in officer; Google sign-in required |

## How officers use it

1. In the builder, open **Send → Team review → Download for team review**. The file is an ordinary draft plus the exact email HTML, subject and inbox preview, so reviewers approve exactly what Brevo will receive.
2. On the team page, **Upload as new draft** (or **Upload new revision** on an existing one), then **Ready for review**.
3. An officer opens the stored email, then chooses **Approve**. Anyone with access may approve, including the uploader, unless the owner turns on `requireSecondPerson` or sets an `approvers` list. Uploading new content returns an approved draft to Draft.
4. An officer chooses **Create Brevo draft and send test**. One click creates the draft campaign in Brevo (no need to open Brevo) and sends a test to the chapter inbox; **Send another test** repeats just the test. Every test goes to the same chapter inbox, whoever presses it. Scheduling and sending still happen in Brevo.
5. **Download for the builder** returns the reviewed draft. Import it with **Tools → Import draft**. **Archive** lists approved issues and links to their stored email.

The Team review card appears in the builder when **Setup → Organization → Team drafts page** holds the page address; the chapter's page is filled in by default.

## Owner setup

Use the chapter's Gmail account (a personal Google account, so Shared Drives and domain-only access aren't available). Keep the drafts folder, the journal and the script in that account's own Drive, so they stay with the chapter when officers change. Hand the account itself over at each transition.

1. In the chapter account's Drive, create one **Newsletter Team** folder holding the drafts folder and a Google Sheet for the journal. **Sharing this folder is how officers get access:** share it with each current newsletter officer's Google address as **Editor**, and remove departing officers at each transition. The page runs as the visitor, so Google itself refuses anyone the folder isn't shared with, before any Brevo call. Officers need edit access because their actions write the journal; the journal's hash chain is what detects direct edits.
2. Create a standalone Apps Script project owned by the chapter account and add the four files above (dropping `.example`). **Keep the project outside the Newsletter Team folder** (for example in an unshared `Newsletter Team – owner only` folder). Files inherit a folder's sharing, and anyone who can edit the project can read its Script Properties, including the Brevo API key. Visitors don't need any access to the project file to use the web app. Keep the project's editors to the chapter account and its documented successor.
3. In **Project Settings → Script Properties**, add:
   - `NEWSLETTER_TEAM_CONFIG`, for example:
     ```json
     {"schema":1,
      "folderId":"<drafts folder ID>",
      "journalId":"<journal spreadsheet ID>",
      "brevo":{"senderName":"ASME at Ohio State","senderEmail":"<verified Brevo sender>","testEmail":"<chapter inbox for tests>","listIds":[<newsletter list ID>]}}
     ```
     Omit `brevo` to run team drafts without Brevo. Optional, only if the chapter wants them: `"officers":[…]` narrows access to listed addresses (on top of folder sharing), `"approvers":[…]` (with `officers`) limits who approves and creates Brevo drafts, and `"requireSecondPerson":true` stops uploaders approving their own revision.
   - `NEWSLETTER_BREVO_API_KEY`, a Brevo API key created for this purpose. It is only read by server code and never sent to the page. Without it, Brevo buttons stay hidden.
4. From the editor, run `setUpNewsletterTeamJournal` once. It creates the `Journal` tab and header, and refuses to touch a tab that already has rows.
5. **Deploy → New deployment → Web app**: *Execute as: User accessing the web app*, *Who has access: Anyone with a Google account*. Never choose *Anyone* (no sign-in): the page needs each officer's Google identity, and that identity is what Google checks against the folder's sharing. Copy the `/exec` address into the builder's **Team drafts page** field and **Save as Defaults**.
6. At every officer transition, update who the Newsletter Team folder is shared with. Removing someone takes effect on their next action.

## Rehearse before relying on it

Use a test folder, a test journal and a Brevo list containing only officers. Record what actually happened.

- [ ] A Google account the folder isn't shared with is refused with a “share the Newsletter Team folder” message, and a signed-out browser is sent to Google sign-in.
- [ ] An officer removed from the folder's sharing is refused on their next action.
- [ ] Two officers act on the same draft at once: one succeeds, the other gets a conflict and nothing is overwritten.
- [ ] Pressing an action again after a dropped connection is recognised (no second row, no second campaign).
- [ ] If `requireSecondPerson` or `approvers` is set, the uploader or a non-approver cannot approve.
- [ ] Editing a journal cell, and separately deleting the last row, both pause writes with a clear message.
- [ ] An upload whose subject starts with `=` is stored as text in the Sheet.
- [ ] A team draft with a `<script>` added, or a plain **Export draft** file, is refused.
- [ ] Brevo creates a *draft* campaign with the right subject, inbox preview, sender and list, and nothing is scheduled or sent.
- [ ] With the network disconnected during **Create Brevo draft and send test**, the draft shows an unknown outcome; **Check Brevo again** finds or reports it, and **Not created in Brevo** only works when Brevo has no match.
- [ ] The test from **Create Brevo draft and send test**, and from **Send another test**, reaches only `testEmail`, whoever pressed it. Brevo may require that address to be a test contact.
- [ ] A folder Editor cannot open the Apps Script project (it is outside the shared folder).
- [ ] After an account handover, the new owner can open the project, drafts folder and journal.

## Recovering from a paused journal

If writes pause because of a changed or missing row, don't delete rows to make it pass. Compare the Sheet's version history with the drafts folder, restore the affected rows from version history, and confirm that **Drafts** loads again. If a change was intentional and can't be restored, copy the journal to an archive, clear the `NEWSLETTER_JOURNAL_HEAD` Script Property, and start a fresh `Journal` tab with `setUpNewsletterTeamJournal`. Officers then re-upload any drafts still in progress.
