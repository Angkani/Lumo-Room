/* ---- rental ---- */
var gearCat="All", picked={};
function visGear(){return GEAR.filter(function(g){return !GEAR_SHOW_STATUS.length||!g.status||GEAR_SHOW_STATUS.indexOf(g.status)>-1})}
function gearCatList(){
  var seen=[],i;
  visGear().forEach(function(g){if(g.cat&&seen.indexOf(g.cat)<0)seen.push(g.cat)});
  var out=GEAR_CAT_ORDER.filter(function(c){return seen.indexOf(c)>-1});
  seen.forEach(function(c){if(out.indexOf(c)<0)out.push(c)});
  return out;
}
var GL_ALL='<rect x="5" y="5" width="9" height="9" rx="2"/><rect x="18" y="5" width="9" height="9" rx="2"/><rect x="5" y="18" width="9" height="9" rx="2"/><rect x="18" y="18" width="9" height="9" rx="2"/>';
var GL_EXTRA={
 camera:'<rect x="3" y="8" width="26" height="17" rx="2"/><circle cx="16" cy="16.5" r="5"/><path d="M11 8l2-3h6l2 3"/>',
 lens:'<circle cx="16" cy="16" r="12"/><circle cx="16" cy="16" r="7"/><circle cx="16" cy="16" r="2.5"/>',
 light:'<rect x="5" y="4" width="22" height="14" rx="1.5"/><path d="M16 18v10M10 28h12"/>',
 flash:'<path d="M18 3L8 18h7l-2 11 11-16h-7z"/>',
 audio:'<rect x="12" y="3" width="8" height="16" rx="4"/><path d="M8 14a8 8 0 0 0 16 0M16 22v6M11 28h10"/>',
 support:'<rect x="11" y="3" width="10" height="4"/><path d="M16 7v8M16 15L7 29M16 15l9 14M16 15v14"/>',
 drone:'<circle cx="7" cy="7" r="3.5"/><circle cx="25" cy="7" r="3.5"/><circle cx="7" cy="25" r="3.5"/><circle cx="25" cy="25" r="3.5"/><rect x="12" y="12" width="8" height="8" rx="1.5"/><path d="M9.5 9.5l3 3M22.5 9.5l-3 3M9.5 22.5l3-3M22.5 22.5l-3-3"/>',
 power:'<rect x="5" y="9" width="20" height="14" rx="2"/><path d="M25 14h3v4h-3M13 13l-2 3h4l-2 3"/>',
 trigger:'<rect x="9" y="3" width="14" height="26" rx="2"/><circle cx="16" cy="12" r="3"/><path d="M13 21h6M13 25h6"/>',
 umbrella:'<path d="M16 4C8 4 4 11 4 15h24c0-4-4-11-12-11z"/><path d="M16 15v11a2.5 2.5 0 0 1-5 0"/>',
 prop:'<circle cx="16" cy="16" r="2.6"/><path d="M16 13.4c0-5 1.2-9 4-9s2.8 4-1 7M18.6 16c5 0 9 1.2 9 4s-4 2.8-7-1M16 18.6c0 5-1.2 9-4 9s-2.8-4 1-7M13.4 16c-5 0-9-1.2-9-4s4-2.8 7 1"/>',
 box:'<rect x="6" y="9" width="20" height="14" rx="2"/><path d="M6 14h20M13 9v14"/>'
};
function catIcon(c){
  var ci=(CONFIG.rental&&CONFIG.rental.catIcons)||{};
  if(ci[c]&&GL_EXTRA[ci[c]])return GL_EXTRA[ci[c]];            /* a glyph picked in the admin for this category */
  var n=String(c||"").toLowerCase();
  var map=[["drone accessor","prop"],["drone","drone"],["trigger","trigger"],["remote","trigger"],["flash","flash"],["speedl","flash"],["batter","power"],["power","power"],["lens","lens"],["camera","camera"],["modif","umbrella"],["light","light"],["audio","audio"],["mic","audio"],["sound","audio"],["support","support"],["stabil","support"],["tripod","support"],["grip","support"]];
  for(var i=0;i<map.length;i++)if(n.indexOf(map[i][0])>-1)return GL_EXTRA[map[i][1]];
  return GL_EXTRA.box;
}
function gearPhotos(g){var a=(g&&g.photos&&g.photos.length)?g.photos:((g&&g.photo)?[g.photo]:[]);return a.filter(Boolean)}
function gearById(id){return GEAR.filter(function(x){return x.id===id})[0]}

