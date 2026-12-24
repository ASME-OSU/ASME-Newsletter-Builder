import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {loadBuilderHTML} from './load-builder.mjs';
const tick=()=>new Promise(r=>setTimeout(r,20)),html=loadBuilderHTML();
const timed=(id,title,start,extra)=>({id:id+'::'+start,title,start,end:new Date(Date.parse(start)+36e5).toISOString(),location:'Scott Laboratory E141',description:'Bring a friend and meet other mechanical engineers.',...extra});
const allDay=(id,title,date)=>({id:id+'::'+date,title,start:date+'T00:00:00.000Z',end:date+'T23:00:00.000Z',allDay:true,description:'',location:''});
// Spring 2099 mirrors the chapter calendar: Monday Jan 12 start, last classes Apr 27.
const events=()=>[
 allDay('begin','Semester and first-session classes begin','2099-01-12'),allDay('break','Spring Break','2099-03-16'),
 allDay('end','Last day of regularly scheduled semester and second-session classes','2099-04-27'),
 timed('skate','ASME ice skating event','2099-01-21T22:30:00.000Z',{description:'Ice Skating'}),
 timed('cocoa','ASME hot chocolate event','2099-02-04T22:30:00.000Z'),
 timed('poker','ASME poker night','2099-02-18T22:30:00.000Z',{location:''}),
 timed('pups','ASME Pups n\' Study','2099-03-04T22:30:00.000Z'),
 timed('gb','ASME GB','2099-04-01T21:30:00.000Z'),
 timed('derby','ASME Racecar Derby','2099-04-15T21:30:00.000Z'),
 timed('tables','ASME Study Tables','2099-04-22T21:30:00.000Z',{description:'RSVP: https://example.com/tables\nWork through finals problems with free pizza.'})];
const feed=list=>({timeZone:'America/New_York',sourceUrl:'https://calendar.google.com/calendar/embed?src=x',windowStart:'2098-12-01T00:00:00Z',windowEnd:'2100-08-01T00:00:00Z',events:list});
async function setup(storage){
 const downloads=[],state={feed:feed(events()),confirm:true,confirms:[]};
 const dom=new JSDOM(html,{url:'https://isolated.invalid/',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
  w.matchMedia=()=>({matches:false,addEventListener(){}});w.HTMLElement.prototype.scrollIntoView=function(){};
  w.fetch=async()=>({ok:true,json:async()=>JSON.parse(JSON.stringify(state.feed))});w.confirm=text=>{state.confirms.push(text);return state.confirm;};w.alert=()=>{};
  if(storage)Object.entries(storage).forEach(([k,v])=>w.localStorage.setItem(k,v));
 }});
 const w=dom.window;await new Promise(r=>w.addEventListener('load',r,{once:true}));await tick();
 w.downloadJson=(data,name)=>downloads.push({data:JSON.parse(JSON.stringify(data)),name});
 w.NewsletterWorkflows.chapterToday=()=>'2099-01-05';
 return{w,d:w.document,downloads,state};
}
const act=(d,action,date)=>{const button=[...d.querySelectorAll(`[data-plan-action="${action}"]`)].find(b=>!date||(b.getAttribute('aria-label')||b.closest('.plan-changes').getAttribute('aria-label')).includes(date+' issue'));assert.ok(button,action+' '+(date||''));button.click();};
const submit=(w,form)=>form.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
const plan=w=>w.readSemesterPlan(),issueOn=(w,date)=>plan(w).issues.find(i=>i.send===date);
const row=(d,date)=>[...d.querySelectorAll('.plan-issue')].find(li=>li.querySelector('.plan-date').textContent.endsWith(date));
const library=w=>w.issueLibrary().records();
async function planned(){const env=await setup();await env.w.openSemesterPlan();submit(env.w,env.d.getElementById('semester-setup'));return env;}
async function drafted(){const env=await planned();act(env.d,'create-all');return env;}
async function changeFeed(env,change){env.state.feed.events=change(env.state.feed.events);await env.w.loadCalendarEvents(true);env.w.renderSemesterPlan();}
const edit=(w,id,value)=>{w.document.getElementById(id).value=value;w.render();w.flushDraftSave();};

export {tick,setup,act,submit,plan,issueOn,row,library,planned,drafted,changeFeed,edit,timed};
