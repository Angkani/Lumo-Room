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
  /* the big film at the top of the Films page: the newest one by default, or the film chosen in the admin (films.topVideo = that film's file). */
  var tv=FCFG.topVideo,pin=false;
  if(tv){for(var k=0;k<out.length;k++)if(out[k].video===tv){var t=out.splice(k,1)[0];out.unshift(t);pin=true;break}}
  out.forEach(function(f,i){f._top=(i===0&&pin)});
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

/* ---- album page: the film comes first, right under the title ----
   More than one film: the long pill of the active film fills up like a loading bar (CONFIG.films.autoSeconds, default 5 s); when it is full the next
   film slides in, its pill takes over and fills again, and after the last film it starts from the first. It stops while the pointer is over the picture,
   while a button inside has keyboard focus, while the film player is open, while the picture is off screen or the tab is hidden, and it does not run at all
   when the visitor asked their device for reduced motion. On a phone the picture can be swiped left and right. */
function autoSecs(){var n=FCFG.autoSeconds;n=(n==null)?5:+n;return n>0?Math.min(60,Math.max(2,n)):0}
function avBlock(p){
  var fl=projFilms(p);if(!fl.length)return "";
  var two=fl.length>1,cnt=fl.length>7,h='<div class="avid'+(two?' two':'')+'" id="avid" data-i="0" role="group" aria-label="Film">';
  h+='<div class="avimgs">'+fl.map(function(f,i){return '<span class="avimg'+(i?'':' on')+'" data-i="'+i+'"></span>'}).join("")+'</div><span class="avshade" aria-hidden="true"></span>';
  h+='<button class="avplay" type="button" aria-label="Play film: '+esc(fl[0].title)+'"><span class="avgo" aria-hidden="true">'+ico("play")+'</span></button>';
  h+='<div class="avcap">'+fl.map(function(f,i){return '<span class="avc'+(i?'':' on')+'" data-i="'+i+'"><span class="avk mono">'+(two?'Film '+(i+1)+' of '+fl.length:'Film')+'</span><b>'+esc(f.title)+'</b></span>'}).join("")+'</div>';
  if(two&&!cnt)h+='<div class="avsw" role="tablist" aria-label="Choose a film">'+fl.map(function(f,i){return '<button class="avd'+(i?'':' on')+'" type="button" role="tab" aria-selected="'+(i?'false':'true')+'" data-i="'+i+'" aria-label="'+esc(f.title)+'"></button>'}).join("")+'</div>';
  /* a lot of films: dots would crowd the picture, so a small counter with two arrows takes their place (its thin line underneath is the timer) */
  if(cnt)h+='<div class="avsw cnt" role="group" aria-label="Choose a film"><button class="avn" type="button" data-d="-1" aria-label="Previous film">'+ico("prev")+'</button><span class="avct mono" aria-live="polite"><b>01</b> / '+pad2(fl.length)+'</span><button class="avn" type="button" data-d="1" aria-label="Next film">'+ico("next")+'</button><i class="avbar" aria-hidden="true"><b></b></i></div>';
  return h+'</div>';
}
function avInit(p){
  var box=$("#avid");if(!box)return;
  var fl=projFilms(p),cur=0,secs=(!RM&&fl.length>1)?autoSecs():0,bar=$(".avbar",box);
  $$(".avimg",box).forEach(function(s,i){
    var im=new Image();im.alt="";
    loadInto(im,filmThumbs(fl[i],1920),function(){s.classList.add("bad")},function(){s.classList.add("ld")});
    s.appendChild(im);
  });
  function restartBar(){if(!bar)return;bar.classList.remove("run");void bar.offsetWidth;bar.classList.add("run")}
  function set(i){
    i=(i+fl.length)%fl.length;if(i===cur)return;cur=i;
    box.setAttribute("data-i",i);
    $$(".avimg,.avc,.avd",box).forEach(function(n){var on=+n.getAttribute("data-i")===i;n.classList.toggle("on",on);if(n.classList.contains("avd"))n.setAttribute("aria-selected",on?"true":"false")});
    var ct=$(".avct b",box);if(ct)ct.textContent=pad2(i+1);
    $(".avplay",box).setAttribute("aria-label","Play film: "+fl[i].title);
    restartBar();
  }
  box.addEventListener("click",function(e){
    var d=e.target.closest(".avd");
    if(d){set(+d.getAttribute("data-i"));return}
    var n=e.target.closest(".avn");
    if(n){set(cur+(+n.getAttribute("data-d")));return}
    if(box._sw){box._sw=0;return}
    if(e.target.closest(".avplay"))openFilm(fl,cur);
  });
  if(fl.length<2)return;
  var sw=$(".avsw",box);
  sw.addEventListener("keydown",function(e){
    if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();set(cur+(e.key==="ArrowRight"?1:-1));var t=$(".avd.on",box);if(t)t.focus()}
  });

  /* ---- the timer: the pill (or the thin line, for many films) is the clock, so what you see is exactly when the switch happens ---- */
  if(secs){
    box.classList.add("auto");box.style.setProperty("--ap",secs+"s");
    if(bar)bar.classList.add("run");
    var seen=true,gone=false;
    function hold(){if(!box.isConnected){gone=true;return}box.classList.toggle("hold",!seen||document.hidden||!vp.hidden)}
    box.addEventListener("animationend",function(e){
      if(e.animationName!=="avfill"||!box.classList.contains("auto")||box.classList.contains("hold"))return;
      set(cur+1);
    });
    if("IntersectionObserver" in window){
      /* "on screen" = enough of the picture is showing to count it (a big picture on a short window only has its top part in view) */
      var steps=[];for(var k=0;k<=20;k++)steps.push(k/20);
      var io=new IntersectionObserver(function(es){
        var en=es[es.length-1],vh=window.innerHeight||800;
        seen=en.isIntersecting&&en.intersectionRect.height>=Math.min(en.boundingClientRect.height*0.4,vh*0.28);
        hold();if(gone)io.disconnect();
      },{threshold:steps});io.observe(box);
    }
    /* a keyboard visitor working the switcher: the timer waits while focus is on it */
    sw.addEventListener("focusin",function(e){if(!RESTORING&&e.target.matches&&e.target.matches(":focus-visible"))box.classList.add("kbf")});
    sw.addEventListener("focusout",function(){box.classList.remove("kbf")});
    document.addEventListener("visibilitychange",function(){hold()});
    if(window.MutationObserver){var mo=new MutationObserver(function(){hold();if(gone)mo.disconnect()});mo.observe(vp,{attributes:true,attributeFilter:["hidden"]})}
    hold();
  }

  /* ---- swipe (touch and pen): the picture follows the finger a little, and lets go to the next or the previous film ---- */
  var X=null,imgs=$(".avimgs",box);
  function swEnd(e){
    if(!X||e.pointerId!==X.id)return;
    var x=X;X=null;box.classList.remove("touch","drag");imgs.style.transform="";
    if(!x.lock)return;
    var dx=x.dx,v=Math.abs(dx)/Math.max(1,Date.now()-x.t);
    if(e.type!=="pointercancel"&&(Math.abs(dx)>Math.max(40,box.clientWidth*0.12)||(Math.abs(dx)>24&&v>0.45)))set(cur+(dx<0?1:-1));
    box._sw=1;setTimeout(function(){box._sw=0},350);
  }
  box.addEventListener("pointerdown",function(e){
    if(e.pointerType==="mouse"||e.target.closest(".avsw"))return;
    X={id:e.pointerId,x:e.clientX,y:e.clientY,t:Date.now(),dx:0,lock:false};box._sw=0;box.classList.add("touch");
  });
  box.addEventListener("pointermove",function(e){
    if(!X||e.pointerId!==X.id)return;
    var dx=e.clientX-X.x,dy=e.clientY-X.y;
    if(!X.lock){
      if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.2){X.lock=true;box.classList.add("drag");try{box.setPointerCapture(e.pointerId)}catch(_){}}
      else if(Math.abs(dy)>12){X=null;box.classList.remove("touch")}
      return;
    }
    X.dx=dx;imgs.style.transform="translate3d("+(dx*0.32).toFixed(1)+"px,0,0)";
  });
  box.addEventListener("pointerup",swEnd);box.addEventListener("pointercancel",swEnd);
}