/* ---- filter rail: built from the categories in GEAR, so a new category shows up by itself ---- */
var railSig="";
function buildRail(){
  var box=$("#gearFilters"),cs=["All"].concat(gearCatList()),sig=cs.join("|");
  if(sig===railSig)return; railSig=sig;
  box.innerHTML=cs.map(function(c){
    var nm=c==="All"?"All gear":c;
    return '<button class="rb" type="button" data-gc="'+esc(c)+'" aria-pressed="false" aria-label="'+esc(nm)+'" title="'+esc(nm)+'"><svg viewBox="0 0 32 32" aria-hidden="true">'+(c==="All"?GL_ALL:catIcon(c))+'</svg><span class="rl">'+esc(nm)+'</span></button>';
  }).join("");
}
function syncRail(){
  buildRail();
  var box=$("#gearFilters"),act=null;
  $$(".rb",box).forEach(function(b){var on=b.getAttribute("data-gc")===gearCat;b.setAttribute("aria-pressed",String(on));if(on)act=b});
  clearTimeout(box._st);
  box._st=setTimeout(function(){if(act&&box.scrollWidth>box.clientWidth+2)box.scrollTo({left:Math.max(0,act.offsetLeft-24),behavior:RM?"auto":"smooth"})},RM?0:440);
}

/* ---- add / added button (gold only where it is the main action of a modal) ---- */
function addLabel(on,long){return on?ico("check")+"Added":ico("plus")+(long?"Add to list":"Add")}
function addCls(on,sm,long){return "btn"+(sm?" sm":"")+(on?" ink":(long?"":" ghost"))}
function addBtn(id,attr,sm,long){
  var g=gearById(id); if(!g||!gearFree(g))return "";
  var on=!!picked[id];
  return '<button class="'+addCls(on,sm,long)+'" type="button" data-'+attr+'="'+id+'"'+(long?' data-long="1"':'')+'>'+addLabel(on,long)+'</button>';
}
function syncPicks(){
  $$("#gear .item").forEach(function(el){
    var b=$("[data-pick]",el); if(!b)return;
    var on=!!picked[el.getAttribute("data-id")];
    var was=b.classList.contains("ink");
    el.classList.toggle("on",on); b.className=addCls(on,true,false)+(on&&!was?" pop":""); b.innerHTML=addLabel(on,false);
  });
}
function renderGear(){
  GEAR.forEach(function(g){if(!gearFree(g))delete picked[g.id]});
  if(gearCatList().indexOf(gearCat)<0)gearCat="All";
  syncRail();
  var list=visGear().filter(function(g){return gearCat==="All"||g.cat===gearCat});
  $("#gear").innerHTML=list.map(function(g){
    var on=!!picked[g.id], free=gearFree(g);
    return '<article class="item'+(on?' on':'')+(free?'':' off')+'" data-id="'+g.id+'">'+
      '<button class="gthumb" type="button" data-gd="'+g.id+'" data-gp="'+g.id+'" aria-label="View details of '+esc(g.name)+'"><svg viewBox="0 0 32 32" aria-hidden="true">'+catIcon(g.cat)+'</svg></button>'+
      '<div class="txt">'+(gearCat==="All"?'<span class="gcat">'+esc(g.cat)+'</span>':'')+'<h3 data-gd="'+g.id+'">'+esc(g.name)+'</h3><p class="spec">'+esc(g.spec)+'</p></div>'+
      '<div class="foot">'+(free?addBtn(g.id,"pick",true,false):'<span class="gstat">'+gearNote(g)+'</span>')+'</div></article>';
  }).join("");
  $$("[data-gp]",$("#gear")).forEach(function(box){
    var g=gearById(box.getAttribute("data-gp")); var ph=gearPhotos(g); if(!ph.length)return;
    lazyNear(box,function(){
      var im=new Image(); im.alt="";
      loadInto(im,imgSrcs(ph[0],300),null,function(){box.innerHTML="";box.appendChild(im);box.classList.add("has")});
    });
  });
  swap($("#gear"));
}
function syncDock(){
  var n=Object.keys(picked).length;
  $("#dock").classList.toggle("show",n>0&&currentView==="rental");
  if(!n||currentView!=="rental")closeList();
}
if("IntersectionObserver" in window)new IntersectionObserver(function(es){$("#dock").classList.toggle("away",es[0].isIntersecting);fMenu.classList.toggle("away",es[0].isIntersecting)}).observe($("footer"));
function renderList(){
  var ids=Object.keys(picked);
  $("#listBody").innerHTML=ids.length?'<ul>'+ids.map(function(id){var nm=esc(gearById(id).name);return '<li><span>'+nm+'</span><button class="rm" type="button" data-drop="'+id+'" aria-label="Remove '+nm+'">'+ico("close")+'</button></li>'}).join("")+'</ul>':'<p class="empty">Nothing selected yet. Add equipment from the list.</p>';
  syncDock();
}
function renderHomeCats(){
  var el=$("#homeCats");if(!el)return;
  el.innerHTML=gearCatList().map(function(c){return '<a class="cat" href="#rental" data-nav="rental" data-cat="'+esc(c)+'"><span class="ci"><svg viewBox="0 0 32 32" aria-hidden="true">'+catIcon(c)+'</svg></span><span class="cn">'+esc(c)+'</span></a>'}).join("");
}
renderHomeCats();
$("#gearFilters").addEventListener("click",function(e){var b=e.target.closest("[data-gc]");if(!b)return;gearCat=b.getAttribute("data-gc");renderGear()});
/* click the Add button to put it on your list; click anywhere else on the card to open its details */
$("#gear").addEventListener("click",function(e){
  var b=e.target.closest("[data-pick]");
  if(b){var id=b.getAttribute("data-pick");if(!gearFree(gearById(id)))return;if(picked[id])delete picked[id];else picked[id]=1;syncPicks();renderList();return}
  var it=e.target.closest(".item");if(it)openGear(it.getAttribute("data-id"))});
