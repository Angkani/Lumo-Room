/* ---- film player: a full-screen theatre. The picture fills the screen, an info bar sits underneath. ----
   Opened from an album page, from the "Featured films" strip on Home and from the Films page: openFilm(list, index).
   A "film" is   { video, title, thumb, kick, project, label, url }   (built by the helpers in 14-films.js).
   The bar shows the title, where the film is from, and a "Now playing" list: the project's other film if there is one,
   otherwise the project's photos. Space plays and pauses, arrows skip 5 seconds, M mutes, F goes full screen, Esc closes. */
var vp=$("#vp"),vv=$("#vpVid"),vpMain=$("#vpMain"),vpSeek=$("#vpSeek"),vpS={list:[],i:0,focus:null,srcs:[],k:0,idle:0,drag:false,on:false};
function tcFmt(s){s=Math.max(0,Math.floor(s||0));var h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+":"+pad2(m):pad2(m))+":"+pad2(x)}
function filmThumb(f,w){return imgSrcs(f.thumb||f.video,w||800)}
function vpIcon(btn,name){btn.innerHTML=ico(name)}

function vpPlay(){var p=vv.play();if(p&&p.catch)p.catch(function(){})}
function vpToggle(){if(vp.classList.contains("err"))return;if(vv.paused||vv.ended)vpPlay();else vv.pause()}
function vpWake(){
  vp.classList.remove("idle");clearTimeout(vpS.idle);
  if(vp.classList.contains("playing")&&!vpS.drag)vpS.idle=setTimeout(function(){if(!vpMain.contains(document.activeElement)||document.activeElement===vv)vp.classList.add("idle")},2600);
}
function vpFail(){
  vp.classList.remove("loading","playing");vp.classList.add("err");
  var f=vpS.list[vpS.i],pg=f&&videoPage(f.video),a=$("#vpDrive");
  if(pg){a.href=pg;a.hidden=false}else a.hidden=true;
}
function vpProgress(){
  var d=vv.duration||0,t=vv.currentTime||0,pc=d?Math.min(100,t/d*100):0;
  $("#vpTc").textContent=tcFmt(t)+" / "+tcFmt(d);
  if(!vpS.drag){vpSeek.value=d?Math.round(t/d*1000):0}
  vpSeek.style.setProperty("--p",(d?(vpSeek.value/10):0)+"%");
  var cur=$(".vpt.on .vptp");if(cur)cur.style.width=pc+"%";
}
function vpLoad(i){
  var f=vpS.list[i];if(!f)return;
  vpS.i=i;vpS.srcs=videoSrcs(f.video);vpS.k=0;
  vp.classList.remove("ended","err","playing");vp.classList.add("loading");
  var ps=filmThumb(f,1600);vv.poster=ps[0]||"";
  vv.removeAttribute("src");
  $("#vpT").textContent=f.title;
  $("#vpK").textContent=f.kick||"Film";
  var box=$("#vpFromBox"),nm=$("#vpFromN"),ln=$("#vpFrom"),lt=$("#vpFromT");
  ln.hidden=true;["data-vgo","target","rel","href"].forEach(function(a){ln.removeAttribute(a)});
  if(f.project){
    nm.textContent=f.project.title;ln.setAttribute("href","#album/"+f.project.id);ln.setAttribute("data-vgo",f.project.id);lt.textContent="View project";ln.hidden=false;box.hidden=false;
  }else if(f.label||f.url){
    nm.textContent=f.label||"";
    if(f.url){ln.href=f.url;ln.target="_blank";ln.rel="noopener";lt.textContent="Watch more";ln.hidden=false}
    box.hidden=false;
  }else box.hidden=true;
  vpSeek.value=0;vpProgress();vpSide();
  if(!vpS.srcs.length){vpFail();return}
  vv.preload="auto";vv.src=vpS.srcs[0];vpPlay();
}
/* the right-hand side of the bar: the project's films when there is more than one, else the project's photos */
function vpSide(){
  var f=vpS.list[vpS.i],box=$("#vpList"),side=$("#vpNp"),h="",photos=[];
  box.innerHTML="";
  if(vpS.list.length>1){
    $("#vpNl").textContent="Now playing";
    vpS.list.forEach(function(x,j){
      h+='<button class="vpt'+(j===vpS.i?' on':'')+'" type="button" data-vi="'+j+'"'+(j===vpS.i?' aria-current="true"':'')+' aria-label="'+(j===vpS.i?'Now playing: ':'Play ')+esc(x.title)+'"><span class="vpti"><i class="vptp"></i></span><span class="vptx">'+esc(x.title)+'</span></button>';
    });
    box.innerHTML=h;
    $$(".vpt",box).forEach(function(b,j){var im=new Image();im.alt="";loadInto(im,filmThumb(vpS.list[j],480),null,null);$(".vpti",b).appendChild(im)});
    side.hidden=false;
    var on=$(".vpt.on",box);if(on&&on.scrollIntoView&&box.scrollWidth>box.clientWidth)box.scrollLeft=Math.max(0,on.offsetLeft-box.offsetLeft-16);
    return;
  }
  photos=f&&f.project?uniqPhotos(f.project).slice(0,12):[];
  if(!photos.length){side.hidden=true;return}
  $("#vpNl").textContent="From the shoot";
  photos.forEach(function(u,j){
    var b=document.createElement("button");b.type="button";b.className="vpt ph";b.setAttribute("data-ph",j);b.setAttribute("aria-label","View photo "+(j+1));
    var w=document.createElement("span");w.className="vpti";var im=new Image();im.alt="";loadInto(im,imgSrcs(u,480),null,null);w.appendChild(im);b.appendChild(w);box.appendChild(b);
  });
  side.hidden=false;
}
var RESTORING=0;   /* true for a moment while focus is handed back after the player closes (so "keyboard focus" is not mistaken for the visitor using the keyboard) */
function openFilm(list,i){
  if(!list||!list[i])return;
  vpS.list=list.slice();vpS.focus=document.activeElement;vpS.on=true;
  showAnim(vp);lock();vp.classList.remove("idle");
  vpLoad(i);vp.focus();
}
function closeFilm(){
  if(!vpS.on)return;vpS.on=false;
  try{vv.pause()}catch(e){}
  var fs=document.fullscreenElement||document.webkitFullscreenElement;
  if(fs){try{(document.exitFullscreen||document.webkitExitFullscreen).call(document)}catch(e){}}
  clearTimeout(vpS.idle);
  hideAnim(vp,function(){
    vv.removeAttribute("src");vv.removeAttribute("poster");try{vv.load()}catch(e){}
    vp.classList.remove("playing","loading","ended","err","idle");
    unlock();if(vpS.focus&&vpS.focus.focus&&document.contains(vpS.focus)){RESTORING=1;try{vpS.focus.focus()}finally{RESTORING=0}}
  },420);
}

