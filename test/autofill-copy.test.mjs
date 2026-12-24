import assert from 'node:assert/strict';
import test from 'node:test';
import {JSDOM} from 'jsdom';
import {loadBuilderHTML} from './helpers/load-builder.mjs';
const tick=()=>new Promise(r=>setTimeout(r,20));
async function setup(){
 const dom=new JSDOM(loadBuilderHTML(),{url:'https://isolated.invalid/',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
  w.matchMedia=()=>({matches:false,addEventListener(){}});w.HTMLElement.prototype.scrollIntoView=function(){};
  w.fetch=async()=>({ok:true,json:async()=>({events:[]})});w.confirm=()=>true;w.alert=()=>{};
 }});
 await new Promise(r=>dom.window.addEventListener('load',r,{once:true}));await tick();return{w:dom.window,d:dom.window.document};
}
const skating={id:'skate',title:'ASME ice skating event',start:'2099-01-21T22:30:00Z',end:'2099-01-21T23:30:00Z',location:'Scott Laboratory E141',description:'Ice Skating'};
const tables={id:'tables',title:'ASME Study Tables',start:'2099-01-14T22:30:00Z',end:'2099-01-14T23:30:00Z',location:'Scott Laboratory E141',description:'Work through problem sets together with free pizza.'};
const recess={id:'recess',title:'Academic Winter Recess',start:'2099-01-13T00:00:00Z',end:'2099-01-14T00:00:00Z',allDay:true};
const feed=(...events)=>({timeZone:'America/New_York',windowStart:'2098-12-01T00:00:00Z',windowEnd:'2099-03-01T00:00:00Z',events});
async function fill(w,d,events,start='2099-01-12'){
 w.setCalendarFeed(feed(...events));await w.openPrepareIssue();d.getElementById('prepare-start').value=start;w.refreshPrepareIssue();
}
const failing=w=>Array.from(w.getReadinessChecks()).filter(c=>!c.ok).map(c=>c.label);

test('subject uses a weekday only inside the first week and never starts lowercase',async()=>{
 const {w}=await setup();try{
  const subject=(source,start,...rest)=>w.NewsletterWorkflows.issueSuggestions([source,...rest],start).subject;
  assert.equal(subject(skating,'2099-01-12'),'Ice skating event on Jan 21');
  assert.equal(subject(skating,'2099-01-14'),'Ice skating event on Jan 21','exactly a week out is ambiguous');
  assert.equal(subject(skating,'2099-01-15'),'Ice skating event on Wednesday');
  assert.equal(subject(skating,'2099-01-22'),'Ice skating event on Jan 21','an event already under way gets its date');
  assert.equal(subject(skating,'2099-01-12',tables),'Ice skating event Jan 21 + 1 more event');
  assert.equal(subject({...skating,title:'iPhone repair night'},'2099-01-15'),'iPhone repair night on Wednesday');
 }finally{w.close();}
});

test('inbox preview adds time and place instead of repeating the subject',async()=>{
 const {w}=await setup();try{
  const preview=(...sources)=>w.NewsletterWorkflows.issueSuggestions(sources,'2099-01-12').preheader;
  assert.equal(preview(skating),'Wed, Jan 21 at 5:30 PM · Scott Laboratory E141');
  assert.equal(preview({title:'Bunny Volunteering',start:'2099-01-17T00:00:00Z',allDay:true}),'Sat, Jan 17');
  assert.ok(preview({...skating,location:'A very long venue name that keeps going and going, 201 W 19th Ave, Columbus'},tables,{...tables,title:'Another event with a long name'}).length<=100);
  assert.equal(preview({title:'Mystery'}),'What’s coming up with ASME at Ohio State.');
 }finally{w.close();}
});

test('Ohio State recesses, holidays and fee dates are not chapter events',async()=>{
 const {w}=await setup();try{
  const C=title=>w.Core.eventCategory({title});
  for(const title of ['Academic Winter Recess','New Year\'s Day','New Year’s Eve','Initial Fee Due Date','Tuition and Fees Due','Presidents’ Day','Autumn Break','Enrollment Census Date (second-session)'])assert.equal(C(title),'university',title);
  for(const title of ['Career Fair','Bunny Volunteering','Membership fees due','New member night','Christmas cookie exchange','ASME New Year\'s Day hike'])assert.equal(C(title),'chapter',title);
 }finally{w.close();}
});

test('a window with only Ohio State dates selects nothing and says why',async()=>{
 const {w,d}=await setup();try{
  await fill(w,d,[recess]);
  assert.equal(d.querySelector('[data-prepare-index]').checked,false);
  assert.equal(d.getElementById('prepare-apply').disabled,true);
  assert.match(d.getElementById('prepare-summary').textContent,/No ASME events in these two weeks/);
  assert.doesNotMatch(d.getElementById('prepare-subject').value,/Recess/);
 }finally{w.close();}
});

test('the featured event appears once in the email, preview and digest',async()=>{
 const {w,d}=await setup();try{
  await fill(w,d,[skating]);w.applyPreparedIssue();
  const count=text=>text.split('ice skating event').length-1,strip=html=>html.replace(/<head>[\s\S]*?<\/head>/,'').replace(/<[^>]+>/g,' ');
  let body=strip(w.generateHTML()).replace(/Ice skating event/g,'');
  assert.equal(count(body),1);assert.doesNotMatch(body,/Upcoming Events/,'an otherwise empty list is hidden');
  assert.equal(count(w.NewsletterWorkflows.digest(w.collectState())),1);
  assert.equal(w.events.length,1,'the event stays in the editor');
  const note=d.querySelector('[data-featured-note]');assert.equal(note.hidden,false);
  d.getElementById('feat-title').value='Skate night with ASME';w.render();
  assert.doesNotMatch(strip(w.generateHTML()),/Upcoming Events/,'a reworded headline at the same time and place is still the same event');
  const off=w.Core.sanitizeState(w.collectState());off.showFeatured=false;w.applyState(off);
  assert.match(strip(w.generateHTML()),/Upcoming Events[\s\S]*ice skating event/,'turning Featured off returns it to the list');
  assert.equal(d.querySelector('[data-featured-note]').hidden,true);
 }finally{w.close();}
});