/* ---- Films page ---- */
function filmCard(f,i){
  var m=filmMeta(f),lead=i===0;
  return '<button class="fcard'+(lead?' fstar':'')+'" type="button" data-film="'+i+'" aria-label="Play film: '+esc(f.title)+'">'+
    '<span class="fcimg" data-fi="'+i+'"><span class="fcgo" aria-hidden="true">'+ico("play")+'</span></span>'+
    '<span class="fct">'+(lead?'<span class="fkick mono">'+(f._top?'Featured film':'Latest film')+'</span>':'')+'<b>'+esc(f.title)+'</b>'+(m?'<span>'+esc(m)+'</span>':'')+'</span></button>';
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
  fillThumbs(g,1920);
  swap(g);
}
document.addEventListener("click",function(e){var c=e.target.closest("[data-film]");if(c){e.preventDefault();playFilm(FL[+c.getAttribute("data-film")])}});

/* ---- Home: the "Featured films" strip ----
   Few films: a quiet row you slide (drag it with the mouse, swipe, trackpad). There are no arrow buttons.
   Many films (CONFIG.films.rollFrom, default 5), and always on a phone (rollOnPhone): the strip rolls by itself, and the visitor can always take over:
     - the mouse over it stops it (it eases to a halt), moving away lets it roll on again
     - drag it with the mouse, swipe it with a finger, or use the trackpad / sideways wheel; it coasts to a stop
     - tabbing to a film stops it and brings that film into view
     - after a drag or a swipe it waits a moment before rolling again, so the film you were reaching for can be tapped
   It is endless: the list is laid out twice and the position wraps around. */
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
function fmPhone(){return !!(window.matchMedia&&matchMedia("(max-width:820px)").matches)}

