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
const frameDoc=d=>d.getElementById('preview-frame').contentDocument;

/* Every optional part switched on, so the email checks see all markup paths. */
function fullState(w){
 const state=w.collectState();
 Object.assign(state,{showFeatured:true,showFeatImg:true,showFeatButton:true,showAnnounce:true,showLinks:true});
 Object.assign(state.fields,{'feat-img-url':'https://example.com/feature.png','feat-img-alt':'','feat-btn-url':'https://example.com/rsvp','feat-btn-text':'RSVP',
  's-ig-url':'https://example.com/ig','s-li-url':'https://example.com/li','s-gm-url':'https://example.com/gm','s-website':'https://example.com','s-unsub':'{{ unsubscribe }}','s-mirror-link':'1'});
 state.events=state.events.concat([{id:990,title:'Shop tour',date:'MAR 3',dateISO:'2099-03-03',time:'5 PM',location:'Scott Lab',description:'Tour',eventType:'event',accent:'blue',showImg:true,imgUrl:'https://example.com/tour.png',imgAlt:'',showLink:true,linkText:'Sign up',linkUrl:'https://example.com/tour'}]);
 state.sections=state.sections.concat([{id:'spotlight-1',type:'spotlight',enabled:true},{id:'opportunities-1',type:'opportunities',enabled:true},{id:'recap-1',type:'recap',enabled:true}]);
 state.blocks={'spotlight-1':{kind:'officer',name:'Pat',role:'President',imgUrl:'https://example.com/pat.png',imgAlt:'',text:'Hi',btnText:'Say hi',btnUrl:'https://example.com/pat'},
  'opportunities-1':{heading:'Jobs',items:[{title:'Co-op',org:'Acme',deadline:'Mar 1',url:'https://example.com/job'}]},
  'recap-1':{heading:'Recap',caption:'Fun',imgUrl:'https://example.com/recap.png',imgAlt:'Group photo',linkText:'Photos',linkUrl:'https://example.com/photos'}};
 return state;
}

test('the preview frame shows exactly the exported email, apart from local icon copies',async()=>{
 const {w,d}=await setup();try{
  const frame=d.getElementById('preview-frame');
  assert.equal(frame.getAttribute('sandbox').split(/\s+/).includes('allow-scripts'),false,'no script runs inside the preview');
  w.applyState(fullState(w));
  const exported=new JSDOM(w.generateHTML().replaceAll(w.EMAIL_ICON_BASE,'assets/email-icons/').replaceAll('https://asme-osu.github.io/ASME-Newsletter-Builder/assets/email-art/','assets/email-art/')).window.document;
  assert.equal(frameDoc(d).body.innerHTML,exported.body.innerHTML);
  assert.equal(frameDoc(d).compatMode,'CSS1Compat','the preview renders in standards mode like the email');
  assert.equal(d.querySelector('#preview-inner .pv-body, #preview-inner .pv-event'),null,'the parallel preview markup is gone');
 }finally{w.close();}
});

