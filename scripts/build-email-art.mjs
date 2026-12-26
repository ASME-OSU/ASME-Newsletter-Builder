// Draws the seasonal backdrops for the newsletter header. Like good stationery, each grows in from the lower corners,
// has soft depth behind it, and fades toward the middle so the logo always sits in clear space.
// Usage: node scripts/build-email-art.mjs [theme ...]   (macOS with Google Chrome; set CHROME if it is elsewhere)
import {execFile} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
const run=promisify(execFile),W=760,H=220,OUT=fileURLToPath(new URL('../assets/email-art/',import.meta.url));
const CHROME=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
// The header color behind the artwork. It must match headerBg in newsletter-themes.js.
const PAPER={light:'#ffffff',navy:'#0f3460'};
export const SKY=Object.fromEntries(['halloween','fall','winter','finals','spring'].map(id=>[id,PAPER]));

/* ── Paint kit ── */
const n=v=>Math.round(v*100)/100;
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
let defs='',cache={};
const def=(key,make)=>{if(!cache[key]){cache[key]='d'+Object.keys(cache).length;defs+=make(cache[key]);}return cache[key];};
const stops=l=>l.map(([o,c,a=1])=>`<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
const lin=(l,x1=0,y1=0,x2=0,y2=1)=>`url(#${def('l'+[l,x1,y1,x2,y2],id=>`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(l)}</linearGradient>`)})`;
const rad=(l,cx=.5,cy=.5,r=.5)=>`url(#${def('r'+[l,cx,cy,r],id=>`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(l)}</radialGradient>`)})`;
const soft=v=>`filter="url(#${def('b'+v,id=>`<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${v}"/></filter>`)})"`;
const P=(d,f,o='')=>`<path d="${d}" fill="${f}" ${o}/>`;
const S=(d,c,w,o='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
const C=(x,y,r,f,o='')=>`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}" ${o}/>`;
const E=(x,y,a,b,f,o='')=>`<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(a)}" ry="${n(b)}" fill="${f}" ${o}/>`;
const R=(x,y,w,h,f,q=0,o='')=>`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${q}" fill="${f}" ${o}/>`;
const G=(b,o='')=>`<g ${o}>${b}</g>`;
const at=(x,y,s,a,b,o='')=>`<g transform="translate(${n(x)} ${n(y)}) rotate(${n(a)}) scale(${s})" ${o}>${b}</g>`;
const op=v=>`opacity="${v}"`;
// Points and headings along a cubic curve.
const along=([x0,y0,x1,y1,x2,y2,x3,y3],t)=>{const u=1-t,x=u*u*u*x0+3*u*u*t*x1+3*u*t*t*x2+t*t*t*x3,y=u*u*u*y0+3*u*u*t*y1+3*u*t*t*y2+t*t*t*y3,dx=3*u*u*(x1-x0)+6*u*t*(x2-x1)+3*t*t*(x3-x2),dy=3*u*u*(y1-y0)+6*u*t*(y2-y1)+3*t*t*(y3-y2);return{x,y,a:Math.atan2(dx,-dy)*57.2958};};
// A branch that tapers from w0 to w1, lit along its upper edge.
function branch(c,w0,w1,ink,lite){let L=[],Q=[],hi='';for(let i=0;i<=24;i++){const t=i/24,p=along(c,t),w=(w0+(w1-w0)*t)*(1+.12*Math.sin(i*2.1))/2,a=p.a/57.2958;L.push([p.x-Math.cos(a)*w,p.y-Math.sin(a)*w]);Q.unshift([p.x+Math.cos(a)*w,p.y+Math.sin(a)*w]);hi+=(i?'L':'M')+n(p.x-Math.cos(a)*w*.45)+' '+n(p.y-Math.sin(a)*w*.45-w*.2);}
  return P('M'+L.concat(Q).map(p=>p.map(n).join(' ')).join('L')+'Z',ink)+(lite?S(hi,lite,n(Math.max(.4,w1*.4)),op(.6)):'');}

