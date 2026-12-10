import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
import {JSDOM} from 'jsdom';
import {loadBuilderHTML} from './helpers/load-builder.mjs';

const dir=new URL('../integrations/apps-script/',import.meta.url);
const engineBox=vm.createContext({});
vm.runInContext(fs.readFileSync(new URL('NewsletterTeamEngine.gs.example',dir),'utf8'),engineBox);
const Engine=engineBox.NewsletterTeamEngine;
const plain=value=>JSON.parse(JSON.stringify(value));

const CONFIG=Engine.validateConfig({schema:1,officers:['pres@osu.edu','comms@osu.edu','member@osu.edu'],approvers:['pres@osu.edu','comms@osu.edu'],requireSecondPerson:true,folderId:'F'.repeat(28),journalId:'J'.repeat(44),brevo:{senderName:'ASME at Ohio State',senderEmail:'asme@osu.edu',testEmail:'asme.inbox@osu.edu',listIds:[7]}});
const ctx=actor=>({actor,config:CONFIG});
let counter=0;const rid=()=>'req-'+String(++counter).padStart(12,'0');

function fakeIO(){
 const io={records:[],files:{},head:'',calls:[],brevoReply:null,
  lock:fn=>fn(),now:()=>new Date(Date.UTC(2099,0,1,0,0,io.records.length)).toISOString(),uuid:()=>'draft-'+crypto.randomUUID(),
  digest:text=>crypto.createHash('sha256').update(text,'utf8').digest('hex'),
  readRecords:()=>io.records.map(r=>JSON.parse(JSON.stringify(r))),appendRecord:r=>io.records.push(JSON.parse(JSON.stringify(r))),
  readHead:()=>io.head,writeHead:c=>{io.head=c;},
  saveFile:(name,text)=>{const id='file'+Object.keys(io.files).length;io.files[id]={name,text};return id;},readFile:id=>io.files[id].text,
  brevo:(method,path,body)=>{io.calls.push({method,path,body});return io.brevoReply(method,path,body);}};
 return io;
}

async function builder(){
 const dom=new JSDOM(loadBuilderHTML(),{url:'https://isolated.invalid/',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
  w.matchMedia=()=>({matches:false,addEventListener(){}});w.HTMLElement.prototype.scrollIntoView=function(){};
  w.fetch=async()=>({ok:true,json:async()=>({events:[]})});w.confirm=()=>true;w.alert=()=>{};
 }});
 await new Promise(r=>dom.window.addEventListener('load',r,{once:true}));await new Promise(r=>setTimeout(r,20));return{w:dom.window,d:dom.window.document};
}
async function teamDraftText(subject='ASME this week'){
 const {w,d}=await builder();try{
  let saved=null;w.downloadJson=(data,name)=>{saved={text:JSON.stringify(data,null,2),name};};
  d.getElementById('s-subject').value=subject;d.getElementById('s-preheader').value='Industry Night Thursday.';w.render();
  w.exportTeamDraft();return saved;
 }finally{w.close();}
}

test('configuration requires officers, approvers among them, private IDs and a Brevo list',()=>{
 assert.throws(()=>Engine.validateConfig({schema:1,officers:['a@osu.edu'],approvers:['b@osu.edu'],folderId:'F'.repeat(28),journalId:'J'.repeat(44)}),/approver must also be a configured officer/);
 assert.throws(()=>Engine.validateConfig({schema:1,officers:['a@osu.edu'],folderId:'short',journalId:'J'.repeat(44)}),/folderId/);
 assert.throws(()=>Engine.validateConfig({schema:1,officers:['a@osu.edu'],folderId:'F'.repeat(28),journalId:'J'.repeat(44),brevo:{senderEmail:'asme@osu.edu',listIds:['x']}}),/list ID/);
 assert.throws(()=>Engine.validateConfig({schema:1,officers:['a@osu.edu'],folderId:'F'.repeat(28),journalId:'J'.repeat(44),brevo:{senderEmail:'asme@osu.edu',listIds:[7]}}),/testEmail/);
 assert.equal(CONFIG.requireSecondPerson,true);
 assert.equal(Engine.validateConfig({schema:1,folderId:'F'.repeat(28),journalId:'J'.repeat(44)}).requireSecondPerson,false,'second-person approval is off unless asked for');
 assert.throws(()=>Engine.validateConfig({schema:1,approvers:['a@osu.edu'],folderId:'F'.repeat(28),journalId:'J'.repeat(44)}),/approvers list needs an officers list/);
});

