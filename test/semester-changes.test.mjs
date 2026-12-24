import assert from 'node:assert/strict';
import test from 'node:test';
import {tick,setup,act,submit,plan,issueOn,row,library,planned,drafted,changeFeed,edit,timed} from './helpers/semester.mjs';

test('a moved event is offered to both issues, and applying updates the untouched copy',async()=>{
 const env=await drafted(),{w,d}=env;try{
  await changeFeed(env,list=>list.map(e=>e.title.includes('ice')?timed('skate',e.title,'2099-01-28T22:30:00.000Z',{description:'Ice Skating'}):e));
  assert.match(row(d,'Jan 12').textContent,/Review 1 change/);assert.match(row(d,'Jan 26').textContent,/Review 1 change/);
  act(d,'review','Jan 12');assert.match(row(d,'Jan 12').textContent,/Remove “ASME ice skating event”. It is on Wed, Jan 28, in the Jan 26 issue/);act(d,'apply','Jan 12');
  act(d,'review','Jan 26');assert.match(row(d,'Jan 26').textContent,/Add “ASME ice skating event”/);act(d,'apply','Jan 26');
  const state=date=>library(w).find(r=>r.id===issueOn(w,date).libraryId).state;
  assert.equal(state('2099-01-12').events.length,0);assert.equal(state('2099-01-12').showFeatured,false);
  assert.deepEqual(Array.from(state('2099-01-26').events,e=>e.dateISO),['2099-01-28','2099-02-04']);
  assert.match(state('2099-01-26').fields['s-subject'],/^Hot chocolate event Feb 4 \+ 1 more event$/);
  assert.equal(d.querySelectorAll('.plan-review').length,0);assert.match(w.getRevisions()[0].reason,/Before updating Jan 26 issue/);
  await changeFeed(env,list=>list.map(e=>e.title.includes('ice')?timed('skate',e.title,'2099-01-21T22:30:00.000Z',{description:'Ice Skating'}):e));
  act(d,'review','Jan 12');act(d,'apply','Jan 12');assert.equal(state('2099-01-12').events.length,1,'moving back is offered again');assert.equal(state('2099-01-12').showFeatured,true);
 }finally{w.close();}
});

test('officer edits start unticked, declined changes stay declined, and custom subjects are kept',async()=>{
 const env=await drafted(),{w,d}=env;try{
  act(d,'open','Jan 26');w.updateEvent(w.events[0].id,'description','Our own words about cocoa and friends.');edit(w,'s-subject','Cocoa!');
  await w.openSemesterPlan();assert.equal(d.querySelectorAll('.plan-review').length,0,'an officer edit is not a calendar change');
  await changeFeed(env,list=>list.map(e=>e.title.includes('chocolate')?{...e,start:'2099-02-05T00:00:00.000Z',end:'2099-02-05T01:00:00.000Z',description:'New calendar description for this event.',location:'Hitchcock 131',updated:'2099-01-04T00:00:00Z'}:e));
  act(d,'review','Jan 26');
  const boxes=[...d.querySelectorAll('[data-plan-change]')].map(b=>[b.closest('label').querySelector('strong').textContent.split(': ')[1],b.checked]);
  assert.deepEqual(boxes,[['time',true],['location',true],['description',false]]);
  act(d,'apply','Jan 26');
  assert.equal(w.events[0].time,'7:00 PM–8:00 PM');assert.equal(w.events[0].location,'Hitchcock 131');assert.equal(w.events[0].description,'Our own words about cocoa and friends.');
  assert.equal(d.getElementById('feat-location').value,'Hitchcock 131','the open editor and Featured update');
  assert.equal(d.getElementById('s-subject').value,'Cocoa!');assert.match(d.getElementById('s-preheader').value,/7:00 PM · Hitchcock 131/);
  assert.equal(d.querySelectorAll('.plan-review').length,0,'the declined change is not offered again');
  assert.equal(library(w).find(r=>r.id===issueOn(w,'2099-01-26').libraryId).state.events[0].location,'Hitchcock 131');
 }finally{w.close();}
});

test('removed events, plan moves and events an officer deleted are handled separately',async()=>{
 const env=await drafted(),{w,d}=env;try{
  act(d,'open','Apr 6');w.removeEvent(w.events[0].id);w.flushDraftSave();await w.openSemesterPlan();
  assert.doesNotMatch(row(d,'Apr 6').textContent,/Review/,'an event an officer deleted is not pushed back in');
  await changeFeed(env,list=>list.filter(e=>!e.title.includes('Pups')));act(d,'review','Feb 23');assert.match(row(d,'Feb 23').textContent,/no longer on the calendar/);act(d,'cancel-review');
  d.getElementById('plan-move-'+issueOn(w,'2099-02-09').id).value='2099-02-11';act(d,'move','Feb 9');
  act(d,'review','Feb 11');assert.match(row(d,'Feb 11').textContent,/Update the issue dates to Feb 11–22/);act(d,'apply','Feb 11');
  const state=library(w).find(r=>r.id===issueOn(w,'2099-02-11').libraryId);
  assert.equal(state.name,'Spring 2099 · Feb 11 issue');assert.equal(state.state.fields['s-send-date'],'2099-02-11');assert.equal(state.state.fields['issue-bar-text'],'Biweekly Newsletter · Feb 11–22, 2099');
 }finally{w.close();}
});