/* ── Fall: buckeye leaves and nuts ── */
function leaflet(len,w,c){
  const half=q=>`M0 0C${n(q*w*.3)} ${n(-len*.24)} ${n(q*w*1.12)} ${n(-len*.46)} ${n(q*w)} ${n(-len*.68)}C${n(q*w*.8)} ${n(-len*.84)} ${n(q*w*.22)} ${n(-len*.9)} 0 ${-len}Z`;
  let v='';for(let i=1;i<8;i++){const y=-len*(.14+i*.095),k=w*(i<6?.36+i*.09:.82-(i-5)*.2);v+=`M0 ${n(y)}Q${n(k*.5)} ${n(y-len*.03)} ${n(k)} ${n(y-len*.085)}M0 ${n(y)}Q${n(-k*.5)} ${n(y-len*.03)} ${n(-k)} ${n(y-len*.085)}`;}
  return P(half(-1),lin([[0,c[1]],[1,c[0]]]))+P(half(1),lin([[0,c[2]],[1,c[1]]]))+S(v,c[3],.35,op(.55))+S(`M0 0L0 ${n(-len*.96)}`,c[3],.7,op(.75));
}
const buckeyeLeaf=(x,y,s,a,c,o='')=>at(x,y,s,a,S('M0 0Q2 11 -3 23',c[3],1.3)+[[-112,21,6],[112,21,6],[-58,29,7.6],[58,29,7.6],[0,34,8.6]].map(([t,l,w])=>at(0,0,1,t,leaflet(l,w,c))).join(''),o);
const nut=(x,y,s,a=0)=>at(x,y,s,a,E(1.5,11,12,2.6,'#000',op(.16)+' '+soft(1.2))+C(0,0,11.5,rad([[0,'#b0663a'],[.45,'#74361a'],[1,'#34150b']],.34,.3,.8))+P('M-6.4 -6.6C-2.4 -10.6 5 -10 7 -5.6C4.4 -2 -3.4 -1.8 -6.4 -6.6Z',lin([[0,'#f2dfb8'],[1,'#d5b27e']]))+S('M-7.4 1.6Q-7 5.4 -4 7.6','#e0a070',1.1,op(.5)));

/* ── Winter: pine boughs and berries ── */
function bough(c,len,greens,seed,dens=54){const r=rng(seed);let b='';for(let i=0;i<dens;i++){const t=.04+.96*i/dens,p=along(c,t),l=len*(1-.45*t)*(.8+r()*.35);[-1,1].forEach(q=>{const a=(p.a+q*(34+r()*22)*(1-.35*t))/57.2958,bend=q*l*.1;b+=S(`M${n(p.x)} ${n(p.y)}Q${n(p.x+Math.sin(a)*l*.5+bend)} ${n(p.y-Math.cos(a)*l*.5)} ${n(p.x+Math.sin(a)*l)} ${n(p.y-Math.cos(a)*l)}`,greens[Math.floor(r()*greens.length)],n(.8+r()*.45));});}
  const e=along(c,1);for(let i=-2;i<3;i++){const a=(e.a+i*9)/57.2958;b+=S(`M${n(e.x)} ${n(e.y)}L${n(e.x+Math.sin(a)*len*.55)} ${n(e.y-Math.cos(a)*len*.55)}`,greens[(i+2)%greens.length],1);}
  return S(`M${c[0]} ${c[1]}C${c.slice(2).join(' ')}`,'#6d5648',1.6)+b;}
const berry=(x,y,r)=>C(x,y,r,rad([[0,'#ec5a6e'],[.42,'#ba0c2f'],[1,'#6c0519']],.36,.3,.8))+C(x-r*.32,y-r*.38,r*.2,'#fff',op(.8))+C(x+r*.3,y+r*.42,r*.13,'#3c0410');
function cone(x,y,s,a){let b='';for(let i=0;i<8;i++){const y0=-27+i*4,w=[3.5,6,8.2,9.6,10.2,9.8,8.4,6][i],k=i%2;for(let j=-2+(k?.5:0);j<=2;j++){const q=j/2.4;if(Math.abs(q)>1)continue;const px=q*w,pw=w*.34*(1-Math.abs(q)*.3);b+=P(`M${n(px-pw)} ${y0}Q${n(px-pw*1.05)} ${n(y0+5)} ${n(px)} ${n(y0+6.2)}Q${n(px+pw*1.05)} ${n(y0+5)} ${n(px+pw)} ${y0}Z`,lin([[0,'#6b4a38'],[.7,'#a47b5e'],[1,'#d2b196']]),'stroke="#5a3c2d" stroke-width=".35"');}}return at(x,y,s,a,b);}

