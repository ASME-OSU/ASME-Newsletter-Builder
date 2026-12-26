// Draws the seasonal artwork for the newsletter header, in the style of a soft watercolor print: a few see-through
// layers in muted colors, with no outlines or shine. Each theme has two transparent pieces. One hangs from the top right
// corner and one grows from the bottom left, so the header is balanced around the logo at any width.
// Usage: node scripts/build-email-art.mjs [theme ...]   (macOS with Google Chrome; set CHROME if it is elsewhere)
import {execFile} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
const run=promisify(execFile),W=320,H=170,OUT=fileURLToPath(new URL('../assets/email-art/',import.meta.url));
const CHROME=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const n=v=>Math.round(v*100)/100;
const P=(d,f,a=1)=>`<path d="${d}" fill="${f}" opacity="${a}"/>`;
const S=(d,c,w,a=1)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${a}"/>`;
const C=(x,y,r,f,a=1)=>`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}" opacity="${a}"/>`;
const at=(x,y,s,a,b,o=1)=>`<g transform="translate(${n(x)} ${n(y)}) rotate(${n(a)}) scale(${s})" opacity="${o}">${b}</g>`;
const all=(list,f)=>list.map(v=>f(...v)).join('');
// A point and heading along a cubic curve, and a branch that tapers along one.
const along=([x0,y0,x1,y1,x2,y2,x3,y3],t)=>{const u=1-t,dx=3*u*u*(x1-x0)+6*u*t*(x2-x1)+3*t*t*(x3-x2),dy=3*u*u*(y1-y0)+6*u*t*(y2-y1)+3*t*t*(y3-y2);return{x:u*u*u*x0+3*u*u*t*x1+3*u*t*t*x2+t*t*t*x3,y:u*u*u*y0+3*u*u*t*y1+3*u*t*t*y2+t*t*t*y3,a:Math.atan2(dx,-dy)*57.2958};};
function branch(c,w0,w1,ink,o=1){const L=[],Q=[];for(let i=0;i<=20;i++){const p=along(c,i/20),w=(w0+(w1-w0)*i/20)/2,a=p.a/57.2958;L.push([p.x-Math.cos(a)*w,p.y-Math.sin(a)*w]);Q.unshift([p.x+Math.cos(a)*w,p.y+Math.sin(a)*w]);}return P('M'+L.concat(Q).map(p=>p.map(n).join(' ')).join('L')+'Z',ink,o);}

