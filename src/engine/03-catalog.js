/* ---- project cards with slideshow thumbnails ---- */
function poster(p,i,big){
  var x=18+((i*29)%60), y=14+((i*17)%45);
  return '<div class="poster" style="--x:'+x+'%;--y:'+y+'%"><span class="tl">'+esc(p.cat)+'</span><span class="br">'+(big?'Cover placeholder':fmt(p.date))+'</span></div>';
}
function thumb(p){
  var i=PROJECTS.indexOf(p);
  if(!p.photos||!p.photos.length)return poster(p,i);
  var x=18+((i*29)%60), y=14+((i*17)%45);
  return '<div class="poster sl" data-sl="'+esc(p.id)+'" style="--x:'+x+'%;--y:'+y+'%"><span class="tl">'+esc(p.cat)+'</span><span class="br">'+fmt(p.date)+'</span></div>';
}
function card(p){
  return '<button class="card" type="button" data-open="'+esc(p.id)+'">'+thumb(p)+
    '<span class="cbody"><h3>'+esc(p.title)+'</h3>'+((p.tags&&p.tags.length)?'<span class="csub">'+p.tags.map(esc).join(", ")+'</span>':'')+'</span></button>';
}
function initSlides(root){
  var MAXP=Math.max(1,+CONFIG.slideshowPhotos||5);
  $$(".poster.sl",root).forEach(function(el){
    if(el.getAttribute("data-init"))return; el.setAttribute("data-init","1");
    var p=projById(el.getAttribute("data-sl")); if(!p)return;
    var list=(p.photos||[]).slice(0,MAXP),imgs=[],cur=-1,vis=true,hover=false,began=false,w=+el.getAttribute("data-w")||900;
    /* a photo is only requested when it is about to be needed: the first when the card is near the screen, then one more at every turn */
    function mk(i){
      if(imgs[i]||i>=list.length)return;
      var im=new Image(); im.alt=""; im.decoding="async";
      var rec={el:im,ok:false,bad:false}; imgs[i]=rec;
      loadInto(im,imgSrcs(list[i],w),function(){rec.bad=true},function(){rec.ok=true;if(cur<0)show1(i)});
      el.insertBefore(im,el.firstChild);
    }
    function show1(n){imgs.forEach(function(r,j){if(r)r.el.classList.toggle("on",j===n)});cur=n}
    function next(){
      if(!vis||hover||modalOpen())return;
      var have=imgs.filter(Boolean).length; mk(have);
      var n=cur,tries=0,len=imgs.length;
      do{n=(n+1)%len;tries++}while(tries<=len&&!(imgs[n]&&imgs[n].ok));
      if(imgs[n]&&imgs[n].ok&&n!==cur)show1(n);
    }
    function begin(){
      if(began)return; began=true; mk(0);
      if(!RM&&list.length>1)setTimeout(function(){setInterval(next,3400)},Math.random()*1800);
    }
    el.addEventListener("mouseenter",function(){hover=true});el.addEventListener("mouseleave",function(){hover=false});
    if("IntersectionObserver" in window){
      new IntersectionObserver(function(es){vis=es[0].isIntersecting;if(vis)begin()},{rootMargin:"500px 0px",threshold:0}).observe(el);
    }else begin();
  });
}