$("#listBody").addEventListener("click",function(e){var b=e.target.closest("[data-drop]");if(!b)return;delete picked[b.getAttribute("data-drop")];syncPicks();renderList()});
$("#sendList").addEventListener("click",function(){closeList();openInquiry("rental")});
$("#dockSend").addEventListener("click",function(){closeList();openInquiry("rental")});
/* ---- gear detail: description, photo flip-through, add-ons ---- */
var gearIdx=0, gearCur=null;
function gearFree(g){return !(g&&(g.booked===true||g.available===false))}
function gearNote(g){return "Booked"+(g.until?", back "+esc(g.until):"")}
function gearBtnHtml(id){var g=gearById(id);if(g&&!gearFree(g))return '<span class="gstat">'+gearNote(g)+'</span>';return addBtn(id,"gadd",true,false)}
function openGear(id,keep){
  var g=gearById(id); if(!g)return;
  if(!keep)lastFocus=document.activeElement;
  gearCur=g; gearIdx=0;
  var ph=gearPhotos(g), many=ph.length>1;
  var media='<div class="gmedia"><div class="gstage'+(ph.length?'':' noz')+'" id="gStage">'+
    (ph.length?'<img id="gImg" alt="'+esc(g.name)+'">':'<svg viewBox="0 0 32 32" aria-hidden="true">'+catIcon(g.cat)+'</svg>')+
    (many?'<button class="gnav prev" type="button" id="gPrev" aria-label="Previous photo">'+ico("prev")+'</button><button class="gnav next" type="button" id="gNext" aria-label="Next photo">'+ico("next")+'</button>':'')+
    '</div>'+
    (many?'<div class="gthumbs" id="gThumbs"></div>':'')+'</div>';
  var inc=(g.includes&&g.includes.length)?'<div class="gsub">What is included</div><ul class="glist">'+g.includes.map(function(x){return '<li>'+esc(x)+'</li>'}).join("")+'</ul>':'';
  var sp=(g.specs&&g.specs.length)?'<dl class="facts">'+g.specs.map(function(f){return '<div><dt>'+esc(f.k)+'</dt><dd>'+esc(f.v)+'</dd></div>'}).join("")+'</dl>':'';
  var vis=visGear(),pair=(g.addons||[]).map(gearById).filter(function(a){return a&&vis.indexOf(a)>-1});
  var pr=pair.length?'<div class="gsub">Pairs well with</div><div class="gpair">'+pair.map(function(a){return '<div><a data-gopen="'+a.id+'">'+esc(a.name)+'</a>'+gearBtnHtml(a.id)+'</div>'}).join("")+'</div>':'';
  $("#mcard").className="mcard gcard sc-t";
  $("#mcard").innerHTML='<button class="x" type="button" id="mClose" aria-label="Close">&times;</button>'+media+
    '<div class="mbody"><div class="eyebrow">'+esc(g.cat)+'</div><h2 id="mTitle" style="font-size:clamp(28px,3.6vw,40px)">'+esc(g.name)+'</h2>'+
    '<p>'+esc(g.spec)+'</p>'+(gearFree(g)?'':'<span class="gstat">'+gearNote(g)+'</span>')+(g.desc?'<p style="color:var(--fg)">'+esc(g.desc)+'</p>':'')+sp+inc+pr+
    '<div class="gfoot"><span class="note" style="font-size:14px">'+(g.rate?esc(g.rate):'Rate on request')+'</span>'+addBtn(g.id,"gadd",false,true)+'</div></div>';
  if(ph.length){
    var im=$("#gImg");
    var th=$("#gThumbs");
    if(th)ph.forEach(function(u,j){var b=document.createElement("button");b.type="button";b.setAttribute("aria-label","Photo "+(j+1));var t=new Image();t.alt="";loadInto(t,imgSrcs(u,200),null,null);b.appendChild(t);b.addEventListener("click",function(ev){ev.stopPropagation();go(j)});th.appendChild(b)});
    var go=function(n){
      gearIdx=(n+ph.length)%ph.length;im.style.opacity=.15;
      loadInto(im,imgSrcs(ph[gearIdx],1000),null,function(){im.style.opacity=1});
      $$("#gThumbs button").forEach(function(b,j){b.setAttribute("aria-current",String(j===gearIdx))});
    };
    gearGo=go; go(0);
    if(many){
      $("#gPrev").onclick=function(e){e.stopPropagation();go(gearIdx-1)};$("#gNext").onclick=function(e){e.stopPropagation();go(gearIdx+1)};
      var sx=null,st=$("#gStage");
      st.addEventListener("pointerdown",function(e){sx=e.clientX});
      st.addEventListener("pointerup",function(e){if(sx!==null&&Math.abs(e.clientX-sx)>50){go(gearIdx+(e.clientX<sx?1:-1));st._sw=1;setTimeout(function(){st._sw=0},50)}sx=null});
    }
    $("#gStage").addEventListener("click",function(e){
      if(e.target.closest(".gnav")||this._sw)return;
      openLightbox(ph,gearIdx,g.name,function(n){go(n)});
    });
  } else gearGo=null;
  showAnim(modal); lock(); $("#mClose").focus();
}
var gearGo=null;
$("#modal").addEventListener("click",function(e){
  var o=e.target.closest("[data-gopen]"); if(o){openGear(o.getAttribute("data-gopen"),true);return}
  var a=e.target.closest("[data-gadd]"); if(!a)return;
  var id=a.getAttribute("data-gadd"); if(!gearFree(gearById(id)))return; if(picked[id])delete picked[id]; else picked[id]=1;
  syncPicks();renderList();
  $$("[data-gadd]",$("#mcard")).forEach(function(b){var i=b.getAttribute("data-gadd"),on=!!picked[i],lg=b.hasAttribute("data-long");if(!gearFree(gearById(i)))return;var was=b.classList.contains("ink");b.className=addCls(on,!lg,lg)+(on&&!was?" pop":"");b.innerHTML=addLabel(on,lg)});
});
document.addEventListener("keydown",function(e){
  if(modal.hidden||!gearGo||!$("#lb").hidden||!inq.hidden)return;
  if(e.key==="ArrowLeft")gearGo(gearIdx-1); else if(e.key==="ArrowRight")gearGo(gearIdx+1);
});
renderGear();renderList();
