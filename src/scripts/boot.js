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