/* ── Spring: cherry blossom ── */
function blossom(x,y,s,a,k){let b='';for(let i=0;i<5;i++)b+=at(0,0,1,i*72,P('M0 0C-5 -2.6 -7.4 -8.4 -4.6 -12.2C-3 -14 -1 -13.6 0 -12C1 -13.6 3 -14 4.6 -12.2C7.4 -8.4 5 -2.6 0 0Z',rad([[0,k[2]],[.45,k[1]],[1,k[0]]],.5,1,1.05),`stroke="${k[3]}" stroke-width=".3"`)+S('M0 -2.5V-9.5M-.8 -3Q-2.6 -6.6 -2.8 -9.6M.8 -3Q2.6 -6.6 2.8 -9.6',k[3],.3,op(.55)));
  for(let i=0;i<9;i++){const t=i*40/57.2958+.3,l=3.6+i%3*1.2;b+=S(`M0 0L${n(Math.cos(t)*l)} ${n(Math.sin(t)*l)}`,'#b01c38',.35)+C(Math.cos(t)*l,Math.sin(t)*l,.62,'#d99a3c');}
  return at(x,y,s,a,b+C(0,0,1.3,'#ba0c2f'));}
const bud=(x,y,s,a)=>at(x,y,s,a,S('M0 0Q-.6 -4 0 -7','#7c4a42',.8)+P('M0 -6C-4 -9 -3.6 -14 0 -17C3.6 -14 4 -9 0 -6Z',lin([[0,'#f0a4b4'],[1,'#c8284a']]))+P('M-2.2 -8.4Q0 -5 2.2 -8.4L0 -5.2Z','#7c2a34'));
const young=(x,y,s,a,c)=>at(x,y,s,a,leaflet(18,4.2,c));

/* ── Halloween: pumpkins on the vine ── */
function pumpkin(x,y,s,c){
  let b=E(3,1,34,5,'#000',op(.2)+' '+soft(2.4));
  [[-22,13,.8],[22,13,.8],[-13,14,.93],[13,14,.93],[0,13.5,1]].forEach(([a,w,k])=>b+=E(a,-21,w,21*k,rad([[0,c[0]],[.5,c[1]],[1,c[2]]],a<0?.4:.3,.24,.86)));
  b+=S('M-6 -40Q-12 -21 -6 -1.4M6 -40Q12 -21 6 -1.4M-18.6 -37Q-26 -21 -18 -4M18.6 -37Q26 -21 18 -4',c[2],.8,op(.5));
  b+=S('M-14 -34Q-19 -25 -18 -15M-2 -36Q-4.6 -28 -4 -20',c[3],2,op(.42)+' '+soft(.8));
  return at(x,y,s,0,b+P('M-6 -39.4Q-3 -42 -3.4 -46Q-4 -51 -9 -54L-4.6 -57.4Q2.6 -53 3.4 -46Q4 -42 7 -39.4Q0 -36.6 -6 -39.4Z',lin([[0,'#a9a878'],[1,'#5f6540']],0,0,1,1))+S('M-1 -41Q.6 -48 -5.4 -54M2.4 -41Q3 -47 -1 -52','#4c5232',.6,op(.6)));
}
const vineLeaf=(x,y,s,a,c)=>at(x,y,s,a,P('M0 2C-7 4 -14 1 -15 -6C-20 -9 -18 -16 -12 -17C-12 -24 -4 -27 0 -22C4 -27 12 -24 12 -17C18 -16 20 -9 15 -6C14 1 7 4 0 2Z',lin([[0,c[2]],[1,c[0]]],0,0,1,1))+S('M0 2V-20M0 -3Q-6 -6 -13 -5M0 -3Q6 -6 13 -5M0 -9Q-5 -14 -10 -15M0 -9Q5 -14 10 -15',c[3],.6,op(.6)));
const bat=(x,y,s,a,c)=>at(x,y,s,a,P('M0 4C-2 1.6 -3.4 .6 -4.6 3C-6.4 0 -9 0 -10.6 3.4C-12 .4 -14.6 0 -18 2.4C-17.4 -3 -14 -7.4 -8 -8C-5.6 -7.6 -3.6 -5.6 -2.6 -3.4L-2.2 -6.4L-.8 -4.6H.8L2.2 -6.4L2.6 -3.4C3.6 -5.6 5.6 -7.6 8 -8C14 -7.4 17.4 -3 18 2.4C14.6 0 12 .4 10.6 3.4C9 0 6.4 0 4.6 3C3.4 .6 2 1.6 0 4Z',c));

