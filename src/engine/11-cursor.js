/* ---- camera-focus cursor (mouse only, skipped on touch) ---- */
(function(){
  if(!window.matchMedia||!matchMedia("(hover:hover) and (pointer:fine)").matches)return;
  var cur=$("#cur"),cd=$(".cd",cur),cr=$(".cr",cur),cl=$(".cl",cur);
  de.classList.add("cc");
  var x=0,y=0,rx=0,ry=0,seen=false,raf=0;
  function loop(){
    rx+=(x-rx)*(RM?1:.2);ry+=(y-ry)*(RM?1:.2);
    cr.style.transform="translate3d("+rx.toFixed(1)+"px,"+ry.toFixed(1)+"px,0)";
    raf=(Math.abs(x-rx)>.1||Math.abs(y-ry)>.1)?requestAnimationFrame(loop):0;
  }
  function state(t){
    var s="def",lab="";
    if(!t||!t.closest){return}
    if(t.closest("input,textarea,select,[contenteditable],.vp"))s="off";   /* in the film player the normal pointer is used */
    else if(t.closest(".lbn,.lbx,.lbz button,.lbthumbs button"))s="focus";
    else if(t.closest(".lbstage")){s="label";lab=""}
    else if(t.closest(".fmband.roll .fmview,.fmband.slide .fmview.can")){s="label";lab="Drag"}   /* the rolling films strip can be dragged */
    else if(t.closest(".mmedia")){if(t.closest(".mnav button"))s="focus";else{s="label";lab=""}}
    else if(t.closest(".gthumb.has")){s="label";lab=""}
    else if(t.closest(".card")){s="label";lab=""}
    else if(t.closest("a,button,[role=button],.ti,label,summary"))s="focus";
    if(cur.getAttribute("data-s")!==s)cur.setAttribute("data-s",s);if(cl.textContent!==lab)cl.textContent=lab;
  }
  document.addEventListener("pointermove",function(e){
    if(e.pointerType!=="mouse")return;
    x=e.clientX;y=e.clientY;
    cd.style.transform="translate3d("+x+"px,"+y+"px,0)";
    if(!seen){seen=true;rx=x;ry=y;cur.classList.add("on");state(e.target)}
    if(!raf)raf=requestAnimationFrame(loop);
  },{passive:true});
  document.addEventListener("pointerover",function(e){if(e.pointerType==="mouse")state(e.target)});
  document.addEventListener("pointerdown",function(e){if(e.pointerType==="mouse")cur.classList.add("pr")});
  document.addEventListener("pointerup",function(e){cur.classList.remove("pr");if(e.pointerType==="mouse")state(e.target)});
  document.documentElement.addEventListener("mouseleave",function(){cur.classList.remove("on")});
  document.documentElement.addEventListener("mouseenter",function(){if(seen)cur.classList.add("on")});
})();
