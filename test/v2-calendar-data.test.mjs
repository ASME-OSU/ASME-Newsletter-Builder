import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import ical from 'node-ical';
import {JSDOM} from 'jsdom';
import {loadBuilderHTML} from './helpers/load-builder.mjs';

const sandbox=vm.createContext({URL});
vm.runInContext(fs.readFileSync(new URL('../newsletter-core.js',import.meta.url),'utf8'),sandbox);
const Core=sandbox.NewsletterCore;
const plain=value=>JSON.parse(JSON.stringify(value));

test('event descriptions yield RSVP links and tags without disturbing ordinary text',()=>{
 assert.deepEqual(plain(Core.parseEventDescription('Bring your laptop.\nRSVP: https://forms.gle/abc #featured #asme')),{description:'Bring your laptop.',link:'https://forms.gle/abc',linkLabel:'RSVP',tags:{featured:true,asme:true}});
 const html=Core.parseEventDescription('<p>Food provided</p><p>Register: <a href="https://www.google.com/url?q=https://osu.campusgroups.com/x&amp;sa=D">here</a></p>');
 assert.equal(html.description,'Food provided');assert.equal(html.link,'https://osu.campusgroups.com/x');assert.equal(html.linkLabel,'Register');
 assert.equal(Core.parseEventDescription('Plain text, untouched ').description,'Plain text, untouched ','untagged text is returned exactly');
 assert.equal(Core.parseEventDescription('Sign up: javascript:alert(1)').link,'','only http(s) links become buttons');
 assert.equal(Core.parseEventDescription('Tickets - https://example.com/t').linkLabel,'Get tickets');
 assert.equal(Core.parseEventDescription('See #asmeosu on Instagram').tags.asme,undefined,'tags must be whole words');
});

test('sanitized calendar events carry category, featured flag and link',()=>{
 const asme=Core.sanitizeCalendarEvent({id:'1',title:'Industry Night',start:'2099-01-08T23:00:00Z',description:'Meet employers\nRSVP: https://forms.gle/x #featured'});
 assert.equal(asme.category,'chapter');assert.equal(asme.featured,true);assert.equal(asme.link,'https://forms.gle/x');assert.equal(asme.description,'Meet employers');
 assert.equal(Core.sanitizeCalendarEvent({id:'2',title:'Autumn Commencement',start:'2099-01-08T00:00:00Z'}).category,'university');
 assert.equal(Core.sanitizeCalendarEvent({id:'3',title:'Finals bake sale',start:'2099-01-08T00:00:00Z',description:'#asme'}).category,'chapter');
 assert.equal(Core.sanitizeCalendarEvent({id:'4',title:'Board retreat',start:'2099-01-08T00:00:00Z',description:'#skip-newsletter'}).category,'university');
});

test('imports use RSVP links as buttons and leave the general calendar page off',()=>{
 const generic=Core.calendarEventToNewsletter({id:'a',title:'Study Tables',start:'2099-01-08T23:00:00Z',url:'https://calendar.google.com/calendar/embed?src=x'},5);
 assert.equal(generic.showLink,false);assert.equal(generic.linkUrl,'https://calendar.google.com/calendar/embed?src=x','the link stays available to switch on');
 const rsvp=Core.calendarEventToNewsletter({id:'b',title:'Industry Night',start:'2099-01-08T23:00:00Z',url:'https://calendar.google.com/calendar/embed?src=x',description:'RSVP: https://forms.gle/x'},6);
 assert.equal(rsvp.showLink,true);assert.equal(rsvp.linkUrl,'https://forms.gle/x');assert.equal(rsvp.linkText,'RSVP');
});

test('fingerprints of untagged events are unchanged, so existing imports do not all ask to update',()=>{
 const raw={id:'p',title:'GBM',start:'2099-01-08T23:00:00.000Z',end:'',allDay:false,location:'Scott Lab',description:'Agenda',url:'https://example.com/'};
 const content=JSON.stringify([raw.title,raw.start,raw.end,raw.allDay,raw.location,raw.description,raw.url]);
 let hash=2166136261;for(let i=0;i<content.length;i++)hash=Math.imul(hash^content.charCodeAt(i),16777619);
 assert.equal(Core.calendarEventFingerprint(raw),'v1:'+content.length+':'+(hash>>>0).toString(16));
});