/* ── Finals week: a study corner ── */
function book(x,y,w,h,c){return R(x+2,y+1.4,w-4,h-2.8,lin([[0,'#fbf7ee'],[1,'#d9d0bf']]),.6)+[.3,.45,.6,.75].map(t=>S(`M${x+16} ${n(y+h*t)}H${x+w-3}`,'#b9ad98',.35,op(.7))).join('')+P(`M${x+w} ${y}H${x+3}Q${x} ${y} ${x} ${y+3}V${y+h-3}Q${x} ${y+h} ${x+3} ${y+h}H${x+w}V${y+h-2}H${x+17}V${y+2}H${x+w}Z`,lin([[0,c[0]],[.45,c[1]],[1,c[2]]]))+R(x+4,y,1.2,h,'#fff',0,op(.35))+R(x+12.4,y,1.2,h,'#fff',0,op(.35));}
const spine=(x,w,h,c,a=0)=>`<g transform="rotate(${a} ${x+w} ${H})">`+R(x,H-h,w,h,lin([[0,c[2]],[.3,c[0]],[.62,c[1]],[1,c[2]]],0,0,1,0),1.4)+[9,13,h-14].map(q=>R(x,H-h+q,w,1,'#fff',0,op(.42))).join('')+R(x+w*.28,H-h+22,w*.44,Math.max(8,h*.24),'#fff',.6,op(.2))+'</g>';

