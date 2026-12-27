var Core=window.NewsletterCore;
var featuredPractice=false;
var sections=null,blocks={},nextId=100,showFeatured=true,showAnnounce=true,showLinks=true,showFeatImg=false,showFeatButton=true,activeTheme="light";
var calendarEvents=[],calendarAllEvents=[],calendarCurrentFeed=null,calendarChapterFeed=null,calendarLoadNotice="",calendarLoadPending=false,calendarPreviewYear="",calendarIsFictional=false,calendarLoadGeneration=0,calendarTimeZone="America/New_York",calendarSourceUrl="",calendarFeedLoaded=false;
var calendarSelected=new Set();
var sidebarLayout=null;
var lastFocusedBeforeModal=null;
var autoSortEvents=true,previewMode="desktop",darkSimulation=false;
function getEmailWidth(){var width=g("email-width");return ["600","680","760"].indexOf(width)>=0?width:"680";}
function setEditorTheme(theme){
  var dark=theme==="dark";
  document.documentElement.dataset.editorTheme=dark?"dark":"light";
  var button=document.getElementById("editor-theme-btn");
  button.setAttribute("aria-pressed",String(dark));
  document.getElementById("editor-theme-icon").innerHTML=dark?'<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42"/></svg>':'<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 8.5 8.5 0 1 0 20.5 14.5Z"/></svg>';
  document.getElementById("editor-theme-text").textContent=dark?"Light":"Dark";
  button.setAttribute("aria-label",dark?"Switch to light editor mode":"Switch to dark editor mode");
  button.title=dark?"Switch to light editor mode":"Switch to dark editor mode";
  try{localStorage.setItem("asme_nl_editor_theme",dark?"dark":"light");}catch(error){}
}
function toggleEditorTheme(){setEditorTheme(document.documentElement.dataset.editorTheme==="dark"?"light":"dark");}
var ASME_ORG_DEFAULTS={
  "ql1-title":"Join ASME","ql1-sub":"Access events and opportunities.","ql1-btn":"Join Now","ql1-url":"https://org.osu.edu/asme/join/",
  "ql2-title":"Calendar","ql2-sub":"See all upcoming events.","ql2-btn":"See Events","ql2-url":"https://org.osu.edu/asme/calendar/",
  "ql3-title":"Sponsor Us","ql3-sub":"Reach ME students at OSU.","ql3-btn":"Partner","ql3-url":"https://org.osu.edu/asme/sponsor-asme/",
  "footer-name":"Ohio State ASME","footer-addr":Core.CHAPTER_MAILING_ADDRESS,"s-mirror-link":"",
  "s-logo":"https://img.mailinblue.com/11115816/images/content_library/original/6a5740d5d5fa2e1f36b1638d.png",
  "s-logo-light":"https://img.mailinblue.com/11115816/images/content_library/original/6a574002fc35afde1ddd649a.png",
  "s-website":"https://org.osu.edu/asme/","s-ig-url":"https://www.instagram.com/asmeohiostate/","s-ig-handle":"@asmeohiostate",
  "s-li-url":"https://www.linkedin.com/company/asme-osu/","s-gm-url":"https://groupme.com/join_group/95825283/iaBgk5Ld","s-unsub":"{{ unsubscribe }}"
};
var ORG_DEFAULT_FIELD_IDS=Object.keys(ASME_ORG_DEFAULTS);
var events=NewsletterStarters.firstRun().events;
var EVENT_TYPES={
  event:{label:"Event",accent:"blue"},
  gbm:{label:"GBM",accent:"red"},
  workshop:{label:"Workshop",accent:"blue"},
  social:{label:"Social",accent:"green"},
  info:{label:"Info Session",accent:"gold"},
  tour:{label:"Tour",accent:"blue"}
};
var THEMES={
  navy:{name:"Navy Dark",bg:"#071426",headerBg:"#0f3460",featuredBg:"#0f3460",footerBg:"#0f3460",bodyBg:"#0d1f38",cardBg:"#162d52",cardBorder:"rgba(255,255,255,0.08)",buttonBg:"#0f3460",accent:"#ba0c2f",title:"#ffffff",text:"#d8e2ee",muted:"#a8c4e0",subtle:"#b8c5d4",soft:"#94a3b8",faint:"#94a3b8",border:"rgba(255,255,255,0.14)",tag:"#ff9aae",buttonText:"#ffffff"},
  light:{name:"Light",bg:"#e8ecef",headerBg:"#ffffff",featuredBg:"#ffffff",footerBg:"#f1f3f5",bodyBg:"#ffffff",cardBg:"#ffffff",cardBorder:"#d9dfe5",buttonBg:"#edf0f3",accent:"#ba0c2f",title:"#20262d",text:"#35414c",muted:"#4f5e6b",subtle:"#44525f",soft:"#63717e",faint:"#596775",border:"#cfd6dd",tag:"#9f0a28",buttonText:"#ffffff"},
  slate:{name:"Slate",bg:"#0e1117",headerBg:"#1c2333",featuredBg:"#1c2333",footerBg:"#1c2333",bodyBg:"#161b27",cardBg:"#1e2a3a",cardBorder:"rgba(255,255,255,0.08)",buttonBg:"#1c2333",accent:"#ba0c2f",title:"#ffffff",text:"#d8e2ee",muted:"#a8c4e0",subtle:"#b8c5d4",soft:"#94a3b8",faint:"#94a3b8",border:"rgba(255,255,255,0.14)",tag:"#ff9aae",buttonText:"#ffffff"},
  dark:{name:"Dark",bg:"#111111",headerBg:"#1a1a1a",featuredBg:"#1a1a1a",footerBg:"#1a1a1a",bodyBg:"#141414",cardBg:"#1f1f1f",cardBorder:"rgba(255,255,255,0.08)",buttonBg:"#1a1a1a",accent:"#ba0c2f",title:"#ffffff",text:"#d8e2ee",muted:"#a8c4e0",subtle:"#b8c5d4",soft:"#94a3b8",faint:"#94a3b8",border:"rgba(255,255,255,0.14)",tag:"#ff9aae",buttonText:"#ffffff"},
  osu:{name:"OSU Red",bg:"#0a0a0a",headerBg:"#1a0000",featuredBg:"#1a0000",footerBg:"#1a0000",bodyBg:"#0f0000",cardBg:"#1c0000",cardBorder:"rgba(255,255,255,0.08)",buttonBg:"#1a0000",accent:"#ba0c2f",title:"#ffffff",text:"#d8e2ee",muted:"#a8c4e0",subtle:"#b8c5d4",soft:"#94a3b8",faint:"#94a3b8",border:"rgba(255,255,255,0.14)",tag:"#ff9aae",buttonText:"#ffffff"}
};

function shouldShowBuilderShortcut(hostname,pathname,isEmbedded){
  if(isEmbedded)return true;
  var hosted=String(hostname||"").toLowerCase()==="asme-osu.github.io";
  var builderPath=/^\/ASME-Newsletter-Builder(?:\/|$)/i.test(String(pathname||""));
  return !(hosted&&builderPath);
}

function updateBuilderShortcutVisibility(){
  var shortcut=document.getElementById("builder-shortcut");if(!shortcut)return;
  shortcut.hidden=!shouldShowBuilderShortcut(window.location.hostname,window.location.pathname,window.self!==window.top);
}

function getActiveLogoUrl(){
  var defaultLogo=Core.safeUrl(g("s-logo"));
  var lightLogo=Core.safeUrl(g("s-logo-light"));
  return activeTheme==="light"&&lightLogo?lightLogo:defaultLogo;
}

function getOrganizationDefaults(){
  try{
    var saved=JSON.parse(localStorage.getItem("asme_nl_org_defaults")||"null");
    return saved&&typeof saved==="object"?Object.assign({},ASME_ORG_DEFAULTS,saved):Object.assign({},ASME_ORG_DEFAULTS);
  }catch(error){return Object.assign({},ASME_ORG_DEFAULTS);}
}
function applyOrganizationDefaults(profile){
  ORG_DEFAULT_FIELD_IDS.forEach(function(id){var el=document.getElementById(id);if(el&&Object.prototype.hasOwnProperty.call(profile,id)){if(el.type==="checkbox"){el.checked=profile[id]==="1";el.value="1";}else el.value=id==="footer-addr"?Core.upgradeMailingAddress(profile[id]):String(profile[id]||"");}});
}
function saveOrganizationDefaults(){
  var profile={};ORG_DEFAULT_FIELD_IDS.forEach(function(id){profile[id]=g(id);});
  try{localStorage.setItem("asme_nl_org_defaults",JSON.stringify(profile));alert("Organization defaults saved for future issues on this browser.");}catch(error){alert("Defaults could not be saved in this browser.");}
  render();
}
function restoreAsmeDefaults(){
  if(!confirm("Restore the official ASME branding, links, footer, and GroupMe defaults?"))return;
  backupCurrentDraft("Before restoring ASME defaults");
  applyOrganizationDefaults(ASME_ORG_DEFAULTS);
  try{localStorage.setItem("asme_nl_org_defaults",JSON.stringify(ASME_ORG_DEFAULTS));}catch(error){}
  render();
}

window.onload=function(){
  initializeSectionTabs();showStep("write");var activeSection=document.querySelector('.tab-btn[aria-selected="true"]');if(activeSection)document.getElementById("section-select").value=activeSection.getAttribute("aria-controls").slice(4);
  updateBuilderShortcutVisibility();
  setFields(NewsletterStarters.firstRun().fields);
  applyOrganizationDefaults(getOrganizationDefaults());
  try{setEditorTheme(localStorage.getItem("asme_nl_editor_theme"));}catch(error){setEditorTheme("light");}
  try{seasonSkipped=localStorage.getItem(SEASON_SKIP_KEY)||"";}catch(error){}
  try{autoSortEvents=localStorage.getItem("asme_nl_auto_sort")!=="false";}catch(error){}
  syncAutoSortButton();
  buildThemeChips();
  restoreDraft(); // always populates; falls back to defaults if nothing saved
  renderTemplateList();
  renderNamedIssues();
  renderRevisionHistory();
  loadCalendarEvents(false);
  syncWorkspace();
  sidebarLayout=NewsletterLayout.create({main:document.getElementById("main"),editor:document.getElementById("editor"),handle:document.getElementById("sidebar-resizer"),storage:localStorage,media:compactWorkspace,isFullscreen:function(){return isFullscreen;}});
  document.addEventListener("keydown",function(event){
    var modal=document.querySelector(".modal-overlay.open");
    if(!modal)return;
    if(event.key==="Escape"){
      if(modal.id==="info-modal")closeInfoDialog();else if(modal.id==="prepare-issue-modal")closePrepareIssue();else if(modal.id==="next-issue-modal")closeNextIssue();else if(modal.id==="semester-modal")closeSemesterPlan();else if(modal.id==="chat-digest-modal")closeChatDigest();else closeChecklist();
      return;
    }
    if(event.key==="Tab"){
      var focusable=Array.prototype.slice.call(modal.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),textarea:not([disabled]),select:not([disabled]),summary,[tabindex]:not([tabindex="-1"])'));
      if(!focusable.length)return;
      var first=focusable[0],last=focusable[focusable.length-1];
      if(event.shiftKey&&(document.activeElement===first||!focusable.includes(document.activeElement))){event.preventDefault();last.focus();}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
    }
  });
};

function openInfoDialog(){
  lastFocusedBeforeModal=document.activeElement;
  var toolbar=lastFocusedBeforeModal&&lastFocusedBeforeModal.closest(".toolbar-menu");
  if(toolbar)lastFocusedBeforeModal=toolbar.querySelector("summary");
  document.getElementById("info-modal").classList.add("open");
  document.querySelector("#info-modal .modal").scrollTop=0;
  setTimeout(function(){document.getElementById("info-title").focus();},0);
}

function openGuideSection(name){
  closeInfoDialog();setWorkspaceView("edit");switchTabByName(name);
  var panel=document.getElementById("tab-"+name);panel.scrollIntoView({block:"start"});
  var target=name==='calendar'?document.getElementById('calendar-search'):panel.querySelector('input,button');if(target)target.focus();
}
function openGuideStep(step){
  closeInfoDialog();switchStep(step);
  if(compactWorkspace.matches){var button=document.querySelector(".step-btn.active");if(button)button.focus();}
}
function closeInfoDialog(){
  document.getElementById("info-modal").classList.remove("open");
  if(lastFocusedBeforeModal&&lastFocusedBeforeModal.focus)lastFocusedBeforeModal.focus();
}

