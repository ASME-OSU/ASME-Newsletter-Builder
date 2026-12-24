/* Small, pure workflows shared by readiness, handoff and issue planning. */
(function(global){
  'use strict';
  var Core=global.NewsletterCore;
  function day(value){return Core.normalizeDateISO(value);}
  function chapterToday(now){return new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(now||new Date());}
  function addDays(value,count){var date=new Date(day(value)+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+count);return date.toISOString().slice(0,10);}
  function eventEnd(event){var start=day(event.dateISO),end=day(event.endDateISO);return end&&end>=start?end:start;}
  function imageHint(value){
    var url;try{url=new URL(value);}catch(error){return '';}
    var host=url.hostname.toLowerCase(),share=host==='docs.google.com'||(host==='drive.google.com'&&!/^\/uc(?:\/|$)/.test(url.pathname))||((host==='dropbox.com'||host==='www.dropbox.com')&&url.searchParams.get('raw')!=='1');
    return share?'This may be a sharing page rather than a direct image. Use an image URL from Brevo’s image library or the chapter website; check a test email before sending.':'';
  }
  function daysBetween(a,b){return Math.round((Date.parse(b+'T12:00:00Z')-Date.parse(a+'T12:00:00Z'))/864e5);}
  // Read a calendar date from display wording such as "Friday, May 29th · 6 PM" near a reference day.
  function inferDate(label,reference){
    var ref=day(reference);if(!ref)return '';
    var result=Core.dateConsistency(label,'',Number(ref.slice(0,4)));if(!result)return '';
    var iso=result.dateISO;
    if(!/\b[12]\d{3}\b/.test(String(label))&&daysBetween(ref,iso)<-60){var next=day(String(Number(iso.slice(0,4))+1)+iso.slice(4));if(next&&daysBetween(ref,next)<=90)iso=next;}
    return iso;
  }
  function planningChecks(state,today){
    var f=state.fields||{},send=day(f['s-send-date']),from=day(f['s-issue-from']),through=day(f['s-issue-through']),now=day(today),checks=[];
    function add(label,detail,tab,field,eventId,severity){checks.push({ok:false,label:label,detail:detail,tab:tab,field:field,eventId:eventId==null?null:eventId,severity:severity||'warning'});}
    var validRange=!from||!through||from<=through;
    if(!validRange)add('Issue dates are out of order','Choose a Through date on or after From.','issue','s-issue-through');
    var planned=Boolean(send||from||through),reference=send||from||now;
    if(!reference)return checks;
    (state.events||[]).forEach(function(e,index){
      var start=day(e.dateISO)||inferDate(e.date,reference),end=day(e.dateISO)?eventEnd(e):start;
      if(!start){if(planned)add('Event '+(index+1)+' date needs confirmation','Add its calendar date to check it against the planned issue. The displayed date is unchanged.','events','event-'+e.id+'-dateISO',e.id);return;}
      if(send&&end<send)add('Event '+(index+1)+' ends before the planned send date','Review this event or adjust the planned send date.','events','event-'+e.id+'-dateISO',e.id,'blocker');
      else if(!planned&&end<now)add('Event '+(index+1)+' already happened','It was on '+start+'. Remove it or replace it with an upcoming event.','events','event-'+e.id+'-dateISO',e.id,'blocker');
      else if(validRange&&((from&&end<from)||(through&&start>through)))add('Event '+(index+1)+' is outside the issue dates','Review the event or adjust this issue’s optional date range.','events','event-'+e.id+'-dateISO',e.id);
    });
    if(state.showFeatured){
      var featured=day(f['feat-dateISO'])||inferDate(f['feat-date'],reference);
      if(!featured){if(planned)add('Confirm the featured event date','Add its calendar date to check it against this issue.','featured','feat-dateISO');}
      else if(featured<reference)add('Featured event date has passed','It was on '+featured+'. '+'Choose a current highlight or turn Featured off.','featured','feat-title',null,'blocker');
      else if(through&&validRange&&featured>through)add('Featured event is after this issue’s dates','Confirm it belongs in this issue.','featured','feat-dateISO');
    }
    var blocks=state.blocks||{};
    (state.sections||[]).forEach(function(section){
      var block=blocks[section.id];if(section.type!=='opportunities'||!section.enabled||!block)return;
      block.items.forEach(function(item,index){
        var due=inferDate(item.deadline,reference);
        if(String(item.title||'').trim()&&due&&due<reference)add('Opportunity '+(index+1)+' deadline has passed','“'+item.title+'” was due '+due+'. Remove it or update the deadline.','sections','block-'+section.id+'-item'+index+'-deadline');
      });
    });
    var issueKey=from||send;
    if(state.showAnnounce&&issueKey&&day(f['ann-confirmed-for'])!==issueKey)add('Confirm the board message is still current','Edit it, or choose Still current in Announcement. Messages carry over between issues.','announce','ann-quote');
    return checks;
  }
  function issueWindow(start){
    var from=day(start);if(!from)throw Error('Choose a valid start date.');
    return {from:from,through:addDays(from,13)};
  }
  function windowEvents(sources,start,zone){
    var range=issueWindow(start);
    return sources.map(function(source,index){return {source:source,event:Core.calendarEventToNewsletter(source,index,zone)};})
      .filter(function(item){return item.event.dateISO<=range.through&&eventEnd(item.event)>=range.from;})
      .sort(function(a,b){return Date.parse(a.source.start)-Date.parse(b.source.start);}).map(function(item){return item.source;});
  }
  function plainTitle(source){
    var title=String(source&&source.title||'Chapter event').replace(/\s+/g,' ').trim().replace(/^ASME(?: OSU)?[\s:–—-]+/i,'');
    // Capitalize only an all-lowercase first word, so names such as "iPhone" stay as written.
    return /^[a-z]+(?![A-Za-z])/.test(title)?title.charAt(0).toUpperCase()+title.slice(1):title;
  }
  function sourceWeekday(source,long){var date=new Date(source&&source.start);if(Number.isNaN(date.getTime()))return '';return date.toLocaleDateString('en-US',{weekday:long?'long':'short',timeZone:source.allDay?'UTC':'America/New_York'});}
  function sourceShortDate(source){var date=new Date(source&&source.start);if(Number.isNaN(date.getTime()))return '';return date.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:source.allDay?'UTC':'America/New_York'});}
  function sourceDay(source){var date=new Date(source&&source.start);return Number.isNaN(date.getTime())?'':date.toLocaleDateString('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:source.allDay?'UTC':'America/New_York'});}
  // A weekday alone is only clear within the week after the send date.
  function subjectDay(source,from,alone){
    var date=sourceDay(source);if(!date)return '';
    var gap=daysBetween(from,date),near=gap>=0&&gap<7;
    return (alone?'on ':'')+(near?sourceWeekday(source,alone):sourceShortDate(source));
  }
  // The subject already names the lead event, so the inbox preview adds when and where.
  function leadDetails(source){
    var date=sourceShortDate(source);if(!date)return '';
    var time=source.allDay?'':new Date(source.start).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/New_York'}).replace(/\s/g,' ');
    var place=String(source.location||'').replace(/\s+/g,' ').trim();if(place.length>40)place=clip(place.split(',')[0],40);
    return sourceWeekday(source)+', '+date+(time?' at '+time:'')+(place?' · '+place:'');
  }
  function clip(text,limit){return text.length>limit?text.slice(0,Math.max(1,limit-1)).trimEnd()+'…':text;}
  // Lead with the highlight, then count the rest; university dates never headline an ASME email.
  function issueSuggestions(sources,start,featured){
    var range=issueWindow(start),from=new Date(range.from+'T12:00:00Z'),through=new Date(range.through+'T12:00:00Z');
    function fmt(date,options){return date.toLocaleDateString('en-US',Object.assign({timeZone:'UTC'},options));}
    var sameYear=from.getUTCFullYear()===through.getUTCFullYear(),sameMonth=sameYear&&from.getUTCMonth()===through.getUTCMonth();
    var label=sameMonth?fmt(from,{month:'short',day:'numeric'})+'–'+through.getUTCDate()+', '+through.getUTCFullYear():fmt(from,{month:'short',day:'numeric',year:sameYear?undefined:'numeric'})+'–'+fmt(through,{month:'short',day:'numeric',year:'numeric'});
    var chapter=sources.filter(function(e){return Core.eventCategory(e)==='chapter';}),pool=chapter.length?chapter:sources;
    var lead=featured&&pool.indexOf(featured)>=0?featured:pool[0],rest=pool.filter(function(e){return e!==lead;});
    var subject,preheader;
    if(!lead){subject='ASME OSU: Upcoming events · '+label;preheader='What’s coming up with ASME at Ohio State.';}
    else{
      var when=subjectDay(lead,range.from,rest.length===0),suffix=(when?' '+when:'')+(rest.length?' + '+rest.length+' more event'+(rest.length===1?'':'s'):'');
      subject=clip(plainTitle(lead),65-suffix.length)+suffix;
      preheader=leadDetails(lead);
      for(var i=0;i<Math.min(rest.length,3);i++){
        var date=sourceShortDate(rest[i]),part=plainTitle(rest[i])+(date?' ('+date+')':''),next=preheader+(i?', ':preheader?' · Also ':'Also ')+part;
        if(next.length>100)break;preheader=next;
      }
      preheader=preheader||'What’s coming up with ASME at Ohio State.';
    }
    return {subject:subject,preheader:preheader,issueBar:'Biweekly Newsletter · '+label,from:range.from,through:range.through};
  }
  function nextIssue(state,dates){
    var next=Core.sanitizeState(state),f=next.fields,send=day(dates.send),from=day(dates.from),through=day(dates.through);
    if(!send)throw Error('Choose a planned send date.');
    if(from&&through&&from>through)throw Error('The Through date must be on or after From.');
    next.events=next.events.filter(function(e){var end=eventEnd(e);return !end||end>=send;});
    f['s-send-date']=send;f['s-issue-from']=from;f['s-issue-through']=through;
    f['s-subject']='';f['s-preheader']='';
    f['issue-bar-text']='Biweekly Newsletter · '+new Date(send+'T12:00:00Z').toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'});
    ['feat-title','feat-date','feat-dateISO','feat-location','feat-desc','feat-img-url','feat-img-alt','feat-btn-url'].forEach(function(key){f[key]='';});
    next.showFeatured=false;next.showFeatImg=false;next.featuredPractice=false;next.showAnnounce=false;
    // Spotlights and photo recaps belong to one issue; opportunities often run longer.
    next.sections.forEach(function(section){if(section.type==='spotlight'||section.type==='recap')section.enabled=false;});
    return next;
  }
  function digest(state){
    state=Core.sanitizeState(state);
    var f=state.fields||{},lines=[],safe=Core.safeUrl;
    if((state.events||[]).some(Core.isPracticeEvent)||state.featuredPractice)lines.push('PRACTICE CONTENT — DO NOT SEND','');
    lines.push(f['s-subject']||f['issue-bar-text']||'ASME update','');
    function eventLines(title,date,time,location,description,url){return[title,[date,time].filter(Boolean).join(' · '),location,description,safe(url)].filter(Boolean).join('\n');}
    function trim(value){return String(value||'').trim();}
    var parts={
      featured:function(){if(state.showFeatured&&f['feat-title'])lines.push(eventLines(f['feat-title'],f['feat-date'],'',f['feat-location'],f['feat-desc'],state.showFeatButton?f['feat-btn-url']:''),'');},
      events:function(){(state.events||[]).forEach(function(e){
        if(!Core.isFeaturedEvent(state,e))lines.push(eventLines(e.title,e.date,e.time,e.location,e.description,e.showLink?e.linkUrl:''),'');
      });},
      announce:function(){if(state.showAnnounce&&f['ann-quote'])lines.push(f['ann-title']||'Update',f['ann-quote'],'');},
      links:function(){var added=false;if(state.showLinks)[1,2,3].forEach(function(n){var url=safe(f['ql'+n+'-url']);if(url&&f['ql'+n+'-title']){lines.push(f['ql'+n+'-title']+': '+url);added=true;}});if(added)lines.push('');},
      spotlight:function(b){if(!trim(b.name))return;lines.push([trim(b.name)+(trim(b.role)?' — '+trim(b.role):''),trim(b.text),trim(b.btnText)?safe(b.btnUrl):''].filter(Boolean).join('\n'),'');},
      opportunities:function(b){var items=b.items.filter(function(item){return trim(item.title);});if(!items.length)return;lines.push(trim(b.heading)||'Opportunities');items.forEach(function(item){var meta=[trim(item.org),trim(item.deadline)?'due '+trim(item.deadline):''].filter(Boolean).join(', ');lines.push('• '+trim(item.title)+(meta?' ('+meta+')':'')+(safe(item.url)?': '+safe(item.url):''));});lines.push('');},
      recap:function(b){var body=[trim(b.heading),trim(b.caption),trim(b.linkText)?safe(b.linkUrl):''].filter(Boolean);if(body.length)lines.push(body.join('\n'),'');}
    };
    state.sections.forEach(function(section){if(Core.BUILT_IN_SECTIONS.indexOf(section.id)>=0)parts[section.id]();else if(section.enabled&&state.blocks[section.id])parts[section.type](state.blocks[section.id]);});
    return lines.join('\n').trim();
  }
  // This compact fingerprint is for local copy-status feedback, not security.
  function fingerprint(html){var a=2166136261,b=5381;for(var i=0;i<html.length;i++){a=Math.imul(a^html.charCodeAt(i),16777619);b=Math.imul(b,33)^html.charCodeAt(i);}return html.length+':'+(a>>>0).toString(16)+':'+(b>>>0).toString(16);}
  global.NewsletterWorkflows={issueWindow:issueWindow,windowEvents:windowEvents,issueSuggestions:issueSuggestions,day:day,chapterToday:chapterToday,addDays:addDays,eventEnd:eventEnd,imageHint:imageHint,planningChecks:planningChecks,inferDate:inferDate,nextIssue:nextIssue,digest:digest,fingerprint:fingerprint};
})(typeof window!=='undefined'?window:globalThis);

