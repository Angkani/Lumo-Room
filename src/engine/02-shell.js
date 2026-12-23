/* ---- brand, hero media, contact ---- */
(function(){
  applyLogo();
  var fl=CONFIG.logoDark||CONFIG.logo;
  if(fl){var f=$("#footImg");f.className=(CONFIG.logoMono&&!CONFIG.logoDark)?"mono-d":"";loadInto(f,imgSrcs(fl,400,true),null,function(){f.hidden=false})}
  var hasMedia=false;
  if(CONFIG.heroPhoto){var h=$("#heroImg");hasMedia=true;loadInto(h,imgSrcs(CONFIG.heroPhoto,Math.max(960,Math.min(2560,Math.ceil((window.innerWidth*Math.min(window.devicePixelRatio||1,2))/320)*320))),null,function(){h.hidden=false})}
  if(CONFIG.heroVideo){
    var v=$("#heroVid"),vs=videoSrcs(CONFIG.heroVideo),k=0;hasMedia=true;
    v.muted=true;
    v.addEventListener("playing",function(){v.hidden=false});
    v.addEventListener("error",function(){k++;if(k<vs.length){v.src=vs[k];v.load();var p=v.play();if(p&&p.catch)p.catch(function(){})}});
    if(vs.length){v.src=vs[0];if(!RM){var p=v.play();if(p&&p.catch)p.catch(function(){})}}
  }
  if(hasMedia)$("#photoNote").hidden=true;
  var tel=String(CONFIG.phone||"").replace(/[^\d+]/g,"");
  $$("[data-cfg]").forEach(function(n){var k=n.getAttribute("data-cfg");
    if(k==="email")n.innerHTML=CONFIG.email?'<a href="mailto:'+esc(CONFIG.email)+'">'+esc(CONFIG.email)+'</a>':'';
    else if(k==="phone")n.innerHTML=CONFIG.phone?'<a href="tel:'+esc(tel)+'">'+esc(CONFIG.phone)+'</a><a href="viber://chat?number='+encodeURIComponent(tel)+'" target="_blank" rel="noopener">Viber</a>':'';
    else if(k==="address")n.textContent=CONFIG.address||"";
    else if(k==="phoneText")n.textContent=CONFIG.phone;
    else if(k==="emailText")n.textContent=CONFIG.email;
  });
  $$("li.fli").forEach(function(li){var c=li.querySelector("[data-cfg]");if(c&&!c.textContent.trim())li.hidden=true});
  var sh="",sc=CONFIG.social||{};
  Object.keys(sc).forEach(function(k){
    var u=String(sc[k]||"").trim(); if(!u)return;
    if(!/^[a-z][a-z0-9+.-]*:/i.test(u))u="https://"+u;
    var nm=IC_NAME[k.toLowerCase()]||(k.charAt(0).toUpperCase()+k.slice(1));
    sh+='<a href="'+esc(u)+'" target="_blank" rel="noopener" aria-label="'+esc(nm)+'" title="'+esc(nm)+'">'+bico(k)+'</a>';
  });
  $("#soc").innerHTML=sh;$("#soc").hidden=!sh;var ds=$("#dsoc");if(ds){ds.innerHTML=sh;ds.hidden=!sh}upgradeIcons();
  $("#callLink").href="tel:"+tel;
  $("#viberLink").href="viber://chat?number="+encodeURIComponent(tel);
  $("#phoneNote").textContent="If Call or Viber does not open on this device, copy the number above.";
})();