function buildThemeChips(){
  var r=document.getElementById("theme-row");
  var selectableThemes=["light","navy"];
  var selectedMode=activeTheme==="light"?"light":"navy";
  r.innerHTML=selectableThemes.map(function(k){
    var t=THEMES[k],selected=k===selectedMode;
    return '<button type="button" class="theme-chip '+(selected?'selected':'')+'" aria-pressed="'+selected+'" onclick="setTheme(\''+k+'\')"><span class="theme-swatch" aria-hidden="true" style="background:'+t.headerBg+';"><i style="background:'+t.title+';"></i></span><span>'+t.name+'</span><svg class="theme-selection" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg></button>';
  }).join("");
  buildEmailThemes();
  var note=document.getElementById("theme-mode-note");
  if(note){
    var legacy=activeTheme!=="light"&&activeTheme!=="navy";
    note.textContent=legacy?
      "This saved draft uses the retired "+THEMES[activeTheme].name+" theme. Choose Light or Navy Dark to update it.":
      "Light is recommended for readability. Use Navy Dark when you want a darker presentation.";
  }
}
function buildEmailThemes(){
  var row=document.getElementById("email-theme-row");if(!row)return;
  var selected=g("s-email-theme"),season=seasonSuggestion(),suggested=season.id;
  // Rebuild only when something shown here changed, so typing elsewhere never moves focus.
  var key=[selected,activeTheme,suggested,season.planned,getActiveLogoUrl()].join("|");if(row.dataset.key===key)return;row.dataset.key=key;
  row.innerHTML=NewsletterThemes.LIST.map(function(theme){
    var on=theme.id===selected,art=['top','bottom'].map(function(piece){return NewsletterThemes.artUrl(theme.id,activeTheme,piece,true);}),fits=theme.id&&theme.id===suggested;
    return '<button type="button" class="email-theme '+(on?'selected':'')+'" aria-pressed="'+on+'" data-email-theme="'+theme.id+'"><span class="email-theme-art" style="background:'+(art[0]?'url(\''+art[0]+'\') right top / 42% auto no-repeat,url(\''+art[1]+'\') left bottom / 42% auto no-repeat,':'')+NewsletterThemes.colors(THEMES[activeTheme],activeTheme,theme.id).headerBg+';"><img src="'+escHtml(NewsletterThemes.logo(getActiveLogoUrl(),true).url)+'" alt="">'+'</span><span class="email-theme-name">'+theme.name+(fits?'<small>'+(season.planned?'Fits your send date':'Fits this time of year')+'</small>':'')+'</span></button>';
  }).join("");
}
function setEmailTheme(id){
  if(!id)skipSeason();
  document.getElementById("s-email-theme").value=id;buildEmailThemes();render();
  var button=document.querySelector('[data-email-theme="'+id+'"]');if(button)button.focus();
}
document.addEventListener("click",function(event){var button=event.target.closest("[data-email-theme]");if(button)setEmailTheme(button.dataset.emailTheme);});
/* ── SEASONAL PROMPT ── Offers the theme for the planned send date, or for today when that date is missing or past.
   It never changes the email by itself. "Not this time", or choosing Standard, is remembered for this issue only. */
var SEASON_SKIP_KEY="asme_nl_season_skip",seasonSkipped="";
function seasonSuggestion(){
  var today=NewsletterWorkflows.chapterToday(),send=Core.normalizeDateISO(g("s-send-date")),planned=send>=today;
  return {id:NewsletterThemes.suggest(planned?send:today),planned:planned,date:planned?send:today};
}
function seasonKey(season){return season.id+"|"+(currentIssueKey()||season.date.slice(0,7));}
function skipSeason(){
  var season=seasonSuggestion();if(!season.id)return;
  seasonSkipped=seasonKey(season);try{localStorage.setItem(SEASON_SKIP_KEY,seasonSkipped);}catch(error){}
}
function syncSeasonPrompt(){
  var box=document.getElementById("season-prompt"),season=seasonSuggestion(),starter=document.getElementById("starter-notice");
  // Auto-fill starts a new issue, so wait until the sample issue is gone.
  var waiting=!starter.hidden&&starter.dataset.action==="autofill";
  box.hidden=!season.id||!!g("s-email-theme")||waiting||seasonSkipped===seasonKey(season);if(box.hidden)return;
  var theme=NewsletterThemes.get(season.id),art=document.getElementById("season-prompt-art"),src=NewsletterThemes.artUrl(theme.id,activeTheme,"end",true);
  if(art.getAttribute("src")!==src)art.src=src;
  art.style.background=NewsletterThemes.colors(THEMES[activeTheme],activeTheme,theme.id).bodyBg;
  var when=season.planned?"an issue going out "+new Date(season.date+"T12:00:00Z").toLocaleDateString("en-US",{month:"long",day:"numeric",timeZone:"UTC"}):"this time of year";
  var text=theme.name+" artwork fits "+when+".",label=document.getElementById("season-prompt-text");if(label.textContent!==text)label.textContent=text;
  document.getElementById("season-prompt-use").textContent="Use "+theme.name;
}
function answerSeasonPrompt(use){
  var id=seasonSuggestion().id;
  if(use&&id)mutateDraft("Before adding "+NewsletterThemes.get(id).name+" artwork",function(){document.getElementById("s-email-theme").value=id;});
  else skipSeason();
  buildEmailThemes();syncSeasonPrompt();
  var step=document.querySelector(".step-btn.active");if(step)step.focus();
}
function setTheme(k){if(k!=="light"&&k!=="navy")return;activeTheme=k;buildThemeChips();render();}

var workspaceView="edit",workspaceScroll={edit:0,preview:0};
var compactWorkspace=window.matchMedia("(max-width:1199px)");
function syncWorkspace(){
  if(sidebarLayout)sidebarLayout.refresh();
  document.getElementById("app").dataset.workspaceView=workspaceView;
  document.getElementById("preview-desktop-label").textContent=compactWorkspace.matches?"Fit width":"Desktop";
  document.getElementById("preview-desktop-btn").setAttribute("aria-label",compactWorkspace.matches?"Fit width preview":"Desktop preview");
  document.getElementById("workspace-edit").setAttribute("aria-pressed",String(workspaceView==="edit"));
  document.getElementById("workspace-preview").setAttribute("aria-pressed",String(workspaceView==="preview"));
  document.getElementById("topbar").inert=!!isFullscreen;
  document.getElementById("editor").inert=!!isFullscreen||(compactWorkspace.matches&&workspaceView!=="edit");
  document.getElementById("preview-panel").inert=compactWorkspace.matches&&workspaceView!=="preview"&&!isFullscreen;
}
function setWorkspaceView(view){
  if(view!=="edit"&&view!=="preview")return;
  var previous=document.getElementById(workspaceView==="edit"?"editor":"preview-panel");
  workspaceScroll[workspaceView]=previous.scrollTop;
  workspaceView=view;
  syncWorkspace();
  document.getElementById(view==="edit"?"editor":"preview-panel").scrollTop=workspaceScroll[view];
}
compactWorkspace.addEventListener("change",function(){
  var leavingFullscreen=isFullscreen;
  if(isFullscreen){isFullscreen=false;document.getElementById("preview-panel").classList.remove("fullscreen");document.getElementById("fullscreen-btn").textContent="Full Preview";workspaceView="preview";}
  syncWorkspace();
  if(leavingFullscreen&&compactWorkspace.matches)document.getElementById("workspace-preview").focus();
});
function closeToolbarMenus(focus){
  document.querySelectorAll(".toolbar-menu[open]").forEach(function(menu){menu.open=false;if(focus)menu.querySelector("summary").focus();});
}
document.addEventListener("click",function(event){
  var menu=event.target.closest(".toolbar-menu");
  document.querySelectorAll(".toolbar-menu[open]").forEach(function(other){if(other!==menu)other.open=false;});
  if(menu&&event.target.closest("button,a")){menu.open=false;var trigger=menu.querySelector("summary");if(menu.isConnected&&event.target.closest("button")&&!document.querySelector(".modal-overlay.open")&&(!document.activeElement||document.activeElement===document.body||menu.contains(document.activeElement)))trigger.focus();}
});
document.addEventListener("keydown",function(event){if(event.key==="Escape"){closeToolbarMenus(true);if(isFullscreen)toggleFullscreen();}});

function initializeSectionTabs(){
  var tabs=Array.from(document.querySelectorAll('.tab-btn'));
  tabs.forEach(function(tab,index){
    tab.id='section-tab-'+index;tab.tabIndex=tab.classList.contains('active')?0:-1;
    var panel=document.getElementById(tab.getAttribute('aria-controls'));
    panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',tab.id);
    tab.addEventListener('keydown',function(event){
      var next=index;
      if(event.key==='ArrowRight')next=(index+1)%tabs.length;
      else if(event.key==='ArrowLeft')next=(index+tabs.length-1)%tabs.length;
      else if(event.key==='Home')next=0;
      else if(event.key==='End')next=tabs.length-1;
      else return;
      event.preventDefault();var target=tabs[next];switchTab(target.getAttribute('aria-controls').slice(4),target);target.focus();
    });
  });
}

/* ── STEPS ── Plan → Write → Review → Send, plus Setup. Each step groups existing section panels. */
var STEP_DEFAULT_TAB={plan:"calendar",write:"events",review:"review",send:"send",setup:"design"},stepLastTab={},activeStep="write";
function stepOfTab(name){var btn=document.querySelector('.tab-btn[aria-controls="tab-'+name+'"]');return btn?btn.dataset.step:"write";}
function showStep(step){
  activeStep=step;
  document.querySelectorAll(".tab-btn").forEach(function(tab){tab.hidden=tab.dataset.step!==step;});
  var tabs=document.querySelector(".tabs");if(tabs)tabs.classList.toggle("single-section",document.querySelectorAll('.tab-btn[data-step="'+step+'"]').length<2);
  document.querySelectorAll(".step-btn").forEach(function(button){var on=button.dataset.step===step;button.classList.toggle("active",on);if(on)button.setAttribute("aria-current","step");else button.removeAttribute("aria-current");});
}
function switchStep(step){
  if(!STEP_DEFAULT_TAB[step])return;
  setWorkspaceView("edit");switchTabByName(stepLastTab[step]||STEP_DEFAULT_TAB[step]);
  var tab=document.querySelector('.tab-btn[aria-selected="true"]');if(tab&&!compactWorkspace.matches)tab.focus();
}
function switchTab(name,btn){
  closeToolbarMenus(false);
  stepLastTab[btn.dataset.step]=name;showStep(btn.dataset.step);
  document.querySelectorAll(".tab-panel").forEach(function(p){p.classList.remove("active");});
  document.querySelectorAll(".tab-btn").forEach(function(b){b.classList.remove("active");b.setAttribute("aria-selected","false");b.tabIndex=-1;});
  document.getElementById("tab-"+name).classList.add("active");
  btn.classList.add("active"); btn.setAttribute("aria-selected","true");btn.tabIndex=0;
  document.getElementById("section-select").value=name;
}
function editInboxField(field){
  if(field!=="s-subject"&&field!=="s-preheader")return;
  if(isFullscreen)toggleFullscreen();
  setWorkspaceView("edit");switchTabByName("issue");
  var target=document.getElementById(field);target.focus();target.scrollIntoView({block:"nearest"});
}
function switchTabByName(name){
  var btn=document.querySelector('.tab-btn[aria-controls="tab-'+name+'"]');
  if(btn) switchTab(name,btn);
}

function toggleSection(which){
  var map={featured:["showFeatured","toggle-featured"],announce:["showAnnounce","toggle-announce"],links:["showLinks","toggle-links"]};
  var info=map[which];
  if(which==="featured") showFeatured=!showFeatured;
  else if(which==="announce") showAnnounce=!showAnnounce;
  else if(which==="links") showLinks=!showLinks;
  var on=(which==="featured"?showFeatured:which==="announce"?showAnnounce:showLinks);
  var btn=document.getElementById(info[1]);
  btn.textContent=on?"On":"Off"; btn.className="btn btn-toggle "+(on?"on":"off");btn.setAttribute("aria-pressed",String(on));
  renderSectionList();render();
}

function toggleFeatImg(){
  showFeatImg=!showFeatImg;
  var btn=document.getElementById("toggle-feat-img");
  btn.textContent=showFeatImg?"On":"Off"; btn.className="btn btn-sm btn-toggle "+(showFeatImg?"on":"off");
  btn.setAttribute("aria-pressed",String(showFeatImg));
  document.getElementById("feat-img-fields").style.display=showFeatImg?"block":"none";
  render();
}

function toggleFeatButton(){
  showFeatButton=!showFeatButton;
  var btn=document.getElementById("toggle-feat-btn");
  btn.textContent=showFeatButton?"On":"Off";
  btn.className="btn btn-toggle "+(showFeatButton?"on":"off");
  btn.setAttribute("aria-pressed",String(showFeatButton));
  render();
}

