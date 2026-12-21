/* ---- films: the video on an album page, the "Featured films" strip on Home and the Films page ----
   A project can carry many films:  videos:[{video:"Drive link", title:"", thumb:"Drive link of a photo", feature:true}]
   Extra films that belong to no project live in  FILMS  (see src/content/projects.js).
   Featured films = every project film (unless it has feature:false) + every film in FILMS, newest first. */
var FILMS_=(typeof FILMS!=="undefined"&&FILMS)||[];
var FCFG=CONFIG.films||{};
function dkey(d){return String(d||"").replace(/^(\d{4})-(\d{1,2})-(\d{1,2})$/,function(_,y,m,dd){return y+"-"+("0"+m).slice(-2)+"-"+("0"+dd).slice(-2)})}
function vidsOf(p){return ((p&&p.videos)||[]).filter(function(v){return v&&v.video&&isMedia(v.video)})}
/* the films of one project, in the shape the player reads */
function projFilms(p){
  var vs=vidsOf(p),n=vs.length;
  return vs.map(function(v,i){
    return {video:v.video,thumb:v.thumb||"",title:v.title||(n>1?p.title+" \u00b7 Film "+(i+1):p.title),kick:p.cat+" \u00b7 "+String(p.date).slice(0,4),project:p,feature:v.feature!==false,date:dkey(p.date)};
  });
}
function soloFilm(x){return {video:x.video,thumb:x.thumb||"",title:x.title||"Film",kick:x.cat||"Film",label:x.label||"",url:x.url||"",project:null,feature:true,date:dkey(x.date)}}
function filmsAll(){
  var out=[];
  PROJECTS.forEach(function(p){projFilms(p).forEach(function(f){if(f.feature)out.push(f)})});
  FILMS_.forEach(function(x){if(x&&x.video&&isMedia(x.video))out.push(soloFilm(x))});
  out.forEach(function(f,i){f._o=i});
  out.sort(function(a,b){return a.date<b.date?1:a.date>b.date?-1:a._o-b._o});
  return out;
}
var FL=filmsAll();
/* picture sources for a film's thumbnail: the chosen photo, else the film's own frame, and the project cover as the last resort */
function filmThumbs(f,w){
  var l=imgSrcs(f.thumb||f.video,w);
  if(!f.thumb&&f.project){var c=uniqPhotos(f.project)[0];if(c)l=l.concat(imgSrcs(c,w))}
  return l;
}
function playFilm(f){
  if(!f)return;
  if(f.project){var l=projFilms(f.project),i=0;l.forEach(function(x,j){if(x.video===f.video)i=j});openFilm(l,i)}
  else{var j=FL.indexOf(f);openFilm(FL,j<0?0:j)}
}
function filmMeta(f){
  /* line under a film: where it comes from */
  if(f.project)return f.project.title===f.title?f.project.cat+" \u00b7 "+String(f.project.date).slice(0,4):"From "+f.project.title;
  return f.label||f.kick||"";
}