/* video events */
vv.addEventListener("error",function(){
  if(!vpS.on||!vv.getAttribute("src"))return;
  vpS.k++;
  if(vpS.k<vpS.srcs.length){vv.src=vpS.srcs[vpS.k];vv.load();vpPlay()}else vpFail();
});
vv.addEventListener("playing",function(){vp.classList.remove("loading","ended","err");vp.classList.add("playing");vpWake()});
vv.addEventListener("pause",function(){vp.classList.remove("playing");vp.classList.remove("idle");clearTimeout(vpS.idle)});
vv.addEventListener("waiting",function(){if(vpS.on&&!vp.classList.contains("err"))vp.classList.add("loading")});
vv.addEventListener("canplay",function(){vp.classList.remove("loading")});
vv.addEventListener("ended",function(){vp.classList.remove("playing","idle");vp.classList.add("ended");vpIcon($("#vpPlay"),"play")});
["timeupdate","durationchange","loadedmetadata"].forEach(function(n){vv.addEventListener(n,vpProgress)});
vv.addEventListener("play",function(){vpIcon($("#vpPlay"),"pause");$("#vpPlay").setAttribute("aria-label","Pause");vp.classList.remove("ended")});
vv.addEventListener("pause",function(){vpIcon($("#vpPlay"),"play");$("#vpPlay").setAttribute("aria-label","Play")});
vv.addEventListener("volumechange",function(){var m=vv.muted||vv.volume===0;vpIcon($("#vpMute"),m?"mute":"vol");$("#vpMute").setAttribute("aria-label",m?"Unmute":"Mute")});

