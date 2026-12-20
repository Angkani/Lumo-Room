/* ---- page transitions ----
   Behind the Lens opens with a hexagon aperture (camera blades).
   Every other page uses a smooth sweeping veil with the page name. */
var trBusy=false, EASE="cubic-bezier(.76,0,.24,1)";
var veil=$("#veil"), vl=$(".vl",veil), de=document.documentElement;
function clearAnims(el){if(el.getAnimations)el.getAnimations().forEach(function(x){x.cancel()})}
function veilSwitch(label,fn){
  if(!veil.animate){fn();return}
  trBusy=true;clearAnims(veil);clearAnims(vl);
  vl.textContent=label;veil.style.display="block";
  var a=veil.animate([{transform:"translateY(100%)"},{transform:"translateY(0)"}],{duration:560,easing:EASE,fill:"forwards"});
  vl.animate([{opacity:0,transform:"translate(-50%,-30%)"},{opacity:1,transform:"translate(-50%,-50%)"}],{duration:420,delay:240,easing:"ease-out",fill:"forwards"});
  a.onfinish=function(){
    fn();
    setTimeout(function(){
      var r=veil.animate([{transform:"translateY(0)"},{transform:"translateY(-100%)"}],{duration:720,easing:EASE,fill:"forwards"});
      vl.animate([{opacity:1},{opacity:0}],{duration:320,fill:"forwards"});
      r.onfinish=function(){clearAnims(veil);clearAnims(vl);veil.style.display="none";trBusy=false};
    },200);
  };
}
function introReveal(){
  if(!de.classList.contains("intro"))return;
  if(!veil.animate){de.classList.remove("intro");return}
  trBusy=true;
  setTimeout(function(){
    var r=veil.animate([{transform:"translateY(0)"},{transform:"translateY(-100%)"}],{duration:950,easing:EASE,fill:"forwards"});
    vl.animate([{opacity:1},{opacity:0}],{duration:420,delay:60,fill:"forwards"});
    setTimeout(pullHero,380);
    r.onfinish=function(){de.classList.remove("intro");clearAnims(veil);clearAnims(vl);veil.style.display="none";trBusy=false};
  },500);
}
function pullHero(){var h=$(".hero h1");if(!h||RM)return;h.classList.remove("pull");void h.offsetWidth;h.classList.add("pull")}

/* hexagon aperture */
var ap=$("#ap"), apPath=$("#apPath"), apBg=$("#apBg"), apBlades=$("#apBlades"), apOut=$("#apOut");
function apDraw(R,Rmax){
  var w=window.innerWidth,h=window.innerHeight,cx=w/2,cy=h/2,i,k;
  ap.setAttribute("viewBox","0 0 "+w+" "+h);
  var a0=-Math.PI/2+(1-R/Rmax)*Math.PI/3, V=[];
  for(i=0;i<6;i++){var t=a0+i*Math.PI/3;V.push([cx+R*Math.cos(t),cy+R*Math.sin(t)])}
  var hex=V.map(function(p){return p[0].toFixed(1)+" "+p[1].toFixed(1)});
  apPath.setAttribute("d","M0 0H"+w+"V"+h+"H0Z M"+hex.join("L")+"Z");
  apBg.setAttribute("width",w);apBg.setAttribute("height",h);
  var L=Math.max(w,h)*3,F=[];
  for(i=0;i<6;i++){var A=V[i],B=V[(i+1)%6],dx=B[0]-A[0],dy=B[1]-A[1],len=Math.hypot(dx,dy)||1;F.push([B[0]+dx/len*L,B[1]+dy/len*L])}
  var out="";
  for(k=0;k<6;k++){
    var P=V[(k+1)%6],Q=V[(k+2)%6],Fk=F[k],Fk1=F[(k+1)%6];
    out+='<polygon points="'+[P,Q,Fk1,Fk].map(function(p){return p[0].toFixed(1)+","+p[1].toFixed(1)}).join(" ")+'" fill="'+(k%2?"rgba(255,255,255,.05)":"rgba(255,255,255,.015)")+'"/>';
    out+='<line x1="'+P[0].toFixed(1)+'" y1="'+P[1].toFixed(1)+'" x2="'+Fk[0].toFixed(1)+'" y2="'+Fk[1].toFixed(1)+'" stroke="rgba(211,182,118,.5)" stroke-width="1.2"/>';
  }
  apBlades.innerHTML=out;
  apOut.setAttribute("points",hex.join(" "));
}
function apAnim(from,to,ms,Rmax,done){
  var t0=performance.now();
  var ease=function(k){return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2};
  (function step(now){
    var k=Math.min(1,(now-t0)/ms);
    apDraw(from+(to-from)*ease(k),Rmax);
    if(k<1)requestAnimationFrame(step);else if(done)done();
  })(t0);
}
function aperture(fn){
  trBusy=true;
  var Rmax=Math.hypot(window.innerWidth,window.innerHeight)/2*1.2;
  ap.style.display="block";apDraw(Rmax,Rmax);
  apAnim(Rmax,.5,600,Rmax,function(){
    fn();
    setTimeout(function(){
      apAnim(.5,Rmax,760,Rmax,function(){ap.style.display="none";trBusy=false});
    },160);
  });
}
var PAGE_LABEL={home:"Lumo",rental:"Rental",catalog:"Catalog",films:"Films",team:"Behind the lens"};
function go(n,c){
  if(RM||trBusy){show(n,c);return}
  if(n==="team")aperture(function(){show(n,c)});
  else veilSwitch(n==="album"&&projById(c)?projById(c).cat:(PAGE_LABEL[n]||"Lumo"),function(){show(n,c)});
}

