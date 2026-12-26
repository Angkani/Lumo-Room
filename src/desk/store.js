/* ═══════════════ STORAGE (added for the Lumo site) ═══════════════
   Settings + documents live in the database, behind the same locked door as the admin (POST /api/admin, the desk.* actions, owner only).
   The screen state (which page, filters, zoom) stays in this browser only.
   Built to use the free database as little as possible:
     • opening the Desk = ONE request (settings + documents + the website's gear are read together). Nothing is ever polled.
     • editing = the page waits until you stop for about 2 seconds, then sends ONLY the documents that changed, in one request.
     • a document is one small record (payments inside it); pictures are links, never files; the activity list tidies itself away after 180 days. */
var CSRF=(document.querySelector('meta[name=csrf]')||{}).content||'';
var REV={},META_REV=0,SNAP={},META_SNAP='',LOGQ=[],GEAR=[],BRAND={},BOOTED=false,LOGSTATE=0;
/* who is using the Desk: 'owner' (everything) or 'staff' (an editor: documents and payments only; the server enforces it, the page just hides what they cannot use) */
var ROLE='owner',ME='',ACCTS=[];
function isStaff(){return ROLE==='staff'}
function teamAll(){var o=[];ACCTS.concat((S&&S.team)||[]).forEach(function(n){if(n&&o.indexOf(n)<0)o.push(n)});return o}
var SYNC={t:0,busy:false,again:false,fail:0,halt:false,out:false,state:'saved',p:null};
var OK_ID=/^[A-Za-z0-9]{3,24}$/;

/* a small, fast fingerprint of a document, to notice what changed (no database involved) */
function h53(str){var h1=0xdeadbeef,h2=0x41c6ce57;for(var i=0,c;i<str.length;i++){c=str.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677)}h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);return 4294967296*(2097151&h2)+(h1>>>0)}
function byteLen(s){var n=s.length,x=s.match(/[^\x00-\x7f]/g);return n+(x?x.length*2:0)}

/* ── this browser's own screen state ── */
var ut=0;
function uiSoon(){clearTimeout(ut);ut=setTimeout(uiSave,300)}
function uiSave(){try{localStorage.setItem(KEY,JSON.stringify(S.ui))}catch(e){}}
function uiLoad(){try{var u=JSON.parse(localStorage.getItem(KEY));return u&&typeof u==='object'&&!Array.isArray(u)?u:{}}catch(e){return {}}}

/* ── the website's gear → the rental division's items ── */
function parseRate(t){var m=String(t==null?'':t).replace(/,/g,'').match(/\d+(?:\.\d+)?/);return m?m[0]:''}
function gearItems(inv){
  return GEAR.map(function(g){var o=(inv&&inv[g.id])||{};
    return {id:g.id,name:g.name,desc:g.spec||'',inc:(g.inc||[]).slice(),rate:o.rate!==undefined?String(o.rate):parseRate(g.rate),img:g.tok?'/m/'+g.tok+'?w=320':'',
      stock:o.stock!==undefined?String(o.stock):'',avail:o.avail!==false,cat:g.cat||'',siteRate:g.rate||'',hidden:!!g.hidden}});
}
function gearDiv(st){return (st||S).divisions.filter(function(v){return v.gear})[0]}
function applyGear(st){var g=gearDiv(st);if(g){g.lib=g.lib||{items:[],addons:[],packages:[]};g.lib.items=gearItems(st.inv)}}
function gearSwitch(div){
  if(div.gear){S.divisions.forEach(function(v){if(v!==div)v.gear=false});div.lib.items=gearItems(S.inv)}
  else div.lib.items=[];
}
/* what the Desk itself adds to a website item: stock, a different rate, "not available" (only entries that differ from the website are kept) */
function invOverlay(){
  var g=gearDiv(),o={};if(!g)return o;
  g.lib.items.forEach(function(it){
    var e={},st=String(it.stock==null?'':it.stock).trim(),r=String(it.rate==null?'':it.rate).trim(),n=0;
    if(st!==''){e.stock=st;n++}
    if(r!==''&&r!==parseRate(it.siteRate)){e.rate=r;n++}
    if(it.avail===false){e.avail=false;n++}
    if(n)o[it.id]=e;
  });
  return o;
}
function stripDiv(v){var o=Object.assign({},v);o.lib={items:v.gear?[]:v.lib.items,addons:v.lib.addons,packages:v.lib.packages};return o}
function metaData(){return {app:S.app,team:S.team,divisions:S.divisions.map(stripDiv),inv:invOverlay(),lastBackup:S.lastBackup||0,dv:S.dv||DV}}

