/* Theme set before first paint. DEFAULT_THEME can be "light", "dark" or "system". Visitors can switch with the button in the nav. */
(function(){
  var DEFAULT_THEME="light";
  var d=document.documentElement,t=null;
  try{t=localStorage.getItem("lumo-theme")}catch(e){}
  if(t!=="light"&&t!=="dark"){
    t=DEFAULT_THEME==="system"?((window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light"):DEFAULT_THEME;
  }
  d.setAttribute("data-theme",t==="dark"?"dark":"light");
  if(!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches))d.className+=" intro";
})();

/* Fonts: loaded without blocking the first paint. (Done here, not with an inline onload, because the security policy only allows scripts from this site.) */
(function(){
  var l=document.createElement("link");
  l.rel="stylesheet";l.media="print";
  l.href="https://fonts.googleapis.com/css2?family=Outfit:wght@200..600&family=Albert+Sans:wght@300;400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap";
  l.onload=function(){l.media="all"};
  document.head.appendChild(l);
})();

/* Safety net. If the site's main script cannot load (an old copy of the page kept by the browser, a blocker, a bad connection) or stops with an error,
   the visitor would see a half-empty frame that looks unfinished. So: try ONE fresh reload, and if the site still does not start, say so plainly. */
(function(){
  var K="lumo-reload",why="";
  function once(){try{if(sessionStorage.getItem(K))return false;sessionStorage.setItem(K,"1");return true}catch(x){return false}}
  function clear(){try{sessionStorage.removeItem(K)}catch(x){}}
  window.addEventListener("error",function(e){
    var t=e.target;
    if(t&&t.tagName==="SCRIPT"){
      if(!why)why="Could not load "+String(t.src||"").replace(location.origin,"").slice(0,70);
      if(/\/assets\/app\./.test(t.src||"")&&once())location.reload();
    }else if(!why&&(!e.filename||e.filename.indexOf(location.origin)===0)){
      why=String(e.message||"Error").slice(0,140)+(e.lineno?" ("+e.lineno+":"+(e.colno||0)+")":"");
    }
  },true);
  function check(){
    setTimeout(function(){
      if(document.documentElement.hasAttribute("data-ready")){clear();return}
      if(document.querySelector(".boot-note")||!document.body)return;
      var n=document.createElement("div"),b=document.createElement("b"),p=document.createElement("p"),btn=document.createElement("button");
      n.className="boot-note";n.setAttribute("role","alert");
      b.textContent="This page did not finish loading.";
      p.textContent="Please reload it. If it keeps happening, turn off any ad blocker or VPN for this site.";
      btn.type="button";btn.textContent="Reload";btn.addEventListener("click",function(){location.reload()});
      n.appendChild(b);n.appendChild(p);
      if(why){var d=document.createElement("small");d.textContent=why;n.appendChild(d)}
      n.appendChild(btn);document.body.appendChild(n);
    },1500);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",check);else check();
})();
