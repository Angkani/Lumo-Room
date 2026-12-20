/* ---- smoothness governor: if this device cannot keep up, the heaviest decorations switch to a lighter version ---- */
(function(){
  var de3=document.documentElement,done=false,strikes=0,rounds=0,q="";
  try{q=new URLSearchParams(location.search).get("lite")||""}catch(e){}
  function lite(){if(done)return;done=true;window.LITE=true;de3.classList.add("lite");try{sessionStorage.setItem("lumoLite","1")}catch(e){}}
  if(q==="0"){try{sessionStorage.removeItem("lumoLite")}catch(e){}return}
  if(q==="1"){lite();return}
  try{if(sessionStorage.getItem("lumoLite")==="1"){lite();return}}catch(e){}
  var net=navigator.connection||{};if(net.saveData){lite();return}
  if(RM)return;
  function sample(n,cb){
    var d=[],last=0;
    (function f(t){
      if(document.hidden){cb(null);return}
      if(last)d.push(t-last);last=t;
      if(d.length<n)requestAnimationFrame(f);else{d.sort(function(a,b){return a-b});cb(d[d.length>>1])}
    })(0);
  }
  function verdict(m){
    if(m==null)return false;
    if(m>30){if(++strikes>=2)lite();return true}
    strikes=0;return false;
  }
  function check(){
    if(done||rounds>=4)return;
    if(currentView!=="home"||document.hidden){setTimeout(check,3000);return}
    rounds++;
    sample(40,function(m){var bad=verdict(m);if(!done)setTimeout(check,bad?900:6000)});
  }
  setTimeout(check,4200);
  /* scrolling is where weak devices struggle most: judge the first scroll too */
  var sc=false;
  window.addEventListener("scroll",function(){
    if(sc||done)return;sc=true;
    setTimeout(function(){sample(30,function(m){if(m!=null&&m>34)verdict(m)})},300);
  },{passive:true});
})();
