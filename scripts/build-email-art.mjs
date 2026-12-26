// Draws the newsletter header artwork: one SVG and PNG per theme and appearance.
// Usage: node scripts/build-email-art.mjs   (needs Google Chrome; set CHROME to its path if it is elsewhere)
import {execFile} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
// Before publishing, reduce the PNGs to 64 colors (for example with pngquant) to keep them near 20 KB.
const run=promisify(execFile),W=760,H=110,OUT=fileURLToPath(new URL('../assets/email-art/',import.meta.url));
const CHROME=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// h must match the theme's headerBg in newsletter-themes.js. l = line, a and b = accents.
export const PALETTES={
  engineering:{light:{h:'#ffffff',l:'#5b6670',a:'#ba0c2f',b:'#c9d0d6'},navy:{h:'#0f3460',l:'#a8c4e0',a:'#ff9aae',b:'#2f5a8c'}},
  halloween:{light:{h:'#fff8ee',l:'#3b1f52',a:'#e8731a',b:'#f6b73c'},navy:{h:'#261238',l:'#cdb4e6',a:'#ff9440',b:'#ffd166'}},
  fall:{light:{h:'#fdf7ee',l:'#6b3a1e',a:'#c8551b',b:'#e0a22e'},navy:{h:'#33200f',nut:'#8a5230',l:'#e6c4a0',a:'#f08a4b',b:'#f2c14e'}},
  winter:{light:{h:'#f2f8fc',l:'#1d4e7a',a:'#ba0c2f',b:'#a9cde6'},navy:{h:'#0d2c47',l:'#cfe6f7',a:'#ff8ca0',b:'#4f86b0'}},
  finals:{light:{h:'#f8f6f1',l:'#2f3b4a',a:'#ba0c2f',b:'#e5b04a'},navy:{h:'#212a34',l:'#c9d3de',a:'#ff8ca0',b:'#f2c25e'}},
  spring:{light:{h:'#f6fbf3',l:'#2f6b3f',a:'#d6578a',b:'#f0b63a'},navy:{h:'#153523',l:'#b5e0bf',a:'#ff9cc2',b:'#ffd166'}}
};
const n=v=>Math.round(v*10)/10;
function kit(C){
  const attr=(f,s,w)=>`fill="${f||'none'}" stroke="${s===undefined?C.l:s||'none'}" stroke-width="${w||2}"`;
  const p=(d,f,s,w)=>`<path d="${d}" ${attr(f,s,w)}/>`;
  const c=(x,y,r,f,s,w)=>`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" ${attr(f,s,w)}/>`;
  const e=(x,y,rx,ry,f,s,w)=>`<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" ${attr(f,s,w)}/>`;
  const r=(x,y,w,h,q,f,s,sw)=>`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${q||0}" ${attr(f,s,sw)}/>`;
  const at=(x,y,s,a,body)=>`<g transform="translate(${n(x)} ${n(y)}) rotate(${a||0}) scale(${s||1})">${body}</g>`;
  return {p,c,e,r,at};
}
const SCENES={
  engineering(C){
    const {p,c,r,at}=kit(C);
    function gear(x,y,R,teeth,turn,s){
      let d='';const step=2*Math.PI/teeth,ri=R-7;
      for(let i=0;i<teeth;i++)[[-.30,ri],[-.18,R],[.18,R],[.30,ri]].forEach(([o,rad],k)=>{const t=turn+(i+o)*step;d+=(i||k?'L':'M')+n(x+rad*Math.cos(t))+' '+n(y+rad*Math.sin(t));});
      let out=p(d+'Z',C.h,s);
      out+=c(x,y,R*.52,'none',s)+c(x,y,R*.16,C.h,s);
      for(let i=0;i<5;i++){const t=turn+i*2*Math.PI/5;out+=p(`M${n(x+R*.16*Math.cos(t))} ${n(y+R*.16*Math.sin(t))}L${n(x+R*.52*Math.cos(t))} ${n(y+R*.52*Math.sin(t))}`,'none',s);}
      return out;
    }
    // Truss bridge
    let truss='';const x0=232,x1=528,top=58,deck=90,bays=8,w=(x1-x0)/bays;
    for(let i=0;i<=bays;i++){const x=x0+i*w;if(i&&i<bays)truss+=p(`M${x} ${top}V${deck}`,'none',undefined,1.6);if(i<bays)truss+=p(i<bays/2?`M${x} ${deck}L${x+w} ${top}`:`M${x} ${top}L${x+w} ${deck}`,'none',undefined,1.6);}
    truss=truss.replace(/M528 58L528 90/,'')+p(`M${x0} ${deck}L${x0+w} ${top}H${x1-w}L${x1} ${deck}`,'none')+p(`M${x0-26} ${deck}H${x1+26}`,'none',undefined,3)+p(`M${x0+4} ${deck}V110M${x1-4} ${deck}V110`,'none',undefined,3);
    [0,1,2].forEach(i=>{truss+=p(`M${x0+22+i*100} 104q8 -6 16 0t16 0t16 0t16 0`,'none',C.b,2);});
    // Dimension line over the bridge
    const dim=p(`M${x0+w} 40V50M${x1-w} 40V50M${x0+w} 45H366M394 45H${x1-w}M${x0+w} 45l8 -3.5M${x0+w} 45l8 3.5M${x1-w} 45l-8 -3.5M${x1-w} 45l-8 3.5`,'none',C.a,1.6)+p('M376 38V52H385','none',C.a,2);
    // Robot arm
    const arm=r(574,98,48,12,2,C.h)+p('M586 98V88H610V98',C.h)+p('M593 84L575 52L583 47L603 80Z',C.h)+p('M578 45L612 27L616 35L582 53Z',C.h)+c(598,84,9,C.h)+c(598,84,3,C.a,'')+c(579,49,8,C.h)+c(579,49,3,C.a,'')+c(615,31,6,C.h)+p('M615 37V44M607 52V44H623V52','none')+r(609,53,12,12,1,C.b);
    // Wind turbines
    const turbine=(x,y,s,a)=>p(`M${x-2*s} ${y}L${x-4*s} 110H${x+4*s}L${x+2*s} ${y}`,C.h)+[0,120,240].map(t=>at(x,y,s,a+t,p('M0 0C5 -6 5 -16 0 -34C-3 -20 -3 -8 0 0Z',C.h))).join('')+c(x,y,3.4*s,C.a,'');
    // Each gear is turned so its gap meets the previous gear's tooth.
    const facing=(x1,y1,x2,y2)=>Math.atan2(y2-y1,x2-x1),one=facing(74,80,130,49),two=one+Math.PI-Math.PI/8,contact=facing(130,49,160,76);
    const three=contact+Math.PI-Math.PI/7+(two-contact)*8/7;
    return gear(74,80,46,14,one)+gear(130,49,24,8,two,C.a)+gear(160,76,22,7,three)+truss+dim+arm+turbine(676,44,1,12)+turbine(724,66,.72,50);
  },
  halloween(C){
    const {p,c,e,r,at}=kit(C);
    const bat=(x,y,s,a)=>at(x,y,s,a,p('M0 3C-3 -1 -4 -3 -4 -7L-1.5 -4H1.5L4 -7C4 -3 3 -1 0 3ZM-3 -2C-9 -9 -17 -9 -23 -5C-18 -4 -17 0 -17 3C-14 0 -10 0 -8 4C-6 1 -3 1 0 5C3 1 6 1 8 4C10 0 14 0 17 3C17 0 18 -4 23 -5C17 -9 9 -9 3 -2Z',C.l,''));
    const pumpkin=(x,s,face)=>at(x,110,s,0,p('M-2 -39C-3 -46 1 -49 6 -50L9 -46C5 -45 4 -43 4 -39',C.h)+e(-17,-20,14,18,C.h,C.a)+e(17,-20,14,18,C.h,C.a)+e(0,-20,14,20,C.h,C.a)+p('M9 -41C15 -48 22 -44 21 -39','none')+(face?p('M-15 -26L-9 -32L-4 -25ZM4 -25L9 -32L15 -26Z',C.b,C.a,1.5)+p('M-18 -15L-11 -12L-8 -15L-3 -10L2 -14L7 -10L11 -13L18 -15C14 -4 6 -3 0 -3S-14 -4 -18 -15Z',C.b,C.a,1.5):''));
    const stone=(x,w,h,t)=>p(`M${x} 110V${110-h+w/2}A${w/2} ${w/2} 0 0 1 ${x+w} ${110-h+w/2}V110`,C.h)+(t?p(`M${x+8} ${110-h+18}H${x+w-8}M${x+8} ${110-h+25}H${x+w-8}M${x+8} ${110-h+32}H${x+w-14}`,'none',undefined,1.6):p(`M${x+8} ${110-h+18}H${x+w-8}M${x+8} ${110-h+25}H${x+w-12}`,'none',undefined,1.6));
    const grass=x=>p(`M${x} 110l-3 -8M${x+3} 110l0 -10M${x+6} 110l4 -7`,'none',undefined,1.6);
    // Bare tree
    const tree=p('M52 110C58 92 57 78 54 66C46 60 36 56 24 57M54 68C52 52 44 40 32 32M46 48C40 48 34 46 28 47M58 74C62 58 60 40 66 22M62 48C70 42 76 34 80 24M61 58C72 56 84 52 94 42M80 53C86 54 92 56 98 56M66 110C63 92 64 82 66 70C74 64 82 66 92 70','none',undefined,2.4)+p('M44 110C50 108 52 104 52 100M74 110C68 108 66 104 65 100','none');
    // Haunted house
    const lit=(x,y,w,h)=>p(`M${x} ${y+h}V${y+w/2}A${w/2} ${w/2} 0 0 1 ${x+w} ${y+w/2}V${y+h}Z`,C.b,undefined,1.6)+p(`M${x+w/2} ${y}V${y+h}`,'none',undefined,1.3);
    const house=p('M534 110V62H606V110',C.h)+p('M526 64L548 40H592L614 64Z',C.h)+p('M594 110V44H634V110',C.h)+p('M588 46L614 8L640 46Z',C.h)+p('M614 8V1M614 2L622 4L614 6',C.a,C.a,1.4)+r(555,28,9,12,0,C.h)+lit(544,74,13,18)+lit(607,56,14,20)+lit(607,86,14,24)+p('M568 110V84A9 9 0 0 1 586 84V110',C.h)+c(582,96,1.3,C.l,'')+p('M548 52H560M572 56H586M600 38H608','none',undefined,1.3);
    const fence=[...Array(6)].map((_,i)=>p(`M${656+i*17} 110V84l4 -6l4 6V110`,C.h,undefined,1.8)).join('')+p('M650 92H756M650 102H756','none',undefined,1.8);
    const moon=c(452,34,24,C.b,'')+c(446,28,3.5,'none',C.h,1.5)+c(460,42,4.5,'none',C.h,1.5)+c(462,25,2,'none',C.h,1.5);
    return moon+tree+bat(140,28,1,-8)+bat(214,48,.7,10)+bat(436,50,.62,-6)+bat(500,20,.85,8)+bat(696,32,.9,-10)+stone(118,34,50,1)+stone(166,30,38,0)+grass(108)+grass(200)+pumpkin(262,1.15,1)+pumpkin(318,.78,0)+grass(352)+stone(384,32,44,0)+pumpkin(446,.9,1)+grass(490)+house+fence+pumpkin(712,.7,0);
  },
  fall(C){
    const {p,c,e,at}=kit(C);
    const maple=(x,y,s,a,f)=>at(x,y,s,a,p('M0 14V4M0 4C-4 6 -8 6 -11 4L-9 1L-15 -4L-12 -5L-13 -10L-7 -8L-6 -10L-3 -6L-4 -14L-2 -13L0 -18L2 -13L4 -14L3 -6L6 -10L7 -8L13 -10L12 -5L15 -4L9 1L11 4C8 6 4 6 0 4Z',f,undefined,1.6));
    const oval=(x,y,s,a,f)=>at(x,y,s,a,p('M0 12C-8 6 -8 -6 0 -14C8 -6 8 6 0 12ZM0 17V-8M0 6L-4 2M0 6L4 2M0 0L-4 -4M0 0L4 -4',f,undefined,1.5));
    const round=(x,y,rr,f)=>p(`M${x} 110V${y+rr*.2}M${x} ${y+rr*.75}L${x-rr*.42} ${y+rr*.3}M${x} ${y+rr*.55}L${x+rr*.45} ${y+rr*.1}`,'none',undefined,2.6)&&(c(x,y,rr,f)+p(`M${x} 110V${y-rr*.1}M${x} ${y+rr*.72}L${x-rr*.42} ${y+rr*.25}M${x} ${y+rr*.45}L${x+rr*.42} ${y}`,'none',undefined,2.2));
    const pine=(x,h,w)=>p(`M${x} 110V${110-h*.2}`,'none',undefined,2.6)+p(`M${x} ${110-h}L${x+w*.6} ${110-h*.6}H${x+w*.34}L${x+w} ${110-h*.18}H${x-w}L${x-w*.34} ${110-h*.6}H${x-w*.6}Z`,C.h);
    const hills=p('M0 92C70 74 130 78 200 90S330 100 400 88S560 72 640 86S730 92 760 84','none',C.b,2);
    // Buckeyes on the ground
    const buckeye=(x,y,s)=>at(x,y,s,0,c(0,-11,11,C.nut||C.l,'')+p('M-7 -17A9 7 0 0 1 7 -17A9 6 0 0 1 -7 -17Z',C.b,'')+c(-1,-17,1.4,C.h,''));
    const bench=p('M352 88H414M352 80H414M350 97H416M358 97V110M408 97V110M356 97V78M410 97V78',C.h)+maple(398,92,.55,30,C.a);
    const lamp=p('M446 110V46M440 110H452M440 46H452L455 30H437ZM441 30L446 23L451 30',C.h)+c(446,38,3.5,C.b,'');
    const wind=(x,y,w)=>p(`M${x} ${y}H${x+w}C${x+w+13} ${y} ${x+w+11} ${y-14} ${x+w+2} ${y-11}`,'none',C.b,1.8);
    return hills+pine(28,64,17)+round(80,48,30,C.a)+round(138,64,22,C.b)+wind(176,34,40)+wind(196,46,20)+maple(268,34,.95,-24,C.a)+oval(310,58,.8,48,C.b)+maple(222,76,.7,38,C.b)+bench+lamp+buckeye(286,110,1)+buckeye(309,110,.8)+oval(334,24,.75,-40,C.a)+maple(500,30,.9,22,C.b)+oval(534,58,.85,-28,C.a)+wind(462,64,30)+round(604,56,26,C.b)+round(662,40,32,C.a)+pine(722,74,20)+maple(566,103,.55,80,C.a)+maple(192,104,.5,-70,C.a)+maple(486,103,.5,60,C.b);
  },
  winter(C){
    const {p,c,at,r}=kit(C);
    const flake=(x,y,s,col)=>at(x,y,s,0,[0,60,120].map(a=>at(0,0,1,a,p('M0 -11V11M-3.5 -8.5L0 -5L3.5 -8.5M-3.5 8.5L0 5L3.5 8.5','none',col,1.6))).join(''));
    const pine=(x,h,w)=>p(`M${x-3} 110V${110-h*.16}H${x+3}V110`,C.h)+p(`M${x} ${110-h}L${x+w*.55} ${110-h*.66}H${x+w*.3}L${x+w*.8} ${110-h*.4}H${x+w*.45}L${x+w} ${110-h*.14}H${x-w}L${x-w*.45} ${110-h*.4}H${x-w*.8}L${x-w*.3} ${110-h*.66}H${x-w*.55}Z`,C.h)+p(`M${x-w*.3} ${110-h*.66}q${w*.15} 6 ${w*.3} 0t${w*.3} 0M${x-w*.45} ${110-h*.4}q${w*.22} 7 ${w*.45} 0t${w*.45} 0`,'none',C.b,2);
    const snow=p('M0 98C60 86 110 88 170 98S290 108 360 98S500 86 580 96S710 104 760 92V110H0Z',C.h,C.b,2);
    // Snowman with a scarlet scarf and a hard hat
    const man=c(300,90,20,C.h)+c(300,59,14,C.h)+c(295,57,1.6,C.l,'')+c(305,57,1.6,C.l,'')+p('M300 61L311 64L300 65Z',C.b,undefined,1.2)+p('M294 67q6 4 11 0','none',undefined,1.5)+p('M284 49H316M288 49A12 13 0 0 1 312 49M297 37V44H303V37',C.b)+p('M287 71C295 76 305 76 313 71L314 76C305 81 295 81 286 76Z',C.a,C.a,1.4)+p('M308 77L313 94L306 95L303 79Z',C.a,C.a,1.4)+c(300,88,1.7,C.l,'')+c(300,97,1.7,C.l,'')+p('M282 82L262 70M268 74L266 65M318 82L338 72M331 75L335 66','none');
    const cabin=r(476,66,72,44,0,C.h)+p('M468 68L512 34L556 68L550 72L512 43L474 72Z',C.h)+p('M532 49V34H542V57',C.h)+p('M537 28C531 22 543 18 537 11C533 6 540 3 539 0','none',C.b,2)+r(485,78,17,15,1,C.b)+p('M493.5 78V93M485 85.5H502','none',undefined,1.4)+p('M516 110V79H534V110',C.h)+c(530,96,1.4,C.l,'')+c(525,86,4,'none',C.a,2);
    const sled=p('M386 104H438C446 104 447 95 441 94M392 104V95M426 104V95M384 95H432','none',C.a,2.2);
    return snow+pine(38,84,24)+pine(88,62,18)+pine(136,92,26)+man+pine(212,54,15)+cabin+sled+pine(604,72,20)+pine(652,96,27)+pine(716,66,19)+flake(180,24,.95,C.l)+flake(246,40,.65,C.b)+flake(364,30,1.05,C.l)+flake(420,60,.7,C.b)+flake(446,20,.6,C.l)+flake(590,22,.75,C.l)+flake(88,24,.65,C.b)+flake(696,20,.7,C.b)+flake(744,34,.6,C.l);
  },
  finals(C){
    const {p,c,e,r,at}=kit(C);
    const book=(x,y,w,h,f)=>r(x,y,w,h,2,f)+p(`M${x+9} ${y}V${y+h}M${x+w-12} ${y}V${y+h}`,'none',undefined,1.5);
    const stack=book(24,96,96,14,C.h)+book(32,81,84,15,C.b)+book(26,68,88,13,C.h)+book(38,54,70,14,C.a);
    const apple=p('M73 53C62 56 56 46 59 38C62 31 69 33 73 35C77 33 84 31 87 38C90 46 84 56 73 53ZM73 35C73 30 75 27 79 26',C.h);
    const lamp=p('M146 110A20 9 0 0 1 186 110Z',C.h)+p('M166 101L148 66L182 40','none',undefined,2.6)+c(148,66,3.5,C.h)+c(182,40,3.5,C.h)+p('M178 32L196 48C206 44 210 34 204 24C196 18 184 22 178 32Z',C.a)+p('M203 53L214 64M211 42L226 48M196 57L198 72','none',C.b,2);
    const laptop=r(248,52,92,50,4,C.h)+p('M236 110L246 102H342L352 110Z',C.h)+p('M258 92V60M258 92H330','none',undefined,1.5)+p('M260 90C276 88 282 64 294 64S312 88 328 90','none',C.a,2.2)+p('M294 64V92','none',C.b,1.6);
    const mug=p('M378 72H418V100C418 106 414 110 408 110H388C382 110 378 106 378 100Z',C.h)+p('M418 79C432 77 432 98 418 97','none')+p('M378 84H418V94H378Z',C.b)+p('M390 64C385 57 395 53 390 45M404 64C399 57 409 53 404 45','none',C.a,2);
    const calc=r(452,50,44,60,5,C.h)+r(459,57,30,12,1.5,C.b)+[0,1,2].map(i=>[0,1,2].map(j=>r(459+i*11,75+j*10.5,8,6.5,1.2,i===2&&j===2?C.a:C.h,undefined,1.5)).join('')).join('');
    const paper=at(560,110,1,0,p('M-34 0V-62H18L32 -48V0Z',C.h)+p('M18 -62V-48H32','none')+p('M-25 -48H-2M-25 -37H20M-25 -27H22M-25 -18H8','none',undefined,1.6)+c(18,-14,8,'none',C.a,2)+p('M14 -14L17 -10L23 -18','none',C.a,2));
    const pencil=at(618,106,1,-62,p('M0 -5H56V5H0L-13 0Z',C.b)+p('M0 -5V5M46 -5V5M50 -5V5','none',undefined,1.5)+p('M-13 0L-8 -2V2Z',C.l,''));
    const clock=p('M690 104L682 110M722 104L730 110','none',undefined,3)+c(706,76,30,C.h)+c(706,76,24,'none',C.b,1.6)+p('M706 76V59M706 76L718 83','none',undefined,2.6)+c(706,76,2.6,C.a,'')+p('M680 54A12 12 0 0 1 696 42ZM732 54A12 12 0 0 0 716 42Z',C.a)+p('M706 46V40M700 40H712','none');
    const idea=(x,y,s)=>at(x,y,s,0,p('M0 -8V8M-7 -4L7 4M-7 4L7 -4','none',C.b,2));
    return stack+apple+lamp+laptop+mug+calc+paper+pencil+clock+idea(232,34,.7)+idea(362,34,.8)+idea(436,32,.7)+idea(522,30,.8)+idea(652,40,.8);
  },
  spring(C){
    const {p,c,e,at,r}=kit(C);
    const tulip=(x,h,s,f)=>p(`M${x} 110C${x-2} ${110-h*.4} ${x+2} ${110-h*.6} ${x} ${110-h}`,'none')+p(`M${x} 109C${x-12} ${108-h*.12} ${x-13} ${108-h*.36} ${x-11} ${106-h*.46}C${x-4} ${108-h*.32} ${x-1} ${108-h*.12} ${x} 109ZM${x} 109C${x+11} ${108-h*.1} ${x+12} ${108-h*.28} ${x+10} ${106-h*.36}C${x+4} ${108-h*.24} ${x+1} ${108-h*.1} ${x} 109Z`,C.h)+at(x,110-h,s,0,p('M-10 -16L-5 -11L0 -19L5 -11L10 -16C13 -4 8 3 0 3S-13 -4 -10 -16Z',f));
    const daisy=(x,h,s)=>p(`M${x} 110C${x+3} ${110-h*.5} ${x-2} ${110-h*.7} ${x} ${110-h}`,'none')+at(x,110-h,s,0,[0,45,90,135,180,225,270,315].map(a=>at(0,0,1,a,e(0,-9,3.6,6.5,C.h,undefined,1.6))).join('')+c(0,0,4.6,C.b));
    const grass=x=>p(`M${x} 110q-1 -8 -6 -12M${x+3} 110q0 -9 2 -15M${x+6} 110q1 -7 7 -10`,'none',undefined,1.8);
    const butterfly=(x,y,s,a,f)=>at(x,y,s,a,p('M0 0C-6 -15 -20 -15 -18 -4C-17 3 -7 3 0 0C-9 4 -13 12 -7 14C-3 15 0 7 0 0C0 7 3 15 7 14C13 12 9 4 0 0C7 3 17 3 18 -4C20 -15 6 -15 0 0Z',f,undefined,1.6)+p('M0 8V-4M0 -4C-1 -9 -4 -11 -6 -12M0 -4C1 -9 4 -11 6 -12','none',undefined,1.6));
    const hills=p('M150 110C210 78 280 74 350 92C420 70 520 66 610 110',C.h,C.b,2);
    const sun=c(390,62,20,C.b,'')+[...Array(7)].map((_,i)=>{const t=Math.PI*(1+i/6);return p(`M${n(390+27*Math.cos(t))} ${n(62+27*Math.sin(t))}L${n(390+36*Math.cos(t))} ${n(62+36*Math.sin(t))}`,'none',C.b,2.4);}).join('');
    const cloud=(x,y,s)=>at(x,y,s,0,p('M-24 8C-34 8 -34 -5 -23 -5C-21 -16 -5 -18 0 -9C7 -15 20 -10 18 -1C28 -1 28 8 19 8Z',C.h));
    // Bicycle
    const wheel=x=>c(x,92,17,C.h)+[0,60,120].map(a=>at(x,92,1,a,p('M0 -17V17','none',undefined,1))).join('')+c(x,92,2.5,C.l,'');
    const bike=wheel(462)+wheel(522)+p('M462 92L479 65H510L490 92ZM490 92L476 58M522 92L507 56','none',C.a,2.6)+p('M469 57H484M507 56L516 53M507 56L500 52','none',undefined,2.8)+c(490,92,4.5,C.h)+p('M511 60H530L527 73H514Z',C.h,undefined,1.6)+c(516,57,3.6,C.a,'')+c(523,55,3.6,C.b,'')+c(528,58,3,C.a,'');
    // Blossom branch
    const bloom=(x,y,s)=>at(x,y,s,0,[0,72,144,216,288].map(a=>at(0,0,1,a,c(0,-6,4.4,C.h,C.a,1.7))).join('')+c(0,0,2.6,C.b,''));
    const tree=p('M668 110C674 90 672 76 666 62M672 84C682 72 692 64 706 60M667 64C658 54 646 50 634 50M668 66C672 50 680 38 692 28M684 71C696 72 708 76 720 84','none',undefined,3)+[[634,48,1],[650,36,.95],[664,52,.8],[674,34,1.05],[694,24,1],[706,42,.9],[712,60,1.05],[690,54,.8],[724,84,.9],[736,68,.8],[652,62,.75]].map(b=>bloom(...b)).join('');
    return sun+hills+cloud(228,34,.9)+cloud(560,30,1)+tulip(28,56,1,C.a)+tulip(56,74,1.1,C.b)+daisy(86,48,1)+tulip(114,64,1,C.a)+daisy(142,70,1.05)+tulip(168,46,.95,C.b)+grass(42)+grass(98)+grass(184)+butterfly(196,66,.85,18,C.a)+butterfly(318,42,.8,-16,C.b)+grass(262)+tulip(290,38,.8,C.a)+daisy(312,32,.8)+grass(336)+grass(420)+bike+grass(560)+daisy(586,42,.9)+tulip(610,54,.95,C.a)+tree+grass(700)+tulip(742,40,.85,C.b);
  }
};
export function artSVG(theme,look){
  const C=PALETTES[theme][look];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" stroke-linecap="round" stroke-linejoin="round"><rect width="${W}" height="${H}" fill="${C.h}"/>${SCENES[theme](C)}</svg>\n`;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  for(const theme of Object.keys(PALETTES))await Promise.all(Object.keys(PALETTES[theme]).map(async look=>{
    const name=`${theme}-${look}`,svg=path.join(OUT,name+'.svg'),profile=fs.mkdtempSync(path.join(os.tmpdir(),'email-art-'));
    fs.writeFileSync(svg,artSVG(theme,look));
    await run(CHROME,['--headless=new','--disable-gpu','--hide-scrollbars','--force-device-scale-factor=2',`--user-data-dir=${profile}`,`--window-size=${W},${H}`,`--screenshot=${path.join(OUT,name+'.png')}`,'file://'+svg],{timeout:40000});
    fs.rmSync(profile,{recursive:true,force:true});console.log(name);
  }));
}