var eventExpansion={};
function allocateEventId(){
  var used=new Set(events.map(function(event){return event.id;}));
  if(!Number.isSafeInteger(nextId)||nextId<100||nextId>=Number.MAX_SAFE_INTEGER-1)nextId=100;
  while(used.has(nextId)){
    nextId++;
    if(nextId>=Number.MAX_SAFE_INTEGER-1)nextId=100;
  }
  var id=nextId;nextId++;return id;
}
function addEvent(){
  backupCurrentDraft("Before adding event");
  var addedId=allocateEventId();eventExpansion[addedId]=true;
  events.push({id:addedId,date:"MON DD",title:"New Event",time:"",location:"",description:"Event description goes here.",eventType:"event",accent:"blue",showImg:false,imgUrl:"",imgAlt:"",showLink:false,linkUrl:"",linkText:"Learn More"});
  renderEventList(); render();document.getElementById("event-"+addedId+"-title").focus();
}
function removeEvent(id){
  var index=events.findIndex(function(e){return e.id===id;});
  backupCurrentDraft("Before removing event");events=events.filter(function(e){return e.id!==id;});delete eventExpansion[id];renderEventList();renderCalendarList();render();
  var next=events[Math.min(index,events.length-1)];
  var target=next?document.getElementById("event-"+next.id+"-summary"):document.querySelector('[onclick="addEvent()"]');if(target)target.focus();
}
function moveEvent(id,dir){
  var idx=events.findIndex(function(e){return e.id===id;});
  if(dir==="up"&&idx===0) return; if(dir==="down"&&idx===events.length-1) return;
  backupCurrentDraft("Before reordering event");
  setAutoSort(false);
  var swap=dir==="up"?idx-1:idx+1; var tmp=events[idx]; events[idx]=events[swap]; events[swap]=tmp;
  renderEventList(); render();
}
function updateEvent(id,field,value){
  var ev=events.find(function(e){return e.id===id;});
  if(ev)editEvent(ev,function(){
    if(field==="dateISO"){
      ev.dateISO=Core.normalizeDateISO(value);ev.endDateISO="";
      if(ev.dateISO){ev.date=new Date(ev.dateISO+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"UTC"}).toUpperCase();var label=document.getElementById("event-"+id+"-date");if(label)label.value=ev.date;}
    }else{ev[field]=value;}
  });
  if(field==="accent"||field==="eventType") renderEventList();
  render();
}

function eventDateValue(event){
  var raw=String(event.date||"").trim(),sourceDate=event.sourceStart?new Date(event.sourceStart):null,year=sourceDate&&!Number.isNaN(sourceDate.getTime())?sourceDate.getUTCFullYear():(new Date()).getFullYear();
  if(!/\b\d{4}\b/.test(raw))raw+=" "+year;
  var parsed=event.dateISO?Date.parse(event.dateISO+"T12:00:00"):Date.parse(raw);if(Number.isNaN(parsed))return Number.POSITIVE_INFINITY;
  var time=String(event.time||"").match(/\b(\d{1,2})(?::(\d{2}))?\s*(AM|PM)\b/i);
  if(time){var hours=Number(time[1])%12+(time[3].toUpperCase()==="PM"?12:0),minutes=Number(time[2]||0),date=new Date(parsed);date.setHours(hours,minutes,0,0);parsed=date.getTime();}
  return parsed;
}
function normalizedEventKey(event){return[String(event.title||"").trim().toLowerCase(),String(event.date||"").trim().toLowerCase()].join("|");}
function eventWarnings(event){
  var duplicate=events.some(function(other){return other.id!==event.id&&normalizedEventKey(other)===normalizedEventKey(event)&&event.title.trim()&&event.date.trim();});
  var conflict=events.some(function(other){return other.id!==event.id&&String(other.date||"").trim().toLowerCase()===String(event.date||"").trim().toLowerCase()&&String(other.time||"").trim().toLowerCase()===String(event.time||"").trim().toLowerCase()&&event.date.trim()&&event.time.trim();});
  return{duplicate:duplicate,conflict:conflict};
}
function sortEventsChronologically(showNotice){
  if(showNotice)backupCurrentDraft("Before sorting events");
  events=events.map(function(event,index){return{event:event,index:index};}).sort(function(a,b){var diff=eventDateValue(a.event)-eventDateValue(b.event);return Number.isNaN(diff)||diff===0?a.index-b.index:diff;}).map(function(item){return item.event;});
  renderEventList();render();
}
var eventEditRefreshTimer,eventPointerActive=false,pendingEventRefresh=null;
document.addEventListener('pointerdown',function(){eventPointerActive=true;},true);
function finishEventPointer(){eventPointerActive=false;if(pendingEventRefresh!==null){var sort=pendingEventRefresh;pendingEventRefresh=null;sortAfterEventEdit(sort);}}
document.addEventListener('pointerup',finishEventPointer,true);
document.addEventListener('pointercancel',finishEventPointer,true);
function sortAfterEventEdit(sortByDate){
  // Let Tab and pointer activation finish before replacing their destination.
  clearTimeout(eventEditRefreshTimer);
  if(eventPointerActive){pendingEventRefresh=sortByDate!==false;return;}
  eventEditRefreshTimer=setTimeout(function(){if(autoSortEvents&&sortByDate!==false)sortEventsChronologically(false);else renderEventList();},0);
}
function syncAutoSortButton(){
  var btn=document.getElementById("auto-sort-toggle"),once=document.getElementById("sort-events-once");
  if(btn){btn.textContent=autoSortEvents?"On":"Off";btn.className="btn btn-toggle "+(autoSortEvents?"on":"off")+" btn-sm";btn.setAttribute("aria-pressed",String(autoSortEvents));}
  if(once)once.hidden=autoSortEvents;
}
function setAutoSort(enabled){autoSortEvents=enabled;try{localStorage.setItem("asme_nl_auto_sort",String(autoSortEvents));}catch(error){}syncAutoSortButton();}
function toggleAutoSort(){setAutoSort(!autoSortEvents);if(autoSortEvents)sortEventsChronologically(true);}
// Run an edit to an event card, then carry it into Featured when that card is the featured event.
function editEvent(event,change){
  var state=collectState(),before=Object.assign({},event);change();
  var patch=Core.featuredUpdates(state,before,event);if(!patch)return;
  setFields(patch.fields);
  if(showFeatImg!==patch.showFeatImg)toggleFeatImg();
  if(showFeatButton!==patch.showFeatButton)toggleFeatButton();
}
function toggleEventLink(id){
  var ev=events.find(function(e){return e.id===id;});
  if(!ev) return; editEvent(ev,function(){ev.showLink=!ev.showLink;}); renderEventList(); render();
}
function toggleEventImg(id){
  var ev=events.find(function(e){return e.id===id;});
  if(!ev) return; editEvent(ev,function(){ev.showImg=!ev.showImg;}); renderEventList(); render();
}

function renderEventList(){
  var list=document.getElementById("event-list");
  var active=document.activeElement,focusId=list.contains(active)?active.id:null;
  var selection=focusId&&typeof active.selectionStart==='number'?[active.selectionStart,active.selectionEnd]:null;
  list.querySelectorAll('details[data-event-id]').forEach(function(card){eventExpansion[card.dataset.eventId]=card.open;});
  document.getElementById("event-count").textContent=events.length+" event"+(events.length!==1?"s":"");
  list.innerHTML=events.map(function(ev,i){
    var eventType=EVENT_TYPES[ev.eventType]?ev.eventType:"event";
    var warnings=eventWarnings(ev);
    var calendarSource=calendarFeedLoaded&&ev.sourceEventId?findCalendarEventForImported(ev):null;
    var calendarUpdate=calendarSource&&calendarImportNeedsUpdate(ev,calendarSource);
    var sourceStatus=calendarSourceStatus(ev);
    var calendarMissing=sourceStatus==="missing";
    var calendarUnverified=sourceStatus==="unavailable"||sourceStatus==="outside-coverage";
    var sourceStatusLabel=sourceStatus==="outside-coverage"?"Outside Calendar coverage":sourceStatus==="unavailable"?"Calendar not verified":"";
    var open=Object.prototype.hasOwnProperty.call(eventExpansion,ev.id)?eventExpansion[ev.id]:!compactWorkspace.matches&&i===0;
    var status=calendarUpdate?'Calendar update available':calendarMissing?'No longer on Calendar':calendarUnverified?sourceStatusLabel:'';
    if(ev.practice)status+=(status?' · ':'')+'Practice event — remove before sending';
    if(warnings.duplicate)status+=(status?' · ':'')+'Possible duplicate';if(warnings.conflict)status+=(status?' · ':'')+'Schedule conflict';
    return '<details class="editor-card event-editor" data-event-id="'+ev.id+'"'+(open?' open':'')+'>'+
      '<summary id="event-'+ev.id+'-summary"><span class="event-summary-title">'+escHtml(ev.title||'Untitled event')+'</span><span class="event-summary-meta">'+escHtml([ev.date,ev.time].filter(Boolean).join(' · '))+'</span><span class="event-summary-status">'+escHtml(status)+'</span><span class="event-summary-status" data-featured-note="'+ev.id+'" hidden>Shown as the featured event</span></summary><div class="event-editor-body">'+
      '<div class="row event-utility-row">'+
        '<div class="row-gap">'+
          '<button class="btn btn-ghost btn-sm event-icon-btn" title="Move event up" aria-label="Move event up" data-action="move-up"'+(i===0?' disabled':'')+'><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 19V5m-7 7 7-7 7 7"/></svg></button>'+
          '<button class="btn btn-ghost btn-sm event-icon-btn" title="Move event down" aria-label="Move event down" data-action="move-down"'+(i===events.length-1?' disabled':'')+'><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 5v14m-7-7 7 7 7-7"/></svg></button>'+
        '</div>'+
        '<details class="toolbar-menu event-actions-menu"><summary id="event-'+ev.id+'-actions" aria-label="Actions for '+escHtml(ev.title||'untitled event')+'" title="Event actions"><span>Actions</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg></summary><div class="toolbar-popover">'+
          '<button class="btn btn-ghost btn-sm event-icon-btn" data-action="duplicate" title="Duplicate" aria-label="Duplicate event"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>Duplicate</span></button>'+
          '<button class="btn btn-ghost btn-sm" data-action="feature">Use as featured</button>'+
          '<button class="btn btn-danger btn-sm" data-action="remove">Remove</button>'+
        '</div></details>'+
      '</div>'+
      ((ev.sourceEventId||warnings.duplicate||warnings.conflict)?'<div style="margin:-3px 0 9px;">'+(calendarUpdate?'<span class="warning-badge">Calendar update available</span> ':calendarMissing?'<span class="warning-badge">No longer on Calendar</span> ':calendarUnverified?'<span class="source-badge">'+sourceStatusLabel+'</span> ':ev.sourceEventId?'<span class="source-badge">Synced from Calendar</span> ':'')+(warnings.duplicate?'<span class="warning-badge">Possible duplicate</span>':'')+(warnings.conflict?'<span class="warning-badge">Schedule conflict</span>':'')+'</div>':'')+
      ((calendarMissing||calendarUnverified)?'<button class="btn btn-ghost btn-sm" data-action="keep-copy" style="margin-bottom:10px;">Keep newsletter copy</button>':'')+
      '<div class="field-row">'+
        '<div class="field"><label>Date</label><input value="'+escHtml(ev.date)+'" data-field="date" placeholder="MAY 28"/></div>'+
        '<div class="field"><label>Time</label><input value="'+escHtml(ev.time)+'" data-field="time" placeholder="6:00 PM"/></div>'+
      '</div>'+
      '<div class="field"><label>Calendar date (for sorting)</label><input type="date" data-field="dateISO" value="'+escHtml(ev.dateISO||'')+'"/><small>Optional. Used for sorting and issue-date checks.</small></div>'+
      '<div class="field"><label>Event Title</label><input value="'+escHtml(ev.title)+'" data-field="title"/></div>'+
      '<div class="field"><label>Location</label><input value="'+escHtml(ev.location)+'" data-field="location" placeholder="Hitchcock 035"/></div>'+
      '<div class="field"><label>Description</label><textarea data-field="description">'+escHtml(ev.description)+'</textarea></div>'+
      '<div class="img-toggle-row">'+
        '<span style="font-family:var(--font-ui);font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;color:#a8c4e0;">Link / Button</span>'+
        '<button class="btn btn-sm btn-toggle '+(ev.showLink?'on':'off')+'" aria-pressed="'+String(Boolean(ev.showLink))+'" data-action="link">'+(ev.showLink?'On':'Off')+'</button>'+
      '</div>'+
      (ev.showLink?
        '<div class="img-fields">'+
          '<div class="field"><label>Button Text</label><input value="'+escHtml(ev.linkText||'Learn More')+'" data-field="linkText" placeholder="RSVP, Sign Up, Learn More..."/></div>'+
          '<div class="field"><label>URL</label><input value="'+escHtml(ev.linkUrl)+'" data-field="linkUrl" placeholder="https://..."/></div>'+
        '</div>':"")+
      '<details class="event-style" data-style-for="'+ev.id+'"'+(eventStyleOpen[ev.id]?' open':'')+'><summary>Style &amp; image <span class="event-style-meta">'+escHtml(EVENT_TYPES[eventType].label+(ev.showImg?' · image':''))+'</span></summary>'+
      '<div class="field"><label>Event Type</label><div class="preset-row">'+
        Object.keys(EVENT_TYPES).map(function(key){
          var type=EVENT_TYPES[key],selected=key===eventType;
          return '<button class="preset-btn '+(selected?'selected':'')+'" aria-pressed="'+String(selected)+'" style="'+(selected?'background:'+getAccentColor(type.accent)+';color:'+getAccentTextColor(type.accent)+';':'')+'" data-action="type-'+key+'">'+type.label+'</button>';
        }).join("")+
      '</div><button class="preset-fill" data-action="preset">Fill '+escHtml(EVENT_TYPES[eventType].label)+' preset details</button></div>'+
      '<div class="img-toggle-row">'+
        '<span style="font-family:var(--font-ui);font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;color:#a8c4e0;">Event Image</span>'+
        '<button class="btn btn-sm btn-toggle '+(ev.showImg?'on':'off')+'" aria-pressed="'+String(Boolean(ev.showImg))+'" data-action="image">'+(ev.showImg?'On':'Off')+'</button>'+
      '</div>'+
      (ev.showImg?
        '<div class="img-fields">'+
          '<div class="field"><label>Image URL</label><input value="'+escHtml(ev.imgUrl)+'" data-field="imgUrl" placeholder="https://..."/><p class="image-url-hint" data-image-hint="event-'+ev.id+'-imgUrl" hidden></p></div>'+
          '<div class="field"><label>Alt Text</label><input value="'+escHtml(ev.imgAlt)+'" data-field="imgAlt" placeholder="Event photo"/></div>'+
        '</div>':"")+
      '<div class="field"><label>Accent Color</label>'+
        '<div class="accent-row">'+
          '<button type="button" class="accent-opt c-blue '+(ev.accent==="blue"?"selected":"")+'" data-action="accent-blue">Blue</button>'+
          '<button type="button" class="accent-opt c-red '+(ev.accent==="red"?"selected":"")+'" data-action="accent-red">Red</button>'+
          '<button type="button" class="accent-opt c-green '+(ev.accent==="green"?"selected":"")+'" data-action="accent-green">Green</button>'+
          '<button type="button" class="accent-opt c-gold '+(ev.accent==="gold"?"selected":"")+'" data-action="accent-gold">Gold</button>'+
        '</div>'+
      '</div>'+
      '</details>'+
    '</div></details>';
  }).join("");
  syncEventExpansionButton();
  list.querySelectorAll('[data-event-id]').forEach(function(card){
    var id=card.dataset.eventId;
    card.querySelectorAll('input,textarea').forEach(function(input){
      var field=input.dataset.field;if(!field)return;input.id='event-'+id+'-'+field;
      var label=input.closest('.field').querySelector('label');if(label)label.htmlFor=input.id;
    });
    card.querySelectorAll('button').forEach(function(button,index){var action=button.dataset.action||String(index);button.id='event-'+id+'-action-'+action;});
    card.querySelectorAll('.img-toggle-row').forEach(function(row){var button=row.querySelector('button');button.setAttribute('aria-label','Include '+row.querySelector('span').textContent.toLowerCase()+' for '+(events.find(function(ev){return String(ev.id)===id;}).title||'untitled event'));});
    card.querySelectorAll('.accent-opt').forEach(function(button){button.setAttribute('aria-pressed',String(button.classList.contains('selected')));button.setAttribute('aria-label',button.textContent+' accent color');});
    card.querySelectorAll('.field > label').forEach(function(label){if(!label.htmlFor){var group=label.nextElementSibling;if(group){label.id='event-'+id+'-group-'+Array.from(card.querySelectorAll('.field > label')).indexOf(label);group.setAttribute('role','group');group.setAttribute('aria-labelledby',label.id);}}});
  });
  if(focusId){var replacement=document.getElementById(focusId);if(!replacement){var eventId=focusId.match(/^event-(\d+)-/);if(eventId)replacement=document.getElementById('event-'+eventId[1]+'-summary');}if(replacement){var card=replacement.closest('.event-editor');for(var openEl=replacement.parentElement;openEl;openEl=openEl.parentElement)if(openEl.tagName==='DETAILS')openEl.open=true;if(replacement.disabled&&card)replacement=card.querySelector('summary');replacement.focus({preventScroll:true});if(selection&&typeof replacement.setSelectionRange==='function')replacement.setSelectionRange(selection[0],selection[1]);}}
}
var eventStyleOpen={};
/* Event cards are rebuilt often, so one set of delegated listeners on the list
   handles every card's buttons, fields and disclosures (no inline handlers). */
