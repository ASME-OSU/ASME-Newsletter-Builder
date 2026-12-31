import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ical from "node-ical";

const CALENDAR_ID = "c93730cdacb567b0f010d1367080e3028ec5c7657d9713b675ac9e5c437b9fba@group.calendar.google.com";
const TIME_ZONE = "America/New_York";
const ICAL_URL = `https://calendar.google.com/calendar/ical/${encodeURIComponent(CALENDAR_ID)}/public/basic.ics`;
const EMBED_URL = `https://calendar.google.com/calendar/embed?src=${encodeURIComponent(CALENDAR_ID)}&ctz=${encodeURIComponent(TIME_ZONE)}`;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT = path.join(ROOT, "calendar-events.json");
const CHECK_HEARTBEAT_MS = 6 * 60 * 60 * 1000;

function text(value) {
  if (value === undefined || value === null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "object" && "val" in value) return String(value.val || "");
  return String(value);
}

function iso(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

function publicEventUrl() {
  return EMBED_URL;
}

function eventDateIso(value, allDay) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  if (!allDay) return date.toISOString();
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())).toISOString();
}

function serializeInstance(instance, base) {
  const event = instance.isOverride ? instance.event : base;
  const allDay = Boolean(instance.isFullDay);
  const start = eventDateIso(instance.start, allDay);
  const uid = text(event.uid);
  return {
    // RECURRENCE-ID stays stable when one occurrence is moved.
    id: `${uid}::${instance.isOverride && event.recurrenceid ? iso(event.recurrenceid) : start}`,
    recurring: Boolean(instance.isRecurring),
    recurrenceId: instance.isRecurring ? (iso(event.recurrenceid) || start) : "",
    title: text(instance.summary || event.summary) || "Untitled Event",
    start,
    end: allDay ? eventDateIso(instance.end, true) : iso(instance.end),
    allDay,
    location: text(event.location),
    // Google omits DESCRIPTION when a recurring override has a blank description.
    description: text(event.description),
    url: publicEventUrl(event),
    updated: iso(event.lastmodified || event.dtstamp)
  };
}

async function main() {
  const parsed = await ical.async.fromURL(ICAL_URL);
  const now = new Date();
  const from = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const academicStartYear = now.getUTCMonth() >= 7 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
  const to = new Date(Date.UTC(academicStartYear + 3, 7, 1));
  const events = [];

  for (const component of Object.values(parsed)) {
    if (!component || component.type !== "VEVENT" || component.recurrenceid) continue;
    if (text(component.status).toUpperCase() === "CANCELLED") continue;
    const base = {
      uid: component.uid,
      summary: component.summary,
      location: component.location,
      description: component.description,
      lastmodified: component.lastmodified,
      dtstamp: component.dtstamp,
      status: component.status
    };
    const instances = ical.expandRecurringEvent(component, {
      from,
      to,
      includeOverrides: true,
      excludeExdates: true,
      expandOngoing: true
    });
    for (const instance of instances) {
      if (text(instance.event.status).toUpperCase() === "CANCELLED") continue;
      events.push(serializeInstance(instance, base));
    }
  }

  const uniqueEvents = Array.from(new Map(events.map((event) => [event.id, event])).values())
    .sort((a, b) => a.start.localeCompare(b.start));
  const next = {
    generatedAt: new Date().toISOString(),
    checkedAt: new Date().toISOString(),
    windowStart: from.toISOString(),
    windowEnd: to.toISOString(),
    calendarId: CALENDAR_ID,
    calendarName: "ASME Public",
    timeZone: TIME_ZONE,
    sourceUrl: EMBED_URL,
    events: uniqueEvents
  };

  try {
    const previous = JSON.parse(await fs.readFile(OUTPUT, "utf8"));
    if (JSON.stringify(previous.events) === JSON.stringify(next.events)) {
      console.log(`Calendar is unchanged (${uniqueEvents.length} upcoming events).`);
      next.generatedAt = previous.generatedAt || next.generatedAt;
      // Refresh the heartbeat only every few hours so unchanged calendars don't commit hourly.
      const lastCheck = Date.parse(previous.checkedAt);
      if (Number.isFinite(lastCheck) && now.getTime() - lastCheck < CHECK_HEARTBEAT_MS) {
        next.checkedAt = previous.checkedAt;
        next.windowStart = previous.windowStart || next.windowStart;
        next.windowEnd = previous.windowEnd || next.windowEnd;
      }
    }
  } catch (error) {
    if (error.code !== "ENOENT") console.warn(`Existing calendar feed could not be read: ${error.message}`);
  }

  await fs.writeFile(OUTPUT, `${JSON.stringify(next, null, 2)}\n`);
  console.log(`Wrote ${uniqueEvents.length} upcoming events to calendar-events.json.`);
}

await main();
