import assert from 'node:assert/strict';
import test from 'node:test';
import {JSDOM} from 'jsdom';
import {loadBuilderHTML} from './helpers/load-builder.mjs';
async function setup(){
 const dom=new JSDOM(loadBuilderHTML(),{url:'https://isolated.invalid/',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
  w.matchMedia=()=>({matches:false,addEventListener(){}});w.HTMLElement.prototype.scrollIntoView=function(){};
  w.fetch=async()=>({ok:true,json:async()=>({events:[]})});w.confirm=()=>true;w.alert=()=>{};
 }});
 await new Promise(r=>dom.window.addEventListener('load',r,{once:true}));await tick();return{w:dom.window,d:dom.window.document};
}
const tick=()=>new Promise(r=>setTimeout(r,20));
const blockerLabels=w=>w.NewsletterReadiness.blockers(w.getReadinessChecks()).map(c=>c.label);

test('first-run sample content is a blocker and shows the sample notice',async()=>{
 const {w,d}=await setup();try{
  const labels=blockerLabels(w);
  assert.ok(labels.includes('Featured event still has sample text'));
  assert.ok(labels.includes('Announcement still has sample text'));
  assert.ok(labels.some(l=>/^Event \d still has sample text$/.test(l)));
  assert.equal(d.getElementById('starter-notice').hidden,false);
  assert.equal(d.querySelector('.readiness-card').dataset.state,'blocked');
  assert.doesNotMatch(d.getElementById('issue-bar-text').value,/May 2026/,'the sample no longer claims a real issue month');
 }finally{w.close();}
});

test('built-in layouts are detected as sample text and carry the current month',async()=>{
 const {w,d}=await setup();try{
  w.loadBuiltInTemplate('gbm');
  assert.match(d.getElementById('issue-bar-text').value,/^General Body Meeting · [A-Z][a-z]+ \d{4}$/);
  assert.ok(blockerLabels(w).includes('Featured event still has sample text'));
  d.getElementById('feat-desc').value='Elections for next year’s board, plus pizza.';w.render();
  assert.equal(blockerLabels(w).includes('Featured event still has sample text'),false,'rewriting the copy clears the finding');
 }finally{w.close();}
});

test('calendar imports and short generic titles are never called sample text',async()=>{
 const {w}=await setup();try{
  const S=w.NewsletterStarters;
  const state={showFeatured:true,showAnnounce:true,fields:{'feat-title':'General Body Meeting','ann-title':'From the Board'},
   events:[{id:5,title:'General Body Meeting',description:'Monthly GBM with project updates, semester announcements, and free food.',sourceEventId:'cal-1'}]};
  assert.equal(S.starterFindings(state).length,0);
 }finally{w.close();}
});

test('freshness: past featured and past events block, with or without issue dates',async()=>{
 const {w}=await setup();try{
  const W=w.NewsletterWorkflows;
  const state={showFeatured:true,events:[{id:1,title:'Old',date:'MAY 28'},{id:2,title:'Soon',date:'DEC 10'}],fields:{'feat-date':'Friday, May 29th · 6:00 PM'}};
  const today=W.planningChecks(state,'2026-12-07');
  assert.equal(today.find(c=>c.eventId===1).label,'Event 1 already happened');
  assert.equal(today.find(c=>c.eventId===1).severity,'blocker');
  assert.equal(today.some(c=>c.eventId===2),false);
  assert.equal(today.find(c=>/Featured/.test(c.label)).label,'Featured event date has passed');
  state.fields['s-send-date']='2026-12-07';state.fields['s-issue-from']='2026-12-07';state.fields['s-issue-through']='2026-12-20';
  assert.equal(W.planningChecks(state).find(c=>/Featured/.test(c.label)).severity,'blocker');
  assert.equal(W.inferDate('JAN 5','2026-12-07'),'2027-01-05','dates just after New Year roll forward');
  assert.equal(W.inferDate('MAY 28','2026-12-07'),'2026-05-28','dates months earlier stay in the past');
  assert.equal(W.inferDate('TBD','2026-12-07'),'');
 }finally{w.close();}
});

test('board message must be confirmed once per issue; editing or Still current confirms it',async()=>{
 const {w,d}=await setup();try{
  const has=()=>w.getReadinessChecks().some(c=>/board message is still current/.test(c.label));
  d.getElementById('ann-quote').value='Our own message to members.';w.render();
  assert.equal(has(),false,'no issue dates means no carry-over question');
  d.getElementById('s-issue-from').value='2099-01-01';w.render();
  assert.equal(has(),true);assert.equal(d.getElementById('announce-confirm').hidden,false);
  w.confirmAnnouncementCurrent();
  assert.equal(has(),false);assert.equal(d.getElementById('ann-confirmed-for').value,'2099-01-01');
  d.getElementById('s-issue-from').value='2099-01-15';w.render();assert.equal(has(),true,'a new issue asks again');
  const quote=d.getElementById('ann-quote');quote.value='Fresh words for this issue.';quote.dispatchEvent(new w.Event('input',{bubbles:true}));
  assert.equal(has(),false,'editing the message confirms it');
  assert.equal(d.getElementById('announce-confirm').hidden,true,'the editor refreshes immediately');
  assert.equal(w.Core.sanitizeState(w.collectState()).fields['ann-confirmed-for'],'2099-01-15');
 }finally{w.close();}
});

