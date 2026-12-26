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

const stars=(seed,k,yMax,c='#fff')=>{const r=rng(seed);let b='';for(let i=0;i<k;i++){const y=14+r()*yMax;b+=C(r()*W,y,.35+r()*.75,c,op(n(.35+r()*.6)));}return b;};
const bat=(x,y,s,a,c)=>at(x,y,s,a,P('M0 4C-2 1.6 -3.4 .6 -4.6 3C-6.4 0 -9 0 -10.6 3.4C-12 .4 -14.6 0 -18 2.4C-17.4 -3 -14 -7.4 -8 -8C-5.6 -7.6 -3.6 -5.6 -2.6 -3.4L-2.2 -6.4L-.8 -4.6H.8L2.2 -6.4L2.6 -3.4C3.6 -5.6 5.6 -7.6 8 -8C14 -7.4 17.4 -3 18 2.4C14.6 0 12 .4 10.6 3.4C9 0 6.4 0 4.6 3C3.4 .6 2 1.6 0 4Z',c));
/* ── Natural wood ── Each limb carries on as a leader and throws off smaller side branches. */
function wood(x,y,len,w,seed,{angle=0,depth=8,spread=.62,rise=.93,fork=3}={}){
  const r=rng(seed),segs=[],tips=[];
  (function grow(x,y,a,len,w,d,side){
    const a2=a+(r()-.5)*.3,x2=x+Math.sin(a2)*len,y2=y-Math.cos(a2)*len,k=(r()-.5)*len*.22;
    segs.push([x,y,(x+x2)/2+Math.cos(a2)*k,(y+y2)/2+Math.sin(a2)*k,x2,y2,w]);
    if(d<=3)tips.push([x2,y2]);if(d<=0||w<.32)return;
    if(d===depth&&fork===3){[-1,.32,1].forEach(q=>grow(x2,y2,a+q*spread*(.75+r()*.35),len*(.72+r()*.14),w*.62,d-1,q));return;}
    grow(x2,y2,a2*rise,len*(.8+r()*.1),w*.76,d-1,-side);
    grow(x2,y2,a2*rise+side*spread*(.95+r()*.6),len*(.6+r()*.18),w*.54,d-2+(r()>.5?1:0),-side);
  })(x,y,angle,len,w,depth,r()>.5?1:-1);
  return{segs,tips};
}
const draw=(t,c,o='')=>`<g ${o}>`+t.segs.map(([x,y,a,b,x2,y2,w])=>S(`M${n(x)} ${n(y)}Q${n(a)} ${n(b)} ${n(x2)} ${n(y2)}`,c,n(Math.max(.45,w*.86)))).join('')+'</g>';
const flare=(x,y,w,c)=>P(`M${n(x-w*.42)} ${n(y-w*2.4)}Q${n(x-w*.5)} ${n(y-w*.3)} ${n(x-w*1.3)} ${n(y+1)}H${n(x+w*1.3)}Q${n(x+w*.5)} ${n(y-w*.3)} ${n(x+w*.42)} ${n(y-w*2.4)}Z`,c);
const elm=(x,base,h,seed,c,o={})=>{const w=h*.05;return (o.flat?'':flare(x,base,w,c))+draw(wood(x,base-w*.6,h*.25,w,seed,o),c);};
// Loose foliage: small dabs, darker underneath and brighter toward the light.
function foliage(tips,tones,seed,size,count){
  const r=rng(seed),ys=tips.map(t=>t[1]),y0=Math.min(...ys),y1=Math.max(...ys),l=[];
  tips.forEach(([x,y])=>{for(let i=0;i<count;i++){const a=r()*6.28,q=Math.sqrt(r())*size*2.6,dy=y+Math.sin(a)*q*.75;l.push([x+Math.cos(a)*q,dy,1-(dy-y0)/(y1-y0||1)+(r()-.5)*.55,size*(.45+r()*.5),r()*180]);}});
  return l.sort((a,b)=>a[2]-b[2]).map(([x,y,v,q,a])=>E(x,y,q,q*.62,tones[Math.max(0,Math.min(tones.length-1,Math.floor(v*tones.length)))],`transform="rotate(${n(a)} ${n(x)} ${n(y)})"`)).join('');
}
const fog=(y,h,c,a)=>R(0,y,W,h,lin([[0,c,0],[.5,c,a],[1,c,0]]));
function ground(y,amp,f,ph,c0,c1){let d=`M0 ${H}`;for(let x=0;x<=W;x+=10)d+=`L${x} ${n(y+amp*Math.sin(x/W*f*6.28+ph))}`;return P(d+`L${W} ${H}Z`,lin([[0,c0],[1,c1]]));}
// A far line of trees dissolving into mist.
const treeline=(y,h0,h1,step,seed,c,o={})=>{const r=rng(seed);let b='';for(let x=-10+r()*step;x<W+10;x+=step*(.6+r()*.8)){const h=h0+r()*(h1-h0),t=wood(x,y+3,h*.25,h*.045,seed+Math.round(x),{depth:6,spread:.55});b+=draw(t,c)+(o.leaf?foliage(t.tips,o.leaf,seed+3,h*.055,o.count||5):'');}return b;};
const leaf=(x,y,s,a,c)=>at(x,y,s,a,P('M0 -7C4.6 -4 5 2 0 7C-5 2 -4.6 -4 0 -7Z',c)+S('M0 -5V9.5',c,.8));
const flower=(x,y,q,a,c,core)=>at(x,y,q,a,[0,72,144,216,288].map((t,i)=>at(0,0,1,t,P('M0 0C-3.4 -2 -3.6 -6 -.9 -7L0 -6.2L.9 -7C3.6 -6 3.4 -2 0 0Z',c[i%c.length]))).join('')+C(0,0,1.25,core));

