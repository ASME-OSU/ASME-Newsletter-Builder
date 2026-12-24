/* ── SEMESTER PLAN ── The dialog around newsletter-planner.js. Planned drafts live in Saved issues;
   a draft carries its plan issue in the hidden s-plan-issue field, so Undo and revisions restore the link too. */
var semesterView={mode:"list",reviewing:"",status:"",statusError:false,undo:null},semesterChanges=[];
var PLAN_FIELD_NAMES={title:"Title",date:"Date",time:"Time",location:"Location",description:"Description",linkUrl:"Button link"};

function readSemesterPlan(){return NewsletterPlanner.load(localStorage);}
function safeSemesterPlan(){try{return readSemesterPlan();}catch(error){return null;}}
function planContext(){var feed=calendarCurrentFeed||{};return{zone:calendarTimeZone,calendarUrl:calendarSourceUrl,windowStart:feed.windowStart,windowEnd:feed.windowEnd};}
function planCalendarReady(){return calendarFeedLoaded&&!calendarIsFictional&&!calendarLoadPending;}
function planDate(value,options){return new Date(value+"T12:00:00Z").toLocaleDateString("en-US",Object.assign({month:"short",day:"numeric",timeZone:"UTC"},options));}
function planRange(range){return planDate(range.from)+(range.through===range.from?"":"–"+(range.from.slice(0,7)===range.through.slice(0,7)?Number(range.through.slice(8)):planDate(range.through)));}
function plannedDraftName(plan,issue){return plan.name+" · "+planDate(issue.send)+" issue";}
function planIssue(plan,id){return plan?plan.issues.find(function(issue){return issue.id===id;})||null:null;}
function currentPlanIssueId(){return g("s-plan-issue");}
function withPlanLink(state,id){var copy=Object.assign({},state);copy.fields=Object.assign({},state.fields,{"s-plan-issue":id||""});return copy;}
// The plan issue a saved record belongs to; copies saved under another name are ordinary issues.
function planIssueForRecord(libraryId){var plan=safeSemesterPlan(),issue=plan&&plan.issues.find(function(item){return item.libraryId===libraryId;});return issue?issue.id:"";}

function plannedDrafts(plan){
  var records={},result={},open=currentPlanIssueId();
  issueLibrary().records().forEach(function(record){records[record.id]=record;});
  plan.issues.forEach(function(issue){
    var record=records[issue.libraryId];
    if(issue.id===open)result[issue.id]=Core.sanitizeState(collectState());
    else if(record)result[issue.id]=record.state;
  });
  return result;
}
// Write one planned draft to Saved issues, creating its record if needed. Returns the plan with the record linked.
function storePlannedDraft(plan,id,state){
  var issue=planIssue(plan,id),library=issueLibrary(),exists=issue.libraryId&&library.list().some(function(item){return item.id===issue.libraryId;});
  issue.libraryId=library.save(plannedDraftName(plan,issue),withPlanLink(state,id),exists?issue.libraryId:null).id;
  return plan;
}
// Saved issues and the plan change together or not at all.
function planTransaction(change){
  var keys=[NewsletterLibrary.STORAGE_KEY,NewsletterPlanner.STORAGE_KEY],before=keys.map(function(key){return localStorage.getItem(key);});
  try{var plan=change();NewsletterPlanner.save(localStorage,plan);return plan;}
  catch(error){
    keys.forEach(function(key,index){try{if(before[index]===null)localStorage.removeItem(key);else localStorage.setItem(key,before[index]);}catch(ignored){}});
    throw error;
  }
}
// Called after every autosave: the open planned draft is also kept in the plan.
function syncPlannedDraft(state){
  var id=state.fields["s-plan-issue"];if(!id)return;
  var plan;try{plan=readSemesterPlan();if(!planIssue(plan,id))return;planTransaction(function(){return storePlannedDraft(plan,id,state);});renderNamedIssues();}
  catch(error){document.getElementById("storage-warning").dataset.reason="backup";showStorageWarning("Your draft is saved, but its copy in the semester plan could not be updated. "+error.message);}
}
function markPlannedCopied(html){
  var id=currentPlanIssueId(),plan=id&&safeSemesterPlan(),issue=planIssue(plan,id);if(!issue)return;
  issue.copied={at:new Date().toISOString(),signature:NewsletterWorkflows.fingerprint(html)};
  try{NewsletterPlanner.save(localStorage,plan);}catch(error){}
}
function unlinkPlannedRecord(libraryId){
  var plan=safeSemesterPlan(),issue=plan&&plan.issues.find(function(item){return item.libraryId===libraryId;});if(!issue)return;
  Object.assign(issue,{libraryId:"",copied:null,suggested:null,sources:{},ignored:[]});NewsletterPlanner.save(localStorage,plan);
  if(currentPlanIssueId()===issue.id){document.getElementById("s-plan-issue").value="";render();}
}
function syncPlanContext(){
  var note=document.getElementById("plan-context");if(!note)return;
  var id=currentPlanIssueId(),plan=id?safeSemesterPlan():null,issue=planIssue(plan,id);
  note.hidden=!issue;if(issue)document.getElementById("plan-context-text").textContent="Editing the "+planDate(issue.send)+" issue from "+plan.name+". Changes save to your plan.";
}