test('other events stay listed beside the featured one, including a same-title event on another day',async()=>{
 const {w,d}=await setup();try{
  await fill(w,d,[tables,{...tables,id:'tables-2',start:'2099-01-19T22:30:00Z',end:'2099-01-19T23:30:00Z'}]);w.applyPreparedIssue();
  const html=w.generateHTML();
  assert.match(html,/Upcoming Events/);assert.equal(html.split('class="email-event"').length-1,1);
 }finally{w.close();}
});

test('featuring one session never hides another session at a different time or place',async()=>{
 const {w,d}=await setup();try{
  const evening={...tables,id:'evening',start:'2099-01-15T01:00:00Z',end:'2099-01-15T02:00:00Z'},upstairs={...tables,id:'upstairs',location:'Hitchcock 131'};
  await fill(w,d,[tables,evening,upstairs]);w.applyPreparedIssue();
  assert.equal(d.getElementById('feat-date').value,'JAN 14 · 5:30 PM–6:30 PM');
  assert.equal(w.generateHTML().split('class="email-event"').length-1,2);
 }finally{w.close();}
});

test('accepted calendar corrections and card edits reach the featured copy, except wording officers changed there',async()=>{
 const {w,d}=await setup();try{
  await fill(w,d,[tables]);w.applyPreparedIssue();
  d.getElementById('feat-title').value='Come study with us';w.render();
  w.calendarPreviewYear='2098-2099';
  w.setCalendarFeed(feed({...tables,start:'2099-01-14T23:30:00Z',end:'2099-01-15T00:30:00Z',location:'Hitchcock 131',description:'Bring problem sets. RSVP by Friday.\nRSVP: https://example.com/rsvp',updated:'2099-01-02T00:00:00Z'}));
  w.reviewCalendarUpdates();w.applyReviewedCalendarUpdates();
  assert.equal(d.getElementById('feat-date').value,'JAN 14 · 6:30 PM–7:30 PM');
  assert.equal(d.getElementById('feat-location').value,'Hitchcock 131');
  assert.match(d.getElementById('feat-desc').value,/RSVP by Friday/);
  assert.equal(d.getElementById('feat-btn-url').value,'https://example.com/rsvp');assert.equal(w.showFeatButton,true);
  assert.equal(d.getElementById('feat-title').value,'Come study with us');
  w.updateEvent(w.events[0].id,'description','Snacks provided for everyone who comes.');
  assert.equal(d.getElementById('feat-desc').value,'Snacks provided for everyone who comes.');
  assert.doesNotMatch(w.generateHTML(),/class="email-event"/);
  d.getElementById('feat-location').value='Somewhere else';w.render();
  assert.match(w.generateHTML(),/class="email-event"/,'conflicting details keep the card');
 }finally{w.close();}
});

test('Auto-fill keeps an officer-written board message but switches off the sample',async()=>{
 const {w,d}=await setup();try{
  await fill(w,d,[skating]);assert.equal(d.getElementById('prepare-announce').value,'off');w.closePrepareIssue();
  d.getElementById('ann-quote').value='Dues are waived this month.';w.render();
  await fill(w,d,[skating]);assert.equal(d.getElementById('prepare-announce').value,'review');
  w.applyPreparedIssue();assert.equal(w.showAnnounce,true);
 }finally{w.close();}
});

test('sample board text is one Review item and the notice leads to it after Auto-fill',async()=>{
 const {w,d}=await setup();try{
  assert.equal(d.getElementById('starter-notice-action').textContent,'Auto-fill issue');
  await fill(w,d,[skating]);d.getElementById('prepare-announce').value='review';w.applyPreparedIssue();
  const labels=failing(w);
  assert.equal(labels.filter(l=>/Announcement|board message/.test(l)).length,1,labels.join());
  assert.equal(d.getElementById('starter-notice-title').textContent,'Sample text is still in Announcement.');
  assert.equal(d.getElementById('starter-notice-action').textContent,'Go to Announcement');
  d.getElementById('starter-notice-action').click();
  assert.equal(d.activeElement.id.startsWith('ann-'),true);
 }finally{w.close();}
});

test('thin descriptions are suggestions, reported once and never for Ohio State dates',async()=>{
 const {w,d}=await setup();try{
  await fill(w,d,[skating]);w.applyPreparedIssue();
  assert.deepEqual(Array.from(failing(w)).filter(l=>/more detail/.test(l)),['Featured event needs more detail']);
  assert.equal(w.NewsletterReadiness.blockers(w.getReadinessChecks()).some(c=>/more detail/.test(c.label)),false);
  await fill(w,d,[tables,recess,{...skating,description:''}]);
  const index=w.prepareIssueSources.findIndex(e=>e.id==='recess');w.selectPrepareEvent(index,true);
  d.getElementById('prepare-featured').value='event:tables';w.prepareFeaturedTouched=true;w.updatePrepareIssue();w.applyPreparedIssue();
  const thin=w.getReadinessChecks().filter(c=>/more detail/.test(c.label));
  assert.equal(thin.length,1);assert.equal(w.events.find(e=>e.id===thin[0].eventId).sourceEventId,'skate');
 }finally{w.close();}
});