/* ---- albums: every project opens its own page (#album/<id>) ---- */
function pad2(n){return (n<10?"0":"")+n}
function uniqPhotos(p){var seen={},o=[];(p.photos||[]).forEach(function(u){var k=dId(u)||String(u||"");if(!k||seen[k])return;seen[k]=1;o.push(u)});return o}
var ARROW='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
/* catalog tile: sizes and positions come from the position in the list (see .a0 to .a4 in the style block) */
function catCols(){var c=+((CONFIG.catalog||{}).columns)||2;return Math.max(1,Math.min(3,Math.round(c)))}
function tile(p,i,arr){
  /* the grid has 6 columns. A normal tile spans 6 divided by the number of columns you chose. If the last row is not full,
     those last tiles stretch to fill it, so a single leftover album becomes a full-width banner. */
  var cols=catCols(),n=arr.length,rem=n%cols,last=rem>0&&i>=n-rem,span=last?6/rem:6/cols;
  var no=pad2(PROJECTS.indexOf(p)+1),has=p.photos&&p.photos.length;
  var lab='<span class="tl">'+esc(p.cat)+'</span><span class="br">No. '+no+'</span>';
  var cover=has?'<div class="poster sl" data-sl="'+esc(p.id)+'" data-w="'+(span===6?1800:1200)+'">'+lab+'</div>':'<div class="poster">'+lab+'</div>';
  return '<button class="al'+(span===6?' bn':'')+'" style="--sp:'+span+'" type="button" data-open="'+esc(p.id)+'" aria-label="Open album: '+esc(p.title)+'">'+
    '<span class="apic">'+cover+'<span class="go" aria-hidden="true">'+ARROW+'</span></span>'+
    '<span class="alr"><h3>'+esc(p.title)+'</h3><span class="ad"><b>'+fmt(p.date)+'</b><span>'+((p.tags&&p.tags.length)?p.tags.map(esc).join(" · "):"")+'</span></span></span></button>';
}
/* the collage: photos are placed by their real shape (wide or tall) so nothing is cropped badly */
function planCollage(rs){
  var out=[],i=0,k=0,n=rs.length;
  function W(j){return j<n&&rs[j]>=1.12}
  function T(j){return j<n&&rs[j]<1.12}
  while(i<n){
    var m;
    if(W(i)){
      if(W(i+1)&&k%2===1){m={t:"ll",ix:[i,i+1]}}
      else if(k%3===2){m={t:"wide",ix:[i]}}
      else{m={t:"full",ix:[i]}}
    }else{
      if(T(i+1)&&T(i+2)){m={t:"ppp",ix:[i,i+1,i+2]}}
      else if(T(i+1)){m={t:"pp",ix:[i,i+1]}}
      else if(W(i+1)){m={t:"pl",ix:[i,i+1]}}
      else{m={t:"solo",ix:[i]}}
    }
    m.v=k%2===1;i+=m.ix.length;k++;out.push(m);
  }
  return out;
}
var albIO=[],albTok=0,albList=[],albP=null;
function clampN(x,a,b){return Math.max(a,Math.min(b,x))}
function ctile(rc){
  return '<button class="cp dv" type="button" data-j="'+rc.j+'" data-n="'+pad2(rc.j+1)+'" style="--ar:'+clampN(rc.r,.62,2.3).toFixed(4)+'" aria-label="Open photo '+(rc.j+1)+'"><img alt="" data-u="'+esc(rc.u)+'" decoding="async"></button>';
}
function buildStage(stage,p,recs){
  var good=recs.filter(function(r){return r.ok}),pool=good.length?good:recs;
  var hero=pool.filter(function(r){return r.r>=1.35})[0]||pool[0];
  var rest=pool.filter(function(r){return r!==hero});
  var h='<button class="ahero dv" type="button" data-j="'+hero.j+'" style="--ar:'+clampN(hero.r,1.6,2.33).toFixed(4)+'" aria-label="Open photo"><img alt="'+esc(p.title)+'" data-u="'+esc(hero.u)+'" data-w="1800" decoding="async"><span class="ahint">View photo</span></button><div class="collage">';
  planCollage(rest.map(function(r){return r.r})).forEach(function(m){
    h+='<div class="cm m-'+m.t+(m.v?' v1':'')+'">'+m.ix.map(function(x){return ctile(rest[x])}).join("")+'</div>';
  });
  stage.innerHTML=h+'</div>';
  var els=$$(".ahero,.cp",stage);
  function load(b){
    var im=$("img",b); if(!im||im._l)return; im._l=1;
    loadInto(im,imgSrcs(im.getAttribute("data-u"),+im.getAttribute("data-w")||1200),function(){b.classList.add("bad")},function(){b.classList.add("ld")});
  }
  if("IntersectionObserver" in window){
    var a=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){load(en.target);a.unobserve(en.target)}})},{rootMargin:"1100px 0px"});
    var b2=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){en.target.classList.add("on");b2.unobserve(en.target)}})},{threshold:.06,rootMargin:"0px 0px -4% 0px"});
    els.forEach(function(el){a.observe(el);b2.observe(el)});albIO.push(a,b2);
  }else els.forEach(function(el){load(el);el.classList.add("on")});
}
function renderAlbum(id){
  var p=projById(id); if(!p)return;
  var host=$("#album"),n=PROJECTS.length,i=PROJECTS.indexOf(p),nx=PROJECTS[(i+1)%n],tok=++albTok;
  albIO.forEach(function(o){o.disconnect()});albIO=[];
  var list=uniqPhotos(p),url=p.url||GALLERY_URL;
  albList=list;albP=p;
  var words=String(p.title).split(/\s+/).filter(Boolean).map(function(w,j){return '<span class="aw"><span style="--i:'+j+'">'+esc(w)+'</span></span>'}).join(" ");
  var tags=(p.tags&&p.tags.length)?p.tags.map(esc).join(", "):"Photo";
  var gal=url?'<a class="btn" href="'+esc(url)+'" target="_blank" rel="noopener">Open full gallery</a>':'<span class="soon">Full gallery link coming soon</span>';
  host.innerHTML=
    '<div class="band sc-t ahead'+(vidsOf(p).length?' hasvid':'')+'"><div class="wrap">'+
      '<div class="atop"><button class="tlink" type="button" data-nav="catalog">&larr; All albums</button><span class="apos">No. '+pad2(i+1)+'</span></div>'+
      '<div class="akick"><span>'+esc(p.cat)+'</span><i></i><span>'+fmt(p.date)+'</span></div>'+
      '<h1 class="atitle">'+words+'</h1>'+
      avBlock(p)+
      '<div class="ameta"><div><span>Date</span><b>'+fmt(p.date)+'</b></div><div><span>Category</span><b>'+esc(p.cat)+'</b></div><div><span>Includes</span><b>'+tags+'</b></div><div class="acta">'+gal+'</div></div>'+
      (p.blurb?'<div class="abody"><span class="albl">The story</span><p>'+esc(p.blurb)+'</p></div>':'')+
      '<div id="aStage" class="astage"></div>'+
      '<div class="aend"><h2>Shoot something <em>like this.</em></h2><div class="aendb"><button class="btn" type="button" data-inq="shoot">Book a shoot</button>'+(url?'<a class="btn ghost" href="'+esc(url)+'" target="_blank" rel="noopener">Open full gallery</a>':'')+'</div></div>'+
    '</div></div>'+
    (nx&&nx!==p?'<div class="band sc-d anext"><div class="wrap"><button class="anx" type="button" data-open="'+esc(nx.id)+'"><span class="ant"><span class="al2">Next album</span><span class="nt">'+esc(nx.title)+'</span><span class="nm">'+esc(nx.cat)+' &middot; '+fmt(nx.date)+'</span></span><span class="nc" aria-hidden="true">'+ARROW+'</span></button></div></div>':'');
  avInit(p);
  var stage=$("#aStage");
  if(!list.length){
    stage.innerHTML='<div class="aempty"><div class="poster"><span class="tl">'+esc(p.cat)+'</span><span class="br">Photos coming soon</span></div></div>';
    return;
  }
  stage.innerHTML='<div class="adev"><i></i><span>Developing frames</span></div>';
  var recs=list.map(function(u,j){return {u:u,j:j,r:1.5,ok:false}}),left=recs.length,built=false;
  function fin(){if(built||tok!==albTok)return;built=true;buildStage(stage,p,recs)}
  recs.forEach(function(rc){
    var im=new Image();
    loadInto(im,imgSrcs(rc.u,200),function(){if(--left===0)fin()},function(){rc.ok=true;rc.r=(im.naturalWidth/Math.max(1,im.naturalHeight))||1.5;if(--left===0)fin()});
  });
  setTimeout(fin,5000);
}
$("#album").addEventListener("click",function(e){var b=e.target.closest("[data-j]");if(!b||!albP)return;openLightbox(albList,+b.getAttribute("data-j"),albP.title)});
document.addEventListener("click",function(e){var c=e.target.closest("[data-open]");if(c){e.preventDefault();go("album",c.getAttribute("data-open"))}});

