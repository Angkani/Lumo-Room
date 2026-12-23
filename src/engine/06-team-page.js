/* ---- team ---- */
var SIL='<svg class="fig" viewBox="0 0 300 520" aria-hidden="true" style="--rot:ROTdeg"><circle cx="150" cy="86" r="52"/><path d="M70 170c20-22 140-22 160 0l22 150-56 4-6 120h-80l-6-120-56-4z"/></svg>';
function renderTeam(){
  $("#teamGrid").innerHTML=TEAM.map(function(m,i){
    var first=esc(String(m.name).split(" ")[0]);
    var tel=String(m.phone||"").replace(/[^\d+]/g,"");
    var links=(m.links||[]).filter(function(l){return l&&l.url}).map(function(l){
      var u=String(l.url).trim(); if(!/^[a-z][a-z0-9+.-]*:/i.test(u))u="https://"+u;
      var ic=l.icon==="none"?"":bico(l.label,l.icon||"");   /* icon "none": the name only; icon "<picture link>": that picture; nothing: the automatic one */
      return '<a class="slk'+(ic?'':' noi')+'" href="'+esc(u)+'" target="_blank" rel="noopener" aria-label="'+esc(l.label)+'">'+ic+'<span>'+esc(l.label)+'</span></a>';
    }).join("");
    var reach=[];
    if(m.email)reach.push('<div class="cline"><span class="ic">'+ico("mail")+'</span><a href="mailto:'+esc(m.email)+'">'+esc(m.email)+'</a></div>');
    if(tel)reach.push('<div class="cline"><span class="ic">'+ico("phone")+'</span><a href="tel:'+esc(tel)+'">'+esc(m.phone)+'</a><a class="vb" href="viber://chat?number='+encodeURIComponent(tel)+'" target="_blank" rel="noopener">Viber</a></div>');
    return '<article class="tm"><div class="pframe"><div class="pbg v'+(i%3)+'" data-pb="'+i+'"><span class="pname">'+first+'</span></div>'+
      (m.png?'<img class="fig" data-pf="'+i+'" alt="'+esc(m.name)+'" style="--rot:'+(m.rot||0)+'deg;--sz:'+((m.size||100)/100)+';--dx:'+(m.x||0)+'%;--dy:'+(m.y||0)+'%" hidden>':SIL.replace("ROT",(m.rot||0)))+
      '<span class="camtag mono"><span class="lock" aria-hidden="true"></span>'+esc(m.cam||("Cam "+(i+1)))+'</span></div>'+
      '<div class="tbody"><span class="role">'+esc(m.role)+'</span><h3 class="nm">'+esc(m.name)+(m.nick?'<em>“'+esc(m.nick)+'”</em>':'')+'</h3>'+
      (m.quote?'<p class="quote">'+esc(m.quote)+'</p>':'')+
      (m.about?'<p class="about">'+esc(m.about)+'</p>':'')+
      ((m.facts&&m.facts.length)?'<dl class="facts">'+m.facts.map(function(f){return '<div><dt>'+esc(f.k)+'</dt><dd>'+esc(f.v)+'</dd></div>'}).join("")+'</dl>':'')+
      ((m.skills&&m.skills.length)?'<p class="skills">'+m.skills.map(esc).join(", ")+'</p>':'')+((m.software&&m.software.length)?'<div class="tsw"><span class="tswl">Software</span>'+m.software.map(swChip).join("")+'</div>':'')+
      ((links||reach.length)?'<div class="tcon">'+(links?'<div class="fnd">'+links+'</div>':'')+(reach.length?'<div class="clines">'+reach.join("")+'</div>':'')+'</div>':'')+
      '</div></article>';
  }).join("");
  upgradeIcons($("#teamGrid"));
  TEAM.forEach(function(m,i){
    lazyNear($('[data-pb="'+i+'"]'),function(){
      if(m.back){var bg=$('[data-pb="'+i+'"]'),im=new Image();im.className="back";im.alt="";loadInto(im,imgSrcs(m.back,1200),null,function(){bg.insertBefore(im,bg.firstChild)})}
      if(m.png){var f=$('[data-pf="'+i+'"]');if(f)loadInto(f,imgSrcs(m.png,1400,true),function(){f.outerHTML=SIL.replace("ROT",(m.rot||0))},function(){f.hidden=false})}
    });
  });
  if(CONFIG.groupPhoto)lazyNear($("#teamGrid"),function(){var g=$("#tgroup"),gi=new Image();gi.alt="The Lumo team";loadInto(gi,imgSrcs(CONFIG.groupPhoto,1600,true),null,function(){g.appendChild(gi);g.hidden=false})});
}
renderTeam();