var htmlCopyRecord=null;
function readHTMLCopyRecord(){
  if(htmlCopyRecord)return htmlCopyRecord;
  try{var saved=JSON.parse(localStorage.getItem('asme_nl_html_copy')||'null');if(saved&&typeof saved.signature==='string'&&typeof saved.at==='string'&&!Number.isNaN(Date.parse(saved.at)))htmlCopyRecord=saved;}catch(error){}
  return htmlCopyRecord;
}
function rememberHTMLCopy(html){
  htmlCopyRecord={signature:NewsletterWorkflows.fingerprint(html),at:new Date().toISOString()};
  try{localStorage.setItem('asme_nl_html_copy',JSON.stringify(htmlCopyRecord));}catch(error){}
  syncHTMLCopyStatus();
}
function syncHTMLCopyStatus(){
  var line=document.getElementById('html-copy-freshness'),button=document.getElementById('checklist-primary');if(!line||!checklistCopyMode)return;
  var record=readHTMLCopyRecord(),changed=record&&record.signature!==NewsletterWorkflows.fingerprint(generateHTML());
  line.textContent=!record?'Copy HTML last, after pasting the subject and inbox preview.':changed?'Edited since you last copied HTML. Copy the updated HTML before pasting into Brevo.':'HTML unchanged since you copied '+new Date(record.at).toLocaleString()+'.';
  line.classList.toggle('copy-is-stale',Boolean(changed));
  button.textContent=changed?'Copy updated HTML':button.dataset.blocked==='true'?'Copy anyway':'Copy HTML';
}
function syncWorkflowHints(){
  document.querySelectorAll('[data-image-hint]').forEach(function(note){var input=document.getElementById(note.dataset.imageHint),message=input?NewsletterWorkflows.imageHint(input.value):'';note.textContent=message;note.hidden=!message;});
  if(document.getElementById('checklist-modal').classList.contains('open'))syncHTMLCopyStatus();
}
function issueDatesChanged(){render();}
function useIssueDatesInCalendar(){
  var from=g('s-issue-from'),through=g('s-issue-through');
  if(!from&&!through){setWorkspaceView('edit');switchTabByName('issue');document.getElementById('issue-planning').open=true;document.getElementById('s-issue-from').focus();return;}
  document.getElementById('calendar-preview-year').value='';calendarPreviewYear='';
  document.getElementById('calendar-from').value=from;document.getElementById('calendar-to').value=through;applyCalendarPreview(false);
}
function rememberWorkflowFocus(){var active=document.activeElement,menu=active&&active.closest('.toolbar-menu');lastFocusedBeforeModal=menu?menu.querySelector('summary'):active;}
function openNextIssue(){
  var W=NewsletterWorkflows,today=W.chapterToday(),last=W.day(g('s-send-date')),send=last?W.addDays(last,14):today;if(send<today)send=today;
  document.getElementById('next-send').value=send;document.getElementById('next-from').value=send;document.getElementById('next-through').value=W.addDays(send,13);
  var mode=document.querySelector('input[name="new-issue-mode"][value="continue"]');if(mode)mode.checked=true;
  rememberWorkflowFocus();document.getElementById('next-issue-modal').classList.add('open');previewNextIssue();document.getElementById('next-send').focus();
}
function closeNextIssue(){document.getElementById('next-issue-modal').classList.remove('open');if(lastFocusedBeforeModal)lastFocusedBeforeModal.focus();}
function nextIssueDates(){return{send:g('next-send'),from:g('next-from'),through:g('next-through')};}
function newIssueMode(){var checked=document.querySelector('input[name="new-issue-mode"]:checked');return checked?checked.value:'continue';}
function previewNextIssue(){
  var blank=newIssueMode()==='blank';
  document.querySelectorAll('#next-issue-modal .workflow-body > .field, #next-issue-modal .workflow-body > .field-row').forEach(function(node){node.hidden=blank;});
  document.getElementById('next-issue-apply').textContent=blank?'Start blank issue':'Create next issue';
  if(blank){document.getElementById('next-issue-summary').textContent='The current issue is saved for Undo, then the editor starts empty with your organization defaults.';document.getElementById('next-issue-apply').disabled=false;return;}
  try{var next=NewsletterWorkflows.nextIssue(collectState(),nextIssueDates()),unknown=next.events.filter(function(e){return !NewsletterWorkflows.day(e.dateISO);}).length;
    document.getElementById('next-issue-summary').textContent=(events.length-next.events.length)+' dated event(s) removed; '+next.events.length+' retained'+(unknown?' ('+unknown+' without a calendar date; review these)':'')+'. Branding, design and quick links stay. Subject and featured content are cleared; the announcement is kept but switched off for review. A recovery copy of your current issue is saved before applying.';
    document.getElementById('next-issue-apply').disabled=false;
  }catch(error){document.getElementById('next-issue-summary').textContent=error.message;document.getElementById('next-issue-apply').disabled=true;}
}
function startNextIssue(){
  if(newIssueMode()==='blank'){closeNextIssue();startBlankIssue();return;}
  try{var next=NewsletterWorkflows.nextIssue(collectState(),nextIssueDates());if(!backupCurrentDraft('Before starting next issue')){document.getElementById('next-issue-summary').textContent='Could not save a recovery copy. Export a draft backup or free browser storage before starting the next issue.';return;}applyState(next);document.getElementById('edit-feedback').hidden=false;document.getElementById('edit-feedback-text').textContent='Next issue created. Previous draft saved for Undo.';closeNextIssue();setWorkspaceView('edit');switchTabByName('issue');document.getElementById('s-subject').focus();}
  catch(error){document.getElementById('next-issue-summary').textContent=error.message;}
}
function openChatDigest(){
  rememberWorkflowFocus();document.getElementById('chat-digest-text').value=NewsletterWorkflows.digest(collectState());document.getElementById('chat-digest-status').textContent='';document.getElementById('chat-digest-modal').classList.add('open');var text=document.getElementById('chat-digest-text');text.focus();text.setSelectionRange(0,0);text.scrollTop=0;
}
function closeChatDigest(){document.getElementById('chat-digest-modal').classList.remove('open');if(lastFocusedBeforeModal)lastFocusedBeforeModal.focus();}
function copyChatDigest(){copyTextSafely(g('chat-digest-text'),function(){document.getElementById('chat-digest-status').textContent='Event digest copied. Paste and review it in your chat app; nothing was sent.';},function(){document.getElementById('chat-digest-status').textContent='Could not copy. Select the message text and copy it manually.';});}


