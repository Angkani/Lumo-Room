/* ═══════════════ START-UP (added for the Lumo site) ═══════════════ */
function applyBrand(){
  var t=BRAND.dark||BRAND.logo,im=$('#brandLg');
  if(t&&im){im.src='/m/'+t+'?w=200';im.hidden=false;im.classList.toggle('mono',!!BRAND.mono&&!BRAND.dark)}
  var f=$('#fav');if(f&&BRAND.fav)f.href='/m/'+BRAND.fav+'?w=200';
}
/* /desk#new, /desk#documents, #inventory, #records, #settings, #overview: lets the admin's Home page (and bookmarks) land straight on a screen */
function deepLink(){
  var k=(location.hash||'').replace(/^#/,'').toLowerCase();if(!k)return;
  var map={overview:'dash',documents:'docs',docs:'docs',records:'recs',inventory:'inv',settings:'set'};
  try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}
  if(k==='new'){DETAIL=false;go('docs');openNew();return}
  if(map[k]){DETAIL=false;go(map[k])}
}
function boot(){
  showBoot('Opening the Desk…');
  deskApi('desk.load',{}).then(function(j){
    if(SYNC.out)return;
    if(!j||!j.ok){
      showBoot(j&&j.error==='role'?'You do not have access to the Desk. Ask an owner.':(j&&j.message)||'Could not open the Desk.',[{t:'Try again',gold:1,fn:boot},{t:'Back to admin',href:'/admin',same:1}],false);
      return;
    }
    ROLE=j.role==='staff'?'staff':'owner';ME=String(j.me||j.user||'');ACCTS=Array.isArray(j.team)?j.team:[];
    document.body.classList.toggle('staff',isStaff());
    if(isStaff()&&!j.meta){showBoot('The Desk has not been set up yet. Ask an owner to open the Desk once, then come back.',[{t:'Back to admin',href:'/admin',same:1}],false);return}
    GEAR=j.gear||[];BRAND=j.brand||{};
    var base=seed(),m=j.meta,st;
    if(m){
      META_REV=m.rev||0;delete m.rev;
      st={v:2,dv:m.dv||DV,team:m.team||[],lastBackup:m.lastBackup||0,app:m.app||base.app,divisions:m.divisions&&m.divisions.length?m.divisions:base.divisions,inv:m.inv||{},docs:[],logs:[]};
    }else{st=base;st.inv={}}                                   /* the very first time: start with the standard setup (two divisions) */
    j.docs.forEach(function(d){REV[d.id]=d.rev||0;delete d.rev});
    st.docs=j.docs;
    st.ui=Object.assign({},base.ui,uiLoad());
    st=normalize(st);
    applyGear(st);
    S=st;
    if(isStaff()){S.ui.me=ME;if(['dash','docs'].indexOf(S.ui.view)<0)S.ui.view='dash'}                 /* staff: always themselves, only Overview + Documents */
    else if(ME&&(!S.ui.me||teamAll().indexOf(S.ui.me)<0))S.ui.me=ME;                                   /* the owner starts as themselves; anyone on the team can be picked */
    if(!curDiv()||!divById(S.ui.div))S.ui.div=S.divisions[0].id;
    if(!cur()){var l0=visibleDocs();S.ui.sel=l0.length?l0[0].id:null}
    SNAP={};S.docs.forEach(function(d){SNAP[d.id]=h53(JSON.stringify(d))});
    META_SNAP=m?JSON.stringify(metaData()):'';
    NOIDX=null;DOCMAP=null;LOGSTATE=0;
    BOOTED=true;
    renderAll();$('#q').value=S.ui.q||'';
    deepLink();
    applyBrand();setSt('saved');hideBoot();
    if(!m)syncTouch(true);                                      /* first time: save the standard setup right away */
    if(j.truncated)toast('The Desk holds more than '+S.docs.length+' documents; only the newest part is shown. Export a backup and tidy up.');
  });
}
/* Website · Admin · Desk switch: the pill glides to what you point at; pending edits are saved first, the page fades out, the next one fades in */
$$('#hop a').forEach(function(a){a.addEventListener('click',function(e){
  if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();if(a.classList.contains('on'))return;
  var href=a.getAttribute('href'),calm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add(href==='/'?'leave-all':'leave');
  var saved=Promise.race([Promise.resolve(BOOTED?flush():true),new Promise(function(r){setTimeout(r,1500)})]);
  Promise.all([new Promise(function(r){setTimeout(r,calm?0:190)}),saved]).then(function(){location.href=href});
})});
window.addEventListener('pageshow',function(e){if(e.persisted)document.documentElement.classList.remove('leave','leave-all')});
boot();