/* Buckeye leaf: five see-through leaflets, darker where they overlap, each with one pale rib. */
const leaflet=(l,w,c)=>P(`M0 0C${n(-w*.35)} ${n(-l*.25)} ${n(-w*1.15)} ${n(-l*.48)} ${-w} ${n(-l*.68)}C${n(-w*.8)} ${n(-l*.85)} ${n(-w*.2)} ${n(-l*.91)} 0 ${-l}C${n(w*.2)} ${n(-l*.91)} ${n(w*.8)} ${n(-l*.85)} ${w} ${n(-l*.68)}C${n(w*1.15)} ${n(-l*.48)} ${n(w*.35)} ${n(-l*.25)} 0 0Z`,c,.82)+S(`M0 ${n(-l*.08)}V${n(-l*.86)}`,'#fff',.6,.45);
const leaf=(x,y,s,a,c,o=1)=>at(x,y,s,a,S('M0 0Q2 11 -3 22',c,1.2)+all([[-112,21,6],[112,21,6],[-57,29,7.6],[57,29,7.6],[0,34,8.6]],(t,l,w)=>at(0,0,1,t,leaflet(l,w,c))),o);
/* Pine: soft needles along a stem, shorter toward the tip. */
function pine(c,len,ink,o=1){let d='';for(let i=1;i<=24;i++){const t=i/24,p=along(c,t),l=len*(1-.5*t)*(1+.16*Math.sin(i*2.7));for(const q of [-1,1]){const a=(p.a+q*(40-14*t+7*Math.sin(i*1.9+q)))/57.2958;d+=`M${n(p.x)} ${n(p.y)}Q${n(p.x+Math.sin(a)*l*.5+q*l*.1)} ${n(p.y-Math.cos(a)*l*.5)} ${n(p.x+Math.sin(a)*l)} ${n(p.y-Math.cos(a)*l)}`;}}return `<g opacity="${o}">${S(d,ink,1.25)+branch(c,2,.8,ink)}</g>`;}
/* Blossom: five see-through petals and a small center. */
const PETAL='M0 0C-6 -3 -8 -9 -4.6 -12.6C-3 -14.2 -1 -13.6 0 -12.2C1 -13.6 3 -14.2 4.6 -12.6C8 -9 6 -3 0 0Z';
const blossom=(x,y,s,a,k,o=1)=>at(x,y,s,a,[0,72,144,216,288].map(t=>at(0,0,1,t,P(PETAL,k.petal,.72))).join('')+C(0,0,2.1,k.heart,.85),o);
const bud=(x,y,s,a,k)=>at(x,y,s,a,P('M0 0C-4.4 -3 -4 -9 0 -12C4 -9 4.4 -3 0 0Z',k.heart,.7));
/* Pumpkin: a quiet shape in two close tones, with pale gaps for the ribs. */
const pumpkin=(x,y,s,c,stem,o=1)=>at(x,y,s,0,P('M-4 -33C-2 -39 -2 -43 -7 -47L-3 -50C3 -46 4 -40 5 -33Z',stem)+P('M-13 -35C-34 -37 -38 -1 -14 0C-22 -9 -22 -27 -13 -35ZM13 -35C34 -37 38 -1 14 0C22 -9 22 -27 13 -35Z',c,.72)+P('M-11.6 -35.4C-20.4 -27 -20.4 -9 -12.6 0H-6.4C-11.6 -10 -11.6 -26 -5.4 -35.6ZM11.6 -35.4C20.4 -27 20.4 -9 12.6 0H6.4C11.6 -10 11.6 -26 5.4 -35.6Z',c,.86)+P('M0 -35C-4 -35.6 -4 -35 -4.4 -34.4C-9.6 -25 -9.6 -10 -5 0H5C9.6 -10 9.6 -25 4.4 -34.4C4 -35 4 -35.6 0 -35Z',c),o);
const BAT='M0 4C-2 1.6 -3.4 .6 -4.6 3C-6.4 0 -9 0 -10.6 3.4C-12 .4 -14.6 0 -18 2.4C-17.4 -3 -14 -7.4 -8 -8C-5.6 -7.6 -3.6 -5.6 -2.6 -3.4L-2.2 -6.4L-.8 -4.6H.8L2.2 -6.4L2.6 -3.4C3.6 -5.6 5.6 -7.6 8 -8C14 -7.4 17.4 -3 18 2.4C14.6 0 12 .4 10.6 3.4C9 0 6.4 0 4.6 3C3.4 .6 2 1.6 0 4Z';
/* Book lying flat (page edge showing) or standing. */
const book=(x,y,w,h,c,pg)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.6" fill="${c}"/><rect x="${x+12}" y="${y+2.4}" width="${w-12}" height="${h-4.8}" fill="${pg}"/>`;
const spine=(x,w,h,c,a=0)=>`<g transform="rotate(${a} ${x+w} ${H})"><rect x="${x}" y="${H-h}" width="${w}" height="${h}" rx="1.4" fill="${c}"/><rect x="${x}" y="${H-h+10}" width="${w}" height="2" fill="#fff" opacity=".45"/></g>`;