/* ── talking to the server ── */
function rawApi(op,body,ka){
  var p=Object.assign({},body||{});p.op=op;
  return fetch('/api/admin',{method:'POST',credentials:'same-origin',cache:'no-store',keepalive:!!ka,headers:{'Content-Type':'application/json','X-CSRF-Token':CSRF},body:JSON.stringify(p)})
    .then(function(r){return r.json().catch(function(){return {ok:false,error:'server',message:'The server sent an unexpected answer.'}}).then(function(j){j.status=r.status;return j})},
      function(){return {ok:false,error:'network',message:'No connection.',status:0}});
}
function deskApi(op,body,o){
  o=o||{};
  return rawApi(op,body,o.ka).then(function(j){
    if(!j.ok&&!o.again){
      /* signed out (idle 2 hours) or a stale page: a remembered device signs itself back in quietly, then the same request is repeated once */
      if(j.error==='auth'||j.error==='csrf')return rawApi('session',{}).then(function(s){
        if(s&&s.ok&&s.state==='ok'&&s.csrf){CSRF=s.csrf;return deskApi(op,body,{again:1,ka:o.ka})}
        signedOut();return j});
      /* a risky action (wiping the Desk to restore a backup) on a remembered device: ask for a fresh authenticator code first */
      if(j.error==='reauth')return stepUp().then(function(ok){return ok?deskApi(op,body,{again:1}):j});
    }
    return j;
  });
}
function stepUp(){
  return new Promise(function(done){
    var d=$('#dStep'),c=$('#stepCode'),er=$('#stepErr'),ok=$('#stepOk'),no=$('#stepNo');
    c.value='';er.textContent='';
    function fin(v){ok.onclick=no.onclick=null;d.close();done(v)}
    no.onclick=function(){fin(false)};
    ok.onclick=function(){er.textContent='';ok.disabled=true;rawApi('me.stepup',{code:c.value}).then(function(j){ok.disabled=false;if(j.ok)fin(true);else{er.textContent=j.message||'That code is not right.';c.value='';c.focus()}})};
    c.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();ok.onclick()}};
    d.showModal();c.focus();
  });
}

/* the full-screen message (opening, signed out, errors) */
function showBoot(msg,btns,busy){
  var b=$('#boot');b.classList.remove('off');b.classList.toggle('busy',busy!==false);$('#bootMsg').textContent=msg;
  var w=$('#bootBtns');w.textContent='';
  (btns||[]).forEach(function(x){var e=document.createElement(x.href?'a':'button');e.className='btn '+(x.gold?'gold':'');e.textContent=x.t;if(x.href){e.href=x.href;if(!x.same){e.target='_blank';e.rel='noopener'}}else e.onclick=x.fn;w.appendChild(e)});
}
function hideBoot(){var b=$('#boot');b.classList.add('off')}
function signedOut(){
  if(SYNC.out)return;SYNC.out=true;setSt('error','Signed out');
  showBoot('Your session ended. Sign in on the admin page, then come back here — nothing you typed is lost.',[
    {t:'Sign in',href:'/admin',gold:1},
    {t:'I signed in — continue',fn:function(){rawApi('session',{}).then(function(s){if(s&&s.ok&&s.state==='ok'&&s.csrf){CSRF=s.csrf;SYNC.out=false;hideBoot();setSt('saved');if(BOOTED)flush();else boot()}else toast('Not signed in yet.')})}}],false);
}

/* ── the little "Saved" pill ── */
function setSt(k,msg){
  SYNC.state=k;
  var t=msg||({saved:'Saved',saving:'Saving…',offline:'Offline — will retry',error:'Not saved'}[k]||'');
  $$('.syncst').forEach(function(el){el.dataset.s=k;el.textContent=t});
}