function eventCardId(node){var card=node&&node.closest?node.closest('details.event-editor[data-event-id]'):null;return card?Number(card.dataset.eventId):null;}
var EVENT_CARD_ACTIONS={
  "move-up":function(id){moveEvent(id,'up');},"move-down":function(id){moveEvent(id,'down');},
  duplicate:function(id){duplicateEvent(id);},feature:function(id){useEventAsFeatured(id);},remove:function(id){removeEvent(id);},"keep-copy":function(id){keepCalendarEvent(id);},
  link:function(id){toggleEventLink(id);},image:function(id){toggleEventImg(id);},
  preset:function(id){var ev=events.find(function(item){return item.id===id;});applyPreset(id,ev&&EVENT_TYPES[ev.eventType]?ev.eventType:"event");}
};
function handleEventCardClick(e){
  var button=e.target.closest?e.target.closest('button[data-action]'):null,id=eventCardId(button);
  if(!button||id===null||button.disabled)return;
  var action=button.dataset.action,match;
  if(EVENT_CARD_ACTIONS[action])EVENT_CARD_ACTIONS[action](id);
  else if((match=action.match(/^type-(\w+)$/)))setEventType(id,match[1]);
  else if((match=action.match(/^accent-(blue|red|green|gold)$/)))updateEvent(id,'accent',match[1]);
}
function handleEventCardInput(e){var field=e.target.dataset&&e.target.dataset.field,id=eventCardId(e.target);if(field&&id!==null)updateEvent(id,field,e.target.value);}
function handleEventCardChange(e){var field=e.target.dataset&&e.target.dataset.field,id=eventCardId(e.target);if(id===null)return;if(field==="title")sortAfterEventEdit(false);else if(field==="date"||field==="time"||field==="dateISO")sortAfterEventEdit();}
function handleEventCardToggle(e){
  var node=e.target;if(!node.isConnected)return;
  if(node.matches('details.event-editor[data-event-id]')){eventExpansion[node.dataset.eventId]=node.open;syncEventExpansionButton();}
  else if(node.matches('details.event-style[data-style-for]'))eventStyleOpen[node.dataset.styleFor]=node.open;
}
(function(){
  var list=document.getElementById("event-list");if(!list)return;
  list.addEventListener("click",handleEventCardClick);
  list.addEventListener("input",handleEventCardInput);
  list.addEventListener("change",handleEventCardChange);
  list.addEventListener("toggle",handleEventCardToggle,true);
})();
/* ── SECTIONS ── order of the email body, plus spotlight / opportunities / photo recap blocks. */
var BLOCK_NAMES={spotlight:"Spotlight",opportunities:"Opportunities",recap:"Photo recap"};
var BUILT_IN_NAMES={featured:"Featured event",events:"Upcoming events",announce:"Board message",links:"Quick links"};
var blockExpansion={};
function currentSections(){return sections||collectState().sections;}
function enabledBlocks(){return currentSections().filter(function(section){return section.enabled&&blocks[section.id]&&Core.BLOCK_TYPES.indexOf(section.type)>=0;}).map(function(section){return{section:section,block:blocks[section.id]};});}
function blockLabel(section,block){
  var base=section.type==="spotlight"?({sponsor:"Sponsor",officer:"Officer",member:"Member"}[block&&block.kind]||"Sponsor")+" spotlight":BLOCK_NAMES[section.type];
  var detail=block&&(section.type==="spotlight"?block.name:block.heading);
  return base+(detail&&String(detail).trim()&&String(detail).trim()!==base?" · "+String(detail).trim():"");
}
function builtInEnabled(id){return id==="featured"?showFeatured:id==="announce"?showAnnounce:id==="links"?showLinks:true;}
function blockField(id,key,label,value,options){
  options=options||{};var inputId="block-"+id+"-"+key;
  var control=options.multiline?'<textarea id="'+inputId+'" oninput="updateBlock(\''+id+'\',\''+key+'\',this.value)">'+escHtml(value)+'</textarea>':
    '<input id="'+inputId+'" value="'+escHtml(value)+'"'+(options.placeholder?' placeholder="'+escHtml(options.placeholder)+'"':'')+(options.type?' type="'+options.type+'"':'')+' oninput="updateBlock(\''+id+'\',\''+key+'\',this.value)"/>';
  return '<div class="field"><label for="'+inputId+'">'+escHtml(label)+'</label>'+control+(options.hint?'<small>'+escHtml(options.hint)+'</small>':'')+'</div>';
}
function blockEditorHTML(section,block){
  var id=section.id;
  if(section.type==="spotlight")return '<div class="field"><label for="block-'+id+'-kind">Spotlight on</label><select id="block-'+id+'-kind" onchange="updateBlock(\''+id+'\',\'kind\',this.value);renderSectionList()">'+["sponsor","officer","member"].map(function(kind){return '<option value="'+kind+'"'+(block.kind===kind?' selected':'')+'>'+kind.charAt(0).toUpperCase()+kind.slice(1)+'</option>';}).join('')+'</select></div>'+
    blockField(id,"name","Name",block.name,{placeholder:"Company or person"})+blockField(id,"role","Role or tagline",block.role,{placeholder:"Gold sponsor · Treasurer · Class of 2027"})+
    blockField(id,"text","Text",block.text,{multiline:true})+
    '<div class="field-row">'+blockField(id,"imgUrl","Photo or logo URL",block.imgUrl,{placeholder:"https://…"})+blockField(id,"imgAlt","Image description",block.imgAlt,{placeholder:"Honda logo"})+'</div>'+
    '<div class="field-row">'+blockField(id,"btnText","Button text",block.btnText,{placeholder:"Learn more"})+blockField(id,"btnUrl","Button link",block.btnUrl,{placeholder:"https://…"})+'</div>';
  if(section.type==="opportunities")return blockField(id,"heading","Heading",block.heading,{placeholder:"Opportunities"})+
    '<ol class="opportunity-list">'+block.items.map(function(item,index){
      var prefix="item"+index+"-";
      return '<li class="opportunity-item"><div class="row"><strong>Item '+(index+1)+'</strong><button type="button" class="btn btn-ghost btn-sm" id="block-'+id+'-'+prefix+'remove" onclick="removeOpportunity(\''+id+'\','+index+')" aria-label="Remove item '+(index+1)+'">Remove</button></div>'+
        blockField(id,prefix+"title","Title",item.title,{placeholder:"Summer internship"})+
        '<div class="field-row">'+blockField(id,prefix+"org","Organization",item.org)+blockField(id,prefix+"deadline","Deadline",item.deadline,{placeholder:"Jan 15"})+'</div>'+
        blockField(id,prefix+"url","Link",item.url,{placeholder:"https://…"})+'</li>';
    }).join('')+'</ol>'+
    (block.items.length<Core.MAX_OPPORTUNITIES?'<button type="button" class="btn btn-ghost btn-sm" id="block-'+id+'-add-item" onclick="addOpportunity(\''+id+'\')">+ Add item</button>':'<p class="field-hint">Up to '+Core.MAX_OPPORTUNITIES+' items.</p>');
  return blockField(id,"heading","Heading",block.heading,{placeholder:"Last week at Industry Night"})+
    '<div class="field-row">'+blockField(id,"imgUrl","Photo URL",block.imgUrl,{placeholder:"https://…"})+blockField(id,"imgAlt","Photo description",block.imgAlt,{placeholder:"Members at the Honda booth"})+'</div>'+
    blockField(id,"caption","Caption",block.caption,{multiline:true})+
    '<div class="field-row">'+blockField(id,"linkText","Button text",block.linkText,{placeholder:"See all photos"})+blockField(id,"linkUrl","Button link",block.linkUrl,{placeholder:"https://…"})+'</div>';
}
function renderSectionList(){
  var list=document.getElementById("section-list");if(!list)return;
  var focusId=document.activeElement&&list.contains(document.activeElement)?document.activeElement.id:"";
  var all=currentSections(),count=all.filter(function(section){return Core.BLOCK_TYPES.indexOf(section.type)>=0;}).length;
  list.innerHTML=all.map(function(section,index){
    var isBlock=Core.BLOCK_TYPES.indexOf(section.type)>=0,block=blocks[section.id],on=isBlock?section.enabled:builtInEnabled(section.id);
    var name=isBlock?blockLabel(section,block):BUILT_IN_NAMES[section.id],id=section.id;
    var controls='<div class="section-row-controls">'+
      '<button type="button" class="btn btn-ghost btn-sm event-icon-btn" id="section-'+id+'-up" aria-label="Move '+escHtml(name)+' up" onclick="moveSection(\''+id+'\',-1)"'+(index===0?' disabled':'')+'>↑</button>'+
      '<button type="button" class="btn btn-ghost btn-sm event-icon-btn" id="section-'+id+'-down" aria-label="Move '+escHtml(name)+' down" onclick="moveSection(\''+id+'\',1)"'+(index===all.length-1?' disabled':'')+'>↓</button>'+
      (id==="events"?'<span class="section-always">Always on</span>':'<button type="button" class="btn btn-sm btn-toggle '+(on?'on':'off')+'" id="section-'+id+'-toggle" aria-pressed="'+on+'" aria-label="Include '+escHtml(name)+'" onclick="toggleListedSection(\''+id+'\')">'+(on?'On':'Off')+'</button>')+
      '</div>';
    if(!isBlock)return '<li class="section-row" data-section-id="'+id+'"><div class="section-row-head"><span class="section-row-name">'+escHtml(name)+'</span>'+controls+'</div><button type="button" class="section-edit-link" id="section-'+id+'-edit" onclick="switchTabByName(\''+id+'\')">Edit '+escHtml(name.toLowerCase())+'</button></li>';
    return '<li class="section-row section-block'+(on?'':' is-off')+'" data-section-id="'+id+'"><div class="section-row-head"><span class="section-row-name">'+escHtml(name)+'</span>'+controls+'</div>'+
      '<details class="block-editor" data-block-id="'+id+'"'+(blockExpansion[id]?' open':'')+' ontoggle="blockExpansion[this.dataset.blockId]=this.open"><summary id="section-'+id+'-summary">Edit content</summary><div class="block-editor-body">'+blockEditorHTML(section,block)+
      '<button type="button" class="btn btn-danger btn-sm" id="section-'+id+'-remove" onclick="removeBlock(\''+id+'\')">Remove section</button></div></details></li>';
  }).join("");
  var note=document.getElementById("add-section-note"),full=count>=Core.MAX_BLOCKS;
  document.querySelectorAll("[data-add-block]").forEach(function(button){button.disabled=full;});
  if(note)note.textContent=full?"An issue can have up to "+Core.MAX_BLOCKS+" added sections.":"";
  if(focusId){var target=document.getElementById(focusId);if(target&&!target.disabled)target.focus();else{var row=focusId.match(/^section-(.+)-(?:up|down)$/);if(row){var other=document.getElementById("section-"+row[1]+"-"+(/-up$/.test(focusId)?"down":"up"));if(other)other.focus();}}}
}
function ensureSections(){if(!sections)sections=JSON.parse(JSON.stringify(currentSections()));}
function moveSection(id,direction){
  ensureSections();var index=sections.findIndex(function(section){return section.id===id;}),target=index+direction;
  if(index<0||target<0||target>=sections.length)return;
  mutateDraft("Before moving a section",function(){var moved=sections.splice(index,1)[0];sections.splice(target,0,moved);});
  renderSectionList();
}
function toggleListedSection(id){
  if(Core.BUILT_IN_SECTIONS.indexOf(id)>=0){if(id!=="events")toggleSection(id);return;}
  ensureSections();var section=sections.find(function(item){return item.id===id;});if(!section)return;
  section.enabled=!section.enabled;renderSectionList();render();
}
function addBlock(type){
  ensureSections();
  if(sections.filter(function(section){return Core.BLOCK_TYPES.indexOf(section.type)>=0;}).length>=Core.MAX_BLOCKS)return;
  var id=Core.nextBlockId(sections,type);
  mutateDraft("Before adding a section",function(){
    var block=Core.sanitizeBlock(type,type==="opportunities"?{items:[{}]}:{});
    blocks[id]=block;
    var after=sections.findIndex(function(section){return section.id==="events";});
    sections.splice(after<0?sections.length:after+1,0,{id:id,type:type,enabled:true});
  });
  blockExpansion[id]=true;setWorkspaceView("edit");switchTabByName("sections");renderSectionList();
  var first=document.querySelector('#section-list [data-block-id="'+id+'"] input, #section-list [data-block-id="'+id+'"] select');if(first)first.focus();
}
function removeBlock(id){
  ensureSections();
  mutateDraft("Before removing a section",function(){sections=sections.filter(function(section){return section.id!==id;});delete blocks[id];});
  renderSectionList();var add=document.querySelector("[data-add-block]");if(add)add.focus();
}
function updateBlock(id,key,value){
  var block=blocks[id];if(!block)return;
  var item=/^item(\d+)-(title|org|deadline|url)$/.exec(key);
  if(item){if(block.items[Number(item[1])])block.items[Number(item[1])][item[2]]=value;}
  else block[key]=value;
  if(key==="name"||key==="heading"){var row=document.querySelector('#section-list [data-section-id="'+id+'"] .section-row-name');var section=currentSections().find(function(entry){return entry.id===id;});if(row&&section)row.textContent=blockLabel(section,block);}
  render();
}
function addOpportunity(id){
  var block=blocks[id];if(!block||block.items.length>=Core.MAX_OPPORTUNITIES)return;
  block.items.push({title:"",org:"",deadline:"",url:""});blockExpansion[id]=true;renderSectionList();render();
  var input=document.getElementById("block-"+id+"-item"+(block.items.length-1)+"-title");if(input)input.focus();
}
function removeOpportunity(id,index){
  var block=blocks[id];if(!block)return;
  mutateDraft("Before removing an opportunity",function(){block.items.splice(index,1);});
  renderSectionList();var next=document.getElementById("block-"+id+"-item"+Math.max(0,index-1)+"-title")||document.getElementById("block-"+id+"-add-item");if(next)next.focus();
}
function syncEventExpansionButton(){
  var cards=Array.from(document.querySelectorAll('#event-list > details')),allOpen=cards.length>0&&cards.every(function(card){return card.open;});
  var button=document.getElementById("expand-events");button.textContent=allOpen?"Collapse all":"Expand all";button.setAttribute("aria-expanded",String(allOpen));button.disabled=!cards.length;
}
function expandAllEvents(){
  var cards=Array.from(document.querySelectorAll('#event-list > details')),open=!cards.every(function(card){return card.open;});
  cards.forEach(function(card){card.open=open;eventExpansion[card.dataset.eventId]=open;});syncEventExpansionButton();
}


