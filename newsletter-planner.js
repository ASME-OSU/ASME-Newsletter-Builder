/* Semester planning rules: issue dates, which events each issue covers, drafts and calendar changes.
   Pure functions only; the dialog lives in newsletter-semester.js. */
(function(global){
  'use strict';
  var Core=global.NewsletterCore,W=global.NewsletterWorkflows;
  var STORAGE_KEY='asme_nl_semester_plan',KIND='asme-newsletter-semester',VERSION=1,MAX_ISSUES=40,INTERVALS=[7,14,21,28],sequence=0;
  var FIELDS=['title','date','time','location','description','linkUrl'];

  function copy(value){return JSON.parse(JSON.stringify(value));}
  function uid(prefix){sequence++;return prefix+'-'+(global.crypto&&typeof global.crypto.randomUUID==='function'?global.crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2))+'-'+sequence;}
  function bySend(a,b){return a.send<b.send?-1:a.send>b.send?1:0;}
  function semesterName(date){var month=Number(date.slice(5,7));return(month<=5?'Spring ':month<=7?'Summer ':'Autumn ')+date.slice(0,4);}
  function requireDate(value,message){var date=W.day(value);if(!date)throw Error(message||'Choose a valid date.');return date;}

  // Start and finish with classes when the calendar has those dates; otherwise plan about a semester from today.
  function suggestDates(sources,today){
    function dates(pattern){return sources.filter(function(e){return pattern.test(e.title);}).map(W.sourceDay).filter(function(d){return d>=today;}).sort();}
    var begins=dates(/\bsemester\b.*\bclasses begin\b/i),ends=dates(/\blast day of\b.*\bsemester\b.*\bclasses\b/i);
    var midSemester=ends[0]&&(!begins[0]||ends[0]<begins[0])&&W.daysBetween(today,ends[0])>=14;
    var first=midSemester?today:begins[0]||today,last=ends.find(function(d){return d>first;});
    return{first:first,last:last&&W.daysBetween(first,last)<=200?last:W.addDays(first,105)};
  }
  function newIssue(send){return{id:uid('issue'),send:send,skipped:false,libraryId:'',copied:null,suggested:null,sources:{},ignored:[]};}
  function createPlan(options){
    var first=requireDate(options.first,'Choose the first send date.'),last=requireDate(options.last,'Choose the last send date.'),every=Number(options.every);
    if(INTERVALS.indexOf(every)<0)throw Error('Choose how often the newsletter goes out.');
    if(last<first)throw Error('The last send date must be on or after the first.');
    if(W.daysBetween(first,last)/every>=MAX_ISSUES)throw Error('That range is too long for one plan. Choose an earlier last date.');
    var issues=[];for(var date=first;date<=last;date=W.addDays(date,every))issues.push(newIssue(date));
    return{version:VERSION,id:uid('plan'),name:String(options.name||'').trim().slice(0,80)||semesterName(first),every:every,issues:issues};
  }

  // Each issue covers the days until the next one that is not skipped, so skipping never drops an event.
  function windows(plan){
    var active=plan.issues.filter(function(issue){return !issue.skipped;}),result={};
    active.forEach(function(issue,index){var next=active[index+1];result[issue.id]={from:issue.send,through:next?W.addDays(next.send,-1):W.addDays(plan.issues[plan.issues.length-1].send,plan.every-1)};});
    return result;
  }
  function findIssue(plan,id){var issue=plan.issues.find(function(item){return item.id===id;});if(!issue)throw Error('That issue is no longer in the plan.');return issue;}
  function freeDate(plan,value,id){
    var date=requireDate(value,'Choose a send date.');
    if(plan.issues.some(function(item){return item.id!==id&&item.send===date;}))throw Error('Another issue already uses that date.');
    return date;
  }
  function moveIssue(plan,id,value){var next=copy(plan),issue=findIssue(next,id);issue.send=freeDate(next,value,id);next.issues.sort(bySend);return next;}
  function addIssue(plan,value){
    if(plan.issues.length>=MAX_ISSUES)throw Error('A plan holds up to '+MAX_ISSUES+' issues.');
    var next=copy(plan);next.issues.push(newIssue(freeDate(next,value)));next.issues.sort(bySend);return next;
  }
  function setSkipped(plan,id,skipped){
    var next=copy(plan);findIssue(next,id).skipped=Boolean(skipped);
    if(!next.issues.some(function(issue){return !issue.skipped;}))throw Error('Keep at least one issue in the plan.');
    return next;
  }
  function nextActive(plan,id){var index=plan.issues.findIndex(function(issue){return issue.id===id;});return plan.issues.slice(index+1).find(function(issue){return !issue.skipped;})||null;}
  function combineWithNext(plan,id){var next=nextActive(plan,id);if(!next)throw Error('There is no later issue to combine.');return setSkipped(plan,next.id,true);}

  function chapterEvents(sources,range,zone){return W.windowEvents(sources,range.from,zone,range.through).filter(function(e){return Core.eventCategory(e)==='chapter';});}
  // Chapter events up to the end of the plan that no issue would announce.
  function uncovered(plan,sources,zone,today){
    var ranges=windows(plan),list=Object.keys(ranges).map(function(id){return ranges[id];}),end=list.reduce(function(latest,range){return range.through>latest?range.through:latest;},'');
    var covered=new Set();list.forEach(function(range){chapterEvents(sources,range,zone).forEach(function(e){covered.add(e.id);});});
    return sources.filter(function(e){var date=W.sourceDay(e);return Core.eventCategory(e)==='chapter'&&date>=today&&date<=end&&!covered.has(e.id);}).sort(function(a,b){return Date.parse(a.start)-Date.parse(b.start);});
  }
  function eventGaps(source){
    var gaps=[];
    if(global.NewsletterReadiness.thin(source.title,source.description))gaps.push(Core.usefulDescription(source.title,source.description)?'fuller description':'description');
    if(!String(source.location||'').trim())gaps.push('location');
    return gaps;
  }

  function sourceKey(source){return source.recurring?source.id:Core.calendarEventSourceKey(source);}
  function eventKey(event,source){return source?sourceKey(source):Core.calendarEventSourceKey(event.sourceEventId);}
  // A one-off event keeps its calendar ID however far it moves. Repeating events only match the same occurrence.
  function matchSource(event,sources){
    var exact=sources.find(function(source){return source.id===event.sourceEventId;});if(exact)return exact;
    var key=Core.calendarEventSourceKey(event.sourceEventId),same=sources.filter(function(source){return Core.calendarEventSourceKey(source)===key;});
    return same.length===1&&!same[0].recurring?same[0]:null;
  }
  function toEvent(source,id,context){return Core.calendarEventToNewsletter(Object.assign({},source,{url:source.url||context.calendarUrl||''}),id,context.zone);}
  function snapshot(event){return FIELDS.reduce(function(result,field){result[field]=String(event[field]||'');return result;},{dateISO:event.dateISO||''});}

  function suggest(plan,range,sources,featured){
    var result=W.issueSuggestions(sources,range.from,featured,range.through),name=plan.every===7?'Weekly Newsletter':plan.every===14?'Biweekly Newsletter':'Newsletter';
    return{subject:result.subject,preheader:result.preheader,issueBar:result.issueBar.replace(/^Biweekly Newsletter/,name)};
  }
  function setDates(fields,range){fields['s-send-date']=range.from;fields['s-issue-from']=range.from;fields['s-issue-through']=range.through;}
  function feature(state,event){var featured=Core.featuredFieldsFromEvent(event);Object.assign(state.fields,featured.fields);state.showFeatured=true;state.showFeatImg=featured.showFeatImg;state.showFeatButton=featured.showFeatButton;state.featuredPractice=featured.practice;}

  // Branding, design, section order and quick links come from the base draft. Everything issue-specific starts clean.
  function buildDraft(plan,issue,base,sources,context){
    var range=windows(plan)[issue.id];if(!range)throw Error('Restore this issue before creating its draft.');
    var state=W.nextIssue(base,{send:range.from,from:range.from,through:range.through}),chosen=chapterEvents(sources,range,context.zone),next=copy(issue);
    state.events=chosen.map(function(source,index){return toEvent(source,100+index,context);});
    state.sections=state.sections.filter(function(section){return Core.BUILT_IN_SECTIONS.indexOf(section.id)>=0;});state.blocks={};
    var lead=W.pickFeatured(chosen);if(lead)feature(state,state.events[chosen.indexOf(lead)]);
    next.suggested=suggest(plan,range,chosen,lead);next.sources={};next.ignored=[];next.copied=null;
    chosen.forEach(function(source,index){next.sources[sourceKey(source)]=snapshot(state.events[index]);});
    state.fields['s-subject']=next.suggested.subject;state.fields['s-preheader']=next.suggested.preheader;state.fields['issue-bar-text']=next.suggested.issueBar;
    state.fields['s-plan-issue']=issue.id;
    return{state:Core.sanitizeState(state),issue:next};
  }

  // Compare a draft with the calendar and the plan. Each choice has a stable key so a declined change is not offered again.
  function draftChanges(plan,issue,state,sources,context){
    var range=windows(plan)[issue.id],changes=[];if(!range)return changes;
    function add(change){if(issue.ignored.indexOf(change.key)<0)changes.push(change);}
    var fields=state.fields||{};
    if(fields['s-send-date']!==range.from||fields['s-issue-from']!==range.from||fields['s-issue-through']!==range.through)add({kind:'dates',key:'dates:'+range.from+':'+range.through,checked:true,range:range});
    var inWindow=chapterEvents(sources,range,context.zone),overlapping=new Set(W.windowEvents(sources,range.from,context.zone,range.through).map(function(e){return e.id;})),present=new Set();
    state.events.forEach(function(event){
      if(!event.sourceEventId)return;
      var source=matchSource(event,sources),key=eventKey(event,source);present.add(key);
      if(!source){
        var start=Date.parse(event.sourceStart),known=start>=Date.parse(context.windowStart)&&start<Date.parse(context.windowEnd);
        if(known)add({kind:'remove',key:'gone:'+event.sourceEventId,checked:true,eventId:event.id,title:event.title,reason:'gone'});
        return;
      }
      if(!overlapping.has(source.id)){add({kind:'remove',key:'moved:'+key+':'+source.start+':'+range.from+':'+range.through,checked:true,eventId:event.id,title:event.title,reason:'moved',day:W.sourceDay(source),sourceKey:key});return;}
      var latest=toEvent(source,event.id,context),next=snapshot(latest),before=issue.sources[key]||null;
      FIELDS.forEach(function(field){
        var current=String(event[field]||''),dateMoved=field==='date'&&event.dateISO!==next.dateISO;
        if(current===next[field]&&!dateMoved)return;
        // Wording that only officers changed is not a calendar change.
        if(before&&before[field]===next[field]&&(field!=='date'||before.dateISO===next.dateISO))return;
        if(!before&&event.sourceFingerprint&&event.sourceFingerprint===latest.sourceFingerprint)return;
        add({kind:'field',key:'field:'+key+':'+field+':'+W.fingerprint(next[field]+next.dateISO),checked:!before||before[field]===current,eventId:event.id,title:event.title,field:field,from:current,to:next[field],edited:Boolean(before&&before[field]!==current)});
      });
    });
    inWindow.forEach(function(source){var key=sourceKey(source);if(!present.has(key)&&!Object.prototype.hasOwnProperty.call(issue.sources,key))add({kind:'add',key:'add:'+key+':'+range.from,checked:true,sourceId:source.id,title:source.title,day:W.sourceDay(source)});});
    return changes;
  }

  function applyChanges(plan,issue,state,changes,chosenKeys,sources,context){
    var range=windows(plan)[issue.id],next=Core.sanitizeState(state),record=copy(issue),chosen=new Set(chosenKeys),wasEmpty=!next.events.length,lostFeatured=false,touched=new Set();
    changes.forEach(function(change){
      if(!chosen.has(change.key)){record.ignored.push(change.key);return;}
      if(change.kind==='dates'){setDates(next.fields,range);return;}
      var source,event;
      if(change.kind==='add'){
        source=sources.find(function(item){return item.id===change.sourceId;});if(!source)return;
        event=toEvent(source,Core.nextEventId(next.events,100),context);next.events.push(event);record.sources[sourceKey(source)]=snapshot(event);return;
      }
      event=next.events.find(function(item){return item.id===change.eventId;});if(!event)return;
      if(change.kind==='remove'){
        if(Core.isFeaturedEvent(next,event)){next.showFeatured=false;lostFeatured=true;}
        next.events=next.events.filter(function(item){return item!==event;});
        // Forget the event so it is offered again if it moves back or returns to the calendar.
        [change.sourceKey,event.sourceEventId,eventKey(event,null)].forEach(function(key){delete record.sources[key];});
        return;
      }
      source=matchSource(event,sources);if(!source)return;
      var latest=toEvent(source,event.id,context),before=Object.assign({},event);
      event[change.field]=latest[change.field];
      if(change.field==='date'){event.dateISO=latest.dateISO;event.endDateISO=latest.endDateISO;}
      if(change.field==='linkUrl'){event.showLink=latest.showLink;event.linkText=latest.linkText;}
      var patch=Core.featuredUpdates(next,before,event);if(patch){Object.assign(next.fields,patch.fields);next.showFeatImg=patch.showFeatImg;next.showFeatButton=patch.showFeatButton;}
      touched.add(event.id);
    });
    // Record the calendar version reviewed, so the editor does not ask about the same change again.
    changes.forEach(function(change){if(change.kind==='field')touched.add(change.eventId);});
    next.events.forEach(function(event){
      var source=touched.has(event.id)&&matchSource(event,sources);if(!source)return;
      var latest=toEvent(source,event.id,context);
      ['sourceEventId','sourceStart','sourceUpdated','sourceFingerprint'].forEach(function(key){event[key]=latest[key];});
      record.sources[sourceKey(source)]=snapshot(latest);
    });
    next.events=next.events.map(function(event,index){return{event:event,index:index};}).sort(function(a,b){var left=a.event.dateISO||'9999',right=b.event.dateISO||'9999';return left<right?-1:left>right?1:a.index-b.index;}).map(function(item){return item.event;});
    if((lostFeatured||wasEmpty)&&!next.showFeatured&&next.events.length)feature(next,next.events[0]);
    var used=next.events.map(function(event){return event.sourceEventId?matchSource(event,sources):null;}).filter(function(source){return source&&Core.eventCategory(source)==='chapter';});
    var featured=next.events.find(function(event){return Core.isFeaturedEvent(next,event);}),suggestion=suggest(plan,range,used,featured&&featured.sourceEventId?matchSource(featured,sources):null),kept=[];
    [['s-subject','subject','subject'],['s-preheader','preheader','inbox preview'],['issue-bar-text','issueBar','newsletter date']].forEach(function(item){
      var current=next.fields[item[0]]||'';
      if(!record.suggested||current===record.suggested[item[1]])next.fields[item[0]]=suggestion[item[1]];
      else if(record.suggested[item[1]]!==suggestion[item[1]])kept.push(item[2]);
    });
    record.suggested=suggestion;record.ignored=Array.from(new Set(record.ignored)).slice(-200);
    return{state:Core.sanitizeState(next),issue:record,kept:kept};
  }

  /* ── Storage and hand-off ── */
  function text(value,limit){return typeof value==='string'?value.slice(0,limit):'';}
  function validId(value){return typeof value==='string'&&/^[A-Za-z0-9-]{1,100}$/.test(value);}
  function sanitizePlan(raw){
    if(!raw||typeof raw!=='object')throw Error('The semester plan is unreadable.');
    if(Number(raw.version)>VERSION)throw Error('This semester plan was made by a newer version of the builder.');
    if(Number(raw.version)!==VERSION||!validId(raw.id)||INTERVALS.indexOf(raw.every)<0||!Array.isArray(raw.issues)||!raw.issues.length||raw.issues.length>MAX_ISSUES)throw Error('The semester plan format is not supported.');
    var ids=new Set(),dates=new Set(),issues=raw.issues.map(function(item){
      var send=W.day(item&&item.send);if(!send||!validId(item.id)||ids.has(item.id)||dates.has(send))throw Error('The semester plan contains an invalid issue.');
      ids.add(item.id);dates.add(send);
      var issue={id:item.id,send:send,skipped:Boolean(item.skipped),libraryId:validId(item.libraryId)?item.libraryId:'',copied:null,suggested:null,sources:{},ignored:[]};
      if(item.copied&&Number.isFinite(Date.parse(item.copied.at))&&typeof item.copied.signature==='string')issue.copied={at:text(item.copied.at,40),signature:text(item.copied.signature,80)};
      if(item.suggested&&typeof item.suggested==='object')issue.suggested={subject:text(item.suggested.subject,300),preheader:text(item.suggested.preheader,300),issueBar:text(item.suggested.issueBar,300)};
      if(item.sources&&typeof item.sources==='object')Object.keys(item.sources).slice(0,200).forEach(function(key){
        var source=item.sources[key];if(key==='__proto__'||!source||typeof source!=='object')return;
        issue.sources[key]=FIELDS.concat('dateISO').reduce(function(result,field){result[field]=text(source[field],20000);return result;},{});
      });
      if(Array.isArray(item.ignored))issue.ignored=item.ignored.filter(function(key){return typeof key==='string';}).slice(-200).map(function(key){return key.slice(0,400);});
      return issue;
    }).sort(bySend);
    if(!issues.some(function(issue){return !issue.skipped;}))throw Error('The semester plan has no issues to send.');
    return{version:VERSION,id:raw.id,name:text(raw.name,80).trim()||semesterName(issues[0].send),every:raw.every,issues:issues};
  }
  function load(storage){
    var raw=storage.getItem(STORAGE_KEY);if(raw===null)return null;
    var parsed;try{parsed=JSON.parse(raw);}catch(error){throw Error('The saved semester plan is unreadable. It has not been changed.');}
    return sanitizePlan(parsed);
  }
  function save(storage,plan){
    try{storage.setItem(STORAGE_KEY,JSON.stringify(sanitizePlan(plan)));}
    catch(error){throw Error('The semester plan could not be saved. Browser storage may be full or blocked.');}
  }
  function exportDocument(plan,drafts){
    var clean=sanitizePlan(plan),states={};
    clean.issues.forEach(function(issue){if(drafts[issue.id])states[issue.id]=Core.sanitizeState(drafts[issue.id]);issue.libraryId='';});
    return{kind:KIND,version:VERSION,exportedAt:new Date().toISOString(),plan:clean,drafts:states};
  }
  function readDocument(value){
    var doc;try{doc=JSON.parse(value);}catch(error){throw Error('That file is not a semester plan.');}
    if(doc&&doc.kind===Core.DRAFT_KIND)throw Error('That file is a single draft. Import it from Setup → Saved & layouts.');
    if(!doc||doc.kind!==KIND)throw Error('That file is not a semester plan.');
    if(Number(doc.version)>VERSION)throw Error('This semester plan was made by a newer version of the builder.');
    var plan=sanitizePlan(doc.plan),drafts={},raw=doc.drafts&&typeof doc.drafts==='object'?doc.drafts:{};
    plan.issues.forEach(function(issue){
      issue.libraryId='';if(!Object.prototype.hasOwnProperty.call(raw,issue.id))return;
      if(raw[issue.id]&&Number(raw[issue.id].schemaVersion)>Core.SCHEMA_VERSION)throw Error('This semester plan contains drafts from a newer version of the builder.');
      drafts[issue.id]=Core.sanitizeState(raw[issue.id]);drafts[issue.id].fields['s-plan-issue']=issue.id;
    });
    return{plan:plan,drafts:drafts};
  }

  global.NewsletterPlanner={STORAGE_KEY:STORAGE_KEY,INTERVALS:INTERVALS,semesterName:semesterName,suggestDates:suggestDates,createPlan:createPlan,windows:windows,moveIssue:moveIssue,addIssue:addIssue,setSkipped:setSkipped,nextActive:nextActive,combineWithNext:combineWithNext,chapterEvents:chapterEvents,uncovered:uncovered,eventGaps:eventGaps,buildDraft:buildDraft,draftChanges:draftChanges,applyChanges:applyChanges,load:load,save:save,exportDocument:exportDocument,readDocument:readDocument};
})(typeof window!=='undefined'?window:globalThis);