/* ---- digital-clock hover text ---- */
var SCR_SEL='a.nl,.btn,.tlink,.arrow,.brand b';
function scrTarget(el){
  if(el.classList.contains("ti"))return el.querySelector(".tt");
  if(el.classList.contains("card"))return el.querySelector("h3");
  return el;
}
function scramble(el){
  if(RM)return;
  var node=scrTarget(el); if(!node||node._scr)return;
  if(node._cool&&performance.now()-node._cool<600)return;
  if(node.children.length)return;
  var txt=node.textContent; if(!txt.trim()||txt.length>48)return;
  node._scr=1;
  var chars=Array.from(txt), wrap=document.createElement("span");
  wrap.className="scw";
  node.textContent="";
  var sr=document.createElement("span");sr.className="sr";sr.textContent=txt;node.appendChild(sr);
  var spans=chars.map(function(c){var s=document.createElement("span");s.className="sc";s.setAttribute("aria-hidden","true");s.textContent=c;wrap.appendChild(s);return s});
  node.appendChild(wrap);
  var ws=spans.map(function(s){return s.getBoundingClientRect().width});
  spans.forEach(function(s,i){s.style.width=ws[i]+"px"});
  var n=chars.length, step=Math.min(34,260/Math.max(1,n)), t0=performance.now();
  var timer=setInterval(function(){
    var t=performance.now()-t0, done=0;
    spans.forEach(function(s,i){
      var c=chars[i];
      if(/[\s·&↗→←↑—\/,.\-:'"|“”]/.test(c)){done++;return}
      if(t>=140+i*step){if(s.textContent!==c)s.textContent=c;s.classList.remove("on");done++}
      else{
        var L="ABCDEFGHIJKLMNOPQRSTUVWXYZ", r=L.charAt(Math.floor(Math.random()*26));
        s.textContent=(c===c.toLowerCase()&&c!==c.toUpperCase())?r.toLowerCase():r;
        s.classList.add("on");
      }
    });
    if(done===n){clearInterval(timer);node.textContent=txt;node._scr=0;node._cool=performance.now()}
  },45);
}
document.addEventListener("pointerover",function(e){
  var t=e.target.closest&&e.target.closest(SCR_SEL); if(!t)return;
  if(e.target.closest&&e.target.closest(".scw,.sr"))return;
  if(e.relatedTarget&&t.contains(e.relatedTarget))return;
  scramble(t);
});
document.addEventListener("focusin",function(e){var t=e.target.closest&&e.target.closest(SCR_SEL);if(t)scramble(t)});