function g(id){var el=document.getElementById(id);return el?(el.type==="checkbox"?(el.checked?"1":""):el.value):"";}
function escHtml(s){return Core.escapeHtml(s);}
function emailText(s){return Core.escapeMultiline(s);}
function emailUrl(s,options){return escHtml(Core.safeUrl(s,options));}
function getAccentColor(a){return{blue:"#176b87",red:"#ba0c2f",green:"#247344",gold:"#a87300"}[a]||"#176b87";}
function getDateColor(a,theme){
  var colors=(theme||activeTheme)==="light"?
    {blue:"#176b87",red:"#9f0a28",green:"#256b40",gold:"#795400"}:
    {blue:"#a8c4e0",red:"#ff9aae",green:"#7dd87d",gold:"#ffd966"};
  return colors[a]||colors.blue;
}
function getAccentTextColor(a){return a==="gold"?"#071426":"#ffffff";}
function getEventTypeLabel(type){return(EVENT_TYPES[type]||EVENT_TYPES.event).label;}

var draftSignature="",draftState=null,undoState=null,redoState=null,historyRestoring=false;
function documentChanged(){
  draftState=collectState();
  var signature=JSON.stringify(draftState);
  if(signature!==draftSignature){if(!historyRestoring)redoState=null;draftSignature=signature;autoSave();if(linkChecker)linkChecker.invalidate();}
  syncDraftHistoryButtons();
  renderPreview();
}
function render(){documentChanged();}
function mutateDraft(reason,change){
  undoState=Core.sanitizeState(collectState());
  backupCurrentDraft(reason);
  change();
  renderEventList();renderCalendarList();documentChanged();
  document.getElementById("edit-feedback").hidden=false;
  document.getElementById("edit-feedback-text").textContent=reason.replace(/^Before /,"Changed: ");
}
function syncDraftHistoryButtons(){
  var undo=document.getElementById("undo-draft-btn"),redo=document.getElementById("redo-draft-btn");
  if(undo)undo.disabled=!undoState;if(redo)redo.disabled=!redoState;
}
function restoreHistoryState(target,direction){
  var current=Core.sanitizeState(collectState());
  historyRestoring=true;
  try{
    backupCurrentDraft(direction==="undo"?"Before undo":"Before redo");
    applyState(target);
    undoState=direction==="redo"?current:null;
    redoState=direction==="undo"?current:null;
    document.getElementById("edit-feedback").hidden=true;
  }finally{historyRestoring=false;syncDraftHistoryButtons();}
}
function undoDraftChange(){if(undoState)restoreHistoryState(undoState,"undo");}
function redoDraftChange(){if(redoState)restoreHistoryState(redoState,"redo");}
function syncContentControls(){
  [["featured",showFeatured],["announce",showAnnounce],["links",showLinks]].forEach(function(section){
    var fields=document.getElementById(section[0]+"-fields"),note=document.getElementById(section[0]+"-disabled-note");
    if(fields){fields.disabled=!section[1];fields.classList.toggle("section-is-off",!section[1]);}
    if(note)note.hidden=section[1];
  });
  document.getElementById("featured-button-fields").hidden=!showFeatButton;
  syncFeaturedNotes();syncPlanContext();
  var confirmBox=document.getElementById("announce-confirm"),key=currentIssueKey();
  if(confirmBox)confirmBox.hidden=!(showAnnounce&&key&&g("ann-confirmed-for")!==key);
  [1,2,3].forEach(function(n){document.querySelectorAll(".ql-card-header")[n-1].textContent="Link "+n+(g("ql"+n+"-title").trim()?" · "+g("ql"+n+"-title").trim():"");});
}
function syncFeaturedNotes(){
  var state=collectState();
  document.querySelectorAll("[data-featured-note]").forEach(function(note){var event=events.find(function(item){return String(item.id)===note.dataset.featuredNote;});note.hidden=!Core.isFeaturedEvent(state,event);});
}
function currentIssueKey(){return Core.normalizeDateISO(g("s-issue-from"))||Core.normalizeDateISO(g("s-send-date"));}
function confirmAnnouncementCurrent(){
  var key=currentIssueKey()||NewsletterWorkflows.chapterToday();
  document.getElementById("ann-confirmed-for").value=key;render();
  var note=document.getElementById("edit-feedback");note.hidden=false;document.getElementById("edit-feedback-text").textContent="Board message confirmed for this issue.";
}
["ann-title","ann-quote","ann-author"].forEach(function(id){var input=document.getElementById(id);if(input)input.addEventListener("input",function(){var key=currentIssueKey(),confirmed=document.getElementById("ann-confirmed-for");if(key&&confirmed.value!==key){confirmed.value=key;render();}});});
function browseFeatureEvents(){
  setWorkspaceView("edit");switchTabByName("events");
  var target=events.length?document.getElementById("event-"+events[0].id+"-summary"):document.querySelector('[onclick="addEvent()"]');if(target)target.focus();
}
/* The preview shows renderEmailHTML() output itself, written into a sandboxed
   frame (no scripts run inside it), so it cannot drift from what Brevo receives. */