test('the builder’s team draft is accepted as-is, and still imports back into the builder',async()=>{
 const saved=await teamDraftText();
 assert.match(saved.name,/asme-this-week\.team\.json$/);
 const parsed=Engine.parseUpload(saved.text);
 assert.match(parsed.html,/<\/html>\s*$/,'the whole email is included, not a truncated copy');
 assert.equal(parsed.subject,'ASME this week');assert.match(parsed.html,/^<!doctype html>/i);
 const {w}=await builder();try{
  const state=w.Core.readDraftDocument(saved.text);
  assert.equal(state.fields['s-subject'],'ASME this week');
 }finally{w.close();}
});

test('uploads that are not exactly a builder team draft are refused',async()=>{
 const doc=JSON.parse((await teamDraftText()).text);
 const variant=change=>{const copy=structuredClone(doc);change(copy);return JSON.stringify(copy);};
 assert.throws(()=>Engine.parseUpload(variant(d=>{delete d.email;})),/no email/);
 assert.throws(()=>Engine.parseUpload(variant(d=>{d.email.html=d.email.html.replace('</body>','<script>alert(1)</script></body>');})),/scripts or active content/);
 assert.throws(()=>Engine.parseUpload(variant(d=>{d.email.html=d.email.html.replace('<body','<body onload="x()"');})),/active content/);
 assert.throws(()=>Engine.parseUpload(variant(d=>{d.email.subject='Something else';})),/does not match/);
 assert.throws(()=>Engine.parseUpload(variant(d=>{d.version=6;})),/newer builder/);
 assert.throws(()=>Engine.parseUpload(variant(d=>{d.owner='me';})),/unexpected field: owner/);
 assert.throws(()=>Engine.parseUpload('{'),/not valid JSON/);
});

test('with no officer list, folder sharing is the only gate: any signed-in account can upload, approve its own draft and use Brevo',async()=>{
 const open=Engine.validateConfig({schema:1,folderId:'F'.repeat(28),journalId:'J'.repeat(44),brevo:{senderEmail:'asme@osu.edu',testEmail:'asme@osu.edu',listIds:[9]}});
 assert.equal(open.officers.length,0);assert.equal(open.requireSecondPerson,false);
 const io=fakeIO(),text=(await teamDraftText()).text,c=actor=>({actor,config:open});
 assert.throws(()=>Engine.list(c(''),io),e=>e.code==='forbidden'&&/Sign in/.test(e.message));
 const id=Engine.upload(c('any.officer@gmail.com'),io,{requestId:rid(),draftId:null,baseRevision:0,text}).draft.draftId;
 Engine.setStatus(c('any.officer@gmail.com'),io,{requestId:rid(),draftId:id,baseRevision:1,status:'review'});
 const approved=Engine.setStatus(c('any.officer@gmail.com'),io,{requestId:rid(),draftId:id,baseRevision:2,status:'approved'}).draft;
 assert.equal(approved.status,'approved','the uploader may approve their own draft');
 io.brevoReply=(method,path)=>path==='/emailCampaigns'?{status:201,json:{id:41}}:{status:204,json:null};
 const made=Engine.createCampaign(c('someone.else@gmail.com'),io,{requestId:rid(),draftId:id,baseRevision:approved.revision});
 assert.equal(made.draft.campaignId,41);
 assert.equal(Engine.sendTest(c('any.officer@gmail.com'),io,{draftId:id}).sentTo,'asme@osu.edu');
 const wrapper=fs.readFileSync(new URL('NewsletterTeam.gs.example',dir),'utf8');
 assert.match(wrapper,/config\.officers\.length && config\.officers\.indexOf\(active\) < 0/,'the wrapper only checks a list when one is configured');
 assert.match(wrapper,/share the Newsletter Team folder and journal with you as Editor/,'Google’s refusal is explained');
});

