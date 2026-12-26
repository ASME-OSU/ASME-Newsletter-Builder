import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {JSDOM} from 'jsdom';
import {setup,planned,act,library} from './helpers/semester.mjs';
const lum=c=>{const v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return v[0]*.2126+v[1]*.7152+v[2]*.0722;};
const contrast=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05);};
const withTheme=(w,look,id)=>{const s=w.collectState();s.activeTheme=look;s.fields['s-email-theme']=id;return s;};
const ids=w=>Array.from(w.NewsletterThemes.LIST,t=>t.id);

test('every theme renders its artwork and readable colors in both appearances',async()=>{
 const {w}=await setup();try{
  assert.deepEqual(ids(w),['','welcome','halloween','fall','winter','eweek','finals','spring']);
  for(const look of ['light','navy'])for(const theme of w.NewsletterThemes.LIST){
   const T=w.NewsletterThemes.colors(w.THEMES[look],look,theme.id),label=theme.name+' '+look,html=w.renderEmailHTML(withTheme(w,look,theme.id));
   const doc=new JSDOM(html).window.document,cells=['top','bottom'].map(piece=>doc.querySelector('.email-art-'+piece));
   assert.equal(cells.filter(Boolean).length,theme.art?2:0,label);
   cells.filter(Boolean).forEach((cell,i)=>{
    const style=cell.getAttribute('style'),url=new URL(style.match(/background-image:url\('([^']+)'\)/)[1]),file=`${theme.art}-${look}-${['top','bottom'][i]}.png`;
    assert.equal(url.origin+url.pathname,'https://asme-osu.github.io/ASME-Newsletter-Builder/assets/email-art/'+file);
    assert.ok(fs.statSync(new URL('../assets/email-art/'+file,import.meta.url)).size<110000,file+' exists and is small');
    assert.doesNotMatch(style,/box-shadow|background-color/,label+' artwork is not covered');
    assert.ok(cell.querySelector('img[alt^="ASME"]'),label+' logo sits on the artwork');
   });
   const ends=doc.querySelectorAll('img.email-art-end');assert.equal(ends.length,theme.art?1:0,label+' sign-off');
   if(theme.art){const file=`${theme.art}-${look}-end.png`,png=fs.readFileSync(new URL('../assets/email-art/'+file,import.meta.url));
    assert.equal(new URL(ends[0].src).pathname,'/ASME-Newsletter-Builder/assets/email-art/'+file);assert.equal(ends[0].getAttribute('alt'),'');
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[480,112]);assert.ok(ends[0].compareDocumentPosition(doc.querySelector('.newsletter-footer'))&4,label+' sign-off is above the footer');}
   assert.doesNotMatch(html.match(/<style>[\s\S]*?<\/style>/)[0],/url\(/,'Gmail can drop a style block that contains url()');
   assert.equal(T.accent,'#ba0c2f',label+' keeps Ohio State scarlet');
   assert.ok(contrast(T.accent,T.buttonText)>=4.5,label+' bar and buttons');
   for(const bg of [T.featuredBg,T.cardBg])for(const key of ['title','text','muted','subtle','soft','tag'])assert.ok(contrast(T[key],bg)>=4.5,`${label} ${key} on ${bg}: ${contrast(T[key],bg).toFixed(2)}`);
  }
 }finally{w.close();}
});

test('boxes keep their borders and the accent strips are gone',async()=>{
 const {w}=await setup();try{
  const state=w.collectState();state.sections.forEach(s=>{s.enabled=true;});state.showFeatured=state.showAnnounce=true;
  state.events=[{id:1,title:'CAD night',date:'JAN 20',eventType:'workshop'},{id:2,title:'Meeting',date:'JAN 27',eventType:'gbm'}];
  const html=w.renderEmailHTML(state),doc=new JSDOM(html).window.document,cards=[...doc.querySelectorAll('.email-event')];
  assert.deepEqual(cards.map(c=>c.querySelector('td[align="right"] td').textContent),['Workshop','GBM']);
  const boxes=[...doc.querySelectorAll('table[style*="border-radius:1"]')].filter(t=>/border:1px/.test(t.getAttribute('style')));
  assert.ok(boxes.length>=cards.length+2);
  for(const box of boxes)assert.match(box.getAttribute('style'),/border-collapse:separate/,'collapsed tables lose their border');
  assert.doesNotMatch(html,/height:6px|width="4"|#e63753/);
 }finally{w.close();}
});

test('light and dark chapter logos show at the same size; other logos are unchanged',async()=>{
 const {w}=await setup();try{
  const logo=(look,preview)=>new JSDOM(w.renderEmailHTML(withTheme(w,look,''),{preview})).window.document.querySelector('.email-logo-surface img');
  const size=look=>{const png=fs.readFileSync(new URL(`../assets/email-art/logo-${look}.png`,import.meta.url));return [png.readUInt32BE(16),png.readUInt32BE(20)];};
  assert.deepEqual(size('light'),size('navy'));
  for(const key of ['width','height','style'])assert.equal(logo('light').getAttribute(key),logo('navy').getAttribute(key));
  assert.match(logo('light').src,/logo-light/);assert.match(logo('navy').src,/logo-navy/);
  w.document.getElementById('s-logo-light').value='https://example.com/ours.png';
  assert.equal(logo('light').src,'https://example.com/ours.png');assert.equal(logo('light').getAttribute('height'),null);
 }finally{w.close();}
});

test('the theme picker saves with the draft, suggests by date and resets for new issues',async()=>{
 const {w,d}=await setup();try{
  const button=id=>d.querySelector(`[data-email-theme="${id}"]`),selected=()=>[...d.querySelectorAll('.email-theme.selected')].map(b=>b.dataset.emailTheme);
  assert.deepEqual(selected(),['']);
  button('halloween').click();assert.deepEqual(selected(),['halloween']);assert.equal(d.activeElement,button('halloween'));assert.match(w.generateHTML(),/halloween-light-top\.png/);
  w.setTheme('navy');assert.match(w.generateHTML(),/halloween-navy-bottom\.png/);
  const saved=w.Core.readDraftDocument(JSON.stringify(w.Core.createDraftDocument(w.collectState())));assert.equal(saved.fields['s-email-theme'],'halloween');
  assert.equal(w.NewsletterWorkflows.nextIssue(saved,{send:'2099-11-05'}).fields['s-email-theme'],'');
  w.applyState({events:[],fields:{'s-email-theme':'plain'}});assert.deepEqual(selected(),[''],'the retired No artwork choice is now Standard');
  w.applyState({events:[],fields:{'s-email-theme':'"><script>'}});assert.deepEqual(selected(),[''],'old or invalid drafts use Standard');
  const suggest=w.NewsletterThemes.suggest;
  assert.deepEqual(['2099-10-26','2099-11-09','2099-12-07','2099-12-20','2099-01-12','2099-03-23','2099-04-20','2099-09-07','2099-02-14','2099-02-18','2099-07-01',''].map(suggest),['halloween','fall','finals','winter','winter','spring','finals','welcome','winter','eweek','','']);
  d.getElementById('s-send-date').value='2099-10-26';w.render();assert.match(button('halloween').textContent,/Fits your send date/);assert.deepEqual(selected(),[''],'a suggestion is never applied by itself');
  button('winter').click();w.startBlankIssue();assert.deepEqual(selected(),['']);
 }finally{w.close();}
});

test('drafts created from the semester plan start with the standard theme',async()=>{
 const {w,d}=await planned();try{
  w.setEmailTheme('halloween');act(d,'create-all');
  assert.ok(library(w).length>0);assert.ok(library(w).every(r=>r.state.fields['s-email-theme']===''));
 }finally{w.close();}
});