/* ---- the rolling bar ---- */
function tickList(){
  var T=CONFIG.ticker||{}, list=[];
  if(T.ids&&T.ids.length){list=T.ids.map(projById).filter(Boolean)}
  else{
    list=PROJECTS.filter(function(p){return p.recent});
    if(!list.length)list=PROJECTS.slice().sort(function(a,b){return a.date<b.date?1:-1}).slice(0,5);
  }
  return list;
}
var TL=tickList();
function buildTicker(){
  var T=CONFIG.ticker||{}, tick=$("#tick"), view=tick.parentNode;
  /* the left end of the bar is a notification bell. Set ticker.icon:"" in site.js to bring the word (ticker.label) back instead. */
  var tl=$("#tickLabel");
  if(T.icon===""){tl.textContent=T.label||"Latest"}
  else{tl.classList.add("ic");tl.innerHTML=ico(T.icon||"bell");tl.parentNode.setAttribute("title",T.label||"Latest")}
  if(!TL.length){$(".ticker").hidden=true;return}
  function group(dup){
    return '<div class="tg"'+(dup?' aria-hidden="true"':'')+'>'+TL.map(function(p){
      return '<button class="ti" type="button" data-open="'+esc(p.id)+'"'+(dup?' tabindex="-1"':'')+'><span class="tb">'+esc(p.badge||T.badge||"New album")+'</span><span class="tt">'+esc(p.title)+'</span><span class="td">'+fmt(p.date)+'</span></button><span class="ts" aria-hidden="true"></span>';
    }).join("")+'</div>';
  }
  tick.style.animation="none";
  tick.innerHTML=group(false);
  var gw=tick.firstChild.offsetWidth||1, reps=Math.max(1,Math.ceil((view.offsetWidth||1200)/gw)), one="";
  for(var i=0;i<reps;i++)one+=group(false);
  tick.innerHTML='<div class="tgs">'+one+'</div><div class="tgs" aria-hidden="true">'+one.replace(/<button /g,'<button tabindex="-1" ')+'</div>';
  $$(".tgs",tick).forEach(function(g){g.style.display="flex";g.style.flex="none"});
  var hw=tick.firstChild.offsetWidth||gw;
  tick.style.setProperty("--dur",(hw/Math.max(10,(T.speed||50))).toFixed(1)+"s");
  tick.style.animation="";
  tickW=view.offsetWidth;
}
var tickOff=false,tickLast="",tickW=0;
buildTicker();
if("IntersectionObserver" in window){var tkEl=$(".ticker");new IntersectionObserver(function(es){tkEl.classList.toggle("away",!es[0].isIntersecting)}).observe(tkEl)}
(function(){
  var tk=$(".ticker"),key=TL.length?String(TL[0].id):"";
  
  $("#tickX").addEventListener("click",function(){tickOff=true;tickSync()});
})();
var topEl=$("#top"),fMenu=$("#fMenu"),topCmp=false,topBusy=false;
function setStick(){
  var n=$(".nav"),nh=n.offsetHeight,st=document.documentElement.style;
  st.setProperty("--navh",nh+"px");
  st.setProperty("--stickh",(topCmp?0:nh)+"px");
  n.inert=topCmp;
}
/* the rolling bar belongs to Home and Catalog only, and it scrolls away with the page */
function tickSync(){
  if(currentView!==tickLast){tickLast=currentView;tickOff=false}
  var tk=$(".ticker"),want=!tickOff&&TL.length>0&&(currentView==="home"||currentView==="catalog"),was=tk.hidden;
  tk.hidden=!want;
  if(was&&want)buildTicker();
}
function topUpdate(){
  topBusy=false;
  var y=window.pageYOffset||document.documentElement.scrollTop||0;
  var want=topCmp?y>60:y>160;
  if(want===topCmp)return;
  topCmp=want;
  topEl.classList.toggle("compact",want);
  fMenu.classList.toggle("show",want);fMenu.inert=!want;
  setStick();
}
window.addEventListener("scroll",function(){if(topBusy)return;topBusy=true;requestAnimationFrame(topUpdate)},{passive:true});
setStick();topUpdate();
window.addEventListener("load",function(){setStick();topUpdate()});
if(window.ResizeObserver){var ro=new ResizeObserver(setStick);ro.observe($(".nav"));ro.observe($(".ticker"))}
var rzT,rzS=0;window.addEventListener("resize",function(){if(!rzS)rzS=requestAnimationFrame(function(){rzS=0;setStick()});clearTimeout(rzT);rzT=setTimeout(function(){var w=$(".tickview").offsetWidth;if(Math.abs(w-tickW)>24)buildTicker()},250)},{passive:true});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(buildTicker);

/* toast */
var toast=$("#toast"), toasted=false;
function showToast(){var p=TL[0];if(!p)return;$("#toastText").innerHTML='<span>'+esc(p.badge||(CONFIG.ticker&&CONFIG.ticker.badge)||"New album")+'</span>'+esc(p.title)+' &middot; '+fmt(p.date);toast.hidden=false;setTimeout(function(){toast.hidden=true},10000)}
$("#toastX").addEventListener("click",function(){toast.hidden=true});