test('export hands the whole semester to another browser, and re-import updates in place',async()=>{
 const a=await drafted();let b;try{
  act(a.d,'open','Jan 12');edit(a.w,'s-subject','Skate night');await a.w.openSemesterPlan();act(a.d,'export');
  const file=a.downloads[0];assert.equal(file.name,'asme-newsletter-spring-2099-semester-plan.json');assert.equal(Object.keys(file.data.drafts).length,7);assert.equal(file.data.plan.issues.every(i=>!i.libraryId),true);
  b=await setup();assert.equal(b.w.importSemesterPlan(JSON.stringify(file.data)),7);
  assert.equal(library(b.w).length,7);assert.equal(library(b.w).find(r=>r.id===issueOn(b.w,'2099-01-12').libraryId).state.fields['s-subject'],'Skate night');
  file.data.drafts[issueOn(a.w,'2099-01-12').id].fields['s-subject']='Newer subject';
  a.state.confirm=false;assert.equal(a.w.importSemesterPlan(JSON.stringify(file.data)),false);assert.equal(a.d.getElementById('s-subject').value,'Skate night');
  a.state.confirm=true;assert.equal(a.w.importSemesterPlan(JSON.stringify(file.data)),7);
  assert.match(a.state.confirms.at(-1),/1 of your drafts differs/);assert.equal(library(a.w).length,7);assert.equal(a.d.getElementById('s-subject').value,'Newer subject','the open draft follows');
  assert.ok(a.w.getRevisions().some(r=>r.state.fields['s-subject']==='Skate night'));
 }finally{a.w.close();b&&b.w.close();}
});

test('bad files, a full library and unreadable plans change nothing',async()=>{
 const {w,d}=await planned();try{
  const keys=()=>JSON.stringify([w.localStorage.getItem('asme_nl_semester_plan'),w.localStorage.getItem('asme_nl_issue_library')]),before=keys();
  const doc=w.NewsletterPlanner.exportDocument(plan(w),{});
  for(const [value,message] of [['nope',/not a semester plan/],['{"kind":"other"}',/not a semester plan/],[JSON.stringify(w.Core.createDraftDocument(w.collectState())),/single draft/],[JSON.stringify({...doc,version:9}),/newer version/],[JSON.stringify({...doc,plan:{...doc.plan,issues:[{id:'<img>',send:'2099-01-01'}]}}),/invalid issue/]])assert.throws(()=>w.importSemesterPlan(value),message);
  assert.equal(keys(),before);
  for(let i=0;i<25;i++)w.issueLibrary().save('Old '+i,w.collectState());const full=keys();
  act(d,'create-all');assert.match(d.getElementById('semester-status-text').textContent,/up to 30 issues/);assert.equal(keys(),full,'all drafts or none');
  w.localStorage.setItem('asme_nl_semester_plan','{broken');w.renderSemesterPlan();
  assert.match(d.getElementById('semester-body').textContent,/unreadable/);assert.equal(w.localStorage.getItem('asme_nl_semester_plan'),'{broken');
  w.render();assert.equal(w.flushDraftSave(),true,'the editor keeps working');
 }finally{w.close();}
});

test('practice events cannot become planned drafts, text is escaped and Escape closes the plan',async()=>{
 const env=await planned(),{w,d}=env;try{
  await changeFeed(env,list=>list.concat(timed('xss','<img src=x onerror=alert(1)> social','2099-01-14T22:30:00.000Z')));
  assert.equal(d.querySelector('#semester-body img'),null);assert.match(row(d,'Jan 12').textContent,/<img src=x/);
  w.loadFictionalCalendar();w.renderSemesterPlan();
  assert.match(d.getElementById('semester-body').textContent,/practice calendar is loaded/i);assert.equal(d.querySelector('[data-plan-action="create-all"]'),null);
  act(d,'create','Jan 12');assert.match(d.getElementById('semester-status-text').textContent,/Load the chapter calendar/);assert.equal(library(w).length,0);
  act(d,'reload');await tick();assert.match(row(d,'Jan 12').textContent,/Ice skating/);
  d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));assert.equal(d.getElementById('semester-modal').classList.contains('open'),false);
 }finally{w.close();}
});

test('an event removed because it left the calendar is offered again when it returns',async()=>{
 for(const recurring of [false,true]){
  const env=await planned(),{w,d}=env;try{
   const base=events=>events.map(e=>e.title.includes('Pups')?{...e,recurring}:e);
   await changeFeed(env,base);act(d,'create-all');const saved=env.state.feed.events;
   const state=()=>library(w).find(r=>r.id===issueOn(w,'2099-02-23').libraryId).state;assert.equal(state().events.length,1);
   await changeFeed(env,list=>list.filter(e=>!e.title.includes('Pups')));act(d,'review','Feb 23');act(d,'apply','Feb 23');assert.equal(state().events.length,0);
   await changeFeed(env,()=>saved);act(d,'review','Feb 23');assert.match(row(d,'Feb 23').textContent,/Add “ASME Pups/);act(d,'apply','Feb 23');assert.equal(state().events.length,1);
  }finally{w.close();}
 }
});