/* ── Scenes ── Quiet, print-like landscapes: soft gray layers, open sky, and scarlet as the one strong color. */
const SCENES={
  // Moonrise behind bare trees
  halloween(night){
    const top=SKY.halloween[night?'navy':'light'],mist=night?'#5a4a66':'#f4e6da';
    let b=sky(night?[[0,top],[.6,'#33385c'],[1,'#6a4256']]:[[0,top],[.45,'#f7eee7'],[1,'#ecc9ae']]);
    if(night)b+=stars(8,26,80);
    b+=glow(462,96,150,night?'#ffcf9a':'#ffe9c8',night?.4:.9)+C(462,96,46,night?'#f6dfb8':'#f8d8a4')+[[-14,-10,11],[12,8,14],[-6,20,8],[20,-18,6]].map(([a,q,r])=>C(462+a,96+q,r,night?'#c9a884':'#dcae72',op(.38))).join('');
    b+=treeline(176,48,84,30,60,night?'#4b4768':'#d9c0ae')+fog(120,80,mist,.7);
    b+=ground(178,3,.8,.6,night?'#3a3450':'#c4a390',night?'#231f36':'#8c6a60')+treeline(186,70,104,92,91,night?'#2c2a45':'#a08478')+fog(140,70,mist,.5);
    const ink=night?'#0a1424':'#33292e';
    b+=ground(200,3,.7,2.2,ink,ink)+elm(652,204,160,17,ink,{spread:.66})+elm(86,206,136,35,ink,{spread:.58});
    b+=[[352,56,.62,-8],[388,74,.42,6],[326,82,.34,10],[540,50,.4,-12]].map(v=>bat(...v,ink)).join('');
    const gourd=(x,y,s)=>{const c=night?['#a23a22','#c24e2a','#7a2818']:['#b0401f','#cc5a2c','#86301a'];return at(x,y,s,0,E(-9,-8,8,9.4,c[2])+E(9,-8,8,9.4,c[2])+E(-5,-8.4,6.6,10.2,c[0])+E(5,-8.4,6.6,10.2,c[0])+E(0,-8.6,5.2,10.6,c[1])+P('M-1.6 -18Q-1.6 -22 -4 -24.4L-1.4 -25.4Q1.6 -22.6 1.8 -18Z',night?'#3f3a34':'#4a4438'));};
    return b+gourd(196,207,1.35)+gourd(231,209,.95)+gourd(560,208,1.05);
  },
  // A scarlet tree on a misty fall lawn
  fall(night){
    const top=SKY.fall[night?'navy':'light'],r=rng(12),mist=night?'#4a5878':'#f6f1ea';
    let b=sky(night?[[0,top],[.7,'#3a4668'],[1,'#7a5866']]:[[0,top],[.5,'#f6f4f1'],[1,'#ecdcc8']]);
    if(night)b+=stars(18,20,60);
    const A=night?['#3a4666','#46506e','#535a76']:['#d6cdc3','#ded6cc','#e6dfd6'],M=night?['#3a3550','#4c3c56','#5e4660']:['#d3b7a2','#dcc4b0','#e6d3c1'];
    b+=treeline(172,56,88,34,140,night?'#36425f':'#cfc6bc',{leaf:A,count:5})+fog(110,84,mist,.72);
    b+=ground(174,3,.8,.8,night?'#3b4258':'#e2dacb',night?'#2a2f45':'#cbbfab')+treeline(184,84,112,128,233,night?'#2f2f46':'#bfae9f',{leaf:M,count:5})+fog(136,70,mist,.55);
    b+=ground(196,3,.6,2,night?'#262b40':'#c2b69f',night?'#141c30':'#9f917a');
    const bk=night?'#10131f':'#3a302e',t=wood(620,199,37,9,58,{spread:.68,depth:8});
    b+=E(628,205,88,5,night?'#7c1428':'#a8162f',op(.4))+flare(620,204,9,bk)+draw(t,bk)+foliage(t.tips,night?['#4c0818','#7a0f26','#a01a34','#c23a4c']:['#6e0a1e','#960c28','#ba0c2f','#d43a4c'],7,4,5);
    for(let i=0;i<30;i++){const a=r()+r()-1;b+=leaf(622+a*100,206+r()*9,.3+r()*.2,60+r()*60,night?'#a01a34':['#ba0c2f','#960c28'][i%2]);}
    b+=[[520,96,.75,30],[478,132,.62,-40],[430,88,.55,70],[392,150,.6,15],[330,112,.45,-60],[262,142,.42,40],[540,160,.6,100]].map(v=>leaf(...v,night?'#c23a4c':'#ba0c2f')).join('');
    return b;
  },
  // First snow, with a cardinal on a branch
  winter(night){
    const top=SKY.winter[night?'navy':'light'],r=rng(22),mist=night?'#3f6288':'#f7f9fa';
    let b=sky(night?[[0,top],[1,'#4a6c90']]:[[0,top],[1,'#dfe5e9']]);
    b+=treeline(174,54,92,28,310,night?'#345a82':'#d3dadf')+fog(112,86,mist,.75);
    b+=ground(174,3,.8,.8,night?'#6a8aaa':'#eef2f4',night?'#55779a':'#e4eaee')+treeline(184,84,122,96,421,night?'#274768':'#aeb8bf')+fog(138,68,mist,.5);
    b+=ground(192,4,.6,2,night?'#a3bace':'#ffffff',night?'#7b97b2':'#eef2f5')+elm(108,204,164,35,night?'#13263c':'#6d767d',{spread:.6});
    // Snowy branch from the right
    const ink=night?'#0c1a2c':'#3d4348',sn=night?'#d5e2ee':'#ffffff';
    const tw=['M690 114C668 98 652 92 630 86','M632 122C608 134 590 146 562 150','M566 117C548 106 534 102 514 100','M720 103C706 122 690 134 668 144'];
    b+=P('M772 86C716 98 676 115.6 632 118.6S552 111 506 121L507 123.4C556 115 576 121.6 632 125.6S720 111 772 100Z',ink)+tw.map(d=>S(d,ink,2.4)).join('')+S('M770 87.6C716 100 676 116.4 632 118.8S580 113.4 556 113.6',sn,2.8)+S('M676 101C662 94 650 90 634 85.4M618 126C600 135 586 144 566 147',sn,1.6);
    b+=at(604,107,1.12,0,S('M-1 9V13M4 8V12.4','#3a2a22',1.3)+P('M6 -31C9 -28 12 -25 14 -21L14.5 -14.5C16 -8 14 2 6 8C1 12 -5 12 -9 10L-29 31L-34.6 27.4L-17 2C-14 -8 -8 -16 -2 -21C0 -25 2 -28 6 -31Z',lin([[0,'#d8203f'],[1,'#a00a28']]))+P('M-4 -10C4 -8 5 0 -2 6C-8 9 -14 11 -21 16C-18 4 -12 -7 -4 -10Z','#84081f',op(.8))+P('M10.4 -22.6C13.4 -22.6 15 -20 15 -17.4C14.8 -14 13 -12.4 10.8 -12.6C9.4 -15 9 -19 10.4 -22.6Z','#2a1116')+P('M13.6 -20.4L20.6 -17L14 -14.6Z','#e8763a')+C(8.6,-20.6,1.15,'#1a0c10')+C(8.9,-21,.35,'#fff'));
    for(let i=0;i<90;i++){const q=r();b+=C(r()*W,20+r()*196,.6+q*q*1.8,night?'#ffffff':(i%3?'#ffffff':'#cfd8de'),op(n(.45+r()*.5)));}
    return b;
  },
  // Blossom branches over a pale spring morning
  spring(night){
    const top=SKY.spring[night?'navy':'light'],r=rng(44),mist=night?'#56648a':'#fafbf8';
    let b=sky(night?[[0,top],[.7,'#3d4c74'],[1,'#8a6a84']]:[[0,top],[.55,'#f3f7f8'],[1,'#e2ebe6']]);
    if(night)b+=stars(28,20,70);
    b+=treeline(178,48,80,32,510,night?'#3c4c70':'#cdd8d0',{leaf:night?['#3c5070','#486080']:['#d2ded4','#dde7de'],count:5})+fog(118,84,mist,.7);
    b+=ground(180,3,.8,.8,night?'#3c5068':'#c9d8c8',night?'#263a50':'#a9c0a8')+fog(150,56,mist,.5)+ground(202,3,.6,2,night?'#23384a':'#9db69a',night?'#182a3c':'#86a284');
    const ink=night?'#17131f':'#4a3c3a',K=night?['#e8b4c2','#dc9cb0','#f3cdd6']:['#f8d3da','#f3bcc8','#fdeaee'],core=night?'#b01c38':'#ba0c2f';
    const t=[wood(-14,74,56,8,205,{angle:1.72,depth:8,spread:.42,rise:1,fork:2}),wood(776,48,40,5.4,318,{angle:-1.86,depth:7,spread:.42,rise:1,fork:2})];
    t.forEach((q,k)=>{b+=draw(q,ink);const at0=q.segs.filter(s=>s[6]<3.2),seen=[];at0.forEach(s=>{[[s[4],s[5]],[s[2],s[3]]].forEach(([x,y])=>{x+=(r()-.5)*7;y+=(r()-.5)*7;if(seen.some(([a,c])=>Math.hypot(a-x,c-y)<8.8))return;seen.push([x,y]);b+=r()<.24?C(x,y,2,core):flower(x,y,.68+r()*.36,r()*72,K,core);});});});
    for(let i=0;i<16;i++)b+=E(220+r()*380,70+r()*130,2.3,1.3,K[i%3],`transform="rotate(${n(r()*60-30)} 400 130)"`);
    return b;
  },
  // A desk lamp, books and coffee, late in the evening
  finals(night){
    const top=SKY.finals[night?'navy':'light'],c=night?{far:'#1c426e',a:'#8fa1b3',b:'#5c7087',d:'#0a1a2e',pg:'#d3d8dc',desk:['#12294a','#0a1a30'],red:'#c21a3a',deep:'#7c0a20'}:{far:'#eceeef',a:'#a7b1b7',b:'#6b767d',d:'#343c42',pg:'#f6f4ef',desk:['#c9ced1','#aab1b6'],red:'#ba0c2f',deep:'#860a22'};
    let b=R(0,0,W,H,lin([[0,top],[1,night?'#16355c':'#f0f1f1']]));
    b+=glow(300,118,250,night?'#ffd9a0':'#fff0d4',night?.42:.85);
    b+=P('M268 82L150 184H452L330 76Z',lin([[0,night?'#ffe2b0':'#fff3d6',night?.42:.8],[1,'#fff0d0',0]]),blur(5));
    b+=R(0,184,W,36,lin([[0,c.desk[0]],[1,c.desk[1]]]))+E(300,187,170,6,night?'#ffd9a0':'#fff6e4',op(night?.32:.8)+' '+blur(4));
    const shade=(x,w)=>E(x,185.6,w,2.6,'#000',op(night?.34:.16));
    // Upright and stacked books
    const up=(x,w,h,f,g,a=0)=>`<g transform="rotate(${a} ${x+w} 184)">`+R(x,184-h,w,h,lin([[0,f],[1,g]],0,0,1,0),1)+R(x,184-h+9,w,1.4,'#fff',0,op(.55))+R(x,170,w,1.4,'#fff',0,op(.55))+'</g>';
    b+=shade(128,62)+up(76,15,82,c.b,c.d)+up(92,11,72,c.red,c.deep)+up(104,17,88,c.a,c.b)+up(122,10,76,c.d,c.d)+up(133,14,80,c.red,c.deep)+up(158,12,78,c.a,c.b,-11);
    // Lamp
    b+=shade(236,34)+P('M208 184Q210 178 236 177.4T264 184Z',c.red)+S('M236 178L214 112L284 62',c.d,3)+C(214,112,3.6,c.d)+at(292,64,1,-28,P('M-10 -8Q-9 -15 0 -15T10 -8L27 20H-27Z',lin([[0,c.red],[1,c.deep]],0,0,1,0))+E(0,20,27,4.4,night?'#fff1cf':'#ffe0a0'));
    b+=glow(301,86,34,'#fff0c4',night?.8:.5);
    // Open book, pencil and coffee
    b+=shade(368,58)+P('M314 183Q338 171 368 180Q398 171 422 183L420 185.4Q396 176 368 185Q340 176 316 185.4Z',c.pg)+S('M368 180V185M322 181Q342 174 362 180M414 181Q394 174 374 180',c.a,.8)+at(446,182.4,1,-2,R(-18,-1.4,34,2.8,c.red,.6)+P('M-18 -1.4L-24 0L-18 1.4Z',night?'#d9c6a8':'#e4d3b8'));
    b+=shade(518,26)+P('M498 148H534L531.4 180Q531 184 527 184H505Q501 184 500.6 180Z',lin([[0,night?'#dfe4e8':'#ffffff'],[1,c.a]],0,0,1,0))+S('M533.4 155Q546 154 544.4 164T532 173',c.a,3.4)+E(516,148,18,3.2,night?'#aebac5':'#e6e9eb')+E(516,148.4,15,2.2,'#4a2e22')+S('M510 138C504 128 516 122 510 110M522 138C516 127 528 120 522 104',night?'#ffffff':'#8f999f',2.4,op(.32)+' '+blur(1.6));
    // Drafting triangle leaning on the wall
    return b+shade(646,46)+`<path fill-rule="evenodd" d="M602 184L694 184L694 104ZM636 174L684 174L684 132Z" fill="${c.a}" opacity="${night?.75:.8}"/>`+[0,1,2,3,4,5,6,7].map(i=>S(`M${612+i*9} 184V${i%2?181.4:179.6}`,c.d,.7)).join('');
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