function feed(){return{timeZone:'America/New_York',windowStart:'2098-12-01T00:00:00Z',windowEnd:'2099-03-01T00:00:00Z',events:[
 {id:'uni-1',title:'Last day of regularly scheduled semester classes',start:'2099-01-02T00:00:00Z',end:'2099-01-03T00:00:00Z',allDay:true},
 {id:'asme-1',title:'ASME Study Tables',start:'2099-01-03T23:00:00Z',end:'2099-01-04T00:00:00Z',location:'Scott Lab E141',description:'Finals prep.',url:'https://example.com/a'},
 {id:'uni-2',title:'Final exams for semester classes',start:'2099-01-05T00:00:00Z',end:'2099-01-06T00:00:00Z',allDay:true},
 {id:'asme-2',title:'Industry Night',start:'2099-01-08T23:00:00Z',end:'2099-01-09T01:00:00Z',location:'Hitchcock 131',description:'Meet employers.',url:'https://example.com/b'}]};}

test('Auto-fill leaves university dates unticked, chooses a featured event and fills the inbox preview',async()=>{
 const {w,d}=await setup();try{
  w.setCalendarFeed(feed());await w.openPrepareIssue();d.getElementById('prepare-start').value='2099-01-01';w.refreshPrepareIssue();
  const boxes=[...d.querySelectorAll('[data-prepare-index]')];
  assert.equal(boxes.length,4);
  assert.deepEqual(boxes.filter(b=>b.checked).map(b=>w.prepareIssueSources[Number(b.dataset.prepareIndex)].id),['asme-1','asme-2']);
  assert.match(d.getElementById('prepare-events').textContent,/Ohio State dates/);
  assert.equal(d.getElementById('prepare-featured').value,'event:asme-1');
  assert.equal(d.getElementById('prepare-subject').value,'Study Tables Sat + 1 more event');
  assert.match(d.getElementById('prepare-preheader').value,/^Sat, Jan 3 at 6:00 PM · Scott Lab E141 · Also Industry Night \(Jan 8\)$/);
  d.getElementById('prepare-featured').value='event:asme-2';w.prepareFeaturedTouched=true;w.updatePrepareIssue();
  assert.equal(d.getElementById('prepare-subject').value,'Industry Night Jan 8 + 1 more event','subject follows the featured choice');
  assert.equal(d.getElementById('prepare-announce').value,'off','the sample board message is off by default');
  w.applyPreparedIssue();
  assert.equal(w.events.length,2);
  assert.equal(d.getElementById('feat-title').value,'Industry Night');
  assert.equal(d.getElementById('feat-dateISO').value,'2099-01-08');
  assert.equal(w.showFeatured,true);assert.equal(w.showAnnounce,false);
  assert.equal(d.getElementById('s-preheader').value.length>0,true);
  const blockers=blockerLabels(w);
  assert.equal(blockers.some(l=>/Featured/.test(l)),false,'the old sample highlight is gone');
 }finally{w.close();}
});

test('Auto-fill can turn Featured off or keep a current highlight',async()=>{
 const {w,d}=await setup();try{
  w.setCalendarFeed(feed());
  d.getElementById('feat-title').value='Spring kickoff';d.getElementById('feat-dateISO').value='2099-01-10';w.render();
  await w.openPrepareIssue();d.getElementById('prepare-start').value='2099-01-01';w.refreshPrepareIssue();
  assert.equal(d.getElementById('prepare-featured').value,'keep','a highlight inside the window is kept by default');
  d.getElementById('prepare-featured').value='none';w.prepareFeaturedTouched=true;w.updatePrepareIssue();
  w.applyPreparedIssue();assert.equal(w.showFeatured,false);
 }finally{w.close();}
});

test('New issue dialog offers continue and blank modes; Tools no longer duplicates Auto-fill',async()=>{
 const {w,d}=await setup();try{
  const tools=d.getElementById('tools-menu');
  assert.equal([...tools.querySelectorAll('button')].some(b=>/Auto-fill/.test(b.textContent)),false);
  assert.equal(d.getElementById('new-issue-btn').textContent,'New issue…');
  assert.ok(tools.querySelector('#brevo-shortcut'),'Brevo moved into Tools');
  w.openNextIssue();
  d.querySelector('input[name="new-issue-mode"][value="blank"]').checked=true;w.previewNextIssue();
  assert.equal(d.getElementById('next-issue-apply').textContent,'Start blank issue');
  w.startNextIssue();
  assert.equal(d.getElementById('next-issue-modal').classList.contains('open'),false);
  assert.equal(d.getElementById('feat-title').value,'');
  assert.equal(d.getElementById('s-subject').value,'');
 }finally{w.close();}
});

test('review mode shows one way back; copy mode labels blocked copies',async()=>{
 const {w,d}=await setup();try{
  w.showReadinessChecklist(false);
  assert.equal(d.getElementById('checklist-primary').hidden,true);
  assert.equal(d.getElementById('checklist-back').hidden,false);
  w.closeChecklist();w.showReadinessChecklist(true);
  assert.equal(d.getElementById('checklist-primary').hidden,false);
  assert.equal(d.getElementById('checklist-primary').textContent,'Copy anyway');
  assert.match(d.getElementById('checklist-subtitle').textContent,/must be fixed before members receive this issue/);
 }finally{w.close();}
});

test('university classification honours explicit tags',async()=>{
 const {w}=await setup();try{
  const C=w.Core.eventCategory;
  assert.equal(C({title:'Commencement'}),'university');
  assert.equal(C({title:'ASME Finals Study Night'}),'chapter');
  assert.equal(C({title:'Last day of classes',description:'Pizza #asme'}),'chapter');
  assert.equal(C({title:'Design review',description:'#skip-newsletter'}),'university');
  assert.equal(C({title:'Industry Night',category:'university'}),'university');
 }finally{w.close();}
});