function openSemesterPlan(){
  rememberWorkflowFocus();flushDraftSave();
  semesterView={mode:"list",reviewing:"",status:"",statusError:false,undo:null};
  document.getElementById("semester-modal").classList.add("open");renderSemesterPlan();
  document.getElementById("semester-title").focus();document.querySelector("#semester-modal .workflow-body").scrollTop=0;
  if(!calendarFeedLoaded||calendarLoadPending)return loadCalendarEvents(false).then(function(){if(semesterIsOpen())renderSemesterPlan();});
  return Promise.resolve();
}
function semesterIsOpen(){return document.getElementById("semester-modal").classList.contains("open");}
function closeSemesterPlan(){document.getElementById("semester-modal").classList.remove("open");if(lastFocusedBeforeModal)lastFocusedBeforeModal.focus();}
function setSemesterStatus(message,isError,undo){semesterView.status=message;semesterView.statusError=Boolean(isError);semesterView.undo=undo||null;}

function planDraftStatus(issue,state,today){
  if(!state)return issue.send<today?{state:"late",label:"Send date passed"}:{state:"none",label:"Not started"};
  if(issue.copied)return issue.copied.signature===NewsletterWorkflows.fingerprint(renderEmailHTML(state))?{state:"ready",label:"Copied to Brevo"}:{state:"review",label:"Edited since copied"};
  return{state:"draft",label:"Drafted"};
}
function planDraftBlockers(state,today){
  var logo=state.activeTheme==="light"&&Core.safeUrl(state.fields["s-logo-light"])||Core.safeUrl(state.fields["s-logo"]);
  // Before its send date a planned issue is judged against its own dates, not today's.
  return NewsletterReadiness.blockers(NewsletterReadiness.check(state,{activeLogo:logo}).concat(NewsletterWorkflows.planningChecks(state,today))).length;
}
function planEventRow(source,issue){
  var W=NewsletterWorkflows,day=W.sourceDay(source),gaps=NewsletterPlanner.eventGaps(source),notice=W.daysBetween(issue.send,day),notes=[];
  if(gaps.length)notes.push("Needs a "+gaps.join(" and "));
  if(notice>=0&&notice<3)notes.push(notice===0?"Same day as the email":"Only "+notice+" day"+(notice===1?"’s":"s’")+" notice");
  return '<li><span class="plan-event-date">'+escHtml(planDate(day,{weekday:"short"}))+'</span><span class="plan-event-name">'+escHtml(W.plainTitle(source))+
    (notes.length?'<small class="plan-note">'+escHtml(notes.join(". "))+'.</small>':'')+(!source.link?'<small>No sign-up link</small>':'')+'</span></li>';
}
function planChangeText(change,plan,ranges){
  if(change.kind==="dates")return "Update the issue dates to "+planRange(change.range);
  if(change.kind==="add")return "Add “"+change.title+"” ("+planDate(change.day,{weekday:"short"})+")";
  if(change.kind==="remove"&&change.reason==="gone")return "Remove “"+change.title+"”. It is no longer on the calendar";
  if(change.kind==="remove"){
    var target=plan.issues.find(function(issue){var range=ranges[issue.id];return range&&change.day>=range.from&&change.day<=range.through;});
    return "Remove “"+change.title+"”. It is on "+planDate(change.day,{weekday:"short"})+(target?", in the "+planDate(target.send)+" issue":", outside this issue’s dates");
  }
  return "“"+change.title+"”: "+PLAN_FIELD_NAMES[change.field].toLowerCase();
}
function planChangesPanel(changes,plan,ranges,issue){
  return '<div class="plan-changes" role="group" aria-label="Calendar changes for the '+escHtml(planDate(issue.send))+' issue"><p>Tick what to change in this draft. Anything unticked stays as it is.</p>'+
    changes.map(function(change,index){return '<label class="prepare-event"><input type="checkbox" data-plan-change="'+index+'"'+(change.checked?' checked':'')+'><span><strong>'+escHtml(planChangeText(change,plan,ranges))+'</strong>'+
      (change.kind==="field"?'<small>Draft: '+escHtml(change.from||"(empty)")+'</small><small>Calendar: '+escHtml(change.to||"(empty)")+'</small>'+(change.edited?'<small class="plan-note">You edited this, so it starts unticked.</small>':''):'')+'</span></label>';}).join("")+
    '<div class="plan-actions"><button type="button" class="btn btn-blue" data-plan-action="apply" data-issue="'+escHtml(issue.id)+'">Update draft</button><button type="button" class="btn btn-ghost" data-plan-action="cancel-review" data-issue="'+escHtml(issue.id)+'">Cancel</button></div></div>';
}
function planIssueRow(plan,issue,info){
  var id=' data-issue="'+escHtml(issue.id)+'"',date=planDate(issue.send,{weekday:"short"}),heading='<h3 class="plan-date" tabindex="-1" data-plan-heading="'+escHtml(issue.id)+'">'+escHtml(date)+'</h3>';
  function button(action,label,style){return '<button type="button" class="btn '+style+'" data-plan-action="'+action+'"'+id+' aria-label="'+escHtml(label+", "+planDate(issue.send)+" issue")+'">'+escHtml(label)+'</button>';}
  if(issue.skipped){
    var cover=plan.issues.filter(function(item){return !item.skipped&&item.send<issue.send;}).pop();
    return '<li class="plan-issue is-skipped"><div class="plan-head">'+heading+'<span class="plan-status" data-state="none">Skipped</span></div><p>'+(cover?"The "+escHtml(planDate(cover.send))+" issue covers these dates.":"No earlier issue covers these dates.")+(info.draft?" Its draft is kept.":"")+'</p><div class="plan-actions">'+button("restore","Restore","btn-ghost")+'</div></li>';
  }
  var range=info.ranges[issue.id],status=info.status,changes=info.changes,reviewing=semesterView.reviewing===issue.id&&changes.length;
  return '<li class="plan-issue"><div class="plan-head">'+heading+'<span class="plan-status" data-state="'+status.state+'">'+escHtml(status.label)+'</span></div>'+
    '<p>Covers '+escHtml(planRange(range))+(info.isOpen?' · Open in the editor':'')+(info.blockers?' · '+info.blockers+' must fix before sending':'')+'</p>'+
    (info.events.length?'<ul class="plan-events">'+info.events.map(function(source){return planEventRow(source,issue);}).join("")+'</ul>':'<p class="plan-empty">'+(planCalendarReady()?"No ASME events. Skip this one, or use it for board news.":"Calendar events are not loaded.")+'</p>')+
    (reviewing?planChangesPanel(changes,plan,info.ranges,issue):'')+
    '<div class="plan-actions">'+(info.draft?button("open","Open draft","btn-blue"):button("create","Create draft",info.events.length?"btn-blue":"btn-ghost"))+
      (changes.length&&!reviewing?button("review","Review "+changes.length+" change"+(changes.length===1?"":"s"),"btn-ghost plan-review"):'')+
      (!info.events.length&&!info.draft&&info.canSkip?button("skip","Skip","btn-ghost"):'')+
    '</div><details class="plan-more"><summary aria-label="'+escHtml("Change the "+planDate(issue.send)+" issue")+'">Change date or skip</summary><div class="plan-more-body"><label for="plan-move-'+escHtml(issue.id)+'">Send date</label><input type="date" id="plan-move-'+escHtml(issue.id)+'" value="'+escHtml(issue.send)+'">'+button("move","Move","btn-ghost")+(info.canSkip&&(info.events.length||info.draft)?button("skip","Skip","btn-ghost"):'')+(info.canCombine?button("combine","Combine with next","btn-ghost"):'')+'</div></details></li>';
}
function semesterSetupForm(plan){
  var today=NewsletterWorkflows.chapterToday(),dates=NewsletterPlanner.suggestDates(calendarAllEvents.filter(function(e){return !e.practice;}),today);
  return '<form id="semester-setup"><p class="calendar-status">Choose when the newsletter goes out. Each issue covers the days until the next one. The dates come from the first and last day of classes when the calendar has them.</p>'+
    '<div class="field-row"><div class="field"><label for="semester-first">First issue</label><input id="semester-first" type="date" value="'+dates.first+'" required></div><div class="field"><label for="semester-last">Last issue, on or before</label><input id="semester-last" type="date" value="'+dates.last+'" required></div></div>'+
    '<div class="field-row"><div class="field"><label for="semester-every">Send every</label><select id="semester-every"><option value="7">Week</option><option value="14" selected>2 weeks</option><option value="21">3 weeks</option><option value="28">4 weeks</option></select></div><div class="field"><label for="semester-name">Plan name</label><input id="semester-name" maxlength="80" placeholder="'+escHtml(NewsletterPlanner.semesterName(dates.first))+'"></div></div>'+
    (plan?'<p class="calendar-status">This replaces '+escHtml(plan.name)+'. Its drafts stay in Saved issues.</p>':'')+
    '<div class="plan-actions"><button type="submit" class="btn btn-blue">Create plan</button>'+(plan?'<button type="button" class="btn btn-ghost" data-plan-action="cancel-setup">Cancel</button>':'')+'<button type="button" class="btn btn-ghost" data-plan-action="import">Import a plan</button></div></form>';
}
function renderSemesterPlan(focusSelector){
  var body=document.getElementById("semester-body"),status=document.getElementById("semester-status"),plan=null,drafts={},today=NewsletterWorkflows.chapterToday(),html="";
  document.getElementById("semester-title").textContent="Semester plan";
  try{
    plan=readSemesterPlan();
    if(!plan||semesterView.mode==="setup")html=semesterSetupForm(plan);
    else{
      drafts=plannedDrafts(plan);document.getElementById("semester-title").textContent=plan.name+" plan";
      var P=NewsletterPlanner,ranges=P.windows(plan),ready=planCalendarReady(),sources=ready?calendarAllEvents:[],context=planContext(),activeCount=plan.issues.filter(function(issue){return !issue.skipped;}).length,counts={drafted:0,copied:0,create:0,changes:0,details:new Set()};
      var rows=plan.issues.map(function(issue){
        var info={ranges:ranges,draft:drafts[issue.id],events:[],changes:[],isOpen:issue.id===currentPlanIssueId(),canSkip:activeCount>1,canCombine:Boolean(P.nextActive(plan,issue.id))};
        if(!issue.skipped){
          info.events=P.chapterEvents(sources,ranges[issue.id],calendarTimeZone);info.status=planDraftStatus(issue,info.draft,today);
          if(info.draft){counts.drafted++;if(info.status.state==="ready")counts.copied++;info.blockers=planDraftBlockers(info.draft,today);if(ready&&ranges[issue.id].through>=today)info.changes=P.draftChanges(plan,issue,info.draft,sources,context);if(info.changes.length)counts.changes++;}
          else if(issue.send>=today&&info.events.length)counts.create++;
          info.events.forEach(function(source){if(NewsletterWorkflows.sourceDay(source)>=today&&P.eventGaps(source).length)counts.details.add(source.id);});
          if(semesterView.reviewing===issue.id)semesterChanges=info.changes;
        }
        return planIssueRow(plan,issue,info);
      });
      var missed=ready?P.uncovered(plan,sources,calendarTimeZone,today):[];
      html='<p class="plan-summary">'+activeCount+' issue'+(activeCount===1?'':'s')+' · '+counts.drafted+' drafted · '+counts.copied+' copied to Brevo</p>'+
        (!ready?'<div class="plan-notice"><p>'+(calendarIsFictional?"The practice calendar is loaded, so real events are hidden here.":calendarLoadPending?"Loading calendar events…":"The calendar could not be loaded. Your plan and drafts are safe.")+'</p>'+(calendarLoadPending?'':'<button type="button" class="btn btn-ghost" data-plan-action="reload">Load chapter calendar</button>')+'</div>':'')+
        (counts.changes?'<div class="plan-notice"><p>'+counts.changes+' draft'+(counts.changes===1?' no longer matches':'s no longer match')+' the calendar or plan. Review the changes below.</p></div>':'')+
        (counts.details.size?'<div class="plan-notice"><p>'+counts.details.size+' upcoming event'+(counts.details.size===1?' needs':'s need')+' a fuller description or a location. Add the details in Google Calendar. New drafts use them, and existing drafts offer them as a change to review.</p><a class="btn btn-ghost" href="https://calendar.google.com/calendar/r" target="_blank" rel="noopener">Open Google Calendar</a></div>':'')+
        (missed.length?'<div class="plan-notice"><p>Not in any issue: '+escHtml(missed.map(function(e){return NewsletterWorkflows.plainTitle(e)+" ("+planDate(NewsletterWorkflows.sourceDay(e))+")";}).join(", "))+'. Add an earlier issue to include '+(missed.length===1?'it':'them')+'.</p></div>':'')+
        '<div class="plan-actions plan-toolbar">'+(counts.create?'<button type="button" class="btn btn-blue" data-plan-action="create-all">Create '+(counts.create===1?'1 draft':'all '+counts.create+' drafts')+'</button>':'')+'<button type="button" class="btn btn-ghost" data-plan-action="export">Export plan</button><button type="button" class="btn btn-ghost" data-plan-action="import">Import plan</button><button type="button" class="btn btn-ghost" data-plan-action="setup">New plan</button></div>'+
        '<ol class="plan-list">'+rows.join("")+'</ol><form id="semester-add" class="plan-add"><label for="semester-add-date">Add an issue on</label><input id="semester-add-date" type="date" required><button type="submit" class="btn btn-ghost">Add issue</button></form>';
    }
  }catch(error){
    html='<div class="plan-notice"><p>'+escHtml(error.message)+'</p></div><div class="plan-actions"><button type="button" class="btn btn-ghost" data-plan-action="import">Import a plan</button></div>';
  }
  body.innerHTML=html;
  status.hidden=!semesterView.status;status.classList.toggle("is-error",semesterView.statusError);
  document.getElementById("semester-status-text").textContent=semesterView.status;document.getElementById("semester-undo").hidden=!semesterView.undo;
  if(focusSelector){var target=body.querySelector(focusSelector)||document.getElementById("semester-title");target.focus();target.scrollIntoView({block:"nearest"});}
}
function planHeadingSelector(id){return '[data-plan-heading="'+id+'"]';}