const TOP={
  halloween(k){const c=[326,30,270,20,220,46,128,30];
    return C(246,50,33,k.moon,.9)+branch(c,8,1.2,k.ink)+all([[.2,-52,34],[.36,48,34],[.52,-46,26],[.66,40,28],[.82,-34,18]],(t,a,l)=>{const p=along(c,t),q=(p.a+a)/57.2958,r=p.a/57.2958,s=Math.sin,z=Math.cos;return branch([p.x,p.y,p.x+s(q)*l*.4,p.y-z(q)*l*.4,p.x+s(q)*l*.6,p.y-z(q)*l*.6,p.x+(s(q)+s(r)*.5)*l*.8,p.y-(z(q)+z(r)*.5)*l*.8],2.4,.7,k.ink);})+at(166,66,.62,-12,P(BAT,k.ink,.8))+at(136,52,.38,14,P(BAT,k.ink,.6));},
  fall:k=>leaf(224,30,1.25,196,k.pale)+leaf(300,84,1.5,205,k.pale)+branch([326,4,280,12,240,8,150,14],3.4,1,k.ink)+leaf(292,26,1.6,190,k.a)+leaf(238,12,1.3,216,k.b)+leaf(184,12,.95,176,k.c)+leaf(308,66,1.05,232,k.b),
  winter:k=>pine([326,40,270,60,230,60,180,82],26,k.pale)+pine([326,-4,270,20,210,16,128,30],24,k.a)+pine([326,6,300,40,284,66,262,96],24,k.b)+all([[286,20,4.6],[277,27,4],[290,31,3.8],[226,20,3.4]],(x,y,r)=>C(x,y,r,k.berry)),
  spring(k){return all([[262,58,1.5,20],[206,36,1.2,50],[304,96,1.4,0]],(x,y,s,a)=>blossom(x,y,s,a,k,.4))+branch([326,2,276,26,220,8,136,34],4.6,1,k.ink)+branch([288,14,276,40,278,56,264,84],2.2,.8,k.ink)+all([[300,16,1.4,10],[270,22,1.15,40],[238,14,1.25,64],[204,20,.95,20],[280,50,1.1,30],[312,44,1.1,52]],(x,y,s,a)=>blossom(x,y,s,a,k))+all([[136,34,.95,250],[166,22,.75,300],[264,84,.95,200]],(x,y,s,a)=>bud(x,y,s,a,k));},
  // Drafting tools: a set square and a protractor over faint graph paper.
  finals(k){let g='';for(let i=0;i<=20;i++)g+=`M${n(320-i*14)} 0V${H}M0 ${i*14}H320`;
    return S(g,k.grid,.7,.8)+`<path fill-rule="evenodd" fill="${k.a}" opacity=".6" d="M322 -4H170L322 88ZM302 8H222L302 57Z"/><path fill-rule="evenodd" fill="${k.b}" opacity=".5" d="M196 -2A62 62 0 0 0 320 -2ZM218 -2A40 40 0 0 0 298 -2Z"/>`+S(Array.from({length:17},(_,i)=>{const a=(i+1)*10/57.2958,l=i%3===2?8:5;return `M${n(258+Math.cos(a)*60)} ${n(-2+Math.sin(a)*60)}L${n(258+Math.cos(a)*(60-l))} ${n(-2+Math.sin(a)*(60-l))}`;}).join(''),'#fff',.8,.8);}
};
const BOTTOM={
  halloween:k=>pumpkin(16,172,1.75,k.pale,k.stem)+pumpkin(124,172,1.05,k.pale,k.stem)+pumpkin(74,172,1.42,k.a,k.stem)+pumpkin(14,174,.95,k.b,k.stem)+pumpkin(166,172,.6,k.b,k.stem),
  fall:k=>leaf(36,88,1.7,14,k.pale)+leaf(122,122,1.5,40,k.pale)+leaf(16,128,1.5,16,k.c)+leaf(132,160,1.25,62,k.c)+leaf(68,146,1.85,8,k.a)+leaf(22,176,1.35,36,k.b)+leaf(104,178,1.1,54,k.b)+leaf(188,162,.62,96,k.a),
  winter:k=>pine([-6,110,40,90,70,70,96,30],30,k.pale)+pine([-6,150,60,130,120,130,190,112],26,k.pale)+pine([-6,150,24,110,44,80,52,40],28,k.b)+pine([-6,166,50,140,90,118,128,80],30,k.a)+pine([-6,174,60,166,130,160,206,150],26,k.b)+all([[60,136,5],[70,144,4.4],[59,148,4],[124,154,3.8],[133,150,3.2]],(x,y,r)=>C(x,y,r,k.berry)),
  spring(k){return all([[34,62,1.7,10],[108,104,1.5,40],[168,134,1.3,0]],(x,y,s,a)=>blossom(x,y,s,a,k,.4))+branch([-6,172,36,132,70,96,136,56],6,1.1,k.ink)+branch([26,144,80,146,130,166,206,146],3,.9,k.ink)+all([[14,150,1.5,10],[48,116,1.35,34],[78,92,1.15,60],[110,76,1,20],[70,146,1.3,50],[112,154,1.1,14],[152,156,.95,40]],(x,y,s,a)=>blossom(x,y,s,a,k))+all([[136,56,1,50],[122,66,.75,10],[206,146,1,80],[186,152,.75,50]],(x,y,s,a)=>bud(x,y,s,a,k));},
  finals:k=>spine(2,17,92,k.b)+spine(21,13,76,k.a)+spine(36,19,104,k.c)+spine(57,13,84,k.b)+spine(76,14,88,k.a,-9)+book(98,152,104,18,k.c,k.page)+book(104,136,88,16,k.a,k.page)+at(150,131,1,-3,`<rect x="-30" y="-2.5" width="50" height="5" fill="${k.gold}"/><path d="M-30 -2.5L-40 0L-30 2.5Z" fill="${k.page}"/>`)
};
const PALETTE={
  halloween:{light:{moon:'#f6ead2',ink:'#7a7177',pale:'#dcdcd8',a:'#d98a5b',b:'#b9525a',stem:'#8b8d70'},navy:{moon:'#d9cfb8',ink:'#5a7396',pale:'#4a6b92',a:'#c9814f',b:'#b5505c',stem:'#8f9679'}},
  fall:{light:{pale:'#e3e5e6',a:'#b8324a',b:'#d98f8f',c:'#dcb274',ink:'#a08a80'},navy:{pale:'#2b5180',a:'#c8465c',b:'#cf8a92',c:'#cfa767',ink:'#7f8ba0'}},
  winter:{light:{pale:'#dfe7e4',a:'#7f9d92',b:'#9fb7ad',berry:'#ba0c2f'},navy:{pale:'#2a5180',a:'#7fa3a5',b:'#5b8590',berry:'#d8304c'}},
  spring:{light:{petal:'#f0b3c0',heart:'#c23a55',ink:'#9c8580'},navy:{petal:'#e6adbd',heart:'#d8506a',ink:'#8d7f95'}},
  finals:{light:{grid:'#d9dee2',a:'#c4465a',b:'#8b98a3',c:'#c3cad0',page:'#f3eee4',gold:'#dcb067'},navy:{grid:'#2a5180',a:'#c4465a',b:'#6f8bab',c:'#9db0c6',page:'#e6e1d6',gold:'#d3a75e'}}
};
export const PIECES={top:TOP,bottom:BOTTOM};
export function artSVG(theme,look,piece){
  const corner=piece==='top'?'cx="1" cy="0"':'cx="0" cy="1"';
  // Fades with distance from its corner, so no piece ends in a hard edge near the logo.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><radialGradient id="f" ${corner} r="1"><stop offset=".45" stop-color="#fff"/><stop offset=".74" stop-color="#fff" stop-opacity="${theme==='finals'&&piece==='top'?.15:.6}"/><stop offset=".95" stop-color="#fff" stop-opacity="0"/></radialGradient><mask id="m"><rect width="${W}" height="${H}" fill="url(#f)"/></mask></defs><g mask="url(#m)" opacity=".94">${PIECES[piece][theme](PALETTE[theme][look])}</g></svg>`;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const only=process.argv.slice(2),work=fs.mkdtempSync(path.join(os.tmpdir(),'email-art-'));
  for(const theme of Object.keys(PALETTE).filter(t=>!only.length||only.includes(t)))await Promise.all(['light','navy'].flatMap(look=>Object.keys(PIECES).map(async piece=>{
    const name=`${theme}-${look}-${piece}`,svg=path.join(work,name+'.svg');fs.writeFileSync(svg,artSVG(theme,look,piece));
    // Chrome sometimes fails while closing, after the picture is saved.
    const shot=path.join(work,name+'.png');
    await run(CHROME,['--headless=new','--disable-gpu','--hide-scrollbars','--default-background-color=00000000','--force-device-scale-factor=2',`--user-data-dir=${path.join(work,name)}`,`--window-size=${W},${H}`,`--screenshot=${shot}`,'file://'+svg],{timeout:40000}).catch(error=>{if(!fs.existsSync(shot))throw error;});
    fs.copyFileSync(shot,path.join(OUT,name+'.png'));
    console.log(name);
  })));
  fs.rmSync(work,{recursive:true,force:true});
}
