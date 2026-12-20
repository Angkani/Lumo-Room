/* ---- project detail modal ---- */
var modal=$("#modal"), inq=$("#inq"), lastFocus=null;
function modalOpen(){return !modal.hidden||!inq.hidden||!$("#lb").hidden||!$("#drawer").hidden||!$("#vp").hidden}
function lock(){document.body.style.overflow="hidden"}
function unlock(){if(modal.hidden&&inq.hidden&&$("#lb").hidden&&$("#drawer").hidden&&$("#vp").hidden&&!listIsOpen())document.body.style.overflow=""}
/* motion helpers: panels fade and rise in, settle out, and lists fade when the filter changes */
function swap(el){if(!el||RM)return;el.classList.remove("swap");void el.offsetWidth;el.classList.add("swap")}
function showAnim(el){clearTimeout(el._ot);el.classList.remove("out");el.hidden=false}
function hideAnim(el,done,ms){
  if(el.hidden)return;
  if(RM){el.hidden=true;if(done)done();return}
  el.classList.add("out");clearTimeout(el._ot);
  el._ot=setTimeout(function(){el.hidden=true;el.classList.remove("out");if(done)done()},ms||280);
}
/* ---- left drawer: the menu that replaces the header once the page is scrolled ---- */
var drawer=$("#drawer"),dLast=null;
function syncDrawerTheme(){var d=theme()==="dark";$("#dThemeIc").innerHTML=ico(d?"sun":"moon");$("#dThemeTx").textContent=d?"Light mode":"Dark mode"}
function openDrawer(){
  if(!drawer.hidden)return;
  dLast=document.activeElement;syncDrawerTheme();
  showAnim(drawer);lock();$("#dClose").focus();
}
function closeDrawer(){
  hideAnim(drawer,function(){unlock();if(!modalOpen()&&dLast&&dLast.focus&&document.contains(dLast))dLast.focus()},470);
}
$("#hMenu").addEventListener("click",openDrawer);
fMenu.addEventListener("click",openDrawer);
$("#dClose").addEventListener("click",closeDrawer);
$("#dScrim").addEventListener("click",closeDrawer);
drawer.addEventListener("click",function(e){if(e.target.closest("a.dl"))closeDrawer()});
$("#dTheme").addEventListener("click",function(){$("#themeBtn").click();syncDrawerTheme()});
$("#dInquire").addEventListener("click",function(){closeDrawer();openInquiry(currentView==="rental"&&Object.keys(picked).length?"rental":"shoot")});
/* ---- your rental list as a bottom sheet (phones and tablets) ---- */
var listPanel=$("#listPanel"),lScrim=$("#lScrim");
function listIsOpen(){return !!listPanel&&listPanel.classList.contains("open")}
function openList(){
  if(listIsOpen())return;
  listPanel.classList.add("open");lScrim.classList.add("on");$("#dockList").setAttribute("aria-expanded","true");lock();
}
function closeList(){
  if(!listIsOpen())return;
  listPanel.classList.remove("open");lScrim.classList.remove("on");$("#dockList").setAttribute("aria-expanded","false");unlock();
}
$("#dockList").addEventListener("click",function(){listIsOpen()?closeList():openList()});
$("#listClose").addEventListener("click",closeList);
lScrim.addEventListener("click",closeList);
window.addEventListener("resize",function(){if(window.innerWidth>900)closeList()});

function closeModal(){hideAnim(modal,function(){unlock();if(lastFocus&&lastFocus.focus)lastFocus.focus()})}
modal.addEventListener("click",function(e){if(e.target===modal||e.target.closest("#mClose"))closeModal()});

