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

test('themes cover the school year without gaps',async()=>{
 const {w}=await setup();try{
  const runs=[];for(let t=Date.UTC(2100,0,1);t<Date.UTC(2101,0,1);t+=864e5){const day=new Date(t).toISOString().slice(0,10),id=w.NewsletterThemes.suggest(day);if(!runs.length||runs.at(-1)[1]!==id)runs.push([day.slice(5),id]);}
  assert.deepEqual(runs,[['01-01','winter'],['02-15','eweek'],['03-01','spring'],['04-18','finals'],['05-06',''],['08-10','welcome'],['09-21','fall'],['10-15','halloween'],['11-01','fall'],['11-29','finals'],['12-15','winter']]);
 }finally{w.close();}
});

test('the seasonal prompt offers a theme, waits for an answer and remembers it for one issue',async()=>{
 const {w,d}=await setup();try{
  const box=d.getElementById('season-prompt'),theme=()=>w.collectState().fields['s-email-theme'],press=text=>[...box.querySelectorAll('button')].find(b=>b.textContent===text).click();
  let today='2099-12-26';w.NewsletterWorkflows.chapterToday=()=>today;
  const send=date=>{d.getElementById('s-send-date').value=date;w.render();};
  w.render();assert.equal(d.getElementById('starter-notice').hidden,false);assert.equal(box.hidden,true,'waits while the sample issue asks for Auto-fill');
  const own=w.collectState();Object.assign(own,{showFeatured:false,showAnnounce:false,events:[{id:1,title:'CAD night',date:'JAN 20',dateISO:'2100-01-20',time:'6:00 PM',location:'Scott Lab',description:'Learn CAD.',eventType:'workshop'}]});w.applyState(own);
  assert.equal(box.hidden,false);assert.match(box.textContent,/Winter artwork fits this time of year\./);assert.equal(theme(),'','nothing changes by itself');assert.match(d.getElementById('season-prompt-art').src,/winter-light-end/);
  send('2100-02-20');assert.match(box.textContent,/Engineers Week artwork fits an issue going out February 20\./);
  send('2099-10-20');assert.match(box.textContent,/Winter artwork fits this time of year/,'a past send date uses today');
  press('Use Winter');assert.equal(theme(),'winter');assert.equal(box.hidden,true);assert.match(w.generateHTML(),/winter-light-top/);
  w.undoDraftChange();assert.equal(theme(),'');assert.equal(box.hidden,false);
  press('Not this time');assert.equal(box.hidden,true);assert.equal(theme(),'');w.render();assert.equal(box.hidden,true);assert.equal(w.localStorage.getItem('asme_nl_season_skip'),'winter|2099-10-20');
  send('2100-01-10');assert.equal(box.hidden,false,'the next issue asks again');
  w.setEmailTheme('spring');assert.equal(box.hidden,true,'a chosen theme is respected');w.setEmailTheme('');assert.equal(box.hidden,true,'choosing Standard is an answer too');
  today='2099-07-01';send('');assert.equal(box.hidden,true,'summer has no theme');
 }finally{w.close();}
});

test('drafts created from the semester plan start with the standard theme',async()=>{
 const {w,d}=await planned();try{
  w.setEmailTheme('halloween');act(d,'create-all');
  assert.ok(library(w).length>0);assert.ok(library(w).every(r=>r.state.fields['s-email-theme']===''));
 }finally{w.close();}
});
