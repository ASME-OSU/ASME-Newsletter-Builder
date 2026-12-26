// Draws the small seasonal backdrops for the newsletter header: pale silhouettes that stand on the issue bar,
// with one scarlet item in each. They should stay quieter than the logo.
// Usage: node scripts/build-email-art.mjs [theme ...]   (macOS with Google Chrome; set CHROME if it is elsewhere)
import {execFile} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
const run=promisify(execFile),W=760,H=72,OUT=fileURLToPath(new URL('../assets/email-art/',import.meta.url));
const CHROME=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
// h: the header color, which must match headerBg in newsletter-themes.js. far and near: the two pale tones. one: the scarlet item.
const TONES={light:{h:'#ffffff',far:'#eff1f3',near:'#dfe4e8',one:'#ba0c2f'},navy:{h:'#0f3460',far:'#163e6e',near:'#1f4b7e',one:'#d8304c'}};
export const SKY=Object.fromEntries(['halloween','fall','winter','finals','spring'].map(id=>[id,{light:TONES.light.h,navy:TONES.navy.h}]));

const P=(d,f)=>`<path d="${d}" fill="${f}"/>`;
const S=(d,c,w)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const R=(x,y,w,h,f,q=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}"/>`;
const at=(x,y,s,a,b)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${b}</g>`;

const pumpkin=(x,s,c,gap)=>at(x,H,s,0,`<ellipse cx="-11" cy="-12" rx="11" ry="12.5" fill="${c}"/><ellipse cx="11" cy="-12" rx="11" ry="12.5" fill="${c}"/><ellipse cx="0" cy="-12.6" rx="11" ry="13.6" fill="${c}"/>`+S('M-6.6 -23Q-10.4 -12 -6.6 -1.4M6.6 -23Q10.4 -12 6.6 -1.4',gap,1.1)+P('M-2.2 -25Q-1.8 -29.4 -5 -32.4L-1.6 -34Q2.4 -30.4 2.4 -25Z',c));
const bat=(x,y,s,a,c)=>at(x,y,s,a,P('M0 4C-2 1.6 -3.4 .6 -4.6 3C-6.4 0 -9 0 -10.6 3.4C-12 .4 -14.6 0 -18 2.4C-17.4 -3 -14 -7.4 -8 -8C-5.6 -7.6 -3.6 -5.6 -2.6 -3.4L-2.2 -6.4L-.8 -4.6H.8L2.2 -6.4L2.6 -3.4C3.6 -5.6 5.6 -7.6 8 -8C14 -7.4 17.4 -3 18 2.4C14.6 0 12 .4 10.6 3.4C9 0 6.4 0 4.6 3C3.4 .6 2 1.6 0 4Z',c));
// A buckeye leaf: five leaflets from one stem.
const buckeye=(x,y,s,a,c)=>at(x,y,s,a,[[-104,.72],[-54,.92],[0,1],[54,.92],[104,.72]].map(([t,k])=>at(0,0,k,t,P('M0 0C-2.4 -7 -6 -13 -4.4 -19C-3.4 -23 -1.4 -25 0 -28C1.4 -25 3.4 -23 4.4 -19C6 -13 2.4 -7 0 0Z',c))).join('')+S('M0 -1Q1 8 -2 15',c,1.5));
const fir=(x,h,c)=>{const w=h*.24,p=(k,y)=>`${(x+w*k).toFixed(1)} ${(H-h+h*y).toFixed(1)}`;
  return P(`M${p(0,0)}L${p(.5,.36)}L${p(.26,.35)}L${p(.76,.66)}L${p(.44,.65)}L${p(1,.94)}L${p(.12,.93)}V${H}H${(x-w*.12).toFixed(1)}L${p(-.12,.93)}L${p(-1,.94)}L${p(-.44,.65)}L${p(-.76,.66)}L${p(-.26,.35)}L${p(-.5,.36)}Z`,c);};
const cardinal=(x,y,s,c)=>at(x,y,s,0,P('M6 -31C9 -28 12 -25 14 -21L21 -17.4L14.4 -14.4C16 -8 14 2 6 8C1 12 -5 12 -9 10L-29 31L-34.6 27.4L-17 2C-14 -8 -8 -16 -2 -21C0 -25 2 -28 6 -31Z',c));
const book=(x,w,h,c,gap,a=0)=>`<g transform="rotate(${a} ${x+w} ${H})">`+R(x,H-h,w,h,c,1)+R(x,H-h+6,w,1.2,gap)+R(x,H-8,w,1.2,gap)+'</g>';
const flat=(x,y,w,h,c,gap)=>R(x,y,w,h,c,1)+R(x+7,y,1.2,h,gap);
const tulip=(x,h,s,a,c)=>at(x,H,s,a,S(`M0 0Q1.4 ${-h*.5} 0 ${-h}`,c,1.7)+P(`M0 0Q-9 -7 -9 ${-h*.62}Q-2 -11 0 0ZM0 0Q8 -5 8.4 ${-h*.5}Q2 -9 0 0Z`,c)+P(`M-6.4 ${-h-10}L-3 ${-h-7}L0 ${-h-12.4}L3 ${-h-7}L6.4 ${-h-10}Q8 ${-h+1.6} 0 ${-h+2}Q-8 ${-h+1.6} -6.4 ${-h-10}Z`,c));

const SCENES={
  halloween:t=>[[34,.8],[150,.6],[668,.62],[742,.86]].map(([x,s])=>pumpkin(x,s,t.far,t.h)).join('')+[[78,1.16],[694,1.05]].map(([x,s])=>pumpkin(x,s,t.near,t.h)).join('')+pumpkin(121,.8,t.one,t.h)+bat(186,24,.62,-8,t.near)+bat(222,38,.4,8,t.near)+bat(606,28,.5,10,t.near),
  fall:t=>[[24,60,.8,-70],[176,64,.7,76],[592,64,.72,-80],[738,58,.84,64]].map(v=>buckeye(...v,t.far)).join('')+[[70,62,1.02,48],[222,40,.5,-28],[660,62,1.04,-52],[560,34,.44,34]].map(v=>buckeye(...v,t.near)).join('')+buckeye(126,57,.86,-22,t.one),
  winter:t=>[[20,40],[96,52],[168,30],[602,34],[676,54],[744,42]].map(([x,h])=>fir(x,h,t.far)).join('')+[[56,60],[134,38],[640,44],[712,62]].map(([x,h])=>fir(x,h,t.near)).join('')+cardinal(135,31,.34,t.one)+[[206,26],[238,48],[186,50],[560,30],[574,54],[530,46]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${1.4+i%3*.5}" fill="${t.near}"/>`).join(''),
  finals:t=>[[34,13,46],[63,10,40],[87,12,52]].map(v=>book(...v,t.near,t.h)).join('')+book(48,14,54,t.far,t.h)+book(74,12,48,t.one,t.h)+book(100,14,44,t.far,t.h)+book(122,11,46,t.near,t.h,-12)
    +flat(622,60,92,12,t.near,t.h)+flat(632,49,78,11,t.far,t.h)+flat(627,38,80,11,t.near,t.h)+P('M568 48H590L588.4 68Q588 72 584 72H574Q570 72 569.6 68Z',t.near)+S('M590 53Q598 53 596.6 59T588.6 65',t.near,2.4),
  spring:t=>[[22,24,.9,-4],[66,30,1,3],[112,22,.86,-3],[158,20,.76,5],[612,20,.78,-5],[656,26,.92,3],[700,30,1,-3],[744,22,.9,4]].map(v=>tulip(...v,t.far)).join('')+[[44,32,1.08,2],[134,26,.9,2],[634,28,.94,-2],[722,32,1.08,3]].map(v=>tulip(...v,t.near)).join('')+tulip(90,28,1.02,-3,t.one)
};
export function artSVG(theme,look){
  const t=TONES[look];return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${R(0,0,W,H,t.h)}${SCENES[theme](t)}</svg>`;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const only=process.argv.slice(2),work=fs.mkdtempSync(path.join(os.tmpdir(),'email-art-'));
  for(const theme of Object.keys(SCENES).filter(t=>!only.length||only.includes(t)))await Promise.all(Object.keys(TONES).map(async look=>{
    const name=`${theme}-${look}`,svg=path.join(work,name+'.svg');fs.writeFileSync(svg,artSVG(theme,look));
    await run(CHROME,['--headless=new','--disable-gpu','--hide-scrollbars','--force-device-scale-factor=2',`--user-data-dir=${path.join(work,name)}`,`--window-size=${W},${H}`,`--screenshot=${path.join(work,name+'.png')}`,'file://'+svg],{timeout:40000});
    await run('sips',['-s','format','jpeg','-s','formatOptions','92',path.join(work,name+'.png'),'--out',path.join(OUT,name+'.jpg')]);
    console.log(name);
  }));
  fs.rmSync(work,{recursive:true,force:true});
}
