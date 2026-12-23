/* ===================== end of settings ===================== */

/* #####################################################################################################
   THE ENGINE.  Everything below draws the pages. You do not need to edit anything under this line.
   (If you do want to look, each part starts with a title line like  ---- name ----  so you can jump around with Ctrl+F.)
   ##################################################################################################### */

var $=function(s,r){return (r||document).querySelector(s)};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
document.documentElement.setAttribute("data-mark",/^(line|plus|slash|bracket|none)$/.test(CONFIG.marker)?CONFIG.marker:"none");
var RM=!!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
function fmt(d){try{d=String(d).replace(/^(\d{4})-(\d{1,2})-(\d{1,2})$/,function(_,y,m,dd){return y+"-"+("0"+m).slice(-2)+"-"+("0"+dd).slice(-2)});return new Date(d+"T00:00:00").toLocaleDateString("en-PH",{month:"short",day:"numeric",year:"numeric"})}catch(e){return d}}
function todayStr(){var d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function projById(id){return PROJECTS.filter(function(p){return p.id===id})[0]}

/* ---- Google Drive media ---- */
/* A media code looks like  m~xxxx  : the build step scrambles every Drive ID into one, and the server (api/m.js) unscrambles it.
   Pictures with a code are asked from  /m/<code>  on your own site, so the real Drive link never shows in the page. */
var TOK=/^m~[\w-]{20,}$/;
function isMedia(u){u=String(u||"").trim();return TOK.test(u)||!!dId(u)}
function dId(u){u=String(u||"");if(/^[a-z][a-z0-9+.-]*:\/\//i.test(u)&&!/^https?:\/\/([\w-]+\.)*(google\.com|googleusercontent\.com)(\/|$|\?|#)/i.test(u))return "";var m=u.match(/\/d\/([\w-]{10,})/)||u.match(/[?&]id=([\w-]{10,})/)||u.match(/^([\w-]{20,})$/);return m?m[1]:""}
function imgSrcs(u,w,original){
  u=String(u||"").trim();
  if(TOK.test(u))return ["/m/"+u+(original?"?o=1":"?w="+(w||1600))];
  var id=dId(u); if(!id) return /^(https?:|data:)/.test(u||"")?[u]:[];
  var a=original?"https://lh3.googleusercontent.com/d/"+id:"https://lh3.googleusercontent.com/d/"+id+"=w"+(w||1600);
  return [a,"https://drive.google.com/thumbnail?id="+id+"&sz=w"+(w||1600),"https://drive.google.com/uc?export=view&id="+id];
}
/* videos: a media code goes through /v/<code> (api/v.js), which sends the browser on to Drive, so the Drive link is not in the page.
   Without a code (local testing) the Drive link is used straight away. The second address is the one tried when the first fails. */
function videoSrcs(u){
  u=String(u||"").trim();
  if(TOK.test(u))return ["/v/"+u,"/v/"+u+"?alt=1"];
  var id=dId(u); if(!id) return /^https?:/.test(u||"")?[u]:[];
  return ["https://drive.usercontent.google.com/download?id="+id+"&export=download&confirm=t","https://drive.google.com/uc?export=download&id="+id];
}
/* the page where Drive itself shows the video (used by the "Watch on Drive" link when a browser cannot play the file) */
function videoPage(u){
  u=String(u||"").trim();
  if(TOK.test(u))return "/v/"+u+"?view=1";
  var id=dId(u);return id?"https://drive.google.com/file/d/"+id+"/view":"";
}
function loadInto(el,list,onfail,onok){
  var i=0; if(!list.length){if(onfail)onfail();return}
  el.referrerPolicy="no-referrer";if("decoding" in el)el.decoding="async";
  el.onerror=function(){i++;if(i<list.length){el.src=list[i]}else{el.onerror=null;if(onfail)onfail()}};
  el.onload=function(){if(onok)onok()};
  el.src=list[0];
}

/* runs fn the first time el is close to the screen (or straight away on very old browsers) */
var LZ=("IntersectionObserver" in window)?new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){LZ.unobserve(en.target);var f=en.target._lz;en.target._lz=null;if(f)f()}})},{rootMargin:"600px 0px"}):null;
function lazyNear(el,fn){if(!el)return;if(!LZ){fn();return}el._lz=fn;LZ.observe(el)}