/* ── what changed since the last save ── */
function collect(){
  var out={meta:null,docs:[],del:[],logs:LOGQ.slice()},ms=JSON.stringify(metaData());
  if(!isStaff()&&ms!==META_SNAP)out.meta={rev:META_REV,json:ms};   /* staff never send the settings */
  var seen={};
  for(var i=0;i<S.docs.length;i++){var d=S.docs[i];seen[d.id]=1;var js=JSON.stringify(d),h=h53(js);if(SNAP[d.id]!==h)out.docs.push({id:d.id,rev:REV[d.id]||0,doc:d,size:byteLen(js),h:h})}
  for(var id in SNAP)if(!seen[id])out.del.push(id);
  return out;
}
/* split into requests that stay under the server's size limit (128 KB) */
function chunks(df,limit){
  var list=[],cur;
  function fresh(){cur={meta:null,docs:[],del:[],logs:[]};list.push(cur);cur.size=300;return cur}
  fresh();
  if(df.meta){cur.meta=df.meta;cur.size+=byteLen(df.meta.json)}
  df.docs.forEach(function(x){if(cur.docs.length>=60||(cur.size+x.size>limit&&(cur.docs.length||cur.meta)))fresh();cur.docs.push(x);cur.size+=x.size+30});
  for(var i=0;i<df.del.length;i+=200){if(cur.del.length||cur.docs.length>=60)fresh();cur.del=df.del.slice(i,i+200)}
  for(var k=0;k<df.logs.length;k+=100){if(cur.logs.length||cur.size>limit)fresh();cur.logs=df.logs.slice(k,k+100)}
  return list;
}
function sendChunk(c,ka){
  var b={};
  if(c.meta)b.meta={rev:c.meta.rev,data:JSON.parse(c.meta.json)};
  if(c.docs.length)b.docs=c.docs.map(function(x){return {rev:x.rev,doc:x.doc}});
  if(c.del.length)b.del=c.del;
  if(c.logs.length)b.logs=c.logs;
  return (ka?rawApi('desk.save',b,true):deskApi('desk.save',b));
}
function applyResult(c,j){
  var hit=false;
  if(j.meta&&j.meta.rev&&c.meta){META_REV=j.meta.rev;META_SNAP=c.meta.json}
  c.docs.forEach(function(x){if(j.docs&&j.docs[x.id]){REV[x.id]=j.docs[x.id];SNAP[x.id]=x.h}});
  (j.deleted||[]).forEach(function(id){delete SNAP[id];delete REV[id]});
  /* two people took the same number at once: the server gave this document the next free one (it is sent again with its new number, which costs one small save) */
  var rn=j.renumbered||{},rl=[];
  Object.keys(rn).forEach(function(id){var d=S.docs.filter(function(x){return x.id===id})[0];if(d&&d.no!==rn[id]){d.no=rn[id];rl.push(docLabel(d))}});
  if(rl.length){NOIDX=null;DOCMAP=null;syncTouch();toast('That number was already taken, so it is now '+rl.join(', ')+'.');renderAll()}
  if(c.logs.length)LOGQ.splice(0,c.logs.length);
  /* someone else (another device or tab) changed the same record first: the newer copy on the server wins, and you are told */
  var cf=j.conflicts||{},names=[];
  Object.keys(cf.docs||{}).forEach(function(id){
    var sd=cf.docs[id];
    if(!sd){REV[id]=0;delete SNAP[id];return}                      /* removed elsewhere: this copy is saved again */
    REV[id]=sd.rev||0;delete sd.rev;SNAP[id]=h53(JSON.stringify(sd));
    var i=S.docs.map(function(x){return x.id}).indexOf(id);
    if(i>-1)S.docs[i]=sd;else S.docs.push(sd);
    names.push(docLabel(sd));hit=true;
  });
  if(c.meta&&!(j.meta&&j.meta.rev)){                                /* the settings were changed elsewhere too */
    var sm=cf.meta;
    if(sm){META_REV=sm.rev||0;delete sm.rev;S.app=sm.app||S.app;S.team=sm.team||[];S.divisions=sm.divisions&&sm.divisions.length?sm.divisions:S.divisions;S.lastBackup=sm.lastBackup||0;S.dv=sm.dv||S.dv;S.inv=sm.inv||{};applyGear(S);META_SNAP=JSON.stringify(metaData());names.push('settings')}
    else{META_REV=0;META_SNAP=''}
    hit=true;
  }
  if(hit){NOIDX=null;DOCMAP=null;toast('Changed on another device: '+names.slice(0,3).join(', ')+(names.length>3?'…':'')+' — showing the newer version.');renderAll()}
}

