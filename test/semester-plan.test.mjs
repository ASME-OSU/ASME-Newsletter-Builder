import assert from 'node:assert/strict';
import test from 'node:test';
import {setup,act,submit,plan,issueOn,row,library,planned,drafted,changeFeed,edit,timed} from './helpers/semester.mjs';

test('suggested dates follow classes, start today mid-semester and fall back without calendar dates',async()=>{
 const {w}=await setup();try{
  const P=w.NewsletterPlanner,all=w.calendarAllEvents;
  assert.deepEqual({...P.suggestDates(all,'2099-01-05')},{first:'2099-01-12',last:'2099-04-27'});
  assert.deepEqual({...P.suggestDates(all,'2099-02-10')},{first:'2099-02-10',last:'2099-04-27'});
  assert.deepEqual({...P.suggestDates([],'2099-08-20')},{first:'2099-08-20',last:'2099-12-03'});
  assert.equal(P.semesterName('2099-01-12')+P.semesterName('2099-07-01')+P.semesterName('2099-08-20'),'Spring 2099Summer 2099Autumn 2099');
 }finally{w.close();}
});

test('a plan sets every issue, covers each event once and flags what the calendar is missing',async()=>{
 const {w,d}=await planned();try{
  assert.deepEqual(Array.from(plan(w).issues,i=>i.send),['2099-01-12','2099-01-26','2099-02-09','2099-02-23','2099-03-09','2099-03-23','2099-04-06','2099-04-20']);
  assert.equal(d.getElementById('semester-title').textContent,'Spring 2099 plan');
  assert.match(row(d,'Jan 12').textContent,/Covers Jan 12–25.*Ice skating event.*Needs a fuller description/s);
  assert.match(row(d,'Feb 9').textContent,/Poker night.*Needs a location/s);
  assert.match(row(d,'Mar 9').textContent,/No ASME events/);
  assert.match(row(d,'Apr 20').textContent,/Only 2 days’ notice/);
  assert.doesNotMatch(row(d,'Apr 20').textContent,/No sign-up link/);
  assert.match(d.querySelector('.plan-notice').textContent,/2 upcoming events need/);
  assert.doesNotMatch(d.getElementById('semester-body').textContent,/Spring Break|classes begin/);
  assert.match(d.querySelector('.plan-summary').textContent,/8 issues · 0 drafted · 0 copied/);
 }finally{w.close();}
});

test('moving, skipping, combining, adding and undo keep the covered dates continuous',async()=>{
 const {w,d}=await planned();try{
  const P=w.NewsletterPlanner,range=date=>{const r=P.windows(plan(w))[issueOn(w,date).id];return r&&r.from+'/'+r.through;};
  act(d,'skip','Mar 9');assert.equal(range('2099-02-23'),'2099-02-23/2099-03-22');assert.match(row(d,'Mar 9').textContent,/The Feb 23 issue covers these dates/);
  act(d,'restore','Mar 9');assert.equal(range('2099-02-23'),'2099-02-23/2099-03-08');
  act(d,'combine','Apr 6');assert.equal(range('2099-04-06'),'2099-04-06/2099-05-03');assert.match(row(d,'Apr 6').textContent,/Study Tables/);
  d.getElementById('semester-undo').click();assert.equal(issueOn(w,'2099-04-20').skipped,false);
  d.getElementById('plan-move-'+issueOn(w,'2099-01-26').id).value='2099-01-29';act(d,'move','Jan 26');
  assert.equal(range('2099-01-12'),'2099-01-12/2099-01-28');assert.equal(range('2099-01-29'),'2099-01-29/2099-02-08');
  d.getElementById('plan-move-'+issueOn(w,'2099-01-29').id).value='2099-02-09';act(d,'move','Jan 29');
  assert.match(d.getElementById('semester-status-text').textContent,/already uses that date/);assert.ok(issueOn(w,'2099-01-29'));
  d.getElementById('semester-add-date').value='2099-01-06';submit(w,d.getElementById('semester-add'));assert.equal(range('2099-01-06'),'2099-01-06/2099-01-11');
  act(d,'skip','Jan 12');act(d,'skip','Jan 6');
  assert.match(d.getElementById('semester-body').textContent,/Not in any issue: Ice skating event \(Jan 21\)/);
 }finally{w.close();}
});

