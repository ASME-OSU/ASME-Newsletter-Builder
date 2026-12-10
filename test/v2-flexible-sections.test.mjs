import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import vm from 'node:vm';
import {JSDOM} from 'jsdom';
import {loadBuilderHTML} from './helpers/load-builder.mjs';

const sandbox=vm.createContext({URL});
vm.runInContext(fs.readFileSync(new URL('../newsletter-core.js',import.meta.url),'utf8'),sandbox);
const Core=sandbox.NewsletterCore;
const ids=state=>state.sections.map(s=>s.id);

test('v4 drafts migrate to the default section order with their on/off choices',()=>{
 const state=Core.readDraftDocument({kind:Core.DRAFT_KIND,version:4,state:{showAnnounce:false,events:[],fields:{}}});
 assert.equal(Core.SCHEMA_VERSION,5);
 assert.deepEqual([...ids(state)],['featured','events','announce','links']);
 assert.equal(state.sections.find(s=>s.id==='announce').enabled,false);
 assert.equal(JSON.stringify(state.blocks),'{}');
});

test('section lists are cleaned: unknown, duplicate and excess blocks are dropped; built-ins always present',()=>{
 const sections=[{id:'links'},{id:'spotlight-2'},{id:'<img>'},{id:'spotlight-2'},{id:'recap-1',enabled:false}];
 for(let i=10;i<20;i++)sections.push({id:'opportunities-'+i});
 const state=Core.sanitizeState({sections,blocks:{'spotlight-2':{name:'Honda',kind:'nope'},'opportunities-10':{items:new Array(9).fill({title:'x'})}}});
 assert.deepEqual([...ids(state)].slice(0,3),['links','spotlight-2','recap-1']);
 assert.equal(state.sections.filter(s=>Core.BLOCK_TYPES.includes(s.type)).length,Core.MAX_BLOCKS);
 assert.deepEqual([...ids(state)].slice(-3),['featured','events','announce'],'missing built-ins are appended');
 assert.equal(state.blocks['spotlight-2'].kind,'sponsor');
 assert.equal(state.blocks['opportunities-10'].items.length,Core.MAX_OPPORTUNITIES);
 assert.equal(state.sections.find(s=>s.id==='recap-1').enabled,false);
 assert.equal(Core.nextBlockId(state.sections,'recap'),'recap-2');
});

async function setup(){
 const dom=new JSDOM(loadBuilderHTML(),{url:'https://isolated.invalid/',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
  w.matchMedia=()=>({matches:false,addEventListener(){}});w.HTMLElement.prototype.scrollIntoView=function(){};
  w.fetch=async()=>({ok:true,json:async()=>({events:[]})});w.confirm=()=>true;w.alert=()=>{};
 }});
 await new Promise(r=>dom.window.addEventListener('load',r,{once:true}));await new Promise(r=>setTimeout(r,20));return{w:dom.window,d:dom.window.document};
}
const type=(w,id,value)=>{const el=w.document.getElementById(id);el.value=value;el.dispatchEvent(new w.Event('input',{bubbles:true}));};

test('the email follows the section order, and the preview matches it',async()=>{
 const {w,d}=await setup();try{
  let html=w.generateHTML();
  assert.ok(html.indexOf('Upcoming Events')<html.indexOf('From the Board'));
  w.moveSection('announce',-1);
  html=w.generateHTML();
  assert.ok(html.indexOf('From the Board')<html.indexOf('Upcoming Events'),'board message now comes before events');
  const preview=d.getElementById('preview-frame').contentDocument.body.textContent;
  assert.ok(preview.indexOf('From the Board')<preview.indexOf('Upcoming Events'));
  w.undoDraftChange();
  html=w.generateHTML();assert.ok(html.indexOf('Upcoming Events')<html.indexOf('From the Board'),'Undo restores the order');
 }finally{w.close();}
});

test('a spotlight is added after events, edited in place and rendered in email, digest and link check',async()=>{
 const {w,d}=await setup();try{
  w.addBlock('spotlight');
  assert.equal(d.getElementById('tab-sections').classList.contains('active'),true);
  const order=[...d.querySelectorAll('#section-list > li')].map(li=>li.dataset.sectionId);
  assert.equal(order.join(),'featured,events,spotlight-1,announce,links');
  assert.equal(d.activeElement.id,'block-spotlight-1-kind');
  type(w,'block-spotlight-1-name','Cummins');type(w,'block-spotlight-1-role','Gold sponsor');
  type(w,'block-spotlight-1-text','Engineers from the Indianapolis plant join us at Industry Night.');
  type(w,'block-spotlight-1-imgUrl','https://example.com/cummins.png');type(w,'block-spotlight-1-imgAlt','Cummins logo');
  type(w,'block-spotlight-1-btnText','Meet them');type(w,'block-spotlight-1-btnUrl','https://example.com/cummins');
  const html=w.generateHTML();
  assert.match(html,/Sponsor Spotlight/);assert.match(html,/Cummins/);assert.match(html,/alt="Cummins logo"/);assert.match(html,/href="https:\/\/example.com\/cummins"/);
  assert.doesNotMatch(html,/onload=|<script/i,'preview-only hooks never reach the email');
  const frame=d.getElementById('preview-frame').contentDocument;assert.ok(frame.querySelector('img[alt="Cummins logo"]'),'the preview shows the same spotlight image');assert.doesNotMatch(frame.documentElement.outerHTML,/onload=|onerror=|<script/i,'the preview frame carries no inline handlers');
  assert.match(d.querySelector('[data-section-id="spotlight-1"] .section-row-name').textContent,/Sponsor spotlight · Cummins/);
  assert.ok(w.collectEnabledLinks().some(l=>l.url==='https://example.com/cummins'));
  assert.ok(w.enabledNewsletterImages().some(i=>i.field==='block-spotlight-1-imgUrl'));
  const digest=w.NewsletterWorkflows.digest(w.collectState());
  assert.match(digest,/Cummins — Gold sponsor/);
  assert.ok(digest.indexOf('Cummins')<digest.indexOf('From the Board'));
  w.toggleListedSection('spotlight-1');
  assert.doesNotMatch(w.generateHTML(),/Cummins/,'turning it off removes it from the email');
  w.removeBlock('spotlight-1');
  assert.equal(d.querySelector('[data-section-id="spotlight-1"]'),null);
  assert.equal(w.collectState().blocks['spotlight-1'],undefined);
 }finally{w.close();}
});