/* ---- theme + logo ---- */
function theme(){return document.documentElement.getAttribute("data-theme")==="dark"?"dark":"light"}
function applyLogo(){
  var t=theme(), img=$("#brandImg"), svg=$("#brandSvg");
  var src=(t==="dark"&&CONFIG.logoDark)?CONFIG.logoDark:CONFIG.logo;
  if(!src){img.hidden=true;if(svg)svg.hidden=false;return}
  img.className=(CONFIG.logoMono&&!(t==="dark"&&CONFIG.logoDark))?(t==="dark"?"mono-d":"mono-l"):"";
  var cur=img.getAttribute("data-src");
  if(cur!==src){img.setAttribute("data-src",src);loadInto(img,imgSrcs(src,400,true),null,function(){img.hidden=false;if(svg)svg.hidden=true})}
  else{img.hidden=false;if(svg)svg.hidden=true}
}
function themeBtnLabel(){var b=$("#themeBtn");b.setAttribute("aria-label",theme()==="dark"?"Switch to light mode":"Switch to dark mode")}
$("#themeBtn").addEventListener("click",function(){
  var n=theme()==="dark"?"light":"dark";
  document.documentElement.setAttribute("data-theme",n);
  try{localStorage.setItem("lumo-theme",n)}catch(e){}
  var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",n==="dark"?"#17150F":"#F7F5EF");
  applyLogo();themeBtnLabel();
});
themeBtnLabel();