test('an officer list, when configured, still limits the page',async()=>{
 const io=fakeIO(),text=(await teamDraftText()).text;
 assert.throws(()=>Engine.list(ctx('stranger@osu.edu'),io),e=>e.code==='forbidden');
 assert.throws(()=>Engine.upload(ctx('stranger@osu.edu'),io,{requestId:rid(),draftId:null,baseRevision:0,text}),e=>e.code==='forbidden');
 assert.equal(io.records.length,0);
});

test('uploads are idempotent per request ID and revisions are server-controlled with conflicts',async()=>{
 const io=fakeIO(),text=(await teamDraftText()).text,first=rid();
 const made=Engine.upload(ctx('comms@osu.edu'),io,{requestId:first,draftId:null,baseRevision:0,text});
 assert.equal(made.draft.revision,1);assert.equal(made.draft.status,'draft');assert.equal(Object.keys(io.files).length,2,'draft JSON and email HTML are stored');
 const again=Engine.upload(ctx('comms@osu.edu'),io,{requestId:first,draftId:null,baseRevision:0,text});
 assert.equal(again.repeated,true);assert.equal(io.records.length,1,'a repeated request does not write twice');
 assert.throws(()=>Engine.upload(ctx('pres@osu.edu'),io,{requestId:first,draftId:null,baseRevision:0,text}),/different action/);
 const id=made.draft.draftId;
 Engine.setStatus(ctx('comms@osu.edu'),io,{requestId:rid(),draftId:id,baseRevision:1,status:'review'});
 assert.throws(()=>Engine.upload(ctx('pres@osu.edu'),io,{requestId:rid(),draftId:id,baseRevision:1,text}),e=>e.code==='conflict'&&e.current.revision===2);
 assert.equal(io.records.length,2,'a conflict writes nothing');
});

test('approval needs review first, an approver, and someone other than the uploader; new content clears it',async()=>{
 const io=fakeIO(),text=(await teamDraftText()).text;
 const id=Engine.upload(ctx('comms@osu.edu'),io,{requestId:rid(),draftId:null,baseRevision:0,text}).draft.draftId;
 assert.throws(()=>Engine.setStatus(ctx('pres@osu.edu'),io,{requestId:rid(),draftId:id,baseRevision:1,status:'approved'}),/Ready for review before approving/);
 Engine.setStatus(ctx('comms@osu.edu'),io,{requestId:rid(),draftId:id,baseRevision:1,status:'review'});
 assert.throws(()=>Engine.setStatus(ctx('comms@osu.edu'),io,{requestId:rid(),draftId:id,baseRevision:2,status:'approved'}),/Someone other than the person who uploaded/);
 assert.throws(()=>Engine.setStatus(ctx('member@osu.edu'),io,{requestId:rid(),draftId:id,baseRevision:2,status:'approved'}),/not an approver/);
 const approved=Engine.setStatus(ctx('pres@osu.edu'),io,{requestId:rid(),draftId:id,baseRevision:2,status:'approved'}).draft;
 assert.equal(approved.approvedBy,'pres@osu.edu');assert.equal(approved.statusLabel,'Approved');
 assert.equal(Engine.archive(ctx('member@osu.edu'),io).length,1);
 const download=Engine.download(ctx('member@osu.edu'),io,{draftId:id});
 assert.match(download.name,/ASME this week — r1 Approved\.json$/);
 const revised=Engine.upload(ctx('pres@osu.edu'),io,{requestId:rid(),draftId:id,baseRevision:3,text}).draft;
 assert.equal(revised.status,'draft');assert.equal(revised.approvedBy,'');
 assert.equal(Engine.archive(ctx('member@osu.edu'),io).length,0);
});

