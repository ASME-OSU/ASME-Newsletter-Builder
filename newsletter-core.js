(function (global) {
  "use strict";

  var SCHEMA_VERSION = 5;
  var DRAFT_KIND = "asme-newsletter-draft";
  var CHAPTER_MAILING_ADDRESS = "American Society of Mechanical Engineers\n@ The Ohio State University\nScott Laboratory, Office N147\n201 W 19th Ave\nColumbus, OH 43210";
  function upgradeMailingAddress(value){var address=asString(value);return address.trim()==="American Society of Mechanical Engineers · Columbus, OH 43210"?CHAPTER_MAILING_ADDRESS:address;}
  var ALLOWED_THEMES = ["navy", "light", "slate", "dark", "osu"];
  var ALLOWED_ACCENTS = ["blue", "red", "green", "gold"];
  var ALLOWED_EVENT_TYPES = ["event", "gbm", "workshop", "social", "info", "tour"];
  var FIELD_IDS = [
    "feat-title", "feat-date", "feat-location", "feat-desc", "feat-btn-text", "feat-btn-url",
    "feat-img-url", "feat-img-alt", "ann-title", "ann-quote", "ann-author",
    "ql1-title", "ql1-sub", "ql1-btn", "ql1-url", "ql2-title", "ql2-sub", "ql2-btn", "ql2-url",
    "ql3-title", "ql3-sub", "ql3-btn", "ql3-url", "issue-bar-text", "footer-name", "footer-addr",
    "s-logo", "s-logo-light", "s-website", "s-ig-url", "s-ig-handle", "s-li-url", "s-gm-url", "s-unsub",
    "s-subject", "s-preheader", "s-mirror-link", "email-width", "s-send-date", "s-issue-from", "s-issue-through", "feat-dateISO", "ann-confirmed-for", "s-plan-issue"
  ];

  function asString(value, fallback) {
    if (value === undefined || value === null) return fallback || "";
    return String(value).slice(0, 20000);
  }

  function escapeHtml(value) {
    return asString(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function escapeMultiline(value) {
    return escapeHtml(value).replace(/\r?\n/g, "<br>");
  }

  function safeUrl(value, options) {
    var opts = options || {};
    var raw = asString(value).trim();
    if (!raw) return "";
    if (opts.allowBrevo && raw === "{{ unsubscribe }}") return raw;
    try {
      var parsed = new URL(raw);
      var allowed = opts.allowMailto ? ["http:", "https:", "mailto:"] : ["http:", "https:"];
      return allowed.indexOf(parsed.protocol) >= 0 ? parsed.href : "";
    } catch (error) {
      return "";
    }
  }

  function usefulDescription(title,description){
    function key(value){return asString(value).trim().replace(/^ASME(?: OSU)?[\s:–—-]+/i,'').replace(/\s+/g,' ').replace(/[.!?]+$/,'').toLowerCase();}
    return key(description)&&key(description)!==key(title)?asString(description).trim():'';
  }
  // The email shows the featured event once: its card is left out of Upcoming Events and the chat digest.
  // Same day and start time, plus the same title, or the same place in case officers reworded the headline.
  // Any disagreement on time or place keeps the card, so a second session or a corrected detail is never hidden.
  function isFeaturedEvent(state,event){
    var f=state&&state.fields||{};if(!state||!state.showFeatured||!event)return false;
    function key(value){return asString(value).trim().replace(/\s+/g,' ').toLowerCase();}
    function clock(value){var match=/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/.exec(key(value));return match?Number(match[1])+':'+(match[2]||'00')+match[3]:'';}
    if(!key(f['feat-title']))return false;
    var iso=normalizeDateISO(event.dateISO),featuredISO=normalizeDateISO(f['feat-dateISO']),shown=key(f['feat-date']),label=key([event.date,event.time].filter(Boolean).join(' · '));
    var sameDay=iso&&featuredISO?iso===featuredISO:Boolean(shown)&&(shown===label||shown===key(event.date));
    if(!sameDay)return false;
    var time=clock(event.time),featuredTime=clock(shown),place=key(event.location),featuredPlace=key(f['feat-location']);
    if(shown!==label&&time!==featuredTime)return false;
    if(place!==featuredPlace&&!(place&&featuredPlace&&(place.indexOf(featuredPlace)>=0||featuredPlace.indexOf(place)>=0)))return false;
    return key(event.title)===key(f['feat-title'])||Boolean(shown===label&&key(event.time)&&place);
  }
  function featuredFieldsFromEvent(event){
    return {fields:{'feat-title':event.title,'feat-dateISO':event.dateISO||'','feat-date':[event.date,event.time].filter(Boolean).join(' · '),'feat-location':event.location,'feat-desc':event.description,'feat-btn-text':event.linkText||'Learn More','feat-btn-url':event.linkUrl||'','feat-img-url':event.imgUrl||'','feat-img-alt':event.imgAlt||''},
      showFeatImg:Boolean(event.showImg),showFeatButton:Boolean(event.showLink),practice:isPracticeEvent(event)};
  }
  // Featured is a copy, so an edit to its event has to reach it. Fields officers reworded in Featured keep their wording.
  function featuredUpdates(state,before,after){
    if(!isFeaturedEvent(state,before))return null;
    var old=featuredFieldsFromEvent(before),next=featuredFieldsFromEvent(after),current=state.fields||{},patch={fields:{}};
    Object.keys(next.fields).forEach(function(id){if(asString(current[id])===asString(old.fields[id])&&asString(next.fields[id])!==asString(old.fields[id]))patch.fields[id]=next.fields[id];});
    ['showFeatImg','showFeatButton'].forEach(function(flag){patch[flag]=Boolean(state[flag])===old[flag]?next[flag]:Boolean(state[flag]);});
    return patch;
  }
  function isGenericCalendarUrl(value){
    var url;try{url=new URL(value);}catch(error){return false;}
    if(!['calendar.google.com','www.google.com','google.com'].includes(url.hostname.toLowerCase())||!/^\/calendar(?:\/|$)/.test(url.pathname))return false;
    return !url.searchParams.has('eid')&&!/\/(?:event|eventedit)(?:\/|$)/.test(url.pathname)&&url.searchParams.get('action')!=='TEMPLATE';
  }
  function eventLinkLabel(event){var label=asString(event.linkText).trim();return isGenericCalendarUrl(event.linkUrl)&&(!label||/^(?:view event|learn more)$/i.test(label))?'See calendar':label||'Learn More';}
  function eventWeekday(event){var iso=normalizeDateISO(event.dateISO);return iso&&!/\b(?:sun(?:day)?|mon(?:day)?|tue(?:sday|s)?|wed(?:nesday)?|thu(?:rsday|rs|r)?|fri(?:day)?|sat(?:urday)?)\b/i.test(asString(event.date))?new Date(iso+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',timeZone:'UTC'}):'';}
  function dateConsistency(value,canonical,referenceYear){
    var raw=asString(value),dates=Array.from(raw.matchAll(/\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b/gi));
    if(dates.length!==1||/\d(?:st|nd|rd|th)?\s*(?:[–—-]|to)\s*\d/i.test(raw))return null;
    var iso=normalizeDateISO(canonical),years=Array.from(new Set(raw.match(/\b[12]\d{3}\b/g)||[]));
    var year=years.length===1?Number(years[0]):iso?Number(iso.slice(0,4)):Number(referenceYear);
    if(!Number.isInteger(year)||year<1000||year>2999||years.length>1)return null;
    var months=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'],month=months.indexOf(dates[0][1].slice(0,3).toLowerCase())+1;
    var displayed=normalizeDateISO(year+'-'+String(month).padStart(2,'0')+'-'+dates[0][2].padStart(2,'0'));if(!displayed)return null;
    var weekdays=raw.match(/\b(?:sun(?:day)?|mon(?:day)?|tue(?:sday|s)?|wed(?:nesday)?|thu(?:rsday|rs|r)?|fri(?:day)?|sat(?:urday)?)\b/gi)||[];
    var expected=new Date(displayed+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'long',timeZone:'UTC'});
    return {dateISO:displayed,calendarMismatch:Boolean(iso&&iso!==displayed),weekdayMismatch:weekdays.length===1&&weekdays[0].slice(0,3).toLowerCase()!==expected.slice(0,3).toLowerCase(),expectedWeekday:expected};
  }
  function knownLogoSize(url){
    if(url==='https://img.mailinblue.com/11115816/images/content_library/original/6a5740d5d5fa2e1f36b1638d.png')return {width:360,height:120};
    if(url==='https://img.mailinblue.com/11115816/images/content_library/original/6a574002fc35afde1ddd649a.png')return {width:360,height:180};
    return null;
  }

  var LINK_LABELS = { rsvp: "RSVP", register: "Register", registration: "Register", "sign up": "Sign up", signup: "Sign up", "sign-up": "Sign up", ticket: "Get tickets", tickets: "Get tickets", apply: "Apply", link: "Learn more" };
  function decodeEntities(text) {
    return text.replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  }
  function unwrapRedirect(url) {
    try { var parsed = new URL(url); if (/(^|\.)google\.com$/i.test(parsed.hostname) && parsed.pathname === "/url" && parsed.searchParams.get("q")) return parsed.searchParams.get("q"); } catch (error) {}
    return url;
  }
  // Officers mark Google Calendar events with "#asme", "#university", "#skip-newsletter" or "#featured",
  // and give a button with a line such as "RSVP: https://...". Untouched descriptions pass through unchanged.
  function parseEventDescription(value) {
    var original = asString(value), text = original, tags = {}, link = "", linkLabel = "";
    if (/<[a-z][^>]*>/i.test(text)) {
      text = decodeEntities(text.replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>[\s\S]*?<\/a>/gi, function (_, href) { return decodeEntities(href); })
        .replace(/<br\s*\/?>/gi, "\n").replace(/<\/(?:p|div|li)>/gi, "\n").replace(/<[^>]+>/g, ""));
    }
    var changed = text !== original;
    text = text.replace(/(^|\s)#(asme|university|osu|skip-newsletter|featured)\b/gi, function (_, space, tag) { tags[tag.toLowerCase()] = true; changed = true; return space; });
    var lines = text.split(/\r?\n/).filter(function (line) {
      var match = !link && line.match(/^\s*(rsvp|registration|register|sign[ -]?up|signup|tickets?|apply|link)\s*[:\-–—]\s*(https?:\/\/\S+)\s*$/i);
      if (!match) return true;
      var url = safeUrl(unwrapRedirect(match[2]));
      if (!url) return true;
      link = url; linkLabel = LINK_LABELS[match[1].toLowerCase()] || "Learn more"; changed = true;
      return false;
    });
    if (!changed) return { description: original, link: "", linkLabel: "", tags: tags };
    return { description: lines.join("\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim(), link: link, linkLabel: linkLabel, tags: tags };
  }

  var UNIVERSITY_PATTERN = /\b(?:classes|semester|second[- ]session|final exams?|exam week|commencement|graduation ceremony|(?:spring|fall|autumn|winter|thanksgiving) break|(?:academic|spring|fall|autumn|winter|summer) (?:\w+ )?recess|break begins|holiday|university closed|offices closed|no classes|registration|enrollment|withdraw(?:al)?|drop deadline|grades? due|reading day|last day (?:of|to)|first day of|labor day|memorial day|martin luther king|veterans day|new year['’]?s (?:day|eve)|christmas (?:day|eve)|thanksgiving day|census date|(?:initial|final|tuition|installment)(?: and)? (?:fees? )?(?:payment )?due|juneteenth|independence day|president['’]?s?['’]? day|indigenous peoples?['’]?s? day)\b/i;
  // Chapter events belong in the newsletter; university dates are context only.
  function eventCategory(raw) {
    var event = raw && typeof raw === "object" ? raw : {};
    if (event.category === "chapter" || event.category === "university") return event.category;
    var tags = parseEventDescription(event.description).tags;
    if (tags.asme) return "chapter";
    if (tags.university || tags.osu || tags["skip-newsletter"]) return "university";
    var title = asString(event.title);
    if (/^ASME\b/i.test(title)) return "chapter";
    return UNIVERSITY_PATTERN.test(title) ? "university" : "chapter";
  }

  function inferEventType(value, title) {
    if (ALLOWED_EVENT_TYPES.indexOf(value) >= 0) return value;
    var text = asString(title).toLowerCase();
    if (/\b(gbm|general body)\b/.test(text)) return "gbm";
    if (/\b(workshop|skills? night|training|cad)\b/.test(text)) return "workshop";
    if (/\b(social|mixer|game night|picnic)\b/.test(text)) return "social";
    if (/\b(info(?:rmation)? session|industry|company|panel|career)\b/.test(text)) return "info";
    if (/\b(tour|site visit|plant visit)\b/.test(text)) return "tour";
    return "event";
  }

  function splitEventDate(value) {
    var label = asString(value).trim().replace(/\s+/g, " ");
    var match = label.match(/^([A-Za-z]{3,9})[.,]?\s+(\d{1,2}|DD)\b/i);
    if (!match) return { month: label, day: "", label: label };
    return { month: match[1].toUpperCase(), day: match[2].toUpperCase(), label: label };
  }

  function normalizeDateISO(value) {
    var raw = asString(value).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return "";
    var parsed = new Date(raw + "T00:00:00.000Z");
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === raw ? raw : "";
  }

  function isPracticeEvent(event) {
    return Boolean(event && (event.practice || /^fictional-/i.test(asString(event.sourceEventId || event.id))));
  }

  function detachCalendarSource(event) {
    var detached = Object.assign({}, event, { practice: isPracticeEvent(event) });
    ["sourceEventId", "sourceUpdated", "sourceStart", "sourceFingerprint"].forEach(function (key) { delete detached[key]; });
    return detached;
  }

  function exportFilename(subject, extension) {
    var slug = asString(subject).normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 80).replace(/^-+|-+$/g, "");
    var suffix = asString(extension).toLowerCase().replace(/^\./, "");
    if (!/^[a-z0-9]{1,10}(?:\.[a-z0-9]{1,10})?$/.test(suffix)) suffix = "json";
    return "asme-newsletter" + (slug ? "-" + slug : "") + "." + suffix;
  }

  function normalizeEvent(raw, fallbackId) {
    var source = raw && typeof raw === "object" ? raw : {};
    var numericId = Number(source.id);
    var id = Number.isSafeInteger(numericId) && numericId >= 0 && numericId < Number.MAX_SAFE_INTEGER ? numericId : fallbackId;
    return {
      id: id,
      date: asString(source.date),
      dateISO: normalizeDateISO(source.dateISO),
      endDateISO: normalizeDateISO(source.endDateISO),
      practice: isPracticeEvent(source),
      title: asString(source.title, "Untitled Event"),
      time: asString(source.time),
      location: asString(source.location),
      description: asString(source.description),
      eventType: inferEventType(source.eventType, source.title),
      accent: ALLOWED_ACCENTS.indexOf(source.accent) >= 0 ? source.accent : "blue",
      showImg: Boolean(source.showImg),
      imgUrl: asString(source.imgUrl),
      imgAlt: asString(source.imgAlt),
      showLink: Boolean(source.showLink),
      linkUrl: asString(source.linkUrl),
      linkText: asString(source.linkText, "Learn More"),
      sourceEventId: asString(source.sourceEventId),
      sourceUpdated: asString(source.sourceUpdated),
      sourceStart: asString(source.sourceStart),
      sourceFingerprint: asString(source.sourceFingerprint)
    };
  }

  function nextEventId(events, floor) {
    var minimum = Number.isFinite(Number(floor)) ? Number(floor) : 100;
    var list = Array.isArray(events) ? events : [];
    var next = list.reduce(function (candidate, event) {
      var id = Number(event && event.id);
      return Number.isSafeInteger(id) ? Math.max(candidate, id + 1) : candidate;
    }, minimum);
    if (next >= Number.MAX_SAFE_INTEGER - 1) {
      var used = new Set(list.map(function (event) { return Number(event && event.id); }));
      next = minimum;
      while (used.has(next)) next++;
    }
    return next;
  }

  function sanitizeFields(fields) {
    var input = fields && typeof fields === "object" ? fields : {};
    return FIELD_IDS.reduce(function (output, id) {
      // Always present, so loading a draft without a plan clears the previous link.
      if(id==="s-plan-issue") output[id]=/^[A-Za-z0-9-]{1,100}$/.test(asString(input[id]))?asString(input[id]):"";
      else if(id==="s-mirror-link") output[id]=input[id]==="1"?"1":"";
      else if (["s-send-date", "s-issue-from", "s-issue-through", "feat-dateISO", "ann-confirmed-for"].indexOf(id)>=0) output[id]=normalizeDateISO(input[id]);
      else if (Object.prototype.hasOwnProperty.call(input, id)) output[id] = id==="footer-addr"?upgradeMailingAddress(input[id]):asString(input[id]);
      return output;
    }, {});
  }

  /* ── Sections (schema v5) ── The email body is an ordered list of sections. The four
     built-in sections keep their show* flags as the source of truth for on/off; added
     blocks (spotlight, opportunities, photo recap) store their content in state.blocks. */
  var BUILT_IN_SECTIONS = ["featured", "events", "announce", "links"];
  var BLOCK_TYPES = ["spotlight", "opportunities", "recap"];
  var MAX_BLOCKS = 6, MAX_OPPORTUNITIES = 6, SPOTLIGHT_KINDS = ["sponsor", "officer", "member"];
  function sanitizeBlock(type, raw) {
    raw = raw && typeof raw === "object" ? raw : {};
    function s(key) { return asString(raw[key]); }
    if (type === "spotlight") return { kind: SPOTLIGHT_KINDS.indexOf(raw.kind) >= 0 ? raw.kind : "sponsor", name: s("name"), role: s("role"), imgUrl: s("imgUrl"), imgAlt: s("imgAlt"), text: s("text"), btnText: s("btnText"), btnUrl: s("btnUrl") };
    if (type === "opportunities") return { heading: raw.heading === undefined ? "Opportunities" : s("heading"), items: (Array.isArray(raw.items) ? raw.items : []).slice(0, MAX_OPPORTUNITIES).map(function (item) { item = item && typeof item === "object" ? item : {}; return { title: asString(item.title), org: asString(item.org), deadline: asString(item.deadline), url: asString(item.url) }; }) };
    return { heading: s("heading"), imgUrl: s("imgUrl"), imgAlt: s("imgAlt"), caption: s("caption"), linkText: s("linkText"), linkUrl: s("linkUrl") };
  }
  function blockType(id) { var match = /^(spotlight|opportunities|recap)-\d{1,9}$/.exec(asString(id)); return match ? match[1] : ""; }
  function sanitizeSections(raw, flags) {
    var list = Array.isArray(raw.sections) ? raw.sections : [], rawBlocks = raw.blocks && typeof raw.blocks === "object" ? raw.blocks : {};
    var seen = {}, sections = [], blocks = {}, added = 0;
    list.forEach(function (entry) {
      var id = asString(entry && entry.id), type = BUILT_IN_SECTIONS.indexOf(id) >= 0 ? id : blockType(id);
      if (!type || seen[id]) return;
      if (type === id) { seen[id] = true; sections.push({ id: id, type: type, enabled: true }); return; }
      if (added >= MAX_BLOCKS) return;
      seen[id] = true; added++;
      sections.push({ id: id, type: type, enabled: entry.enabled !== false });
      blocks[id] = sanitizeBlock(type, rawBlocks[id]);
    });
    BUILT_IN_SECTIONS.forEach(function (id) { if (!seen[id]) sections.push({ id: id, type: id, enabled: true }); });
    sections.forEach(function (section) { if (Object.prototype.hasOwnProperty.call(flags, section.id)) section.enabled = flags[section.id]; });
    return { sections: sections, blocks: blocks };
  }
  function nextBlockId(sections, type) {
    var max = 0;
    (sections || []).forEach(function (section) { var match = /-(\d+)$/.exec(section.id); if (blockType(section.id) === type && match) max = Math.max(max, Number(match[1])); });
    return type + "-" + (max + 1);
  }

  function sanitizeState(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("Draft state must be an object.");
    var rawEvents = Array.isArray(raw.events) ? raw.events : [];
    // Reserve supplied IDs before filling gaps so a missing ID never steals a later valid ID.
    var reserved = new Set();
    rawEvents.forEach(function (event) {
      var id = Number(event && event.id);
      if (event && event.id !== undefined && event.id !== null && event.id !== "" && Number.isSafeInteger(id) && id >= 0 && id < Number.MAX_SAFE_INTEGER) reserved.add(id);
    });
    var used = new Set(), fallbackId = 100;
    var events = rawEvents.map(function (event) {
      var id = Number(event && event.id);
      var valid = event && event.id !== undefined && event.id !== null && event.id !== "" && reserved.has(id) && !used.has(id);
      if (!valid) {
        while (reserved.has(fallbackId) || used.has(fallbackId)) fallbackId++;
        id = fallbackId++;
      }
      used.add(id);
      return normalizeEvent(Object.assign({}, event, { id: id }), id);
    });
    var flags = { featured: raw.showFeatured !== false, events: true, announce: raw.showAnnounce !== false, links: raw.showLinks !== false };
    var layout = sanitizeSections(raw, flags);
    return {
      schemaVersion: SCHEMA_VERSION,
      events: events,
      sections: layout.sections,
      blocks: layout.blocks,
      showFeatured: raw.showFeatured !== false,
      featuredPractice: Boolean(raw.featuredPractice),
      showAnnounce: raw.showAnnounce !== false,
      showLinks: raw.showLinks !== false,
      showFeatImg: Boolean(raw.showFeatImg),
      showFeatButton: raw.showFeatButton !== false,
      activeTheme: ALLOWED_THEMES.indexOf(raw.activeTheme) >= 0 ? raw.activeTheme : "light",
      fields: sanitizeFields(raw.fields)
    };
  }

  function createDraftDocument(state) {
    return {
      kind: DRAFT_KIND,
      version: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      state: sanitizeState(state)
    };
  }

  function readDraftDocument(value) {
    var doc = typeof value === "string" ? JSON.parse(value) : value;
    if (!doc || typeof doc !== "object" || doc.kind !== DRAFT_KIND || !doc.state) {
      throw new Error("This is not an ASME Newsletter Builder draft file.");
    }
    if (Number(doc.version) > SCHEMA_VERSION) {
      throw new Error("This draft was created by a newer version of the builder.");
    }
    return sanitizeState(doc.state);
  }

  function sanitizeCalendarEvent(raw) {
    if (!raw || typeof raw !== "object") return null;
    var start = new Date(raw.start);
    var end = raw.end ? new Date(raw.end) : null;
    if (!asString(raw.id) || Number.isNaN(start.getTime())) return null;
    var parsed = parseEventDescription(raw.description), link = safeUrl(raw.link) || parsed.link;
    var event = {
      id: asString(raw.id),
      title: asString(raw.title, "Untitled Event"),
      start: start.toISOString(),
      end: end && !Number.isNaN(end.getTime()) ? end.toISOString() : "",
      allDay: Boolean(raw.allDay),
      location: asString(raw.location),
      description: parsed.description,
      url: safeUrl(raw.url),
      link: link,
      linkLabel: link ? asString(raw.linkLabel) || parsed.linkLabel || "Learn more" : "",
      featured: Boolean(raw.featured || parsed.tags.featured),
      updated: asString(raw.updated),
      recurring: Boolean(raw.recurring),
      recurrenceId: asString(raw.recurrenceId),
      practice: isPracticeEvent(raw)
    };
    event.category = eventCategory({ category: raw.category, title: event.title, description: raw.description });
    return event;
  }

  function calendarYearKey(event, timeZone) {
    var date = new Date(event.start);
    if (Number.isNaN(date.getTime())) return "";
    var parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: event.allDay ? "UTC" : timeZone || "America/New_York" }).formatToParts(date).map(function (part) { return [part.type, part.value]; }));
    return parts.year + "-" + parts.month + "-" + parts.day;
  }

  function normalizeAcademicYear(year) {
    var value = String(year || "").trim();
    if (/^\d{4}$/.test(value)) value += "-" + String(Number(value) + 1).padStart(4, "0");
    var match = value.match(/^(\d{4})-(\d{4})$/);
    if (!match || Number(match[2]) !== Number(match[1]) + 1) throw new Error("Enter a start year such as 2027, or consecutive academic years such as 2027-2028.");
    return value;
  }

  function eventsForAcademicYear(items, year, timeZone) {
    var match = normalizeAcademicYear(year).match(/^(\d{4})-(\d{4})$/);
    return items.filter(function (event) { var key = calendarYearKey(event, timeZone); return key >= match[1] + "-08-01" && key < match[2] + "-08-01"; });
  }

  function fictionalCalendarFeed(year) {
    year = normalizeAcademicYear(year);
    var startYear = Number(year.slice(0, 4));
    return { generatedAt: new Date().toISOString(), calendarName: "Fictional rehearsal — local only", timeZone: "America/New_York", sourceUrl: "", events: [
      { id: "fictional-fall-" + year, title: "TEST ONLY — Fall workshop — DO NOT SEND", start: startYear + "-09-15T22:00:00.000Z", end: startYear + "-09-15T23:00:00.000Z", location: "Fictional training room", description: "Fictional local rehearsal. No Google event or guest invitation was created.", url: "", updated: "" },
      { id: "fictional-spring-" + year, title: "TEST ONLY — Spring workshop — DO NOT SEND", start: (startYear + 1) + "-01-15T23:00:00.000Z", end: (startYear + 1) + "-01-16T00:00:00.000Z", location: "Fictional training room", description: "Fictional local rehearsal. No Google event or guest invitation was created.", url: "", updated: "" }
    ] };
  }

  function calendarEventSourceKey(value) {
    var id = asString(value && typeof value === "object" ? value.id : value);
    var separator = id.lastIndexOf("::");
    return separator > 0 ? id.slice(0, separator) : id;
  }

  // Record source content rather than authored fields so local edits are not mistaken for upstream changes.
  function calendarEventFingerprint(raw) {
    var event = sanitizeCalendarEvent(raw);
    if (!event) return "";
    var parts = [event.title, event.start, event.end, event.allDay, event.location, event.description, event.url];
    if (event.link) parts.push(event.link, event.linkLabel);
    var content = JSON.stringify(parts);
    var hash = 2166136261;
    for (var i = 0; i < content.length; i++) hash = Math.imul(hash ^ content.charCodeAt(i), 16777619);
    return "v1:" + content.length + ":" + (hash >>> 0).toString(16);
  }

  function calendarEventToNewsletter(raw, id, timeZone) {
    var event = sanitizeCalendarEvent(raw);
    if (!event) throw new Error("Calendar event is invalid.");
    var zone = timeZone || "America/New_York";
    var start = new Date(event.start);
    var end = event.end ? new Date(event.end) : null;
    var dateZone = event.allDay ? "UTC" : zone;
    var date = new Intl.DateTimeFormat("en-US", {
      month: "short", day: "numeric", timeZone: dateZone
    }).format(start).toUpperCase();
    var time = "All day";
    if (!event.allDay) {
      var timeFormat = new Intl.DateTimeFormat("en-US", {
        hour: "numeric", minute: "2-digit", timeZone: zone
      });
      time = timeFormat.format(start);
      if (end) time += "–" + timeFormat.format(end);
    }
    return normalizeEvent({
      id: id,
      date: date,
      dateISO: calendarYearKey(event, zone),
      endDateISO: end ? new Intl.DateTimeFormat("en-CA",{year:"numeric",month:"2-digit",day:"2-digit",timeZone:dateZone}).format(new Date(Math.max(start.getTime(),end.getTime()-1))) : calendarYearKey(event, zone),
      practice: event.practice,
      title: event.title,
      time: time,
      location: event.location,
      description: event.description,
      accent: "blue",
      showImg: false,
      imgUrl: "",
      imgAlt: "",
      // A specific RSVP link earns a button; the general calendar page is already a quick link.
      showLink: Boolean(event.link || (event.url && !isGenericCalendarUrl(event.url))),
      linkUrl: event.link || event.url,
      linkText: event.link ? event.linkLabel : "View Event",
      sourceEventId: event.id,
      sourceUpdated: event.updated,
      sourceStart: event.start,
      sourceFingerprint: calendarEventFingerprint(event)
    }, id);
  }

  global.NewsletterCore = {
    SCHEMA_VERSION: SCHEMA_VERSION,
    BUILT_IN_SECTIONS: BUILT_IN_SECTIONS.slice(),
    BLOCK_TYPES: BLOCK_TYPES.slice(),
    MAX_BLOCKS: MAX_BLOCKS,
    MAX_OPPORTUNITIES: MAX_OPPORTUNITIES,
    sanitizeBlock: sanitizeBlock,
    blockType: blockType,
    nextBlockId: nextBlockId,
    DRAFT_KIND: DRAFT_KIND,
    CHAPTER_MAILING_ADDRESS: CHAPTER_MAILING_ADDRESS,
    upgradeMailingAddress: upgradeMailingAddress,
    FIELD_IDS: FIELD_IDS.slice(),
    ALLOWED_THEMES: ALLOWED_THEMES.slice(),
    ALLOWED_ACCENTS: ALLOWED_ACCENTS.slice(),
    ALLOWED_EVENT_TYPES: ALLOWED_EVENT_TYPES.slice(),
    escapeHtml: escapeHtml,
    escapeMultiline: escapeMultiline,
    safeUrl: safeUrl,
    usefulDescription: usefulDescription,
    isFeaturedEvent: isFeaturedEvent,
    featuredFieldsFromEvent: featuredFieldsFromEvent,
    featuredUpdates: featuredUpdates,
    isGenericCalendarUrl: isGenericCalendarUrl,
    eventLinkLabel: eventLinkLabel,
    eventWeekday: eventWeekday,
    dateConsistency: dateConsistency,
    knownLogoSize: knownLogoSize,
    inferEventType: inferEventType,
    eventCategory: eventCategory,
    parseEventDescription: parseEventDescription,
    splitEventDate: splitEventDate,
    normalizeEvent: normalizeEvent,
    normalizeDateISO: normalizeDateISO,
    isPracticeEvent: isPracticeEvent,
    detachCalendarSource: detachCalendarSource,
    exportFilename: exportFilename,
    nextEventId: nextEventId,
    sanitizeState: sanitizeState,
    createDraftDocument: createDraftDocument,
    readDraftDocument: readDraftDocument,
    sanitizeCalendarEvent: sanitizeCalendarEvent,
    normalizeAcademicYear: normalizeAcademicYear,
    eventsForAcademicYear: eventsForAcademicYear,
    fictionalCalendarFeed: fictionalCalendarFeed,
    calendarEventSourceKey: calendarEventSourceKey,
    calendarEventFingerprint: calendarEventFingerprint,
    calendarEventToNewsletter: calendarEventToNewsletter
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