/* ---- icons: one small set shared by the footer, the team links and the buttons ---- */
var IC={
  facebook:'<path d="M14 8.5h3V4.5h-3A4.5 4.5 0 0 0 9.5 9v2.5h-3v4h3V21h4v-5.5h3l1-4h-4V9.4c0-.5.4-.9.9-.9z"/>',
  instagram:'<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".8" fill="currentColor"/>',
  tiktok:'<path d="M14 3.5v11a3.6 3.6 0 1 1-3.6-3.6"/><path d="M14 3.5c.3 2.6 2 4.3 5 4.6"/>',
  youtube:'<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10.5 9.5v5l4.3-2.5z"/>',
  x:'<path d="M4.5 4.5h4l11 15h-4z"/><path d="M19 4.5l-6.2 7M5 19.5l6.2-7"/>',
  linkedin:'<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8 10.5V16M8 7.8v.01M11.5 16v-5.5M11.5 13c0-1.5 1-2.5 2.3-2.5s2.2 1 2.2 2.5V16"/>',
  behance:'<path d="M3 7h5a2.2 2.2 0 0 1 0 4.4H3zM3 11.4h5.5a2.3 2.3 0 0 1 0 4.6H3zM3 7v9M14 8h6"/><path d="M20.5 14c0-1.7-1.2-2.8-2.8-2.8s-2.9 1.2-2.9 2.9 1.2 2.9 3 2.9c1.2 0 2-.5 2.5-1.4"/>',
  vimeo:'<path d="M3.5 9.5l1.2.9c1.1-1.4 2.2-1.9 2.6-.4l1.4 5.4c.5 1.8 1.3 2.2 2.8.9 2.2-1.9 4.2-4.4 4.2-6.4 0-2.2-2.2-2.6-3.8-1.6-.7.5-1.2 1-1.6 1.8"/>',
  pinterest:'<circle cx="12" cy="12" r="8.5"/><path d="M10.5 18l1.8-7.2M9.5 11c-.5-2.2 1-3.5 2.7-3.5 1.6 0 2.8 1 2.8 2.6 0 1.9-1.2 3.4-2.7 3.4-.9 0-1.5-.5-1.7-1.1"/>',
  threads:'<path d="M17.5 9.5c-.6-2.6-2.6-4-5.5-4-3.4 0-5.5 2.3-5.5 6.5s2.1 6.5 5.5 6.5c2.8 0 4.7-1.3 4.7-3.4 0-2.2-1.9-3.1-4.2-3.1-1.6 0-2.7.7-2.7 1.8 0 1 1 1.6 2 1.6 1.7 0 2.7-1.1 2.7-3.7"/>',
  whatsapp:'<path d="M4 20l1.2-4A8.5 8.5 0 1 1 8 18.8z"/><path d="M9 9c0 3 3 6 6 6l1-1.5-2-1-1 .8c-1-.4-1.8-1.2-2.2-2.2l.8-1-1-2z"/>',
  telegram:'<path d="M20.5 4L3.5 11l5 2 2 5.5 3-3.5 4 3z"/><path d="M8.5 13l8-5.5"/>',
  viber:'<path d="M12 3.5c-4.4 0-8 2.6-8 6.7 0 2.3 1 4 2.6 5.2V20l3.2-2.3c.7.1 1.4.2 2.2.2 4.4 0 8-2.7 8-6.7S16.4 3.5 12 3.5z"/><path d="M9.2 8.6c.4 2.1 2.2 3.9 4.3 4.4l.9-.9 1.2.9-.4 1c-2.6.3-6.2-3.1-6-5.8l1-.4z"/>',
  globe:'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.6 5.4 3.6 8.5s-1.1 5.9-3.6 8.5c-2.5-2.6-3.6-5.4-3.6-8.5s1.1-5.9 3.6-8.5z"/>',
  portfolio:'<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4.5 3.5 3L16 12l4 4"/>',
  link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  mail:'<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>',
  phone:'<path d="M5 4.5h3.5l1.5 4-2 1.3a10 10 0 0 0 5.2 5.2l1.3-2 4 1.5V18a2 2 0 0 1-2 2A14.5 14.5 0 0 1 3 6.5a2 2 0 0 1 2-2z"/>',
  pin:'<path d="M12 21s6.5-5.7 6.5-11A6.5 6.5 0 0 0 5.5 10c0 5.3 6.5 11 6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  copy:'<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/>',
  home:'<path d="M4 11l8-6.5L20 11v8.5a1 1 0 0 1-1 1h-4.5V14h-5v6.5H5a1 1 0 0 1-1-1z"/>',
  camera:'<path d="M4 8.5a2 2 0 0 1 2-2h1.8l1.4-2h5.6l1.4 2H18a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><circle cx="12" cy="12.5" r="3.6"/>',
  moon:'<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  list:'<path d="M9 6.5h10.5M9 12h10.5M9 17.5h10.5M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  close:'<path d="M6 6l12 12M18 6L6 18"/>',
  /* play: the triangle's centre of mass sits exactly on the middle of the 24 grid (like the Material "play" glyph), corners softened by a round join.
     Nothing in the CSS nudges it sideways, so inside a circle it is centred by the same rule every video site uses. */
  play:'<path d="M8.67 6.2v11.6L18.67 12z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
  pause:'<path d="M8.5 5.5v13M15.5 5.5v13"/>',
  vol:'<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18.2 6.5a7.5 7.5 0 0 1 0 11"/>',
  mute:'<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  expand:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  /* arrows: thin, long shaft, sharp head (square ends, mitred corner). One family for every previous / next / open button. */
  prev:'<path d="M20.5 12H3.5M9 6.5L3.5 12 9 17.5" stroke-width="1.35" stroke-linecap="square" stroke-linejoin="miter"/>',
  next:'<path d="M3.5 12h17M15 6.5l5.5 5.5-5.5 5.5" stroke-width="1.35" stroke-linecap="square" stroke-linejoin="miter"/>',
  down:'<path d="M6.5 9.5L12 15l5.5-5.5" stroke-width="1.35" stroke-linecap="square" stroke-linejoin="miter"/>',
  upright:'<path d="M7 17L17 7M8.5 7H17v8.5" stroke-width="1.35" stroke-linecap="square" stroke-linejoin="miter"/>',
  /* bell: same thin, sharp family as the arrows (square ends, mitred corners): a plain bell with a flat base and a short clapper line */
  bell:'<path d="M12 3.2v1.7M6.3 17V10.6a5.7 5.7 0 0 1 11.4 0V17l1.8 2H4.5zM10 21.6h4" stroke-width="1.35" stroke-linecap="square" stroke-linejoin="miter"/>',
  film:'<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M7.5 5v14M16.5 5v14M3.5 9.5h4M3.5 14.5h4M16.5 9.5h4M16.5 14.5h4"/>'
};
var IC_NAME={tiktok:"TikTok",youtube:"YouTube",linkedin:"LinkedIn",x:"X",whatsapp:"WhatsApp"};
function ico(k){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(IC[k]||IC.link)+'</svg>'}
function iconFor(label){
  var n=String(label||"").toLowerCase().trim();
  if(n==="x")return "x";
  var map=[["insta","instagram"],["facebook","facebook"],["tiktok","tiktok"],["youtube","youtube"],["twitter","x"],["linkedin","linkedin"],["behance","behance"],["vimeo","vimeo"],["pinterest","pinterest"],["threads","threads"],["whatsapp","whatsapp"],["telegram","telegram"],["viber","viber"],["portfolio","portfolio"],["gallery","portfolio"],["web","globe"],["site","globe"],["mail","mail"]];
  for(var i=0;i<map.length;i++)if(n.indexOf(map[i][0])>-1)return map[i][1];
  return "link";
}
$$("[data-ico]").forEach(function(n){n.innerHTML=ico(n.getAttribute("data-ico"))});