function flush(ka){
  clearTimeout(SYNC.t);SYNC.t=0;
  if(!BOOTED||SYNC.halt||SYNC.out)return Promise.resolve(false);
  if(SYNC.busy){SYNC.again=true;return SYNC.p}
  var df=collect();
  if(!df.meta&&!df.docs.length&&!df.del.length&&!df.logs.length){if(SYNC.state==='saving')setSt('saved');return Promise.resolve(true)}
  SYNC.busy=true;setSt('saving');
  var list=chunks(df,ka?50000:95000),i=0;
  SYNC.p=(function next(){
    if(i>=list.length)return Promise.resolve(true);
    var c=list[i++];
    return sendChunk(c,ka).then(function(j){
      if(!j.ok){syncFail(j);return false}
      applyResult(c,j);
      if(SYNC.onprog)SYNC.onprog(i,list.length);else if(list.length>2)setSt('saving','Saving… '+i+'/'+list.length);
      return next();
    });
  })().then(function(ok){
    SYNC.busy=false;
    if(ok){SYNC.fail=0;if(!SYNC.again)setSt('saved')}
    if(SYNC.again){SYNC.again=false;return flush()}
    return ok;
  });
  return SYNC.p;
}
function syncFail(j){
  if(SYNC.out)return;
  if(j.error==='network'||j.error==='db'||j.status===429||j.status>=500){
    SYNC.fail++;setSt('offline');
    var wait=Math.min(60000,4000*Math.pow(2,SYNC.fail-1));
    clearTimeout(SYNC.t);SYNC.t=setTimeout(flush,wait);return;
  }
  setSt('error');toast('Could not save: '+(j.message||'something was not accepted')+' — your changes are still on this page.');
}
/* every change schedules ONE save a couple of seconds later; more changes just push it back */
function syncTouch(now){
  uiSoon();
  if(!BOOTED||SYNC.halt)return;
  clearTimeout(SYNC.t);SYNC.t=setTimeout(flush,now?250:2000);
}
function flushKeep(){if(BOOTED&&!SYNC.busy&&!SYNC.out&&!SYNC.halt){var df=collect();if(df.meta||df.docs.length||df.del.length||df.logs.length)flush(true)}}
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')flushKeep()});
window.addEventListener('pagehide',flushKeep);
window.addEventListener('beforeunload',function(e){
  if(!BOOTED||SYNC.out||SYNC.halt)return;
  var df=collect();
  if(SYNC.busy||df.meta||df.docs.length||df.del.length||df.logs.length){e.preventDefault();e.returnValue=''}
});
window.addEventListener('online',function(){if(BOOTED&&SYNC.state==='offline')flush()});

/* ── activity list: read from the server only when its tab is opened ── */
function fetchLogs(n){return deskApi('desk.logs',{limit:n||400}).then(function(j){return j&&j.ok?(j.logs||[]).slice().reverse().concat(LOGQ):null})}
function ensureLogs(){
  if(LOGSTATE)return;LOGSTATE=1;
  fetchLogs(400).then(function(lg){if(!lg){LOGSTATE=0;return}LOGSTATE=2;S.logs=lg;if(S.ui.view==='recs')renderRecs()});
}