var prepareIssueSources=[],prepareIssueSelected=new Set(),prepareIssueBase='',prepareIssueGeneration=0,prepareIssueSuggested={subject:'',preheader:'',issueBar:''},prepareFeaturedTouched=false;
async function openPrepareIssue(){
  rememberWorkflowFocus();var generation=++prepareIssueGeneration;
  prepareIssueBase=JSON.stringify(collectState());prepareIssueSources=[];prepareIssueSelected.clear();prepareIssueSuggested={subject:'',preheader:'',issueBar:''};prepareFeaturedTouched=false;
  var today=NewsletterWorkflows.chapterToday(),saved=NewsletterWorkflows.day(g('s-send-date'));
  document.getElementById('prepare-start').value=saved&&saved>=today?saved:today;
  ['prepare-subject','prepare-preheader','prepare-issue-bar'].forEach(function(id){document.getElementById(id).value='';});
  document.getElementById('prepare-keep-events').checked=false;
  document.getElementById('prepare-announce').value=announcementIsSample()?'off':'review';
  document.getElementById('prepare-issue-modal').classList.add('open');
  document.getElementById('prepare-start').focus();
  document.getElementById('prepare-events').textContent='Loading calendar events…';document.getElementById('prepare-apply').disabled=true;
  if(!calendarCurrentFeed||calendarLoadPending)await loadCalendarEvents(false);
  if(generation!==prepareIssueGeneration)return;
  refreshPrepareIssue();
}
function announcementIsSample(){return NewsletterStarters.starterFindings(collectState()).some(function(finding){return finding.section==='announce';});}
function closePrepareIssue(){prepareIssueGeneration++;document.getElementById('prepare-issue-modal').classList.remove('open');if(lastFocusedBeforeModal)lastFocusedBeforeModal.focus();}
function prepareEventRow(source,index,checked){
  var info=calendarDateParts(source),imported=findImportedEventForCalendar(source);
  return '<label class="prepare-event"><input type="checkbox"'+(checked?' checked':'')+' data-prepare-index="'+index+'" onchange="selectPrepareEvent('+index+',this.checked)"><span><strong>'+escHtml(source.title)+'</strong><small>'+escHtml(info.date+' · '+info.time)+(imported?' · Current newsletter copy kept':'')+'</small></span></label>';
}
function refreshPrepareIssue(){
  try{
    prepareIssueSources=NewsletterWorkflows.windowEvents(calendarAllEvents,g('prepare-start'),calendarTimeZone);
    prepareFeaturedTouched=false;
    var chapter=[],university=[];
    prepareIssueSources.forEach(function(source,index){(Core.eventCategory(source)==='university'?university:chapter).push(index);});
    prepareIssueSelected=new Set(chapter.map(function(index){return prepareIssueSources[index].id;}));
    document.getElementById('prepare-events').innerHTML=prepareIssueSources.length?
      chapter.map(function(index){return prepareEventRow(prepareIssueSources[index],index,true);}).join('')+
      (university.length?'<p class="prepare-group-label">Ohio State dates <span>Not selected — tick one only if members need it</span></p>'+university.map(function(index){return prepareEventRow(prepareIssueSources[index],index,false);}).join(''):''):
      '<p class="calendar-status">No events found in this two-week window. Choose another start date or refresh Calendar.</p>';
    updatePrepareIssue();
  }catch(error){document.getElementById('prepare-summary').textContent=error.message;document.getElementById('prepare-apply').disabled=true;}
}
function selectPrepareEvent(index,checked){var source=prepareIssueSources[index];if(!source)return;if(checked)prepareIssueSelected.add(source.id);else prepareIssueSelected.delete(source.id);updatePrepareIssue();}
function currentFeaturedInWindow(from,through){
  if(!showFeatured||!g('feat-title').trim())return false;
  var date=NewsletterWorkflows.day(g('feat-dateISO'))||NewsletterWorkflows.inferDate(g('feat-date'),from);
  return Boolean(date&&date>=from&&date<=through);
}
function syncPrepareFeatured(selected,range){
  var select=document.getElementById('prepare-featured'),previous=select.value;
  var options=selected.map(function(source){return {value:'event:'+source.id,label:source.title};});
  if(showFeatured&&g('feat-title').trim())options.push({value:'keep',label:'Keep current: '+g('feat-title').trim()});
  options.push({value:'none',label:'No featured event'});
  select.innerHTML=options.map(function(option){return '<option value="'+escHtml(option.value)+'">'+escHtml(option.label)+'</option>';}).join('');
  var values=options.map(function(option){return option.value;});
  if(prepareFeaturedTouched&&values.indexOf(previous)>=0){select.value=previous;return;}
  var tagged=selected.find(function(source){return source.featured;}),chapter=selected.find(function(source){return Core.eventCategory(source)==='chapter';});
  select.value=currentFeaturedInWindow(range.from,range.through)?'keep':tagged?'event:'+tagged.id:chapter?'event:'+chapter.id:'none';
}
function preparedFeaturedSource(selected){
  var value=document.getElementById('prepare-featured').value;
  return value.indexOf('event:')===0?selected.find(function(source){return 'event:'+source.id===value;})||null:null;
}
function updatePrepareIssue(){
  var selected=prepareIssueSources.filter(function(e){return prepareIssueSelected.has(e.id);}),range;
  try{range=NewsletterWorkflows.issueWindow(g('prepare-start'));}catch(error){range={from:'',through:''};}
  syncPrepareFeatured(selected,range);
  var suggestion=NewsletterWorkflows.issueSuggestions(selected,g('prepare-start'),preparedFeaturedSource(selected));
  [['prepare-subject','subject'],['prepare-preheader','preheader'],['prepare-issue-bar','issueBar']].forEach(function(pair){
    var input=document.getElementById(pair[0]);if(!input.value||input.value===prepareIssueSuggested[pair[1]])input.value=suggestion[pair[1]];
  });
  prepareIssueSuggested=suggestion;
  var from=Date.parse(suggestion.from+'T12:00:00Z'),through=Date.parse(suggestion.through+'T12:00:00Z'),feed=calendarCurrentFeed||{},coverageFrom=Date.parse(feed.windowStart),coverageThrough=Date.parse(feed.windowEnd);
  var warning=calendarIsFictional?'Practice calendar: these are fictional events. ':(!calendarFeedLoaded?'Calendar could not be verified. ':Number.isFinite(coverageFrom)&&Number.isFinite(coverageThrough)&&(from<coverageFrom||through>=coverageThrough)?'Some dates are outside the saved calendar’s coverage. ':'');
  var featuredChoice=document.getElementById('prepare-featured').value;
  document.getElementById('prepare-window').textContent=suggestion.issueBar.replace('Biweekly Newsletter · ','')+' · 14 days';
  document.getElementById('prepare-summary').textContent=warning+(prepareIssueSources.length&&!prepareIssueSources.some(function(e){return Core.eventCategory(e)==='chapter';})?'No ASME events in these two weeks. Choose a later start date, or tick an Ohio State date. ':'')+selected.length+' event'+(selected.length===1?'':'s')+' selected. '+(document.getElementById('prepare-keep-events').checked?'Other current events stay.':'The current event list will be replaced.')+(featuredChoice==='none'?' Featured is turned off.':featuredChoice==='keep'?' Featured stays as it is.':' Featured uses the chosen event.')+' Undo restores this draft.';
  document.getElementById('prepare-summary').classList.toggle('copy-is-stale',Boolean(warning));
  var button=document.getElementById('prepare-apply');button.textContent='Fill issue ('+selected.length+' event'+(selected.length===1?'':'s')+')';button.disabled=!selected.length;
}
function featuredFieldsFromEvent(event){
  return {fields:{"feat-title":event.title,"feat-dateISO":event.dateISO||"","feat-date":[event.date,event.time].filter(Boolean).join(" · "),"feat-location":event.location,"feat-desc":event.description,"feat-btn-text":event.linkText||"Learn More","feat-btn-url":event.linkUrl||"","feat-img-url":event.imgUrl||"","feat-img-alt":event.imgAlt||""},
    showFeatImg:Boolean(event.showImg),showFeatButton:Boolean(event.showLink),practice:Core.isPracticeEvent(event)};
}
function applyPreparedIssue(){
  var summary=document.getElementById('prepare-summary');
  if(JSON.stringify(collectState())!==prepareIssueBase){summary.textContent='The draft changed while this review was open. Close and reopen Auto-fill issue to use the latest draft.';return;}
  var selected=prepareIssueSources.filter(function(e){return prepareIssueSelected.has(e.id);});if(!selected.length)return;
  var subject=g('prepare-subject').trim(),preheader=g('prepare-preheader').trim(),issueBar=g('prepare-issue-bar').trim();
  if(!subject||!issueBar){summary.textContent='Add a subject line and newsletter date before filling the issue.';document.getElementById(!subject?'prepare-subject':'prepare-issue-bar').focus();return;}
  if(!backupCurrentDraft('Before preparing issue')){summary.textContent='Could not save a recovery copy. Export a draft backup or free browser storage before filling the issue.';return;}
  try{
    var state=Core.sanitizeState(collectState()),current=state.events,chosen=[],ids=new Set(),bySource={};
    selected.forEach(function(source){var match=findImportedEventForCalendar(source),event=match?current.find(function(e){return e.id===match.id;}):null;
      if(!event){var id=Core.nextEventId(current.concat(chosen),100);event=Core.calendarEventToNewsletter(Object.assign({},source,{url:calendarIsFictional?'':source.url||calendarSourceUrl,practice:calendarIsFictional||source.practice}),id,calendarTimeZone);}
      bySource[source.id]=event;
      if(!ids.has(event.id)){chosen.push(event);ids.add(event.id);}
    });
    if(document.getElementById('prepare-keep-events').checked)chosen=chosen.concat(current.filter(function(e){return !ids.has(e.id);}));
    if(autoSortEvents)chosen=chosen.map(function(e,i){return{event:e,index:i};}).sort(function(a,b){var difference=eventDateValue(a.event)-eventDateValue(b.event);return Number.isNaN(difference)||difference===0?a.index-b.index:difference;}).map(function(item){return item.event;});
    state.events=chosen;state.fields['s-subject']=subject;state.fields['s-preheader']=preheader;state.fields['issue-bar-text']=issueBar;
    state.fields['s-send-date']=prepareIssueSuggested.from;state.fields['s-issue-from']=prepareIssueSuggested.from;state.fields['s-issue-through']=prepareIssueSuggested.through;
    var featuredSource=preparedFeaturedSource(selected),choice=document.getElementById('prepare-featured').value;
    if(featuredSource){var featured=featuredFieldsFromEvent(bySource[featuredSource.id]);Object.assign(state.fields,featured.fields);state.showFeatured=true;state.showFeatImg=featured.showFeatImg;state.showFeatButton=featured.showFeatButton;state.featuredPractice=featured.practice;}
    else if(choice==='none')state.showFeatured=false;
    if(document.getElementById('prepare-announce').value==='off')state.showAnnounce=false;
    applyState(state);calendarSelected.clear();renderCalendarList();
    document.getElementById('edit-feedback').hidden=false;document.getElementById('edit-feedback-text').textContent='Issue prepared with '+selected.length+' selected calendar event'+(selected.length===1?'':'s')+'. Review the other sections before copying.';
    closePrepareIssue();setWorkspaceView('edit');switchTabByName('events');document.getElementById('event-count').focus();
  }catch(error){summary.textContent='Could not prepare this issue: '+error.message;}
}
