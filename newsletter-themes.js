/* ── EMAIL THEMES ── Each theme pairs header artwork with matching colors for the Light and Navy Dark
   appearances. Artwork comes from scripts/build-email-art.mjs; headerBg must match its background. */
(function(global){
  'use strict';
  var ART_BASE='https://asme-osu.github.io/ASME-Newsletter-Builder/assets/email-art/',ART_VERSION='1';
  var LIST=[
    {id:'',name:'Standard',art:'engineering',light:{},navy:{}},
    {id:'halloween',name:'Halloween',art:'halloween',from:'10-15',through:'10-31',
      light:{bg:'#efe6da',headerBg:'#fff8ee',accent:'#3b1f52',tag:'#a33f00'},
      navy:{bg:'#120a1c',headerBg:'#261238',featuredBg:'#261238',bodyBg:'#1a0f28',cardBg:'#2c1a40',accent:'#b84a00',tag:'#ffb066',muted:'#cdb4e6',subtle:'#d3c6e0'}},
    {id:'fall',name:'Fall',art:'fall',from:'11-01',through:'11-28',
      light:{bg:'#eee6da',headerBg:'#fdf7ee',accent:'#8a3b12',tag:'#8a3b12'},
      navy:{bg:'#17100a',headerBg:'#33200f',featuredBg:'#33200f',bodyBg:'#21160c',cardBg:'#3a2715',accent:'#a8430f',tag:'#ffb574',muted:'#e6c4a0',subtle:'#ddcbb8'}},
    {id:'winter',name:'Winter',art:'winter',from:'12-15',through:'02-20',
      light:{bg:'#e2ebf2',headerBg:'#f2f8fc',accent:'#1d4e7a',tag:'#1d4e7a'},
      navy:{bg:'#06131f',headerBg:'#0d2c47',featuredBg:'#0d2c47',bodyBg:'#0a2033',cardBg:'#143a58',accent:'#1f6aa0',tag:'#9fd0f5'}},
    {id:'finals',name:'Finals week',art:'finals',from:'11-29',through:'12-14',also:['04-18','05-05'],
      light:{bg:'#e9e7e1',headerBg:'#f8f6f1',accent:'#2f3b4a',tag:'#9f0a28'},
      navy:{bg:'#101418',headerBg:'#212a34',featuredBg:'#212a34',bodyBg:'#171d24',cardBg:'#28323d',accent:'#ba0c2f',tag:'#ffb3c0',muted:'#c9d3de'}},
    {id:'spring',name:'Spring',art:'spring',from:'03-15',through:'04-17',
      light:{bg:'#e6eee2',headerBg:'#f6fbf3',accent:'#2f6b3f',tag:'#2f6b3f'},
      navy:{bg:'#0a1710',headerBg:'#153523',featuredBg:'#153523',bodyBg:'#0f2519',cardBg:'#1c4430',accent:'#28704a',tag:'#a9e0b8',muted:'#b5e0bf',subtle:'#c5d8ca',soft:'#b5c9bb'}},
    {id:'plain',name:'No artwork',art:'',light:{},navy:{}}
  ];
  function get(id){return LIST.find(function(theme){return theme.id===id;})||LIST[0];}
  // The theme that fits a send date, or '' when no season applies.
  function suggest(dateISO){
    var day=/^\d{4}-\d{2}-\d{2}$/.test(dateISO||'')?dateISO.slice(5):'';if(!day)return '';
    function within(from,through){return from<=through?day>=from&&day<=through:day>=from||day<=through;}
    var match=LIST.find(function(theme){return theme.from&&(within(theme.from,theme.through)||theme.also&&within(theme.also[0],theme.also[1]));});
    return match?match.id:'';
  }
  function look(appearance){return appearance==='light'?'light':'navy';}
  function colors(base,appearance,id){
    // Retired dark appearances keep their own colors unless a seasonal theme replaces them.
    return Object.assign({},base,get(id)[look(appearance)]);
  }
  function artUrl(id,appearance,preview){
    var art=get(id).art;return art?assetUrl(art+'-'+look(appearance)+'.png',preview):'';
  }
  function assetUrl(file,preview){return (preview?'assets/email-art/':ART_BASE)+file+'?v='+ART_VERSION;}
  /* The two chapter logos were saved with different margins, so the same width showed them at different
     sizes. These copies share one drawing and one canvas. Any other logo is used as given. */
  var LOGOS={
    'https://img.mailinblue.com/11115816/images/content_library/original/6a5740d5d5fa2e1f36b1638d.png':'logo-navy.png',
    'https://img.mailinblue.com/11115816/images/content_library/original/6a574002fc35afde1ddd649a.png':'logo-light.png'
  };
  function logo(url,preview){
    return Object.prototype.hasOwnProperty.call(LOGOS,url)?{url:assetUrl(LOGOS[url],preview),width:300,height:138}:{url:url,width:360,height:null};
  }
  global.NewsletterThemes={LIST:LIST,get:get,suggest:suggest,colors:colors,artUrl:artUrl,logo:logo};
})(typeof window!=='undefined'?window:globalThis);
