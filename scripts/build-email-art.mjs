// Paints the newsletter header scenes: the Oval and University Hall through the year, by day (light) and night (navy).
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
// Dabs of paint from shadow to light; tones run dark to bright, lit from the upper left.
function leaves(tips,tones,seed,size,count,lift=0){
  const r=rng(seed),xs=tips.map(t=>t[0]),ys=tips.map(t=>t[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),dabs=[];
  tips.forEach(([x,y])=>{for(let i=0;i<count;i++){const a=r()*6.28,q=Math.sqrt(r())*size*1.7,dx=x+Math.cos(a)*q,dy=y+Math.sin(a)*q*.8-lift;
    const light=.62*(1-(dy-y0+size)/(y1-y0+size*2))+.38*(1-(dx-x0+size)/(x1-x0+size*2))-Math.sin(a)*q/size*.09+(r()-.5)*.34;
    dabs.push({x:dx,y:dy,l:light,r:size*(.34+r()*.42)});}});
  dabs.sort((a,b)=>a.l-b.l);
  return dabs.map(d=>{const t=Math.max(0,Math.min(tones.length-1,Math.floor(d.l*tones.length)));return E(d.x,d.y,d.r*(1-t*.09),d.r*(.78-t*.05),tones[t]);}).join('');
}
function tree(x,base,h,w,seed,o){const t=limbs(x,base,h,w,seed,o.spread,o.depth);
  return E(x+h*.12,base+1,h*.36,h*.035,o.shadow||'#000',op(o.shadowA||.16))+bark(t,x,base,w,o.bark,o.lite)+(o.tones?leaves(t.tips,o.tones,seed+9,o.size||h*.075,o.count||6):'')+(o.snow?t.segs.filter(s=>s.w>.7).map(s=>S(`M${n(s.x)} ${n(s.y-s.w*.45)}L${n(s.x2)} ${n(s.y2-s.w*.4)}`,o.snow,n(Math.max(.7,s.w*.42)),Math.abs(s.x2-s.x)>Math.abs(s.y2-s.y)*.35?'':'opacity="0"')).join(''):'');}

/* ── Campus ── */
const bench=(x,base,s,wood,iron)=>at(x,base,s,0,E(2,1,26,2.4,'#000',op(.2))+S('M-18 0V-10L-20 -24M18 0V-10L20 -24M-18 -10H-12V0M18 -10H12V0',iron,1.7)+[-22.5,-18.5,-14.5].map(y=>R(-23,y,46,2.7,wood,1)).join('')+R(-22,-11,44,2.4,wood,1)+R(-23,-8.8,46,1.6,iron,1,op(.35)));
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

const WALLS={
  day:{wall:'#9c4632',wallLite:'#bb6349',shade:'#3f1a1a',trim:'#f0e6d2',stone:'#c9bda6',roof:'#59636c',roofLite:'#87929a',win:'#fbeec4',off:'#53636f',clock:'#fffaf0',hand:'#2b2424',door:'#efe8da',iron:'#2f3a44'},
  dusk:{wall:'#6b2a2c',wallLite:'#97453f',shade:'#1c0c12',trim:'#dcc3b0',stone:'#8f7a74',roof:'#343a46',roofLite:'#5d6570',win:'#ffd377',off:'#39404e',clock:'#fff0c4',hand:'#2b1a1c',door:'#e8cfa8',iron:'#1a1d26',glow:'#ffbe5c'},
  night:{wall:'#552430',wallLite:'#7d3b42',shade:'#0a0b16',trim:'#b3a5a6',stone:'#6d6670',roof:'#2b3445',roofLite:'#4c586c',win:'#ffcf6e',off:'#232c40',clock:'#ffefc0',hand:'#2b1a22',door:'#e8c48a',iron:'#0d1320',glow:'#ffbb55'}
};
// University Hall from the Oval: slate mansards, gabled dormers, and the flat-topped clock tower with its iron rail and flag.
// base is the ground line; 330 wide and 118 tall (140 with the flag) at scale 1.
function hall(x,base,s,c){
  let b='';const r=rng(17),wall=lin([[0,c.wallLite],[.55,c.wall],[1,c.wall]],0,0,1,0),roof=lin([[0,c.roofLite],[1,c.roof]]);
  const win=(cx,y,w,h)=>{const on=c.glow?r()<.72:r()<.2,a=w/2;return S(`M${n(cx-a-.7)} ${n(y+a+1.6)}V${n(y+a)}A${n(a+.7)} ${n(a+.7)} 0 0 1 ${n(cx+a+.7)} ${n(y+a)}V${n(y+a+1.6)}`,c.trim,1.3)+P(`M${n(cx-a)} ${y+h}V${n(y+a)}A${a} ${a} 0 0 1 ${n(cx+a)} ${n(y+a)}V${y+h}Z`,on?c.win:c.off)+S(`M${n(cx)} ${y+.3}V${y+h}M${n(cx-a)} ${n(y+h*.52)}H${n(cx+a)}`,c.trim,.5)+R(cx-a-1,y+h,w+2,.9,c.trim);};
  const pair=(cx,y,h,w=3.5,g=5.6)=>win(cx-g/2,y,w,h)+win(cx+g/2,y,w,h);
  const block=(x0,x1,eave,top,inset)=>R(x0,eave,x1-x0,-eave,wall)+R(x0,-1.6,x1-x0,1.6,c.stone)+P(`M${x0-1} ${eave}L${x0+inset} ${top}H${x1-inset}L${x1+1} ${eave}Z`,roof)+S(`M${x0-1} ${eave}L${x0+inset} ${top}H${x1-inset}L${x1+1} ${eave}`,c.trim,.8)
    +[.25,.5,.75].map(t=>S(`M${n(x0+inset*t)} ${n(eave+(top-eave)*t)}H${n(x1-inset*t)}`,c.roof,.45,op(.8))).join('')+R(x0-1.6,eave-1.2,x1-x0+3.2,2.6,c.trim)+S(`M${x0} ${eave+2.6}H${x1}`,c.shade,.9,op(.35)+' stroke-dasharray="1.1 1.3"')
    +R(x0,-15.8,x1-x0,.7,c.trim,0,op(.75))+R(x0,-32.4,x1-x0,.7,c.trim,0,op(.75));
  const dormer=(cx,eave,h,w)=>P(`M${cx-w/2} ${eave}V${eave-h*.42}L${cx} ${eave-h}L${cx+w/2} ${eave-h*.42}V${eave}Z`,c.wall)+S(`M${cx-w/2-1.4} ${eave-h*.36}L${cx} ${eave-h-.4}L${cx+w/2+1.4} ${eave-h*.36}`,c.trim,1.5)+C(cx,eave-h*.62,.9,c.trim)+pair(cx,eave-h*.5,h*.46,2.7,4.4);
  [-1,1].forEach(q=>{
    const m=(a,z)=>q<0?[-z,-a]:[a,z];
    let [x0,x1]=m(35,131);b+=block(x0,x1,-49,-59.5,3);[45,56,67,78,89,100,111,122].forEach((v,i)=>{b+=win(q*v,-12.6,3.7,9.8)+win(q*v,-29,3.7,9.4)+win(q*v,-44.6,3.7,8.6);});
    [61.5,105].forEach(v=>b+=dormer(q*v,-49.6,12,10));
    [x0,x1]=m(129,165);b+=block(x0,x1,-51,-67,5);[137,157].forEach(v=>b+=pair(q*v,-12.6,9.8)+pair(q*v,-29,9.4)+pair(q*v,-45,8.8));b+=dormer(q*147,-51.6,16,13);
    b+=R(q>0?129:-131,-49,2,49,c.shade,0,op(.3));
    [x0,x1]=m(10,37);b+=block(x0,x1,-53,-70,6);b+=pair(q*24,-13,10.4,3.9,6.2)+pair(q*24,-29.6,9.8,3.9,6.2)+pair(q*24,-45.4,9,3.9,6.2)+dormer(q*23.5,-53.6,17,14.6);
    b+=R(q>0?37:-39.4,-49,2.4,49,c.shade,0,op(q>0?.34:.16));
  });
  // Clock tower
  b+=R(-12.6,-98.5,25.2,98.5,wall)+R(-12.6,-98.5,2.2,98.5,c.wallLite,0,op(.6))+R(10.2,-98.5,2.4,98.5,c.shade,0,op(.3))+S('M-10.4 -72V-24M10.2 -72V-24',c.shade,.5,op(.4));
  b+=R(-13.6,-74.4,27.2,3.4,c.trim)+S('M-13 -71.6H13',c.stone,.7,'stroke-dasharray="1 1"')+S('M-10 -68.4H10M-10 -93.6H10',c.shade,1.5,op(.4)+' stroke-dasharray="1.3 1.3"');
  b+=[-4.7,0,4.7].map(v=>win(v,-63,3,9.6)).join('')+pair(0,-46.4,9.6,3.9,7.4)+S('M-8.6 -31.4Q0 -38.4 8.6 -31.4',c.trim,1.3)+pair(0,-31,9.4,4,7.4);
  b+=(c.glow?glow(0,-83.6,19,c.glow,.55):'')+C(0,-83.6,6.9,c.trim)+C(0,-83.6,5.5,c.clock)+[0,30,60,90,120,150,180,210,240,270,300,330].map(a=>at(0,-83.6,1,a,R(-.25,-5,.5,1.1,c.hand))).join('')+S('M0 -83.6V-87.4M0 -83.6L2.5 -82',c.hand,.8);
  b+=P('M-14.4 -98.4L-5.6 -118H5.6L14.4 -98.4Z',roof)+P('M5.6 -118L14.4 -98.4H9L3.4 -118Z',c.roof,op(.8))+[-113.5,-109,-104.5].map(y=>S(`M${n(-14.4+(-98.4-y)*.449)} ${y}H${n(14.4-(-98.4-y)*.449)}`,c.roof,.45,op(.7))).join('')+S('M-14.4 -98.4L-5.6 -118H5.6L14.4 -98.4',c.trim,1.1)+R(-15.4,-100,30.8,2.6,c.trim);
  b+=S('M-5.6 -118V-121.6M-2.8 -118V-121.6M0 -118V-121.6M2.8 -118V-121.6M5.6 -118V-121.6M-6 -120.6H6',c.iron,.7)+S('M0 -120V-141',c.stone,.8)+C(0,-141.4,.9,'#e4b33c');
  b+=P('M.5 -140.4Q4.5 -142 7.5 -140.2T14 -140.4V-132.6Q10.5 -131 7.5 -132.4T.5 -132.4Z','#ffffff')+[0,2,4,6].map(i=>S(`M.6 ${-139.8+i*1.14}Q4.5 ${-141.3+i*1.14} 7.5 ${-139.6+i*1.14}T13.9 ${-139.8+i*1.14}`,'#ba0c2f',.95)).join('')+P('M.5 -140.4Q3.5 -141.4 6.4 -140.6V-136.2Q3.5 -137 .5 -136Z','#27407a');
  // Round-arched entry and steps
  b+=R(-13.4,-24.4,26.8,1.6,c.stone)+P('M-9 0V-12.4A9 9 0 0 1 9 -12.4V0Z',c.stone)+P('M-6.6 0V-12.4A6.6 6.6 0 0 1 6.6 -12.4V0Z',c.shade)+(c.glow?P('M-6.6 0V-12.4A6.6 6.6 0 0 1 6.6 -12.4V0Z',c.glow,op(.45)):'')+R(-4,-10,8,10,c.door)+S('M0 -10V0',c.shade,.6)+R(-3.2,-9,2.4,4.4,c.off,.3)+R(.8,-9,2.4,4.4,c.off,.3)+R(-11,-1.2,22,1.6,c.stone)+R(-13,.3,26,1.5,c.trim);
  const q=rng(6);for(let i=0;i<150;i++){const bx=-163+q()*326,by=-48+q()*46;b+=R(bx,by,2.2,.6,q()>.5?c.wallLite:c.shade,0,op(.25));}
  if(c.snow){
    const cap=(x0,x1,e,t,i)=>P(`M${x0-1} ${e-1}L${x0+i} ${t-1}H${x1-i}L${x1+1} ${e-1}L${n(x1-i*.6)} ${n(e+(t-e)*.42)}Q${n(x0+(x1-x0)*.75)} ${n(e+(t-e)*.7)} ${n((x0+x1)/2)} ${n(e+(t-e)*.45)}T${n(x0+i*.6)} ${n(e+(t-e)*.42)}Z`,c.snow);
    [-1,1].forEach(v=>{const m=(a,z)=>v<0?[-z,-a]:[a,z];b+=cap(...m(39,129),-49,-59.5,3)+cap(...m(129,165),-51,-67,5)+[[61.5,-49.6,12,10],[105,-49.6,12,10],[147,-51.6,16,13],[23.5,-53.6,17,14.6]].map(([a,e,h,w])=>dormer(v*a,e,h,w)+S(`M${v*a-w/2-1.6} ${e-h*.36-1}L${v*a} ${e-h-1.4}L${v*a+w/2+1.6} ${e-h*.36-1}`,c.snow,2)).join('');});
    b+=P('M-13.6 -100L-5.6 -118.6H5.6L13.6 -100Q9 -106 5 -105T-3 -109T-9 -103Z',c.snow)+S('M-15 -100.6H15M-13 -75H13M-12 -1.6H12',c.snow,1.4);
  }
  if(c.glow)b+=[[-147,-20],[-100,-24],[-60,-24],[-24,-26],[24,-26],[60,-24],[100,-24],[147,-20]].map(([a,y])=>glow(a,y,30,c.glow,.2)).join('')+glow(0,-8,22,c.glow,.55);
  return at(x,base,s,0,b);
}
// The Oval in true perspective. X is measured in pixels at the front edge; Z is distance (1 is the front edge, 3.7 the steps of University Hall).
const HZ=140,gp=(X,Z)=>[380+X/Z,HZ+(H-HZ)/Z],pts=l=>'M'+l.map(p=>p.map(n).join(' ')).join('L')+'Z';
function walk(x0,z0,x1,z1,w,f,o){const F=420,dx=x1-x0,dz=(z1-z0)*F,L=Math.hypot(dx,dz),nx=dz/L*w/2,nz=-dx/L*w/2/F;return P(pts([gp(x0+nx,z0+nz),gp(x1+nx,z1+nz),gp(x1-nx,z1-nz),gp(x0-nx,z0-nz)]),f,o);}
const ring=(rx,rz)=>{const l=[];for(let i=0;i<=90;i++){const a=i/90*6.2832;l.push(gp(Math.cos(a)*rx,2.36+Math.sin(a)*rz));}return pts(l);};
function oval(c){
  let b=P(`M0 158Q380 154 760 158V${H}H0Z`,lin([[0,c.far],[1,c.near]]));
  b+=P(ring(1010,1.24),c.walk)+P(ring(940,1.16),lin([[0,c.lawnFar],[1,c.lawn]]));
  for(let i=0;i<9;i++)b+=(i%2?walk(-900+i*225,1.25,-900+i*225,3.5,112,c.lawnFar,op(.28)):'');   // mown stripes
  [[-760,1.62,520,3.5],[760,1.62,-520,3.5],[-640,3.1,560,1.24],[640,3.1,-560,1.24],[-930,2.36,930,2.36]].forEach(l=>{b+=walk(...l,44,c.edge,op(.55))+walk(...l,38,c.walk);});
  b+=walk(0,.9,0,3.75,96,c.edge)+walk(0,.9,0,3.75,86,c.brick);
  for(let z=1;z<3.6;z*=1.035){const [x0,y]=gp(-43,z),[x1]=gp(43,z);b+=S(`M${n(x0)} ${n(y)}H${n(x1)}`,c.joint,n(.8/z),op(.5));}
  [-29,-14,0,14,29].forEach(v=>{const [a,y]=gp(v,1),[e,z]=gp(v,3.6);b+=S(`M${n(a)} ${n(y)}L${n(e)} ${n(z)}`,c.joint,.4,op(.35));});
  const r=rng(77);let g=[];for(let i=0;i<c.blades;i++){const y=163+(H-164)*r(),x=r()*W,z=(H-HZ)/(y-HZ),X=(x-380)*z;if(Math.abs(X)<54)continue;const l=(3+r()*3.4)/z**.7;g.push([y,S(`M${n(x)} ${n(y)}q${n(r()*2-1)} ${n(-l*.6)} ${n(r()*3-1.5)} ${n(-l)}`,c.tones[Math.floor(r()*c.tones.length)],.8,op(.8))]);}
  return b+g.sort((p,q)=>p[0]-q[0]).map(v=>v[1]).join('');
}
// Black campus lamppost with a scarlet and gray banner.
function lamp(X,Z,on,side=1,c='#1b1f26',snow=''){const [x,y]=gp(X,Z),s=1.3/Z;return (on?glow(x,y-62*s,40*s,'#ffd27a',.75):'')+at(x,y,s,0,E(4,0,10,1.6,'#000',op(.22))+P('M-4.6 0L-3.4 -4L-2.2 -11H2.2L3.4 -4L4.6 0Z',c)+R(-1.3,-57,2.6,48,c)+R(-2.2,-20,4.4,1.6,c)
  +S(`M0 -49H${side*14}M0 -28H${side*14}`,c,1)+P(`M${side*2.4} -48.6H${side*13.4}V-28.4H${side*2.4}Z`,'#ba0c2f')+P(`M${side*2.4} -33.6H${side*13.4}V-31H${side*2.4}Z`,'#a7b1b7')+R(side>0?5.4:-10.4,-44.6,5,5,'none',2.5,'stroke="#fff" stroke-width="1.3"')
  +R(-3,-58.6,6,2.4,c,.6)+P('M-3 -58.6Q-5.8 -64 -3.8 -67.4H3.8Q5.8 -64 3 -58.6Z',on?'#ffeab0':'#f2efe4')+P('M-4.6 -67.4Q-3.4 -72.6 0 -73.4Q3.4 -72.6 4.6 -67.4Z',c)+S('M0 -73.4V-76',c,1.1)+(snow?P('M-4.6 -68.6Q-3 -74.6 0 -75T4.6 -68.6Q0 -71 -4.6 -68.6Z',snow):''))+(on?glow(x,y-63*s,11*s,'#fff3c9',.9):'');}
const row=(list,o)=>list.map(([x,h,t],i)=>tree(x,160,h,3.4,(o.seed||300)+i,Object.assign({depth:4,size:h*.13,count:7,shadowA:.12},o,{tones:t}))).join('');
const dim=(t,m)=>t.map(c=>'#'+[1,3,5].map((i,k)=>Math.round(parseInt(c.slice(i,i+2),16)*m[k]).toString(16).padStart(2,'0')).join(''));
const buckeye=(x,y,s)=>at(x,y,s,0,E(2,0,10,1.8,'#1a0a06',op(.35))+C(0,-7.6,8,rad([[0,'#a85a2c'],[.55,'#6a2f12'],[1,'#33140a']],.35,.35,.75))+E(-.6,-12,5,2.9,'#ecd2a0')+E(-3.8,-9.4,1.6,1,'#fff',op(.55)+' transform="rotate(-30)"'));
/* ── Scenes ── */
const SCENES={
  halloween(night){
    const top=SKY.halloween[night?'navy':'light'],ink=night?'#0a0d16':'#241a22',r=rng(31);
    let b=sky(night?[[0,top],[.3,'#16294c'],[.52,'#4a2440'],[.68,'#a32c34'],[.8,'#e8683a']]:[[0,top],[.2,'#f1ecea'],[.4,'#f8cfa8'],[.58,'#f08a4c'],[.74,'#c8323a']]);
    if(night)b+=stars(8,90,80);
    b+=moon(434,64,42,night?'#ffe3a0':'#fff0c4',night?'#ff9a5a':'#fff0cf');
    b+=[[250,58,1.4],[560,46,1.2],[650,86,1.3]].map(([x,y,s])=>cloud(x,y,s,night?'#5a2f44':'#e79a7a',op(night?.5:.5))).join('');
    const bare={bark:night?'#26182a':'#6b2c36',depth:5,spread:.6,shadowA:0};
    b+=[[24,64],[62,54],[176,62],[208,48],[556,50],[590,62],[628,54],[742,64]].map(([x,h],i)=>tree(x,160,h,3.6,700+i,bare)).join('');
    b+=hall(380,160,1,night?WALLS.night:WALLS.dusk);
    b+=oval(night?{far:'#2a2230',near:'#0f1420',lawnFar:'#33303a',lawn:'#171d29',walk:'#5e5a66',edge:'#2c2a34',brick:'#6e2a34',joint:'#2f1018',tones:['#3d3a46','#0c111b','#57414a'],blades:240}:{far:'#7a3a34',near:'#3a2028',lawnFar:'#8a5240',lawn:'#51302e',walk:'#c4a598',edge:'#5b3432',brick:'#a03a38',joint:'#571a1e',tones:['#a0654a','#3f2226','#c07e58'],blades:260});
    b+=lamp(-170,3,true,-1,ink)+lamp(170,3,true,1,ink)+lamp(-150,1.75,true,-1,ink)+lamp(150,1.75,true,1,ink);
    const o1=limbs(74,206,176,15,77,.64,7),o2=limbs(712,204,150,12,91,.62,6);
    b+=E(90,207,60,5,'#000',op(.3))+bark(o1,74,206,15,ink,night?'#3c3a50':'#5b3a40')+E(722,205,48,4,'#000',op(.3))+bark(o2,712,204,12,ink,night?'#3c3a50':'#5b3a40');
    b+=at(136,120,1,0,P('M-6 8Q-8 -4 -5 -9L-3 -6.6H3L5 -9Q8 -4 6 8Q0 12 -6 8Z',ink)+C(-2.4,-3.4,2.1,'#ffd76a')+C(2.4,-3.4,2.1,'#ffd76a')+C(-2.4,-3.4,.9,'#1a0c22')+C(2.4,-3.4,.9,'#1a0c22')+P('M-.8 -1.8H.8L0 .4Z','#f08a2a'));
    b+=[[300,44,.9,-10],[330,72,.55,8],[476,40,.9,12],[512,66,.6,-6],[238,84,.6,10],[196,40,.66,14],[590,74,.7,-12],[350,28,.45,4]].map(v=>bat(...v,ink)).join('');
    for(let i=0;i<26;i++)b+=maple(r()*W,r()<.4?100+r()*60:186+r()*30,.3+r()*.25,r()*360,['#c8202f','#e8722a','#8c1022'][i%3],'#3a0a10');
    b+=pumpkin(178,207,.72,'',0)+pumpkin(212,215,1.3,'grin',1)+pumpkin(262,216,.94,'gear',1)+pumpkin(294,210,.56,'',0)+pumpkin(476,211,.62,'',0)+pumpkin(510,216,1.02,'grin',1)+pumpkin(552,214,.76,'',0)+pumpkin(30,216,.86,'grin',1)+pumpkin(666,215,.7,'grin',1)+pumpkin(359,163.4,.27,'grin',1)+pumpkin(401,163.4,.27,'grin',1);
    return b;
  },
  fall(night){
    const top=SKY.fall[night?'navy':'light'],r=rng(12);
    let b=sky(night?[[0,top],[.34,'#28365e'],[.54,'#8a3a50'],[.68,'#e06a48'],[.78,'#f8b070']]:[[0,top],[.3,'#eef1f3'],[.55,'#fbe6cc'],[.75,'#f9cf9c']]);
    if(night)b+=stars(18,50,50);
    b+=[[236,62,1.4],[530,46,1.3],[640,80,1.2]].map(([x,y,s])=>cloud(x,y,s,night?'#9a5058':'#ffffff',op(night?.4:.95))).join('');
    const T={scarlet:['#5c0616','#8c0a24','#ba0c2f','#da2c40','#f0646a'],red:['#6e1a14','#9c2418','#c83a22','#e55c34','#f58c5a'],gold:['#8a4a10','#b8700f','#dc961a','#f2b935','#ffdd70'],orange:['#7a3208','#ab4d0c','#d9701a','#f0953a','#ffc06a']};
    const t=k=>night?dim(T[k],[.74,.6,.7]):T[k],bk=night?'#221722':'#553526',bl=night?'#5c3c44':'#93664a',o={bark:bk,seed:300};
    b+=row([[14,60,t('gold')],[50,70,t('red')],[92,62,t('orange')],[134,70,t('scarlet')],[176,56,t('gold')],[210,46,t('red')],[550,46,t('orange')],[584,58,t('scarlet')],[624,70,t('gold')],[668,62,t('red')],[710,70,t('orange')],[748,62,t('scarlet')]],o);
    b+=hall(380,160,1,night?WALLS.night:WALLS.day);
    b+=oval(night?{far:'#5a4340',near:'#2a2630',lawnFar:'#66503f',lawn:'#37343a',walk:'#8f8488',edge:'#4a3a3c',brick:'#7a3038',joint:'#3a1218',tones:['#75583f','#282630','#8f6a48'],blades:300}:{far:'#b9b45e',near:'#7f8a36',lawnFar:'#c3c26a',lawn:'#94a044',walk:'#dcdad2',edge:'#9a9a78',brick:'#b2543f',joint:'#6e2a20',tones:['#c9c872','#6e7a2e','#a9b252'],blades:340});
    b+=lamp(-170,3,night,-1)+lamp(170,3,night,1)+lamp(-150,1.75,night,-1)+lamp(150,1.75,night,1);
    b+=tree(72,207,160,14,41,{bark:bk,lite:bl,tones:t('scarlet'),depth:5,size:13,count:12,spread:.58})+tree(698,204,146,12,58,{bark:bk,lite:bl,tones:t('orange'),depth:5,size:12,count:11,spread:.58});
    b+=bench(186,205,1.1,night?'#7d4a36':'#a8683a',night?'#14121a':'#2b2a2c')+at(172,191.4,1,0,P('M-6 0V-10Q-6 -16 0 -16T6 -10V0Z',night?'#8c1428':'#ba0c2f')+R(-4.4,-7,8.8,6,night?'#650c1c':'#93082a',1.4)+S('M-2.4 -16Q0 -19.6 2.4 -16',night?'#650c1c':'#93082a',1.2)+S('M-3 -4.6H3','#c6ced3',.8))+at(196,192.6,1.05,0,P('M-8 0Q-4 -3 0 0Q4 -3 8 0V-1.6Q4 -4.8 0 -1.6Q-4 -4.8 -8 -1.6Z','#fff7e6')+S('M-8 .4Q-4 -2.4 0 .6Q4 -2.4 8 .4','#66727a',1.1));
    const cols=night?['#a8142e','#d9702e','#8c1c26','#d8a048']:['#ba0c2f','#e8742a','#d92c3c','#f4b840','#8c0a24'];
    const drift=(cx,cy,w,h,k)=>{let q='';for(let i=0;i<k;i++){const a=(r()+r()+r())/1.5-1;q+=maple(cx+a*w,cy-(1-a*a)*h*r(),.34+r()*.26,r()*360,cols[Math.floor(r()*cols.length)],'#5a0a14');}return q;};
    b+=drift(72,214,96,10,130)+drift(698,212,90,9,110)+drift(270,218,60,9,60);
    for(let i=0;i<34;i++)b+=maple(130+r()*500,50+r()*150,.32+r()*.34,r()*360,cols[i%cols.length],'#5a0a14');
    b+=buckeye(492,213,1.1)+buckeye(512,215,.86)+buckeye(478,216,.72);
    return b;
  },
  winter(night){
    const top=SKY.winter[night?'navy':'light'],r=rng(22);
    let b=sky(night?[[0,top],[.4,'#1a4168'],[.75,'#56779a']]:[[0,top],[.4,'#e4e9ed'],[.75,'#f1e4e0']]);
    if(night)b+=stars(5,110,90)+moon(566,50,15,'#f3f6fa','#c8dcf0');else b+=[[226,54,1.5],[540,44,1.4],[640,78,1.2]].map(([x,y,s])=>cloud(x,y,s,'#ffffff',op(.95))).join('');
    const sn=night?'#c3d3e0':'#ffffff',bk=night?'#1f2733':'#5a4a46',bare={bark:night?'#33424f':'#8f8784',depth:5,spread:.6,shadowA:0,snow:night?'#93a9ba':'#ffffff'};
    b+=[[20,66],[58,58],[98,68],[140,60],[180,64],[210,48],[552,48],[584,62],[624,58],[666,68],[708,58],[746,66]].map(([x,h],i)=>tree(x,160,h,3.6,820+i,bare)).join('');
    b+=hall(380,160,1,Object.assign({},night?WALLS.night:WALLS.day,{snow:sn},night?{}:{win:'#ffdf9a'}));
    // A wreath on the door and lights along the eaves
    b+=C(380,153.4,2.8,'none','stroke="#2f6b45" stroke-width="1.6"')+C(380,156,.9,'#e0233f');
    const strand=(x0,x1,y,k)=>{let q='';const w=(x1-x0)/k;for(let i=0;i<k;i++){const a=x0+w*i,c=['#ff3b52','#fff3d0'][i%2];q+=S(`M${n(a)} ${y}q${n(w/2)} 4 ${n(w)} 0`,'#38464f',.45)+(night?glow(a+w/2,y+2.4,6,c,.8):'')+C(a+w/2,y+2.4,1.1,c);}return q;};
    b+=strand(251,343,112.4,14)+strand(417,509,112.4,14);
    b+=oval({far:night?'#8da4b6':'#eef2f5',near:night?'#3f5668':'#cfd8df',lawnFar:night?'#a9bfcf':'#ffffff',lawn:night?'#64809a':'#eef3f7',walk:night?'#4d6272':'#c2cbd2',edge:night?'#c3d3e0':'#ffffff',brick:night?'#5d3f4a':'#a8675c',joint:night?'#2f2028':'#7c4238',tones:[sn],blades:0});
    if(night)b+=E(380,172,70,7,'#ffcf7a',op(.35)+' '+blur(6));
    b+=lamp(-170,3,true,-1,'#1b1f26',sn)+lamp(170,3,true,1,'#1b1f26',sn)+lamp(-150,1.75,true,-1,'#1b1f26',sn)+lamp(150,1.75,true,1,'#1b1f26',sn);
    const o={bark:bk,lite:night?'#4c5a6a':'#85736c',depth:6,spread:.6,snow:sn,shadow:night?'#0a1a28':'#5d7284'};
    b+=tree(70,207,172,14,77,o)+tree(704,204,152,12,91,o);
    b+=P('M36 210Q70 196 106 210Z',sn)+P('M676 207Q704 195 734 207Z',sn);
    const ball=rad([[0,'#ffffff'],[.55,night?'#dbe5ec':'#f6f9fb'],[1,night?'#8ba2b4':'#bcc8d1']],.35,.3,.8);
    b+=at(206,213,1.02,0,E(8,0,30,4.4,night?'#1b3040':'#8b9cab',op(.4))+S('M-15 -33L-34 -46M-28 -42L-31 -50M-30 -43.6L-37 -43','#5a4030',2)+S('M15 -33L33 -45M27 -41L29 -49M29 -42.4L36 -41','#5a4030',2)+C(0,-15,18,ball)+C(0,-37,13.4,ball)+C(0,-56,10.4,ball)
      +P('M-11 -61Q-11.6 -71 0 -72T11 -61Z',lin([[0,'#dc2a48'],[1,'#93082a']],0,0,1,0))+P('M-13.6 -60.6Q0 -65 13.6 -60.6Q14.4 -58.4 12 -58.6Q0 -62.4 -12 -58.6Q-14.4 -58.4 -13.6 -60.6Z','#ba0c2f')+P('M-2 -72.4H2L2.4 -62.6H-2.4Z','#e8566c')
      +C(-3.6,-56,1.4,'#1d2733')+C(3.6,-56,1.4,'#1d2733')+P('M0 -54.4L12 -51.6L0 -51.2Z','#f07f1a')+S('M-4 -49.6Q0 -47.2 4.4 -49.8','#1d2733',1.1)
      +P('M-11 -48.6Q0 -43 11 -48.6L12 -43.6Q0 -37.6 -12 -43.6Z','#ba0c2f')+S('M-6 -46.6L-6.6 -41.4M0 -45.6V-40.2M6 -46.6L6.6 -41.4','#a7b1b7',2)+P('M5 -43L12.6 -25.6L6.6 -23.8L.8 -41Z','#ba0c2f')+S('M7.4 -36.6L3 -35M9.6 -31.4L5 -29.8','#a7b1b7',2)+S('M6.8 -23.8L6 -20.8M8.8 -24.4L8.6 -21.2M10.8 -25L11.2 -22','#ba0c2f',1)+C(0,-34,1.3,'#1d2733')+C(0,-29,1.3,'#1d2733')+C(0,-18,1.4,'#1d2733'));
    b+=at(560,211,1.1,0,E(4,2,27,2.6,night?'#1b3040':'#8b9cab',op(.38))+S('M-22 0H20Q28 0 26 -8M-14 0V-6M12 0V-6',night?'#a7b8c6':'#5b646b',1.8)+R(-22,-9,42,3.2,'#c9853f',1.4)+R(-22,-9,42,1.1,'#eab46c',.5))+at(548,200.4,1.15,0,P('M-6 0Q-7 -7 0 -8.6L1.6 -12L3 -8Q7 -5 4.6 -1Q1 2 -3 .8L-10 3L-9 0Z','#cc1f33')+P('M5.4 -5.6L8.4 -4.4L5.2 -3.4Z','#f5a623')+P('M2.6 -6.6Q5.6 -6.6 5.4 -3.6L3 -4Z','#2a1218')+C(3.8,-5.9,.6,'#fff')+P('M-5 -1Q-3 -5.4 1.4 -4Q-.6 .4 -5 -1Z','#9a1226'));
    for(let i=0;i<170;i++){const s=r(),q=.5+s*s*2;b+=C(r()*W,20+r()*198,q,'#ffffff',op(n(night?.35+r()*.6:.6+r()*.4))+(q>1.8?' '+blurSoft():''));}
    return b;
  },
  spring(night){
    const top=SKY.spring[night?'navy':'light'],r=rng(44);
    let b=sky(night?[[0,top],[.36,'#2d4470'],[.6,'#8a5478'],[.78,'#f0a08c']]:[[0,top],[.35,'#e3f1f8'],[.78,'#c4e3f2']]);
    if(night)b+=stars(28,80,70);
    b+=[[230,56,1.7],[536,46,1.5],[640,86,1.2]].map(([x,y,s])=>cloud(x,y,s,night?'#a86a80':'#ffffff',op(night?.45:1))).join('');
    const m=[.5,.58,.72],pinkN=['#6a2a48','#9a4a68','#c87890','#eaa6b8','#ffd6de'],G0=['#3f7a3c','#5a9a45','#7fbb58','#a8d873','#d2f09a'],K=night?pinkN:['#b04468','#d8708e','#f09cb2','#fac4d0','#fff0f2'],G=night?dim(G0,m):G0,Wt=night?['#6b647c','#948ca2','#bdb6c6','#e6e0e8']:['#b9c0c6','#dbe0e4','#f3f5f6','#ffffff'];
    const bk=night?'#241d2a':'#5f4436',bl=night?'#5c4a5c':'#9a7860';
    b+=row([[14,62,G],[52,68,G],[94,60,Wt],[136,68,G],[178,56,K],[210,46,G],[550,46,G],[584,56,K],[624,68,G],[666,60,Wt],[708,68,G],[748,62,G]],{bark:bk,seed:500});
    b+=hall(380,160,1,night?WALLS.night:WALLS.day);
    b+=oval(night?{far:'#3f5f58',near:'#1a3038',lawnFar:'#4d7264',lawn:'#24434a',walk:'#8c8a94',edge:'#2c4a48',brick:'#7a3440',joint:'#3a1420',tones:['#55806a','#1a333a','#6d9a7c'],blades:360}:{far:'#8fcb62',near:'#4f9a3c',lawnFar:'#a0d870',lawn:'#68b548',walk:'#e2e2dc',edge:'#7aa860',brick:'#b8573f',joint:'#742c20',tones:['#a6e074','#4a9038','#82c858'],blades:420});
    b+=lamp(-170,3,night,-1)+lamp(170,3,night,1)+lamp(-150,1.75,night,-1)+lamp(150,1.75,night,1);
    b+=tree(72,207,160,13,41,{bark:bk,lite:bl,tones:K,depth:5,size:13,count:12,spread:.58})+tree(700,204,146,11.5,63,{bark:bk,lite:bl,tones:K,depth:5,size:12,count:11,spread:.58});
    const cols=night?[['#a8142e','#d8485c'],['#b8b4c0','#dcd8e0'],['#c23a50','#e88090']]:[['#ba0c2f','#ea4a5e'],['#ffffff','#fff8f0'],['#d92c44','#ff7a88'],['#c9d0d5','#eef1f3']];
    const bed=(cx,cy,rx,ry,k)=>{const l=[];for(let i=0;i<k;i++){const a=r()*6.28,q=Math.sqrt(r());l.push([cy+ry*q*Math.sin(a),cx+rx*q*Math.cos(a)]);}return E(cx,cy+1,rx+6,ry+3,night?'#17303a':'#3f7a2c',op(.55))+l.sort((a,c)=>a[0]-c[0]).map(([y,x])=>{const s=.66+.34*(y-cy+ry)/(2*ry),c=cols[Math.floor(r()*cols.length)],h=12+r()*6;return at(x,y,s,(r()-.5)*10,S(`M0 0V${n(-h)}`,night?'#3f7a62':'#3f8a34',1.6)+P(`M0 0Q-6 -4 -5.4 ${n(-h*.72)}Q-1 -6 0 0ZM0 0Q6 -3 5.2 ${n(-h*.62)}Q1 -6 0 0Z`,night?'#4d8a6c':'#5aa845')+P(`M-4.6 ${n(-h-7)}L-2.2 ${n(-h-4.6)}L0 ${n(-h-8.4)}L2.2 ${n(-h-4.6)}L4.6 ${n(-h-7)}Q5.6 ${n(-h+1)} 0 ${n(-h+1.4)}T-4.6 ${n(-h-7)}Z`,c[0])+P(`M-3.6 ${n(-h-4.6)}Q-4 ${n(-h)} -.4 ${n(-h+.4)}Q-2 ${n(-h-3)} 0 ${n(-h-7.6)}L-2.2 ${n(-h-3.6)}Z`,c[1]));}).join('');};
    b+=bed(222,213,74,6,110)+bed(596,213,56,6,90);
    const red=night?'#b01c38':'#ba0c2f',ink=night?'#0e1420':'#263038',wh=x=>C(x,0,13,'none',`stroke="${ink}" stroke-width="2"`)+[0,30,60,90,120,150].map(a=>at(x,0,1,a,S('M0 -12V12','#90a0aa',.45))).join('')+C(x,0,1.8,ink);
    b+=at(488,201,1.05,0,E(3,14,36,2.6,'#000',op(.2))+wh(-20)+wh(22)+S('M-20 0L-9 -20H13L0 0ZM0 0L-11 -25M22 0L11 -26',red,2.4)+S('M-15.6 -25.6H-6.6',ink,3)+S('M11 -26L17 -29M11 -26L6 -29.6',ink,1.8)+C(0,0,3.6,'none',`stroke="${ink}" stroke-width="1.4"`)+S('M0 0L4 5M2 5.4H6.4',ink,1.3)+P('M14 -23H29L27 -12.6H16Z','#c98d4e')+S('M14.6 -20H28.4M15.2 -16.6H27.8M18 -23L19 -12.6M22 -23V-12.6M26 -23L25 -12.6','#8f5f2c',.8)+[[16,-26,'#ea4a5e'],[20,-28.6,'#fff'],[24,-27,'#ba0c2f'],[27.6,-25.4,'#fff'],[18,-24,'#5aa845'],[25,-24,'#5aa845']].map(([x,y,c])=>C(x,y,2.7,c)+C(x,y,.9,'#f0b030',op(.8))).join(''));
    if(!night)b+=S('M262 74C250 100 270 128 284 186','#8a98a2',.6)+at(268,58,1.1,22,P('M0 -14L9 0L0 14L-9 0Z','#ba0c2f')+P('M0 -14L9 0H-9Z','#e0405a')+P('M0 -14V14L-9 0Z','#fff',op(.2))+S('M0 14Q6 20 0 26T2 38','#ba0c2f',1)+P('M-3 19L3 22V18L-3 22ZM-1 30L5 33V29L-1 33Z','#a7b1b7'));
    for(let i=0;i<70;i++)b+=E(r()*W,56+r()*160,1.5,.95,K[2+i%3],op(n(.6+r()*.4)));
    return b;
  },
  finals(night){
    const top=SKY.finals[night?'navy':'light'],r=rng(3),wood=night?['#8a5636','#5a3424','#3a2018']:['#dda86c','#c08648','#94602e'],frame=night?'#4c5a70':'#ffffff',fs=night?'#1c2a42':'#ccd0d3';
    let b=R(0,0,W,H,top)+R(0,0,W,H,lin([[0,top],[.25,top],[1,night?'#16294a':'#e6e4e0']]));
    if(night)b+=glow(196,100,210,'#ffbf66',.42);else b+=P('M270 0L60 220H420L500 0Z','#fff6da',op(.35)+' '+blur(12));
    const wall=b;b='';
    // Window onto the Oval
    const id='w'+uid++;defs+=`<clipPath id="${id}"><rect x="292" y="18" width="176" height="126" rx="3"/></clipPath>`;
    let v=`<g clip-path="url(#${id})">`+R(290,16,180,130,lin(night?[[0,'#0d1a3a'],[.6,'#22406e'],[1,'#46699a']]:[[0,'#9fd3f0'],[.6,'#fbe1c2'],[1,'#ffd09a']]));
    if(night){const q=rng(71);for(let i=0;i<46;i++)v+=C(292+q()*176,20+q()*76,.4+q()*.7,'#fff',op(n(.4+q()*.6)));v+=moon(326,46,11,'#fff3cf','#bcd6ff');}else v+=glow(330,96,70,'#fff6d0',.95)+C(330,92,11,'#fffbe6')+cloud(420,44,1,'#ffffff',op(.9))+cloud(346,36,.8,'#ffffff',op(.8));
    v+=hall(402,134,.6,night?WALLS.night:WALLS.day)+R(290,134,180,12,night?'#24443f':'#86b85a')+P('M398 134H406L418 146H386Z',night?'#7a3440':'#b8573f');
    v+=P('M292 18H330L292 90ZM360 18H384L300 144H292V130Z','#fff',op(night?.05:.22))+'</g>';
    b+=R(284,10,192,142,'#000',4,op(.16)+' '+blur(4))+R(284,10,192,142,fs,3)+R(286,11,188,139,frame,3)+v+R(376.5,18,5,126,frame)+R(292,76,176,4,frame)+R(277,146,206,8,frame,2)+R(277,152,206,3,fs,1);
    // Sleeping cat on the sill
    const cat=night?'#15182a':'#4a3a34';b+=at(438,146.4,.86,0,P('M-26 0C-28 -12 -14 -18 0 -17C6 -17 10 -16 13 -14L15 -19L19 -14.6Q22 -15 24 -14.4L28 -18.4L28.6 -11.4C31 -7 29 0 23 0Z',cat)+P('M-24 -1C-38 0 -38 12 -30 17Q-26 19 -27 15C-33 10 -31 4 -20 3Z',cat)+S('M18 -7.6Q19.6 -6.2 21.2 -7.6M24 -7.6Q25.4 -6.2 27 -7.6',night?'#c9b46a':'#f3dfc0',.8)+P('M22 -5H23.6L22.8 -4Z','#f0a0a0')+S('M-14 -13Q-10 -9 -11 -4M-6 -15Q-2 -10 -3 -4M2 -15.6Q5 -11 4.6 -6',night?'#2c3252':'#6b564c',1.4));
    // Fairy lights
    let wire='M0 20',bulbs='';for(let i=0;i<8;i++){const x0=i*95;if(i===3||i===4){wire+=`M${x0+95} 20`;continue;}wire+=`Q${x0+47} 40 ${x0+95} 20`;for(let j=1;j<6;j++){const t=j/6,x=x0+95*t,y=20+40*t*(1-t);bulbs+=(night?glow(x,y+3,11,'#ffd27a',.85):glow(x,y+3,7,'#ffc850',.6))+E(x,y+3,1.7,2.4,night?'#fff0c0':'#ffc04a');}}b+=S(wire,night?'#0f1524':'#8a7458',.9)+bulbs;
    // Pinboard with sketches
    b+=R(541,42,134,82,'#000',3,op(.18)+' '+blur(3))+R(538,38,136,84,night?'#4d3222':'#a8713f',3)+R(542,42,128,76,night?'#94683f':'#dcae74',1);
    {const q=rng(9);for(let i=0;i<110;i++)b+=C(543+q()*126,43+q()*74,.6,night?'#6b482a':'#b9874c',op(.6));}
    const pin=(x,y,c)=>C(x+.6,y+.8,2,'#000',op(.25))+C(x,y,2,c)+C(x-.6,y-.6,.7,'#fff',op(.7)),paper=night?'#d8d3c8':'#fffdf6',sk=night?'#3a4a6a':'#2f4a78';
    b+=at(570,68,1,-4,R(-21,-19,42,38,paper)+S('M-15 9H15M-11 9L-7 14M-5 9L-1 14M1 9L5 14M7 9L11 14',sk,.9)+R(-7,-3,14,12,'none',0,`stroke="${sk}" stroke-width="1"`)+S('M0 3V-13M0 -13L-2 -9.6M0 -13L2 -9.6M7 3H16M16 3L12.8 1M16 3L12.8 5','#ba0c2f',1.1))+pin(570,51,'#ba0c2f');
    let gear='';for(let i=0;i<10;i++)[[-.3,9],[-.18,12],[.18,12],[.3,9]].forEach(([o,q],k)=>{const t=(i+o)*Math.PI/5;gear+=(i||k?'L':'M')+n(q*Math.cos(t))+' '+n(q*Math.sin(t));});
    b+=at(622,68,1,3,R(-22,-20,44,40,night?'#2f5a94':'#3a72b8')+S('M-22 -10H22M-22 0H22M-22 10H22M-11 -20V20M0 -20V20M11 -20V20','#fff',.3,op(.4))+S(gear+'Z','#fff',1)+C(0,0,4,'none','stroke="#fff" stroke-width="1"'))+pin(622,50,'#ffd24a');
    b+=at(568,104,1,3,R(-11,-9,22,20,night?'#d9b84a':'#ffe066')+S('M-7 -4H7M-7 0H7M-7 4H2','#8a6a10',.8))+at(596,103,1,-5,R(-10,-9,20,19,night?'#c9788c':'#ff9fb4')+S('M-6 -2L-2 3L6 -5','#8c1c38',1.6))+at(650,104,1,2,R(-14,-9,28,21,paper)+R(-12,-7,24,14,lin([[0,'#f3a45a'],[1,'#7a4a8c']]))+P('M-12 7L-4 -1L2 5L6 1L12 7Z','#2c2450'))+pin(568,97,'#3a72b8')+pin(596,96,'#2f8a4a')+pin(650,97,'#ba0c2f');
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
    // Calculator, clock and hard hat
    b+=at(556,182,1,-6,E(2,2,24,3,'#000',op(.25))+P('M-19 0L-14 -15H14L19 0Z','#39424f')+P('M-19 0H19V3H-19Z','#20262f')+P('M-12.6 -13.4H12.6L13.6 -9.6H-13.6Z','#b7d3b0')+[0,1].map(i=>[0,1,2,3,4].map(j=>R(-12.4+j*5.2-i*1.2,-7.4+i*3.6,4+i*.4,2.3,j===4?'#f0953a':'#dfe5ee',.6)).join('')).join(''));
    b+=at(622,184,1,0,E(4,0,26,3.6,'#000',op(.28))+S('M-10 -4L-15 0M10 -4L15 0','#6b1020',3)+C(0,-20,19,lin([[0,'#e8405c'],[1,'#8c0f28']]))+C(0,-20,15,'#fffaf0')+S('M0 -32V-30M0 -10V-8M-12 -20H-10M10 -20H12','#6b5a4c',1.2)+S('M0 -20V-28.6','#2a2430',1.8)+S('M0 -20L6 -16','#2a2430',1.8)+C(0,-20,1.6,'#ba0c2f')+E(-11,-37,6.6,4.2,'#d8a02c','transform="rotate(-32 -11 -37)"')+E(11,-37,6.6,4.2,'#d8a02c','transform="rotate(32 11 -37)"')+R(-1.2,-42,2.4,4,'#8a94a4')+S('M-9 -31Q-13 -27 -14 -22','#ffb0bc',1.6,op(.7)));
    b+=at(700,183,1.12,0,E(4,1,38,4,'#000',op(.28))+P('M-28 -4Q-29 -33 0 -34T28 -4Z',rad([[0,'#ffe89a'],[.5,'#f7bd2c'],[1,'#c47e0c']],.35,.25,.85))+P('M-36 -3Q0 -11 36 -3Q39 1 33 1.4Q0 -5 -33 1.4Q-39 1 -36 -3Z',lin([[0,'#ffd860'],[1,'#c98410']]))+P('M-5 -35H5L6.4 -8.6Q0 -9.4 -6.4 -8.6Z','#ffd860')+S('M-14 -32Q-20 -22 -20.6 -9M14 -32Q20 -22 20.6 -9','#b8740c',1,op(.6))+S('M-20 -24Q-15 -31 -9 -32','#fffbe0',2,op(.75))+C(0,-18,5.4,'#fff')+C(0,-18,3.8,'#ba0c2f'));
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