test('Create all drafts fills each issue with events and leaves empty ones alone',async()=>{
 const {w,d}=await drafted();try{
  assert.equal(library(w).length,7);assert.equal(issueOn(w,'2099-03-09').libraryId,'');
  const record=library(w).find(r=>r.id===issueOn(w,'2099-01-12').libraryId),f=record.state.fields;
  assert.equal(record.name,'Spring 2099 · Jan 12 issue');
  assert.equal(f['s-subject'],'Ice skating event on Jan 21');assert.equal(f['issue-bar-text'],'Biweekly Newsletter · Jan 12–25, 2099');
  assert.equal(f['s-issue-from']+f['s-issue-through'],'2099-01-122099-01-25');assert.equal(f['feat-title'],'ASME ice skating event');
  assert.equal(record.state.showAnnounce,false);assert.equal(f['s-logo'],w.collectState().fields['s-logo'],'branding comes along');
  assert.equal(w.NewsletterStarters.starterFindings(record.state).length,0,'no sample text');
  const tables=library(w).find(r=>r.id===issueOn(w,'2099-04-20').libraryId).state;
  assert.equal(tables.showFeatButton,true);assert.equal(tables.fields['feat-btn-url'],'https://example.com/tables');
  assert.equal([...d.querySelectorAll('.plan-review')].length,0,'fresh drafts match the calendar');
  assert.equal(w.currentPlanIssueId(),'','the open draft is untouched');
 }finally{w.close();}
});

test('opening a planned draft links the editor, and edits, Undo and other drafts go to the right place',async()=>{
 const {w,d}=await drafted();try{
  const text=date=>library(w).find(r=>r.id===issueOn(w,date).libraryId).state.fields['s-subject'];
  act(d,'open','Jan 12');
  assert.equal(d.getElementById('semester-modal').classList.contains('open'),false);
  assert.match(d.getElementById('plan-context-text').textContent,/Jan 12 issue from Spring 2099/);assert.equal(d.getElementById('plan-context').hidden,false);
  edit(w,'s-subject','Skate with us');assert.equal(text('2099-01-12'),'Skate with us');
  await w.openSemesterPlan();act(d,'open','Jan 26');edit(w,'s-subject','Cocoa time');
  assert.equal(text('2099-01-26'),'Cocoa time');assert.equal(text('2099-01-12'),'Skate with us');
  await w.openSemesterPlan();act(d,'open','Jan 12');w.undoDraftChange();
  assert.equal(d.getElementById('s-subject').value,'Cocoa time');edit(w,'s-subject','Cocoa time 2');
  assert.equal(text('2099-01-26'),'Cocoa time 2');assert.equal(text('2099-01-12'),'Skate with us','Undo moves the link back too');
  w.loadBuiltInTemplate('gbm');assert.equal(w.currentPlanIssueId(),issueOn(w,'2099-01-26').id,'a layout changes the open issue');w.undoDraftChange();
  w.startBlankIssue();edit(w,'s-subject','Unrelated');
  assert.equal(w.currentPlanIssueId(),'');assert.equal(d.getElementById('plan-context').hidden,true);assert.equal(text('2099-01-26'),'Cocoa time 2');
 }finally{w.close();}
});

test('saved copies, imports and next issues never write into the plan',async()=>{
 const {w,d}=await drafted();try{
  act(d,'open','Jan 12');d.getElementById('issue-library-name').value='My copy';w.saveNamedIssue();
  const mine=library(w).find(r=>r.name==='My copy'),planned=issueOn(w,'2099-01-12').libraryId;assert.equal(mine.state.fields['s-plan-issue'],'');
  w.openNamedIssue(mine.id);edit(w,'s-subject','Copy only');
  assert.equal(library(w).find(r=>r.id===planned).state.fields['s-subject'],'Ice skating event on Jan 21');
  w.openNamedIssue(planned);assert.equal(w.currentPlanIssueId(),issueOn(w,'2099-01-12').id,'opening it from Saved issues links it');
  assert.equal(w.NewsletterWorkflows.nextIssue(w.collectState(),{send:'2099-02-01'}).fields['s-plan-issue'],'');
  w.deleteNamedIssue(planned);assert.equal(issueOn(w,'2099-01-12').libraryId,'');assert.equal(w.currentPlanIssueId(),'');
  edit(w,'s-subject','Still here');assert.equal(library(w).some(r=>r.id===planned),false);
 }finally{w.close();}
});

test('copying to Brevo marks the issue, and later edits clear it',async()=>{
 const {w,d}=await drafted();try{
  act(d,'open','Jan 26');w.rememberHTMLCopy(w.generateHTML());await w.openSemesterPlan();
  assert.match(row(d,'Jan 26').textContent,/Copied to Brevo/);assert.match(d.querySelector('.plan-summary').textContent,/1 copied/);
  w.closeSemesterPlan();edit(w,'feat-desc','Changed after copying this to Brevo.');await w.openSemesterPlan();
  assert.match(row(d,'Jan 26').textContent,/Edited since copied/);
 }finally{w.close();}
});

