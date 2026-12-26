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
/* Snowy evergreen: three tiers, one side lighter, snow resting on each. */
const tree=(x,y,s,k,o=1)=>at(x,y,s,0,`<rect x="-3.5" y="-12" width="7" height="12" fill="${k.trunk}"/>`+[-10,-40,-68].map((b,i)=>{const w=[34,27,20][i],t=[-62,-88,-112][i],m=(b+t)/2;return P(`M0 ${t}C${-w*.25} ${m} ${-w*.6} ${b-8} ${-w} ${b}Q0 ${b+7} ${w} ${b}C${w*.6} ${b-8} ${w*.25} ${m} 0 ${t}Z`,k.a)+P(`M0 ${t}C${w*.25} ${m} ${w*.6} ${b-8} ${w} ${b}Q${w*.5} ${b+3.6} 0 ${b+3.6}Z`,k.b)+P(`M0 ${t}C${-w*.16} ${t+15} ${-w*.3} ${t+22} ${-w*.4} ${t+27}Q${-w*.16} ${t+21} ${-w*.02} ${t+28}Q${w*.18} ${t+20} ${w*.4} ${t+26}C${w*.3} ${t+21} ${w*.16} ${t+14} 0 ${t}Z`,k.snow);}).join(''),o);
/* Snowman: three quiet washes of snow, a hat and a scarlet scarf. */
const snowman=(x,y,s,k)=>at(x,y,s,0,S('M-14 -56Q-26 -62 -34 -74M-29 -67L-37 -67M14 -56Q26 -60 35 -70M29 -65L36 -62',k.trunk,1.8)+[[0,-21,24],[0,-55,17.5],[0,-81,12.5]].map(([a,b,r])=>C(a,b,r,k.body)+P(`M${a} ${b-r}A${r} ${r} 0 0 1 ${a} ${b+r}A${r*1.35} ${r*1.35} 0 0 0 ${a} ${b-r}Z`,k.shade,.75)).join('')+P('M-11 -73Q0 -66 11.5 -73L12.5 -67Q0 -59.5 -12.5 -67ZM5 -66L12 -68L15 -47L8 -45.5Z',k.berry,.92)+P('M-15 -90.5Q0 -94.5 15 -90.5L15 -88Q0 -91.4 -15 -88ZM-9.5 -91V-107Q0 -109.5 9.5 -107V-91Q0 -93.6 -9.5 -91Z',k.hat)+P('M-9.7 -96Q0 -98.4 9.7 -96V-92Q0 -94.6 -9.7 -92Z',k.berry,.92)+C(-4.4,-83.5,1.3,k.hat)+C(4,-83.5,1.3,k.hat)+P('M-.6 -81.6L11 -78.4L-.4 -78.4Z',k.nose)+[-58,-50].map(q=>C(0,q,1.4,k.hat)).join(''));
const flake=(x,y,r,c,o)=>at(x,y,1,15,S([0,60,120].map(t=>{const a=t/57.2958,X=Math.sin(a)*r,Y=Math.cos(a)*r;return `M${n(-X)} ${n(-Y)}L${n(X)} ${n(Y)}`;}).join(''),c,1.2),o);
/* Spring uses Ohio's own symbols: the cardinal, buckeye leaves, scarlet carnation and white trillium. */
const cardinal=(x,y,s,k)=>at(x,y,s,0,S('M-1 22L-2 28M6 23L6 28',k.ink,1.4)+P('M-13 -27C-12 -33 -6 -36 0 -36C4 -37 8 -40 13 -45C13 -38 11 -31 8 -27C14 -20 19 -8 20 4C21 10 25 20 35 44L27 47C22 38 17 30 12 23C4 25 -8 21 -13 10C-17 0 -14 -10 -11 -16C-14 -19 -14 -23 -13 -27Z',k.red)+P('M6 -14C16 -8 21 6 24 24C12 19 2 8 0 -4C0 -9 2 -13 6 -14Z',k.deep,.8)+P('M-14 -27C-9 -30 -6 -26 -7 -20C-8 -15 -11 -14 -13 -17Z',k.dark)+P('M-12.6 -26.4L-22 -21L-12.4 -17.6Z',k.beak)+C(-3.4,-28,1.4,k.dark));
// Carnation from the side: pinked, ruffled petals fanning out of a green cup.
const frill=(rx,ry,y,teeth,turn,c,o)=>{let d='';for(let i=0;i<=teeth*2;i++){const a=(i/teeth/2*300-150+turn)/57.2958,q=(i%2?.87:1)*(1+.07*Math.sin(i*1.7+turn));d+=`${i?'L':'M'}${n(Math.sin(a)*rx*q)} ${n(y-Math.cos(a)*ry*q)}`;}return P(d+`L0 ${n(y+ry*.95)}Z`,c,o)+S(d,c,1,o);};
const carnation=(x,y,s,a,k)=>at(x,y,s,a,P('M-4.4 8C-5 15 -3.4 20 0 23C3.4 20 5 15 4.4 8Z',k.stem)+frill(19,14,0,17,0,k.blush,1)+frill(15.5,12.5,-2.4,14,9,k.red,.8)+frill(11,9.5,-4.6,10,-8,k.red,1)+frill(6.4,6,-6.4,7,12,k.deep,.75));
const stem=(c,k)=>S(`M${c[0]} ${c[1]}Q${c[2]} ${c[3]} ${c[4]} ${c[5]}`,k.stem,1.8);
const blade=(x,y,l,a,c)=>at(x,y,1,a,P(`M0 0C-5 ${-l*.35} -3.6 ${-l*.75} 0 ${-l}C3.6 ${-l*.75} 5 ${-l*.35} 0 0Z`,c,.85));
const trillium=(x,y,s,a,k)=>at(x,y,s,a,[60,180,300].map(t=>at(0,0,1,t,P('M0 0C-14 -6 -17 -20 0 -34C17 -20 14 -6 0 0Z',k.leaf,.88)+S('M0 -4V-29','#fff',.7,.4))).join('')+[0,120,240].map(t=>at(0,0,1,t,P('M0 0C-11 -5 -13 -16 0 -25C13 -16 11 -5 0 0Z',k.petal)+S('M0 -5V-19',k.rib,.8,.9))).join('')+C(0,0,3,k.gold));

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
  winter:k=>pine([326,-4,270,20,210,16,128,30],24,k.a)+pine([326,6,300,40,284,66,262,96],24,k.b)+all([[286,20,4.6],[277,27,4],[290,31,3.8]],(x,y,r)=>C(x,y,r,k.berry))+flake(196,60,6,k.flake,.9)+flake(232,84,4.4,k.flake,.8)+flake(150,58,3.6,k.flake,.7)+flake(300,122,5,k.flake,.8),
  spring:k=>leaf(300,92,1.1,170,k.pale)+leaf(214,62,.9,186,k.pale)+branch([326,86,280,72,230,70,146,48],4.4,1,k.ink)+branch([214,65,200,52,192,44,186,30],1.8,.7,k.ink)+leaf(186,32,.72,-14,k.leaf)+leaf(148,50,.7,262,k.leaf)+leaf(312,82,1,150,k.leaf)+cardinal(256,45,.9,k),
  // Drafting tools: a set square and a protractor over faint graph paper.
  finals(k){let g='';for(let i=0;i<=20;i++)g+=`M${n(320-i*14)} 0V${H}M0 ${i*14}H320`;
    return S(g,k.grid,.7,.8)+`<path fill-rule="evenodd" fill="${k.a}" opacity=".6" d="M322 -4H170L322 88ZM302 8H222L302 57Z"/><path fill-rule="evenodd" fill="${k.b}" opacity=".5" d="M196 -2A62 62 0 0 0 320 -2ZM218 -2A40 40 0 0 0 298 -2Z"/>`+S(Array.from({length:17},(_,i)=>{const a=(i+1)*10/57.2958,l=i%3===2?8:5;return `M${n(258+Math.cos(a)*60)} ${n(-2+Math.sin(a)*60)}L${n(258+Math.cos(a)*(60-l))} ${n(-2+Math.sin(a)*(60-l))}`;}).join(''),'#fff',.8,.8);}
};
const BOTTOM={
  halloween:k=>pumpkin(16,172,1.75,k.pale,k.stem)+pumpkin(124,172,1.05,k.pale,k.stem)+pumpkin(74,172,1.42,k.a,k.stem)+pumpkin(14,174,.95,k.b,k.stem)+pumpkin(166,172,.6,k.b,k.stem),
  fall:k=>leaf(36,88,1.7,14,k.pale)+leaf(122,122,1.5,40,k.pale)+leaf(16,128,1.5,16,k.c)+leaf(132,160,1.25,62,k.c)+leaf(68,146,1.85,8,k.a)+leaf(22,176,1.35,36,k.b)+leaf(104,178,1.1,54,k.b)+leaf(188,162,.62,96,k.a),
  winter:k=>tree(92,166,.86,{...k,a:k.pale,b:k.pale,trunk:k.pale})+tree(-2,170,1.12,{...k,a:k.b,b:k.a})+tree(44,172,1.02,k)+snowman(112,164,.84,k)+tree(158,170,.44,k)+P('M0 170V158Q50 148 104 158T250 170Z',k.body)+flake(76,46,5,k.flake,.8)+flake(150,84,4.4,k.flake,.9)+flake(20,30,4,k.flake,.8),
  spring:k=>stem([20,172,14,120,22,72],k)+stem([48,172,58,130,62,92],k)+stem([6,172,2,150,-2,122],k)+blade(20,150,40,-28,k.leaf)+blade(48,156,44,30,k.pale)+blade(30,168,54,8,k.pale)+blade(84,172,46,24,k.pale)+carnation(22,62,1.3,-6,k)+carnation(64,84,1.12,12,k)+carnation(-1,106,1.05,-8,k)+trillium(34,140,1.02,8,k)+trillium(94,146,1.12,-14,k)+trillium(152,160,.78,20,k),
  finals:k=>spine(2,17,92,k.b)+spine(21,13,76,k.a)+spine(36,19,104,k.c)+spine(57,13,84,k.b)+spine(76,14,88,k.a,-9)+book(98,152,104,18,k.c,k.page)+book(104,136,88,16,k.a,k.page)+at(150,131,1,-3,`<rect x="-30" y="-2.5" width="50" height="5" fill="${k.gold}"/><path d="M-30 -2.5L-40 0L-30 2.5Z" fill="${k.page}"/>`)
};
const PALETTE={
  halloween:{light:{moon:'#f6ead2',ink:'#7a7177',pale:'#dcdcd8',a:'#d98a5b',b:'#b9525a',stem:'#8b8d70'},navy:{moon:'#d9cfb8',ink:'#5a7396',pale:'#4a6b92',a:'#c9814f',b:'#b5505c',stem:'#8f9679'}},
  fall:{light:{pale:'#e3e5e6',a:'#b8324a',b:'#d98f8f',c:'#dcb274',ink:'#a08a80'},navy:{pale:'#2b5180',a:'#c8465c',b:'#cf8a92',c:'#cfa767',ink:'#7f8ba0'}},
  winter:{light:{pale:'#dfe7e4',a:'#7f9d92',b:'#9fb7ad',berry:'#ba0c2f',trunk:'#9a857b',snow:'#f3f6f7',body:'#e6ecf0',shade:'#cfd9e0',hat:'#57606a',nose:'#d98a5b',flake:'#c3d0d8'},navy:{pale:'#2a5180',a:'#5b8590',b:'#7fa3a5',berry:'#d8304c',trunk:'#8d7f86',snow:'#dbe6ee',body:'#e2eaf1',shade:'#b4c5d6',hat:'#0a2443',nose:'#d98a5b',flake:'#8fabc6'}},
  spring:{light:{pale:'#d5dfcd',leaf:'#97b08a',stem:'#8aa37d',petal:'#f8f4f1',rib:'#d9d3cf',gold:'#dcb067',red:'#ba1c3a',blush:'#d9707f',deep:'#8c0f2a',dark:'#4a3a40',beak:'#dc8a4e',ink:'#9c8a80'},navy:{pale:'#33607d',leaf:'#7a9f8a',stem:'#6d917d',petal:'#eef0f2',rib:'#c3ccd6',gold:'#d9b160',red:'#cf3350',blush:'#dd7d8c',deep:'#96182f',dark:'#1a2233',beak:'#dc8a4e',ink:'#8d8a95'}},
  finals:{light:{grid:'#d9dee2',a:'#c4465a',b:'#8b98a3',c:'#c3cad0',page:'#f3eee4',gold:'#dcb067'},navy:{grid:'#2a5180',a:'#c4465a',b:'#6f8bab',c:'#9db0c6',page:'#e6e1d6',gold:'#d3a75e'}}
};
export const PIECES={top:TOP,bottom:BOTTOM};
export function artSVG(theme,look,piece){
  const corner=piece==='top'?'cx="1" cy="0"':'cx="0" cy="1"';
  // Fades with distance from its corner, so no piece ends in a hard edge near the logo.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><radialGradient id="f" ${corner} r="1"><stop offset=".55" stop-color="#fff"/><stop offset=".78" stop-color="#fff" stop-opacity="${theme==='finals'&&piece==='top'?.15:.6}"/><stop offset=".95" stop-color="#fff" stop-opacity="0"/></radialGradient><mask id="m"><rect width="${W}" height="${H}" fill="url(#f)"/></mask></defs><g mask="url(#m)" opacity=".94">${PIECES[piece][theme](PALETTE[theme][look])}</g></svg>`;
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