test('journal rows edited or removed outside the page pause every write',async()=>{
 const io=fakeIO(),text=(await teamDraftText()).text;
 const id=Engine.upload(ctx('comms@osu.edu'),io,{requestId:rid(),draftId:null,baseRevision:0,text}).draft.draftId;
 Engine.setStatus(ctx('comms@osu.edu'),io,{requestId:rid(),draftId:id,baseRevision:1,status:'review'});
 const edited=fakeIO();Object.assign(edited,{records:structuredClone(io.records),head:io.head,files:io.files});
 edited.records[0].editor='pres@osu.edu';
 assert.throws(()=>Engine.list(ctx('comms@osu.edu'),edited),e=>e.code==='journal'&&/row 2/.test(e.message));
 const truncated=fakeIO();Object.assign(truncated,{records:structuredClone(io.records).slice(0,1),head:io.head,files:io.files});
 assert.throws(()=>Engine.list(ctx('comms@osu.edu'),truncated),e=>e.code==='journal'&&/missing/.test(e.message));
});

test('issue names can never become spreadsheet formulas',async()=>{
 const parsed=Engine.parseUpload((await teamDraftText('=HYPERLINK("https://evil.example","Click")')).text);
 assert.equal(parsed.issueName[0],"'");
 assert.equal(Engine.cell('+1 555'),"'+1 555");assert.equal(Engine.cell('Normal\u0007 title'),'Normal title');
});

async function approvedDraft(io){
 const text=(await teamDraftText()).text;
 const id=Engine.upload(ctx('comms@osu.edu'),io,{requestId:rid(),draftId:null,baseRevision:0,text}).draft.draftId;
 Engine.setStatus(ctx('comms@osu.edu'),io,{requestId:rid(),draftId:id,baseRevision:1,status:'review'});
 return Engine.setStatus(ctx('pres@osu.edu'),io,{requestId:rid(),draftId:id,baseRevision:2,status:'approved'}).draft;
}

test('Brevo gets a draft campaign only for approved drafts, and nothing is ever sent to the list',async()=>{
 const io=fakeIO();io.brevoReply=()=>({status:201,json:{id:4242}});
 const text=(await teamDraftText()).text;
 const draftOnly=Engine.upload(ctx('comms@osu.edu'),io,{requestId:rid(),draftId:null,baseRevision:0,text}).draft;
 assert.throws(()=>Engine.createCampaign(ctx('pres@osu.edu'),io,{requestId:rid(),draftId:draftOnly.draftId,baseRevision:1}),/Only an approved draft/);
 const draft=await approvedDraft(io);
 assert.throws(()=>Engine.createCampaign(ctx('member@osu.edu'),io,{requestId:rid(),draftId:draft.draftId,baseRevision:draft.revision}),/Only approvers/);
 const request=rid(),made=Engine.createCampaign(ctx('pres@osu.edu'),io,{requestId:request,draftId:draft.draftId,baseRevision:draft.revision});
 assert.equal(made.campaignId,4242);assert.equal(made.draft.campaignCurrent,true);
 const call=io.calls.at(-1);
 assert.equal(call.path,'/emailCampaigns');assert.equal(call.body.subject,'ASME this week');assert.equal(call.body.previewText,'Industry Night Thursday.');
 assert.equal(plain(call.body.recipients.listIds).join(),'7');assert.equal(call.body.tag,undefined,'no campaign tag: Brevo free plans refuse it');assert.equal(call.body.scheduledAt,undefined,'never scheduled');
 assert.match(call.body.htmlContent,/^<!doctype html>/i);
 const repeat=Engine.createCampaign(ctx('pres@osu.edu'),io,{requestId:request,draftId:draft.draftId,baseRevision:draft.revision});
 assert.equal(repeat.repeated,true);assert.equal(io.calls.length,1,'a repeated request does not create a second campaign');
 io.brevoReply=()=>({status:204,json:null});
 assert.equal(Engine.sendTest(ctx('comms@osu.edu'),io,{draftId:draft.draftId}).sentTo,'asme.inbox@osu.edu');
 assert.equal(plain(io.calls.at(-1).body.emailTo).join(),'asme.inbox@osu.edu','tests go only to the chapter inbox, whoever presses the button');
 assert.ok(io.calls.every(c=>!/sendNow|schedule/i.test(c.path)));
});

