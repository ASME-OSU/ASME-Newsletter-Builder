/* ── EMAIL THEMES ── Standard has no artwork. Each seasonal theme adds corner artwork behind the logo for the Light and Navy Dark
   appearances. Artwork comes from scripts/build-email-art.mjs; each theme has two corner pieces and a small sign-off. */
(function(global){
  'use strict';
  var ART_BASE='https://asme-osu.github.io/ASME-Newsletter-Builder/assets/email-art/',ART_VERSION='5';
  /* Ohio State colors stay the same all year: scarlet bars and buttons on white or navy. Only the artwork changes.
     NAVY also covers the retired dark appearances, whose own header colors would not match the artwork. */
  var LIGHT={},NAVY={bg:'#071426',headerBg:'#0f3460',featuredBg:'#0f3460',bodyBg:'#0d1f38',cardBg:'#162d52'};
  // Dates may overlap: the first match wins, so Halloween comes before Fall. Summer has no theme.
  var LIST=[
    {id:'',name:'Standard',art:'',light:{},navy:{}},
    {id:'welcome',name:'Welcome back',art:'welcome',from:'08-10',through:'09-20',light:LIGHT,navy:NAVY},
    {id:'halloween',name:'Halloween',art:'halloween',from:'10-15',through:'10-31',light:LIGHT,navy:NAVY},
    {id:'fall',name:'Fall',art:'fall',from:'09-21',through:'11-28',light:LIGHT,navy:NAVY},
    {id:'winter',name:'Winter',art:'winter',from:'12-15',through:'02-14',light:LIGHT,navy:NAVY},
    {id:'eweek',name:'Engineers Week',art:'eweek',from:'02-15',through:'02-28',light:LIGHT,navy:NAVY},
    {id:'finals',name:'Finals week',art:'finals',from:'11-29',through:'12-14',also:['04-18','05-05'],light:LIGHT,navy:NAVY},
    {id:'spring',name:'Spring',art:'spring',from:'03-01',through:'04-17',light:LIGHT,navy:NAVY}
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
  // piece: 'top' (top right corner) 'bottom' (bottom left corner) or 'end' (small sign-off above the footer)
  function artUrl(id,appearance,piece,preview){
    var art=get(id).art;return art?assetUrl(art+'-'+look(appearance)+'-'+piece+'.png',preview):'';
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