/* ---- lightbox: click a photo to enlarge, zoom, pan, swipe ---- */
var lbEl=$("#lb"), lbImg=$("#lbImg"), lbStage=$("#lbStage"), lbS={list:[],i:0,s:1,x:0,y:0,cb:null,focus:null}, lbTok=0;
function lbClamp(){
  if(lbS.s<=1){lbS.s=1;lbS.x=0;lbS.y=0;return}
  var mx=Math.max(0,(lbImg.clientWidth*lbS.s-lbStage.clientWidth)/2), my=Math.max(0,(lbImg.clientHeight*lbS.s-lbStage.clientHeight)/2);
  lbS.x=Math.max(-mx,Math.min(mx,lbS.x));lbS.y=Math.max(-my,Math.min(my,lbS.y));
}
function lbApply(){
  lbClamp();
  lbImg.style.transform="translate("+lbS.x.toFixed(1)+"px,"+lbS.y.toFixed(1)+"px) scale("+lbS.s.toFixed(3)+")";
  $("#lbReset").innerHTML=(Math.round(lbS.s*10)/10)+"&times;";
  lbStage.classList.toggle("z",lbS.s>1);
}
function lbZoomAt(cx,cy,s2){
  s2=Math.max(1,Math.min(6,s2));
  var r=lbStage.getBoundingClientRect(), px=cx-(r.left+r.width/2), py=cy-(r.top+r.height/2);
  var kx=(px-lbS.x)/lbS.s, ky=(py-lbS.y)/lbS.s;
  lbS.x=px-kx*s2;lbS.y=py-ky*s2;lbS.s=s2;lbApply();
}
function lbCenter(){var r=lbStage.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}
function lbShow(i){
  var n=lbS.list.length;lbS.i=(i+n)%n;lbS.s=1;lbS.x=0;lbS.y=0;
  var tok=++lbTok;lbImg.style.opacity=0;lbApply();
  loadInto(lbImg,imgSrcs(lbS.list[lbS.i],2400),null,function(){if(tok===lbTok)lbImg.style.opacity=1});
  $("#lbInfo").textContent=lbS.cap||"";
  $$("#lbThumbs button").forEach(function(b,j){b.setAttribute("aria-current",String(j===lbS.i))});
  if(lbS.cb)lbS.cb(lbS.i);
}
function openLightbox(list,i,cap,cb){
  if(!list||!list.length)return;
  lbS.list=list;lbS.cap=cap||"";lbS.cb=cb||null;lbS.focus=document.activeElement;
  var multi=list.length>1;
  $("#lbPrev").hidden=!multi;$("#lbNext").hidden=!multi;
  var th=$("#lbThumbs");th.hidden=!multi;th.innerHTML="";
  if(multi)list.forEach(function(u,j){
    var b=document.createElement("button");b.type="button";b.setAttribute("aria-label","Photo "+(j+1));
    var im=new Image();im.alt="";im.loading="lazy";loadInto(im,imgSrcs(u,240),null,null);b.appendChild(im);
    b.addEventListener("click",function(){lbShow(j)});th.appendChild(b);
  });
  showAnim(lbEl);lock();lbShow(i||0);$("#lbClose").focus();
}
function closeLightbox(){
  hideAnim(lbEl,function(){unlock();if(lbS.focus&&lbS.focus.focus&&document.contains(lbS.focus))lbS.focus.focus()});
}
$("#lbClose").addEventListener("click",closeLightbox);
$("#lbPrev").addEventListener("click",function(){lbShow(lbS.i-1)});
$("#lbNext").addEventListener("click",function(){lbShow(lbS.i+1)});
$("#lbIn").addEventListener("click",function(){var c=lbCenter();lbZoomAt(c[0],c[1],lbS.s*1.5)});
$("#lbOut").addEventListener("click",function(){var c=lbCenter();lbZoomAt(c[0],c[1],lbS.s/1.5)});
$("#lbReset").addEventListener("click",function(){lbS.s=1;lbApply()});
lbStage.addEventListener("wheel",function(e){e.preventDefault();lbZoomAt(e.clientX,e.clientY,lbS.s*(e.deltaY<0?1.2:1/1.2))},{passive:false});
var lbPtr={}, lbG={start:null,d:0,s0:1,pinched:false};
lbStage.addEventListener("pointerdown",function(e){
  try{lbStage.setPointerCapture(e.pointerId)}catch(x){}
  lbPtr[e.pointerId]={x:e.clientX,y:e.clientY};
  var ids=Object.keys(lbPtr);
  if(ids.length===1)lbG.pinched=false;
  if(ids.length===2){var a=lbPtr[ids[0]],b=lbPtr[ids[1]];lbG.d=Math.hypot(a.x-b.x,a.y-b.y)||1;lbG.s0=lbS.s;lbG.pinched=true}
  lbG.start={x:e.clientX,y:e.clientY,t:performance.now(),moved:0,x0:lbS.x,y0:lbS.y};
  lbImg.classList.add("nt");
});
lbStage.addEventListener("pointermove",function(e){
  if(!lbPtr[e.pointerId])return;
  lbPtr[e.pointerId]={x:e.clientX,y:e.clientY};
  var ids=Object.keys(lbPtr);
  if(ids.length===2){
    var a=lbPtr[ids[0]],b=lbPtr[ids[1]],d=Math.hypot(a.x-b.x,a.y-b.y);
    lbZoomAt((a.x+b.x)/2,(a.y+b.y)/2,lbG.s0*d/lbG.d);return;
  }
  var st=lbG.start;if(!st)return;
  var dx=e.clientX-st.x,dy=e.clientY-st.y;st.moved=Math.max(st.moved,Math.hypot(dx,dy));
  if(lbS.s>1){lbS.x=st.x0+dx;lbS.y=st.y0+dy;lbApply();lbStage.classList.add("drag")}
});
function lbEnd(e){
  if(!lbPtr[e.pointerId])return;
  delete lbPtr[e.pointerId];
  var ids=Object.keys(lbPtr);
  if(ids.length>0){var q=lbPtr[ids[0]];lbG.start={x:q.x,y:q.y,t:performance.now(),moved:99,x0:lbS.x,y0:lbS.y};return}
  lbImg.classList.remove("nt");lbStage.classList.remove("drag");
  var st=lbG.start;if(!st||lbG.pinched||e.type==="pointercancel")return;
  var dx=e.clientX-st.x,dy=e.clientY-st.y,dt=performance.now()-st.t;
  if(st.moved<6&&dt<450){if(lbS.s>1){lbS.s=1;lbApply()}else lbZoomAt(e.clientX,e.clientY,2.6)}
  else if(lbS.s===1&&Math.abs(dx)>70&&Math.abs(dy)<90&&lbS.list.length>1){lbShow(lbS.i+(dx<0?1:-1))}
}
lbStage.addEventListener("pointerup",lbEnd);
lbStage.addEventListener("pointercancel",lbEnd);
document.addEventListener("keydown",function(e){
  if(lbEl.hidden)return;
  var c=lbCenter();
  if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();closeLightbox()}
  else if(e.key==="ArrowLeft"&&lbS.list.length>1)lbShow(lbS.i-1);
  else if(e.key==="ArrowRight"&&lbS.list.length>1)lbShow(lbS.i+1);
  else if(e.key==="+"||e.key==="=")lbZoomAt(c[0],c[1],lbS.s*1.4);
  else if(e.key==="-"||e.key==="_")lbZoomAt(c[0],c[1],lbS.s/1.4);
  else if(e.key==="0"){lbS.s=1;lbApply()}
});
window.addEventListener("resize",function(){if(!lbEl.hidden)lbApply()});