/* ── backup (a file you keep) and restore ── */
function exportState(lg){return {v:2,dv:S.dv||DV,team:S.team,lastBackup:S.lastBackup||0,app:S.app,divisions:S.divisions.map(stripDiv),inv:invOverlay(),docs:S.docs,logs:lg||S.logs}}
function fixIds(j){
  var dm={},vm={},em={};
  j.divisions.forEach(function(v){
    if(!OK_ID.test(v.id)){var n=uid();vm[v.id]=n;v.id=n}
    v.lib=v.lib||{items:[],addons:[],packages:[]};
    ['items','addons','packages'].forEach(function(k){(v.lib[k]||[]).forEach(function(e){if(!OK_ID.test(e.id)){var n=uid();em[e.id]=n;e.id=n}})});
  });
  j.docs.forEach(function(d){if(!OK_ID.test(d.id)){var n=uid();dm[d.id]=n;d.id=n}});
  j.docs.forEach(function(d){if(vm[d.div])d.div=vm[d.div];if(d.srcId&&dm[d.srcId])d.srcId=dm[d.srcId];(d.items||[]).forEach(function(it){if(em[it.inv])it.inv=em[it.inv]})});
}
/* an old backup (from the single-file Desk) or a new one → the shape the Desk keeps now. Returns how many uploaded pictures could not be carried over. */
function migrateBackup(j){
  var lost=0,PIC=/^\/m\/m~[\w-]{10,300}(\?w=\d{2,4})?$/;
  fixIds(j);
  var g=j.divisions.filter(function(v){return v.gear})[0];
  j.inv=j.inv&&typeof j.inv==='object'?j.inv:{};
  if(!g&&!j.divisions.some(function(v){return v.gear!==undefined})){            /* an old backup: its rental division now uses the website's gear */
    g=j.divisions.filter(function(v){return v.kind==='rental'})[0];
    if(g){
      g.gear=true;
      var by={};GEAR.forEach(function(x){by[String(x.name).trim().toLowerCase()]=x});
      var map={};
      (g.lib.items||[]).forEach(function(it){
        var m=by[String(it.name||'').trim().toLowerCase()];if(!m)return;
        map[it.id]=m.id;var o={},st=String(it.stock==null?'':it.stock).trim(),r=String(it.rate==null?'':it.rate).trim();
        if(st!=='')o.stock=st;if(it.avail===false)o.avail=false;if(r!==''&&r!==parseRate(m.rate))o.rate=r;
        if(Object.keys(o).length)j.inv[m.id]=o;
      });
      j.docs.forEach(function(d){(d.items||[]).forEach(function(it){if(it.inv&&map[it.inv])it.inv=map[it.inv]})});
      g.lib.items=[];
    }
  }
  j.divisions.forEach(function(v){if(v.gear===undefined)v.gear=false;if(v.logo&&!PIC.test(v.logo)){v.logo='';lost++}['items','addons','packages'].forEach(function(k){(v.lib[k]||[]).forEach(function(e){if(e.img&&!PIC.test(e.img)){e.img='';lost++}})})});
  j.docs.forEach(function(d){(d.items||[]).forEach(function(it){if(it.img&&!PIC.test(it.img)){it.img='';lost++}})});
  return lost;
}
function restoreState(j){
  var lost=migrateBackup(j);
  downloadBlob('lumo-before-restore-'+iso(new Date())+'.json',new Blob([JSON.stringify(exportState())],{type:'application/json'}));
  SYNC.halt=true;clearTimeout(SYNC.t);
  showBoot('Restoring '+j.docs.length+' document(s)…');
  function fail(m){SYNC.halt=false;SYNC.onprog=null;showBoot(m,[{t:'Try again',gold:1,fn:function(){go2()}}],false)}
  function go2(){
    showBoot('Restoring '+j.docs.length+' document(s)…');
    var ui=S.ui,st=normalize(j);
    st.logs=[];st.ui=ui;S=st;applyGear(S);
    LOGQ=(j.logs||[]).slice(-300).filter(function(x){return x&&typeof x==='object'});
    REV={};SNAP={};META_REV=0;META_SNAP='';NOIDX=null;DOCMAP=null;
    SYNC.halt=false;SYNC.onprog=function(i,n){$('#bootMsg').textContent='Restoring… '+i+' of '+n};
    flush().then(function(ok){SYNC.onprog=null;if(ok){showBoot('Restored'+(lost?' — '+lost+' uploaded picture(s) could not be carried over (pictures are Drive links now).':'.'),[{t:'Open the Desk',gold:1,fn:function(){location.reload()}}],false)}else fail('Restoring stopped part-way. Your data is safe in the file you picked; try again.')});
  }
  deskApi('desk.reset',{confirm:'wipe'}).then(function(r){if(!r||!r.ok){SYNC.halt=false;hideBoot();toast((r&&r.message)||'Could not restore.');return}go2()});
}
