/* ---- favicon from CONFIG ---- */
(function(){
  var f=(CONFIG.favicon||"").trim(); if(!f)return;
  var list=isMedia(f)?imgSrcs(f,256):[f], i=0;
  var lk=document.querySelector('link[rel="icon"]'); if(!lk)return;
  var ap=document.createElement("link");ap.rel="apple-touch-icon";document.head.appendChild(ap);
  (function next(){
    if(i>=list.length)return;
    var u=list[i++],im=new Image();
    im.onload=function(){lk.removeAttribute("type");lk.href=u;ap.href=u};
    im.onerror=next; im.referrerPolicy="no-referrer"; im.src=u;
  })();
})();

/* ---- fonts: load, overall fonts, accent-word flipping ---- */
var FX=(function(){
  var F=CONFIG.fonts||{}, de2=document.documentElement;
  function nm(x){return String(x||"").split(":")[0].trim()}
  var pool=(F.pool||[]).map(nm).filter(Boolean), accent=nm(F.accent)||"Instrument Serif";
  /* the fonts the site really uses load right away; the pool of fonts for the flipping accent word loads later, quietly, one at a time */
  var seen={},fam=[],famPool=[];
  function famOf(x){return "family="+encodeURIComponent(x).replace(/%20/g,"+").replace(/%3A/g,":").replace(/%40/g,"@").replace(/%3B/g,";")}
  [F.accent,F.display,F.body,F.mono].forEach(function(x){x=String(x||"").trim();if(!x)return;var n=nm(x);if(seen[n])return;seen[n]=1;fam.push(famOf(x))});
  (F.pool||[]).forEach(function(x){x=String(x||"").trim();if(!x)return;var n=nm(x);if(seen[n])return;seen[n]=1;famPool.push(famOf(x))});
  function addFonts(list){if(!list.length)return;var l=document.createElement("link");l.rel="stylesheet";l.href="https://fonts.googleapis.com/css2?"+list.join("&")+"&display=swap";document.head.appendChild(l)}
  addFonts(fam);
  var css="";(F.custom||[]).forEach(function(c){if(c&&c.name&&c.url)css+='@font-face{font-family:"'+c.name+'";src:url("'+c.url+'");font-display:swap}'});
  if(css){var st=document.createElement("style");st.textContent=css;document.head.appendChild(st)}
  function fam1(n,fb){return "'"+n+"',"+fb}
  if(F.display)de2.style.setProperty("--display",fam1(nm(F.display),"system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif"));
  if(F.body)de2.style.setProperty("--body",fam1(nm(F.body),"'Albert Sans',Arial,sans-serif"));
  if(F.mono)de2.style.setProperty("--mono",fam1(nm(F.mono),"ui-monospace,Menlo,monospace"));
  de2.style.setProperty("--accent",fam1(accent,"Georgia,'Times New Roman',serif"));
  var flipMs=F.flipMs||1200, holdMs=F.holdMs||5000;
  var still=window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches;
  var ready=[];   /* pool fonts that have finished downloading: the flip only uses these, so nothing is fetched in the middle of the animation */
  function pick(prev){var p=ready;if(p.length<2)return p[0]||"";var f;do{f=p[Math.floor(Math.random()*p.length)]}while(f===prev);return f}
  function set(el,f){el.style.fontFamily="'"+f+"',Georgia,serif"}
  function loadPool(){
    if(still||!famPool.length)return;
    var c=navigator.connection||{};if(c.saveData||/(^|-)2g$/.test(c.effectiveType||""))return;
    addFonts(famPool);
    var i=0;
    (function one(){
      if(i>=pool.length||!document.fonts||!document.fonts.load)return;
      var n=pool[i++];
      Promise.all([document.fonts.load("1em '"+n+"'"),document.fonts.load("italic 1em '"+n+"'")])
        .then(function(r){if(r[0].length||r[1].length)ready.push(n)}).catch(function(){}).then(function(){setTimeout(one,300)});
    })();
  }
  if(document.readyState==="complete")setTimeout(loadPool,1200);else window.addEventListener("load",function(){setTimeout(loadPool,1200)});
  function run(el,tries){
    if(still||!pool.length||el._fx)return;
    if(!ready.length){tries=(tries||0)+1;if(tries<5)setTimeout(function(){run(el,tries)},1500);return}
    el._fx=1;
    var last="",t0=Date.now();
    el._fi=setInterval(function(){
      if(Date.now()-t0>flipMs){clearInterval(el._fi);el.style.fontFamily="";return}
      last=pick(last);if(last)set(el,last);
    },120);
  }
  var SEL="h1 em,h2 em,.tbody .nm em";
  /* each highlighted word flips through fonts one time, the first time it is seen */
  if("IntersectionObserver" in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){io.unobserve(en.target);setTimeout(function(){run(en.target)},500)}})},{threshold:.6});
    window.fxWatch=function(){$$(SEL).forEach(function(e){if(!e._w){e._w=1;e.classList.add("fx");io.observe(e)}})};
  } else window.fxWatch=function(){};
  return {run:run};
})();
window.fxWatch();