test('simulated client dark mode changes only the preview, keeps the logo surface, and image hooks live in the frame',async()=>{
 const {w,d}=await setup();try{
  const exported=w.generateHTML();
  w.toggleDarkSimulation();
  const doc=frameDoc(d),surface=doc.querySelector('.email-logo-surface');
  assert.equal(doc.querySelector('td.pad').getAttribute('style').match(/background-color:(#[0-9a-f]{6})/)[1],'#1f1f1f');
  assert.match(surface.getAttribute('style'),/box-shadow:inset 0 0 0 9999px/,'the logo backplate is preserved as sent');
  assert.equal(w.generateHTML(),exported,'the exported email is unchanged');
  w.toggleDarkSimulation();
  assert.notEqual(frameDoc(d).querySelector('td.pad').getAttribute('style').match(/background-color:(#[0-9a-f]{6})/)[1],'#1f1f1f');
  const state=fullState(w);w.applyState(state);
  const image=frameDoc(d).querySelector('img[src="https://example.com/recap.png"]');
  image.dispatchEvent(new w.Event('error'));
  assert.equal(image.style.display,'none');
  assert.ok(w.getReadinessChecks().some(c=>!c.ok&&/Photo recap.*could not load|could not load/.test(c.label)&&c.field==='block-recap-1-imgUrl'));
  const icon=frameDoc(d).querySelector('img[role="presentation"]');icon.dispatchEvent(new w.Event('error'));
  assert.notEqual(icon.style.display,'none','decorative icons are not tracked');
 }finally{w.close();}
});

test('generated email has no scripts or handlers, every image has alt text, and links are web, mail or Brevo variables',async()=>{
 const {w}=await setup();try{
  const state=fullState(w);
  for(const theme of Object.keys(w.THEMES)){
   const html=w.renderEmailHTML({...state,activeTheme:theme});
   assert.doesNotMatch(html,/<script/i);
   assert.doesNotMatch(html,/\son[a-z]+\s*=/i);
   const doc=new JSDOM(html).window.document;
   const images=[...doc.querySelectorAll('img')];assert.ok(images.length>=10);
   for(const img of images)assert.ok(img.hasAttribute('alt'),'missing alt: '+img.outerHTML.slice(0,80));
   const links=[...doc.querySelectorAll('a[href]')].map(a=>a.getAttribute('href'));assert.ok(links.length>=12);
   for(const href of links)assert.match(href,/^(?:https?:\/\/|mailto:|\{\{\s*[\w.]+\s*\}\}$)/,'unexpected link: '+href);
   assert.ok(links.includes('{{ unsubscribe }}'));assert.ok(links.includes('{{ mirror }}'));
  }
 }finally{w.close();}
});

test('readiness reports the email size and warns above 90 KB',async()=>{
 const {w}=await setup();try{
  const R=w.NewsletterReadiness;
  assert.equal(R.utf8Bytes('aé€'),6);
  const size=w.getReadinessChecks().find(c=>/^Email size/.test(c.label));
  assert.ok(size&&size.ok,'a normal issue is well under the limit');
  assert.equal(size.label,'Email size: '+Math.round(R.utf8Bytes(w.generateHTML())/102.4)/10+' KB (Gmail clips above about 102 KB)');
  const big=R.check(w.collectState(),{activeLogo:'https://example.com/logo.png',emailBytes:95*1024}).find(c=>/Gmail may clip/.test(c.label));
  assert.equal(big.ok,false);assert.equal(big.label,'Email is 95 KB; Gmail may clip it');
  assert.equal(R.check(w.collectState(),{activeLogo:'x'}).some(c=>/Email size|Gmail may clip/.test(c.label)),false,'no size row without a measurement');
  const state=w.collectState();state.events.forEach(e=>{e.description='x'.repeat(Number(w.Core.MAX_TEXT||0)||4000);});
  w.applyState(state);
  const bytes=R.utf8Bytes(w.generateHTML()),row=w.getReadinessChecks().find(c=>/Email size|Gmail may clip/.test(c.label));
  assert.equal(row.ok,bytes<=R.EMAIL_SIZE_WARNING);
 }finally{w.close();}
});

test('event cards have no inline handlers; one delegated listener runs their buttons, fields and disclosures',async()=>{
 const {w,d}=await setup();try{
  const list=d.getElementById('event-list');
  assert.ok(w.events.length>=2);
  assert.equal([...list.querySelectorAll('*')].some(el=>[...el.attributes].some(a=>/^on/i.test(a.name))),false);
  const [first,second]=w.events.map(e=>e.id);
  const card=id=>list.querySelector(`details[data-event-id="${id}"]`);
  card(first).querySelector('[data-action="move-down"]').click();
  assert.deepEqual([...w.events.slice(0,2).map(e=>e.id)],[second,first]);
  const title=card(first).querySelector('input[data-field="title"]');
  title.value='Delegated title';title.dispatchEvent(new w.Event('input',{bubbles:true}));
  assert.equal(w.events.find(e=>e.id===first).title,'Delegated title');
  assert.match(w.generateHTML(),/Delegated title/);
  card(first).querySelector('[data-action="accent-gold"]').click();
  assert.equal(w.events.find(e=>e.id===first).accent,'gold');
  card(first).querySelector('[data-action="type-workshop"]').click();
  assert.equal(w.events.find(e=>e.id===first).eventType,'workshop');
  card(first).querySelector('[data-action="link"]').click();
  assert.equal(Boolean(w.events.find(e=>e.id===first).showLink),Boolean(card(first).querySelector('[data-action="link"]').getAttribute('aria-pressed')==='true'));
  const details=card(second);details.open=false;details.dispatchEvent(new w.Event('toggle'));
  assert.equal(w.eventExpansion[String(second)],false);
  const style=card(second).querySelector('details.event-style');style.open=true;style.dispatchEvent(new w.Event('toggle'));
  assert.equal(w.eventStyleOpen[String(second)],true);
  const before=w.events.map(e=>e.id),count=before.length;card(second).querySelector('[data-action="duplicate"]').click();assert.equal(w.events.length,count+1);
  const extra=w.events.find(e=>!before.includes(e.id));
  card(extra.id).querySelector('[data-action="remove"]').click();assert.equal(w.events.length,count);
  assert.equal([...list.querySelectorAll('*')].some(el=>[...el.attributes].some(a=>/^on/i.test(a.name))),false,'re-rendered cards stay handler-free');
 }finally{w.close();}
});

test('the removed team page leaves no trace, and drafts saved with its address still load',async()=>{
 const {w,d}=await setup();try{
  assert.equal(d.getElementById('team-review-card'),null);assert.equal(d.getElementById('s-team-url'),null);
  assert.equal(typeof w.exportTeamDraft,'undefined');assert.equal(w.Core.FIELD_IDS.includes('s-team-url'),false);
  const state=w.collectState();state.fields['s-team-url']='https://script.google.com/macros/s/AKfycbx_example_deployment_id_123/exec';state.fields['s-subject']='Old draft';
  const round=w.Core.readDraftDocument(JSON.stringify(w.Core.createDraftDocument(state)));
  assert.equal('s-team-url' in round.fields,false);w.applyState(round);
  assert.equal(d.getElementById('s-subject').value,'Old draft');
  assert.equal(w.getReadinessChecks().some(c=>/Team drafts/.test(c.label)),false);
 }finally{w.close();}
});