/* ---- real brand icons: icons/<name>.svg or .png replace the built-in glyph when the file exists ---- */
var BI_CACHE={};
function iconKey(s){return String(s||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")}
function iconList(key,file){
  var I=CONFIG.icons||{},f=file||(I.files&&I.files[key]);
  if(f){f=String(f).trim();var l=imgSrcs(f,200,true);return l.length?l:[f]}
  if(I.folder==="")return [];
  var d=I.folder==null?"icons/":String(I.folder);
  if(d&&!/\/$/.test(d))d+="/";
  /* the build step lists the files that really are in static/icons, so the browser never asks for one that is missing */
  if(typeof ICON_FILES!=="undefined"&&d==="icons/")return ["svg","png"].filter(function(x){return ICON_FILES.indexOf(key+"."+x)>-1}).map(function(x){return d+key+"."+x});
  return [d+key+".svg",d+key+".png"];
}
function bico(label,file){return '<span class="bi'+(file?' own':'')+'" data-bk="'+esc(iconKey(label))+'"'+(file?' data-bf="'+esc(file)+'"':'')+'>'+ico(iconFor(label))+'</span>'}
function biPut(n,src){n.innerHTML='<img class="bimg" alt="" src="'+esc(src)+'">';n.classList.add("has")}
function upgradeIcons(root){
  $$(".bi[data-bk]",root||document).forEach(function(n){
    if(n._bi)return; n._bi=1;
    var key=n.getAttribute("data-bk"),file=n.getAttribute("data-bf")||"",ck=key+"|"+file,c=BI_CACHE[ck];
    if(c===false)return;
    if(c&&c.src){biPut(n,c.src);return}
    if(c){c.nodes.push(n);return}
    c=BI_CACHE[ck]={nodes:[n]};
    var im=new Image();
    loadInto(im,iconList(key,file),function(){BI_CACHE[ck]=false},function(){c.src=im.currentSrc||im.src;c.nodes.forEach(function(x){biPut(x,c.src)})});
  });
}
/* software: a badge per program, from icons/<name>.png, or a letter badge until you add the file */
function swItem(x){return typeof x==="string"?{name:x}:x}
function swInit(n){var w=String(n).trim().split(/\s+/);return w.length>1?w[0].charAt(0).toUpperCase()+w[1].charAt(0).toLowerCase():w[0].charAt(0).toUpperCase()+w[0].charAt(1).toLowerCase()}
function swBadge(x){return '<span class="bi sw-b" data-bk="'+esc(iconKey(x.name))+'"'+(x.icon?' data-bf="'+esc(x.icon)+'"':'')+'><span class="ltr" aria-hidden="true">'+esc(swInit(x.name))+'</span></span>'}
/* icon:"none" = no icon at all, just the name. icon:"<picture link>" = that picture (Drive or any web address). No icon given = the automatic badge. */
function swChip(x){x=swItem(x);if(!x||!x.name)return '';if(x.icon==="none")return '<span class="swc nob">'+esc(x.name)+'</span>';return '<span class="swc">'+swBadge(x)+esc(x.name)+'</span>'}
