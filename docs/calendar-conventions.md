# Calendar conventions for the newsletter

The Newsletter Builder reads the public ASME Google Calendar. Add these to an event's **description** in Google Calendar to control how it appears in a newsletter. Changes reach the builder within about an hour (use **Refresh events** in Calendar to reload).

## Buttons

Put the link on its own line:

| Line in description | Button text |
| --- | --- |
| `RSVP: https://…` | RSVP |
| `Register: https://…` | Register |
| `Sign up: https://…` | Sign up |
| `Tickets: https://…` | Get tickets |
| `Apply: https://…` | Apply |
| `Link: https://…` | Learn more |

The line is removed from the newsletter description and becomes the event's button (and the featured button, if it's featured). Only `http` and `https` links are used. Events without such a line import with no button, because every email already ends with a **See Events** link to the calendar. Officers can still switch a button on in the event's editor.

## Tags

Write tags anywhere in the description. They're removed from the newsletter text.

| Tag | Effect |
| --- | --- |
| `#featured` | Auto-fill picks this event as the featured event |
| `#asme` | Always treat as a chapter event (use when a title looks like a university date, e.g. "Finals study night") |
| `#university` or `#osu` | Treat as an Ohio State date: hidden in Calendar by default and unticked in Auto-fill |
| `#skip-newsletter` | Same as `#university`, for chapter items that shouldn't be promoted |

Without tags, titles starting with "ASME" are chapter events, and titles mentioning classes, exams, commencement, breaks, holidays, registration or similar are Ohio State dates.

## Example

```
Meet recruiters from local engineering firms. Business casual.
RSVP: https://forms.gle/example
#featured
```
