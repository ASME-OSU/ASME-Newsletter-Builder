import assert from 'node:assert/strict';
import test from 'node:test';
import {JSDOM} from 'jsdom';
import {loadBuilderHTML} from './helpers/load-builder.mjs';
async function setup(){
 const dom=new JSDOM(loadBuilderHTML(),{url:'https://isolated.invalid/',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
  w.matchMedia=()=>({matches:false,addEventListener(){}});w.HTMLElement.prototype.scrollIntoView=function(){};
  w.fetch=async()=>({ok:true,json:async()=>({events:[]})});w.confirm=()=>true;w.alert=()=>{};
 }});
 await new Promise(r=>dom.window.addEventListener('load',r,{once:true}));await new Promise(r=>setTimeout(r,20));return{w:dom.window,d:dom.window.document};
}
const visibleTabs=d=>[...d.querySelectorAll('.tab-btn')].filter(t=>!t.hidden).map(t=>t.getAttribute('aria-controls'));

test('four steps plus Setup group the existing sections; Write is the starting step',async()=>{
 const {w,d}=await setup();try{
  assert.deepEqual([...d.querySelectorAll('.step-btn')].map(b=>b.dataset.step),['plan','write','review','send','setup']);
  assert.equal(d.querySelector('.step-btn[aria-current="step"]').dataset.step,'write');
  assert.deepEqual(visibleTabs(d),['tab-featured','tab-events','tab-announce','tab-links','tab-sections']);
  w.switchStep('plan');assert.deepEqual(visibleTabs(d),['tab-calendar','tab-issue']);
  assert.equal(d.getElementById('tab-calendar').classList.contains('active'),true);
  w.switchTabByName('issue');w.switchStep('write');w.switchStep('plan');
  assert.equal(d.getElementById('tab-issue').classList.contains('active'),true,'each step remembers its last section');
  w.switchStep('setup');assert.deepEqual(visibleTabs(d),['tab-design','tab-settings','tab-templates']);
  w.switchTabByName('events');assert.equal(d.querySelector('.step-btn[aria-current="step"]').dataset.step,'write','opening a section selects its step');
 }finally{w.close();}
});

test('subject and inbox preview live in Plan, and Fix routes there',async()=>{
 const {w,d}=await setup();try{
  assert.ok(d.getElementById('tab-issue').contains(d.getElementById('s-subject')));
  assert.ok(d.getElementById('tab-issue').contains(d.getElementById('s-preheader')));
  assert.equal(d.getElementById('tab-settings').contains(d.getElementById('s-subject')),false);
  const checks=w.getReadinessChecks(),index=checks.findIndex(c=>c.field==='s-subject'&&!c.ok);
  assert.ok(index>=0);w.fixReadiness(index);
  assert.equal(d.getElementById('tab-issue').classList.contains('active'),true);
  assert.equal(d.querySelector('.step-btn[aria-current="step"]').dataset.step,'plan');
 }finally{w.close();}
});

test('step badges and the Review panel reflect readiness',async()=>{
 const {w,d}=await setup();try{
  assert.equal(d.getElementById('step-status-plan').dataset.state,'blocked','sample start has no subject');
  assert.equal(d.getElementById('step-status-write').dataset.state,'blocked','sample text blocks Write');
  assert.equal(d.getElementById('step-status-send').textContent,'!');
  assert.match(d.getElementById('review-summary').textContent,/must fix before sending/);
  assert.match(d.getElementById('review-items').textContent,/Must fix before sending/);
  assert.ok(d.querySelectorAll('#review-items button').length>0,'each open item has Fix');
  d.getElementById('s-subject').value='ASME this week';d.getElementById('s-preheader').value='Study tables and Industry Night.';w.render();
  assert.notEqual(d.getElementById('step-status-plan').dataset.state,'blocked');
 }finally{w.close();}
});

test('Send shows the values to paste, flags blockers and copies in order',async()=>{
 const {w,d}=await setup();try{
  let copied=[];w.copyTextSafely=(text,ok)=>{copied.push(text);ok();};
  w.switchStep('send');
  assert.equal(d.getElementById('tab-send').classList.contains('active'),true);
  assert.match(d.getElementById('send-subject-value').textContent,/No subject yet/);
  assert.equal(d.getElementById('send-blockers').hidden,false);
  assert.equal(d.getElementById('send-copy-html').textContent,'Copy anyway');
  w.sendCopy('subject');assert.equal(copied.length,0,'nothing to copy yet');assert.match(d.getElementById('send-status').textContent,/Add a subject/);
  d.getElementById('s-subject').value='ASME this week';w.render();
  assert.equal(d.getElementById('send-subject-value').textContent,'ASME this week');
  w.sendCopy('subject');assert.equal(copied[0],'ASME this week');
  w.sendCopy('html');assert.match(copied[1],/<html/i);assert.match(d.getElementById('send-status').textContent,/Nothing has been sent/);
  assert.match(d.getElementById('send-html-status').textContent,/Unchanged since you copied/);
 }finally{w.close();}
});

test('event cards keep content visible and tuck type, accent and image under Style & image',async()=>{
 const {w,d}=await setup();try{
  const card=d.querySelector('#event-list .event-editor'),style=card.querySelector('.event-style');
  assert.ok(style);assert.equal(style.open,false);
  for(const f of ['date','time','title','location','description'])assert.equal(style.contains(card.querySelector('[data-field="'+f+'"]')),false,f+' stays visible');
  assert.equal(style.contains(card.querySelector('[data-action="link"]')),false,'the button toggle stays visible');
  assert.ok(style.querySelector('.preset-row'));assert.ok(style.querySelector('.accent-row'));assert.ok(style.querySelector('[data-action="image"]'));
  style.open=true;w.eventStyleOpen[card.dataset.eventId]=true;
  style.querySelector('[data-action="type-social"]').click();
  assert.equal(d.querySelector('#event-list .event-editor .event-style').open,true,'re-rendering keeps it open');
 }finally{w.close();}
});
