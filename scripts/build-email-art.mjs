// Paints the newsletter header scenes: one simple idea per season, by day (light) and night (navy).
// Usage: node scripts/build-email-art.mjs [theme ...]   (macOS with Google Chrome; set CHROME if it is elsewhere)
import {execFile} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
const run=promisify(execFile),W=760,H=220,OUT=fileURLToPath(new URL('../assets/email-art/',import.meta.url));
const CHROME=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
// The top of each sky. It must match the theme's headerBg in newsletter-themes.js, so the scene melts into the header.
// Every theme keeps the standard header color, so the logo always sits on the chapter's usual white or navy.
export const SKY=Object.fromEntries(['halloween','fall','winter','finals','spring'].map(id=>[id,{light:'#ffffff',navy:'#0f3460'}]));

/* ── Paint kit ── */
const n=v=>Math.round(v*10)/10;
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
let defs='',uid=0;
const P=(d,f,o='')=>`<path d="${d}" fill="${f}" ${o}/>`;
const S=(d,c,w,o='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
const C=(x,y,r,f,o='')=>`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}" ${o}/>`;
const E=(x,y,a,b,f,o='')=>`<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(a)}" ry="${n(b)}" fill="${f}" ${o}/>`;
const R=(x,y,w,h,f,q=0,o='')=>`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${q}" fill="${f}" ${o}/>`;
const at=(x,y,s,a,b,o='')=>`<g transform="translate(${n(x)} ${n(y)}) rotate(${a}) scale(${s})" ${o}>${b}</g>`;
const op=v=>`opacity="${v}"`;
const stops=list=>list.map(([o,c,a=1])=>`<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
function lin(list,x1=0,y1=0,x2=0,y2=1){const id='g'+uid++;defs+=`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(list)}</linearGradient>`;return `url(#${id})`;}
function rad(list,cx=.5,cy=.5,r=.5){const id='g'+uid++;defs+=`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(list)}</radialGradient>`;return `url(#${id})`;}
const blur=v=>{const id='b'+uid++;defs+=`<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${v}"/></filter>`;return `filter="url(#${id})"`;};
const glow=(x,y,r,c,a=.8)=>C(x,y,r,rad([[0,c,a],[.35,c,a*.45],[1,c,0]]));
const sky=list=>R(0,0,W,H,lin(list));
function cloud(x,y,s,c,o){let b='';[[0,0,26,8],[-14,-5,12,9],[4,-10,15,11],[19,-4,11,8]].forEach(([a,b2,r1,r2])=>b+=E(a,b2,r1,r2,c));return at(x,y,s,0,b,o+' '+blur(1.6));}

/* ── Trees ── */
function limbs(x,base,h,w,seed,spread=.55,depth=6){
  const r=rng(seed),tips=[],segs=[];
  (function grow(x,y,a,len,w,d){
    const bend=(r()-.5)*.22,x2=x+Math.sin(a+bend)*len,y2=y-Math.cos(a+bend)*len,w2=w*.7,px=Math.cos(a),py=Math.sin(a),qx=Math.cos(a+bend),qy=Math.sin(a+bend);
    segs.push({d:`M${n(x-px*w/2)} ${n(y-py*w/2)}Q${n((x+x2)/2-px*w*.42+bend*6)} ${n((y+y2)/2-py*w*.42)} ${n(x2-qx*w2/2)} ${n(y2-qy*w2/2)}L${n(x2+qx*w2/2)} ${n(y2+qy*w2/2)}Q${n((x+x2)/2+px*w*.42+bend*6)} ${n((y+y2)/2+py*w*.42)} ${n(x+px*w/2)} ${n(y+py*w/2)}Z`,x,y,x2,y2,w});
    if(d<=0){tips.push([x2,y2]);return;}
    if(d<depth-1)tips.push([x2,y2]);
    const k=d>depth-2?3:2;for(let i=0;i<k;i++){const t=k===1?0:i/(k-1)*2-1;grow(x2,y2,a*.72+t*spread*(.75+r()*.5)+(r()-.5)*.2,len*(.68+r()*.16),w2*(k===3&&i!==1?.72:.86),d-1);}
  })(x,base,(r()-.5)*.08,h*.3,w,depth);
  return{segs,tips};
}
function bark(t,x,base,w,c,lite){return P(`M${x-w*.5} ${base-w}Q${x-w*.6} ${base-1} ${x-w*1.5} ${base+1.5}H${x+w*1.5}Q${x+w*.6} ${base-1} ${x+w*.5} ${base-w}Z`,c)+t.segs.map(s=>P(s.d,c)).join('')+(lite?t.segs.filter(s=>s.w>1.6).map(s=>S(`M${n(s.x-s.w*.28)} ${n(s.y)}L${n(s.x2-s.w*.2)} ${n(s.y2)}`,lite,n(s.w*.22),op(.7))).join(''):'');}

/* ── Campus ── */

const stars=(seed,k,yMax,c='#fff')=>{const r=rng(seed);let b='';for(let i=0;i<k;i++){const y=14+r()*yMax;b+=C(r()*W,y,.35+r()*.75,c,op(n(.35+r()*.6)));}return b;};
const moon=(x,y,r,c,halo)=>glow(x,y,r*3.6,halo,.55)+C(x,y,r,rad([[0,'#fffdf2'],[.75,c],[1,c]],.38,.35,.75))+[[-.35,-.2,.2],[.25,.1,.26],[-.1,.45,.16],[.4,-.42,.12]].map(([a,b,q])=>C(x+a*r,y+b*r,q*r,'#8a6a3a',op(.14))).join('');

function pumpkin(x,base,s,face,lit){
  const g=rad([[0,'#ffb347'],[.5,'#f07f1a'],[1,'#a8430c']],.36,.3,.8),in1=rad([[0,'#fff6b8'],[.6,'#ffcf3f'],[1,'#ff9a1f']]);let b=E(4,0,25,3.6,'#120617',op(.35));
  [[-15,10],[15,10],[-8,11.5],[8,11.5],[0,10.5]].forEach(([a,w])=>b+=E(a,-15,w,15.6-Math.abs(a)*.12,g));
  b+=S('M-10.6 -28Q-17 -15 -10.6 -2M10.6 -28Q17 -15 10.6 -2M-3.6 -30Q-7 -15 -3.6 0M3.6 -30Q7 -15 3.6 0','#8f3708',.9,op(.55))+S('M-17 -24Q-22 -16 -18 -8','#ffd08a',1.6,op(.7));
  b+=P('M-3 -28Q-2 -34 -6 -38L-1.5 -39.5Q2 -35 3.2 -28.4Q0 -26.6 -3 -28Z',lin([[0,'#7d8f3c'],[1,'#3f5423']]))+S('M2.6 -30Q9 -37 13 -32T18 -33','#5e7430',1.1);
  if(face==='grin')b+=P('M-13.5 -18L-7.5 -24L-3.6 -16.6ZM3.6 -16.6L7.5 -24L13.5 -18ZM-1.8 -13.6L0 -16.6L1.8 -13.6ZM-16 -11.4L-11 -9.4L-9 -11.6L-5.6 -8.4L-3 -10.6L0 -7.8L3 -10.6L5.6 -8.4L9 -11.6L11 -9.4L16 -11.4Q11 -2.6 0 -2.6T-16 -11.4Z',in1,'stroke="#6b2505" stroke-width=".9" stroke-linejoin="round"');
  if(face==='gear'){let d='';for(let i=0;i<8;i++)[[-.32,6.6],[-.2,9.4],[.2,9.4],[.32,6.6]].forEach(([o,q],k)=>{const t=(i+o)*Math.PI/4;d+=(i||k?'L':'M')+n(q*Math.cos(t))+' '+n(-14.6+q*Math.sin(t));});b+=P(d+'Z',in1,'stroke="#6b2505" stroke-width=".9"')+C(0,-14.6,3,'#d9650f','stroke="#6b2505" stroke-width=".9"');}
  return (lit&&face?glow(x,base-12*s,44*s,'#ff9a2e',.55):'')+at(x,base,s,0,b);
}
const bat=(x,y,s,a,c)=>at(x,y,s,a,P('M0 4C-2 1.6 -3.4 .6 -4.6 3C-6.4 0 -9 0 -10.6 3.4C-12 .4 -14.6 0 -18 2.4C-17.4 -3 -14 -7.4 -8 -8C-5.6 -7.6 -3.6 -5.6 -2.6 -3.4L-2.2 -6.4L-.8 -4.6H.8L2.2 -6.4L2.6 -3.4C3.6 -5.6 5.6 -7.6 8 -8C14 -7.4 17.4 -3 18 2.4C14.6 0 12 .4 10.6 3.4C9 0 6.4 0 4.6 3C3.4 .6 2 1.6 0 4Z',c));
const maple=(x,y,s,a,c,v)=>at(x,y,s,a,P('M0 9L-.6 4C-3 5 -5 5.2 -7 4.6L-6 2.8L-9.6 -1.6L-7.6 -2.2L-8.4 -5.8L-4.8 -4.6L-4 -6L-2.2 -3.6L-2.8 -8.2L-1.4 -7.6L0 -11L1.4 -7.6L2.8 -8.2L2.2 -3.6L4 -6L4.8 -4.6L8.4 -5.8L7.6 -2.2L9.6 -1.6L6 2.8L7 4.6C5 5.2 3 5 .6 4Z',c)+S('M0 8V-7M0 3L-5.6 -2.4M0 3L5.6 -2.4M0 3L-4 3.4M0 3L4 3.4',v,.6,op(.6)));

function hill(y,amp,f,ph,fill){let d=`M0 ${H}`;for(let x=0;x<=W;x+=10)d+=`L${x} ${n(y+amp*Math.sin(x/W*f*6.28+ph))}`;return P(d+`L${W} ${H}Z`,fill);}
// A simple tree: one trunk and a rounded crown in three tones, lit from the upper left.
function puff(x,base,h,tones,bk,seed=1){
  const r=rng(seed),cy=base-h*.62,w=h*.03,B=[[-.33,.07,.13],[-.24,-.07,.16],[-.09,-.19,.17],[.1,-.2,.16],[.25,-.08,.16],[.34,.06,.13],[.2,.1,.14],[0,.09,.16],[-.18,.1,.14],[0,-.05,.2]].map(([a,b,q])=>[a+(r()-.5)*.05,b+(r()-.5)*.05,q*(.92+r()*.18)]);
  const mass=(list,dx,dy,k,c)=>list.map(([a,b,q])=>C(x+(a+dx)*h,cy+(b+dy)*h,q*k*h,c)).join('');
  return E(x+h*.05,base,h*.28,h*.022,'#000',op(.14))
    +P(`M${n(x-w)} ${n(base-h*.5)}Q${n(x-w*.8)} ${n(base-h*.1)} ${n(x-w*2.1)} ${base}H${n(x+w*2.1)}Q${n(x+w*.8)} ${n(base-h*.1)} ${n(x+w)} ${n(base-h*.5)}Z`,bk)+S(`M${n(x)} ${n(base-h*.24)}Q${n(x-h*.05)} ${n(base-h*.38)} ${n(x-h*.2)} ${n(base-h*.5)}M${n(x)} ${n(base-h*.2)}Q${n(x+h*.06)} ${n(base-h*.36)} ${n(x+h*.22)} ${n(base-h*.5)}`,bk,n(w*1.2))
    +mass(B,0,0,1,tones[0])+mass(B.slice(0,5).concat(B.slice(7)),-.025,-.035,.88,tones[1])+mass([[-.27,-.1,.075],[-.13,-.23,.09],[-.03,-.25,.07],[.1,-.24,.075],[-.2,-.16,.07]],0,0,1,tones[2]);
}
// Thompson Library, small and far off at the end of the Long Walk. base is the ground line; 120 wide.
function library(x,base,s,c){return at(x,base,s,0,R(-60,-24,120,24,c.wall)+R(-61,-26,122,2.6,c.trim)+R(-24,-60,48,60,c.wall)+R(10,-60,14,60,c.shade,0,op(.35))+P('M-25 -60L-21 -70H21L25 -60Z',c.roof)+R(-26,-61.4,52,2.4,c.trim)
  +[-15,-5,5,15].map(v=>R(v-2.4,-55,4.8,18,c.win)).join('')+R(-13,-31,26,25,c.win)+[-13,-4.4,4.2,12.8].map(v=>R(v-1.2,-32,2.4,27,c.trim)).join('')+R(-16,-5,32,5,c.trim)+[-51,-40,-29,29,40,51].map(v=>R(v-2.6,-17,5.2,10,c.win)).join(''));}
// Black campus lamppost with a scarlet and gray banner.
function lamp(x,base,s,on,side=1,snow=''){const c='#1b1f26';return (on?glow(x,base-63*s,42*s,'#ffd27a',.75):'')+at(x,base,s,0,E(4,0,10,1.6,'#000',op(.2))+P('M-4.6 0L-3.4 -4L-2.2 -11H2.2L3.4 -4L4.6 0Z',c)+R(-1.3,-57,2.6,48,c)
  +S(`M0 -50H${side*16}`,c,1.2)+P(`M${side*2.6} -49.6H${side*15.4}V-26H${side*2.6}Z`,'#ba0c2f')+P(`M${side*2.6} -32H${side*15.4}V-29H${side*2.6}Z`,'#a7b1b7')
  +R(-3,-58.6,6,2.4,c,.6)+P('M-3 -58.6Q-5.8 -64 -3.8 -67.4H3.8Q5.8 -64 3 -58.6Z',on?'#ffeab0':'#f2efe4')+P('M-4.6 -67.4Q-3.4 -72.6 0 -73.4Q3.4 -72.6 4.6 -67.4Z',c)+(snow?P('M-5 -68Q-3 -75 0 -75.4T5 -68Q0 -70.6 -5 -68Z',snow):''))+(on?glow(x,base-63*s,12*s,'#fff3c9',.9):'');}
const buckeye=(x,y,s)=>at(x,y,s,0,E(2,0,10,1.8,'#1a0a06',op(.3))+C(0,-7.6,8,rad([[0,'#a85a2c'],[.55,'#6a2f12'],[1,'#33140a']],.35,.35,.75))+E(-.6,-12,5,2.9,'#ecd2a0'));
/* ── Scenes ── Each season has one clear subject, a few large shapes and open sky. */
const SCENES={
  // Jack-o'-lanterns under a big moon
  halloween(night){
    const top=SKY.halloween[night?'navy':'light'],ink=night?'#0a1220':'#2a1a22';
    let b=sky(night?[[0,top],[.45,'#2a2a50'],[.8,'#8c2c40']]:[[0,top],[.35,'#fdeadb'],[.62,'#f9b27c'],[.85,'#e8683c']]);
    if(night)b+=stars(8,34,90);
    b+=moon(500,84,52,night?'#ffe3a0':'#fff3cf',night?'#ffb070':'#fff6e0');
    b+=hill(168,6,.8,.4,night?'#3c2038':'#a83c3a')+hill(182,5,.7,2.4,night?'#141a2c':'#4e2630');
    const o=limbs(664,192,178,17,14,.6,5);b+=bark(o,664,192,17,ink,'');
    b+=[[330,58,1.25,-10],[404,92,.8,10],[238,84,.9,8],[574,44,.8,14]].map(v=>bat(...v,ink)).join('');
    b+=pumpkin(108,206,1.45,'',0)+pumpkin(196,212,2.35,'grin',1)+pumpkin(286,210,1.6,'gear',1)+pumpkin(576,211,1.3,'grin',1);
    return b;
  },
  // The Oval in October color, with the Long Walk running to Thompson Library in the distance
  fall(night){
    const top=SKY.fall[night?'navy':'light'],r=rng(12);
    let b=sky(night?[[0,top],[.45,'#4a3a66'],[.75,'#e8785a']]:[[0,top],[.4,'#fdf3e6'],[.75,'#fbdcb0']]);
    if(night)b+=stars(18,30,60);else b+=cloud(300,56,1.7,'#ffffff',op(.95));
    const T=night?{s:['#5c0c22','#8c1630','#b43448'],o:['#8a3c1c','#b8582a','#d98448'],g:['#8c6020','#b8862c','#dcb04c']}:{s:['#8c0a24','#ba0c2f','#e04a58'],o:['#c2560f','#e67a22','#f8a54c'],g:['#c98a14','#efb02c','#ffd668']},bk=night?'#2a1c28':'#5a3828';
    b+=hill(164,2,1,.4,night?'#4a4438':'#a9ac50');
    b+=library(486,166,.86,night?{wall:'#8c8088',shade:'#2a2438',trim:'#b0a4a6',roof:'#3a4054',win:'#ffd07a'}:{wall:'#e9e3d6',shade:'#b4aa9a',trim:'#fffaf0',roof:'#7d8891',win:'#8fa0ab'});
    b+=[[232,66,'g'],[284,76,'o'],[336,68,'s'],[390,74,'g'],[574,74,'o'],[620,68,'s']].map(([x,h,k],i)=>puff(x,168,h,T[k],bk,i+3)).join('');
    b+=hill(170,3,.6,1.2,lin(night?[[0,'#5a5440'],[1,'#2e3034']]:[[0,'#b9bc58'],[1,'#8c983c']]));
    b+=P('M480 169H492L372 220H214Z',night?'#7a3440':'#b8573f');
    b+=puff(96,208,186,T.s,bk,21)+puff(690,204,168,T.o,bk,35);
    b+=lamp(236,202,1.2,night,1);
    const c=night?['#b43448','#d98448','#dcb04c']:['#ba0c2f','#e67a22','#efb02c'];
    for(let i=0;i<26;i++){const q=i<14;b+=maple((q?96:690)+(r()+r()-1)*(q?100:74),206+r()*11,.55+r()*.25,r()*360,c[i%3],'#5a0a14');}
    [[214,92],[262,60],[250,136],[404,84],[540,96],[566,60],[176,152]].forEach(([x,y],i)=>b+=maple(x,y,.7+r()*.3,r()*360,c[i%3],'#5a0a14'));
    return b+buckeye(560,213,1.35)+buckeye(584,215,1.05);
  },
  // A snowman engineer on a quiet, snowy lawn
  winter(night){
    const top=SKY.winter[night?'navy':'light'],r=rng(22),sn=night?'#c9d8e6':'#ffffff';
    let b=sky(night?[[0,top],[.8,'#456a92']]:[[0,top],[.8,'#d3dfe8']]);
    if(night)b+=stars(5,40,90)+moon(560,62,22,'#f3f6fa','#c8dcf0');
    const fir=(x,y,h)=>{let q=R(x-h*.03,y-h*.12,h*.06,h*.12,night?'#26303c':'#5f4a40');[[.1,.27,.42],[.32,.22,.38],[.54,.165,.44]].forEach(([a,w,t])=>{const y0=y-h*a,y1=y0-h*t;q+=P(`M${x} ${n(y1)}L${n(x+h*w)} ${n(y0)}Q${x} ${n(y0+h*.05)} ${n(x-h*w)} ${n(y0)}Z`,night?'#1f4a55':'#3f7568')+P(`M${x} ${n(y1)}L${n(x+h*w*.55)} ${n(y1+h*t*.55)}Q${n(x+h*w*.2)} ${n(y1+h*t*.44)} ${x} ${n(y1+h*t*.6)}Q${n(x-h*w*.25)} ${n(y1+h*t*.44)} ${n(x-h*w*.55)} ${n(y1+h*t*.55)}Z`,sn);});return E(x+h*.06,y,h*.24,h*.025,'#33506a',op(.18))+q;};
    b+=hill(160,6,.8,.6,night?'#6f8fae':'#e6edf3');
    b+=fir(412,166,56)+fir(452,170,72)+fir(626,172,84);
    b+=hill(178,7,.7,2.8,lin(night?[[0,'#a9c0d4'],[1,'#6484a4']]:[[0,'#ffffff'],[1,'#dbe5ed']]));
    b+=fir(696,198,152)+fir(62,204,164)+fir(128,208,108);
    b+=lamp(520,200,1.35,true,1,sn);
    const ball=rad([[0,'#ffffff'],[.6,night?'#dbe5ec':'#f6f9fb'],[1,night?'#8ba2b4':'#bccad5']],.35,.3,.8);
    b+=at(280,212,1.75,0,E(8,0,26,3.6,'#33506a',op(.24))+S('M-14 -33L-31 -44M-26 -41L-29 -48M14 -33L31 -44M26 -41L29 -48','#5a4030',2)+C(0,-15,17,ball)+C(0,-36,13,ball)+C(0,-54,10.4,ball)
      +P('M-11 -59Q-11.6 -69 0 -70T11 -59Z','#ba0c2f')+P('M-13.6 -58.6Q0 -63 13.6 -58.6Q14.4 -56.4 12 -56.6Q0 -60.4 -12 -56.6Q-14.4 -56.4 -13.6 -58.6Z','#93082a')+P('M-2 -70.4H2L2.4 -61H-2.4Z','#e0485e')
      +C(-3.6,-54,1.4,'#1d2733')+C(3.6,-54,1.4,'#1d2733')+P('M0 -52.4L12 -49.6L0 -49.2Z','#f07f1a')+S('M-4 -47.6Q0 -45.2 4.4 -47.8','#1d2733',1.1)
      +P('M-11 -46.6Q0 -41 11 -46.6L12 -41.6Q0 -35.6 -12 -41.6Z','#ba0c2f')+P('M5 -41L12.6 -24L6.6 -22L.8 -39Z','#ba0c2f')+S('M9.4 -30L4.4 -28.2','#a7b1b7',2.4)+C(0,-32,1.3,'#1d2733')+C(0,-27,1.3,'#1d2733'));
    for(let i=0;i<60;i++)b+=C(r()*W,24+r()*190,.9+r()*1.5,'#ffffff',op(n(.55+r()*.45)));
    return b;
  },
  // A blossom tree, a bike and tulips
  spring(night){
    const top=SKY.spring[night?'navy':'light'],r=rng(44);
    let b=sky(night?[[0,top],[.5,'#5a4a7c'],[.82,'#e8989c']]:[[0,top],[.75,'#cfe9f6']]);
    if(night)b+=stars(28,34,80);
    b+=cloud(372,62,1.9,night?'#8a6488':'#ffffff',op(night?.5:1))+cloud(566,46,1.3,night?'#8a6488':'#ffffff',op(night?.5:1));
    const K=night?['#8c4464','#c0708c','#eaa6b8']:['#dc7892','#f4a6b8','#fdd3dc'],G=night?['#1f4a48','#2f625a','#4a8070']:['#4f9a45','#74b954','#a2d878'],bk=night?'#2a2030':'#6a4a3a';
    b+=hill(158,5,.9,1,night?'#3a5a64':'#b4dea0')+[[348,58,G],[396,68,G],[640,64,G]].map(([x,h,t],i)=>puff(x,164,h,t,bk,i+2)).join('');
    b+=hill(170,5,.7,.4,lin(night?[[0,'#3f7066'],[1,'#1c3c42']]:[[0,'#94d264'],[1,'#58a63e']]));
    b+=P('M556 169C520 180 380 186 326 220H474C484 196 540 182 562 169Z',night?'#7a3440':'#c0644a');
    b+=puff(150,208,188,K,bk,21)+puff(706,196,120,K,bk,35);
    const red=night?'#c2243f':'#ba0c2f',ink=night?'#0e1420':'#263038',wh=x=>C(x,0,13,'none',`stroke="${ink}" stroke-width="2.2"`)+C(x,0,2,ink);
    b+=at(330,186,1.5,0,E(2,14,36,2.4,'#000',op(.18))+wh(-20)+wh(22)+S('M-20 0L-9 -20H13L0 0ZM0 0L-11 -25M22 0L11 -26',red,2.6)+S('M-15.6 -25.6H-6.6',ink,3)+S('M11 -26L17 -29M11 -26L6 -29.6',ink,1.8)+C(0,0,3,ink)+P('M14 -23H29L27 -12.6H16Z','#c98d4e')+C(17,-26,3.4,'#fff')+C(22,-28,3.6,'#ba0c2f')+C(27,-25.6,3.4,'#fff'));
    const c=night?[['#b01c38','#d8485c'],['#c9c4d0','#e6e2ea']]:[['#ba0c2f','#e84a5e'],['#ffffff','#f3f0ee']];
    for(let i=0;i<13;i++){const x=500+i*19+r()*7,y=212+(i%2)*5,h=16+r()*6,k=c[i%3===1?1:0];b+=at(x,y,1.25,(r()-.5)*10,S(`M0 0V${n(-h)}`,night?'#3f7a62':'#3f8a34',1.6)+P(`M0 0Q-6 -4 -5.4 ${n(-h*.7)}Q-1 -6 0 0ZM0 0Q6 -3 5.2 ${n(-h*.6)}Q1 -6 0 0Z`,night?'#4d8a6c':'#4f9a3c')+P(`M-4.6 ${n(-h-7)}L-2.2 ${n(-h-4.6)}L0 ${n(-h-8.4)}L2.2 ${n(-h-4.6)}L4.6 ${n(-h-7)}Q5.6 ${n(-h+1)} 0 ${n(-h+1.4)}T-4.6 ${n(-h-7)}Z`,k[0])+P(`M-3.6 ${n(-h-4.6)}Q-4 ${n(-h)} -.4 ${n(-h+.4)}Q-2 ${n(-h-3)} -2.2 ${n(-h-3.6)}Z`,k[1]));}
    for(let i=0;i<16;i++)b+=E(180+r()*260,70+r()*120,2.4,1.5,K[1+i%2]);
    return b;
  },
  // Late-night studying
  finals(night){
    const top=SKY.finals[night?'navy':'light'],r=rng(3),wood=night?['#8a5636','#5a3424','#3a2018']:['#dda86c','#c08648','#94602e'],frame=night?'#4c5a70':'#ffffff',fs=night?'#1c2a42':'#ccd0d3';
    let b=R(0,0,W,H,top)+R(0,0,W,H,lin([[0,top],[.25,top],[1,night?'#16294a':'#e6e4e0']]));
    if(night)b+=glow(196,100,210,'#ffbf66',.42);else b+=P('M270 0L60 220H420L500 0Z','#fff6da',op(.35)+' '+blur(12));
    const wall=b,paper=night?'#d8d3c8':'#fffdf6',sk=night?'#3a4a6a':'#2f4a78';b='';
    // Window onto the trees outside
    const id='w'+uid++;defs+=`<clipPath id="${id}"><rect x="292" y="18" width="176" height="126" rx="3"/></clipPath>`;
    let v=`<g clip-path="url(#${id})">`+R(290,16,180,130,lin(night?[[0,'#0d1a3a'],[.6,'#22406e'],[1,'#46699a']]:[[0,'#9fd3f0'],[.6,'#fbe1c2'],[1,'#ffd09a']]));
    if(night){const q=rng(71);for(let i=0;i<46;i++)v+=C(292+q()*176,20+q()*76,.4+q()*.7,'#fff',op(n(.4+q()*.6)));v+=moon(326,46,11,'#fff3cf','#bcd6ff');}else v+=glow(330,96,70,'#fff6d0',.95)+C(330,92,11,'#fffbe6')+cloud(420,44,1,'#ffffff',op(.9))+cloud(346,36,.8,'#ffffff',op(.8));
    v+=R(290,126,180,20,night?'#24443f':'#94c464')+puff(322,130,62,night?['#1f4a48','#2f625a','#4a8070']:['#8c0a24','#ba0c2f','#e04a58'],'#4a3430',4)+puff(430,132,78,night?['#1f4a48','#2f625a','#4a8070']:['#c2560f','#e67a22','#f8a54c'],'#4a3430',9);
    v+=P('M292 18H330L292 90ZM360 18H384L300 144H292V130Z','#fff',op(night?.05:.22))+'</g>';
    b+=R(284,10,192,142,'#000',4,op(.16)+' '+blur(4))+R(284,10,192,142,fs,3)+R(286,11,188,139,frame,3)+v+R(376.5,18,5,126,frame)+R(292,76,176,4,frame)+R(277,146,206,8,frame,2)+R(277,152,206,3,fs,1);
    // Sleeping cat on the sill
    const cat=night?'#15182a':'#4a3a34';b+=at(438,146.4,.86,0,P('M-26 0C-28 -12 -14 -18 0 -17C6 -17 10 -16 13 -14L15 -19L19 -14.6Q22 -15 24 -14.4L28 -18.4L28.6 -11.4C31 -7 29 0 23 0Z',cat)+P('M-24 -1C-38 0 -38 12 -30 17Q-26 19 -27 15C-33 10 -31 4 -20 3Z',cat)+S('M18 -7.6Q19.6 -6.2 21.2 -7.6M24 -7.6Q25.4 -6.2 27 -7.6',night?'#c9b46a':'#f3dfc0',.8)+P('M22 -5H23.6L22.8 -4Z','#f0a0a0')+S('M-14 -13Q-10 -9 -11 -4M-6 -15Q-2 -10 -3 -4M2 -15.6Q5 -11 4.6 -6',night?'#2c3252':'#6b564c',1.4));
    b=at(152,0,1,0,b);
    // Desk
    b+=R(0,160,W,40,lin([[0,wood[0]],[.16,wood[1]],[1,wood[2]]]))+R(0,160,W,1.6,'#fff',0,op(night?.16:.4));
    for(let i=0;i<30;i++){const y=165+r()*33,x=r()*W;b+=S(`M${n(x)} ${n(y)}q${n(20+r()*30)} ${n(r()*3-1.5)} ${n(50+r()*90)} 0`,wood[2],.7,op(.4));}
    if(night)b+=E(196,170,150,15,'#ffcf7a',op(.5)+' '+blur(9));
    // Books and plant
    const book=(x,y,w,h,c,d,t)=>R(x,y,w,h,lin([[0,c],[1,d]]),1.6)+R(x+3,y+1.6,w-3,h-3.2,night?'#d9cbb4':'#fff8e8',.6)+R(x+3,y+1.6,w-3,.8,'#000',0,op(.12))+R(x,y,8,h,c,1.6)+R(x+w*.18,y,w*.6,1.8,c)+R(x+w*.18,y+h-1.8,w*.6,1.8,d)+P(`M${x} ${y+1.4}Q${x} ${y} ${x+1.6} ${y}H${x+w}V${y+1.8}H${x+8}V${y+h-1.8}H${x+w}V${y+h}H${x+1.6}Q${x} ${y+h} ${x} ${y+h-1.6}Z`,lin([[0,c],[1,d]]))+R(x+2.4,y+h*.3,3.2,h*.4,t,.6);
    b+=E(74,178,56,4,'#000',op(.28))+book(24,163,98,14,'#59636c','#343c44','#ffffff')+book(32,150,84,13,'#c21f3c','#82102a','#ffe6c0')+book(26,138,90,12,'#a7b1b7','#7b868d','#ba0c2f')+book(38,127,70,11,'#ba0c2f','#7c0a20','#ffffff');
    b+=at(72,127,1,0,[[-34,20],[-18,25],[0,29],[17,25],[33,21],[-50,15],[50,15]].map(([a,l],i)=>at(0,-12,1,a,P(`M0 0Q-5 ${-l*.5} 0 ${-l}Q5 ${-l*.5} 0 0Z`,i%2?'#4f9a5a':'#3a7f4a')+S(`M0 -2V${-l*.84}`,'#8fd08a',.6,op(.7)))).join('')+P('M-10 -13H10L7.6 0H-7.6Z',lin([[0,'#f3e6d4'],[1,'#c8b195']],0,0,1,0))+R(-11,-15,22,3.6,'#fff6e8',1.2));
    // Lamp
    b+=(night?P('M176 74L112 164H290L212 88Z',lin([[0,'#ffe6a0',.55],[1,'#ffe6a0',.02]]),blur(3)):'')+E(158,173,22,4,'#000',op(.28))+E(154,169,19,5,'#8c0f28')+E(154,167,19,5,'#c21f3c')+S('M154 166L138 118L176 76','#5c6472',3.4)+S('M153 166L137 118L175 76','#a9b2c0',1)+C(138,118,3.8,'#c21f3c')+C(138,118,1.4,'#fff',op(.7))+P('M168 64L190 56Q212 70 216 92L176 100Q160 84 168 64Z',lin([[0,'#e8405c'],[1,'#8c0f28']],0,0,1,1))+E(196,96,20.6,5.4,night?'#fff4c8':'#ffe9b0','transform="rotate(-11 196 96)"')+(night?glow(197,98,40,'#fff0b0',.85):'')+S('M174 68L188 62','#ff9aa8',2,op(.7));
    // Open notebook and pencil
    b+=at(214,180,1,0,E(2,7,44,4,'#000',op(.25))+P('M-42 5L-32 -9Q-16 -13 0 -8Q16 -13 32 -9L42 5Q20 0 0 6Q-20 0 -42 5Z',paper)+P('M-42 5Q-20 0 0 6Q20 0 42 5V7.4Q20 2.6 0 8.6Q-20 2.6 -42 7.4Z',night?'#9a94a0':'#d8cbb0')+S('M0 -8V6','#b9a98c',.9)+S('M-30 -5Q-18 -8 -6 -5M-33 -1.6Q-20 -5 -6 -1.6M-35 1.6Q-22 -1.6 -10 1','#7a8aa8',.8)+S('M8 0Q12 -10 17 -4T27 -5','#ba0c2f',1.1)+S('M6 1.6H30M8 2.6V-7',sk,.7)+at(26,6,1,-24,P('M-16 -1.7H14V1.7H-16Z','#f5b93a')+P('M-16 -1.7H14V-.4H-16Z','#ffdf86')+P('M-16 -1.7L-21 0L-16 1.7Z','#f0d3a8')+P('M-19.4 -.55L-21 0L-19.4 .55Z','#222')+R(14,-1.7,2.4,3.4,'#b8bec8')+R(16.4,-1.7,3,3.4,'#f08a9a',1)));
    // Laptop with a stress plot
    {const desk=b;b='';
    b+=E(384,183,76,4,'#000',op(.28))+P('M322 180L334 170H434L446 180Z',lin([[0,'#c9d0da'],[1,'#8d97a6']]))+P('M322 180H446V182.6Q446 184 444 184H324Q322 184 322 182.6Z','#737d8c')+P('M342 172.4H426L430 176.4H338Z','#4a5261')+R(334,106,100,65,'#2a303c',4)+R(337.5,109.5,93,57,lin([[0,'#14233f'],[1,'#1f3a63']]),1.6);
    b+=S('M347 158V116M347 158H424','#8fb0d8',.9)+S('M347 158L366 133Q372 125 380 124T398 119T413 125L418 131','#ff6a7c',2)+S('M366 133V158M398 119V158','#8fb0d8',.6,'stroke-dasharray="2 2"')+C(366,133,2,'#ffd24a')+C(398,119,2,'#ffd24a')+R(404,142,20,3,'#5fd38d',1)+R(404,148,14,3,'#ffd24a',1)+(night?glow(384,138,86,'#6fb0ff',.24):P('M337.5 109.5H380L352 166.5H337.5Z','#fff',op(.08)));
    b=desk+at(33,33.1,.82,0,b);}
    // Coffee
    b+=E(494,184,23,4,'#000',op(.28))+P('M477 158H509L506.6 180Q506 184 501 184H485Q480 184 479.4 180Z',lin([[0,'#fffdf6'],[.6,'#ece2d2'],[1,'#b8a88e']],0,0,1,0))+S('M508.4 163Q519 162 517.6 170T506.8 176','#d8ccb6',3.4)+E(493,158,16,3.8,'#fff')+E(493,158.4,13.6,2.8,'#6b3a1c')+E(490,157.8,5,1,'#b87a48')+P('M479 166H507.6L506.6 174H480Z','#ba0c2f')+S('M487 150C481 142 493 138 487 128M498 150C492 141 504 136 498 125','#fff',2.6,op(night?.4:.75)+' '+blur(1.3));
    b+=at(676,184,1.3,0,E(4,1,38,4,'#000',op(.28))+P('M-28 -4Q-29 -33 0 -34T28 -4Z',rad([[0,'#ffe89a'],[.5,'#f7bd2c'],[1,'#c47e0c']],.35,.25,.85))+P('M-36 -3Q0 -11 36 -3Q39 1 33 1.4Q0 -5 -33 1.4Q-39 1 -36 -3Z',lin([[0,'#ffd860'],[1,'#c98410']]))+P('M-5 -35H5L6.4 -8.6Q0 -9.4 -6.4 -8.6Z','#ffd860')+S('M-14 -32Q-20 -22 -20.6 -9M14 -32Q20 -22 20.6 -9','#b8740c',1,op(.6))+S('M-20 -24Q-15 -31 -9 -32','#fffbe0',2,op(.75))+C(0,-18,5.4,'#fff')+C(0,-18,3.8,'#ba0c2f'));
    return wall+at(0,20,1,0,b);
  }
};
let softId='';function blurSoft(){if(!softId||!defs.includes(softId)){softId='soft';defs+='<filter id="soft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation=".7"/></filter>';}return 'filter="url(#soft)"';}
export function artSVG(theme,look){
  defs='';uid=0;softId='';const night=look==='navy';let body=SCENES[theme](night);
  // Keep the first rows exactly the header color, so the scene has no visible top edge.
  const top=SKY[theme][look];body+=R(0,0,W,12,lin([[0,top,1],[.12,top,1],[1,top,0]]));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs>${body}</svg>`;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const only=process.argv.slice(2),work=fs.mkdtempSync(path.join(os.tmpdir(),'email-art-'));
  for(const theme of Object.keys(SKY).filter(t=>!only.length||only.includes(t)))await Promise.all(Object.keys(SKY[theme]).map(async look=>{
    const name=`${theme}-${look}`,svg=path.join(work,name+'.svg');fs.writeFileSync(svg,artSVG(theme,look));
    await run(CHROME,['--headless=new','--disable-gpu','--hide-scrollbars','--force-device-scale-factor=2',`--user-data-dir=${path.join(work,name)}`,`--window-size=${W},${H}`,`--screenshot=${path.join(work,name+'.png')}`,'file://'+svg],{timeout:40000});
    // JPEG keeps the gradients smooth at about a third of the size.
    await run('sips',['-s','format','jpeg','-s','formatOptions','82',path.join(work,name+'.png'),'--out',path.join(OUT,name+'.jpg')]);
    console.log(name);
  }));
  fs.rmSync(work,{recursive:true,force:true});
}