var previewFrameTimer=null;
function previewEmailHTML(){return renderEmailHTML(collectState(),{preview:true,darkSimulation:darkSimulation});}
function fitPreviewFrame(keepHeight){
  var frame=document.getElementById("preview-frame"),doc=frame&&frame.contentDocument;
  if(!doc||!doc.documentElement)return;
  /* The body's height, not the document's: the document is never shorter than the frame, so it could not shrink. */
  var height=doc.body?Math.ceil(doc.body.getBoundingClientRect().height):doc.documentElement.scrollHeight;
  if(keepHeight)height=Math.max(height,frame.offsetHeight||0);
  if(height&&frame.style.height!==height+"px")frame.style.height=height+"px";
}
/* A hidden frame measures 0 tall, so refit whenever it is shown or resized. */
(function(){
  var frame=document.getElementById("preview-frame");
  if(frame&&typeof ResizeObserver==="function")new ResizeObserver(function(){fitPreviewFrame();}).observe(frame);
})();
function writePreviewFrame(html){
  var frame=document.getElementById("preview-frame"),doc=frame&&frame.contentDocument;if(!doc)return;
  var base='<base href="'+escHtml(String(location.href).split("#")[0])+'" target="_blank">';
  doc.open();doc.write(html.replace(/<head>/i,'<head>'+base));doc.close();
  Array.prototype.forEach.call(doc.images,function(image){
    if(image.getAttribute("role")==="presentation")return;
    image.addEventListener("load",function(){recordImageLoad(image,true);fitPreviewFrame();});
    image.addEventListener("error",function(){recordImageLoad(image,false);image.style.display="none";fitPreviewFrame();});
  });
  /* Keep the old height until images settle so the editor does not jump while typing. */
  fitPreviewFrame(true);
  clearTimeout(previewFrameTimer);previewFrameTimer=setTimeout(function(){fitPreviewFrame();},600);
}
function renderPreview(){
  syncContentControls();
  document.getElementById("preview-panel").style.setProperty("--email-width",getEmailWidth()+"px");
  writePreviewFrame(previewEmailHTML());
  renderLiveTools();
}

function renderLiveTools(){
  var subject=g("s-subject").trim(),preheader=g("s-preheader").trim();
  var subjectCount=document.getElementById("subject-count"),preheaderCount=document.getElementById("preheader-count");
  if(subjectCount){subjectCount.textContent=subject.length+" / 65 recommended";subjectCount.classList.toggle("warning",subject.length>65);}
  if(preheaderCount){preheaderCount.textContent=preheader.length+" / 100 recommended";preheaderCount.classList.toggle("warning",preheader.length>100);}
  var inboxSubject=document.getElementById("inbox-subject"),inboxPreheader=document.getElementById("inbox-preheader");
  if(inboxSubject){inboxSubject.textContent=subject||"ASME Newsletter · Events & updates";inboxSubject.title=subject?"Edit email subject":"Sample subject — click to add your subject";}
  if(inboxPreheader){inboxPreheader.textContent=preheader||"See what’s coming up with Ohio State ASME.";inboxPreheader.title=preheader?"Edit inbox preview":"Sample preview text — click to add yours";}
  renderReadiness();syncWorkflowHints();buildEmailThemes();
}

function setPreviewMode(mode){
  previewMode=mode==="mobile"?"mobile":"desktop";
  ["preview-shell","inbox-preview"].forEach(function(id){var node=document.getElementById(id);if(node)node.classList.toggle("preview-mobile",previewMode==="mobile");});
  var desktop=document.getElementById("preview-desktop-btn"),mobile=document.getElementById("preview-mobile-btn");
  if(desktop)desktop.setAttribute("aria-pressed",String(previewMode==="desktop"));
  if(mobile)mobile.setAttribute("aria-pressed",String(previewMode==="mobile"));
  setTimeout(function(){fitPreviewFrame();},0);
}
function toggleDarkSimulation(){
  darkSimulation=!darkSimulation;
  document.getElementById("preview-panel").classList.toggle("simulate-client-dark",darkSimulation);
  document.getElementById("preview-dark-btn").setAttribute("aria-pressed",String(darkSimulation));
  document.getElementById("preview-dark-mobile").setAttribute("aria-pressed",String(darkSimulation));
  renderPreview();
}

/* ── TEMPLATES ── */
function getTemplates(){try{var value=JSON.parse(localStorage.getItem("asme_nl_templates")||"[]");return Array.isArray(value)?value:[];}catch(e){return[];}}
function setTemplates(t){localStorage.setItem("asme_nl_templates",JSON.stringify(t));}

function saveTemplate(){
  var name=document.getElementById("template-name-input").value.trim();
  if(!name){alert("Please enter a template name.");return;}
  var tpls=getTemplates();
  tpls=tpls.filter(function(t){return t.name!==name;});
  tpls.unshift({name:name,state:withPlanLink(collectState(),""),saved:new Date().toLocaleDateString()});
  setTemplates(tpls);
  document.getElementById("template-name-input").value="";
  renderTemplateList();
}

function loadTemplate(name){
  var tpls=getTemplates();
  var t=tpls.find(function(t){return t.name===name;});
  if(t){backupCurrentDraft("Before loading template");applyState(withPlanLink(t.state,currentPlanIssueId()));}
}

function deleteTemplate(name){
  var tpls=getTemplates().filter(function(t){return t.name!==name;});
  setTemplates(tpls); renderTemplateList();
}

function loadTemplateByIndex(index){
  var t=getTemplates()[index];
  if(t){backupCurrentDraft("Before loading template");applyState(withPlanLink(t.state,currentPlanIssueId()));}
}

function deleteTemplateByIndex(index){
  var tpls=getTemplates();
  if(index<0||index>=tpls.length) return;
  tpls.splice(index,1);
  setTemplates(tpls);
  renderTemplateList();
}

function renderTemplateList(){
  var tpls=getTemplates();
  var list=document.getElementById("template-list");
  if(!list) return;
  if(tpls.length===0){
    list.innerHTML='<div style="font-family:Arial,sans-serif;font-size:12px;color:#94a3b8;text-align:center;padding:16px 0;">No templates saved yet.</div>';
    return;
  }
  list.innerHTML=tpls.map(function(t,i){
    return '<div class="template-item">'+
      '<div><div class="template-name">'+escHtml(t.name)+'</div>'+
      '<div style="font-family:Arial,sans-serif;font-size:10px;color:#94a3b8;">Saved '+escHtml(t.saved)+'</div></div>'+
      '<div class="template-actions">'+
        '<button class="btn btn-ghost btn-sm" onclick="loadTemplateByIndex('+i+')">Use template</button>'+
        '<button class="btn btn-danger btn-sm" onclick="deleteTemplateByIndex('+i+')">&#10005;</button>'+
      '</div>'+
    '</div>';
  }).join("");
}

function setFields(fields){
  Object.keys(fields).forEach(function(id){
    var el=document.getElementById(id);
    if(el){if(el.type==="checkbox"){el.checked=fields[id]==="1";el.value="1";}else el.value=fields[id];}
  });
}

function applyTemplateState(state){
  featuredPractice=Boolean(state.featuredPractice);
  if(state.events){
    events=[];
    state.events.forEach(function(ev){
      var copy=JSON.parse(JSON.stringify(ev));
      copy.id=allocateEventId();events.push(copy);
    });
  }
  showFeatured=state.showFeatured!==undefined?state.showFeatured:true;
  showAnnounce=state.showAnnounce!==undefined?state.showAnnounce:true;
  showLinks=state.showLinks!==undefined?state.showLinks:true;
  showFeatImg=state.showFeatImg||false;
  showFeatButton=state.showFeatButton!==undefined?state.showFeatButton:true;
  sections=state.sections?JSON.parse(JSON.stringify(state.sections)):null;blocks=state.blocks?JSON.parse(JSON.stringify(state.blocks)):{};
  activeTheme=state.activeTheme||activeTheme;
  setFields(state.fields||{});
  applyState(collectState());
  autoSave();
}

function loadBuiltInTemplate(key){
  var template=NewsletterStarters.layout(key);
  if(template){backupCurrentDraft("Before loading built-in template");applyTemplateState(template);}
}

/* ── DUPLICATE EVENT ── */
function duplicateEvent(id){
  var ev=events.find(function(e){return e.id===id;});
  if(!ev) return;
  var clonedId;
  mutateDraft("Before duplicating event",function(){
  var clone=Core.detachCalendarSource(ev);
  clone.id=allocateEventId();clonedId=clone.id;
  clone.title=clone.title+" (Copy)";
  var idx=events.findIndex(function(e){return e.id===id;});
  events.splice(idx+1,0,clone);eventExpansion[clone.id]=true;
  });
  document.getElementById("event-"+clonedId+"-title").focus();
}

function useEventAsFeatured(id){
  var event=events.find(function(item){return item.id===id;});if(!event)return;
  if(g("feat-title").trim()&&!confirm("Replace the current featured event with this event? The original stays in your Events list."))return;
  mutateDraft("Before replacing featured event",function(){
    var featured=Core.featuredFieldsFromEvent(event);
    showFeatured=true;featuredPractice=featured.practice;setFields(featured.fields);
    showFeatImg=featured.showFeatImg;showFeatButton=featured.showFeatButton;applyState(collectState());
  });
  switchTabByName("featured");document.getElementById("feat-title").focus();
}

/* ── EVENT PRESETS ── */
var PRESETS={
  event:{title:"Event Name",time:"6:00 PM",location:"Hitchcock Hall",description:"Brief description of the event.",accent:"blue"},
  gbm:{title:"General Body Meeting",time:"6:00 PM",location:"Hitchcock Hall 035",description:"Monthly GBM with project updates, semester announcements, and free food.",accent:"red"},
  workshop:{title:"Workshop: [Topic]",time:"5:00 PM",location:"Hitchcock Hall 131",description:"Hands-on workshop. Bring your laptop. Open to all skill levels.",accent:"blue"},
  social:{title:"Social Event: [Name]",time:"7:00 PM",location:"[Location TBD]",description:"Come hang out with fellow ASME members. Food and fun provided!",accent:"green"},
  info:{title:"Info Session: [Topic/Company]",time:"5:30 PM",location:"Hitchcock Hall 131",description:"Learn more about [topic/company]. Q&A to follow.",accent:"gold"},
  tour:{title:"Tour: [Facility Name]",time:"[Time TBD]",location:"[Facility Address]",description:"Join us for a tour of [facility]. Space is limited — sign up early!",accent:"blue"}
};

function setEventType(id,key){
  var type=EVENT_TYPES[key]; if(!type) return;
  var ev=events.find(function(e){return e.id===id;});
  if(!ev) return;
  ev.eventType=key; ev.accent=type.accent;
  renderEventList(); render(); autoSave();
}

function applyPreset(id,key){
  var p=PRESETS[key]; if(!p) return;
  var ev=events.find(function(e){return e.id===id;});
  if(!ev) return;
  mutateDraft("Before filling event preset",function(){
  ev.title=p.title; ev.time=p.time; ev.location=p.location;
  ev.description=p.description; ev.eventType=key; ev.accent=p.accent;
  });
}

/* ── FULLSCREEN PREVIEW ── */
var isFullscreen=false;
function toggleFullscreen(){
  if(compactWorkspace.matches){setWorkspaceView(workspaceView==="preview"?"edit":"preview");return;}
  isFullscreen=!isFullscreen;
  var panel=document.getElementById("preview-panel");
  var btn=document.getElementById("fullscreen-btn");
  if(isFullscreen){panel.classList.add("fullscreen");btn.textContent="Exit Full Preview";}
  else{panel.classList.remove("fullscreen");btn.textContent="Full Preview";}
  syncWorkspace();
  (isFullscreen?document.getElementById("fullscreen-exit"):btn).focus();
}