/* ---- album page: the film comes first, right under the title ---- */
function avBlock(p){
  var fl=projFilms(p);if(!fl.length)return "";
  var two=fl.length>1,cnt=fl.length>7,h='<div class="avid'+(two?' two':'')+'" id="avid" data-i="0" role="group" aria-label="Film">';
  h+='<div class="avimgs">'+fl.map(function(f,i){return '<span class="avimg'+(i?'':' on')+'" data-i="'+i+'"></span>'}).join("")+'</div><span class="avshade" aria-hidden="true"></span>';
  h+='<button class="avplay" type="button" aria-label="Play film: '+esc(fl[0].title)+'"><span class="avgo" aria-hidden="true">'+ico("play")+'</span></button>';
  h+='<div class="avcap">'+fl.map(function(f,i){return '<span class="avc'+(i?'':' on')+'" data-i="'+i+'"><span class="avk mono">'+(two?'Film '+(i+1)+' of '+fl.length:'Film')+'</span><b>'+esc(f.title)+'</b></span>'}).join("")+'</div>';
  if(two&&!cnt)h+='<div class="avsw" role="tablist" aria-label="Choose a film">'+fl.map(function(f,i){return '<button class="avd'+(i?'':' on')+'" type="button" role="tab" aria-selected="'+(i?'false':'true')+'" data-i="'+i+'" aria-label="'+esc(f.title)+'"></button>'}).join("")+'</div>';
  /* a lot of films: dots would crowd the picture, so a small counter with two arrows takes their place */
  if(cnt)h+='<div class="avsw cnt" role="group" aria-label="Choose a film"><button class="avn" type="button" data-d="-1" aria-label="Previous film">'+ico("prev")+'</button><span class="avct mono" aria-live="polite"><b>01</b> / '+pad2(fl.length)+'</span><button class="avn" type="button" data-d="1" aria-label="Next film">'+ico("next")+'</button></div>';
  return h+'</div>';
}
function avInit(p){
  var box=$("#avid");if(!box)return;
  var fl=projFilms(p),cur=0;
  $$(".avimg",box).forEach(function(s,i){
    var im=new Image();im.alt="";
    loadInto(im,filmThumbs(fl[i],1920),function(){s.classList.add("bad")},function(){s.classList.add("ld")});
    s.appendChild(im);
  });
  function set(i){
    i=(i+fl.length)%fl.length;if(i===cur)return;cur=i;
    box.setAttribute("data-i",i);
    $$(".avimg,.avc,.avd",box).forEach(function(n){var on=+n.getAttribute("data-i")===i;n.classList.toggle("on",on);if(n.classList.contains("avd"))n.setAttribute("aria-selected",on?"true":"false")});
    var ct=$(".avct b",box);if(ct)ct.textContent=pad2(i+1);
    $(".avplay",box).setAttribute("aria-label","Play film: "+fl[i].title);
  }
  box.addEventListener("click",function(e){
    var d=e.target.closest(".avd");
    if(d){set(+d.getAttribute("data-i"));return}
    var n=e.target.closest(".avn");
    if(n){set(cur+(+n.getAttribute("data-d")));return}
    if(box._sw){box._sw=0;return}
    if(e.target.closest(".avplay"))openFilm(fl,cur);
  });
  if(fl.length>1){
    var sw=$(".avsw",box);
    sw.addEventListener("keydown",function(e){
      if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();set(cur+(e.key==="ArrowRight"?1:-1));var t=$(".avd.on",box);if(t)t.focus()}
    });
    var x0=null;
    box.addEventListener("pointerdown",function(e){x0=e.pointerType==="mouse"?null:e.clientX});
    box.addEventListener("pointerup",function(e){if(x0==null)return;var dx=e.clientX-x0;x0=null;if(Math.abs(dx)>48){box._sw=1;set(cur+(dx<0?1:-1))}});
  }
}

/* ---- Films page ---- */
function filmCard(f,i){
  var m=filmMeta(f);
  return '<button class="fcard'+(i===0?' lead':'')+'" type="button" data-film="'+i+'" aria-label="Play film: '+esc(f.title)+'">'+
    '<span class="fcimg" data-fi="'+i+'"><span class="fcgo" aria-hidden="true">'+ico("play")+'</span></span>'+
    '<span class="fct"><b>'+esc(f.title)+'</b>'+(m?'<span>'+esc(m)+'</span>':'')+'</span></button>';
}
function fillThumbs(root,w){
  $$(".fcimg[data-fi]",root).forEach(function(s){
    if(s._t)return;s._t=1;
    var f=FL[+s.getAttribute("data-fi")];if(!f)return;
    var im=new Image();im.alt="";
    lazyNear(s,function(){loadInto(im,filmThumbs(f,w),function(){s.classList.add("bad")},function(){s.classList.add("ld")});});
    s.insertBefore(im,s.firstChild);
  });
}
function renderFilms(){
  var g=$("#filmGrid");
  g.innerHTML=FL.map(filmCard).join("");
  fillThumbs(g,1280);
  swap(g);
}
document.addEventListener("click",function(e){var c=e.target.closest("[data-film]");if(c){e.preventDefault();playFilm(FL[+c.getAttribute("data-film")])}});