/* controls */
vpIcon($("#vpPlay"),"play");vpIcon($("#vpMute"),"vol");vpIcon($("#vpFs"),"expand");vpIcon($("#vpBig"),"play");
$("#vpPlay").addEventListener("click",vpToggle);
$("#vpBig").addEventListener("click",function(){if(vv.ended)vv.currentTime=0;vpPlay()});
vv.addEventListener("click",vpToggle);
$("#vpMute").addEventListener("click",function(){vv.muted=!vv.muted;if(!vv.muted&&vv.volume===0)vv.volume=1});
function vpFull(){
  var fs=document.fullscreenElement||document.webkitFullscreenElement;
  if(fs){(document.exitFullscreen||document.webkitExitFullscreen).call(document);return}
  var el=vpMain;
  if(el.requestFullscreen)el.requestFullscreen().catch(function(){});
  else if(el.webkitRequestFullscreen)el.webkitRequestFullscreen();
  else if(vv.webkitEnterFullscreen)vv.webkitEnterFullscreen();
}
$("#vpFs").addEventListener("click",vpFull);
vpSeek.addEventListener("input",function(){vpS.drag=true;var d=vv.duration||0;if(d)vv.currentTime=vpSeek.value/1000*d;vpProgress()});
vpSeek.addEventListener("change",function(){vpS.drag=false;vpWake()});
vpSeek.addEventListener("pointerup",function(){vpS.drag=false});
["pointermove","pointerdown","touchstart"].forEach(function(n){vpMain.addEventListener(n,vpWake,{passive:true})});
vpMain.addEventListener("focusin",vpWake);
$("#vpClose").addEventListener("click",closeFilm);
/* the bar: switch film, open a photo, go to the project */
$("#vpList").addEventListener("click",function(e){
  var b=e.target.closest(".vpt");if(!b)return;
  if(b.hasAttribute("data-vi")){var j=+b.getAttribute("data-vi");if(j!==vpS.i)vpLoad(j);return}
  if(b.hasAttribute("data-ph")){var f=vpS.list[vpS.i];if(!f||!f.project)return;vv.pause();openLightbox(uniqPhotos(f.project),+b.getAttribute("data-ph"),f.project.title)}
});
$("#vpFrom").addEventListener("click",function(e){
  var id=this.getAttribute("data-vgo");if(!id)return;
  e.preventDefault();closeFilm();setTimeout(function(){go("album",id)},RM?0:260);
});
/* keyboard */
document.addEventListener("keydown",function(e){
  if(vp.hidden||!vpS.on||!$("#lb").hidden)return;
  var t=e.target,k=e.key,tag=t&&t.tagName;
  if(k==="Escape"){e.preventDefault();e.stopImmediatePropagation();closeFilm();return}
  if(k==="Tab"){
    var q=$$("button:not([disabled]):not([hidden]),a[href]:not([hidden]),input",vp).filter(function(x){return x.offsetParent!==null||x===document.activeElement});
    if(!q.length)return;var a=q[0],z=q[q.length-1];
    if(e.shiftKey&&(document.activeElement===a||!vp.contains(document.activeElement))){e.preventDefault();z.focus()}
    else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}
    return;
  }
  vpWake();
  if((k===" "||k==="k"||k==="K")&&tag!=="BUTTON"&&tag!=="A"&&tag!=="INPUT"){e.preventDefault();vpToggle()}
  else if((k==="ArrowRight"||k==="ArrowLeft")&&tag!=="INPUT"){e.preventDefault();vv.currentTime=Math.max(0,Math.min(vv.duration||1e9,(vv.currentTime||0)+(k==="ArrowRight"?5:-5)))}
  else if(k==="m"||k==="M"){vv.muted=!vv.muted}
  else if(k==="f"||k==="F"){vpFull()}
},false);
