/* ---- brands: a slow rolling strip of the brands we have worked with or for, just above the footer ----
   Where the list comes from:  the admin (page "Brands") when the database is on, otherwise  CONFIG.brands.items  in src/content/site.js.
   No brands = no strip, nothing is left empty on the page. */
var BCFG=CONFIG.brands||{},BR=(BCFG.items||[]).filter(function(b){return b&&(b.name||b.logo)});
var brW=0;
/* a logo can be a Drive link or a file in the static folder (for example "brands/acme.svg") */
function brSrc(u,w){
  u=String(u||"").trim();if(!u)return [];
  if(/^(?!https?:|\/\/)[\w][\w ./-]*\.(svg|png|webp|jpe?g|gif|avif)$/i.test(u))return ["/"+u.replace(/^\/+/,"")];
  return imgSrcs(u,w||480,true);
}
function brMark(b,dup){
  var nm=esc(b.name||""),inner;
  if(b.logo){
    inner='<img class="brimg'+(b.logoDark?' l':'')+'" alt="'+(dup?'':nm)+'" data-u="'+esc(b.logo)+'" decoding="async">'+(b.logoDark?'<img class="brimg d" alt="" data-u="'+esc(b.logoDark)+'" decoding="async">':'')+'<span class="brw" hidden>'+nm+'</span>';
  }else inner='<span class="brw">'+nm+'</span>';
  var attrs=' class="bri'+(b.logo?'':' txt')+'"';
  if(b.url&&/^https:\/\//i.test(b.url))return '<a'+attrs+' href="'+esc(b.url)+'" target="_blank" rel="noopener noreferrer"'+(dup?' tabindex="-1"':'')+(b.name?' aria-label="'+nm+'"':'')+'>'+inner+'</a>';
  return '<span'+attrs+'>'+inner+'</span>';
}
function brLoad(root){
  $$("img.brimg[data-u]",root).forEach(function(im){
    if(im._b)return;im._b=1;
    var w=im.parentNode&&im.parentNode.querySelector(".brw");
    lazyNear(im,function(){loadInto(im,brSrc(im.getAttribute("data-u")),function(){im.hidden=true;if(w&&!im.classList.contains("d"))w.hidden=false},function(){im.classList.add("ld")})});
  });
}
function buildBrands(){
  var view=$("#brView"),tick=$("#brTick");
  if(!view||!view.offsetWidth)return;
  function group(dup){return '<div class="brg"'+(dup?' aria-hidden="true"':'')+'>'+BR.map(function(b){return brMark(b,dup)}).join("")+'</div>'}
  tick.style.animation="none";
  tick.innerHTML=group(false);
  var gw=tick.firstChild.offsetWidth||1,reps=Math.max(1,Math.ceil(view.offsetWidth/gw)),one="";
  for(var i=0;i<reps;i++)one+=group(false);
  tick.innerHTML='<div class="brgs">'+one+'</div><div class="brgs" aria-hidden="true">'+one+'</div>';
  var hw=tick.firstChild.offsetWidth||gw;
  tick.style.setProperty("--dur",(hw/Math.max(8,+BCFG.speed||28)).toFixed(1)+"s");
  tick.style.animation="";
  brLoad(tick);
  brW=view.offsetWidth;
}
var brBuilt=false;
function brandsSync(){
  var b=$("#brands");if(!b)return;
  var pages=BCFG.pages||["home","catalog","films"],want=BR.length>0&&pages.indexOf(currentView)>-1,was=b.hidden;
  b.hidden=!want;
  if(want&&(was||!brBuilt)){$("#brLab").textContent=BCFG.label||"Brands we have worked with";buildBrands();brBuilt=true}
}
if("IntersectionObserver" in window){var brEl=$("#brands");if(brEl)new IntersectionObserver(function(es){brEl.classList.toggle("away",!es[0].isIntersecting)}).observe(brEl)}
(function(){var t;window.addEventListener("resize",function(){clearTimeout(t);t=setTimeout(function(){var v=$("#brView");if(v&&v.offsetWidth&&Math.abs(v.offsetWidth-brW)>24)buildBrands()},250)},{passive:true})})();
