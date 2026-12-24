(function (global) {
  "use strict";

  function text(value) { return value == null ? "" : String(value).trim(); }
  function placeholder(value) {
    var valueText = text(value);
    return /\[(?:topic(?:\/company)?|name|location(?: tbd)?|time tbd|facility(?: name| address)?)\]/i.test(valueText) ||
      /^(?:New Event|Event Name|MON DD|Brief description of the event\.?|Event description goes here\.?)$/i.test(valueText);
  }
  // A description that only repeats the title, or runs under five words, leaves members guessing.
  var THIN_DETAIL = "Say what members will do, plus any cost, what to bring and how to sign up.";
  function thin(title, description) {
    return global.NewsletterCore.usefulDescription(title, description).split(/\s+/).filter(Boolean).length < 5;
  }
  function practice(event) {
    return Boolean(event.practice) || /^fictional-/i.test(text(event.sourceEventId));
  }

  function check(state, context) {
    state = state || {}; context = context || {};
    var fields = state.fields || {}, events = Array.isArray(state.events) ? state.events : [], issues = [];
    var safeUrl = context.safeUrl || global.NewsletterCore.safeUrl;
    function field(id) { return text(fields[id]); }
    function add(ok, label, detail, tab, target, eventId, severity) {
      issues.push({ ok: Boolean(ok), label: label, detail: detail || "", tab: tab || "events", field: target || "", eventId: eventId == null ? null : eventId, severity: ok ? "" : severity || "warning" });
    }
    function eventField(event, key) { return "event-" + event.id + "-" + key; }
    var years=Array.from(new Set(field("issue-bar-text").match(/\b[12]\d{3}\b/g)||[]));
    var from=global.NewsletterCore.normalizeDateISO(field("s-issue-from")),through=global.NewsletterCore.normalizeDateISO(field("s-issue-through"));
    var referenceYear=(years.length>1||(from&&through&&from.slice(0,4)!==through.slice(0,4)))?null:global.NewsletterCore.normalizeDateISO(field("s-send-date"))?Number(field("s-send-date").slice(0,4)):years.length===1?Number(years[0]):null;
    function checkDate(label,value,canonical,tab,target,eventId){
      var result=global.NewsletterCore.dateConsistency(value,canonical,referenceYear);
      if(result&&result.calendarMismatch)add(false,label+" display date differs from its calendar date","Review the displayed wording and calendar date.",tab,target,eventId);
      else if(result&&result.weekdayMismatch)add(false,label+" weekday does not match its date","That date is a "+result.expectedWeekday+". Review the weekday, date and year.",tab,target,eventId);
    }
    var activeLogo = context.activeLogo;
    add(Boolean(activeLogo), activeLogo ? "Logo URL looks valid" : "Logo URL is missing or invalid", activeLogo ? "" : "Use an https:// image URL in Setup → Organization.", "settings", "s-logo");
    var subject = field("s-subject"), preheader = field("s-preheader");
    add(Boolean(subject), subject ? "Subject line: " + subject.substring(0, 50) + (subject.length > 50 ? "…" : "") : "No email subject line", subject ? "" : "Add one in Plan → Subject & dates.", "issue", "s-subject", null, "blocker");
    if (subject.length > 65) add(false, "Subject line may be too long", "Consider shortening it so inboxes are less likely to truncate it.", "issue", "s-subject");
    add(Boolean(preheader), preheader ? "Preheader text added" : "Preheader text is empty", preheader ? "" : "Add a concise inbox preview line in Plan → Subject & dates.", "issue", "s-preheader");
    if (preheader.length > 100) add(false, "Preheader may be too long", "Keep it near 100 characters so more inboxes show the full message.", "issue", "s-preheader");
    add(events.length > 0, events.length ? events.length + " event" + (events.length !== 1 ? "s" : "") + " added" : "No events added", events.length ? "" : "Add at least one event in the Events tab.", "events");
    events.forEach(function (event, index) {
      checkDate("Event "+(index+1),event.date,event.dateISO,"events",eventField(event,"date"),event.id);
      var missing = ["title", "date"].find(function (key) { return !text(event[key]) || placeholder(event[key]); });
      var unfinished = missing || ["time", "location", "description"].find(function (key) { return placeholder(event[key]); });
      if (unfinished) add(false, "Event " + (index + 1) + " has missing or placeholder content", "Replace the placeholder " + unfinished + " with newsletter copy.", "events", eventField(event, unfinished), event.id, "blocker");
      // Ohio State dates explain themselves; the featured copy is checked in its own section.
      else if (!global.NewsletterCore.isFeaturedEvent(state, event) && global.NewsletterCore.eventCategory({ title: event.title }) === "chapter" && thin(event.title, event.description)) add(false, "Event " + (index + 1) + " needs more detail", THIN_DETAIL, "events", eventField(event, "description"), event.id);
      if (event.showLink && !safeUrl(event.linkUrl)) add(false, "Event " + (index + 1) + " has an invalid button URL", "Use an http:// or https:// link, or turn the button off.", "events", eventField(event, "linkUrl"), event.id);
      if (event.showImg && (!safeUrl(event.imgUrl) || !text(event.imgAlt))) add(false, "Event " + (index + 1) + " image needs attention", "Use a valid image URL and meaningful alt text.", "events", eventField(event, safeUrl(event.imgUrl) ? "imgAlt" : "imgUrl"), event.id);
      if (practice(event)) add(false, "Event " + (index + 1) + " is a fictional practice event", "Remove practice content before sending this issue.", "events", eventField(event, "title"), event.id, "blocker");
    });
    var sourceStatus = context.calendarSourceStatus || function () { return "current"; };
    var imports = events.filter(function (event) { return event.sourceEventId; });
    var missingSources = imports.filter(function (event) { return sourceStatus(event) === "missing"; });
    var uncheckedSources = imports.filter(function (event) { return ["unavailable", "outside-coverage"].indexOf(sourceStatus(event)) >= 0; });
    if (missingSources.length) add(false, missingSources.length + " imported event(s) no longer on Calendar", "Review Events, then remove the event or choose Keep newsletter copy to retain it independently.", "events", eventField(missingSources[0], "title"), missingSources[0].id);
    if (uncheckedSources.length) add(false, uncheckedSources.length + " calendar source(s) could not be verified", "Refresh events. For dates outside the available range, confirm on Calendar or keep the newsletter copy independently.", "calendar");
    var eventWarnings = context.eventWarnings || function () { return {}; };
    var duplicates = events.filter(function (event) { return eventWarnings(event).duplicate; });
    var conflicts = events.filter(function (event) { return eventWarnings(event).conflict; });
    if (duplicates.length) add(false, "Possible duplicate events detected", "Review the warning badges in Events before sending.", "events", eventField(duplicates[0], "title"), duplicates[0].id);
    if (conflicts.length) add(false, "Possible schedule conflict detected", "Two or more events share the same date and start time.", "events", eventField(conflicts[0], "time"), conflicts[0].id);
    if (state.showFeatured) {
      checkDate("Featured event",field("feat-date"),field("feat-dateISO"),"featured","feat-date");
      var title = field("feat-title");
      add(Boolean(title), "Featured event title " + (title ? "added" : "is missing"), title ? "" : "Complete the Featured tab or turn the section off.", "featured", "feat-title");
      ["feat-title", "feat-date", "feat-location", "feat-desc"].forEach(function (key) {
        if ((!field(key) && key !== "feat-title") || placeholder(field(key))) add(false, "Featured event " + ({"feat-title":"title", "feat-date":"date", "feat-location":"location", "feat-desc":"description"}[key]) + " needs attention", "Complete this field or turn the Featured section off.", "featured", key);
      });
      if (field("feat-desc") && !placeholder(field("feat-desc")) && thin(title, field("feat-desc"))) add(false, "Featured event needs more detail", THIN_DETAIL, "featured", "feat-desc");
      if (state.featuredPractice) add(false, "Featured event is fictional practice content", "Replace the featured event with a real event before sending.", "featured", "feat-title", null, "blocker");
      if (state.showFeatButton) add(Boolean(safeUrl(field("feat-btn-url"))), "Featured button URL " + (safeUrl(field("feat-btn-url")) ? "looks valid" : "is invalid"), safeUrl(field("feat-btn-url")) ? "" : "Use an http:// or https:// link.", "featured", "feat-btn-url");
      if (state.showFeatImg) add(Boolean(safeUrl(field("feat-img-url")) && field("feat-img-alt")), "Featured image " + (safeUrl(field("feat-img-url")) && field("feat-img-alt") ? "looks ready" : "needs a valid URL and alt text"), "", "featured", safeUrl(field("feat-img-url")) ? "feat-img-alt" : "feat-img-url");
    }
    if (state.showAnnounce) {
      ["ann-title", "ann-quote"].forEach(function (key) {
        if (!field(key) || placeholder(field(key))) add(false, key === "ann-title" ? "Announcement title is missing or unfinished" : "Announcement message is missing or unfinished", "Complete the announcement or turn the section off.", "announce", key);
      });
    }
    if (state.showLinks) [1, 2, 3].forEach(function (n) {
      var ready = Boolean(field("ql" + n + "-title") && safeUrl(field("ql" + n + "-url")));
      add(ready, "Quick link " + n + " " + (ready ? "looks ready" : "is incomplete"), ready ? "" : "Add a title and valid URL, or turn Quick Links off.", "links", field("ql" + n + "-title") ? "ql" + n + "-url" : "ql" + n + "-title");
    });
    var blocks = state.blocks || {};
    (Array.isArray(state.sections) ? state.sections : []).forEach(function (section) {
      var block = blocks[section.id];
      if (!section.enabled || !block) return;
      function id(key) { return "block-" + section.id + "-" + key; }
      var name = section.type === "spotlight" ? "Spotlight" : section.type === "opportunities" ? "Opportunities" : "Photo recap";
      function image(urlKey, altKey, required) {
        var url = text(block[urlKey]);
        if (!url) { if (required) add(false, name + " needs a photo", "Add an https:// image URL or remove the section.", "sections", id(urlKey)); return; }
        if (!safeUrl(url)) add(false, name + " image URL is invalid", "Use an https:// image URL.", "sections", id(urlKey));
        else if (!text(block[altKey])) add(false, name + " image needs a description", "Describe the image for people who can't see it.", "sections", id(altKey));
      }
      function button(labelKey, urlKey) {
        if ((text(block[labelKey]) || text(block[urlKey])) && !(text(block[labelKey]) && safeUrl(block[urlKey]))) add(false, name + " button is incomplete", "Add both button text and an http:// or https:// link, or clear both.", "sections", id(text(block[labelKey]) ? urlKey : labelKey));
      }
      if (section.type === "spotlight") {
        if (!text(block.name) || !text(block.text)) add(false, "Spotlight is missing " + (!text(block.name) ? "a name" : "its text"), "Complete the spotlight or turn it off in Sections.", "sections", id(!text(block.name) ? "name" : "text"));
        image("imgUrl", "imgAlt", false); button("btnText", "btnUrl");
      } else if (section.type === "opportunities") {
        var listed = block.items.filter(function (item) { return text(item.title); });
        if (!listed.length) add(false, "Opportunities list is empty", "Add at least one item or turn the section off in Sections.", "sections", id("item0-title"));
        block.items.forEach(function (item, index) {
          if (!text(item.title)) return;
          if (!safeUrl(item.url)) add(false, "Opportunity " + (index + 1) + " needs a valid link", "Use an http:// or https:// link so members can apply.", "sections", id("item" + index + "-url"));
        });
      } else {
        image("imgUrl", "imgAlt", true);
        if (!text(block.caption)) add(false, "Photo recap needs a caption", "Say what happened, or turn the section off in Sections.", "sections", id("caption"));
        button("linkText", "linkUrl");
      }
    });
    add(field("s-unsub") === "{{ unsubscribe }}", field("s-unsub") === "{{ unsubscribe }}" ? "Brevo unsubscribe variable is correct" : "Brevo unsubscribe variable is incorrect", "Use exactly {{ unsubscribe }}.", "settings", "s-unsub", null, "blocker");
    var starters = context.starterFindings || (global.NewsletterStarters && global.NewsletterStarters.starterFindings);
    if (starters) {
      var seen = {};
      starters(state).forEach(function (finding) {
        var key = finding.blockId ? "block-" + finding.blockId : finding.eventId == null ? finding.section : "event-" + finding.eventId;
        if (seen[key]) return; seen[key] = true;
        var name = finding.label || (finding.section === "featured" ? "Featured event" : finding.section === "announce" ? "Announcement" : "Event " + (events.findIndex(function (event) { return event.id === finding.eventId; }) + 1));
        add(false, name + " still has sample text", "Replace the example copy with this issue’s content" + (finding.section === "events" ? " or remove the event." : finding.section === "sections" ? " or remove the section." : " or turn the section off."), finding.section, finding.field, finding.eventId, "blocker");
      });
    }
    var addressReady = /\d+\s+.+,\s*.+\b\d{5}(?:-\d{4})?\b/.test(field("footer-addr").replace(/\s+/g," "));
    add(addressReady, addressReady ? "Footer includes a postal address" : "Footer may be missing a full postal address", addressReady ? "" : "Enter a verified street or mailing address before sending commercial campaigns.", "design", "footer-addr");
    if (typeof context.emailBytes === "number") {
      var kb = Math.round(context.emailBytes / 102.4) / 10;
      if (context.emailBytes > EMAIL_SIZE_WARNING) add(false, "Email is " + kb + " KB; Gmail may clip it", "Gmail hides everything after about 102 KB behind “View entire message”. Shorten descriptions or remove a section.", "sections");
      else add(true, "Email size: " + kb + " KB (Gmail clips above about 102 KB)");
    }
    return issues;
  }
  /* Gmail clips message bodies near 102 KB; warn with some margin. */
  var EMAIL_SIZE_WARNING = 90 * 1024;
  function utf8Bytes(value) { return encodeURIComponent(String(value == null ? "" : value)).replace(/%[0-9A-F]{2}/gi, "x").length; }

  function blockers(issues) { return issues.filter(function (item) { return !item.ok && item.severity === "blocker"; }); }
  global.NewsletterReadiness = { check: check, thin: thin, blockers: blockers, utf8Bytes: utf8Bytes, EMAIL_SIZE_WARNING: EMAIL_SIZE_WARNING };
})(typeof window !== "undefined" ? window : globalThis);