/* ── PRE-SEND CHECKLIST ── */
var checklistCopyMode=true;
var imageLoadResults={};
function recordImageLoad(image,ok){
  var url=image.src,result={ok:ok,width:image.naturalWidth||0,height:image.naturalHeight||0};
  if(JSON.stringify(imageLoadResults[url])===JSON.stringify(result))return;
  imageLoadResults[url]=result;renderReadiness();
}
function enabledNewsletterImages(){
  var images=[];
  if(showFeatured&&showFeatImg&&Core.safeUrl(g("feat-img-url")))images.push({url:Core.safeUrl(g("feat-img-url")),label:"Featured image",tab:"featured",field:"feat-img-url"});
  events.forEach(function(event){if(event.showImg&&Core.safeUrl(event.imgUrl))images.push({url:Core.safeUrl(event.imgUrl),label:event.title||"Event image",tab:"events",field:"event-"+event.id+"-imgUrl",eventId:event.id});});
  enabledBlocks().forEach(function(item){var url=item.section.type!=="opportunities"&&Core.safeUrl(item.block.imgUrl);if(url)images.push({url:url,label:blockLabel(item.section,item.block)+" image",tab:"sections",field:"block-"+item.section.id+"-imgUrl"});});
  return images;
}
function isSampleCheck(item){return !item.ok&&/ still has sample text$/.test(item.label);}
// Before any calendar import, Auto-fill is the quickest way out of the sample issue. After that, point at the section itself.
function syncStarterNotice(issues){
  var notice=document.getElementById("starter-notice");if(!notice)return;
  var samples=issues.filter(isSampleCheck),names=samples.map(function(item){return item.label.replace(/ still has sample text$/,"");});
  notice.hidden=!samples.length;if(!samples.length)return;
  var autofill=!events.some(function(event){return event.sourceEventId;})&&samples.some(function(item){return item.tab==="events"||item.tab==="featured";});
  notice.dataset.action=autofill?"autofill":"fix";
  document.getElementById("starter-notice-title").textContent=autofill?"Sample text is still in this issue.":"Sample text is still in "+(names.length===1?names[0]:names.slice(0,-1).join(", ")+" and "+names[names.length-1])+".";
  document.getElementById("starter-notice-text").textContent=autofill?"Auto-fill from the calendar to start your own, then review each section.":"Replace it with this issue’s content, or leave it out.";
  document.getElementById("starter-notice-action").textContent=autofill?"Auto-fill issue":"Go to "+names[0];
}
function starterNoticeAction(){
  if(document.getElementById("starter-notice").dataset.action!=="fix"){openPrepareIssue();return;}
  var index=getReadinessChecks().findIndex(isSampleCheck);if(index>=0)fixReadiness(index);
}
function getReadinessChecks(){
  var state=collectState(),checks=NewsletterReadiness.check(state,{activeLogo:getActiveLogoUrl(),calendarSourceStatus:calendarSourceStatus,eventWarnings:eventWarnings,emailBytes:NewsletterReadiness.utf8Bytes(renderEmailHTML(state))});
  enabledNewsletterImages().forEach(function(image){if(imageLoadResults[image.url]&&!imageLoadResults[image.url].ok)checks.push({ok:false,label:image.label+" could not load",detail:"Check the image URL or choose another image.",tab:image.tab,field:image.field,eventId:image.eventId});});
  var logoHint=NewsletterWorkflows.imageHint(getActiveLogoUrl());
  if(logoHint)checks.push({ok:false,label:"Logo may use a sharing-page URL",detail:logoHint,tab:"settings",field:activeTheme==="light"&&Core.safeUrl(g("s-logo-light"))?"s-logo-light":"s-logo",eventId:null});
  // Sample board text already has to be replaced, so don't also ask whether it is current.
  var sampleMessage=checks.some(function(item){return item.tab==="announce"&&isSampleCheck(item);});
  checks=checks.concat(NewsletterWorkflows.planningChecks(collectState(),NewsletterWorkflows.chapterToday()).filter(function(item){return !(sampleMessage&&item.field==="ann-quote");}));
  enabledNewsletterImages().forEach(function(image){var hint=NewsletterWorkflows.imageHint(image.url);if(hint)checks.push({ok:false,label:image.label+" may use a sharing-page URL",detail:hint,tab:image.tab,field:image.field,eventId:image.eventId});});
  return checks;
}
function fixReadiness(index){
  var issue=getReadinessChecks()[index];if(!issue)return;
  closeChecklist();setWorkspaceView("edit");
  var field=document.getElementById(issue.field||""),panel=field&&field.closest(".tab-panel");
  switchTabByName(panel?panel.id.slice(4):issue.tab==="settings"&&/^s-(?:subject|preheader|send-date|issue-)/.test(issue.field||"")?"issue":issue.tab||"events");
  if(issue.eventId!=null){eventExpansion[issue.eventId]=true;renderEventList();}
  var target=document.getElementById(issue.field||"")||document.getElementById("event-"+issue.eventId+"-summary")||document.querySelector('#tab-'+(issue.tab||'events')+' input');
  if(target){for(var parent=target.parentElement;parent;parent=parent.parentElement)if(parent.tagName==="DETAILS")parent.open=true;target.focus();target.scrollIntoView({block:"nearest"});}
}

function readinessScore(issues){
  if(!issues.length)return 100;
  return Math.round(issues.filter(function(item){return item.ok;}).length/issues.length*100);
}
function renderReadiness(){
  var issues=getReadinessChecks(),score=readinessScore(issues),open=issues.filter(function(item){return!item.ok;}),blocking=NewsletterReadiness.blockers(issues);
  open=blocking.concat(open.filter(function(item){return item.severity!=="blocker";}));
  syncStarterNotice(issues);syncSeasonPrompt();
  var scoreEl=document.getElementById("readiness-score"),fill=document.getElementById("readiness-fill"),summary=document.getElementById("readiness-summary");
  if(scoreEl)scoreEl.textContent=score+"%";
  document.getElementById("mobile-readiness-count").textContent=open.length?open.length+" to review":"Ready";
  document.getElementById("mobile-readiness").setAttribute("aria-label",score+"% of readiness checks passed. "+(open.length?open.length+" items to review":"All readiness checks pass")+". Open checklist");
  document.getElementById("readiness-count").textContent=blocking.length?blocking.length+" must fix"+(open.length>blocking.length?" · "+(open.length-blocking.length)+" to review":""):open.length?open.length+" to review":"All checks passed";
  var state=blocking.length?"blocked":open.length?"review":"ready",card=document.querySelector(".readiness-card"),track=document.querySelector(".readiness-track");
  if(card)card.dataset.state=state;
  document.getElementById("mobile-readiness").dataset.state=state;
  if(track){track.setAttribute("aria-valuenow",String(score));track.setAttribute("aria-valuetext",score+"% of readiness checks passed. "+(open.length?open.length+" items to review":"All checks passed"));}
  if(fill)fill.style.width=score+"%";
  var imageStatus=document.getElementById("image-load-results");
  if(imageStatus)imageStatus.textContent=enabledNewsletterImages().map(function(image){var result=imageLoadResults[image.url];return image.label+": "+(!result?"Loading image…":!result.ok?"Image could not load":result.width+" × "+result.height+" px");}).join(" · ");
  if(summary)summary.textContent=open.length?(open.length+" item"+(open.length===1?"":"s")+" need attention · "+open[0].label):"All live checks pass. Run the link checker before export.";
  renderStepStatus(issues);renderReviewPanel(issues);renderSendPanel(blocking);
  var reviewImages=document.getElementById("review-image-results");if(reviewImages&&imageStatus)reviewImages.textContent=imageStatus.textContent;
}

function issueStep(issue){
  var field=document.getElementById(issue.field||""),panel=field&&field.closest(".tab-panel");
  if(!panel&&issue.eventId!=null)return "write";
  return stepOfTab(panel?panel.id.slice(4):issue.tab==="settings"&&/^s-(?:subject|preheader|send-date|issue-)/.test(issue.field||"")?"issue":issue.tab||"events");
}
function renderStepStatus(issues){
  var counts={plan:{open:0,blocked:0},write:{open:0,blocked:0},setup:{open:0,blocked:0}};
  issues.forEach(function(issue){if(issue.ok)return;var step=issueStep(issue);if(!counts[step])counts[step]={open:0,blocked:0};counts[step].open++;if(issue.severity==="blocker")counts[step].blocked++;});
  var total=issues.filter(function(issue){return!issue.ok;}).length,blocked=issues.filter(function(issue){return!issue.ok&&issue.severity==="blocker";}).length;
  function set(step,text,state,label){var el=document.getElementById("step-status-"+step);if(!el)return;el.textContent=text;el.dataset.state=state;el.closest(".step-btn").setAttribute("aria-label",label);}
  ["plan","write"].forEach(function(step){var c=counts[step];var name=step==="plan"?"Plan":"Write";set(step,c.open?String(c.open):"✓",c.blocked?"blocked":c.open?"review":"ready",name+(c.open?", "+c.open+" to fix":", done"));});
  set("review",total?String(total):"✓",blocked?"blocked":total?"review":"ready","Review"+(total?", "+total+" open":", all checks pass"));
  set("send",blocked?"!":"",blocked?"blocked":"ready","Send"+(blocked?", "+blocked+" must fix first":""));
}
function readinessRow(issue,index){
  return '<div class="checklist-item '+(issue.ok?'check-passed':'check-warning')+'"><span class="check-icon" aria-hidden="true">'+(issue.ok?"✓":"!")+'</span><div class="check-label">'+escHtml(issue.label)+(issue.detail&&!issue.ok?'<small>'+escHtml(issue.detail)+'</small>':'')+'</div>'+(!issue.ok?'<button class="btn btn-ghost btn-sm" onclick="fixReadiness('+index+')">Fix</button>':'')+'</div>';
}
function renderReviewPanel(issues){
  var list=document.getElementById("review-items");if(!list)return;
  var blockers=[],warnings=[],passed=[];
  issues.forEach(function(issue,index){(issue.ok?passed:issue.severity==="blocker"?blockers:warnings).push(readinessRow(issue,index));});
  document.getElementById("review-summary").textContent=blockers.length?blockers.length+" must fix before sending"+(warnings.length?", "+warnings.length+" worth a look":"")+".":warnings.length?"Nothing blocks sending. "+warnings.length+" worth a look.":"All checks pass. Check links, then continue to Send.";
  document.getElementById("review-summary").dataset.state=blockers.length?"blocked":warnings.length?"review":"ready";
  list.innerHTML=(blockers.length?'<h3 class="checklist-group blocker-group">Must fix before sending</h3>'+blockers.join(""):'')+(warnings.length?'<h3 class="checklist-group">Worth a look</h3>'+warnings.join(""):'')+(passed.length?'<details class="passed-checks"><summary>'+passed.length+' checks passed</summary>'+passed.join("")+'</details>':'');
}
function renderSendPanel(blocking){
  var subject=document.getElementById("send-subject-value");if(!subject)return;
  subject.textContent=g("s-subject").trim()||"No subject yet — add one in Plan.";
  document.getElementById("send-preheader-value").textContent=g("s-preheader").trim()||"No inbox preview yet — add one in Plan.";
  var note=document.getElementById("send-blockers");note.hidden=!blocking.length;
  note.innerHTML=blocking.length?'<strong>'+blocking.length+' item'+(blocking.length===1?'':'s')+' must be fixed before members receive this issue.</strong> <span>You can still copy for a test send.</span> <button type="button" class="btn btn-ghost btn-sm" onclick="switchStep(\'review\')">Go to Review</button>':'';
  var button=document.getElementById("send-copy-html");button.textContent=blocking.length?"Copy anyway":"Copy HTML";button.dataset.blocked=blocking.length?"true":"false";
  var record=typeof readHTMLCopyRecord==="function"?readHTMLCopyRecord():null,status=document.getElementById("send-html-status");
  if(status)status.textContent=!record?"Copy this last, after the subject and inbox preview.":record.signature!==NewsletterWorkflows.fingerprint(generateHTML())?"Edited since you last copied. Copy again before pasting into Brevo.":"Unchanged since you copied it "+new Date(record.at).toLocaleString()+".";
}
function sendCopy(kind){
  var status=document.getElementById("send-status"),text=kind==="subject"?g("s-subject"):kind==="preheader"?g("s-preheader"):generateHTML();
  function show(message){status.hidden=false;status.textContent=message;}
  if(!String(text).trim()){show(kind==="subject"?"Add a subject in Plan → Subject & dates first.":"Add an inbox preview in Plan → Subject & dates first.");return;}
  copyTextSafely(text,function(){
    if(kind==="html"){rememberHTMLCopy(text);renderReadiness();}
    show(kind==="subject"?"Subject copied. Paste it into Brevo, then copy the inbox preview.":kind==="preheader"?"Inbox preview copied. Paste it into Brevo, then copy the HTML.":"HTML copied. Paste it into Brevo’s code editor and send yourself a test. Nothing has been sent.");
  },function(){show("Could not copy. Select the text and copy it manually, or use Download .html.");});
}
function showReadinessChecklist(copyMode){
  checklistCopyMode=copyMode;
  var issues=getReadinessChecks();

  var el=document.getElementById("checklist-items");
  function checkRow(i,index){
    return '<div class="checklist-item '+(i.ok?'check-passed':'check-warning')+'"><span class="check-icon" aria-hidden="true">'+(i.ok?"✓":"!")+'</span><div class="check-label">'+escHtml(i.label)+(i.detail&&!i.ok?'<small>'+escHtml(i.detail)+'</small>':'')+'</div>'+(!i.ok?'<button class="btn btn-ghost btn-sm" onclick="fixReadiness('+index+')">Fix</button>':'')+'</div>';
  }
  var blockers=[],warnings=[],passed=[];
  issues.forEach(function(i,index){(i.ok?passed:i.severity==="blocker"?blockers:warnings).push(checkRow(i,index));});
  el.innerHTML=(blockers.length?'<h3 class="checklist-group blocker-group">Must fix before sending</h3>'+blockers.join(""):'')+
    (warnings.length&&blockers.length?'<h3 class="checklist-group">Worth a look</h3>':'')+warnings.join("")+
    (passed.length?'<details class="passed-checks"><summary>'+passed.length+' checks passed</summary>'+passed.join("")+'</details>':'');
  warnings=warnings.concat(blockers);
  document.getElementById("checklist-title").textContent=copyMode?"Copy to Brevo":"Newsletter Readiness";
  document.getElementById("checklist-subtitle").textContent=blockers.length?blockers.length+" item"+(blockers.length===1?"":"s")+" must be fixed before members receive this issue"+(copyMode?". You can still copy a draft for testing.":"."):warnings.length?warnings.length+" item"+(warnings.length===1?"":"s")+" to review. You can still copy while finishing your draft.":"All content checks passed. Send yourself a test before sending to members.";
  var primary=document.getElementById("checklist-primary");
  primary.hidden=!copyMode;primary.dataset.blocked=blockers.length?"true":"false";
  primary.textContent=blockers.length?"Copy anyway":"Copy HTML";
  document.getElementById("checklist-brevo").hidden=!copyMode;
  document.getElementById("checklist-html-step").hidden=!copyMode;
  document.getElementById("checklist-back").textContent="Back to editing";
  var subject=g("s-subject").trim(),preheader=g("s-preheader").trim();
  document.getElementById("checklist-copy-guidance").hidden=!copyMode;
  document.getElementById("checklist-copy-guidance").open=true;
  document.getElementById("checklist-subject-value").value=subject;
  document.getElementById("checklist-preheader-value").value=preheader;
  document.getElementById("copy-subject-btn").disabled=!subject;
  document.getElementById("copy-preheader-btn").disabled=!preheader;
  document.getElementById("checklist-copy-status").textContent="";
  document.getElementById("checklist-copy-status").hidden=true;
  document.querySelector(".checklist-body").scrollTop=0;
  document.getElementById("html-copy-freshness").hidden=!copyMode;
  if(copyMode)syncHTMLCopyStatus();
  document.getElementById("checklist-modal").classList.add("open");
  lastFocusedBeforeModal=document.activeElement;
  var toolbar=lastFocusedBeforeModal&&lastFocusedBeforeModal.closest(".toolbar-menu");
  if(toolbar)lastFocusedBeforeModal=toolbar.querySelector("summary");
  var dialog=document.querySelector("#checklist-modal .modal");
  dialog.scrollTop=0;el.scrollTop=0;
  setTimeout(function(){document.getElementById("checklist-title").focus({preventScroll:true});dialog.scrollTop=0;el.scrollTop=0;},0);
}
function checklistThenCopy(){showReadinessChecklist(true);}
function openReadinessChecklist(){showReadinessChecklist(false);}

