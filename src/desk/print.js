/* Lumo Desk — fills the print window (/desk/print) and the report window (/desk/report).
   The content is handed over by the Desk page that opened this window, over a same-site channel (nothing travels in the address). */
(function(){
'use strict';
var D=document,page=D.body.dataset.page,id=new URLSearchParams(location.search).get('j')||'';
var root=D.getElementById('root')||D.getElementById('dashRoot');
function msg(t){root.textContent='';var p=D.createElement('p');p.className='pmsg';p.textContent=t;root.appendChild(p)}
var started=false,tries=0,iv=0,ch=window.BroadcastChannel?new BroadcastChannel('lumo-desk-print'):null;
if(!ch||!id){msg('This window is opened from the Desk. Use the Print button there.');return}
ch.onmessage=function(e){var m=e.data;if(m&&m.t==='job'&&m.id===id&&!started){started=true;clearInterval(iv);if(page==='report')report(m.job);else sheets(m.job)}};
function ask(){ch.postMessage({t:'ready',id:id})}
msg('Opening…');ask();
iv=setInterval(function(){if(started){clearInterval(iv);return}if(++tries>6){clearInterval(iv);msg('This window lost its content (the Desk tab was closed or reloaded). Go back to the Desk and press Print again.');return}ask()},700);

function report(job){
  D.title=job.title||'Report';root.innerHTML=job.html;
  D.getElementById('printBtn').onclick=function(){window.print()};
}
function sheets(job){
  var F=job.F,B=job.B,title=job.title||'Lumo documents',opts=job.opts||{},mode='A4',view=opts.view||'fronts',bar=D.getElementById('bar'),dyn=-1;
  D.title=title;
  D.getElementById('cnt').textContent=job.n+' document'+(job.n>1?'s':'');
  function $(i){return D.getElementById(i)}
  /* keeps the plain @page rule in step with the chosen paper (named pages in pview.css cover current browsers) */
  function pageRule(a6){
    try{
      var sh=null;for(var i=0;i<D.styleSheets.length;i++){var s=D.styleSheets[i];if(s.href&&/pview/.test(s.href)){sh=s;break}}
      if(!sh)return;
      if(dyn>-1&&sh.cssRules[dyn])sh.deleteRule(dyn);
      dyn=sh.insertRule('@page{size:'+(a6?'105mm 148mm':'210mm 297mm')+';margin:0}',sh.cssRules.length);
    }catch(e){}
  }
  function render(){
    var h=view==='fronts'?F.join(''):view==='backs'?B.join(''):F.map(function(f,i){return f+B[i]}).join('');
    root.innerHTML=h;var s=root.querySelectorAll('.sheet');
    for(var i=0;i<s.length;i++){s[i].classList.toggle('A6',mode==='A6')}
    var a6=mode==='A6';
    pageRule(a6);
    var b=bar.querySelectorAll('[data-m],[data-v]');
    for(var j=0;j<b.length;j++){var on=b[j].dataset.m?b[j].dataset.m===mode:b[j].dataset.v===view;b[j].className=on?'on':''}
    var w=(a6?397:794),z=Math.max(.35,Math.min(a6?1.6:1.1,(window.innerWidth-40)/w));root.style.zoom=z;
  }
  bar.addEventListener('click',function(e){
    var m=e.target.dataset.m,v=e.target.dataset.v;
    if(m)mode=m;
    if(v)view=v;
    if(e.target.id==='go'){pictures(function(){D.title=title;window.print()});return}
    render();
  });
  window.addEventListener('resize',render);render();
  /* a logo that cannot load is hidden instead of printing as a broken picture */
  root.addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='IMG'&&t.classList.contains('lg'))t.classList.add('gone')},true);
  /* printing by itself waits (up to 4 s) for the pictures, so the logo is never missing from the page */
  function pictures(cb){
    var im=[].slice.call(root.querySelectorAll('img')).filter(function(i){return!i.complete}),left=im.length,done=false;
    function fin(){if(done)return;done=true;cb()}
    if(!left)return fin();
    im.forEach(function(i){var f=function(){if(--left<=0)fin()};i.addEventListener('load',f);i.addEventListener('error',f)});
    setTimeout(fin,4000);
  }
  if(opts.auto){$('tip').classList.add('on');setTimeout(function(){pictures(function(){D.title=title;window.print()})},900)}
}
})();
