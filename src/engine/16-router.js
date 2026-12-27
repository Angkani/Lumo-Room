/* ---- view routing ---- */
var views=$$("[data-view]"), navLinks=$$("a.nl,a.dl"), currentView="home";
function show(name,cat,fromHistory,quiet){
  if(name==="album"&&!projById(cat))name="catalog";
  if(name==="films"&&!FL.length)name="home";
  if(!views.some(function(v){return v.getAttribute("data-view")===name}))name="home";
  currentView=name;tickSync();brandsSync();
  views.forEach(function(v){v.hidden=v.getAttribute("data-view")!==name});
  var navN=name==="album"?"catalog":name;
  navLinks.forEach(function(a){if(a.getAttribute("data-nav")===navN)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
  if(name==="album")renderAlbum(cat);
  if(name==="films")renderFilms();
  if(name==="home")buildFilmStrip();
  if(name==="rental"&&cat){gearCat=cat;renderGear()}
  syncDock();
  var hh=name==="album"?"album/"+cat:name;try{if(!fromHistory&&location.hash!=="#"+hh)history.pushState(null,"","#"+hh)}catch(e){}
  var T={home:"Lumo",rental:"Rental | Lumo",catalog:"Catalog | Lumo",films:"Films | Lumo",team:"Behind the lens | Lumo"};document.title=name==="album"?projById(cat).title+" | Lumo":(T[name]||"Lumo");
  window.scrollTo(0,0);
  if(name==="team"&&!window._tn){window._tn=1;setTimeout(function(){$$(".tm .nm").forEach(function(n,i){setTimeout(function(){scramble(n)},i*220)})},RM?0:1000)}
  if(!quiet&&!RM){var sec=$('[data-view="'+name+'"]');sec.classList.remove("enter");void sec.offsetWidth;sec.classList.add("enter");if(name==="home")pullHero()}
  if(name==="home"&&!toasted){toasted=true;setTimeout(function(){if(modalOpen())return;showToast()},3500)}
}
document.addEventListener("click",function(e){
  var a=e.target.closest("[data-nav]");
  if(a){e.preventDefault();var n=a.getAttribute("data-nav"),c=a.getAttribute("data-cat");if(n===currentView&&!c){window.scrollTo({top:0,behavior:"smooth"});return}go(n,c)}
});
window.addEventListener("hashchange",function(){var h=location.hash.replace("#","").split("/");show(h[0]&&h[0]!=="contact"?h[0]:"home",h[0]==="album"?h[1]:null,true)});
(function(){var h=(location.hash||"#home").replace("#","").split("/");show(h[0]==="contact"?"home":h[0],h[0]==="album"?h[1]:null,true,true)})();
revealScan();
introReveal();
document.documentElement.setAttribute("data-ready","1");