test('an unknown Brevo outcome blocks retries until it is reconciled or confirmed absent',async()=>{
 const io=fakeIO(),draft=await approvedDraft(io),request=rid();
 io.brevoReply=()=>{throw new Error('timeout');};
 assert.throws(()=>Engine.createCampaign(ctx('pres@osu.edu'),io,{requestId:request,draftId:draft.draftId,baseRevision:draft.revision}),e=>e.code==='pending');
 const pending=Engine.list(ctx('pres@osu.edu'),io)[0];assert.equal(pending.pending,true);
 assert.throws(()=>Engine.createCampaign(ctx('pres@osu.edu'),io,{requestId:rid(),draftId:draft.draftId,baseRevision:pending.revision}),/unknown outcome/);
 const name=io.records.find(r=>r.op==='campaign-pending').name;
 io.brevoReply=(method)=>method==='get'?{status:200,json:{campaigns:[{id:99,name}]}}:{status:201,json:{id:1}};
 const found=Engine.createCampaign(ctx('pres@osu.edu'),io,{requestId:request,draftId:draft.draftId,baseRevision:pending.revision});
 assert.equal(found.reconciled,true);assert.equal(found.campaignId,99);assert.equal(found.draft.pending,false);
 assert.equal(io.calls.filter(c=>c.method==='post').length,1,'reconciling never posts a second campaign');
});

test('a pending request can be closed only when Brevo has no matching campaign',async()=>{
 const io=fakeIO(),draft=await approvedDraft(io);
 io.brevoReply=()=>({status:502,json:null});
 assert.throws(()=>Engine.createCampaign(ctx('pres@osu.edu'),io,{requestId:rid(),draftId:draft.draftId,baseRevision:draft.revision}),e=>e.code==='pending');
 const pending=Engine.list(ctx('pres@osu.edu'),io)[0];
 io.brevoReply=()=>({status:200,json:{campaigns:[]}});
 assert.throws(()=>Engine.abandonPending(ctx('pres@osu.edu'),io,{requestId:rid(),draftId:draft.draftId,baseRevision:pending.revision}),/Confirm in Brevo/);
 const closed=Engine.abandonPending(ctx('pres@osu.edu'),io,{requestId:rid(),draftId:draft.draftId,baseRevision:pending.revision,confirmedAbsent:true});
 assert.equal(closed.draft.pending,false);
 io.brevoReply=()=>({status:400,json:{message:'Sender not verified'}});
 assert.throws(()=>Engine.createCampaign(ctx('pres@osu.edu'),io,{requestId:rid(),draftId:draft.draftId,baseRevision:closed.draft.revision}),/rejected the campaign \(HTTP 400\): Sender not verified/);
 assert.equal(Engine.list(ctx('pres@osu.edu'),io)[0].pending,false,'a definite rejection does not leave an unknown outcome');
 io.brevoReply=()=>({status:201,json:{id:77}});
 const after=Engine.list(ctx('pres@osu.edu'),io)[0];
 assert.equal(Engine.createCampaign(ctx('pres@osu.edu'),io,{requestId:rid(),draftId:draft.draftId,baseRevision:after.revision}).campaignId,77,'a new attempt works after Brevo refused one');
});