async function setup(){
 const dom=new JSDOM(loadBuilderHTML(),{url:'https://isolated.invalid/',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
  w.matchMedia=()=>({matches:false,addEventListener(){}});w.HTMLElement.prototype.scrollIntoView=function(){};
  w.fetch=async()=>({ok:true,json:async()=>({events:[]})});w.confirm=()=>true;w.alert=()=>{};
 }});
 await new Promise(r=>dom.window.addEventListener('load',r,{once:true}));await new Promise(r=>setTimeout(r,20));return{w:dom.window,d:dom.window.document};
}
function feed(){return{timeZone:'America/New_York',windowStart:'2098-12-01T00:00:00Z',windowEnd:'2099-03-01T00:00:00Z',sourceUrl:'https://calendar.google.com/calendar/embed?src=x',events:[
 {id:'uni',title:'Final exams for semester classes',start:'2099-01-05T00:00:00Z',end:'2099-01-06T00:00:00Z',allDay:true,url:'https://calendar.google.com/calendar/embed?src=x'},
 {id:'tables',title:'ASME Study Tables',start:'2099-01-03T23:00:00Z',end:'2099-01-04T00:00:00Z',url:'https://calendar.google.com/calendar/embed?src=x'},
 {id:'night',title:'Industry Night',start:'2099-01-08T23:00:00Z',end:'2099-01-09T01:00:00Z',description:'Meet employers.\nRSVP: https://forms.gle/x #featured',url:'https://calendar.google.com/calendar/embed?src=x'}]};}

test('Calendar hides Ohio State dates until asked and labels tagged events',async()=>{
 const {w,d}=await setup();try{
  w.calendarPreviewYear='2098-2099';w.setCalendarFeed(feed());
  assert.deepEqual([...w.calendarEvents].map(e=>e.id),['tables','night']);
  assert.equal(d.getElementById('calendar-university-count').textContent,'(1 hidden)');
  const list=d.getElementById('calendar-list').textContent;assert.match(list,/Featured/);assert.match(list,/RSVP link/);
  d.getElementById('calendar-show-university').checked=true;w.applyCalendarPreview(false);
  assert.equal(w.calendarEvents.length,3);assert.match(d.getElementById('calendar-list').textContent,/Ohio State date/);
 }finally{w.close();}
});

test('Auto-fill features the #featured event and its RSVP button',async()=>{
 const {w,d}=await setup();try{
  w.setCalendarFeed(feed());await w.openPrepareIssue();d.getElementById('prepare-start').value='2099-01-01';w.refreshPrepareIssue();
  assert.equal(d.getElementById('prepare-featured').value,'event:night');
  assert.equal(d.getElementById('prepare-subject').value,'Industry Night Jan 8 + 1 more event');
  w.applyPreparedIssue();
  assert.equal(d.getElementById('feat-btn-url').value,'https://forms.gle/x');assert.equal(d.getElementById('feat-btn-text').value,'RSVP');assert.equal(w.showFeatButton,true);
  const tables=w.events.find(e=>e.sourceEventId==='tables');assert.equal(tables.showLink,false,'no duplicate See calendar buttons');
 }finally{w.close();}
});

test('calendar sync keeps an officer-enabled general link when the source still has no RSVP',async()=>{
 const {w}=await setup();try{
  w.calendarPreviewYear='2098-2099';w.setCalendarFeed(feed());w.applyState({...w.collectState(),events:[]});
  w.importCalendarEvent(0);const imported=w.events[0];imported.showLink=true;imported.linkText='Calendar';
  const changed={...feed()};changed.events=changed.events.map(e=>e.id==='tables'?{...e,location:'Scott Lab E141'}:e);w.setCalendarFeed(changed);
  w.syncImportedCalendarEvents();
  assert.equal(w.events[0].location,'Scott Lab E141');assert.equal(w.events[0].showLink,true);assert.equal(w.events[0].linkText,'Calendar');
 }finally{w.close();}
});

const scriptUrl=new URL('../scripts/sync-calendar.mjs',import.meta.url);
const source=fs.readFileSync(scriptUrl,'utf8').replace(/^import .*;\n/gm,'').replaceAll('import.meta.url',JSON.stringify(scriptUrl.href)).replace('await main();','globalThis.runCalendarGenerator = main;');
async function generate(previous){
 let written;
 const box={path,fileURLToPath,Date,console:{log(){},warn(){}},fs:{readFile:async()=>JSON.stringify(previous),writeFile:async(_p,text)=>{written=JSON.parse(text);}},ical:{...ical,async:{fromURL:async()=>ical.sync.parseICS('BEGIN:VCALENDAR\nVERSION:2.0\nEND:VCALENDAR')}}};
 vm.runInNewContext(source,box);await box.runCalendarGenerator();return written;
}
test('unchanged calendars refresh their check time at most every six hours',async()=>{
 const recent=new Date(Date.now()-60*60*1000).toISOString();
 const kept=await generate({events:[],generatedAt:'2025-01-01T00:00:00Z',checkedAt:recent,windowStart:'2026-01-01T00:00:00.000Z',windowEnd:'2029-08-01T00:00:00.000Z'});
 assert.equal(kept.checkedAt,recent);assert.equal(kept.windowStart,'2026-01-01T00:00:00.000Z','the file is byte-identical, so nothing is committed');
 const stale=new Date(Date.now()-7*60*60*1000).toISOString();
 const refreshed=await generate({events:[],generatedAt:'2025-01-01T00:00:00Z',checkedAt:stale});
 assert.ok(refreshed.checkedAt>stale);
});