/* ---- Home: the rolling "Featured films" strip (same motion as the rolling bar: it stops when the pointer is over it) ---- */
var fmW=0;
function filmStripShow(){
  var on=FL.length>0&&FCFG.show!==false;
  var b=$("#filmsBand");if(b)b.hidden=!on;
  /* the Films link shows up in the menu, the drawer and the footer only when there is something to watch */
  $$('[data-nav="films"]').forEach(function(a){(a.closest("li")||a).hidden=!FL.length});
  return on;
}
function stripCard(f,i,dup){
  var m=filmMeta(f);
  return '<button class="fmc" type="button" data-film="'+i+'"'+(dup?' tabindex="-1"':'')+' aria-label="Play film: '+esc(f.title)+'">'+
    '<span class="fcimg" data-fi="'+i+'"><span class="fcgo" aria-hidden="true">'+ico("play")+'</span></span>'+
    '<span class="fct"><b>'+esc(f.title)+'</b>'+(m?'<span>'+esc(m)+'</span>':'')+'</span></button>';
}
/* Few films: a quiet row you slide (arrow buttons, swipe, trackpad). Many films (5 or more), and always on a phone: the rolling strip.
   CONFIG.films.rollFrom sets the number (default 5); CONFIG.films.rollOnPhone:false keeps phones on the slider too. */
function fmPhone(){return !!(window.matchMedia&&matchMedia("(max-width:820px)").matches)}
function fmNavSync(){
  var view=$("#fmView"),nav=$("#fmNav");if(!view||!nav)return;
  var band=$("#filmsBand"),slide=band&&band.classList.contains("slide"),over=view.scrollWidth>view.clientWidth+6;
  nav.hidden=!(slide&&over);
  if(nav.hidden)return;
  var p=$('[data-d="-1"]',nav),n=$('[data-d="1"]',nav);
  p.disabled=view.scrollLeft<=3;n.disabled=view.scrollLeft+view.clientWidth>=view.scrollWidth-3;
}
(function(){
  var nav=$("#fmNav"),view=$("#fmView"),q=0;
  if(!nav||!view)return;
  $$(".fmn",nav).forEach(function(b){b.innerHTML=ico(b.getAttribute("data-d")==="-1"?"prev":"next")});
  nav.addEventListener("click",function(e){
    var b=e.target.closest("[data-d]");if(!b||b.disabled)return;
    view.scrollBy({left:(+b.getAttribute("data-d"))*Math.max(200,view.clientWidth*0.8),behavior:RM?"auto":"smooth"});
  });
  view.addEventListener("scroll",function(){if(q)return;q=requestAnimationFrame(function(){q=0;fmNavSync()})},{passive:true});
})();
function buildFilmStrip(){
  if(!filmStripShow())return;
  var view=$("#fmView"),tick=$("#fmTick"),band=$("#filmsBand"),max=+FCFG.max||0,idx=FL.map(function(_,i){return i});
  if(max>0)idx=idx.slice(0,max);
  if(!view||!view.offsetWidth)return;
  function group(dup){return '<div class="fmg"'+(dup?' aria-hidden="true"':'')+'>'+idx.map(function(i){return stripCard(FL[i],i,dup)}).join("")+'</div>'}
  var roll=idx.length>=(+FCFG.rollFrom||5)||(fmPhone()&&FCFG.rollOnPhone!==false);
  band.classList.toggle("roll",roll);band.classList.toggle("slide",!roll);
  tick.style.animation="none";
  if(!roll){
    view.scrollLeft=0;
    tick.style.removeProperty("--dur");
    tick.innerHTML=group(false);
    fillThumbs(tick,960);
    fmW=view.offsetWidth;fmNavSync();
    return;
  }
  view.scrollLeft=0;
  tick.innerHTML=group(false);
  var gw=tick.firstChild.offsetWidth||1,reps=Math.max(1,Math.ceil(view.offsetWidth/gw)),one="";
  for(var i=0;i<reps;i++)one+=group(false);
  tick.innerHTML='<div class="fmgs">'+one+'</div><div class="fmgs" aria-hidden="true">'+one.replace(/<button /g,'<button tabindex="-1" ')+'</div>';
  var hw=tick.firstChild.offsetWidth||gw;
  tick.style.setProperty("--dur",(hw/Math.max(10,+FCFG.speed||40)).toFixed(1)+"s");
  tick.style.animation="";
  fillThumbs(tick,960);
  fmW=view.offsetWidth;fmNavSync();
}
if("IntersectionObserver" in window){var fmBand=$("#filmsBand");if(fmBand)new IntersectionObserver(function(es){fmBand.classList.toggle("away",!es[0].isIntersecting)}).observe(fmBand)}
(function(){var t;window.addEventListener("resize",function(){clearTimeout(t);t=setTimeout(function(){var v=$("#fmView");if(v&&v.offsetWidth&&Math.abs(v.offsetWidth-fmW)>24)buildFilmStrip()},250)},{passive:true})})();
filmStripShow();