test('Apps Script files compile and the manifest runs as the signed-in officer and requires Google sign-in',()=>{
 for(const file of ['NewsletterTeamEngine.gs.example','NewsletterTeam.gs.example'])new vm.Script(fs.readFileSync(new URL(file,dir),'utf8'),{filename:file});
 const manifest=JSON.parse(fs.readFileSync(new URL('NewsletterTeam.appsscript.json.example',dir),'utf8'));
 assert.equal(manifest.webapp.executeAs,'USER_ACCESSING');assert.equal(manifest.webapp.access,'ANYONE','signed-in Google accounts only; ANYONE_ANONYMOUS would drop sign-in');
 const page=fs.readFileSync(new URL('NewsletterTeamPage.html.example',dir),'utf8');
 assert.doesNotMatch(page,/innerHTML/,'officer-supplied text is only ever set as text');
 assert.match(page,/requestIdFor/);
});

test('the builder shows Team review only for a valid Apps Script page address',async()=>{
 const {w,d}=await builder();try{
  const C=w.Core;
  assert.equal(C.teamPageUrl('https://script.google.com/a/macros/osu.edu/s/AKfycbx_example_deployment_id_123/exec?view=archive'),'https://script.google.com/a/macros/osu.edu/s/AKfycbx_example_deployment_id_123/exec');
  assert.equal(C.teamPageUrl('https://script.google.com/macros/s/AKfycbx_example_deployment_id_123/exec'),'https://script.google.com/macros/s/AKfycbx_example_deployment_id_123/exec');
  for(const bad of ['http://script.google.com/macros/s/AKfycbx_example_deployment_id_123/exec','https://evil.example/macros/s/AKfycbx_example_deployment_id_123/exec','https://script.google.com/macros/s/short/exec','javascript:alert(1)'])assert.equal(C.teamPageUrl(bad),'',bad);
  w.switchStep('send');
  const chapterPage='https://script.google.com/macros/s/AKfycbyYSrjDU6HjmI-w0oiO7zeDmYNFlDL7EQnjEzL7g-MYNqIVOe6PyRn7LDtBXteFUCr4/exec';
  assert.equal(d.getElementById('s-team-url').value,chapterPage,'the chapter page is the default');
  assert.equal(d.getElementById('team-review-card').hidden,false);
  const old=w.collectState();old.fields['s-team-url']='';w.applyState(old);
  assert.equal(d.getElementById('s-team-url').value,chapterPage,'a draft saved without an address keeps the default');
  d.getElementById('s-team-url').value='';w.saveOrganizationDefaults();w.applyState(old);
  assert.equal(d.getElementById('s-team-url').value,'','an officer who clears it and saves defaults keeps it off');w.render();
  assert.equal(d.getElementById('team-review-card').hidden,true);
  d.getElementById('s-team-url').value='https://example.com/team';w.render();
  assert.equal(d.getElementById('team-review-card').hidden,true);
  assert.ok(w.getReadinessChecks().some(c=>!c.ok&&/Team drafts page address/.test(c.label)));
  d.getElementById('s-team-url').value='https://script.google.com/a/macros/osu.edu/s/AKfycbx_example_deployment_id_123/exec';w.render();
  assert.equal(d.getElementById('team-review-card').hidden,false);
  assert.equal(d.getElementById('team-page-link').getAttribute('href'),'https://script.google.com/a/macros/osu.edu/s/AKfycbx_example_deployment_id_123/exec');
  assert.equal(d.getElementById('team-page-link').rel,'noopener');
  let saved=null;w.downloadJson=(data)=>{saved=data;};
  d.getElementById('s-subject').value='';w.render();w.exportTeamDraft();
  assert.equal(saved,null);assert.match(d.getElementById('team-status').textContent,/Add a subject/);
  assert.ok(w.ORG_DEFAULT_FIELD_IDS.includes('s-team-url'),'saved once with organization defaults');
 }finally{w.close();}
});