function closeChecklist(){
  document.getElementById("checklist-modal").classList.remove("open");
  if(lastFocusedBeforeModal&&lastFocusedBeforeModal.focus)lastFocusedBeforeModal.focus();
}
function proceedCopy(){if(checklistCopyMode)doCopy();else closeChecklist();}

function collectEnabledLinks(){
  var links=[];
  function add(label,url){if(String(url||"").trim())links.push({label:label,url:String(url).trim(),safe:Core.safeUrl(url)});}
  add("Website",g("s-website"));add("Instagram",g("s-ig-url"));add("LinkedIn",g("s-li-url"));add("GroupMe",g("s-gm-url"));
  if(showFeatured&&showFeatButton)add("Featured button",g("feat-btn-url"));
  if(showLinks)[1,2,3].forEach(function(n){add("Quick link "+n,g("ql"+n+"-url"));});
  events.forEach(function(event,index){if(event.showLink)add("Event "+(index+1)+" button",event.linkUrl);});
  enabledBlocks().forEach(function(item){
    var block=item.block,name=blockLabel(item.section,block);
    if(item.section.type==="spotlight"&&String(block.btnText||"").trim())add(name+" button",block.btnUrl);
    if(item.section.type==="recap"&&String(block.linkText||"").trim())add(name+" button",block.linkUrl);
    if(item.section.type==="opportunities")block.items.forEach(function(entry,index){if(String(entry.title||"").trim())add(name+" · "+(entry.title||"item "+(index+1)),entry.url);});
  });
  return links;
}
function linkCheckRow(result){
  var icon=result.status==="ok"?"✅":result.status==="redirect"?"↪️":result.status==="invalid"||result.status==="broken"?"⚠️":"ℹ️";
  return '<div class="link-result">'+icon+' <strong>'+escHtml(result.label)+'</strong> — '+escHtml(result.message)+'</div>';
}
function probeLink(link){
  if(!link.safe)return Promise.resolve({label:link.label,status:"invalid",message:"Invalid URL"});
  var controller=typeof AbortController!=="undefined"?new AbortController():null;
  var timer=controller?setTimeout(function(){controller.abort();},7000):null;
  return fetch(link.safe,{method:"HEAD",redirect:"follow",cache:"no-store",signal:controller?controller.signal:undefined}).then(function(response){
    if(timer)clearTimeout(timer);
    if(!response.ok){var blocked=[401,403,405,429].indexOf(response.status)>=0;return{label:link.label,status:blocked?"unverified":"broken",message:blocked?"The site blocked the automated check (HTTP "+response.status+")":"Returned HTTP "+response.status};}
    var redirected=Boolean(response.redirected)||Boolean(response.url&&response.url!==link.safe);
    return{label:link.label,status:redirected?"redirect":"ok",message:redirected?"Redirects to "+response.url:"Reachable"};
  }).catch(function(){if(timer)clearTimeout(timer);return{label:link.label,status:"unverified",message:"Could not verify from this browser (the site may block automated checks)"};});
}
function reviewNewsletterLinks(){
  setWorkspaceView("edit");
  var readiness=document.querySelector(".readiness-card");readiness.open=true;
  readiness.querySelector("summary").focus();readiness.scrollIntoView({block:"nearest"});
  return checkAllLinks();
}
var linkChecker=null;
function getLinkChecker(){
  if(!linkChecker)linkChecker=NewsletterLinks.createChecker({collectLinks:collectEnabledLinks,probe:probeLink,onStatus:function(status){
    var container=document.getElementById("link-check-results");
    if(status.state==="complete")container.innerHTML=status.results.map(linkCheckRow).join("");
    else container.textContent=status.state==="checking"?"Checking "+status.count+" links…":status.state==="stale"?"Links changed. Run Check Links again.":"No enabled links to check.";
    var review=document.getElementById("review-link-results");if(review)review.innerHTML=container.innerHTML;
  }});
  return linkChecker;
}
function checkAllLinks(){document.querySelector(".readiness-card").open=true;return getLinkChecker().run();}

function exportStatus(message){
  var status=document.getElementById("checklist-copy-status");status.textContent=message;status.hidden=false;
}
function copySubject(){
  copyTextSafely(g("s-subject"),function(){exportStatus("Subject copied. Paste it into Brevo, then copy the inbox preview. The clipboard now contains the subject. Copy HTML last.");},function(){copyGuidanceError("subject");});
}
function copyPreheader(){
  copyTextSafely(g("s-preheader"),function(){exportStatus("Inbox preview copied. Paste it into Brevo, then copy HTML. The clipboard now contains the inbox preview, not HTML.");},function(){copyGuidanceError("inbox preview");});
}
function copyGuidanceError(field){exportStatus("Could not copy the "+field+". Select its text and copy it manually.");}
function copyTextSafely(text,onSuccess,onFailure){
  function fallback(){try{fallbackCopy(text,onSuccess,onFailure);}catch(error){onFailure();}}
  try{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(onSuccess).catch(fallback);else fallback();}catch(error){fallback();}
}

function doCopy(){
  var html=generateHTML(),btn=document.getElementById("checklist-primary");
  btn.disabled=true;
  copyTextSafely(html,function(){
    btn.disabled=false;btn.focus({preventScroll:true});
    rememberHTMLCopy(html);
    exportStatus(NewsletterWorkflows.fingerprint(html)===NewsletterWorkflows.fingerprint(generateHTML())?"HTML copied. Paste it into your campaign’s HTML editor in Brevo. This is a copy only; your newsletter has not been sent. Send yourself a test before sending to members.":"Earlier HTML copied. The newsletter changed while copying; use Copy updated HTML again before pasting into Brevo.");
  },function(){
    btn.disabled=false;btn.focus({preventScroll:true});
    exportStatus("HTML could not be copied. Try Copy HTML again, or use Export → Download .html and open the file to copy its source.");
  });
}

/* ── NEW ISSUE ── */
function confirmNewIssue(){
  if(!confirm("Start a fresh issue? This will clear the current draft. Your saved templates will stay.")) return;
  startBlankIssue();
}
function startBlankIssue(){
  backupCurrentDraft("Before starting new issue");
  // The replacement draft is autosaved below; do not remove the last saved copy first.
  // Reset to defaults
  events=[
    {id:allocateEventId(),date:"MON DD",title:"Event Name",time:"6:00 PM",location:"Hitchcock Hall",description:"Brief description of the event.",eventType:"event",accent:"blue",showImg:false,imgUrl:"",imgAlt:""},
  ];
  featuredPractice=false;
  showFeatured=true; showAnnounce=true; showLinks=true; showFeatImg=false; showFeatButton=true;
  sections=null; blocks={};
  activeTheme="light";
  document.getElementById("email-width").value="680";
  var blanks={
    "feat-title":"","feat-date":"","feat-location":"","feat-desc":"",
    "feat-img-url":"","feat-img-alt":"",
    "feat-btn-text":"RSVP Now","feat-btn-url":"https://org.osu.edu/asme/calendar/",
    "ann-title":"From the Board","ann-quote":"","ann-author":"",
    "issue-bar-text":"Biweekly Newsletter · "+new Date().toLocaleDateString('en-US',{month:'long',year:'numeric'}),
    "s-subject":"","s-preheader":"","s-send-date":"","s-issue-from":"","s-issue-through":"","feat-dateISO":"","ann-confirmed-for":"","s-plan-issue":"","s-email-theme":""
  };
  Object.keys(blanks).forEach(function(k){var el=document.getElementById(k);if(el)el.value=blanks[k];});
  applyOrganizationDefaults(getOrganizationDefaults());
  // Synchronize every section control with the reset state, including image/button toggles.
  applyState(collectState());
  switchTabByName("events");
}

/* ── EXPORT / IMPORT TEMPLATES ── */
function exportTemplates(){
  var tpls=getTemplates();
  if(!tpls.length){alert("No saved templates to export.");return;}
  var blob=new Blob([JSON.stringify(tpls,null,2)],{type:"application/json"});
  var a=document.createElement("a");
  a.href=URL.createObjectURL(blob);
  a.download="asme-newsletter-templates.json";
  a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);},1000);
}

function importTemplates(ev){
  var file=ev.target.files[0]; if(!file) return;
  var reader=new FileReader();
  reader.onload=function(e){
    try{
      var imported=JSON.parse(e.target.result);
      if(!Array.isArray(imported)) throw new Error("Invalid format");
      var existing=getTemplates();
      var accepted=0;
      imported.slice(0,100).forEach(function(t){
        if(t&&typeof t.name==="string"&&t.name.trim()&&t.state){
          var clean={name:t.name.trim().slice(0,120),state:Core.sanitizeState(t.state),saved:String(t.saved||new Date().toLocaleDateString()).slice(0,80)};
          existing=existing.filter(function(x){return x.name!==clean.name;});
          existing.push(clean);accepted++;
        }
      });
      setTemplates(existing);
      renderTemplateList();
      alert("Imported "+accepted+" valid template(s).");
    }catch(e){alert("Import failed: "+e.message);}
  };
  reader.readAsText(file);
  ev.target.value=""; // reset so same file can be re-imported
}

/* ── END OF SEMESTER built-in template ── */
// (injected into loadBuiltInTemplate via patch below)

function copyHTML(){showReadinessChecklist(true);doCopy();}
function fallbackCopy(text,cb,onFailure){var ta=document.createElement("textarea");ta.value=text;ta.style.cssText="position:fixed;opacity:0;";document.body.appendChild(ta);try{ta.select();var copied=document.execCommand("copy");}finally{document.body.removeChild(ta);}if(copied)cb();else if(onFailure)onFailure();else alert("Copy was blocked. Try Copy HTML again, or download the HTML file.");}
function downloadHTML(){
  var html=generateHTML(),blob=new Blob([html],{type:"text/html"}),a=document.createElement("a");
  a.href=URL.createObjectURL(blob);a.download=Core.exportFilename(g("s-subject")||g("issue-bar-text"),"html");a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);},1000);
}
