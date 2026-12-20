/* ---- camera hero: a viewfinder whose settings change with hover + scroll wheel (computer) or one tap on the Look line (phone) ---- */
(function(){
  var hero=$(".hero"),row=$("#camRow"); if(!hero||!row)return;
  var CC=CONFIG.camera||{};
  if(CC.hint===false){var chn=$("#camHint");if(chn)chn.remove()}
  if(CC.show===false){hero.classList.add("nocam");return}
  var SET={
    af:{l:"AF",name:"Focus mode",v:["AF-C","AF-S","MF"],i:0,d:1},
    fmt:{l:"REC",name:"Record format",v:["4K 24p","4K 30p","4K 60p","FHD 120p"],i:0,d:1},
    ss:{l:"SS",name:"Shutter speed",v:["1/25","1/50","1/100","1/250","1/500","1/1000","1/2000"],i:1,n:function(t){return 1/parseInt(String(t).split("/")[1],10)}},
    f:{l:"F",name:"Aperture",v:["F1.4","F2","F2.8","F4","F5.6","F8","F11"],i:2,n:function(t){return parseFloat(String(t).slice(1))}},
    iso:{l:"ISO",name:"ISO",v:["100","200","400","800","1600","3200","6400","12800"],i:3,n:Number},
    wb:{l:"WB",name:"White balance",v:["3200K","4300K","5600K","6500K","7500K"],i:2,d:1,n:function(t){return parseInt(t,10)}},
    pp:{l:"PP",name:"Picture profile",v:["S-Cinetone","Rec.709","Vivid","S-Log3","B&W"],i:0}
  };
  var ORDER=["af","fmt","ss","f","iso","wb","pp"];
  var PPM={"S-Cinetone":{b:1,c:1.04,s:.96,lift:0,g:"S-Cinetone"},"Rec.709":{b:1,c:1.14,s:1.06,lift:0,g:"Rec.709"},"Vivid":{b:1.02,c:1.18,s:1.65,lift:0,g:"Vivid"},"S-Log3":{b:1.08,c:.56,s:.5,lift:.6,g:"S-Log3 · S-Gamut3.Cine"},"B&W":{b:1,c:1.15,s:0,lift:0,g:"Monochrome"}};
  /* the phone version: one tap changes the whole look */
  var LOOKS=[
    {n:"Studio",s:{ss:"1/50",f:"F2.8",iso:"800",wb:"5600K",pp:"S-Cinetone"}},
    {n:"Low light",s:{ss:"1/50",f:"F1.4",iso:"3200",wb:"4300K",pp:"S-Cinetone"}},
    {n:"S-Log3",s:{ss:"1/50",f:"F2.8",iso:"800",wb:"5600K",pp:"S-Log3"}},
    {n:"Mono",s:{ss:"1/100",f:"F4",iso:"400",wb:"5600K",pp:"B&W"}}
  ];
  var lookI=0;
  var start=CC.start||{};
  ORDER.forEach(function(k){var j=SET[k].v.indexOf(String(start[k]));if(j>-1)SET[k].i=j});
  function cur(k){return SET[k].v[SET[k].i]}
  function clamp(x,a,b){return Math.max(a,Math.min(b,x))}
  function g(x,m,sd){return Math.exp(-Math.pow((x-m)/sd,2)/2)}

  row.innerHTML=ORDER.map(function(k){var d=SET[k],w=d.v.reduce(function(a,b){return String(b).length>String(a).length?b:a},"");
    return '<div class="cs'+(d.d?' cd':'')+(CC.peek===true?' peek':'')+'" data-k="'+k+'" tabindex="0" role="spinbutton" aria-label="'+d.name+'"><span class="cl2">'+d.l+'</span><span class="cv"><span class="sz">'+esc(w)+'</span><span class="pv" data-d="-1"></span><b class="cur" data-d="1"></b><span class="nx" data-d="1"></span></span></div>';
  }).join("");
  $$(".cs",row).forEach(function(c,i){c.style.setProperty("--pd",(2.1+i*.22)+"s")});
  var meter=$("#camMeter"),hist=$("#camHist");
  var ticks="";for(var q=-6;q<=6;q++)ticks+='<i class="mt'+(q%2===0?' mj':'')+'" style="left:'+((q+6)/12*100)+'%"></i>';
  meter.innerHTML='<div class="mtop"><span>Exposure</span><b id="camE">+0.0</b></div><div class="mscale">'+ticks+'<span class="ml0">-3</span><span class="ml1">0</span><span class="ml2">+3</span><u class="mk" id="camMk"></u></div>';
  var NB=34,hb="";for(var h=0;h<NB;h++)hb+="<i></i>";
  hist.innerHTML='<div class="hbars">'+hb+'</div><span class="hl">Hist</span>';
  var bars=$$(".hbars i",hist);

  var E=0,fps=24;
  function paint(k,dir){
    var c=$('.cs[data-k="'+k+'"]',row),S=SET[k],n=S.v.length;
    $(".cur",c).textContent=S.v[S.i];
    $(".pv",c).textContent=S.v[(S.i-1+n)%n];
    $(".nx",c).textContent=S.v[(S.i+1)%n];
    c.setAttribute("aria-valuetext",S.v[S.i]);
    if(dir){var cv=$(".cv",c);cv.classList.remove("mu","md");void cv.offsetWidth;cv.classList.add(dir>0?"mu":"md")}
  }
  function readout(){
    var s2=PPM[cur("pp")].g.split(" ")[0];
    $("#camLookS").textContent=[cur("pp"),cur("ss"),cur("f"),"ISO "+cur("iso")].join("  ·  ");
  }
  function apply(){
    var t=SET.ss.n(cur("ss")),f=SET.f.n(cur("f")),iso=SET.iso.n(cur("iso")),wb=SET.wb.n(cur("wb")),P=PPM[cur("pp")];
    E=Math.log2(iso/800)+Math.log2(t*50)-2*Math.log2(f/2.8);
    var st=hero.style;
    st.setProperty("--hb",(clamp(Math.pow(2,E*.55),.42,1.75)*P.b).toFixed(3));
    st.setProperty("--hc",P.c);st.setProperty("--hs",P.s);
    st.setProperty("--hbl",(f<2.8?(2.8/f-1)*2.4:0).toFixed(2)+"px");
    st.setProperty("--hvig",clamp(.15+(2.8/f-1)*.5,.05,.85).toFixed(3));
    st.setProperty("--hgr",clamp(.01+Math.log2(iso/100)*.04,0,.34).toFixed(3));
    st.setProperty("--hlift",P.lift);
    var k=clamp((wb-5600)/1900,-1,1);
    st.setProperty("--wbc",k>=0?"rgb(255,150,40)":"rgb(60,120,255)");
    st.setProperty("--wba",(Math.abs(k)*.5).toFixed(3));
    hero.setAttribute("data-af",cur("af"));
    var m=String(cur("fmt")).match(/(\d+)p$/);fps=m?parseInt(m[1],10):24;
    $("#camGam").textContent=P.g;
    $("#af span").textContent=cur("af");
    var Ec=clamp(E,-3,3);
    $("#camMk").style.left=((Ec+3)/6*100)+"%";
    $("#camE").textContent=(E>=0?"+":"-")+Math.abs(E).toFixed(1);
    meter.classList.toggle("warn",Math.abs(E)>2);
    // histogram: the shape moves with exposure, flattens in a log profile, grows noisy with ISO
    var shift=E*.085,log=cur("pp")==="S-Log3",vivid=cur("pp")==="Vivid",nz=clamp(Math.log2(iso/100)/7,0,1)*.07,max=0,vals=[];
    for(var i=0;i<NB;i++){
      var x=(i+.5)/NB,u=x;
      if(log)u=(x-.2)/.6; else if(vivid)u=(x-.5)/1.12+.5;
      var inside=u>=0&&u<=1,uu=u-shift;
      var d=inside?(.55*g(uu,.28,.11)+.4*g(uu,.63,.15)+.12*g(uu,.9,.04)+.03):.012;
      d+=nz*Math.abs(Math.sin(i*12.9898+iso*.001)*43758.5453%1);
      vals.push(d);max=Math.max(max,d);
    }
    if(E>1.6)vals[NB-1]+=(E-1.6)*.5; if(E<-1.6)vals[0]+=(-E-1.6)*.5;
    max=Math.max.apply(null,vals);
    bars.forEach(function(b,i){b.style.height=Math.max(3,vals[i]/max*100)+"%"});
    readout();
  }
  function played(){if(hero.classList.contains("played"))return;hero.classList.add("played");$$(".cs.peek",row).forEach(function(c){c.classList.remove("peek")})}
  function step(k,dir){
    var S=SET[k],n=S.v.length;
    S.i=(S.i+dir+n)%n;paint(k,dir);apply();played();if(k==="af")afChanged();
  }
  ORDER.forEach(function(k){paint(k,0)});apply();

  row.addEventListener("mouseover",function(e){if(CC.peek===true&&e.target.closest(".cs"))$$(".cs.peek",row).forEach(function(c){c.classList.remove("peek")})});
  // wheel over a setting changes it (only while the row is fully on screen, so normal page scrolling is never trapped)
  var wacc=0,wlast=0;
  row.addEventListener("wheel",function(e){
    var c=e.target.closest(".cs"); if(!c||e.ctrlKey||e.metaKey)return;
    var r=c.getBoundingClientRect(); if(r.top<0||r.bottom>window.innerHeight)return;
    e.preventDefault();
    var d=e.deltaMode===1?e.deltaY*33:e.deltaY; wacc+=d;
    var now=performance.now();
    if(Math.abs(wacc)>=50&&now-wlast>60){step(c.getAttribute("data-k"),wacc>0?1:-1);wacc=0;wlast=now}
  },{passive:false});
  // click the value above or below to go there, click the value itself to step forward
  row.addEventListener("click",function(e){
    var c=e.target.closest(".cs"); if(!c)return;
    var t=e.target.closest("[data-d]"),d=t?+t.getAttribute("data-d"):1;
    step(c.getAttribute("data-k"),d);
  });
  row.addEventListener("keydown",function(e){
    var c=e.target.closest(".cs"); if(!c)return;
    var d=e.key==="ArrowDown"||e.key==="ArrowRight"?1:e.key==="ArrowUp"||e.key==="ArrowLeft"?-1:0;
    if(d){e.preventDefault();step(c.getAttribute("data-k"),d)}
    else if(e.key==="Enter"||e.key===" "){e.preventDefault();step(c.getAttribute("data-k"),1)}
  });

  // phone: one control, four looks
  var mob=$("#camMob");
  function look(i){
    var L=LOOKS[i];
    Object.keys(L.s).forEach(function(k){var j=SET[k].v.indexOf(L.s[k]);if(j>-1)SET[k].i=j});
    ORDER.forEach(function(k){paint(k,0)});apply();
    var n=$("#camLookN");n.textContent=L.n;n.classList.remove("mu");void n.offsetWidth;n.classList.add("mu");
  }
  mob.addEventListener("click",function(){lookI=(lookI+1)%LOOKS.length;look(lookI);hero.classList.add("played")});

  // REC / STBY and the running timecode
  var rec=true,ms=0,last=performance.now(),tc=$("#tc");
  $("#recBtn").addEventListener("click",function(){
    rec=!rec;this.setAttribute("aria-pressed",String(rec));this.classList.toggle("stby",!rec);$("#recTx").textContent=rec?"REC":"STBY";
  });
  function p(n){return String(n).padStart(2,"0")}
  var tcLast="",tcN=0;
  function drawTC(){
    var s2=Math.floor(ms/1000),f2=Math.floor((ms%1000)/(1000/fps));
    var t=p(Math.floor(s2/3600)%100)+":"+p(Math.floor(s2/60)%60)+":"+p(s2%60)+":"+p(Math.min(f2,fps-1));
    if(t!==tcLast){tcLast=t;tc.textContent=t}
  }
  if(!RM)setInterval(function(){
    var now=performance.now(),dt=now-last;last=now;
    if(currentView!=="home"||document.hidden)return;
    if(rec)ms+=dt;
    if(vis!==false&&!(window.LITE&&(tcN++&1)))drawTC();
  },42);
  else drawTC();

  /* ---- camera focus: the box finds its point, the picture hunts (soft, a little past focus, back) and locks sharp ----
     Click or tap the picture to move the focus point.  The numbers (where it sits, how soft, how long, how sharp) are in EASY TWEAKS: --cam-focus-*, --cam-sharpen. */
  var FX={on:CC.focus!==false&&!!$("#af")},FS={u:.6667,v:.3333,ready:false,busy:false,b:0,sc:1,k:0},tok=0,sTok=0,vis=true,hidAt=0;
  var afEl=$("#af"),thirds=$(".thirds"),media=[$("#heroImg"),$("#heroVid")].filter(Boolean);
  function smooth(x){return x*x*(3-2*x)}
  function pingBox(){afEl.classList.remove("ping");void afEl.offsetWidth;afEl.classList.add("ping")}
  if(FX.on){
    var rs=getComputedStyle(document.documentElement);
    var rv=function(n,d){var x=parseFloat(rs.getPropertyValue(n));return isNaN(x)?d:x};
    var rt=function(n,d){var q=String(rs.getPropertyValue(n)).trim(),x=parseFloat(q);return isNaN(x)?d:(/ms$/.test(q)?x/1000:x)};
    FS.u=clamp(rv("--cam-focus-x",66.67)/100,.05,.95);FS.v=clamp(rv("--cam-focus-y",33.33)/100,.07,.93);
    FX.blur=Math.max(0,rv("--cam-focus-blur",4));FX.time=clamp(rt("--cam-focus-time",1.4),.5,5);
    FX.sharp=clamp(rv("--cam-sharpen",.15),0,.6);FX.tap=rv("--cam-tap-focus",1)>0;FX.idle=rv("--cam-focus-idle",1)>0;
    if(FX.sharp>0&&!document.getElementById("lumoSharp")){
      var sv=document.createElement("div");
      sv.innerHTML='<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><filter id="lumoSharp" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feConvolveMatrix id="lumoSharpK" order="3" kernelMatrix="0 0 0 0 1 0 0 0 0" divisor="1" edgeMode="duplicate" preserveAlpha="true"/></filter></svg>';
      document.body.appendChild(sv.firstChild);
    }
  }
  /* the picture: blur while hunting, a light sharpen that is always on once locked, and a tiny focus-breathing zoom around the focus point */
  function paintF(){
    // the sharpen is dropped while the picture is clearly soft (it would do nothing there, and the picture is cheaper to draw without it)
    var f=(FX.sharp>0&&FS.b<.45?"url(#lumoSharp)":"")+(FS.b>.04?" blur("+FS.b.toFixed(2)+"px)":"");
    var t=Math.abs(FS.sc-1)>.0002?"scale("+FS.sc.toFixed(4)+")":"";
    media.forEach(function(m){m.style.filter=f||"none";m.style.transform=t});
  }
  function setKernel(a){
    var k=document.getElementById("lumoSharpK");if(!k)return;
    var n=-a,c=1+4*a;
    k.setAttribute("kernelMatrix",[0,n,0,n,c,n,0,n,0].map(function(x){return x.toFixed(3)}).join(" "));
  }
  function rampSharp(to){
    if(!(FX.sharp>0)||Math.abs(FS.k-to)<.002)return;
    var from=FS.k,t0=0,id=++sTok;
    requestAnimationFrame(function f(n){
      if(id!==sTok)return;
      if(!t0)t0=n;
      var t=clamp((n-t0)/700,0,1);
      FS.k=from+(to-from)*smooth(t);setKernel(FS.k);
      if(t<1)requestAnimationFrame(f);
    });
  }
  function origin(){
    var hr=hero.getBoundingClientRect(),tr=thirds.getBoundingClientRect();if(!hr.width||!tr.width)return;
    var o=((tr.left-hr.left+FS.u*tr.width)/hr.width*100).toFixed(2)+"% "+((tr.top-hr.top+FS.v*tr.height)/hr.height*100).toFixed(2)+"%";
    media.forEach(function(m){m.style.transformOrigin=o});
  }
  function place(u,v){FS.u=u;FS.v=v;afEl.style.left=(u*100).toFixed(2)+"%";afEl.style.top=(v*100).toFixed(2)+"%";origin()}
  /* one hunt: the lens goes soft, passes through focus, overshoots a little, comes back and settles (a damped swing) */
  function hunt(B,dur,ramp,done){
    var id=++tok,t0=0,fn=0;FS.busy=true;
    requestAnimationFrame(function fr(now){
      if(id!==tok)return;
      if(!t0)t0=now;
      if(window.LITE&&(fn++&1)&&now-t0<dur*1000){requestAnimationFrame(fr);return}
      var t=clamp((now-t0)/(dur*1000),0,1);
      var r=ramp?smooth(clamp(t/.14,0,1)):1,tail=t>.8?1-smooth((t-.8)/.2):1;
      var d=B*Math.exp(-3.2*t)*Math.cos(2.9*Math.PI*t)*r*tail;
      FS.b=Math.abs(d);FS.sc=1+.006*d/Math.max(FX.blur,1);
      paintF();
      if(t<1)requestAnimationFrame(fr);else if(done)done();
    });
  }
  function settle(ping){
    FS.b=0;FS.sc=1;FS.busy=false;paintF();rampSharp(FX.sharp);
    afEl.classList.remove("seek");afEl.classList.add("lock");
    if(ping)pingBox();
  }
  function refocus(k){
    if(!FX.on||!FS.ready||RM||cur("af")==="MF")return;
    origin();afEl.classList.remove("lock");afEl.classList.add("seek");
    hunt(FX.blur*k,FX.time*(.7+.3*k),true,function(){settle(true)});
  }
  function afChanged(){
    if(!FX.on||!FS.ready)return;
    if(cur("af")==="MF"){tok++;FS.busy=false;FS.b=0;FS.sc=1;paintF();rampSharp(FX.sharp);afEl.classList.remove("seek");afEl.classList.add("lock");return}
    refocus(.6);
  }
  function micro(){
    FS.busy=true;
    hunt(FX.blur*.22,.9,true,function(){FS.b=0;FS.sc=1;FS.busy=false;paintF();pingBox()});
  }
  function boot(){
    if(!FX.on)return;
    hero.classList.add("fx-on");
    if(FX.sharp>0)setKernel(RM?FX.sharp:0);
    if(RM){FS.k=FX.sharp;place(FS.u,FS.v);afEl.classList.add("lock");FS.ready=true;paintF();return}
    var u=FS.u,v=FS.v,timeOK=false,mediaOK=false,go=false;
    afEl.style.opacity="0";afEl.style.left="50%";afEl.style.top="50%";afEl.classList.add("seek");
    FS.b=FX.blur;paintF();
    function start(){
      if(go||!timeOK||!mediaOK)return;go=true;
      afEl.style.opacity="";place(u,v);FS.ready=true;
      hunt(FX.blur,FX.time,false,function(){settle(true)});
    }
    setTimeout(function(){afEl.style.opacity=""},900);
    setTimeout(function(){timeOK=true;start()},1350);
    var im=media[0],vd=media[1],need=false;
    function okM(){mediaOK=true;start()}
    if(CONFIG.heroPhoto&&im&&!(im.complete&&im.naturalWidth)){need=true;im.addEventListener("load",okM)}
    if(CONFIG.heroVideo&&vd){need=true;vd.addEventListener("playing",okM)}
    if(need)setTimeout(okM,4200);else mediaOK=true;
  }
  boot();
  // click or tap the picture: the focus point moves there and the camera focuses again
  if(FX.on&&FX.tap)hero.addEventListener("click",function(e){
    if(!FS.ready||cur("af")==="MF"||e.defaultPrevented)return;
    if(e.target.closest("a,button,input,textarea,select,label,.cs,[data-go],[data-open],[role=button],[role=link]"))return;
    if(window.getSelection&&String(window.getSelection()))return;
    var tr=thirds.getBoundingClientRect();if(!tr.width)return;
    place(clamp((e.clientX-tr.left)/tr.width,.05,.95),clamp((e.clientY-tr.top)/tr.height,.07,.93));
    refocus(.75);
  });
  window.addEventListener("resize",function(){if(FX.on)origin()});
  // coming back to the home page (or scrolling back up) the camera quietly focuses once more
  if("IntersectionObserver" in window)new IntersectionObserver(function(en){
    var v=en[0].isIntersecting;
    hero.classList.toggle("away",!v);
    if(FX.on&&v&&!vis&&performance.now()-hidAt>900)refocus(.5);
    if(!v)hidAt=performance.now();
    vis=v;
  },{threshold:.2}).observe(hero);
  // AF-C keeps tracking: now and then a very small refocus
  (function idle(){
    setTimeout(function(){
      if(FX.on&&FX.idle&&!window.LITE&&!RM&&FS.ready&&!FS.busy&&vis&&!document.hidden&&currentView==="home"&&cur("af")==="AF-C"&&!row.matches(":hover"))micro();
      idle();
    },7000+Math.random()*5000);
  })();
})();


/* ---- camera: focus-pull reveals on scroll ---- */
function revealScan(){
  if(RM||!("IntersectionObserver" in window))return;
  var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){en.target.classList.add("in");io.unobserve(en.target)}})},{threshold:.12,rootMargin:"0px 0px -6% 0px"});
  $$(".band h2,.cols3>div,#recent>.card,.steps li,.tm,.split>div,.head-row,.quiet,.fbrand,.fgrid>div").forEach(function(el,i){
    if(el.closest(".modal")||el.classList.contains("rv"))return;
    el.classList.add("rv");
    el.style.transitionDelay=(Math.min(i%4,3)*70)+"ms";
    io.observe(el);
  });
}