/* the roller: position, coasting speed, the speed of the self-roll (eased in and out), and what is holding it still */
var FR={on:false,raf:0,last:0,pos:0,W:0,a:0,v:0,hold:0,drag:null,tw:null,hover:false,focus:false,away:false,suppress:0};
function frNow(){return window.performance&&performance.now?performance.now():Date.now()}
function frMod(x){var W=FR.W;return W>0?((x%W)+W)%W:x}
function frApply(){var t=$("#fmTick");if(t)t.style.transform="translate3d("+(-frMod(FR.pos)).toFixed(2)+"px,0,0)"}
function frStop(){if(FR.raf){cancelAnimationFrame(FR.raf);FR.raf=0}FR.last=0}
function frStart(){if(!FR.on||FR.raf||FR.away||document.hidden)return;FR.last=0;FR.raf=requestAnimationFrame(frTick)}
function frTick(now){
  FR.raf=0;if(!FR.on)return;
  var dt=FR.last?Math.min(64,now-FR.last):16;FR.last=now;
  if(FR.tw){
    var k=Math.min(1,(now-FR.tw.t0)/FR.tw.d),e=1-Math.pow(1-k,3);
    FR.pos=FR.tw.from+(FR.tw.to-FR.tw.from)*e;
    if(k>=1){FR.tw=null;FR.pos=frMod(FR.pos);FR.a=0}
  }else if(!FR.drag){
    var still=FR.hover||FR.focus||frNow()<FR.hold||RM;
    var target=still?0:Math.max(10,+FCFG.speed||40)/1000;                 /* pixels per millisecond */
    FR.a+=(target-FR.a)*(1-Math.exp(-dt/280));
    FR.pos=frMod(FR.pos+(FR.a+FR.v)*dt);
    FR.v*=Math.exp(-dt/260);if(Math.abs(FR.v)<0.01)FR.v=0;
  }
  frApply();
  FR.raf=requestAnimationFrame(frTick);
}
(function(){
  var view=$("#fmView"),SD=null;
  if(!view)return;
  view.addEventListener("scroll",function(){
    if(FR.on&&view.scrollLeft!==0)view.scrollLeft=0;   /* the rolling strip moves by transform; the browser must not also scroll it */
  },{passive:true});

  /* hovering stops it (mouse only: on a touch screen a tap would leave it stuck "hovered") */
  view.addEventListener("pointerenter",function(e){if(e.pointerType==="mouse")FR.hover=true});
  view.addEventListener("pointerleave",function(e){if(e.pointerType==="mouse"){FR.hover=false;if(!FR.drag)FR.hold=Math.max(FR.hold,frNow()+250)}});
  /* drag with a mouse, swipe with a finger */
  view.addEventListener("pointerdown",function(e){
    /* the few-films row: a finger scrolls it by itself, a mouse drags it (there are no arrow buttons) */
    if(!FR.on){
      if(e.pointerType==="mouse"&&e.button===0&&view.scrollWidth>view.clientWidth+6)SD={id:e.pointerId,x:e.clientX,l:view.scrollLeft,lock:false};
      return;
    }
    if(e.pointerType==="mouse"&&e.button!==0)return;
    FR.drag={id:e.pointerId,x:e.clientX,y:e.clientY,p:frMod(FR.pos),lx:e.clientX,lt:frNow(),vx:0,lock:false,type:e.pointerType};FR.tw=null;FR.v=0;
  });
  view.addEventListener("pointermove",function(e){
    if(SD&&e.pointerId===SD.id){
      var sx=e.clientX-SD.x;
      if(!SD.lock&&Math.abs(sx)>6){SD.lock=true;try{view.setPointerCapture(e.pointerId)}catch(_){}view.classList.add("grab");view.style.scrollSnapType="none"}
      if(SD.lock)view.scrollLeft=SD.l-sx;
      return;
    }
    var d=FR.drag;if(!d||e.pointerId!==d.id)return;
    var dx=e.clientX-d.x,dy=e.clientY-d.y;
    if(!d.lock){
      if(Math.abs(dx)>6&&Math.abs(dx)>=Math.abs(dy)){d.lock=true;try{view.setPointerCapture(e.pointerId)}catch(_){}view.classList.add("grab")}
      else{if(e.pointerType!=="mouse"&&Math.abs(dy)>10)FR.drag=null;return}   /* going up or down: leave it to the page to scroll */
    }
    var now=frNow(),dt=now-d.lt;
    if(dt>0)d.vx=d.vx*0.6+((d.lx-e.clientX)/dt)*0.4;
    d.lx=e.clientX;d.lt=now;FR.pos=d.p-dx;
  });
  function up(e){
    if(SD&&e.pointerId===SD.id){
      var was=SD.lock;SD=null;view.classList.remove("grab");view.style.scrollSnapType="";
      if(was)FR.suppress=frNow()+350;
      return;
    }
    var d=FR.drag;if(!d||e.pointerId!==d.id)return;
    FR.drag=null;view.classList.remove("grab");
    if(!d.lock)return;
    var idle=frNow()-d.lt;
    FR.v=(e.type==="pointercancel"||idle>90)?0:Math.max(-2.2,Math.min(2.2,d.vx));
    FR.hold=frNow()+(d.type==="mouse"?700:2600);
    FR.suppress=frNow()+350;
  }
  view.addEventListener("pointerup",up);view.addEventListener("pointercancel",up);
  /* the click that ends a drag must not open a film */
  view.addEventListener("click",function(e){if(FR.suppress&&frNow()<FR.suppress){e.preventDefault();e.stopPropagation()}},true);
  view.addEventListener("dragstart",function(e){e.preventDefault()});
  /* trackpad / sideways wheel: moves the strip. Up-and-down scrolling still scrolls the page. */
  view.addEventListener("wheel",function(e){
    if(!FR.on)return;
    var ax=Math.abs(e.deltaX),ay=Math.abs(e.deltaY);
    if(ax>ay&&ax>0){e.preventDefault();FR.tw=null;FR.v=0;FR.pos=frMod(FR.pos)+e.deltaX;FR.hold=frNow()+1800;frStart()}
  },{passive:false});
  /* keyboard: a film that gets keyboard focus stops the strip and is brought into view. It is the real card that is brought in (not its copy in the
     second half), so the focus ring is on something the visitor can see. A mouse click that focuses a card does not hold the strip. */
  view.addEventListener("focusin",function(e){
    var c=e.target.closest&&e.target.closest(".fmc");if(!c||!FR.on)return;
    if(c.matches&&c.matches(":focus-visible")===false)return;
    FR.focus=true;FR.v=0;
    var vr=view.getBoundingClientRect(),cr=c.getBoundingClientRect();
    if(cr.left<vr.left+2||cr.right>vr.right-2){
      var cur=frMod(FR.pos),x=cr.left-$("#fmTick").getBoundingClientRect().left;   /* where the card sits along the strip, whatever the strip's current offset */
      var to=Math.max(0,Math.min(FR.W||0,x-(view.clientWidth-c.offsetWidth)/2));
      FR.tw={from:cur,to:to,t0:frNow(),d:RM?1:Math.min(900,380+Math.abs(to-cur)/5)};frStart();
    }
    view.scrollLeft=0;
  });
  view.addEventListener("focusout",function(){FR.focus=false;FR.hold=Math.max(FR.hold,frNow()+1200)});
})();
/* a row that is wider than the screen can be dragged with the mouse: say so with the grab cursor */
function slideCan(){var v=$("#fmView");if(v)v.classList.toggle("can",!FR.on&&v.scrollWidth>v.clientWidth+6)}
function buildFilmStrip(){
  if(!filmStripShow())return;
  var view=$("#fmView"),tick=$("#fmTick"),band=$("#filmsBand"),max=+FCFG.max||0,idx=FL.map(function(_,i){return i});
  if(max>0)idx=idx.slice(0,max);
  if(!view||!view.offsetWidth)return;
  function group(dup){return '<div class="fmg"'+(dup?' aria-hidden="true"':'')+'>'+idx.map(function(i){return stripCard(FL[i],i,dup)}).join("")+'</div>'}
  /* reduced motion: nothing rolls by itself, so the strip stays a plain row you slide */
  var roll=!RM&&(idx.length>=(+FCFG.rollFrom||5)||(fmPhone()&&FCFG.rollOnPhone!==false));
  FR.on=false;frStop();FR.a=0;FR.v=0;FR.tw=null;FR.drag=null;
  band.classList.toggle("roll",roll);band.classList.toggle("slide",!roll);
  tick.style.animation="none";tick.style.transform="";
  view.scrollLeft=0;
  if(!roll){
    tick.innerHTML=group(false);
    fillThumbs(tick,960);
    fmW=view.offsetWidth;slideCan();
    return;
  }
  tick.innerHTML=group(false);
  var gw=tick.firstChild.getBoundingClientRect().width||1,reps=Math.max(1,Math.ceil(view.offsetWidth/gw)),one="";
  for(var i=0;i<reps;i++)one+=group(false);
  tick.innerHTML='<div class="fmgs">'+one+'</div><div class="fmgs" aria-hidden="true">'+one.replace(/<button /g,'<button tabindex="-1" ')+'</div>';
  FR.W=tick.children[1].getBoundingClientRect().left-tick.children[0].getBoundingClientRect().left;
  FR.pos=0;frApply();
  fillThumbs(tick,960);
  fmW=view.offsetWidth;
  FR.on=true;slideCan();frStart();
}
if("IntersectionObserver" in window){var fmBand=$("#filmsBand");if(fmBand)new IntersectionObserver(function(es){var on=es[0].isIntersecting;fmBand.classList.toggle("away",!on);FR.away=!on;if(on)frStart();else frStop()}).observe(fmBand)}
document.addEventListener("visibilitychange",function(){if(document.hidden)frStop();else frStart()});
(function(){var t;window.addEventListener("resize",function(){clearTimeout(t);t=setTimeout(function(){var v=$("#fmView");if(v&&v.offsetWidth&&Math.abs(v.offsetWidth-fmW)>24)buildFilmStrip()},250)},{passive:true})})();
filmStripShow();
