/* Starter content: the first-run sample, the built-in layouts, and detection of
   starter copy left in an issue. Starter copy is illustrative and must not be sent. */
(function(global){
  "use strict";
  var LAYOUTS={
      default:{
        activeTheme:"light",
        showFeatured:true,showAnnounce:true,showLinks:true,showFeatImg:false,showFeatButton:true,
        fields:{
          "s-subject":"ASME OSU Biweekly Newsletter",
          "s-preheader":"Your biweekly update from ASME at The Ohio State University.",
          "issue-bar-text":"Biweekly Newsletter · May 2026",
          "feat-title":"Industry Night: Meet Top Engineering Employers",
          "feat-date":"Friday, May 29th · 6:00–8:30 PM",
          "feat-location":"Hitchcock Hall, Room 131",
          "feat-desc":"Network with recruiters and engineers from Honda, Rolls-Royce, P&G, and more. Bring your resume and dress business casual. Pizza provided.",
          "feat-btn-text":"RSVP Now",
          "feat-btn-url":"https://org.osu.edu/asme/calendar/",
          "ann-title":"From the Board",
          "ann-quote":"“We’re thrilled to kick off the year with our biggest lineup of events yet. Whether you’re here to build skills, network with industry, or meet fellow engineers, there’s something for everyone this semester.”",
          "ann-author":"Matthew Allen, ASME OSU President 2026–2027",
          "ql1-title":"Join ASME","ql1-sub":"Access events and opportunities.","ql1-btn":"Join Now","ql1-url":"https://org.osu.edu/asme/join/",
          "ql2-title":"Calendar","ql2-sub":"See all upcoming events.","ql2-btn":"See Events","ql2-url":"https://org.osu.edu/asme/calendar/",
          "ql3-title":"Sponsor Us","ql3-sub":"Reach ME students at OSU.","ql3-btn":"Partner","ql3-url":"https://org.osu.edu/asme/sponsor-asme/"
        },
        events:[
          {date:"MAY 28",title:"CAD Workshop: SolidWorks Basics",time:"5:00 PM",location:"Hitchcock 131",description:"Hands-on intro to SolidWorks for beginners. Laptops provided or bring your own.",accent:"blue",showImg:false,imgUrl:"",imgAlt:""},
          {date:"JUN 4",title:"General Body Meeting",time:"6:00 PM",location:"Hitchcock 035",description:"Monthly GBM with project updates, semester announcements, and free food.",accent:"red",showImg:false,imgUrl:"",imgAlt:""}
        ]
      },
      sponsor:{
        activeTheme:"light",
        showFeatured:true,showAnnounce:true,showLinks:true,showFeatImg:false,showFeatButton:true,
        fields:{
          "s-subject":"ASME OSU Sponsor Spotlight",
          "s-preheader":"Meet this issue's featured sponsor and see upcoming career events.",
          "issue-bar-text":"Sponsor Spotlight · May 2026",
          "feat-title":"Sponsor Spotlight: Partnering With ASME at Ohio State",
          "feat-date":"Featured Partner · Recruiting and Outreach",
          "feat-location":"Ohio State Mechanical Engineering",
          "feat-desc":"This issue highlights one of the organizations supporting ASME at OSU, plus upcoming opportunities for students to connect with industry representatives.",
          "feat-btn-text":"View Sponsor Info",
          "feat-btn-url":"https://org.osu.edu/asme/sponsor-asme/",
          "ann-title":"Why Sponsorship Matters",
          "ann-quote":"Sponsor support helps us host technical workshops, professional development nights, plant tours, and student networking events throughout the year.",
          "ann-author":"ASME OSU Executive Board",
          "ql1-title":"Sponsor ASME","ql1-sub":"Reach mechanical engineering students at OSU.","ql1-btn":"Partner With Us","ql1-url":"https://org.osu.edu/asme/sponsor-asme/",
          "ql2-title":"Career Events","ql2-sub":"See upcoming professional opportunities.","ql2-btn":"View Calendar","ql2-url":"https://org.osu.edu/asme/calendar/",
          "ql3-title":"Contact Us","ql3-sub":"Talk with the ASME leadership team.","ql3-btn":"Get in Touch","ql3-url":"https://org.osu.edu/asme/contact/"
        },
        events:[
          {date:"MAY 30",title:"Resume Review Night",time:"5:30 PM",location:"Hitchcock 131",description:"Bring a printed or digital resume for feedback from peers, officers, and industry guests.",accent:"blue",showImg:false,imgUrl:"",imgAlt:""},
          {date:"JUN 6",title:"Industry Q&A Panel",time:"6:00 PM",location:"Scott Lab E100",description:"Ask engineers about internships, full-time roles, research experience, and what to expect after graduation.",accent:"red",showImg:false,imgUrl:"",imgAlt:""}
        ]
      },
      gbm:{
        activeTheme:"navy",
        showFeatured:true,showAnnounce:true,showLinks:true,showFeatImg:false,showFeatButton:false,
        fields:{
          "s-subject":"ASME OSU General Body Meeting",
          "s-preheader":"Meeting agenda, project updates, and upcoming ASME events.",
          "issue-bar-text":"General Body Meeting · May 2026",
          "feat-title":"General Body Meeting",
          "feat-date":"Wednesday, June 4th · 6:00 PM",
          "feat-location":"Hitchcock Hall 035",
          "feat-desc":"Join us for officer updates, project announcements, upcoming event details, and time to meet other mechanical engineering students.",
          "ann-title":"Meeting Agenda",
          "ann-quote":"We will cover upcoming workshops, committee opportunities, project timelines, and ways to get involved this semester.",
          "ann-author":"ASME OSU Executive Board",
          "ql1-title":"Join ASME","ql1-sub":"Become an active member.","ql1-btn":"Join Now","ql1-url":"https://org.osu.edu/asme/join/",
          "ql2-title":"Calendar","ql2-sub":"See what is coming up next.","ql2-btn":"See Events","ql2-url":"https://org.osu.edu/asme/calendar/",
          "ql3-title":"Instagram","ql3-sub":"Follow for reminders and photos.","ql3-btn":"Follow Us","ql3-url":"https://www.instagram.com/asmeohiostate/"
        },
        events:[
          {date:"JUN 4",title:"General Body Meeting",time:"6:00 PM",location:"Hitchcock 035",description:"Monthly GBM with project updates, semester announcements, and food.",accent:"red",showImg:false,imgUrl:"",imgAlt:""},
          {date:"JUN 11",title:"Committee Interest Night",time:"5:30 PM",location:"Hitchcock 131",description:"Learn about events, outreach, design, sponsorship, and communications roles.",accent:"blue",showImg:false,imgUrl:"",imgAlt:""}
        ]
      },
      workshop:{
        activeTheme:"navy",
        showFeatured:true,showAnnounce:false,showLinks:true,showFeatImg:false,showFeatButton:true,
        fields:{
          "s-subject":"ASME OSU Workshop Week",
          "s-preheader":"Build technical skills with hands-on ASME workshops.",
          "issue-bar-text":"Workshop Week · May 2026",
          "feat-title":"CAD Workshop: SolidWorks Basics",
          "feat-date":"Thursday, May 28th · 5:00 PM",
          "feat-location":"Hitchcock Hall 131",
          "feat-desc":"A hands-on introduction to SolidWorks for beginners. Bring your laptop if you have one, or use a provided workstation.",
          "feat-btn-text":"Reserve a Spot",
          "feat-btn-url":"https://org.osu.edu/asme/calendar/",
          "ql1-title":"Prep Materials","ql1-sub":"Review files before the workshop.","ql1-btn":"Open Files","ql1-url":"https://org.osu.edu/asme/",
          "ql2-title":"Calendar","ql2-sub":"See future skill sessions.","ql2-btn":"See Events","ql2-url":"https://org.osu.edu/asme/calendar/",
          "ql3-title":"Suggest a Topic","ql3-sub":"Tell us what to teach next.","ql3-btn":"Submit Idea","ql3-url":"https://org.osu.edu/asme/contact/"
        },
        events:[
          {date:"MAY 28",title:"SolidWorks Basics",time:"5:00 PM",location:"Hitchcock 131",description:"Sketches, extrudes, assemblies, and practical workflow tips for new CAD users.",accent:"blue",showImg:false,imgUrl:"",imgAlt:""},
          {date:"JUN 2",title:"Resume Workshop",time:"6:00 PM",location:"TBD",description:"Tune up your engineering resume before career fair season.",accent:"gold",showImg:false,imgUrl:"",imgAlt:""}
        ]
      },
      social:{
        activeTheme:"navy",
        showFeatured:true,showAnnounce:true,showLinks:true,showFeatImg:false,showFeatButton:true,
        fields:{
          "s-subject":"ASME OSU Social + Recruitment Night",
          "s-preheader":"Meet ASME members, invite friends, and get involved.",
          "issue-bar-text":"Social + Recruitment · May 2026",
          "feat-title":"ASME Mixer and New Member Night",
          "feat-date":"Friday, May 31st · 7:00 PM",
          "feat-location":"Ohio Union",
          "feat-desc":"Bring a friend and meet other mechanical engineering students. We will have food, quick introductions, and low-pressure ways to get involved.",
          "feat-btn-text":"Invite a Friend",
          "feat-btn-url":"https://org.osu.edu/asme/join/",
          "ann-title":"New Members Welcome",
          "ann-quote":"You do not need prior ASME experience to show up. Come for the people, stay for the projects, events, and professional opportunities.",
          "ann-author":"ASME OSU Membership Team",
          "ql1-title":"Join ASME","ql1-sub":"Get connected this semester.","ql1-btn":"Join Now","ql1-url":"https://org.osu.edu/asme/join/",
          "ql2-title":"Instagram","ql2-sub":"See event reminders.","ql2-btn":"Follow Us","ql2-url":"https://www.instagram.com/asmeohiostate/",
          "ql3-title":"Calendar","ql3-sub":"Find the next event.","ql3-btn":"See Events","ql3-url":"https://org.osu.edu/asme/calendar/"
        },
        events:[
          {date:"MAY 31",title:"Mixer and New Member Night",time:"7:00 PM",location:"Ohio Union",description:"A casual social for current members, new members, and friends interested in ASME.",accent:"green",showImg:false,imgUrl:"",imgAlt:""},
          {date:"JUN 5",title:"Officer Interest Chat",time:"5:30 PM",location:"TBD",description:"Ask current officers what leadership roles look like and how to get involved.",accent:"red",showImg:false,imgUrl:"",imgAlt:""}
        ]
      }
      ,endofterm:{
        activeTheme:"navy",
        showFeatured:false,showAnnounce:true,showLinks:true,showFeatImg:false,showFeatButton:false,
        fields:{
          "s-subject":"ASME OSU — End of Semester Wrap-Up",
          "s-preheader":"Thanks for an amazing semester. See you next year!",
          "issue-bar-text":"End of Semester · May 2026",
          "ann-title":"Thanks for an Amazing Semester",
          "ann-quote":"From workshops to industry nights, it has been a fantastic semester. We are proud of everything we accomplished together and excited for what is next. Enjoy your break and we will see you in the fall!",
          "ann-author":"ASME OSU Executive Board",
          "ql1-title":"Follow Us","ql1-sub":"Stay connected over the summer.","ql1-btn":"Instagram","ql1-url":"https://www.instagram.com/asmeohiostate/",
          "ql2-title":"Join Next Year","ql2-sub":"Sign up early for fall membership.","ql2-btn":"Join ASME","ql2-url":"https://org.osu.edu/asme/join/",
          "ql3-title":"Give Feedback","ql3-sub":"Help us improve for next semester.","ql3-btn":"Survey","ql3-url":"https://org.osu.edu/asme/"
        },
        events:[
          {date:"MAY 15",title:"End of Year Social",time:"6:00 PM",location:"TBD — Watch Instagram",description:"Celebrate the end of the semester with food, games, and good company. All members welcome.",accent:"green",showImg:false,imgUrl:"",imgAlt:""},
          {date:"APR 30",title:"Final GBM of the Semester",time:"6:00 PM",location:"Hitchcock 035",description:"Year-end recap, officer transition preview, and thank-yous from the board.",accent:"red",showImg:false,imgUrl:"",imgAlt:""}
        ]
      }
    };

  var FIRST_RUN={
    fields:{
      "feat-title":"Industry Night: Meet Top Engineering Employers",
      "feat-date":"Friday, May 29th \u00b7 6:00\u20138:30 PM",
      "feat-location":"Hitchcock Hall, Room 131",
      "feat-desc":"Network with recruiters and engineers from Honda, Rolls-Royce, P&G, and more. Bring your resume and dress business casual. Pizza provided.",
      "feat-btn-text":"RSVP Now","feat-btn-url":"https://org.osu.edu/asme/calendar/",
      "feat-img-url":"","feat-img-alt":"Event photo",
      "ann-title":"From the Board",
      "ann-quote":"\u201cWe\u2019re thrilled to kick off the year with our biggest lineup of events yet. Whether you\u2019re here to build skills, network with industry, or meet fellow engineers, there\u2019s something for everyone this semester.\u201d",
      "ann-author":"ASME OSU Executive Board",
      "issue-bar-text":"Biweekly Newsletter \u00b7 Sample issue"
    },
    events:[
      {id:1,date:"MAY 28",title:"CAD Workshop: SolidWorks Basics",time:"5:00 PM",location:"Hitchcock 131",description:"Hands-on intro to SolidWorks for beginners. Laptops provided or bring your own.",eventType:"workshop",accent:"blue",showImg:false,imgUrl:"",imgAlt:"",showLink:false,linkUrl:"",linkText:"Learn More"},
      {id:2,date:"JUN 4",title:"General Body Meeting",time:"6:00 PM",location:"Hitchcock 035",description:"Monthly GBM with project updates, semester announcements, and free food.",eventType:"gbm",accent:"red",showImg:false,imgUrl:"",imgAlt:"",showLink:false,linkUrl:"",linkText:"Learn More"}
    ]
  };

  // Text shorter than this is too generic ("From the Board", "General Body Meeting") to call starter copy.
  var MIN_LENGTH=24;
  // Dates are left to the freshness checks; they are too generic to call sample copy.
  var CHECKED_FIELDS={"feat-title":"featured","feat-desc":"featured","ann-quote":"announce","ann-title":"announce"};
  function normalize(value){
    return String(value==null?"":value).toLowerCase().replace(/[\u2018\u2019\u201c\u201d"'`]/g,"").replace(/[^a-z0-9]+/g," ").trim();
  }
  var catalogue=null;
  function buildCatalogue(){
    var fieldText=new Set(),eventText=new Set();
    function addField(id,value){if(CHECKED_FIELDS[id]){var key=normalize(value);if(key.length>=MIN_LENGTH)fieldText.add(key);}}
    function addEvent(event){[event.title,event.description].forEach(function(value){var key=normalize(value);if(key.length>=MIN_LENGTH)eventText.add(key);});}
    [FIRST_RUN].concat(Object.keys(LAYOUTS).map(function(key){return LAYOUTS[key];})).forEach(function(source){
      Object.keys(source.fields||{}).forEach(function(id){addField(id,source.fields[id]);});
      (source.events||[]).forEach(addEvent);
    });
    // Event presets are starter copy too.
    ["Brief description of the event.","Hands-on workshop. Bring your laptop. Open to all skill levels.","Come hang out with fellow ASME members. Food and fun provided!"].forEach(function(text){eventText.add(normalize(text));});
    return {fieldText:fieldText,eventText:eventText};
  }
  function starterFindings(state){
    if(!catalogue)catalogue=buildCatalogue();
    var findings=[],fields=(state&&state.fields)||{};
    Object.keys(CHECKED_FIELDS).forEach(function(id){
      var section=CHECKED_FIELDS[id];
      if(section==="featured"&&state.showFeatured===false)return;
      if(section==="announce"&&state.showAnnounce===false)return;
      if(catalogue.fieldText.has(normalize(fields[id])))findings.push({section:section,field:id,eventId:null});
    });
    ((state&&state.events)||[]).forEach(function(event){
      if(event.sourceEventId)return;
      var key=["title","description"].find(function(name){return catalogue.eventText.has(normalize(event[name]));});
      if(key)findings.push({section:"events",field:"event-"+event.id+"-"+key,eventId:event.id});
    });
    return findings;
  }
  function monthLabel(now){return (now||new Date()).toLocaleDateString("en-US",{month:"long",year:"numeric",timeZone:"America/New_York"});}
  function layout(key,now){
    if(!Object.prototype.hasOwnProperty.call(LAYOUTS,key))return null;
    var copy=JSON.parse(JSON.stringify(LAYOUTS[key])),bar=copy.fields["issue-bar-text"]||"";
    // Layout copy is a sample, but its issue bar should never carry a stale month.
    copy.fields["issue-bar-text"]=bar.replace(/\s*\u00b7.*$/,"")+" \u00b7 "+monthLabel(now);
    return copy;
  }
  function firstRun(){return JSON.parse(JSON.stringify(FIRST_RUN));}
  global.NewsletterStarters={layout:layout,layoutKeys:Object.keys(LAYOUTS),firstRun:firstRun,starterFindings:starterFindings,normalize:normalize};
})(typeof window!=="undefined"?window:globalThis);