/* ── Compositions ── left corner large, right corner small, nothing behind the logo */
const PINK=['#f0a9ba','#f8cdd7','#fff4f6','#cf7a90'];
const SCENES={
  halloween(k){
    const ORANGE=['#f0a468','#cf6a30','#7e3014','#ffe0b8'],RED=['#e0705a','#b03a28','#5e1410','#ffd0b8'],GRAY=k?['#c3ced8','#8fa0b0','#4c6076','#ffffff']:['#f4f3ef','#d2d3cf','#93989a','#ffffff'],LEAF=['#6f7650','#8a9166','#adb288','#4a5034'],ink=k?'#0a2240':'#4a4246';
    let b=C(674,92,46,k?'#f3dfb6':'#fbeed6',op(k?.9:1))+C(674,92,78,rad([[0,k?'#f3dfb6':'#fbe3bd',.5],[1,k?'#f3dfb6':'#fbe3bd',0]]))+[[-16,-8,9],[10,12,12],[16,-18,6]].map(([a,q,r])=>C(674+a,92+q,r,'#d9b988',op(.25)+' '+soft(1.4))).join('');
    const c=[772,176,720,140,690,128,618,116];
    b+=branch(c,8,1.2,ink)+[[.25,-46,56],[.42,30,44],[.55,-40,40],[.7,26,30],[.82,-34,24]].map(([t,a,l])=>{const p=along(c,t),q=(p.a+a)/57.3,x=p.x+Math.sin(q)*l,y=p.y-Math.cos(q)*l,m=[p.x,p.y,p.x+Math.sin(q)*l*.35,p.y-Math.cos(q)*l*.35-3,x-3,y+6,x,y];const z=along(m,.55),e=(z.a+(a>0?-38:38))/57.3;return branch(m,2.6,.5,ink)+branch([z.x,z.y,z.x+Math.sin(e)*6,z.y-Math.cos(e)*6,z.x+Math.sin(e)*12,z.y-Math.cos(e)*13,z.x+Math.sin(e)*l*.42,z.y-Math.cos(e)*l*.42],1.4,.4,ink);}).join('');
    b+=bat(592,70,.7,-10,ink)+bat(566,96,.42,12,ink)+bat(168,74,.5,-14,ink);
    b+=G(pumpkin(14,206,1.5,GRAY),op(.75)+' '+soft(1.1))+pumpkin(136,216,.92,GRAY)+S('M20 214C70 196 150 212 196 206S226 190 214 186S200 200 220 204','#7d8258',1.5)+vineLeaf(180,214,.86,64,LEAF)+pumpkin(74,218,1.42,ORANGE)+pumpkin(14,222,.9,RED)+vineLeaf(110,220,.8,-20,LEAF);
    return b+pumpkin(728,220,.94,ORANGE)+pumpkin(684,221,.6,GRAY)+vineLeaf(754,220,.7,-30,LEAF);
  },
  fall(k){
    const RED=['#93102c','#ba1c3a','#d24a5e','#5e0418'],ROSE=['#c9606c','#dc8288','#edaaaa','#96323e'],GOLD=['#c98a3a','#e0ab5c','#f2cd8e','#93601e'],PALE=k?['#2c5484','#386192','#4a73a2','#1f436e']:['#dfe2e4','#e9ebec','#f2f3f4','#c6cbce'];
    let b=G([[10,96,1.9,30],[120,120,1.7,-18],[168,190,1.5,52],[744,120,1.7,-30],[640,196,1.5,-46]].map(v=>buckeyeLeaf(...v,PALE)).join(''),soft(1));
    b+=buckeyeLeaf(26,138,1.55,38,ROSE)+buckeyeLeaf(142,196,1.35,48,GOLD)+buckeyeLeaf(18,208,1.7,8,GOLD)+buckeyeLeaf(84,176,1.85,-8,RED)+buckeyeLeaf(100,222,1.1,72,ROSE);
    b+=nut(172,206,.92,-12)+nut(192,210,.68,20);
    b+=buckeyeLeaf(748,170,1.5,-36,RED)+buckeyeLeaf(690,206,1.35,-58,GOLD)+buckeyeLeaf(744,222,1.25,-14,ROSE)+nut(652,210,.74,14);
    return b+buckeyeLeaf(186,98,.5,120,RED)+buckeyeLeaf(596,142,.46,-130,GOLD);
  },
  winter(k){
    const GR=k?['#5f8f8c','#7aa7a2','#48746f','#93bcb6']:['#4f7468','#6a8d80','#3d5e54','#8aa89c'],PALE=k?['#2a527f','#345e8d','#24497a']:['#dbe4e1','#e6ecea','#d0dbd7'];
    let b=G(bough([-10,150,40,110,90,80,140,34],34,PALE,3)+bough([-10,214,70,170,140,150,214,146],32,PALE,5)+bough([772,150,730,120,690,100,650,72],30,PALE,8)+bough([772,214,700,176,650,176,590,172],28,PALE,9),soft(1.2));
    b+=bough([-12,196,20,150,50,110,66,58],30,GR,11)+bough([-12,206,50,172,100,140,142,98],32,GR,12)+bough([-12,216,60,206,140,196,206,196],28,GR,13);
    b+=bough([772,206,744,166,724,130,712,96],25,GR,14)+bough([772,214,710,188,672,164,634,146],27,GR,15)+bough([772,222,700,214,650,208,598,206],23,GR,16);
    b+=cone(76,206,1.12,-56)+cone(42,196,1,-12)+cone(716,210,.95,48);
    b+=[[92,166,5.6],[103,173,5],[94,178,4.6],[28,150,5],[37,156,4.4],[136,194,4.4],[144,188,3.8],[122,126,3.8],[704,178,5],[694,184,4.4],[738,158,4.2],[660,204,3.8]].map(v=>berry(...v)).join('');
    const r=rng(9);for(let i=0;i<46;i++){const left=i%2,x=left?r()*230:530+r()*230;b+=C(x,30+r()*170,.7+r()*1.4,k?'#dce8f2':'#c9d6de',op(n(.35+r()*.5)));}
    return b;
  },
  spring(k){
    const ink=k?'#7d6470':'#6d5048',lite=k?'#b093a0':'#a98a7e',LEAF=['#8aa36e','#a6bb88','#c6d5ac','#66804c'],PALE=k?['#4a5f90','#5c70a0','#7486b2','#3c5080']:['#f9dfe5','#fcebef','#fff8f9','#f3ccd6'];
    let b=G([[24,70,1.7],[84,96,1.4],[150,150,1.5],[196,196,1.2],[742,90,1.5],[676,150,1.3],[610,196,1.1]].map(([x,y,s],i)=>blossom(x,y,s,i*31,PALE)).join(''),soft(1.6)+' '+op(.9));
    const A=[-12,214,40,170,70,120,152,72],B=[34,176,80,172,130,186,212,176],D=[772,206,730,170,690,150,618,138],F=[728,172,716,140,712,118,696,92];
    b+=branch(A,9,1.4,ink,lite)+branch(B,4.6,1,ink,lite)+branch(D,7,1.2,ink,lite)+branch(F,3,.8,ink,lite)+branch([62,136,52,112,44,90,48,62],3,.7,ink,lite);
    b+=[[118,88,1.1,20],[190,180,1,110],[98,176,.9,150],[646,142,.9,-60],[706,112,.8,40],[30,184,1,-50]].map(v=>young(...v,LEAF)).join('');
    b+=[[152,72,1,44],[140,78,.8,-10],[212,176,1,86],[200,178,.8,40],[618,138,.95,-78],[628,140,.75,-30],[696,92,.9,-16],[48,62,.95,6],[176,182,.75,20]].map(v=>bud(...v)).join('');
    return b+[[20,190,1.35],[52,164,1.2],[44,104,1.05],[78,130,1.4],[104,110,1],[126,90,.95],[84,180,1.15],[122,184,1.05],[158,184,.9],[60,204,1.1],[740,186,1.25],[716,162,1.1],[706,128,.95],[684,154,1.05],[656,146,.85],[756,210,1.1]].map(([x,y,s],i)=>blossom(x,y,s,i*47,PINK)).join('')+[[206,120,20],[584,170,-30],[560,120,60]].map(([x,y,a])=>at(x,y,.7,a,P('M0 0C-5 -2.6 -7.4 -8.4 -4.6 -12.2C-3 -14 -1 -13.6 0 -12C1 -13.6 3 -14 4.6 -12.2C7.4 -8.4 5 -2.6 0 0Z',PINK[1]))).join('');
  },
  finals(k){
    const RED=['#d0344c','#ac102e','#6e0419'],SL=k?['#9fb2c6','#748aa2','#465c76']:['#b9c2c8','#8d989f','#5d686f'],DK=k?['#5a7492','#3a536f','#1e344e']:['#6f7a82','#4b555c','#2b3338'],CR=['#f3ead8','#ddcfb4','#a89a7e'];
    const sh=(x,w)=>E(x,H-1,w,5,'#000',op(k?.3:.15)+' '+soft(3));
    let b=C(150,134,112,rad([[0,'#ffdf9e',k?.5:.62],[.4,'#ffe3ae',k?.2:.3],[1,'#ffe9c0',0]]))+sh(90,110)+sh(690,80);
    // Lamp behind the books
    b+=S('M96 214L64 142L112 100',DK[1],3.2)+S('M95.2 212L63.4 142.4L111 100.6','#fff',.8,op(.35))+C(64,142,4.2,rad([[0,SL[0]],[1,DK[2]]],.35,.3,.8))+at(122,98,1,-36,P('M-10 -11Q-9 -19 0 -19T10 -11C14 -2 22 6 27 20H-27C-22 6 -14 -2 -10 -11Z',lin([[0,RED[1]],[.3,RED[0]],[.6,RED[1]],[1,RED[2]]],0,0,1,0))+E(0,20,27,5,'#fff0c8')+E(0,20,14,2.6,'#fffaf0')+S('M-15 3Q-19 9 -21 16','#ffc0c8',1.8,op(.5)+' '+soft(.6)));
    b+=spine(-6,17,78,DK)+spine(12,13,66,RED)+spine(26,17,82,SL)+spine(44,11,62,CR)+spine(62,13,70,DK,-9);
    b+=book(96,203,108,17,RED)+book(104,188,92,15,SL)+book(99,175,88,13,DK);
    b+=at(150,172,1,-3,R(-26,-2.4,44,4.8,lin([[0,'#f4c65c'],[.5,'#e0a230'],[1,'#a8721a']]),.4)+P('M-26 -2.4L-34 0L-26 2.4Z','#ecd3a6')+P('M-31.4 -.8L-34 0L-31.4 .8Z','#333')+R(18,-2.4,4,4.8,'#b8c0c6')+R(22,-2.4,5,4.8,'#d98088',1.4));
    // Coffee and notes
    b+=book(640,205,112,15,SL)+book(652,192,94,13,RED)+at(704,192,1.05,0,E(2,0,22,3,'#000',op(.2)+' '+soft(1.6))+S('M17 -31Q32 -33 30 -20T14 -8',lin([[0,'#f2f0ea'],[1,'#a9a69c']]),4.4)+P('M-19 -38H19L16.4 -5Q16 0 11 0H-11Q-16 0 -16.4 -5Z',lin([[0,'#c9c6bc'],[.3,'#ffffff'],[.65,'#ebe8e0'],[1,'#a6a398']],0,0,1,0))+E(0,-38,19,4.4,'#fbfaf6')+E(0,-37.6,16.4,3.3,rad([[0,'#7c4a2c'],[1,'#3a1c10']]))+P('M-18 -25H18L17.2 -16H-17.2Z',lin([[0,RED[2]],[.32,RED[0]],[.65,RED[1]],[1,RED[2]]],0,0,1,0))+S('M-6 -46C-14 -58 2 -66 -6 -82M7 -46C-1 -60 15 -68 6 -88',k?'#dfe8f0':'#b4bbc0',3,op(.4)+' '+soft(2)));
    return b;
  }
};
export function artSVG(theme,look){
  defs='';cache={};const k=look==='navy',c=PAPER[look],art=SCENES[theme](k);
  // Fade upward and toward the middle, so the artwork stays behind the logo.
  const veil=R(0,0,W,H,c,0,op(k?.2:.1))+R(120,0,520,H,lin([[0,c,0],[.24,c,.75],[.76,c,.75],[1,c,0]],0,0,1,0))+R(0,0,W,90,lin([[0,c,1],[.2,c,.75],[1,c,0]]));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs>${R(0,0,W,H,c)}${art}${veil}</svg>`;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const only=process.argv.slice(2),work=fs.mkdtempSync(path.join(os.tmpdir(),'email-art-'));
  for(const theme of Object.keys(SCENES).filter(t=>!only.length||only.includes(t)))await Promise.all(Object.keys(PAPER).map(async look=>{
    const name=`${theme}-${look}`,svg=path.join(work,name+'.svg');fs.writeFileSync(svg,artSVG(theme,look));
    await run(CHROME,['--headless=new','--disable-gpu','--hide-scrollbars','--force-device-scale-factor=2',`--user-data-dir=${path.join(work,name)}`,`--window-size=${W},${H}`,`--screenshot=${path.join(work,name+'.png')}`,'file://'+svg],{timeout:40000});
    await run('sips',['-s','format','jpeg','-s','formatOptions','80',path.join(work,name+'.png'),'--out',path.join(OUT,name+'.jpg')]);
    console.log(name);
  }));
  fs.rmSync(work,{recursive:true,force:true});
}