var recN=0;
function renderRecent(){
  var n=window.innerWidth>=1500?4:3; if(n===recN)return; recN=n;
  var r=$("#recent"); r.style.setProperty("--rc",n);
  r.innerHTML=TL.slice(0,n).map(card).join("");
  initSlides(r);
}
window.addEventListener("resize",renderRecent);
var cats=["All"].concat(PROJECTS.map(function(p){return p.cat}).filter(function(c,i,a){return a.indexOf(c)===i}));
var projCat="All";
function buildTabs(){
  $("#projFilters").innerHTML=cats.map(function(c){return '<button class="tab" type="button" data-pc="'+esc(c)+'" aria-pressed="false">'+esc(c)+'</button>'}).join("");
}
function renderProjects(){
  $$("#projFilters .tab").forEach(function(b){b.setAttribute("aria-pressed",String(b.getAttribute("data-pc")===projCat))});
  $("#projects").innerHTML=PROJECTS.filter(function(p){return projCat==="All"||p.cat===projCat}).map(tile).join("");
  
  initSlides($("#projects"));
  swap($("#projects"));
}
buildTabs(); renderProjects(); renderRecent();
$("#projFilters").addEventListener("click",function(e){var b=e.target.closest("[data-pc]");if(!b)return;projCat=b.getAttribute("data-pc");renderProjects()});