function changeSemesterPlan(change,message,focusId){
  var before=readSemesterPlan(),after=change(before);NewsletterPlanner.save(localStorage,after);
  setSemesterStatus(message,false,before);syncPlanContext();renderSemesterPlan(focusId?planHeadingSelector(focusId):null);
}
function undoSemesterChange(){
  if(!semesterView.undo)return;
  try{NewsletterPlanner.save(localStorage,semesterView.undo);setSemesterStatus("Plan change undone.");}catch(error){setSemesterStatus(error.message,true);}
  syncPlanContext();renderSemesterPlan();document.getElementById("semester-title").focus();
}
function createPlannedDrafts(ids){
  if(!planCalendarReady())throw Error("Load the chapter calendar before creating drafts.");
  var base=collectState(),count=0;
  planTransaction(function(){
    var plan=readSemesterPlan();
    ids(plan).forEach(function(id){
      var built=NewsletterPlanner.buildDraft(plan,planIssue(plan,id),base,calendarAllEvents,planContext());
      plan.issues=plan.issues.map(function(issue){return issue.id===id?built.issue:issue;});storePlannedDraft(plan,id,built.state);count++;
    });
    return plan;
  });
  renderNamedIssues();return count;
}
function openPlannedDraft(id){
  flushDraftSave();var state=plannedDrafts(readSemesterPlan())[id];if(!state)throw Error("That draft is no longer in Saved issues. Create it again.");
  if(id!==currentPlanIssueId()){mutateDraft("Before opening planned issue",function(){applyState(withPlanLink(state,id));});flushDraftSave();}
  document.getElementById("edit-feedback").hidden=true; // the plan banner already names the issue
  closeSemesterPlan();setWorkspaceView("edit");switchTabByName("events");document.getElementById("event-count").focus();
}
function applyPlannedChanges(id){
  var plan=readSemesterPlan(),issue=planIssue(plan,id),state=plannedDrafts(plan)[id],isOpen=id===currentPlanIssueId(),result;
  var keys=Array.from(document.querySelectorAll("#semester-body [data-plan-change]")).filter(function(input){return input.checked;}).map(function(input){return semesterChanges[Number(input.dataset.planChange)].key;});
  result=NewsletterPlanner.applyChanges(plan,issue,state,semesterChanges,keys,calendarAllEvents,planContext());
  if(!isOpen)keepRevision("Before updating "+planDate(issue.send)+" issue",state);
  planTransaction(function(){plan.issues=plan.issues.map(function(item){return item.id===id?result.issue:item;});return storePlannedDraft(plan,id,result.state);});
  if(isOpen){mutateDraft("Before updating from semester plan",function(){applyState(withPlanLink(result.state,id));});flushDraftSave();}
  renderNamedIssues();renderRevisionHistory();semesterView.reviewing="";
  setSemesterStatus((keys.length?"Draft updated. The earlier version is in revision history.":"Kept the draft as it was.")+(result.kept.length?" You wrote your own "+result.kept.join(" and ")+", so check "+(result.kept.length===1?"it":"them")+".":""));
  renderSemesterPlan(planHeadingSelector(id));
}
function exportSemesterPlan(){
  var plan=readSemesterPlan();downloadJson(NewsletterPlanner.exportDocument(plan,plannedDrafts(plan)),Core.exportFilename(plan.name+" semester plan","json"));
  setSemesterStatus("Plan exported with its drafts. Send the file to the next officer to import.");renderSemesterPlan();
}
function importSemesterPlan(contents){
  var incoming=NewsletterPlanner.readDocument(contents),current=null,library=issueLibrary(),ids=Object.keys(incoming.drafts),reuse={};
  flushDraftSave();try{current=readSemesterPlan();}catch(error){}
  var same=current&&current.id===incoming.plan.id,mine=same?plannedDrafts(current):{};
  if(same)current.issues.forEach(function(issue){if(mine[issue.id]&&issue.libraryId)reuse[issue.id]=issue.libraryId;});
  var changed=ids.filter(function(id){return mine[id]&&JSON.stringify(mine[id])!==JSON.stringify(incoming.drafts[id]);});
  var needed=ids.filter(function(id){return !reuse[id];}).length,room=NewsletterLibrary.LIMIT-library.list().length;
  if(needed>room)throw Error("This plan has "+needed+" drafts to add, but Saved issues has room for "+room+". Delete some saved issues first.");
  if(same&&!confirm("Replace your copy of "+current.name+" with this file?"+(changed.length?" "+changed.length+" of your drafts differ"+(changed.length===1?"s":"")+" and will be replaced. The current versions go to revision history.":"")))return false;
  if(current&&!same&&!confirm("Replace "+current.name+" with "+incoming.plan.name+"? Drafts from the current plan stay in Saved issues."))return false;
  changed.forEach(function(id){keepRevision("Before importing "+incoming.plan.name,mine[id]);});
  planTransaction(function(){
    // Keep drafts this file does not include, then save the ones it does.
    incoming.plan.issues.forEach(function(issue){if(reuse[issue.id])issue.libraryId=reuse[issue.id];});
    ids.forEach(function(id){storePlannedDraft(incoming.plan,id,incoming.drafts[id]);});return incoming.plan;
  });
  var open=currentPlanIssueId();if(open&&incoming.drafts[open]){mutateDraft("Before importing semester plan",function(){applyState(incoming.drafts[open]);});flushDraftSave();}
  renderNamedIssues();renderRevisionHistory();syncPlanContext();return ids.length;
}
function readSemesterFile(input){
  var file=input.files[0];if(!file)return;input.value="";
  if(file.size>10*1024*1024){setSemesterStatus("That file is too large to be a semester plan.",true);renderSemesterPlan();return;}
  file.text().then(function(contents){
    var count=importSemesterPlan(contents);if(count===false)return;
    semesterView.mode="list";setSemesterStatus("Plan imported with "+count+" draft"+(count===1?"":"s")+".");renderSemesterPlan();document.getElementById("semester-title").focus();
  }).catch(function(error){setSemesterStatus("Import failed: "+error.message,true);renderSemesterPlan();});
}

