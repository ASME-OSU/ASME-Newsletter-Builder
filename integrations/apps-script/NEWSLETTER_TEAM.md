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
3. Another officer who is an approver opens the stored email, then chooses **Approve**. By default the person who uploaded a revision cannot approve it. Uploading new content returns an approved draft to Draft.
4. An approver chooses **Create Brevo draft and send test**. One click creates the draft campaign in Brevo (no need to open Brevo) and sends a test to the chapter inbox; **Send another test** repeats just the test. Every test goes to the same chapter inbox, whoever presses it. Scheduling and sending still happen in Brevo.
5. **Download for the builder** returns the reviewed draft. Import it with **Tools → Import draft**. **Archive** lists approved issues and links to their stored email.

The Team review card appears in the builder only after the page address is saved in **Setup → Organization → Team drafts page**.

## Owner setup

Use the chapter's Gmail account (a personal Google account, so Shared Drives and domain-only access aren't available). Keep the drafts folder, the journal and the script in that account's own Drive, so they stay with the chapter when officers change. Hand the account itself over at each transition.

1. In the chapter account's Drive, create a folder for drafts and a Google Sheet for the journal. Share both with each current newsletter officer's Google address as **Editor**. Officers need edit access because the page runs as them; the journal's hash chain is what detects direct edits. Remove departing officers from both when you take them off the officer list.
2. Create a standalone Apps Script project owned by the chapter account and add the four files above (dropping `.example`). Keep the project's editors to the chapter account and its documented successor.
3. In **Project Settings → Script Properties**, add:
   - `NEWSLETTER_TEAM_CONFIG`, for example:
     ```json
     {"schema":1,
      "officers":["president.1@osu.edu","comms.2@osu.edu","vp.3@osu.edu"],
      "approvers":["president.1@osu.edu","comms.2@osu.edu"],
      "requireSecondPerson":true,
      "folderId":"<drafts folder ID>",
      "journalId":"<journal spreadsheet ID>",
      "brevo":{"senderName":"ASME at Ohio State","senderEmail":"<verified Brevo sender>","testEmail":"<chapter inbox for tests>","listIds":[<newsletter list ID>]}}
     ```
     Omit `brevo` to run team drafts without Brevo.
   - `NEWSLETTER_BREVO_API_KEY`, a Brevo API key created for this purpose. It is only read by server code and never sent to the page. Without it, Brevo buttons stay hidden.
4. From the editor, run `setUpNewsletterTeamJournal` once. It creates the `Journal` tab and header, and refuses to touch a tab that already has rows.
5. **Deploy → New deployment → Web app**: *Execute as: User accessing the web app*, *Who has access: Anyone with a Google account*. Never choose *Anyone* (no sign-in): the page needs each officer's Google identity. Only addresses in `officers` get past the first check. Copy the `/exec` address into the builder's **Team drafts page** field and **Save as Defaults**.
6. Update `officers` and `approvers` at every officer transition. Removing an address takes effect on that officer's next action.

## Rehearse before relying on it

Use a test folder, a test journal and a Brevo list containing only officers. Record what actually happened.

- [ ] A Google account that isn't on the officer list is refused, and a signed-out browser is sent to Google sign-in.
- [ ] An officer removed from `officers` is refused on their next action.
- [ ] Two officers act on the same draft at once: one succeeds, the other gets a conflict and nothing is overwritten.
- [ ] Pressing an action again after a dropped connection is recognised (no second row, no second campaign).
- [ ] The uploader cannot approve their own revision, and a non-approver cannot approve.
- [ ] Editing a journal cell, and separately deleting the last row, both pause writes with a clear message.
- [ ] An upload whose subject starts with `=` is stored as text in the Sheet.
- [ ] A team draft with a `<script>` added, or a plain **Export draft** file, is refused.
- [ ] Brevo creates a *draft* campaign with the right subject, inbox preview, sender and list, and nothing is scheduled or sent.
- [ ] With the network disconnected during **Create Brevo draft and send test**, the draft shows an unknown outcome; **Check Brevo again** finds or reports it, and **Not created in Brevo** only works when Brevo has no match.
- [ ] The test from **Create Brevo draft and send test**, and from **Send another test**, reaches only `testEmail`, whoever pressed it. Brevo may require that address to be a test contact.
- [ ] After an account handover, the new owner can open the project, drafts folder and journal.

## Recovering from a paused journal

If writes pause because of a changed or missing row, don't delete rows to make it pass. Compare the Sheet's version history with the drafts folder, restore the affected rows from version history, and confirm that **Drafts** loads again. If a change was intentional and can't be restored, copy the journal to an archive, clear the `NEWSLETTER_JOURNAL_HEAD` Script Property, and start a fresh `Journal` tab with `setUpNewsletterTeamJournal`. Officers then re-upload any drafts still in progress.