test('opportunities and photo recaps are checked before sending, and Fix opens the field',async()=>{
 const {w,d}=await setup();try{
  w.addBlock('opportunities');w.addBlock('recap');
  const labels=()=>w.getReadinessChecks().filter(c=>!c.ok).map(c=>c.label);
  assert.ok(labels().includes('Opportunities list is empty'));
  assert.ok(labels().includes('Photo recap needs a photo'));
  assert.ok(labels().includes('Photo recap needs a caption'));
  type(w,'block-opportunities-1-item0-title','Honda co-op');
  assert.ok(labels().includes('Opportunity 1 needs a valid link'));
  type(w,'block-opportunities-1-item0-url','https://example.com/honda');type(w,'block-opportunities-1-item0-deadline','Jan 3');
  d.getElementById('s-send-date').value='2099-01-10';w.render();
  assert.ok(w.getReadinessChecks().some(c=>c.label==='Opportunity 1 deadline has passed'));
  w.addOpportunity('opportunities-1');assert.equal(d.activeElement.id,'block-opportunities-1-item1-title');
  assert.match(w.generateHTML(),/href="https:\/\/example.com\/honda"[^>]*>Honda co-op/);
  const checks=w.getReadinessChecks(),index=checks.findIndex(c=>c.label==='Photo recap needs a caption');
  w.blockExpansion['recap-1']=false;w.renderSectionList();w.switchTabByName('events');
  w.fixReadiness(index);
  assert.equal(d.getElementById('tab-sections').classList.contains('active'),true);
  assert.equal(d.activeElement.id,'block-recap-1-caption');
  assert.equal(d.querySelector('[data-block-id="recap-1"]').open,true);
  assert.equal(d.getElementById('step-status-write').dataset.state,'blocked','sample text still blocks Write');
 }finally{w.close();}
});

test('the Sponsor Spotlight layout uses a real spotlight and its sample copy blocks sending',async()=>{
 const {w,d}=await setup();try{
  w.loadBuiltInTemplate('sponsor');
  assert.ok(d.querySelector('[data-section-id="spotlight-1"]'));
  const blockers=w.NewsletterReadiness.blockers(w.getReadinessChecks()).map(c=>c.label);
  assert.ok(blockers.includes('Spotlight still has sample text'));
  assert.ok(blockers.includes('Opportunities still has sample text'));
  type(w,'block-spotlight-1-text','Honda engineers lead a design teardown at our next GBM.');
  type(w,'block-spotlight-1-role','Platinum sponsor');
  assert.equal(w.NewsletterReadiness.blockers(w.getReadinessChecks()).some(c=>c.label==='Spotlight still has sample text'),false);
 }finally{w.close();}
});

test('the next issue keeps the order and opportunities but turns one-off sections off; a blank issue resets',async()=>{
 const {w}=await setup();try{
  w.addBlock('spotlight');w.addBlock('opportunities');w.moveSection('links',-1);
  const next=w.NewsletterWorkflows.nextIssue(w.collectState(),{send:'2099-02-01'});
  assert.equal(next.sections.find(s=>s.id==='spotlight-1').enabled,false);
  assert.equal(next.sections.find(s=>s.id==='opportunities-1').enabled,true);
  assert.equal(JSON.stringify(next.sections.map(s=>s.id)),JSON.stringify(w.collectState().sections.map(s=>s.id)));
  w.startBlankIssue();
  assert.equal(w.collectState().sections.map(s=>s.id).join(),'featured,events,announce,links');
  assert.equal(JSON.stringify(w.collectState().blocks),'{}');
 }finally{w.close();}
});

test('the section limit disables the add buttons',async()=>{
 const {w,d}=await setup();try{
  for(let i=0;i<Core.MAX_BLOCKS;i++)w.addBlock('recap');
  assert.equal(d.querySelector('[data-add-block="spotlight"]').disabled,true);
  assert.match(d.getElementById('add-section-note').textContent,/up to 6/);
  w.addBlock('recap');assert.equal(w.collectState().sections.filter(s=>s.type==='recap').length,Core.MAX_BLOCKS);
 }finally{w.close();}
});