function runSemesterAction(action,id){
  var plan,date;
  if(action==="import"){document.getElementById("semester-import").click();return;}
  if(action==="reload"){return loadCalendarEvents(true).then(function(){if(semesterIsOpen())renderSemesterPlan();});}
  if(action==="setup"){semesterView.mode="setup";setSemesterStatus("");renderSemesterPlan("#semester-first");return;}
  if(action==="cancel-setup"){semesterView.mode="list";renderSemesterPlan();document.getElementById("semester-title").focus();return;}
  if(action==="export"){exportSemesterPlan();return;}
  if(action==="review"){semesterView.reviewing=id;setSemesterStatus("");renderSemesterPlan("[data-plan-change]");return;}
  if(action==="cancel-review"){semesterView.reviewing="";renderSemesterPlan(planHeadingSelector(id));return;}
  if(action==="apply"){applyPlannedChanges(id);return;}
  if(action==="open"){openPlannedDraft(id);return;}
  if(action==="create"){createPlannedDrafts(function(){return[id];});setSemesterStatus("Draft created. Open it to finish the copy.");renderSemesterPlan('[data-plan-action="open"][data-issue="'+id+'"]');return;}
  if(action==="create-all"){
    var today=NewsletterWorkflows.chapterToday(),count=createPlannedDrafts(function(current){
      var drafts=plannedDrafts(current),ranges=NewsletterPlanner.windows(current);
      return current.issues.filter(function(issue){return !issue.skipped&&!drafts[issue.id]&&issue.send>=today&&NewsletterPlanner.chapterEvents(calendarAllEvents,ranges[issue.id],calendarTimeZone).length;}).map(function(issue){return issue.id;});
    });
    setSemesterStatus(count+" draft"+(count===1?"":"s")+" created. Issues without events were left for you to decide.");renderSemesterPlan();document.getElementById("semester-title").focus();return;
  }
  plan=readSemesterPlan();var label=planDate(planIssue(plan,id).send);
  if(action==="move"){date=g("plan-move-"+id);changeSemesterPlan(function(current){return NewsletterPlanner.moveIssue(current,id,date);},"Moved the "+label+" issue to "+(date?planDate(date):"")+".",id);}
  else if(action==="skip")changeSemesterPlan(function(current){return NewsletterPlanner.setSkipped(current,id,true);},"Skipped the "+label+" issue.",id);
  else if(action==="restore")changeSemesterPlan(function(current){return NewsletterPlanner.setSkipped(current,id,false);},"Restored the "+label+" issue.",id);
  else if(action==="combine")changeSemesterPlan(function(current){return NewsletterPlanner.combineWithNext(current,id);},"The "+label+" issue now covers the next one too.",id);
}
function semesterAttempt(run){try{return run();}catch(error){setSemesterStatus(error.message,true);renderSemesterPlan();document.getElementById("semester-status").scrollIntoView({block:"nearest"});}}
// The dialog's markup comes after this script, so listen on the document.
document.addEventListener("click",function(event){
  var button=event.target.closest("#semester-modal [data-plan-action]");if(button)semesterAttempt(function(){return runSemesterAction(button.dataset.planAction,button.dataset.issue);});
});
document.addEventListener("submit",function(event){
  if(event.target.id!=="semester-setup"&&event.target.id!=="semester-add")return;
  event.preventDefault();
  semesterAttempt(function(){
    if(event.target.id==="semester-add"){
      var date=g("semester-add-date");changeSemesterPlan(function(current){return NewsletterPlanner.addIssue(current,date);},"Added an issue on "+(date?planDate(date):"")+".");return;
    }
    var plan=NewsletterPlanner.createPlan({first:g("semester-first"),last:g("semester-last"),every:g("semester-every"),name:g("semester-name")});
    NewsletterPlanner.save(localStorage,plan);semesterView.mode="list";setSemesterStatus("Plan created. Create drafts now or as each date gets closer.");syncPlanContext();renderSemesterPlan();document.getElementById("semester-title").focus();
  });
});
window.addEventListener("storage",function(event){
  if(event.key===NewsletterPlanner.STORAGE_KEY||event.key===NewsletterLibrary.STORAGE_KEY||event.key===null){syncPlanContext();if(semesterIsOpen()&&!semesterView.reviewing&&semesterView.mode==="list"&&!document.getElementById("semester-body").contains(document.activeElement))renderSemesterPlan();}
});
