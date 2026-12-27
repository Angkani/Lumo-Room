var $=function(s,r){return (r||document).querySelector(s)};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var uid=function(){return (Math.random().toString(36)+'000000').slice(2,9)};
var KEY='lumo-desk-ui';
var CE=(function(){var t=document.createElement('span');t.setAttribute('contenteditable','plaintext-only');return t.contentEditable==='plaintext-only'?'plaintext-only':'true'})();

/* ───── helpers ───── */
function pad(n,w){n=String(n);while(n.length<(w||4))n='0'+n;return n}
function iso(d){return d.getFullYear()+'-'+pad(d.getMonth()+1,2)+'-'+pad(d.getDate(),2)}
function hm(d){return pad(d.getHours(),2)+':'+pad(d.getMinutes(),2)}
function addDays(d,n){var x=new Date(d);x.setDate(x.getDate()+n);return x}
function fmtDate(s){if(!s)return '';var p=s.split('-');return p.length===3?p[2]+'-'+p[1]+'-'+p[0]:s}
function num(s){var n=parseFloat(String(s==null?'':s).replace(/[^0-9.\-]/g,''));return isNaN(n)?0:n}
function money(n){return Number(n||0).toLocaleString('en-PH',{minimumFractionDigits:2,maximumFractionDigits:2})}
function peso(n){return '₱ '+money(n)}
function getP(o,p){return p.split('.').reduce(function(a,k){return a==null?a:a[k]},o)}
function setP(o,p,v){var ks=p.split('.'),l=ks.pop(),t=ks.reduce(function(a,k){return a[k]},o);t[l]=v}
/* flat-list morph: keeps existing buttons so class changes can animate */
function morph(el,html){
  var t=document.createElement('template');t.innerHTML=html;var n=t.content.children,o=el.children,same=true,pill=el.querySelector(':scope>.pill'),oc=[].filter.call(o,function(x){return !x.classList.contains('pill')});
  if(oc.length!==n.length)same=false;
  else for(var i=0;i<n.length;i++){if(oc[i].tagName!==n[i].tagName||JSON.stringify(Object.assign({},oc[i].dataset))!==JSON.stringify(Object.assign({},n[i].dataset))){same=false;break}}
  if(same){for(var j=0;j<n.length;j++){if(oc[j].className!==n[j].className)oc[j].className=n[j].className;if(oc[j].innerHTML!==n[j].innerHTML)oc[j].innerHTML=n[j].innerHTML;var ti=n[j].getAttribute('title');if(ti!==oc[j].getAttribute('title')){ti==null?oc[j].removeAttribute('title'):oc[j].setAttribute('title',ti)}}return}
  el.innerHTML=html;
}
/* sliding pill behind the active button of every segmented control */
function syncSegs(){
  $$('.seg,.nav').forEach(function(sg){
    var on=sg.querySelector(':scope>button.on'),pl=sg.querySelector(':scope>.pill');
    if(!on||sg.offsetParent===null){if(pl)pl.style.opacity=0;return}
    var fresh=false;if(!pl){pl=document.createElement('i');pl.className='pill';sg.insertBefore(pl,sg.firstChild);fresh=true}
    var gr=sg.getBoundingClientRect(),br=on.getBoundingClientRect(),sc=sg.offsetWidth?gr.width/sg.offsetWidth:1,L=Math.round((br.left-gr.left)/sc*10)/10-sg.clientLeft,W=Math.round(br.width/sc*10)/10,T=Math.round((br.top-gr.top)/sc*10)/10-sg.clientTop,H=Math.round(br.height/sc*10)/10;
    if(fresh&&sg._last){pl.style.transition='none';pl.style.cssText+=';left:'+sg._last[0]+'px;width:'+sg._last[1]+'px;top:'+sg._last[2]+'px;height:'+sg._last[3]+'px;opacity:1';void pl.offsetWidth;pl.style.transition=''}
    else if(fresh){pl.style.transition='none';pl.style.cssText+=';left:'+L+'px;width:'+W+'px;top:'+T+'px;height:'+H+'px';void pl.offsetWidth;pl.style.transition=''}
    pl.style.left=L+'px';pl.style.width=W+'px';pl.style.top=T+'px';pl.style.height=H+'px';pl.style.opacity=1;
    sg._last=[L,W,T,H];
  });
}
var segRaf=0,segT=0;function segSoon(){cancelAnimationFrame(segRaf);segRaf=requestAnimationFrame(syncSegs);clearTimeout(segT);segT=setTimeout(syncSegs,450)}
new MutationObserver(segSoon).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
window.addEventListener('resize',segSoon);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(segSoon);
/* money numbers count up when a page is entered */
function countUp(root){
  if(!root||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  $$('.kpi b',root).forEach(function(b){
    var t=b.textContent.trim(),m=t.match(/^₱\s?([\d,]+(?:\.\d+)?)$/);if(!m)return;var v=parseFloat(m[1].replace(/,/g,''));if(!(v>0))return;
    var t0=performance.now(),D=750;
    (function f(now){var p=Math.min(1,(now-t0)/D),e=1-Math.pow(1-p,3);b.textContent=p<1?peso(v*e):t;if(p<1)requestAnimationFrame(f)})(t0);
  });
}
function toast(m){var t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(function(){t.classList.remove('on')},2200)}

var ONES=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
var TENS=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
function chunk(n){var s='';if(n>=100){s+=ONES[Math.floor(n/100)]+' Hundred ';n%=100}if(n>=20){s+=TENS[Math.floor(n/10)]+(n%10?'-'+ONES[n%10]:'')+' '}else if(n>0){s+=ONES[n]+' '}return s}
function words(n){if(n===0)return 'Zero';var u=['','Thousand','Million','Billion'],o='',i=0;while(n>0){var c=n%1000;if(c)o=chunk(c)+u[i]+' '+o;n=Math.floor(n/1000);i++}return o.trim()}
function pesoWords(a){var p=Math.floor(a+1e-9),c=Math.round((a-p)*100);if(c===100){p++;c=0}return words(p)+' Pesos'+(c?' and '+pad(c,2)+'/100':'')+' Only'}

/* ───── defaults & state ───── */
var OLD_FOOT='(+63) 932-504-8023  ·  lumoproduction.business@gmail.com  ·  lumo-room.vercel.app  ·  @lumoroom  ·  @lumo.room';
var FOOT='lumoproduction.business@gmail.com';
var DV=3;
var PAY='GCash: (+63) 932-504-8023\nAccount name: Lumo\nSend proof of payment with the document number.';
var TERMS_R=['1. Equipment must be returned on the agreed date and time. Late returns are charged an additional day.','2. The renter is responsible for any loss or damage while the equipment is in their possession.','3. A valid government ID and a refundable security deposit are required upon release.','4. Rates are per day (24 hours). A booking is confirmed once the downpayment is received.','5. Cancellations made less than 24 hours before pick-up forfeit the downpayment.'].join('\n');
var TERMS_P=['1. A downpayment secures the booking; the balance is due before final delivery.','2. Coverage beyond the agreed hours is billed per extra hour.','3. Final deliverables are released within the agreed turnaround after full payment.','4. Rescheduling is subject to crew availability; cancellations forfeit the downpayment.','5. Raw files are not included unless stated in the package.'].join('\n');
var DETAILS_P=['Photographers','Videographers','Coverage hours','Expected photo output','Video deliverables','Hard copy (album / prints)','Turnaround time','Call time','Logistics & transport','Crew meals / accommodation'].join('\n');
var STATUSES=['Draft','Sent','Confirmed','Released','Returned','Completed','Cancelled'];
function mkTypes(p,on){var L={quotation:'Quotation',invoice:'Invoice',receipt:'Receipt',checklist:'Equipment Checklist'},o={};['quotation','invoice','receipt','checklist'].forEach(function(k){o[k]={on:on.indexOf(k)>-1,label:L[k],prefix:p[k],next:1}});return o}
function seed(){
  var R={id:uid(),name:'Lumo',sub:'RENTALS',kind:'rental',gear:true,logo:'',digits:4,
    types:mkTypes({quotation:'QUO',invoice:'INV',receipt:'RCT',checklist:'CHL'},['quotation','invoice','receipt','checklist']),
    defaults:{dueDays:7,vat:12,vatOn:false,sigBy:'',terms:TERMS_R,payInfo:PAY,footer:FOOT,qrUrl:'https://lumo-room.vercel.app',qrOn:true,notes:'',details:''},
    back:{title:'Visit Us!',phone:'0932-504-8023',seal:'LUMO · ROOM',brand:'LUMO RENTALS',qr:'https://lumo-room.vercel.app'},
    lib:{items:[],addons:[],
      packages:['Classic','Premium','Enterprise'].map(function(n){return {id:uid(),name:n+' Package',desc:'',inc:[],rate:'',img:'',avail:true}})}};
  var P={id:uid(),name:'Lumo',sub:'PRODUCTION',kind:'production',gear:false,logo:'',digits:4,
    types:mkTypes({quotation:'PRD-QUO',invoice:'PRD-INV',receipt:'PRD-RCT',checklist:'PRD-CHL'},['quotation','invoice']),
    defaults:{dueDays:7,vat:12,vatOn:false,sigBy:'',terms:TERMS_P,payInfo:PAY,footer:FOOT,qrUrl:'https://lumo-room.vercel.app',qrOn:true,notes:'',details:DETAILS_P},
    back:{title:'Visit Us!',phone:'0932-504-8023',seal:'LUMO · ROOM',brand:'LUMO PRODUCTION',qr:'https://lumo-room.vercel.app'},
    lib:{items:[],addons:[],packages:[]}};
  return {v:2,dv:DV,team:[],lastBackup:0,divisions:[R,P],docs:[],logs:[],app:{name:'Lumo Desk'},ui:{view:'dash',div:R.id,me:'',sel:null,zoom:.7,q:'',tf:'',checked:[],dash:{range:'month',from:'',to:'',cmp:'prev',div:'',year:new Date().getFullYear()}}};
}
function normalize(j){var f=seed();j.app=j.app||f.app;j.ui=Object.assign({},f.ui,j.ui||{});j.ui.dash=Object.assign({},f.ui.dash,j.ui.dash||{});
  if(!Array.isArray(j.team))j.team=[];if(!j.logs)j.logs=[];if(!j.docs)j.docs=[];
  j.divisions.forEach(function(v){v.lib=v.lib||{items:[],addons:[],packages:[]};['items','addons','packages'].forEach(function(k){v.lib[k]=v.lib[k]||[];v.lib[k].forEach(function(x){if(x.avail===undefined)x.avail=true;if(x.stock===undefined)x.stock=''})})});
  j.docs.forEach(function(d){
    if(!d.payments){d.payments=[];var p=parseFloat(String(d.paid||'').replace(/[^0-9.]/g,''));if(p>0)d.payments.push({id:uid(),date:d.date,amount:p,method:d.method||'',ref:d.ref||'',note:''})}
    if(!Array.isArray(d.items))d.items=[];
    /* empty placeholder lines carry no data - lines are now added from the inventory only */
    d.items=d.items.filter(function(it){return String(it.name||'').trim()||num(it.rate)>0});
    if(!d.sigBy&&d.staff)d.sigBy=d.staff;
  });
  if((j.dv||0)<3){
    j.divisions.forEach(function(v){if(v.defaults){if(v.defaults.footer===OLD_FOOT)v.defaults.footer=FOOT;if(v.defaults.sigBy==='Lumo Rentals'||v.defaults.sigBy==='Lumo Production')v.defaults.sigBy=''}});
    j.docs.forEach(function(d){if(d.footer===OLD_FOOT)d.footer=FOOT});
    j.dv=3;
  }
  return j}
/* S = the whole Desk in memory. Where it is kept: settings + documents on the server, the screen state (which page, filters, zoom) in this browser only. See store.js. */
var S=seed();
function persist(now){NOIDX=null;DOCMAP=null;syncTouch(now)}
function divById(id){return S.divisions.filter(function(d){return d.id===id})[0]}
function curDiv(){return divById(S.ui.div)||S.divisions[0]}
function divOf(d){return divById(d.div)||curDiv()}
function cur(){return S.docs.filter(function(d){return d.id===S.ui.sel})[0]}
function docLabel(d){var p=d.prefix;return '#'+(p?p+'-':'')+d.no}
function log(ev,d,detail){var e={t:Date.now(),ev:ev,doc:d?docLabel(d):'',div:d?divOf(d).sub:'',detail:detail||'',by:S.ui.me||''};S.logs.push(e);LOGQ.push(e);if(S.logs.length>3000)S.logs.splice(0,S.logs.length-3000);persist()}

function nextNo(div,type){var t=div.types[type],m=0;S.docs.forEach(function(d){if(d.div===div.id&&d.type===type){var n=parseInt(d.no,10);if(n>m)m=n}});return Math.max(+t.next||1,m+1)}
function newDoc(div,type,over){
  var t=div.types[type],n=nextNo(div,type);t.next=n+1;var now=new Date(),df=div.defaults;
  return Object.assign({id:uid(),div:div.id,type:type,prefix:t.prefix,no:pad(n,div.digits),created:Date.now(),updated:Date.now(),
    date:iso(now),time:hm(now),due:iso(addDays(now,+df.dueDays||7)),
    client:'',company:'',contact:'',email:'',address:'',event:'',eventDate:'',venue:'',start:'',end:'',days:'',pickup:'',ret:'',
    details:(df.details||'').split('\n').map(function(s){return s.trim()}).filter(Boolean).map(function(l){return {l:l,v:''}}),
    items:[],discount:'',discountType:'amount',fee:'',feeLabel:'Delivery fee',vatOn:!!df.vatOn,vatRate:String(df.vat),
    paid:'',deposit:'',method:'Cash',ref:'',notes:df.notes||'',terms:df.terms,payInfo:df.payInfo,footer:df.footer,qrUrl:df.qrUrl,qrOn:df.qrOn!==false,
    sigClient:'',sigBy:S.ui.me||'',payments:[],srcId:'',logged:false,idDoc:'',idPrint:false,status:'Draft',staff:S.ui.me||'',source:'',memo:'',depRet:false},over||{});
}
function calc(d){
  var rent=divOf(d).kind==='rental';
  var rd=+d.days>0?+d.days:(d.start&&d.end?Math.max(1,Math.round((new Date(d.end)-new Date(d.start))/864e5)+1):1);
  var rows=d.items.map(function(it){var q=num(it.qty),days=rent?(num(it.days)||rd):1,rate=num(it.rate);return {q:q,days:days,rate:rate,total:q*days*rate,used:!!(String(it.name||'').trim()||rate)}});
  var sub=rows.reduce(function(a,r){return a+r.total},0),fee=num(d.fee);
  var disc=d.discountType==='percent'?sub*num(d.discount)/100:num(d.discount);if(disc>sub)disc=sub;
  var taxable=Math.max(0,sub-disc+fee),vat=d.vatOn?taxable*num(d.vatRate)/100:0,grand=taxable+vat,paid=(d.payments||[]).reduce(function(a,p){return a+num(p.amount)},0);
  return {rows:rows,rd:rd,sub:sub,fee:fee,disc:disc,vat:vat,grand:grand,paid:paid,balance:grand-paid,deposit:num(d.deposit)};
}
function payStatus(c){return c.grand>0?(c.balance<-0.005?'OVERPAID':c.balance<=0.005?'PAID':(c.paid>0?'PARTIAL':'UNPAID')):''}
function stLabel(type,st){if(st==='OVERPAID')return 'Overpaid';if(type==='receipt')return st==='PAID'?'Paid in full':st==='PARTIAL'?'Partial payment':'Unpaid';return st||'Draft'}

/* completeness: [path, message] */
function missing(d){
  var div=divOf(d),m=[],rent=div.kind==='rental',c=calc(d);
  if(!d.client.trim())m.push(['client','Client name']);
  if(!d.logged&&!d.contact.trim())m.push(['contact','Contact number']);
  var any=false;
  d.items.forEach(function(it,i){var n=String(it.name||'').trim(),r=num(it.rate);if(n||r)any=true;
    if((n||r)&&!n)m.push(['items.'+i+'.name','Item '+(i+1)+' name']);if((n||r)&&!(r>0))m.push(['items.'+i+'.rate','Item '+(i+1)+' rate'])});
  if(!any)m.push(['items','At least one item from the inventory']);
  else if(c.paid>0&&c.grand<=0)m.push(['items','Document total is ₱0 but a payment is recorded']);
  if(rent&&d.type!=='receipt'&&!d.logged){if(!d.start)m.push(['start','Start date']);if(!d.end)m.push(['end','End date'])}
  if(!rent&&!d.logged&&!d.event.trim())m.push(['event','Project / event']);
  if(!d.logged&&(d.type==='quotation'||d.type==='invoice')){if(!d.due)m.push(['due',d.type==='quotation'?'Valid-until date':'Due date'])}
  if(d.type==='receipt'&&!(c.paid>0))m.push(['paid','A recorded payment']);
  if(!d.logged&&!String(d.sigBy||'').trim())m.push(['sigBy','Released by (team member)']);
  if(dupNo(d))m.push(['no','Document number is already used by another document']);
  return m;
}
function missMap(d){var o={};missing(d).forEach(function(x){o[x[0]]=x[1]});return o}

/* ───── chains (quotation → invoice → receipt) & stock ───── */
var NOIDX=null,DOCMAP=null;
function noKey(x){return x.div+'|'+x.type+'|'+x.prefix+'|'+String(x.no).trim()}
function dupNo(d){if(!NOIDX){NOIDX={};S.docs.forEach(function(x){var k=noKey(x);NOIDX[k]=(NOIDX[k]||0)+1})}return (NOIDX[noKey(d)]||0)>1}
function byId(id){if(!DOCMAP){DOCMAP={};S.docs.forEach(function(x){DOCMAP[x.id]=x})}return DOCMAP[id]||S.docs.filter(function(x){return x.id===id})[0]}
function rootKey(d){var cur=d,n=0;while(cur.srcId&&byId(cur.srcId)&&n++<50)cur=byId(cur.srcId);return cur.srcId||cur.id}
function chainOf(d){var k=rootKey(d);return S.docs.filter(function(x){return rootKey(x)===k})}
function invEntry(div,id){var r=null;['items','addons','packages'].forEach(function(k){div.lib[k].forEach(function(x){if(x.id===id)r=x})});return r}
var ACTIVE=['Draft','Sent','Confirmed','Released'];
/* units of an inventory item already promised to OTHER bookings that overlap [from,to] */
function committed(div,invId,from,to,exclude){
  var seen={},tot=0,ex=exclude?rootKey(exclude):'';
  S.docs.forEach(function(x){
    if(x.div!==div.id||x.logged||x.type==='quotation'||x.type==='checklist'||ACTIVE.indexOf(x.status)<0)return;
    if(!x.start||!x.end)return;if(x.start>to||x.end<from)return;
    var k=rootKey(x);if(k===ex)return;
    var q=0;x.items.forEach(function(it){if(it.inv===invId)q+=num(it.qty)});if(!q)return;
    if(!seen[k]||seen[k]<q)seen[k]=q;
  });
  Object.keys(seen).forEach(function(k){tot+=seen[k]});return tot;
}
function windowOf(d){var t=iso(new Date()),f=d.start||d.end||t,e=d.end||d.start||t;if(e<f)e=f;return [f,e]}
/* stock state of an inventory entry for a given document: {t:'none|ok|low|out|na', free, msg} */
function stockFor(d,en){
  var div=divOf(d);if(div.kind!=='rental'||!en)return {t:'none'};
  if(en.avail===false)return {t:'na',msg:'Marked not available in the inventory'};
  if(en.stock===''||en.stock==null||isNaN(parseFloat(en.stock)))return {t:'none'};
  var w=windowOf(d),free=num(en.stock)-committed(div,en.id,w[0],w[1],d);
  return {t:free<=0?'out':free<=1?'low':'ok',free:free,msg:free<=0?'None left for these dates':free+' left for these dates'};
}
/* does this document type check stock at all? quotations never do */
function checksStock(d){return divOf(d).kind==='rental'&&d.type!=='quotation'&&d.type!=='checklist'&&!d.logged}
function stockWarnings(d){
  var out={};if(!checksStock(d))return out;var div=divOf(d),w=windowOf(d),need={};
  d.items.forEach(function(it){if(it.inv)need[it.inv]=(need[it.inv]||0)+num(it.qty)});
  d.items.forEach(function(it,i){if(!it.inv)return;var en=invEntry(div,it.inv);if(!en)return;
    if(en.avail===false){out[i]='Not available — marked unavailable in the inventory';return}
    if(en.stock===''||isNaN(parseFloat(en.stock)))return;
    var free=num(en.stock)-committed(div,en.id,w[0],w[1],d);
    if(need[it.inv]>free)out[i]='Only '+Math.max(0,free)+' free for '+fmtDate(w[0])+(w[1]!==w[0]?' – '+fmtDate(w[1]):'')+' (this document uses '+need[it.inv]+')';
  });return out;
}

/* ───── sheet rendering ───── */
var EDIT=true,MISS={};
function ed(path,val,o){o=o||{};var v=val==null?'':String(val);
  if(!EDIT){return v?(o.m?'<span class="pw">'+esc(v)+'</span>':esc(v)):''}
  return '<span class="ed'+(o.c?' '+o.c:'')+(MISS[path]?' miss':'')+'" contenteditable="'+CE+'" spellcheck="false" data-b="'+path+'"'+(o.n?' data-n="'+o.n+'"':'')+(o.m?' data-m="1"':'')+(o.def?' data-def="'+o.def+'"':'')+' data-ph="'+esc(o.ph||'')+'">'+esc(v)+'</span>'}
function mon(v){return String(v)===''?'':money(num(v))}
function dd(path,val,ph){if(!EDIT)return esc(fmtDate(val));return '<span class="ed dd'+(MISS[path]?' miss':'')+'" data-d="'+path+'" data-ph="'+esc(ph||'Date')+'">'+esc(fmtDate(val))+'</span>'}
function tt(path,val,ph){if(!EDIT)return esc(val);return '<span class="ed tt2" data-t="'+path+'" data-ph="'+esc(ph||'Time')+'">'+esc(val)+'</span>'}
function qrSvg(url){
  if(!url)return '';
  var q=window.LumoQR(url,'M'),n=q.getModuleCount(),p='';
  for(var r=0;r<n;r++)for(var c=0;c<n;c++)if(q.isDark(r,c))p+='M'+c+' '+r+'h1v1h-1z';
  return '<svg viewBox="-2 -2 '+(n+4)+' '+(n+4)+'" xmlns="http://www.w3.org/2000/svg"><path d="'+p+'" fill="#000"/></svg>';
}
/* The logo on paper: the website's own logo unless this division was given its own picture (Settings), or asked for the drawn mark.
   An older "Use the website logo" choice (a copy of that same address) follows the website too, so a new site logo reaches the paper by itself. */
/* every logo goes through ?t=1: the server cuts away the empty margin of the picture file, so the mark itself fills the space on paper */
function trimmedLogo(src){return src.split('?')[0]+'?w=800&t=1'}
function siteLogoSrc(){return BRAND&&BRAND.logo?trimmedLogo('/m/'+BRAND.logo):''}
function paperLogo(div){
  var own=div.logo||'';
  if(own&&!(BRAND&&BRAND.logo&&own.indexOf('/m/'+BRAND.logo)===0))return {src:trimmedLogo(own),site:false};
  var site=siteLogoSrc();
  if(div.noSiteLogo||!site)return {src:'',site:false};
  return {src:site,site:true};
}
/* if the website logo cannot load (offline, Drive busy), the paper shows the drawn mark instead of a broken picture */
document.addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='IMG'&&t.classList&&t.classList.contains('lg')&&t.classList.contains('pic'))t.outerHTML=markSvg()},true);
function logoMode(div){var l=paperLogo(div);return l.site?'site':l.src?'custom':'mark'}
function markSvg(){return '<svg class="lg" viewBox="0 0 60 82" fill="none" stroke="currentColor"><path d="M46 5 L5 71" stroke-width="2.4" stroke-linecap="round"/><path d="M47 5 L55 60" stroke-width="1.8" stroke-linecap="round"/><path d="M41 8 L50 6M38 14 L49 9M35 20 L50 13" stroke-width="1" stroke-linecap="round"/><ellipse cx="30" cy="74" rx="27" ry="3.6" fill="currentColor" stroke="none"/></svg>'}
function logoHtml(div){
  var l=paperLogo(div);
  if(l.src)return '<img class="lg pic'+(l.site?' site'+(BRAND.mono?' mono':''):'')+'" src="'+esc(l.src)+'" alt="">';
  return markSvg();
}
function kv(label,inner,o){o=o||{};if(!EDIT&&!inner&&!o.ln)return '';return '<div class="kv'+(o.ln?' ln':'')+(o.full?' full':'')+(o.x?' x':'')+'"><span>'+label+'</span><b>'+(inner||'&nbsp;')+'</b></div>'}
function trow(cls,label,val,show){if(!EDIT&&!show)return '';return '<div class="tr '+cls+(EDIT&&!show?' ghost':'')+'"><span>'+label+'</span><b>'+val+'</b></div>'}

function itemRows(d,c,div,chk,rent){
  var out='',k=0,warn=EDIT?stockWarnings(d):{};
  d.items.forEach(function(it,i){
    var r=c.rows[i];if(!EDIT&&!r.used)return;k++;
    var img=it.img?'<div class="thumb"><img src="'+esc(it.img)+'" alt=""></div>':'';
    var a=(it.inc||[]).filter(function(x){return String(x).trim()});
    var inc=a.length?'<ul class="inc">'+a.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul>':'';
    var desc='<td><div class="dsw">'+img+'<div class="dtx"><div class="nm">'+esc(it.name)+'</div>'+(it.desc?'<div class="de">'+esc(it.desc)+'</div>':'')+inc+(warn[i]?'<div class="stw">⚠ '+esc(warn[i])+'</div>':'')+'</div></div></td>';
    var no='<td class="n">'+(EDIT?'<button class="rm" data-rm="'+i+'" title="Remove line">×</button>':'')+'<b>'+k+'</b></td>';
    var qty='<td class="c">'+ed('items.'+i+'.qty',it.qty,{n:'i',ph:'1'})+'</td>';
    if(chk)out+='<tr>'+no+desc+qty+'<td class="gc"></td><td class="gc"></td></tr>';
    else out+='<tr>'+no+desc+qty+(rent?'<td class="c">'+ed('items.'+i+'.days',it.days,{n:'i',ph:String(c.rd)})+'</td>':'')+
      '<td class="r">'+(it.rate===''?'':money(num(it.rate)))+'</td><td class="r" data-c="rt.'+i+'">'+money(r.total)+'</td></tr>';
  });
  return out||'<tr><td colspan="6" class="hint" style="text-align:center;color:#888;padding:2em">'+(EDIT?'No items yet — use “+ Add item” below':'No items')+'</td></tr>';
}

function front(d){
  var div=divOf(d),T=div.types[d.type],rent=div.kind==='rental',chk=d.type==='checklist',c=calc(d),st=payStatus(c);
  var prefix=EDIT?ed('prefix',d.prefix,{ph:'PRE'})+'-':(d.prefix?esc(d.prefix)+'-':'');
  var pill='';
  if(d.type==='quotation')pill='<div class="pill">Valid until '+dd('due',d.due)+'</div>';
  else if(d.type==='invoice')pill='<div class="pill'+(st==='PAID'?' paid':'')+'" data-c="pill"><span data-c="st">'+esc(stLabel('invoice',st))+'</span><span class="duep"> · Due '+dd('due',d.due)+'</span></div>';
  else if(d.type==='receipt')pill='<div class="pill'+(st==='PAID'?' paid':'')+'" data-c="pill"><span data-c="st">'+esc(stLabel('receipt',st))+'</span></div>';
  var head='<div class="topbar"></div><header class="hd"><div class="brand">'+logoHtml(div)+'<div class="sep"></div><div><b>'+esc(div.name)+'</b><span>'+esc(div.sub)+'</span></div></div>'+
    '<div class="meta"><div class="dt">'+esc(T.label)+'</div><div class="no">#'+prefix+ed('no',d.no,{ph:'0001'})+'</div><div class="d">'+dd('date',d.date)+'<span class="dsp"> · </span><br>'+tt('time',d.time)+'</div>'+pill+'</div></header><div class="rule"></div>';
  /* parties */
  var left,right;
  if(chk){left=kv('Name',ed('client',d.client,{ph:'Full name'}),{ln:1})+kv('Contact',ed('contact',d.contact,{ph:'Contact no.'}),{ln:1})+kv('ID presented',d.idPrint?esc(d.idDoc):'',{ln:1,full:1})}
  else left=kv('Name',ed('client',d.client,{ph:'Full name'}))+kv('Company',ed('company',d.company,{ph:'Company (optional)'}))+kv('Contact',ed('contact',d.contact,{ph:'Contact no.'}))+kv('Email',ed('email',d.email,{ph:'Email (optional)'}))+kv('Address',ed('address',d.address,{ph:'Address (optional)'}),{full:1});
  var ln=chk?1:0;
  if(rent){
    var per=(d.start||d.end||EDIT)?'<span style="white-space:nowrap">'+dd('start',d.start,'Start')+' → '+dd('end',d.end,'End')+' · '+ed('days',d.days,{n:'i',ph:String(c.rd)})+' day'+(c.rd>1?'s':'')+'</span>':'';
    var sch=(d.pickup||d.ret||EDIT)?'Pick-up '+tt('pickup',d.pickup,'--:--')+' · Return '+tt('ret',d.ret,'--:--'):'';
    right=kv('Project / event',ed('event',d.event,{ph:'Project or event'}),{ln:ln,full:1})+kv('Rental period',per,{ln:ln,full:1})+kv('Pick-up / return',sch,{ln:ln,full:1});
  }else right=kv('Project / event',ed('event',d.event,{ph:'Project or event'}),{full:1})+kv('Event date',dd('eventDate',d.eventDate,'Event date'),{full:1})+kv('Venue / location',ed('venue',d.venue,{ph:'Venue'}),{full:1});
  var parties='<section class="pty"><div class="pc"><h5>'+(chk?'Renter':'Billed to')+'</h5><div class="kg">'+left+'</div></div><div class="pc"><h5>'+(rent?'Rental details':'Project details')+'</h5>'+right+'</div></section>';
  /* scope rows */
  var scope='',rows=d.details||[];
  if(EDIT||rows.some(function(r){return String(r.v).trim()})){
    scope='<section class="scope"><h5>'+(rent?'Additional details':'Scope &amp; deliverables')+'</h5><div class="sc">'+
      rows.map(function(r,j){if(!EDIT&&!String(r.v).trim())return '';return '<div class="r"><span>'+ed('details.'+j+'.l',r.l,{ph:'Label'})+'</span><b>'+ed('details.'+j+'.v',r.v,{ph:'—'})+'</b>'+(EDIT?'<button class="rm" style="left:auto;right:-1.9em" data-rmd="'+j+'">×</button>':'')+'</div>'}).join('')+'</div>'+
      (EDIT?'<div class="addbar" style="margin:.6em 0 0"><button data-adddet>+ Detail row</button></div>':'')+'</section>';
  }
  /* table */
  var th=chk?'<th class="n">No.</th><th>Item</th><th class="c">Qty</th><th class="c">Before</th><th class="c">After</th>':
    '<th class="n">No.</th><th>'+(rent?'Item Description':'Description')+'</th><th class="c">Qty</th>'+(rent?'<th class="c">Days</th>':'')+'<th class="r">Rate</th><th class="r">Total</th>';
  var table='<table class="tbl"><thead><tr>'+th+'</tr></thead><tbody>'+itemRows(d,c,div,chk,rent)+'</tbody></table>'+
    (EDIT?'<div class="addbar'+(MISS.items?' miss':'')+'" data-mk="items"><button data-lib="items">+ Add item</button><button data-lib="addons">+ Add-on</button><button data-lib="packages">+ Package</button></div>':'');
  /* lower */
  var lower='';
  if(chk){
    lower='<section class="lower" style="grid-template-columns:1fr"><div><div class="lb">Condition notes / remarks</div><div class="lines"><i></i><i></i><i></i></div>'+
      ((d.notes||EDIT)?'<div class="tx" style="margin-top:1em">'+ed('notes',d.notes,{m:1,ph:'Notes'})+'</div>':'')+
      ((c.deposit||EDIT)?'<div class="tx" style="margin-top:.8em"><b>Security deposit held:</b> ₱ '+ed('deposit',mon(d.deposit),{n:'m',ph:'0.00'})+'</div>':'')+'</div></section>';
  }else{
    var dl=EDIT?ed('discount',d.discount,{n:'i',ph:'0'})+' <span class="tg" data-tg="dtype">'+(d.discountType==='percent'?'%':'₱')+'</span>':(d.discountType==='percent'?(num(d.discount))+'%':'');
    var tot='<div class="tot">'+trow('','Subtotal','<span data-c="sub">'+peso(c.sub)+'</span>',true)+
      trow('','Discount '+(EDIT?'('+dl+')':d.discountType==='percent'&&num(d.discount)?'('+dl+')':''),'- <span data-c="disc">'+peso(c.disc)+'</span>',c.disc>0)+
      trow('',ed('feeLabel',d.feeLabel,{ph:'Extra fee'}),'₱ '+ed('fee',mon(d.fee),{n:'m',ph:'0.00'}),c.fee>0)+
      trow('',EDIT?'VAT ('+ed('vatRate',d.vatRate,{n:'i',ph:'12'})+'%) <span class="tg" data-tg="vat">'+(d.vatOn?'on':'off')+'</span>':'VAT ('+esc(d.vatRate)+'%)','<span data-c="vat">'+peso(c.vat)+'</span>',!!d.vatOn)+
      trow('gt','Grand Total','<span data-c="grand">'+peso(c.grand)+'</span>',true)+
      trow('',d.type==='quotation'?'Downpayment':'Amount paid','- ₱ <span data-c="paid">'+money(c.paid)+'</span>'+(EDIT?' <span class="tg" data-pay="1">+ record</span>':''),c.paid>0);
    if(EDIT||c.paid>0||d.type==='invoice'||d.type==='receipt')tot+='<div class="bal"><span>'+(d.type==='quotation'?'Balance':'Balance due')+'</span><b data-c="bal">'+peso(Math.max(c.balance,0))+'</b></div>';
    tot+='</div>';
    if(EDIT||c.deposit)tot+='<div class="dep'+(EDIT&&!c.deposit?' ghost':'')+'">Refundable security deposit: ₱ '+ed('deposit',mon(d.deposit),{n:'m',ph:'0.00'})+'</div>';
    var lf='',lp=(d.payments||[]).slice(-1)[0]||{};
    if(d.type==='receipt')lf+='<div class="rcv"><div class="lb">Amount received</div><div class="big" data-mk="paid" data-c="paidAmt">'+peso(c.paid)+'</div><div class="w" data-c="words">'+(c.paid?pesoWords(c.paid):'')+'</div><div class="mt">'+esc(lp.method||'')+(lp.ref?' · Ref. '+esc(lp.ref):'')+(EDIT&&!c.paid?'<span class="tg" data-pay="1" style="color:#EFDC9C">Record the payment</span>':'')+'</div></div>';
    if(d.type==='invoice'||d.type==='receipt')lf+='<div class="stamp" data-c="stamp" style="'+(st==='PAID'?'':'display:none')+'">PAID</div>';
    if(d.type!=='receipt'&&(EDIT||d.payInfo))lf+='<div class="blk"><div class="lb">Payment details</div><div class="tx">'+ed('payInfo',d.payInfo,{m:1,ph:'Payment details'})+'</div></div>';
    if(EDIT||d.notes)lf+='<div class="blk"><div class="lb">Notes</div><div class="tx">'+ed('notes',d.notes,{m:1,ph:'Notes (optional)'})+'</div></div>';
    lower='<section class="lower"><div>'+lf+'</div><div>'+tot+'</div></section>';
  }
  /* closing: signatures, terms + qr */
  var cap2=chk?'Received by (client)':(d.type==='quotation'?'Client approval':'Client signature');
  var sigs='<div class="sigs"><div class="sg1"><div class="sn">'+ed('sigBy',d.sigBy,{ph:'Team member name'})+'</div><small>Released by</small></div>'+
    '<div class="sg1"><div class="sn">'+ed('sigClient',d.sigClient||d.client,{def:'client',ph:'Client name'})+'</div><small>'+cap2+'</small></div></div>';
  var tq='';
  if(EDIT||d.terms||(d.qrOn&&d.qrUrl)){
    tq='<div class="tq"><div class="tw"><h4>Terms &amp; Conditions</h4><div class="tt">'+ed('terms',d.terms,{m:1,ph:'Terms & conditions'})+'</div></div>'+
      (d.qrOn&&d.qrUrl?'<div class="qr">'+qrSvg(d.qrUrl)+'</div>':(EDIT?'<div class="qr"></div>':''))+'</div>'+
      (EDIT?'<div style="font-size:.7em;margin-top:.5em;color:#9a8434"><span class="tg" data-tg="qr">QR '+(d.qrOn?'on':'off')+'</span></div>':'');
  }
  var close='<section class="close">'+sigs+tq+'</section>';
  var foot='<footer class="foot">'+ed('footer',d.footer,{ph:'Footer line'})+'</footer>';
  return '<section class="sheet A4 doc-'+d.type+'">'+head+parties+scope+table+'<div class="grow"></div>'+lower+close+foot+'</section>';
}

var ICON_PH='<svg viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1 1 .4 1.9.7 2.8a2 2 0 01-.5 2.1L8.1 9.9a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.8.7a2 2 0 011.7 2z"/></svg>';
function backSheet(div){
  var b=div.back,ring=(b.seal||'LUMO · ROOM').split(/\s*·\s*/).join(' · ');ring='· '+ring+' '+'· '+ring+' '+'· '+ring+' ';
  var seal='<svg viewBox="0 0 100 100"><defs><path id="sealPath" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0"/></defs><text font-family="Montserrat,Arial,sans-serif" font-size="7.4" font-weight="500" fill="#000"><textPath href="#sealPath" textLength="236" lengthAdjust="spacing">'+esc(ring)+'</textPath></text>'+
    (paperLogo(div).src?'<image class="'+(paperLogo(div).site&&BRAND.mono?'mono':'')+'" href="'+esc(paperLogo(div).src)+'" x="27" y="27" width="46" height="46" preserveAspectRatio="xMidYMid meet"/>':'<g transform="translate(34 27) scale(.5)" fill="none" stroke="#000"><path d="M46 5 L5 71" stroke-width="2.6" stroke-linecap="round"/><path d="M47 5 L55 60" stroke-width="2" stroke-linecap="round"/><path d="M41 8 L50 6M38 14 L49 9M35 20 L50 13" stroke-width="1.1" stroke-linecap="round"/><ellipse cx="30" cy="74" rx="27" ry="3.6" fill="#000" stroke="none"/></g>')+'</svg>';
  var br=(b.brand||'').split(' ');var first=br.shift();
  return '<section class="sheet back"><i class="gb l"></i><i class="gb r"></i><div><div class="tag"><div class="seal">'+seal+'</div><div class="qr">'+qrSvg(b.qr)+'</div><div class="vu">'+esc(b.title)+'</div><div class="ph">'+ICON_PH+'<span>'+esc(b.phone)+'</span></div></div><div class="bn"><b>'+esc(first||'')+'</b> '+esc(br.join(' '))+'</div></div></section>';
}
/* ───── documents: detail (fill-out form + preview) ───── */
var DETAIL=false,MISS={},EDIT=false;
function renderPaper(focus){renderDoc(focus)}
function nextStep(d){
  var div=divOf(d),c=calc(d),st=payStatus(c),T=div.types;
  if(d.type==='quotation'&&T.invoice&&T.invoice.on)return {a:'conv:invoice',l:'Next: make invoice'};
  if(d.type==='invoice'&&st!=='PAID'&&st!=='OVERPAID'&&c.grand>0&&d.status!=='Cancelled')return {a:'pay',l:'Next: record payment'};
  if(d.type==='invoice'&&(st==='PAID'||st==='OVERPAID')&&T.receipt&&T.receipt.on&&!chainOf(d).some(function(x){return x.type==='receipt'}))return {a:'conv:receipt',l:'Next: make receipt'};
  return null;
}
function headHtml(d){
  var div=divOf(d),c=calc(d),st=payStatus(c),T=div.types[d.type];
  var others=Object.keys(div.types).filter(function(k){return div.types[k].on&&k!==d.type});
  var pay=(d.type!=='checklist'&&st)?'<span class="pillst '+st.toLowerCase()+'" data-c="paytag">'+esc(d.type==='invoice'||d.type==='receipt'||d.type==='quotation'?PAYTXT[st]||st:st)+'</span>':'<span data-c="paytag"></span>';
  var ns=nextStep(d),n=S.ui.checked.length;
  var menu='<div class="menu" id="moreMenu" hidden><button data-a="dup">Duplicate</button>'+
    (others.length?'<div class="mh">Convert to</div>'+others.map(function(k){return '<button data-a="conv:'+k+'">'+esc(div.types[k].label)+'</button>'}).join(''):'')+
    '<hr><div class="mh">Print</div><button data-a="print">Print this document</button><button data-a="pdf">Download as PDF</button><button data-a="printback">Print the back of the slip</button>'+(n>0?'<button data-a="printsel">Print selected ('+n+')</button>':'')+(isStaff()?'':'<hr><button class="dng" data-a="del">Delete document…</button>')+'</div>';
  var ops=STATUSES.map(function(x){return '<option'+(d.status===x?' selected':'')+'>'+x+'</option>'}).join('');
  return '<div class="dh1"><button class="ib back" data-a="back" aria-label="Back to list"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button><h2>'+esc(docLabel(d))+'</h2><span class="who" data-c="who">'+esc(T.label+' · '+(d.client||'No client yet'))+'</span><span class="sp"></span><div class="moreb"><button class="btn sm" data-a="more">More ▾</button>'+menu+'</div></div>'+
    '<div class="dh2">'+pay+'<select class="stsel" data-f="status" title="Where this job is at">'+ops+'</select>'+(ns?'<button class="next" data-a="'+ns.a+'">'+ns.l+'</button>':'')+'</div>'+
    '<div class="tabs"><button data-tab="form" class="'+(S.ui.dtab!=='preview'?'on':'')+'">Fill out</button><button data-tab="preview" class="'+(S.ui.dtab==='preview'?'on':'')+'">Preview</button></div>';
}
function footHtml(d){
  var c=calc(d),chk=d.type==='checklist';
  var tot=chk?'<div class="tot"><div><small>Items</small><b>'+d.items.length+'</b></div><div><small>Units</small><b>'+c.rows.reduce(function(a,r){return a+r.q},0)+'</b></div></div>':
    '<div class="tot"><div><small>Total</small><b data-c="grand">'+peso(c.grand)+'</b></div><div><small>Balance</small><b data-c="bal">'+peso(Math.max(c.balance,0))+'</b></div></div>';
  return tot+(chk?'':'<button class="btn fpay" data-a="pay">Record payment</button>')+'<button class="btn" data-a="pdf">Download PDF</button><button class="btn pri" data-a="print">Print</button>';
}
var TODO_N=0;
function todoHtml(d){
  var m=missing(d);
  if(!m.length)return '<div class="todo ok" id="todo"><b>Ready to print.</b> Everything required is filled in. Check the <a data-tab="preview" style="cursor:pointer;text-decoration:underline">Preview</a>, then print or download.</div>';
  return '<div class="todo" id="todo"><b>'+m.length+' thing'+(m.length>1?'s':'')+' left before this is ready:</b>'+m.map(function(x){return '<a data-jump="'+esc(x[0])+'">'+esc(x[1])+'</a>'}).join('')+'</div>';
}
function F(label,path,o){o=o||{};var d=cur(),v=getP(d,path);v=v==null?'':v;
  var at=' data-f="'+path+'"'+(o.k?' data-k="'+o.k+'"':'')+(o.ph?' placeholder="'+esc(o.ph)+'"':'')+(o.list?' list="'+o.list+'"':'')+(o.auto?' autocomplete="'+o.auto+'"':' autocomplete="off"');
  var inp;
  if(o.area)inp='<textarea'+at+' style="min-height:'+(o.h||84)+'px">'+esc(v)+'</textarea>';
  else inp='<input type="'+(o.t||'text')+'"'+((o.k==='num'||o.k==='money')?' inputmode="decimal"':o.k==='tel'?' inputmode="tel"':'')+at+' value="'+esc(v)+'">';
  return '<div class="fld'+(MISS[path]?' bad':'')+'"'+(o.full?' style="grid-column:1/-1"':'')+'><label>'+label+(o.req?' <span class="req">*</span>':'')+'</label>'+inp+(o.hint?'<small class="h">'+o.hint+'</small>':'')+'</div>';
}
function CK(label,path,v){return '<label class="chk"><input type="checkbox" data-f="'+path+'"'+(v?' checked':'')+'> '+label+'</label>'}
function sec(n,title,hint,mk){return '<div class="fcard"'+(mk?' data-mk="'+mk+'"':'')+'><h3><span class="n">'+n+'</span>'+title+(hint?'<span class="hint">'+hint+'</span>':'')+'</h3>'}
function formHtml(d){
  var div=divOf(d),rent=div.kind==='rental',chk=d.type==='checklist',c=calc(d),n=0,h='';
  var warn=stockWarnings(d);
  h+=todoHtml(d);
  /* 1 client */
  h+=sec(++n,chk?'Renter':'Client')+'<div class="fg c2">'+F(chk?'Renter name':'Client name','client',{req:1,ph:'Full name',auto:'name'})+F('Contact number','contact',{req:!d.logged,ph:'09xx xxx xxxx',k:'tel',auto:'tel'})+
    (chk?F('ID type / number','idDoc',{ph:'e.g. Driver’s license 1234'})+CK('Print the ID on the checklist','idPrint',d.idPrint):
     F('Company','company',{ph:'Optional'})+F('Email','email',{ph:'Optional',t:'email',auto:'email'})+F('Address','address',{ph:'Optional',full:1}))+'</div></div>';
  /* 2 booking */
  if(rent){
    h+=sec(++n,'Rental period')+'<div class="fg c2">'+F('Project / event','event',{ph:'What is it for?',full:1})+
      F('Start date','start',{t:'date',req:d.type!=='receipt'})+F('End date','end',{t:'date',req:d.type!=='receipt'})+
      F('Days','days',{k:'num',ph:String(c.rd),hint:'Fills in by itself from the dates. Change it only if you charge a different number of days.'})+'<div></div>'+
      F('Pick-up time','pickup',{t:'time'})+F('Return time','ret',{t:'time'})+'</div></div>';
  }else{
    h+=sec(++n,'Project')+'<div class="fg c2">'+F('Project / event','event',{req:!d.logged,ph:'e.g. Wedding of A & B',full:1})+F('Event date','eventDate',{t:'date'})+F('Venue / location','venue',{ph:'Where?'})+'</div></div>';
  }
  /* details rows */
  h+='<div class="fcard"><h3>'+(rent?'Additional details':'Scope &amp; deliverables')+'<span class="hint">shown on the document</span></h3>'+
    (d.details||[]).map(function(r,j){return '<div class="fg" style="grid-template-columns:1fr 1.4fr auto;align-items:start"><div class="fld"><input data-f="details.'+j+'.l" placeholder="Label" value="'+esc(r.l)+'"></div><div class="fld"><input data-f="details.'+j+'.v" placeholder="Value" value="'+esc(r.v)+'"></div><button class="rmb" style="border:0;background:#f3e1df;color:#a33;border-radius:50%;width:34px;height:34px;font-size:17px" data-a="rmdet" data-i="'+j+'" aria-label="Remove row">×</button></div>'}).join('')+
    '<div class="addrow"><button class="btn sm" data-a="adddet">+ Add detail row</button></div></div>';
  /* items */
  h+=sec(++n,'Items','from your inventory','items')+(d.items.length?d.items.map(function(it,i){var r=c.rows[i];
      var inc=(it.inc||[]).filter(function(x){return String(x).trim()});
      return '<div class="li">'+(it.img?'<img class="im" src="'+esc(it.img)+'" alt="">':'<div class="ph im">▢</div>')+'<div><b>'+esc(it.name)+'</b><small>'+(it.rate!==''?peso(num(it.rate)):'No rate')+(rent&&!chk?' per day':'')+(it.desc?' · '+esc(it.desc):'')+'</small>'+(inc.length?'<div class="inc">Includes: '+esc(inc.join(' · '))+'</div>':'')+'</div><button class="rmb" data-a="rmi" data-i="'+i+'" aria-label="Remove item">×</button>'+
        '<div class="r2"><div class="ctl"><div><label>Qty</label><input data-f="items.'+i+'.qty" data-k="num" inputmode="decimal" value="'+esc(it.qty)+'"></div>'+(rent&&!chk?'<div><label>Days</label><input data-f="items.'+i+'.days" data-k="num" inputmode="decimal" placeholder="'+c.rd+'" value="'+esc(it.days)+'"></div>':'')+'</div>'+(chk?'':'<div class="amt" data-c="rt.'+i+'">'+peso(r.total)+'</div>')+'</div>'+(warn[i]?'<div class="sw">⚠ '+esc(warn[i])+'</div>':'')+'</div>'}).join(''):'<p class="note" style="margin:0 0 12px">Nothing added yet. Pick from your inventory — prices and details come from there.</p>')+
    '<div class="addrow'+(MISS.items?' bad':'')+'"><button class="btn sm" data-a="addinv" data-t="items">+ Add item</button><button class="btn sm" data-a="addinv" data-t="addons">+ Add-on</button><button class="btn sm" data-a="addinv" data-t="packages">+ Package</button></div></div>';
  /* pricing / checklist notes */
  if(chk){
    h+=sec(++n,'Condition &amp; deposit')+F('Condition notes / remarks','notes',{area:1,h:80,ph:'Scratches, missing cables…'})+'<div class="fg c2">'+F('Security deposit held (₱)','deposit',{k:'money',ph:'0.00'})+'</div></div>';
  }else{
    h+=sec(++n,'Pricing')+'<div class="fg c2"><div class="fld"><label>Discount</label><div class="grp"><input data-f="discount" data-k="num" inputmode="decimal" placeholder="0" value="'+esc(d.discount)+'"><button data-a="dt" data-v="amount" class="'+(d.discountType!=='percent'?'on':'')+'">₱</button><button data-a="dt" data-v="percent" class="'+(d.discountType==='percent'?'on':'')+'">%</button></div></div><div></div>'+
      F('Extra fee label','feeLabel',{ph:'e.g. Delivery fee'})+F('Extra fee amount (₱)','fee',{k:'money',ph:'0.00'})+
      '<div class="fld"><label>VAT</label><label class="chk" style="margin:8px 0 0"><input type="checkbox" data-f="vatOn"'+(d.vatOn?' checked':'')+'> Add VAT to this document</label></div>'+F('VAT rate (%)','vatRate',{k:'num',ph:'12'})+
      (rent||num(d.deposit)>0?F('Refundable security deposit (₱)','deposit',{k:'money',ph:'0.00',hint:'Shown on the document, not added to the total.'}):'')+'</div>'+
      '<div class="tbox"><div class="r"><span>Subtotal</span><b data-c="sub">'+peso(c.sub)+'</b></div><div class="r" data-sh="disc"><span>Discount</span><b>- <span data-c="disc">'+peso(c.disc)+'</span></b></div><div class="r"><span>Extra fee</span><b data-c="fee">'+peso(c.fee)+'</b></div><div class="r"><span>VAT</span><b data-c="vat">'+peso(c.vat)+'</b></div><div class="r g"><span>Grand total</span><b data-c="grand">'+peso(c.grand)+'</b></div></div></div>';
    /* payments */
    h+=sec(++n,d.type==='quotation'?'Downpayment':'Payments',st2(c),'paid')+payHtml(d)+'</div>';
    /* notes & payment info */
    h+=sec(++n,'Notes &amp; payment details','shown on the document')+(d.type!=='receipt'?F('Payment details','payInfo',{area:1,h:84,ph:'GCash / bank details…'}):'')+F('Notes','notes',{area:1,h:70,ph:'Optional'})+'</div>';
  }
  /* document info */
  h+=sec(++n,'Document info')+'<div class="fg c2"><div class="fld'+(MISS.no?' bad':'')+'"><label>Document number</label><div class="grp"><input data-f="prefix" style="max-width:90px" value="'+esc(d.prefix)+'" placeholder="PRE"><input data-f="no" inputmode="numeric" value="'+esc(d.no)+'"></div>'+(MISS.no?'<small class="h" style="color:#a05f08">Already used by another document</small>':'')+'</div><div></div>'+
    F('Date','date',{t:'date'})+F('Time','time',{t:'time'})+
    (d.type==='quotation'?F('Valid until','due',{t:'date',req:!d.logged}):d.type==='invoice'?F('Due date','due',{t:'date',req:!d.logged}):'')+
    F('Released by (printed)','sigBy',{req:!d.logged,list:'teamList',ph:'Team member',hint:teamAll().length?'Pick a team member or type a name.':'Add your team in Settings to pick from a list.'})+F('Handled by (internal)','staff',{list:'teamList',ph:'Team member'})+'</div></div>';
  /* terms etc. */
  h+='<details class="fcard"><summary>Terms, QR code, footer &amp; signature</summary><div style="padding-top:8px">'+F('Terms &amp; conditions','terms',{area:1,h:150,ph:'One per line'})+
    '<div class="fg c2">'+'<div class="fld"><label>QR code</label><label class="chk" style="margin:8px 0 0"><input type="checkbox" data-f="qrOn"'+(d.qrOn?' checked':'')+'> Print a QR code on this document</label></div>'+F('QR link','qrUrl',{ph:'https://…',hint:'Only the QR code is printed — never the link text.'})+
    F('Footer line','footer',{ph:'lumoproduction.business@gmail.com'})+F('Client signature name','sigClient',{ph:d.client||'Defaults to the client name'})+'</div>'+
    '<div class="addrow"><button class="btn sm" data-a="reset">Reset terms, payment details &amp; footer to defaults</button></div></div></details>';
  /* internal */
  h+='<details class="fcard"><summary>Internal notes — never printed</summary><div style="padding-top:8px"><div class="fg c2">'+F('Lead source','source',{ph:'Facebook, referral…'})+(chk?'':F('ID type / number','idDoc',{ph:'Optional'}))+'</div>'+
    (rent?CK('Security deposit returned','depRet',d.depRet):'')+F('Internal memo','memo',{area:1,h:70,ph:'Only your team sees this'})+
    '<p class="note">Created '+new Date(d.created).toLocaleString()+' · Edited '+new Date(d.updated).toLocaleString()+'</p></div></details>';
  return h;
}
function st2(c){var s=payStatus(c);return s?'<span class="pillst '+s.toLowerCase()+'" data-c="paytag2">'+esc(stLabel('invoice',s))+'</span>':''}
function payHtml(d){var c=calc(d);
  return ((d.payments||[]).map(function(p){return '<div class="pay"><div><b>'+peso(num(p.amount))+'</b><small>'+fmtDate(p.date)+' · '+esc(p.method||'—')+(p.ref?' · '+esc(p.ref):'')+(p.by?' · by '+esc(p.by):'')+'</small></div><button data-delpay="'+p.id+'" title="Remove" aria-label="Remove payment">×</button></div>'}).join('')||'<p class="note" style="margin:0 0 10px">No payments recorded yet.</p>')+
    '<div class="tbox" style="margin-top:10px"><div class="r"><span>Paid so far</span><b data-c="paid">'+peso(c.paid)+'</b></div><div class="r bal"><span>Balance</span><b data-c="bal">'+peso(Math.max(c.balance,0))+'</b></div></div>'+
    '<div class="addrow"><button class="btn sm gold" data-a="pay">+ Record payment</button></div>';
}
function setCells(k,v){$$('#dd [data-c="'+k+'"]').forEach(function(el){if(el.textContent!==v)el.textContent=v})}
/* update numbers, pills and the to-do list without touching the inputs */
function live(d){
  var c=calc(d),st=payStatus(c),div=divOf(d);
  setCells('sub',peso(c.sub));setCells('disc',peso(c.disc));setCells('fee',peso(c.fee));setCells('vat',peso(c.vat));setCells('grand',peso(c.grand));setCells('paid',peso(c.paid));setCells('bal',peso(Math.max(c.balance,0)));
  c.rows.forEach(function(r,i){setCells('rt.'+i,peso(r.total))});
  setCells('who',div.types[d.type].label+' · '+(d.client||'No client yet'));
  $$('#dd [data-c="paytag"]').forEach(function(el){el.className=st&&d.type!=='checklist'?'pillst '+st.toLowerCase():'';el.textContent=st&&d.type!=='checklist'?(PAYTXT[st]||st):''});
  MISS=missMap(d);
  $$('#dform [data-f]').forEach(function(el){var f=el.closest('.fld');if(f&&el.dataset.f.indexOf('details.')!==0)f.classList.toggle('bad',!!MISS[el.dataset.f])});
  var t=$('#todo');if(t){var nh=todoHtml(d);if(t.outerHTML!==nh){var tmp=document.createElement('div');tmp.innerHTML=nh;t.replaceWith(tmp.firstChild)}}
  var ar=$('#dform .addrow.bad,#dform [data-mk=items] .addrow');if(ar)ar.classList.toggle('bad',!!MISS.items);
}
function fitZoom(){var w=$('#dbody').clientWidth-(innerWidth<900?16:56),z=Math.max(.3,Math.min(1.05,w/794));$('#paper')&&$('#paper').style.setProperty('--z',z)}
function renderDoc(focus){
  var d=cur(),dd=$('#dd');
  if(!d){$('#dhead').innerHTML='';$('#dform').innerHTML='<div class="empty"><h3>No document selected</h3>Pick one from the list, or press “+ New document”.</div>';$('#dfoot').innerHTML='';dd.classList.remove('pv');$('#pvwrap').innerHTML='';$('#vDocs').classList.remove('detail');DETAIL=false;return}
  MISS=missMap(d);
  var pv=S.ui.dtab==='preview',swap=d.id!==LASTPAPER;LASTPAPER=d.id;
  dd.classList.toggle('pv',pv);
  $('#dhead').innerHTML=headHtml(d);$('#dfoot').innerHTML=footHtml(d);
  if(pv){
    EDIT=false;var html=front(d);EDIT=false;
    var m=missing(d);
    $('#pvwrap').innerHTML='<div><div class="pvnote note">'+(m.length?'⚠ Still missing: '+esc(m.map(function(x){return x[1]}).join(', '))+'. You can still print.':'This is exactly what will print.')+'</div><div id="paper">'+html+'</div></div>';
    $('#dform').innerHTML='';fitZoom();
    var P=$('#paper');if(swap){P.classList.add('swap')}
  }else{
    $('#pvwrap').innerHTML='';
    var keep=$('#dbody').scrollTop;
    $('#dform').innerHTML=formHtml(d);
    if(!swap)$('#dbody').scrollTop=keep;else $('#dbody').scrollTop=0;
    if(swap){var f=$('#dform');f.classList.remove('swap');void f.offsetWidth;f.classList.add('swap')}
  }
  if(DETAIL)$('#vDocs').classList.add('detail');
  if(focus){var el=$('#dform [data-f="'+focus+'"]');if(el)el.focus()}
}
var dirty;
function touch(d){d.updated=Date.now();persist();clearTimeout(dirty);dirty=setTimeout(renderList,350)}

function onField(e){
  var el=e.target.closest('[data-f]');if(!el)return;var d=cur();if(!d)return;
  var disc=el.tagName==='SELECT'||['checkbox','date','time'].indexOf(el.type)>-1;
  if(disc!==(e.type==='change'))return;
  var path=el.dataset.f,v=el.type==='checkbox'?el.checked:el.value;
  if(el.dataset.k==='num'||el.dataset.k==='money'){var s=String(v).replace(/[^0-9.\-]/g,'');if(s!==v){v=s;el.value=s}}
  if(path==='status'){if(d.status!==v)log('status',d,'Status → '+v)}
  setP(d,path,v);
  if(path==='start'||path==='end'){if(d.start&&d.end){var n=Math.round((new Date(d.end)-new Date(d.start))/864e5)+1;if(n>0){d.days=String(n);var di=$('#dform [data-f="days"]');if(di)di.value=d.days}}}
  touch(d);live(d);
  if(path==='status'||path==='no'||path==='prefix'){var h=$('#dhead h2');if(h)h.textContent=docLabel(d)}
}
$('#dd').addEventListener('input',onField);
$('#dd').addEventListener('change',onField);
$('#dd').addEventListener('focusout',function(e){var el=e.target.closest('[data-k="money"]');if(el&&el.value!==''){el.value=money(num(el.value))}});

document.addEventListener('click',function(e){var m=$('#moreMenu');if(m&&!m.hidden&&!e.target.closest('.moreb'))m.hidden=true});
$('#dd').addEventListener('click',function(e){
  var d=cur();if(!d)return;var x;
  if((x=e.target.closest('[data-tab]'))){S.ui.dtab=x.dataset.tab;persist();renderDoc();return}
  if((x=e.target.closest('[data-jump]'))){var p=x.dataset.jump,el=$('#dform [data-f="'+p+'"]')||$('#dform [data-mk="'+(p.indexOf('items')===0?'items':p)+'"]');if(el){el.scrollIntoView({block:'center',behavior:'smooth'});if(el.focus&&el.dataset.f)setTimeout(function(){el.focus({preventScroll:true})},300)}return}
  if((x=e.target.closest('[data-delpay]'))){var dp=x.dataset.delpay,pp=(d.payments||[]).filter(function(p){return p.id===dp})[0];
    if(pp&&confirm('Remove this payment of '+peso(num(pp.amount))+'?\n\nIt is removed from every linked document (quotation / invoice / receipt) and from the income figures.')){chainOf(d).forEach(function(y){y.payments=(y.payments||[]).filter(function(p){return p.id!==dp});y.updated=Date.now()});log('payment-removed',d,'Removed '+peso(num(pp.amount)));persist();renderDoc();renderList()}return}
  if(!(x=e.target.closest('[data-a]')))return;
  var a=x.dataset.a;
  if(a==='more'){var mm=$('#moreMenu');mm.hidden=!mm.hidden;return}
  var mm2=$('#moreMenu');if(mm2)mm2.hidden=true;
  if(a==='back'){DETAIL=false;$('#vDocs').classList.remove('detail');return}
  if(a==='dup')dup();
  else if(a.indexOf('conv:')===0)convert(a.slice(5));
  else if(a==='del')del();
  else if(a==='print')openPrint('one');
  else if(a==='pdf')openPrint('one',{auto:true});
  else if(a==='printback')openPrint('one',{view:'backs'});
  else if(a==='printsel')openPrint('sel');
  else if(a==='pay')openPay(d);
  else if(a==='addinv')openPick(x.dataset.t);
  else if(a==='rmi'){d.items.splice(+x.dataset.i,1);touch(d);renderDoc()}
  else if(a==='adddet'){d.details.push({l:'',v:''});touch(d);renderDoc();var ins=$$('#dform [data-f^="details."]');if(ins.length)ins[ins.length-2].focus()}
  else if(a==='rmdet'){d.details.splice(+x.dataset.i,1);touch(d);renderDoc()}
  else if(a==='dt'){d.discountType=x.dataset.v;touch(d);$$('#dform [data-a=dt]').forEach(function(b){b.classList.toggle('on',b.dataset.v===d.discountType)});live(d)}
  else if(a==='reset'){var f=divOf(d).defaults;d.terms=f.terms;d.payInfo=f.payInfo;d.footer=f.footer;d.qrUrl=f.qrUrl;d.qrOn=f.qrOn!==false;touch(d);renderDoc();toast('Reset to defaults')}
});
window.addEventListener('resize',function(){if(S.ui.dtab==='preview')fitZoom()});

/* pictures: a Google Drive link (shared as "Anyone with the link"). The Desk keeps only this site's own picture address, never the picture. */
function askImg(what,cb){
  var v=prompt(what+'\n\nPaste a Google Drive link to the picture (Share → Anyone with the link).\nPictures from other websites cannot be shown inside the Desk.');
  if(v==null||!v.trim())return;
  deskApi('desk.img',{ref:v.trim(),w:480}).then(function(j){if(j&&j.ok)cb(j.src);else toast((j&&j.message)||'That picture link did not work.')});
}

/* ───── actions ───── */
function create(type){var div=curDiv(),d=newDoc(div,type);S.docs.push(d);S.ui.sel=d.id;S.ui.view='docs';S.ui.dtab='form';S.ui.tf='';S.ui.pf='';S.ui.q='';DETAIL=true;log('created',d,div.types[type].label+' created');persist();renderAll();
  setTimeout(function(){var el=$('#dform [data-f="client"]');if(el&&innerWidth>900)el.focus()},60)}
function dup(){var o=cur();if(!o)return;var div=divOf(o),n=JSON.parse(JSON.stringify(o)),now=new Date();
  n.id=uid();n.no=pad(nextNo(div,o.type),div.digits);div.types[o.type].next=+n.no+1;n.created=n.updated=Date.now();n.date=iso(now);n.time=hm(now);n.payments=[];n.srcId='';n.status='Draft';n.depRet=false;n.logged=false;n.sigBy=S.ui.me||'';n.staff=S.ui.me||'';
  S.docs.push(n);S.ui.sel=n.id;S.ui.dtab='form';DETAIL=true;log('duplicated',n,'Copied from '+docLabel(o));persist();renderAll();toast('Duplicated — now editing the copy')}
function convert(type){var o=cur();if(!o)return;var div=divOf(o),n=JSON.parse(JSON.stringify(o)),t=div.types[type];
  n.id=uid();n.srcId=o.id;n.type=type;n.prefix=t.prefix;n.created=n.updated=Date.now();var now=new Date();n.date=iso(now);n.time=hm(now);
  S.docs.push(n);S.ui.sel=n.id;S.ui.dtab='form';DETAIL=true;log('converted',n,'From '+docLabel(o)+' to '+t.label);persist();renderAll();toast('Created '+t.label.toLowerCase()+' from '+docLabel(o))}
function del(){if(isStaff())return toast('Only an owner can delete documents.');var d=cur();if(!d||!confirm('Delete '+docLabel(d)+'? This cannot be undone.'))return;
  log('deleted',d,'Deleted');S.docs=S.docs.filter(function(x){return x.id!==d.id});S.ui.checked=S.ui.checked.filter(function(x){return x!==d.id});S.ui.sel=null;DETAIL=false;
  var l=visibleDocs();if(l.length)S.ui.sel=l[0].id;persist();renderAll()}

/* ───── list ───── */
function isOwing(d){if(d.type==='quotation'||d.type==='checklist'||d.status==='Cancelled')return false;var s=payStatus(calc(d));return s==='UNPAID'||s==='PARTIAL'}
function visibleDocs(){
  var div=curDiv(),q=(S.ui.q||'').toLowerCase();
  return S.docs.filter(function(d){return d.div===div.id&&(!S.ui.tf||d.type===S.ui.tf)&&(!S.ui.pf||isOwing(d))&&(!q||(docLabel(d)+' '+d.client+' '+d.company+' '+d.event).toLowerCase().indexOf(q)>-1)}).sort(function(a,b){return b.updated-a.updated});
}
var LISTANIM=false,LISTANIM_T=0;
var PAYTXT={PAID:'Paid',PARTIAL:'Partial',UNPAID:'Unpaid',OVERPAID:'Overpaid'};
function renderList(){
  var div=curDiv(),l=visibleDocs();
  morph($('#typeChips'),'<button class="chip'+(S.ui.tf?'':' on')+'" data-tf="">All</button>'+Object.keys(div.types).filter(function(k){return div.types[k].on}).map(function(k){return '<button class="chip'+(S.ui.tf===k?' on':'')+'" data-tf="'+k+'">'+esc(div.types[k].label.split(' ')[0])+'</button>'}).join('')+'<button class="chip owe'+(S.ui.pf?' on':'')+'" data-pf="1" title="Invoices and receipts that still have a balance">Unpaid · '+S.docs.filter(function(d){return d.div===div.id&&isOwing(d)}).length+'</button>');
  $('#cnt').textContent=l.length+' doc'+(l.length===1?'':'s');
  $('#ckAll').checked=l.length>0&&l.every(function(d){return S.ui.checked.indexOf(d.id)>-1});
  var n=S.ui.checked.length,pb=$('#bPrintSel');pb.style.display=n?'':'none';pb.textContent='Print selected ('+n+')';
  $('#list').innerHTML=l.length?l.map(function(d){var c=calc(d),m=missing(d).length,st=(d.type==='quotation'||d.type==='checklist')?'':payStatus(c);
    return '<div class="row'+(d.id===S.ui.sel?' sel':'')+'" data-id="'+d.id+'"><input type="checkbox" data-ck="'+d.id+'" aria-label="Select"'+(S.ui.checked.indexOf(d.id)>-1?' checked':'')+'><div><b>'+esc(docLabel(d))+(m?'<span class="dot" title="Incomplete"></span>':'')+'</b><small>'+esc(div.types[d.type].label)+' · '+esc(d.client||'No client yet')+'</small></div><div class="t">'+(d.type==='checklist'?'':peso(c.grand).replace('₱ ','₱'))+'<br><small>'+esc(fmtDate(d.date))+'</small>'+(st?'<span class="tag '+st.toLowerCase()+'">'+PAYTXT[st]+'</span>':'')+'</div></div>'}).join(''):(S.ui.pf?'<div class="empty" style="margin:30px 0">Nothing unpaid here.<br>Everyone has settled up.</div>':'<div class="empty" style="margin:30px 0">Nothing here yet.<br>Press “+ New document” to start.</div>');
  if(LISTANIM){LISTANIM=false;var L=$('#list');L.classList.remove('anim');void L.offsetWidth;L.classList.add('anim');clearTimeout(LISTANIM_T);LISTANIM_T=setTimeout(function(){L.classList.remove('anim')},900)}
  morph($('#divSeg'),S.divisions.map(function(v){return '<button data-div="'+v.id+'" class="'+(v.id===div.id?'on':'')+'">'+esc(v.name+' '+v.sub.charAt(0)+v.sub.slice(1).toLowerCase())+'</button>'}).join(''));
}
$('#list').addEventListener('click',function(e){
  var ck=e.target.closest('[data-ck]');
  if(ck){var id=ck.dataset.ck,i=S.ui.checked.indexOf(id);if(ck.checked&&i<0)S.ui.checked.push(id);if(!ck.checked&&i>-1)S.ui.checked.splice(i,1);persist();renderList();return}
  var r=e.target.closest('.row');if(!r)return;
  DETAIL=true;
  if(r.dataset.id!==S.ui.sel){S.ui.sel=r.dataset.id;S.ui.dtab='form';persist();$$('#list .row').forEach(function(x){x.classList.toggle('sel',x===r)});renderDoc()}
  else $('#vDocs').classList.add('detail');
  $('#vDocs').classList.add('detail');
});
$('#ckAll').addEventListener('change',function(e){var l=visibleDocs();l.forEach(function(d){var i=S.ui.checked.indexOf(d.id);if(e.target.checked&&i<0)S.ui.checked.push(d.id);if(!e.target.checked&&i>-1)S.ui.checked.splice(i,1)});persist();renderList()});
$('#bPrintSel').addEventListener('click',function(){openPrint('sel')});
$('#typeChips').addEventListener('click',function(e){var p=e.target.closest('[data-pf]');if(p){S.ui.pf=S.ui.pf?'':'1';persist();LISTANIM=true;renderList();return}var b=e.target.closest('[data-tf]');if(b){S.ui.tf=b.dataset.tf;persist();LISTANIM=true;renderList()}});
$('#q').addEventListener('input',function(e){S.ui.q=e.target.value;LISTANIM=true;renderList()});
$('#divSeg').addEventListener('click',function(e){var b=e.target.closest('[data-div]');if(!b)return;S.ui.div=b.dataset.div;S.ui.tf='';LISTANIM=true;DETAIL=false;var l=visibleDocs();S.ui.sel=l.length?l[0].id:null;persist();renderAll()});

/* ───── new document picker ───── */
var NTINFO={quotation:['✎','A price offer for the client to approve'],invoice:['₱','A bill, to collect payment against'],receipt:['✓','Proof that a payment was received'],checklist:['☑','Equipment going out and coming back']};
function openNew(){
  var div=curDiv();
  $('#newBody').innerHTML='<p class="note" style="margin:0 0 12px">Creating in <b>'+esc(div.name+' '+div.sub)+'</b>. Switch workspace from the menu to create for the other one.</p>'+Object.keys(div.types).filter(function(k){return div.types[k].on}).map(function(k){var i=NTINFO[k]||['+',''];return '<button class="nt" data-new="'+k+'"><i>'+i[0]+'</i><b>'+esc(div.types[k].label)+'</b><span>'+i[1]+'</span></button>'}).join('');
  document.body.classList.remove('sbopen');$('#dNew').showModal();
}
$('#newBody').addEventListener('click',function(e){var b=e.target.closest('[data-new]');if(b){$('#dNew').close();create(b.dataset.new)}});
$('#bNew').addEventListener('click',openNew);$('#bNewT').addEventListener('click',openNew);
$('#bQuick2').addEventListener('click',function(){openQuick()});

/* ───── shell ───── */
var LASTVIEW=null,LASTPAPER=null;
function renderAll(){
  var v=S.ui.view||'dash',entering=LASTVIEW!==null&&LASTVIEW!==v;LASTVIEW=v;
  $$('.view').forEach(function(x){var on=x.id==='v'+v.charAt(0).toUpperCase()+v.slice(1);x.classList.toggle('on',on);if(on&&entering){x.classList.remove('enter');void x.offsetWidth;x.classList.add('enter');clearTimeout(x._t);x._t=setTimeout(function(){x.classList.remove('enter')},1100)}});
  if(entering)LASTPAPER=null;
  $$('#nav button,#tabbar button[data-v]').forEach(function(b){b.classList.toggle('on',b.dataset.v===v)});
  var perDiv=['docs','inv','set'].indexOf(v)>-1;$('#divSeg').style.display=perDiv?'':'none';$('#divLbl').style.display=perDiv?'':'none';
  var nm=(S.app&&S.app.name)||'Lumo Desk';$('#appName').firstChild.textContent=nm;document.title=nm;$('#mTitle').textContent=nm;
  var dv=curDiv();$('#mDiv').textContent=perDiv?dv.name+' '+dv.sub:'';
  $('#teamList').innerHTML=teamAll().map(function(n){return '<option value="'+esc(n)+'">'}).join('');
  renderMe();renderBackBtn();renderList();segSoon();
  $('#vDocs').classList.toggle('detail',DETAIL&&!!cur());
  if(v==='docs')renderDoc();
  if(v==='dash'){renderDash();if(entering)countUp($('#dashBody'))}
  if(v==='recs')renderRecs();
  if(v==='inv'){libMode='manage';var l=curDiv().lib[libTab];if(!l.some(function(x){return x.id===libSel}))libSel=l.length?l[0].id:null;renderLib()}
  if(v==='set')renderSettings();
}
function go(v,id){if(isStaff()&&['dash','docs'].indexOf(v)<0)v='docs';S.ui.view=v;if(id){var d=S.docs.filter(function(x){return x.id===id})[0];if(d){S.ui.div=d.div;S.ui.sel=id;S.ui.tf='';S.ui.pf='';S.ui.q='';S.ui.dtab='form';DETAIL=true}}document.body.classList.remove('sbopen');persist();renderAll()}
$('#nav').addEventListener('click',function(e){var b=e.target.closest('[data-v]');if(b){DETAIL=false;go(b.dataset.v)}});
$('#tabbar').addEventListener('click',function(e){var b=e.target.closest('[data-v]');if(b){DETAIL=false;go(b.dataset.v)}});
$('#menuBtn').addEventListener('click',function(){document.body.classList.add('sbopen')});
$('#sbo').addEventListener('click',function(){document.body.classList.remove('sbopen')});
$('#sbClose').addEventListener('click',function(){document.body.classList.remove('sbopen')});

/* ───── dialogs ───── */
$$('[data-close]').forEach(function(b){b.addEventListener('click',function(){b.closest('dialog').close();renderAll()})});

/* Inventory */
var libTab='items',libSel=null,libMode='manage',libQ='',pickQty={};
var LIBN={items:'Items',addons:'Add-ons',packages:'Packages'};
function libEntry(){var l=curDiv().lib[libTab];return l.filter(function(x){return x.id===libSel})[0]}
function usage(en){var o={docs:0,qty:0,rev:0};if(!en||!en.name)return o;var n=en.name.trim().toLowerCase();S.docs.forEach(function(d){if(d.type==='checklist'||d.status==='Cancelled'||d.div!==curDiv().id)return;var c=calc(d),hit=false;d.items.forEach(function(it,i){if(it.inv===en.id||(!it.inv&&String(it.name||'').trim().toLowerCase()===n)){hit=true;o.qty+=c.rows[i].q;if(d.type==='invoice')o.rev+=c.rows[i].total}});if(hit)o.docs++});return o}
function openLib(tab){if(isStaff())return toast('Only an owner can change the inventory.');libMode='manage';if(tab)libTab=tab;var l=curDiv().lib[libTab];libSel=l.length?l[0].id:null;if($('#dLib').open)$('#dLib').close();go('inv')}
function libEl(){return libMode==='pick'?$('#libBody'):$('#invBody')}
function bothLib(ev,fn){['#libBody','#invBody'].forEach(function(s){$(s).addEventListener(ev,fn)})}
function openPick(tab){if(!cur())return;libMode='pick';libTab=tab||'items';libQ='';pickQty={};renderLib();if(!$('#dLib').open)$('#dLib').showModal()}
function badge(cls,t){return '<span class="bdg '+cls+'">'+esc(t)+'</span>'}
function manageBadge(div,x){
  if(x.avail===false)return badge('out','Not available');
  if(div.kind!=='rental'||libTab==='packages'||x.stock===''||x.stock==null||isNaN(parseFloat(x.stock)))return '';
  var t=today(),out=committed(div,x.id,t,t,null),free=num(x.stock)-out;
  return badge(free<=0?'out':free<=1?'low':'ok','Stock '+num(x.stock)+(out?' · '+out+' out today':''));
}
function pickBadge(d,x){
  var div=divOf(d);if(div.kind!=='rental')return '';
  if(!checksStock(d)){return (x.avail===false?badge('','Marked unavailable'):x.stock!==''&&!isNaN(parseFloat(x.stock))?badge('','Stock '+num(x.stock)):'')+(d.type==='quotation'&&(x.avail===false||(x.stock!==''&&!isNaN(parseFloat(x.stock))))?' <span class="note">no limit on quotations</span>':'')}
  var s=stockFor(d,x);
  if(s.t==='na')return badge('out','Not available');
  if(s.t==='none')return '';
  return badge(s.t==='ok'?'ok':s.t==='low'?'low':'out',s.t==='out'?'None left for these dates':s.free+' left for these dates');
}
function renderLib(){
  var T=libEl(),div=curDiv(),list=div.lib[libTab],d=cur(),pick=libMode==='pick';
  $('#libTitle').textContent=pick?'Add from inventory':'Inventory';
  var tabs='<div class="seg" style="display:inline-flex;margin-bottom:14px">'+Object.keys(LIBN).map(function(k){return '<button data-tab="'+k+'" class="'+(k===libTab?'on':'')+'">'+LIBN[k]+'</button>'}).join('')+'</div>';
  if(pick){
    var q=libQ.toLowerCase(),rows=list.filter(function(x){return !q||String(x.name).toLowerCase().indexOf(q)>-1});
    var win=checksStock(d)?windowOf(d):null;
    T.innerHTML=tabs+'<div class="note" style="margin:0 0 10px">Adding to <b>'+esc(docLabel(d))+'</b>'+(win?' · stock is checked for '+fmtDate(win[0])+(win[1]!==win[0]?' – '+fmtDate(win[1]):''):d.type==='quotation'&&div.kind==='rental'?' · quotations are never limited by stock':'')+'. Prices and details come from the inventory and cannot be typed over on the document.</div>'+
      '<input id="pkQ" placeholder="Search…" value="'+esc(libQ)+'" style="margin-bottom:12px">'+
      (rows.map(function(x){return '<div class="pk">'+(x.img?'<img src="'+esc(x.img)+'" alt="">':'<div class="ph">▢</div>')+'<div><b>'+esc(x.name||'Untitled')+'</b><small>'+(x.rate!==''?peso(num(x.rate)):'No rate yet')+(x.cat?' · '+esc(x.cat):'')+(x.desc?' · '+esc(x.desc):'')+'</small><small>'+pickBadge(d,x)+'</small></div><div class="act"><input class="q" type="number" min="1" step="1" value="'+esc(pickQty[x.id]||1)+'" data-pq="'+x.id+'"><button class="btn sm gold" data-addto="'+x.id+'">Add</button></div></div>'}).join('')||'<p style="color:var(--mut)">'+(list.length?'Nothing matches.':'Nothing here yet — add entries in <b>Inventory</b> first.')+'</p>')+
      '<div style="display:flex;justify-content:space-between;margin-top:10px">'+(isStaff()?'<span></span>':'<button class="btn sm" id="pkManage">Manage inventory</button>')+'<button class="btn sm" data-close>Done</button></div>';
    $$('[data-close]',T).forEach(function(b){b.onclick=function(){$('#dLib').close();renderAll()}});
    return;
  }
  var en=libEntry(),rental=div.kind==='rental',gearTab=!!div.gear&&libTab==='items';
  var cards=list.map(function(x){return '<div class="card'+(x.id===libSel?' sel':'')+'" data-sel="'+x.id+'">'+(x.img?'<img src="'+esc(x.img)+'" alt="">':'<div class="ph">▢</div>')+'<div><b>'+esc(x.name||'Untitled')+'</b><small>'+(x.rate!==''?peso(num(x.rate)):'No rate')+(x.cat?' · '+esc(x.cat):'')+'</small></div><div>'+manageBadge(div,x)+'</div></div>'}).join('')||'<p style="color:var(--mut)">Nothing here yet.</p>';
  var form='<p style="color:var(--mut)">Select an entry or add a new one.</p>';
  if(en){
    var helper='';
    if(libTab==='packages'&&div.lib.items.length)helper='<div style="display:flex;gap:8px;margin-top:6px"><select id="incPick">'+div.lib.items.map(function(i){return '<option>'+esc(i.name)+'</option>'}).join('')+'</select><button class="btn sm" id="incAdd">Add to inclusions</button></div>';
    var us=usage(en),tracked=rental&&libTab!=='packages';
    form='<div class="stat" style="margin-bottom:12px"><small>Usage</small><b style="font-size:14px">'+us.docs+' documents · '+us.qty+' units · '+peso(us.rev)+'</b></div>'+
      '<div class="g2"><div><div class="f"><label>Name'+(gearTab?' (from the website)':'')+'</label><input data-lf="name" value="'+esc(en.name)+'"'+(gearTab?' readonly':'')+'></div>'+
      (gearTab&&en.siteRate?'<p class="note" style="margin:-4px 0 10px">On the website: <b>'+esc(en.siteRate)+'</b>'+(en.cat?' · '+esc(en.cat):'')+(en.hidden?' · hidden on the website':'')+'</p>':'')+
      '<div class="f"><label>'+(gearTab?'Rate you bill (₱ per day)':'Rate / price (₱)')+'</label><input data-lf="rate" type="number" value="'+esc(en.rate)+'"></div>'+
      (tracked?'<div class="f"><label>Units in stock (leave empty to not track)</label><input data-lf="stock" type="number" min="0" step="1" value="'+esc(en.stock)+'"></div>':'')+
      (rental?'<label class="f" style="display:flex;gap:7px;align-items:center;font-size:12px"><input type="checkbox" data-lf="avail"'+(en.avail===false?'':' checked')+'> Available to rent (untick if broken, lost or in repair)</label>':'')+'</div>'+
      '<div class="f"><label>Photo</label><div style="display:flex;gap:10px;align-items:center">'+(en.img?'<img src="'+esc(en.img)+'" alt="" style="width:64px;height:64px;object-fit:contain;border:1px solid var(--ln);border-radius:10px">':'<div class="ph" style="width:64px;height:64px">▢</div>')+(gearTab?'<span class="note">'+(en.img?'From the Rental page':'No Drive picture on the Rental page yet')+'</span>':'<button class="btn sm" id="libImg">Add Drive link</button>'+(en.img?'<button class="btn sm" id="libImgX">Remove</button>':''))+'</div></div></div>'+
      '<div class="f"><label>Description'+(gearTab?' (from the website)':'')+'</label><textarea data-lf="desc"'+(gearTab?' readonly':'')+'>'+esc(en.desc)+'</textarea></div>'+
      '<div class="f"><label>'+(libTab==='packages'?'What is included':'Inclusions')+(gearTab?' (from the website)':' — one per line')+'</label><textarea data-lf="inc" style="min-height:120px"'+(gearTab?' readonly':'')+'>'+esc((en.inc||[]).join('\n'))+'</textarea>'+helper+'</div>'+
      (tracked?'<p class="note">Stock is checked on invoices and receipts (never on quotations): units already promised to other bookings on the same dates are subtracted, until those bookings are marked Returned, Completed or Cancelled.</p>':'')+
      '<p class="note">Changing a price or description here only affects lines you add from now on. Documents already made keep what they had.</p>'+
      (gearTab?'<p class="note">To rename, re-describe, add or remove gear or change its photo, use the <b>Rental</b> page in the admin. It shows up here after you reload this page.</p>':'<button class="btn sm danger" id="libDel">Delete entry</button>');
  }
  T.innerHTML=tabs+'<div class="lib"><div>'+(gearTab?'<p class="note" style="margin:0 0 10px">Your rental gear, read from the website ('+list.length+').</p>':'<button class="btn sm" id="libNew" style="margin-bottom:10px">+ New '+LIBN[libTab].replace(/s$/,'').toLowerCase()+'</button>')+cards+'</div><div>'+form+'</div></div>';
}
function addFromInv(en,qty){
  var d=cur(),div=divOf(d);if(!d||!en)return;if(!String(en.name).trim())return toast('That entry has no name yet.');
  qty=Math.max(1,Math.round(num(qty))||1);
  var ex=d.items.filter(function(it){return it.inv===en.id})[0],need=qty+(ex?num(ex.qty):0);
  if(checksStock(d)){
    var s=stockFor(d,en);
    if(s.t==='na'&&!confirm('"'+en.name+'" is marked NOT AVAILABLE in the inventory.\n\nAdd it anyway?'))return;
    if((s.t==='ok'||s.t==='low'||s.t==='out')&&need>s.free&&!confirm('Only '+Math.max(0,s.free)+' of "'+en.name+'" free for these dates, but this document would use '+need+'.\n\nAdd anyway?'))return;
  }
  if(en.rate===''&&!confirm('"'+en.name+'" has no rate yet. Add it with a ₱0 rate?'))return;
  if(ex)ex.qty=String(need);
  else d.items.push({inv:en.id,name:en.name,desc:en.desc||'',inc:(en.inc||[]).filter(function(x){return String(x).trim()}),img:en.img||'',qty:String(qty),days:'',rate:String(en.rate)});
  touch(d);renderDoc();var rows=$$('#dform .li'),rr=rows[ex?d.items.indexOf(ex):rows.length-1];if(rr){rr.classList.add('newrow');rr.scrollIntoView({block:'nearest',behavior:'smooth'})}toast('Added '+en.name+(qty>1?' × '+qty:''));
}
bothLib('click',function(e){
  var t=e.target,div=curDiv();
  if(t.dataset.tab){libTab=t.dataset.tab;var l=div.lib[libTab];libSel=l.length?l[0].id:null;renderLib();return}
  if(t.dataset.addto){var en=div.lib[libTab].filter(function(x){return x.id===t.dataset.addto})[0];addFromInv(en,pickQty[t.dataset.addto]||1);return}
  if(t.id==='pkManage'){$('#dLib').close();openLib(libTab);return}
  var c=t.closest('[data-sel]');if(c){libSel=c.dataset.sel;renderLib();return}
  if(t.id==='libNew'){if(div.gear&&libTab==='items')return;var n={id:uid(),name:'',desc:'',inc:[],rate:'',img:'',stock:'',avail:true};div.lib[libTab].push(n);libSel=n.id;persist();renderLib()}
  if(t.id==='libDel'){if(div.gear&&libTab==='items')return;var us=usage(libEntry());if(confirm('Delete this entry?'+(us.docs?'\n\nIt appears on '+us.docs+' existing document(s). Those documents keep their lines, but stock tracking for them stops.':''))){div.lib[libTab]=div.lib[libTab].filter(function(x){return x.id!==libSel});libSel=null;persist();renderLib()}}
  if(t.id==='libImg'){askImg('Picture for this entry',function(src){var en=libEntry();if(en){en.img=src;persist();renderLib()}})}
  if(t.id==='libImgX'){libEntry().img='';persist();renderLib()}
  if(t.id==='incAdd'){var e2=libEntry();e2.inc=(e2.inc||[]).filter(Boolean).concat($('#incPick').value);persist();renderLib()}
});
bothLib('input',function(e){
  if(e.target.id==='pkQ'){libQ=e.target.value;var p=e.target.selectionStart;renderLib();var n=$('#pkQ');n.focus();n.setSelectionRange(p,p);return}
  if(e.target.dataset.pq){pickQty[e.target.dataset.pq]=e.target.value;return}
  var k=e.target.dataset.lf;if(!k)return;var en=libEntry();if(!en)return;
  en[k]=k==='inc'?e.target.value.split('\n'):k==='avail'?e.target.checked:e.target.value;persist();
  var c=$('.card.sel');if(c&&(k==='name'||k==='rate')){c.querySelector('b').textContent=en.name||'Untitled';c.querySelector('small').textContent=en.rate!==''?peso(num(en.rate)):'No rate'}});
bothLib('change',function(e){var k=e.target.dataset.lf;if(k==='stock'||k==='avail')renderLib()});
$('#dLib').addEventListener('close',function(){libMode='manage'});

/* Settings */
function fld(label,path,o){o=o||{};var v=getP(curDiv(),path);
  if(o.area)return '<div class="f"><label>'+label+'</label><textarea data-sp="'+path+'" style="min-height:'+(o.h||80)+'px">'+esc(v)+'</textarea></div>';
  if(o.chk)return '<label class="f" style="display:flex;gap:7px;align-items:center;font-size:12px"><input type="checkbox" data-sp="'+path+'"'+(v?' checked':'')+'> '+label+'</label>';
  return '<div class="f"><label>'+label+'</label><input data-sp="'+path+'"'+(o.num?' type="number" data-num="1"':'')+' value="'+esc(v)+'"></div>'}
function renderSettings(){
  var div=curDiv(),tr=Object.keys(div.types).map(function(k){var t=div.types[k];
    return '<div class="g4" style="align-items:end"><label class="f" style="display:flex;gap:7px;align-items:center"><input type="checkbox" data-sp="types.'+k+'.on"'+(t.on?' checked':'')+'> Enabled</label>'+fld('Title','types.'+k+'.label')+fld('Prefix','types.'+k+'.prefix')+fld('Next number','types.'+k+'.next',{num:1})+'</div>'}).join('');
  $('#setBody').innerHTML=
   '<div class="sec">App</div><div class="g2"><div class="f"><label>App name (top-left)</label><input data-sa="name" value="'+esc(S.app.name)+'"></div><div class="f"><label>Other people (no account) — one name per line</label><textarea data-st="1" style="min-height:84px" placeholder="Juan Dela Cruz">'+esc(S.team.join('\n'))+'</textarea><div class="note" style="margin-top:4px">'+(ACCTS.length?'<b>Team accounts are added automatically:</b> '+esc(ACCTS.join(', '))+'. Add people here only if they have no account.<br>':'')+'Pick who is using the desk from the menu at the top. Their name is filled in as “Released by” on new documents and saved with payments and activity.</div></div></div><div class="sec">This division</div><div class="g3">'+fld('Brand name','name')+fld('Subtitle','sub')+'<div class="f"><label>Type</label><select data-sp="kind"><option value="rental"'+(div.kind==='rental'?' selected':'')+'>Rental (days, checklist)</option><option value="production"'+(div.kind==='production'?' selected':'')+'>Production (scope, deliverables)</option></select></div></div>'+
   fld('Items of this division come from the website\'s Rental page (name, photo and description are edited there)','gear',{chk:1})+
   '<div style="display:flex;gap:8px;margin-bottom:6px;flex-wrap:wrap"><button class="btn sm'+(logoMode(div)==='site'?' on':'')+'" id="sLogoSite"'+(BRAND.logo?'':' disabled title="No logo is set on the website yet (site.js)"')+'>Website logo (automatic)</button><button class="btn sm'+(logoMode(div)==='custom'?' on':'')+'" id="sLogo">Logo from Drive link</button><button class="btn sm'+(logoMode(div)==='mark'?' on':'')+'" id="sLogoX">Drawn mark</button></div><p style="font-size:11px;color:var(--mut);margin:0 0 10px">Printed on every document of this division: '+({site:'the website logo, kept in step with the site',custom:'the picture you chose',mark:'the drawn mark'}[logoMode(div)])+'.</p>'+
   '<div class="sec">Document types &amp; numbering — '+esc(div.name+' '+div.sub)+' <span style="text-transform:none;letter-spacing:0;font-weight:600;color:var(--mut)">(switch workspace in the menu to edit the other)</span></div>'+tr+fld('Number digits','digits',{num:1})+
   '<div class="sec">Defaults for new documents</div><div class="g3">'+fld('Due / valid days','defaults.dueDays',{num:1})+fld('VAT %','defaults.vat',{num:1})+fld('QR link (not printed as text)','defaults.qrUrl')+'</div>'+
   '<div style="display:flex;gap:18px">'+fld('Add VAT by default','defaults.vatOn',{chk:1})+fld('Show QR code','defaults.qrOn',{chk:1})+'</div>'+
   fld('Footer line (single row)','defaults.footer')+fld('Payment details','defaults.payInfo',{area:1,h:80})+fld('Terms &amp; conditions','defaults.terms',{area:1,h:130})+fld('Default notes','defaults.notes',{area:1,h:50})+
   fld('Detail rows template — one label per line','defaults.details',{area:1,h:110})+
   '<p style="font-size:11px;color:var(--mut)">New documents copy these values, so changing them never alters old documents.</p>'+
   '<div class="sec">Back of the slip (prints at A4 or A6)</div><div class="g4">'+fld('Heading','back.title')+fld('Phone','back.phone')+fld('Seal text','back.seal')+fld('Brand line','back.brand')+'</div>'+fld('Back QR link','back.qr')+
   '<div class="sec">Divisions &amp; data</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" id="sAddDiv">+ Add division</button><button class="btn sm danger" id="sDelDiv">Delete this division</button><button class="btn sm" id="sExp">Export backup</button><button class="btn sm" id="sImp">Import backup</button></div>';
}
$('#setBody').addEventListener('input',function(e){
  var el=e.target,p=el.dataset.sp;if(el.dataset.st){S.team=el.value.split('\n').map(function(x){return x.trim()}).filter(function(x,i,a){return x&&a.indexOf(x)===i});if(S.ui.me&&teamAll().indexOf(S.ui.me)<0)S.ui.me='';persist();renderMe();return}if(el.dataset.sa){S.app[el.dataset.sa]=el.value;persist();$('#appName').firstChild.textContent=S.app.name;document.title=S.app.name;return}if(!p)return;var v=el.type==='checkbox'?el.checked:(el.dataset.num?num(el.value):el.value);
  setP(curDiv(),p,v);if(p==='gear')gearSwitch(curDiv());persist();
});
$('#setBody').addEventListener('change',function(e){if(e.target.dataset.sp==='kind'||e.target.dataset.sp==='gear'){renderSettings()}});
$('#setBody').addEventListener('click',function(e){
  var id=e.target.id,div=curDiv();
  if(id==='sLogo'){askImg('Logo for '+div.name+' '+div.sub,function(src){div.logo=src;div.noSiteLogo=false;persist();renderPaper();renderSettings()})}
  if(id==='sLogoSite'&&BRAND.logo){div.logo='';div.noSiteLogo=false;persist();renderPaper();renderSettings()}
  if(id==='sLogoX'){div.logo='';div.noSiteLogo=true;persist();renderPaper();renderSettings()}
  if(id==='sAddDiv'){var nm=prompt('Name for the new division (e.g. Lumo Studio)?');if(!nm)return;var n=JSON.parse(JSON.stringify(div));n.id=uid();n.name=nm.split(' ')[0];n.sub=(nm.split(' ').slice(1).join(' ')||'').toUpperCase();Object.keys(n.types).forEach(function(k){n.types[k].next=1});n.gear=false;n.lib={items:[],addons:[],packages:[]};S.divisions.push(n);S.ui.div=n.id;persist();renderSettings();renderList()}
  if(id==='sDelDiv'){if(S.divisions.length<2)return toast('You need at least one division.');if(S.docs.some(function(d){return d.div===div.id}))return toast('Delete or move its documents first.');if(!confirm('Delete division "'+div.name+' '+div.sub+'"?'))return;S.divisions=S.divisions.filter(function(d){return d.id!==div.id});S.ui.div=S.divisions[0].id;persist();renderSettings();renderList()}
  if(id==='sExp')doBackup();
  if(id==='sImp')$('#fileJson').click();
});
$('#fileJson').addEventListener('change',function(e){var f=e.target.files[0];e.target.value='';if(!f)return;var r=new FileReader();r.onload=function(){var j;try{j=JSON.parse(r.result);if(!j||j.v!==2||!Array.isArray(j.divisions)||!j.divisions.length||!Array.isArray(j.docs))throw 0}catch(x){return toast('That is not a Lumo backup.')}
    if(!confirm('Restore this backup?\n\nIt contains '+j.docs.length+' document(s). It REPLACES everything now in the Desk ('+S.docs.length+' document(s)).\n\nA copy of what is in the Desk now is downloaded first, just in case.\nYour rental items are taken from the website; stock and prices are matched by name where possible.'))return;
    restoreState(j)};r.readAsText(f)});


/* team + backup */
function renderMe(){
  var s=$('#meSel');if(!s)return;
  if(isStaff()){s.innerHTML='<option>'+esc(ME)+'</option>';s.value=ME;s.disabled=true;s.title='You are signed in as '+ME;return}     /* staff: locked to their own account */
  var T=teamAll();
  s.innerHTML='<option value="">'+(T.length?'Who is working?':'Set up team…')+'</option>'+T.map(function(n){return '<option'+(S.ui.me===n?' selected':'')+'>'+esc(n)+'</option>'}).join('')+'<option value="__add">+ Add someone without an account…</option>';
  s.value=S.ui.me&&T.indexOf(S.ui.me)>-1?S.ui.me:'';
}
$('#meSel').addEventListener('change',function(e){
  var v=e.target.value;
  if(v==='__add'){var n=(prompt('Team member name?')||'').trim();if(n){if(S.team.indexOf(n)<0)S.team.push(n);S.ui.me=n}renderMe();persist();return}
  S.ui.me=v;persist();
  if(!v&&!teamAll().length){go('set')}
});
function doBackup(){
  if(isStaff())return toast('Only an owner can download a backup.');
  S.lastBackup=Date.now();log('export',null,'Backup downloaded');persist(true);
  var b=$('#bBack');if(b)b.disabled=true;
  fetchLogs(3000).then(function(lg){
    downloadBlob('lumo-backup-'+iso(new Date())+'.json',new Blob([JSON.stringify(exportState(lg))],{type:'application/json'}));
    if(b)b.disabled=false;renderBackBtn();toast('Backup downloaded — keep the file somewhere safe');
  });
}
function renderBackBtn(){var b=$('#bBack');if(!b)return;var due=S.docs.length>0&&(!S.lastBackup||Date.now()-S.lastBackup>7*864e5);b.classList.toggle('due',due);b.title=due?(S.lastBackup?'Last backup: '+new Date(S.lastBackup).toLocaleDateString()+' — back up now':'No backup yet — back up now'):'Last backup: '+new Date(S.lastBackup).toLocaleDateString()}
$('#bBack').addEventListener('click',doBackup);

/* ───── print view + report: real pages of the Desk (/desk/print, /desk/report). The page is handed its content over a same-site channel, never through the address. ───── */
var PCH=window.BroadcastChannel?new BroadcastChannel('lumo-desk-print'):null,PJOBS={},PSEQ=0;
if(PCH)PCH.onmessage=function(e){var m=e.data;if(m&&m.t==='ready'&&PJOBS[m.id])PCH.postMessage({t:'job',id:m.id,job:PJOBS[m.id]})};
function openPopup(page,job){
  var id=uid()+(++PSEQ);PJOBS[id]=job;
  var w=window.open('/desk/'+page+'?j='+id,'_blank');
  if(!w){delete PJOBS[id];toast('Allow pop-ups for this page to open the '+(page==='print'?'print view':'report')+'.');return false}
  setTimeout(function(){delete PJOBS[id]},30*60*1000);return true;
}
function openPrint(scope,opts){
  opts=opts||{};
  var ids=Array.isArray(scope)?scope:scope==='sel'?S.ui.checked.slice():(S.ui.sel?[S.ui.sel]:[]);
  var docs=ids.map(function(id){return S.docs.filter(function(d){return d.id===id})[0]}).filter(Boolean);
  if(!docs.length)return toast('Select a document first.');
  var bad=opts.view==='backs'?[]:docs.filter(function(d){return missing(d).length});
  if(bad.length&&!confirm(bad.length+' document(s) still have empty required fields ('+bad.map(docLabel).join(', ')+').\n\nOpen the print view anyway?'))return;
  EDIT=false;var F=docs.map(front),B=docs.map(function(d){return backSheet(divOf(d))});EDIT=false;
  var title=docs.length===1?(docLabel(docs[0]).slice(1)+(docs[0].client?' '+docs[0].client:'')).replace(/[^\w\- ().]+/g,'').trim():'Lumo documents';
  if(openPopup('print',{F:F,B:B,title:title,n:docs.length,opts:{auto:!!opts.auto,view:opts.view||''}}))docs.forEach(function(d){log('printed',d,'Opened in print view')});
}


/* ───── analytics & dashboard ───── */
function today(){return iso(new Date())}
function isoAdd(s,n){var d=new Date(s+'T00:00:00');d.setDate(d.getDate()+n);return iso(d)}
function diffDays(a,b){return Math.round((new Date(b+'T00:00:00')-new Date(a+'T00:00:00'))/864e5)}
function monday(s){var d=new Date(s+'T00:00:00');d.setDate(d.getDate()-((d.getDay()+6)%7));return iso(d)}
function yShift(s){var d=new Date(s+'T00:00:00');d.setFullYear(d.getFullYear()-1);return iso(d)}
var MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function rangeFor(z){
  var t=today(),y=new Date().getFullYear(),m=new Date().getMonth(),r=z.range,f,e,pf,pe,lb,pl;
  if(r==='week'){f=monday(t);e=isoAdd(f,6);pf=isoAdd(f,-7);pe=isoAdd(f,-1);lb='This week';pl='last week'}
  else if(r==='month'){f=iso(new Date(y,m,1));e=iso(new Date(y,m+1,0));pf=iso(new Date(y,m-1,1));pe=iso(new Date(y,m,0));lb='This month';pl='last month'}
  else if(r==='quarter'){var q=Math.floor(m/3)*3;f=iso(new Date(y,q,1));e=iso(new Date(y,q+3,0));pf=iso(new Date(y,q-3,1));pe=iso(new Date(y,q,0));lb='This quarter';pl='last quarter'}
  else if(r==='year'){f=y+'-01-01';e=y+'-12-31';pf=(y-1)+'-01-01';pe=(y-1)+'-12-31';lb='This year';pl='last year'}
  else if(r==='l30'){e=t;f=isoAdd(t,-29);pe=isoAdd(f,-1);pf=isoAdd(pe,-29);lb='Last 30 days';pl='the previous 30 days'}
  else if(r==='all'){f='2000-01-01';e='2099-12-31';pf=pe=null;lb='All time';pl=''}
  else{f=z.from||t;e=z.to||t;var n=diffDays(f,e)+1;pe=isoAdd(f,-1);pf=isoAdd(pe,-(n-1));lb=fmtDate(f)+' – '+fmtDate(e);pl='the previous period'}
  if(z.cmp==='yoy'&&r!=='all'){pf=yShift(f);pe=yShift(e);pl='the same period last year'}
  if(z.cmp==='off'){pf=pe=null}
  return {from:f,to:e,label:lb,pf:pf,pe:pe,plabel:pl,key:r};
}
function liveDocs(div){return S.docs.filter(function(d){return d.status!=='Cancelled'&&(!div||d.div===div)})}
/* every payment counts as income, even on cancelled documents (e.g. a forfeited downpayment); a payment shared by linked documents is counted once */
function allDocs(div){return S.docs.filter(function(d){return !div||d.div===div})}
function payList(div){var seen={},out=[];allDocs(div).forEach(function(d){(d.payments||[]).forEach(function(p){if(seen[p.id])return;seen[p.id]=1;out.push({p:p,d:d})})});return out}
function invList(div){return liveDocs(div).filter(function(d){return d.type==='invoice'})}
function inR(s,f,e){return s>=f&&s<=e}
function metrics(div,f,e){
  var pays=payList(div).filter(function(x){return inR(x.p.date,f,e)}),invs=invList(div).filter(function(d){return inR(d.date,f,e)});
  var collected=pays.reduce(function(a,x){return a+num(x.p.amount)},0),invoiced=0,paidOnInv=0;
  invs.forEach(function(d){var c=calc(d);invoiced+=c.grand;paidOnInv+=Math.min(c.paid,c.grand)});
  return {pays:pays,invs:invs,collected:collected,invoiced:invoiced,count:invs.length,avg:invs.length?invoiced/invs.length:0,share:invoiced?paidOnInv/invoiced:0};
}
function receivables(div){
  var t=today(),out=[];
  invList(div).forEach(function(d){var c=calc(d);if(c.balance>0.005&&c.grand>0){var od=d.due&&d.due<t?diffDays(d.due,t):0;out.push({d:d,c:c,od:od})}});
  return out.sort(function(a,b){return b.od-a.od||b.c.balance-a.c.balance});
}
function buckets(f,e){
  var n=diffDays(f,e)+1,g=n<=31?'day':n<=100?'week':'month',arr=[],i;
  if(g==='day'){for(i=0;i<n;i++){var s=isoAdd(f,i);arr.push({s:s,e:s,l:String(+s.slice(8))})}}
  else if(g==='week'){for(i=0;i*7<n;i++){var s2=isoAdd(f,i*7),e2=isoAdd(s2,6);if(e2>e)e2=e;arr.push({s:s2,e:e2,l:s2.slice(8)+'/'+s2.slice(5,7)})}}
  else{var d=new Date(f+'T00:00:00');d=new Date(d.getFullYear(),d.getMonth(),1);while(iso(d)<=e){var s3=iso(d),e3=iso(new Date(d.getFullYear(),d.getMonth()+1,0));arr.push({s:s3<f?f:s3,e:e3>e?e:e3,l:MN[d.getMonth()]});d=new Date(d.getFullYear(),d.getMonth()+1,1)}}
  return {g:g,arr:arr};
}
function bucketSum(list,b,datef,valf){return b.arr.map(function(x){return list.reduce(function(a,it){var dt=datef(it);return inR(dt,x.s,x.e)?a+valf(it):a},0)})}
function fmtK(v){return v>=1e6?(v/1e6).toFixed(v%1e6?1:0)+'M':v>=1e3?(v/1e3).toFixed(v%1e3?1:0)+'k':String(Math.round(v))}
function niceMax(max){var p=Math.pow(10,Math.floor(Math.log10(Math.max(max,1)/4))),st=[1,2,2.5,5,10].map(function(x){return x*p}).filter(function(x){return x>=max/4})[0]||p*10;return {step:st,top:Math.ceil(max/st)*st||st}}
function barChart(labels,a,b,o){
  o=o||{};var W=o.W||720,H=240,pl=46,pr=6,pt=10,pb=28,n=labels.length||1,max=Math.max.apply(null,a.concat(b||[],[1])),nm=niceMax(max),top=nm.top;
  var bw=(W-pl-pr)/n,ih=H-pt-pb,svg='<svg class="ch" viewBox="0 0 '+W+' '+H+'" xmlns="http://www.w3.org/2000/svg" font-family="Montserrat,Arial,sans-serif">';
  for(var t=0;t<=top+1e-6;t+=nm.step){var y=pt+ih-(t/top)*ih;svg+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+y+'" y2="'+y+'" stroke="#eee7d2"/><text x="'+(pl-6)+'" y="'+(y+3)+'" font-size="9" fill="#8a8269" text-anchor="end">'+fmtK(t)+'</text>'}
  var step=Math.ceil(n/(o.maxLabels||14));
  labels.forEach(function(l,i){
    var x=pl+i*bw,ha=(a[i]/top)*ih,hb=b?((b[i]||0)/top)*ih:0;
    if(b){var w=bw*.34,g=bw*.08;
      svg+='<rect x="'+(x+bw*.5-w-g/2)+'" y="'+(pt+ih-hb)+'" width="'+w+'" height="'+Math.max(hb,0)+'" rx="2" fill="#d8d2c0"><title>'+esc(l)+' (compare): '+peso(b[i]||0)+'</title></rect>';
      svg+='<rect x="'+(x+bw*.5+g/2)+'" y="'+(pt+ih-ha)+'" width="'+w+'" height="'+Math.max(ha,0)+'" rx="2" fill="#b08d3c"><title>'+esc(l)+': '+peso(a[i])+'</title></rect>'}
    else{var w2=bw*.6;svg+='<rect x="'+(x+(bw-w2)/2)+'" y="'+(pt+ih-ha)+'" width="'+w2+'" height="'+Math.max(ha,0)+'" rx="2" fill="#b08d3c"><title>'+esc(l)+': '+peso(a[i])+'</title></rect>'}
    if(i%step===0)svg+='<text x="'+(x+bw/2)+'" y="'+(H-10)+'" font-size="9" fill="#8a8269" text-anchor="middle">'+esc(l)+'</text>';
  });
  return svg+'</svg>';
}
function hbars(list,fmt){
  if(!list.length)return '<div class="empty">Nothing in this period yet.</div>';
  var max=Math.max.apply(null,list.map(function(x){return x.v}).concat([1]));
  return list.map(function(x){return '<div class="hb"><div class="t"><span>'+esc(x.n)+'</span><b>'+(fmt?fmt(x.v):peso(x.v))+'</b></div><div class="bar"><i style="width:'+Math.max(2,x.v/max*100)+'%"></i></div></div>'}).join('');
}
function topBy(arr,keyf,valf,n){var m={};arr.forEach(function(x){var k=keyf(x);if(!k)return;m[k]=(m[k]||0)+valf(x)});return Object.keys(m).map(function(k){return {n:k,v:m[k]}}).sort(function(a,b){return b.v-a.v}).slice(0,n||5)}
function deltaHtml(cur,prev,plabel,off){
  if(prev==null)return '<i class="fl">&nbsp;</i>';
  if(!prev)return '<i class="fl">'+(cur>0?'No data '+esc(plabel):'—')+'</i>';
  var p=(cur-prev)/prev*100;if(Math.abs(p)<.05)return '<i class="fl">Same as '+esc(plabel)+'</i>';
  var good=off?p<0:p>0;return '<i class="'+(good?'up':'dn')+'">'+(p>0?'▲ ':'▼ ')+Math.abs(p).toFixed(1)+'% vs '+esc(plabel)+'</i>';
}
function insights(div,r,m,pm,yearA,yearB){
  var out=[],t=today();
  if(pm&&r.pf){var c=m.collected,p=pm.collected;
    if(p>0){var pc=(c-p)/p*100;out.push([pc>=0?'g':'w','Income of '+peso(c)+' ('+r.label.toLowerCase()+'), '+(pc>=0?'up ':'down ')+Math.abs(pc).toFixed(1)+'% from '+peso(p)+' in '+r.plabel+'.'])}
    else if(c>0)out.push(['g','Income of '+peso(c)+' ('+r.label.toLowerCase()+') with nothing recorded in '+r.plabel+'.']);}
  else if(m.collected>0)out.push(['','Income of '+peso(m.collected)+' ('+r.label.toLowerCase()+').']);
  if(r.key==='month'){var day=new Date().getDate(),dim=new Date(new Date().getFullYear(),new Date().getMonth()+1,0).getDate();if(day>=5&&m.collected>0&&day<dim)out.push(['','At this pace the month ends near '+peso(m.collected/day*dim)+' in income ('+day+' of '+dim+' days in).'])}
  var bi=yearA.indexOf(Math.max.apply(null,yearA));if(yearA[bi]>0)out.push(['g','Best month of '+S.ui.dash.year+': '+MN[bi]+' with '+peso(yearA[bi])+'.']);
  var rec=receivables(div),od=rec.filter(function(x){return x.od>0}),odSum=od.reduce(function(a,x){return a+x.c.balance},0),allSum=rec.reduce(function(a,x){return a+x.c.balance},0);
  if(od.length)out.push(['w',peso(odSum)+' is overdue across '+od.length+' invoice'+(od.length>1?'s':'')+'. Oldest: '+docLabel(od[0].d)+' ('+od[0].od+' days late, '+(od[0].d.client||'no client')+').']);
  else if(allSum>0)out.push(['','Nothing is overdue. '+peso(allSum)+' is still unpaid on '+rec.length+' open invoice'+(rec.length>1?'s':'')+'.']);
  else if(invList(div).length)out.push(['g','Every invoice is fully paid.']);
  if(m.invoiced>0)out.push([m.share<.7?'w':'','Of the '+peso(m.invoiced)+' billed in this period, '+Math.round(m.share*100)+'% has been paid so far.']);
  var items=topBy(m.invs.reduce(function(a,d){var c=calc(d);d.items.forEach(function(it,i){a.push({n:String(it.name||'').trim(),v:c.rows[i].total})});return a},[]),function(x){return x.n},function(x){return x.v},1);
  if(items.length)out.push(['','Top earner: '+items[0].n+' with '+peso(items[0].v)+' billed.']);
  var cl=topBy(m.invs,function(d){return (d.client||'').trim()},function(d){return calc(d).grand},1);
  if(cl.length&&m.invoiced>0)out.push(['','Biggest client: '+cl[0].n+' at '+Math.round(cl[0].v/m.invoiced*100)+'% of billed value.']);
  if(pm&&pm.avg>0&&m.avg>0){var ap=(m.avg-pm.avg)/pm.avg*100;if(Math.abs(ap)>=5)out.push([ap>0?'g':'w','Average invoice is '+peso(m.avg)+', '+(ap>0?'up ':'down ')+Math.abs(ap).toFixed(0)+'% vs '+r.plabel+'.'])}
  var qs=liveDocs(div).filter(function(d){return d.type==='quotation'}),conv={};liveDocs(div).forEach(function(d){if(d.type==='invoice'&&d.srcId)conv[d.srcId]=1});
  var qc=qs.filter(function(d){return conv[d.id]}).length;if(qs.length>=3)out.push(['','Quotation conversion: '+qc+' of '+qs.length+' quotations ('+Math.round(qc/qs.length*100)+'%) became invoices.']);
  if(!out.length)out.push(['','Nothing to analyse yet — add a few invoices or log past work and the insights appear here.']);
  return out;
}
function dashHTML(interactive,opts){
  var z=S.ui.dash,div=(opts&&opts.div!==undefined)?opts.div:z.div,r=rangeFor(z),m=metrics(div,r.from,r.to),pm=r.pf?metrics(div,r.pf,r.pe):null;
  var yr=z.year,yp=payList(div),yA=[],yB=[],i;
  for(i=0;i<12;i++){var a0=yr+'-'+pad(i+1,2)+'-01',a1=yr+'-'+pad(i+1,2)+'-31',b0=(yr-1)+'-'+pad(i+1,2)+'-01',b1=(yr-1)+'-'+pad(i+1,2)+'-31';
    yA.push(yp.filter(function(x){return inR(x.p.date,a0,a1)}).reduce(function(s,x){return s+num(x.p.amount)},0));
    yB.push(yp.filter(function(x){return inR(x.p.date,b0,b1)}).reduce(function(s,x){return s+num(x.p.amount)},0))}
  var bk=r.key==='all'?null:buckets(r.from,r.to),perChart='';
  if(bk){var cur=bucketSum(m.pays,bk,function(x){return x.p.date},function(x){return num(x.p.amount)}),prv=null;
    if(pm){var pb=buckets(r.pf,r.pe);prv=bucketSum(pm.pays,pb,function(x){return x.p.date},function(x){return num(x.p.amount)}).slice(0,bk.arr.length);while(prv.length<cur.length)prv.push(0)}
    perChart='<div class="legend"><span style="--c:#b08d3c">'+esc(r.label)+'</span>'+(prv?'<span style="--c:#d8d2c0">'+esc(r.plabel)+'</span>':'')+'<span style="margin-left:auto">per '+bk.g+'</span></div>'+barChart(bk.arr.map(function(x){return x.l}),cur,prv)}
  else perChart='<div class="empty">Pick a date range to see the trend.</div>';
  var rec=receivables(div),recSum=rec.reduce(function(a,x){return a+x.c.balance},0),odSum=rec.filter(function(x){return x.od>0}).reduce(function(a,x){return a+x.c.balance},0);
  var divs=S.divisions.map(function(v){return {n:v.name+' '+v.sub,v:m.pays.filter(function(x){return x.d.div===v.id}).reduce(function(a,x){return a+num(x.p.amount)},0)}}).filter(function(x){return x.v>0});
  var meth=topBy(m.pays,function(x){return x.p.method||'Unspecified'},function(x){return num(x.p.amount)},6);
  var itemsL=topBy(m.invs.reduce(function(a,d){var c=calc(d);d.items.forEach(function(it,i){a.push({n:String(it.name||'').trim(),v:c.rows[i].total})});return a},[]),function(x){return x.n},function(x){return x.v},6);
  var cls=topBy(m.invs,function(d){return (d.client||'').trim()},function(d){return calc(d).grand},6);
  var ins=insights(div,r,m,pm,yA,yB);
  var ctl='';
  if(interactive){
    var o=function(v,l,sel){return '<option value="'+v+'"'+(sel===v?' selected':'')+'>'+l+'</option>'};
    var yrs='';for(var y=new Date().getFullYear();y>=new Date().getFullYear()-5;y--)yrs+=o(y,y,yr);
    ctl='<div class="ctl"><select data-dc="range">'+[['week','This week'],['month','This month'],['quarter','This quarter'],['year','This year'],['l30','Last 30 days'],['all','All time'],['custom','Custom…']].map(function(x){return o(x[0],x[1],z.range)}).join('')+'</select>'+
      (z.range==='custom'?'<input type="date" data-dc="from" value="'+(z.from||'')+'"><input type="date" data-dc="to" value="'+(z.to||'')+'">':'')+
      '<select data-dc="cmp">'+o('prev','Compare: previous period',z.cmp)+o('yoy','Compare: same period last year',z.cmp)+o('off','No comparison',z.cmp)+'</select>'+
      '<select data-dc="div">'+o('','All divisions',z.div)+S.divisions.map(function(v){return o(v.id,esc(v.name+' '+v.sub),z.div)}).join('')+'</select>'+
      '<select data-dc="year">'+yrs+'</select><span class="sp" style="flex:1"></span><button class="btn" id="dReport">Open report page</button><button class="btn pri" id="dExport">Export Excel report</button></div>';
  }
  var head=interactive?'':'<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:14px"><div><div style="font-size:22px;font-weight:800">'+esc(S.app.name)+' — Business summary</div><div style="color:#7d7560;font-size:12px">'+esc(r.label)+(div?' · '+esc(divById(div).name+' '+divById(div).sub):' · All divisions')+'</div></div><div style="font-size:11px;color:#7d7560">Generated '+new Date().toLocaleString()+'</div></div>';
  var kpis='<div class="kpis"><div class="kpi gold"><small>Income received</small><b>'+peso(m.collected)+'</b>'+deltaHtml(m.collected,pm?pm.collected:null,r.plabel)+'</div>'+
    '<div class="kpi"><small>Billed</small><b>'+peso(m.invoiced)+'</b>'+deltaHtml(m.invoiced,pm?pm.invoiced:null,r.plabel)+'</div>'+
    '<div class="kpi dark"><small>Unpaid balance now</small><b>'+peso(recSum)+'</b><i class="'+(odSum>0?'dn':'fl')+'" style="'+(odSum>0?'color:#f0a090':'')+'">'+(odSum>0?peso(odSum)+' overdue':'None overdue')+'</i></div>'+
    '<div class="kpi"><small>Invoices · avg value</small><b>'+m.count+' · '+peso(m.avg)+'</b>'+deltaHtml(m.avg,pm?pm.avg:null,r.plabel)+'</div></div>';
  var recRows=rec.slice(0,8).map(function(x){return '<tr><td>'+esc(docLabel(x.d))+'</td><td>'+esc(x.d.client||'—')+'</td><td>'+(x.od?'<span class="tag unpaid">'+x.od+'d late</span>':fmtDate(x.d.due))+'</td><td class="r">'+peso(x.c.balance)+'</td>'+(interactive?'<td class="r"><button class="link" data-paydoc="'+x.d.id+'">Pay</button><button class="link" data-open="'+x.d.id+'">Open</button></td>':'')+'</tr>'}).join('');
  var body=head+ctl+kpis+
   '<div class="grid2"><div class="box"><h4>Income — '+esc(r.label)+'</h4>'+perChart+'</div><div class="box"><h4>Insights</h4><ul class="ins">'+ins.slice(0,8).map(function(x){return '<li class="'+x[0]+'">'+esc(x[1])+'</li>'}).join('')+'</ul></div></div>'+
   '<div class="box" style="margin-bottom:12px"><h4>Income by month — '+yr+' vs '+(yr-1)+'</h4><div class="legend"><span style="--c:#b08d3c">'+yr+' · '+peso(yA.reduce(function(a,b){return a+b},0))+'</span><span style="--c:#d8d2c0">'+(yr-1)+' · '+peso(yB.reduce(function(a,b){return a+b},0))+'</span></div>'+barChart(MN,yA,yB,{maxLabels:12,W:1440})+'</div>'+
   '<div class="grid3"><div class="box"><h4>Top items</h4>'+hbars(itemsL)+'</div><div class="box"><h4>Top clients</h4>'+hbars(cls)+'</div><div class="box"><h4>Where it came from</h4>'+(divs.length>1||!div?'<div style="font-size:10px;color:#7d7560;margin-bottom:6px">By division</div>'+hbars(divs):'')+'<div style="font-size:10px;color:#7d7560;margin:8px 0 6px">By payment method</div>'+hbars(meth)+'</div></div>'+
   '<div class="box"><h4>Unpaid invoices'+(rec.length>8?' (top 8 of '+rec.length+')':'')+'</h4>'+(rec.length?'<table><thead><tr><th>Invoice</th><th>Client</th><th>Due</th><th class="r">Balance</th>'+(interactive?'<th></th>':'')+'</tr></thead><tbody>'+recRows+'</tbody></table>':'<div class="empty">No unpaid invoices.</div>')+'</div>';
  if(!S.docs.length&&interactive)body='<div class="empty" style="margin:60px auto;max-width:420px;text-align:center"><h3 style="color:#27231a">Welcome to '+esc(S.app.name)+'</h3>Start by creating a document in <b>Documents</b>, or click <b>+ Log past work</b> to enter jobs you have already done so they show up here.</div>'+ctl;
  return body;
}
/* ───── overview: what needs attention ───── */
function homeHtml(){
  var t=iso(new Date()),all=S.docs.filter(function(d){return !d.logged||true}),owing=all.filter(isOwing);
  var owed=owing.reduce(function(a,d){return a+Math.max(0,calc(d).balance)},0),over=owing.filter(function(d){return d.type==='invoice'&&d.due&&d.due<t});
  var overAmt=over.reduce(function(a,d){return a+Math.max(0,calc(d).balance)},0);
  var rentDocs=all.filter(function(d){return divOf(d).kind==='rental'&&!d.logged&&d.type!=='quotation'&&d.type!=='checklist'});
  var out=rentDocs.filter(function(d){return d.status==='Released'}).sort(function(a,b){return (a.end||'9').localeCompare(b.end||'9')});
  var late=out.filter(function(d){return d.end&&d.end<t}),dueToday=out.filter(function(d){return d.end===t});
  var wk=iso(new Date(Date.now()+7*864e5));
  var soon=rentDocs.filter(function(d){return ['Draft','Sent','Confirmed'].indexOf(d.status)>-1&&d.start&&d.start>=t&&d.start<=wk}).sort(function(a,b){return a.start.localeCompare(b.start)});
  var drafts=all.filter(function(d){return !d.logged&&d.status==='Draft'&&missing(d).length&&d.status!=='Cancelled'}).sort(function(a,b){return b.updated-a.updated});
  function li(list,fmt){return list.length?'<ul>'+list.slice(0,3).map(function(d){return '<li data-open="'+d.id+'"><span>'+esc(docLabel(d)+' · '+(d.client||'No client'))+'</span><span>'+fmt(d)+'</span></li>'}).join('')+'</ul>':''}
  var c1='<button class="hc'+(over.length?' bad2':owing.length?' warn2':'')+'" data-goto="unpaid"><small>Waiting for payment</small><b>'+peso(owed)+'</b><div class="s">'+owing.length+' open invoice'+(owing.length===1?'':'s')+(over.length?' · <b style="display:inline;font-size:inherit;color:#a03225">'+over.length+' overdue ('+peso(overAmt)+')</b>':'')+'</div></button>';
  var c2='<div class="hc'+(late.length?' bad2':'')+'"><small>Out on rent now</small><b>'+out.length+'</b><div class="s">'+(late.length?late.length+' past the return date':dueToday.length?dueToday.length+' due back today':out.length?'None late':'Nothing out')+'</div>'+li(out,function(d){return d.end?'back '+fmtDate(d.end):''})+'</div>';
  var c3='<div class="hc"><small>Starting in 7 days</small><b>'+soon.length+'</b><div class="s">'+(soon.length?'Get the gear ready':'No upcoming rentals')+'</div>'+li(soon,function(d){return fmtDate(d.start)})+'</div>';
  var c4='<div class="hc'+(drafts.length?' warn2':'')+'"><small>Drafts to finish</small><b>'+drafts.length+'</b><div class="s">'+(drafts.length?'Missing required details':'All drafts are complete')+'</div>'+li(drafts,function(d){return missing(d).length+' left'})+'</div>';
  return '<div class="home">'+c1+c2+c3+c4+'</div>';
}
function renderQuick2(){
  var box=$('#qStart');if(!box)return;
  var order=['quotation','invoice','receipt','checklist'],rows=S.divisions.map(function(v){
    var btns=order.filter(function(k){return v.types[k]&&v.types[k].on}).map(function(k){return '<button class="btn sm" data-qn="'+k+'" data-qd="'+v.id+'"><b>+</b> '+esc(v.types[k].label)+'</button>'}).join('');
    return '<div class="qrow">'+(S.divisions.length>1?'<span class="qdiv">'+esc(v.name+' '+v.sub)+'</span>':'')+'<span class="qbtns">'+btns+'</span></div>'}).join('');
  box.innerHTML='<div class="qhead"><b>Start a document</b><span>A job usually goes: quotation → invoice → payments → receipt, with a checklist when gear goes out and comes back.</span></div>'+rows;
}
$('#qStart').addEventListener('click',function(e){var b=e.target.closest('[data-qn]');if(!b)return;S.ui.div=b.dataset.qd;create(b.dataset.qn)});
function renderDash(){
  renderQuick2();
  $('#homeBody').innerHTML=homeHtml();$('#dashBody').innerHTML=isStaff()?'':dashHTML(true);
  var h=new Date().getHours(),g=h<12?'Good morning':h<18?'Good afternoon':'Good evening';
  $('#ovSub').textContent=g+(S.ui.me?', '+S.ui.me:'')+(isStaff()?'. Here is what needs attention.':'. Here is what needs attention, and how the business is doing.');
}
$('#homeBody').addEventListener('click',function(e){
  var li=e.target.closest('[data-open]');if(li){go('docs',li.dataset.open);return}
  var g=e.target.closest('[data-goto]');
  if(g&&g.dataset.goto==='unpaid'){
    var cd=curDiv(),dv=S.docs.some(function(d){return d.div===cd.id&&isOwing(d)})?cd:(S.divisions.filter(function(v){return S.docs.some(function(d){return d.div===v.id&&isOwing(d)})})[0]||cd);
    S.ui.div=dv.id;S.ui.pf='1';S.ui.tf='';S.ui.q='';DETAIL=false;var l=visibleDocs();S.ui.sel=l.length?l[0].id:null;go('docs');
  }
});
$('#dashBody').addEventListener('change',function(e){var k=e.target.dataset.dc;if(!k)return;S.ui.dash[k]=k==='year'?+e.target.value:e.target.value;persist();renderDash()});
$('#dashBody').addEventListener('click',function(e){
  var t=e.target;
  if(t.dataset.open)go('docs',t.dataset.open);
  if(t.dataset.paydoc)openPay(S.docs.filter(function(d){return d.id===t.dataset.paydoc})[0]);
  if(t.id==='dExport')exportXlsx({div:S.ui.dash.div,range:rangeFor(S.ui.dash)});
  if(t.id==='dReport')openReport();
  if(t.id==='bQuick2')openQuick();
});

/* ───── payments ───── */
var payDoc=null;
function payStatusOf(d){return payStatus(calc(d))}
function openPay(d){
  if(!d)return;if(d.type==='checklist')return toast('A checklist has no payments.');
  payDoc=d;var c=calc(d),o=function(v){return '<option>'+v+'</option>'};
  $('#payBody').innerHTML='<p style="margin:0 0 12px"><b>'+esc(docLabel(d))+'</b> · '+esc(d.client||'No client')+'<br><span style="color:var(--mut)">Total '+peso(c.grand)+' · paid '+peso(c.paid)+' · balance <b>'+peso(Math.max(c.balance,0))+'</b></span></p>'+
    (c.grand<=0?'<p class="note" style="color:#a03225;margin:0 0 10px">⚠ This document has no total yet (no items). Add items first so the payment is matched to a real amount.</p>':'')+
    '<div class="g2"><div class="f"><label>Amount (₱)</label><input id="pyAmt" type="number" min="0" step="0.01" value="'+(c.balance>0.005?c.balance.toFixed(2):'')+'"></div><div class="f"><label>Date received</label><input id="pyDate" type="date" value="'+today()+'"></div></div>'+
    '<div class="g2"><div class="f"><label>Method</label><select id="pyMethod">'+['Cash','GCash','Maya','Bank transfer','Other'].map(o).join('')+'</select></div><div class="f"><label>Reference no.</label><input id="pyRef"></div></div>'+
    '<div class="f"><label>Note (optional)</label><input id="pyNote"></div>'+
    '<label class="f" style="display:flex;gap:7px;align-items:center;font-size:12px"><input type="checkbox" id="pyRefund"> This is a refund (money given back — counts as negative income)</label>'+
    '<p class="note">Received by: <b>'+esc(S.ui.me||'nobody selected — pick your name at the top')+'</b>. A payment is shared by every linked quotation, invoice and receipt, so you only record it once.</p>'+
    '<div style="display:flex;justify-content:flex-end;gap:8px"><button class="btn gold" id="pySave">Save payment</button></div>';
  $('#dPay').showModal();setTimeout(function(){$('#pyAmt').select()},50);
}
$('#payBody').addEventListener('click',function(e){
  if(e.target.id!=='pySave'||!payDoc)return;
  var amt=num($('#pyAmt').value);if(!(amt>0))return toast('Enter an amount.');
  var d=payDoc,c0=calc(d),refund=$('#pyRefund').checked,before=payStatusOf(d);
  if(refund&&amt>c0.paid+0.005&&!confirm('This refund ('+peso(amt)+') is more than the '+peso(c0.paid)+' recorded as paid. Save anyway?'))return;
  if(!refund&&c0.grand>0&&amt>c0.balance+0.005&&!confirm('This payment ('+peso(amt)+') is more than the balance ('+peso(Math.max(0,c0.balance))+'). The document will show as OVERPAID.\n\nSave anyway?'))return;
  if(!refund&&c0.grand<=0&&!confirm('This document has a total of ₱0. Save the payment anyway?'))return;
  var p={id:uid(),date:$('#pyDate').value||today(),amount:refund?-amt:amt,method:$('#pyMethod').value,ref:$('#pyRef').value,note:$('#pyNote').value||(refund?'Refund':''),by:S.ui.me||''};
  chainOf(d).forEach(function(x){if(x.type==='checklist')return;x.payments=x.payments||[];if(!x.payments.some(function(q){return q.id===p.id}))x.payments.push(JSON.parse(JSON.stringify(p)));x.updated=Date.now()});
  var c=calc(d),after=payStatus(c);
  log('payment',d,(refund?'REFUND ':'')+peso(amt)+' via '+p.method+(p.ref?' ('+p.ref+')':'')+' · balance '+peso(Math.max(c.balance,0)));
  if(before!==after)log('status',d,'Payment: '+(before||'—')+' → '+after);
  persist();$('#dPay').close();renderAll();toast('Payment saved');
});

/* ───── records ───── */
function recState(){if(!S.ui.rec)S.ui.rec={tab:'docs',q:'',div:'',type:'',status:'',pay:'',from:'',to:'',sort:'new',sel:[]};return S.ui.rec}
function recRows(){
  var R=recState(),q=R.q.toLowerCase();
  var rows=S.docs.filter(function(d){
    if(R.div&&d.div!==R.div)return false;if(R.type&&d.type!==R.type)return false;if(R.status&&d.status!==R.status)return false;
    if(R.from&&d.date<R.from)return false;if(R.to&&d.date>R.to)return false;
    var c=calc(d),st=payStatus(c);if(R.pay==='owing'){if(!(st==='UNPAID'||st==='PARTIAL')||d.status==='Cancelled'||d.type==='quotation'||d.type==='checklist')return false}else if(R.pay&&(st||'NONE').toLowerCase()!==R.pay)return false;
    if(q){var hay=(docLabel(d)+' '+d.client+' '+d.company+' '+d.event+' '+d.items.map(function(i){return i.name}).join(' ')).toLowerCase();if(hay.indexOf(q)<0)return false}
    return true}).map(function(d){var c=calc(d);return {d:d,c:c,st:payStatus(c)}});
  var s={new:function(a,b){return a.d.date<b.d.date?1:a.d.date>b.d.date?-1:b.d.updated-a.d.updated},old:function(a,b){return a.d.date>b.d.date?1:-1},big:function(a,b){return b.c.grand-a.c.grand},bal:function(a,b){return b.c.balance-a.c.balance}}[R.sort]||0;
  return s?rows.sort(s):rows;
}
function renderRecs(){
  var R=recState(),o=function(v,l,sel){return '<option value="'+v+'"'+(sel===v?' selected':'')+'>'+l+'</option>'};
  var bar='<div class="fbar" style="grid-template-columns:2fr repeat(6,1fr)"><input data-rf="q" placeholder="Search client, number, item…" value="'+esc(R.q)+'">'+
   '<select data-rf="div">'+o('','All divisions',R.div)+S.divisions.map(function(v){return o(v.id,esc(v.name+' '+v.sub),R.div)}).join('')+'</select>'+
   '<select data-rf="type">'+o('','All types',R.type)+[['quotation','Quotation'],['invoice','Invoice'],['receipt','Receipt'],['checklist','Checklist']].map(function(x){return o(x[0],x[1],R.type)}).join('')+'</select>'+
   '<select data-rf="status">'+o('','Any status',R.status)+STATUSES.map(function(x){return o(x,x,R.status)}).join('')+'</select>'+
   '<select data-rf="pay">'+o('','Any payment',R.pay)+o('owing','Still owing (unpaid + partial)',R.pay)+o('paid','Paid',R.pay)+o('partial','Partial',R.pay)+o('unpaid','Unpaid',R.pay)+o('overpaid','Overpaid',R.pay)+'</select>'+
   '<input type="date" data-rf="from" value="'+R.from+'" title="From"><input type="date" data-rf="to" value="'+R.to+'" title="To"></div>';
  var tabs='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;gap:10px;flex-wrap:wrap"><div class="seg">'+[['docs','Documents'],['pays','Payments'],['act','Activity']].map(function(x){return '<button data-rt="'+x[0]+'" class="'+(R.tab===x[0]?'on':'')+'">'+x[1]+'</button>'}).join('')+'</div><div style="display:flex;gap:8px;align-items:center">'+
    (R.tab==='docs'?'<select data-rf="sort" style="width:auto">'+o('new','Newest first',R.sort)+o('old','Oldest first',R.sort)+o('big','Highest total',R.sort)+o('bal','Highest balance',R.sort)+'</select>':'')+
    (R.tab==='docs'&&R.sel.length?'<button class="btn" id="rPrint">Print selected ('+R.sel.length+')</button>':'')+
    '<button class="btn" id="rCsv">Export CSV</button><button class="btn pri" id="rXlsx">Export Excel</button></div></div>';
  var body='';
  if(R.tab==='docs'){
    var rows=recRows(),inv=rows.filter(function(r){return r.d.type==='invoice'&&r.d.status!=='Cancelled'});
    var sm=function(f){return inv.reduce(function(a,r){return a+f(r)},0)},seen={},income=0;
    rows.forEach(function(r){(r.d.payments||[]).forEach(function(p){if(seen[p.id])return;seen[p.id]=1;income+=num(p.amount)})});
    body='<div class="stats"><div class="stat"><small>Documents</small><b>'+rows.length+'</b></div><div class="stat"><small>Billed ('+inv.length+' invoices)</small><b>'+peso(sm(function(r){return r.c.grand}))+'</b></div><div class="stat"><small>Income received</small><b>'+peso(income)+'</b></div><div class="stat"><small>Unpaid balance (invoices)</small><b>'+peso(sm(function(r){return Math.max(0,r.c.balance)}))+'</b></div></div><p class="note" style="margin:-6px 0 12px">Income received = every payment recorded on the documents listed below, whatever its date (each counted once). The Dashboard counts payments by the date they were received, so use “All time” there to compare.</p>'+
     '<table class="lg"><thead><tr><th><input type="checkbox" id="rAll"></th><th>Date</th><th>Document</th><th>Client</th><th>Items</th><th>Status</th><th>Payment</th><th class="r">Total</th><th class="r">Paid</th><th class="r">Balance</th><th></th></tr></thead><tbody>'+
     (rows.map(function(r){var d=r.d,its=d.items.map(function(i){return String(i.name||'').trim()}).filter(Boolean);
       return '<tr class="clk" data-open="'+d.id+'"><td><input type="checkbox" data-rck="'+d.id+'"'+(R.sel.indexOf(d.id)>-1?' checked':'')+'></td><td>'+fmtDate(d.date)+'</td><td><b>'+esc(docLabel(d))+'</b><br><small style="color:var(--mut)">'+esc(divOf(d).sub)+' · '+esc(divOf(d).types[d.type].label)+'</small></td><td>'+esc(d.client||'—')+(d.logged?' <span class="tag logged">logged</span>':'')+'</td><td>'+esc(its.slice(0,2).join(', ')+(its.length>2?' +'+(its.length-2):''))+'</td><td>'+esc(d.status)+'</td><td>'+(r.st?'<span class="tag '+r.st.toLowerCase()+'">'+r.st.toLowerCase()+'</span>':'—')+'</td><td class="r">'+money(r.c.grand)+'</td><td class="r">'+money(r.c.paid)+'</td><td class="r">'+money(Math.max(0,r.c.balance))+'</td><td class="r" style="white-space:nowrap">'+(d.type!=='checklist'?'<button class="link" data-rpay="'+d.id+'">Pay</button>':'')+'<button class="link" data-rprint="'+d.id+'">Print</button></td></tr>'}).join('')||'<tr><td colspan="11" style="color:var(--mut);padding:20px">No documents match these filters.</td></tr>')+'</tbody></table>';
  }else if(R.tab==='pays'){
    var ps=payList('').filter(function(x){return(!R.div||x.d.div===R.div)&&(!R.from||x.p.date>=R.from)&&(!R.to||x.p.date<=R.to)&&(!R.q||(x.d.client+' '+docLabel(x.d)+' '+x.p.ref).toLowerCase().indexOf(R.q.toLowerCase())>-1)}).sort(function(a,b){return a.p.date<b.p.date?1:-1});
    var tot=ps.reduce(function(a,x){return a+num(x.p.amount)},0);
    body='<div class="stats"><div class="stat"><small>Payments</small><b>'+ps.length+'</b></div><div class="stat"><small>Total income</small><b>'+peso(tot)+'</b></div></div><table class="lg"><thead><tr><th>Date</th><th>Document</th><th>Client</th><th>Method</th><th>Reference</th><th>Received by</th><th class="r">Amount</th></tr></thead><tbody>'+
      (ps.map(function(x){return '<tr class="clk" data-open="'+x.d.id+'"><td>'+fmtDate(x.p.date)+'</td><td>'+esc(docLabel(x.d))+'</td><td>'+esc(x.d.client)+'</td><td>'+esc(x.p.method)+'</td><td>'+esc(x.p.ref)+'</td><td>'+esc(x.p.by||'')+'</td><td class="r">'+money(num(x.p.amount))+'</td></tr>'}).join('')||'<tr><td colspan="7" style="color:var(--mut);padding:20px">No payments recorded yet.</td></tr>')+'</tbody></table>';
  }else{
    ensureLogs();
    body='<table class="lg"><thead><tr><th>When</th><th>By</th><th>Event</th><th>Document</th><th>Details</th></tr></thead><tbody>'+S.logs.slice().reverse().slice(0,400).map(function(l){return '<tr><td>'+new Date(l.t).toLocaleString()+'</td><td>'+esc(l.by||'')+'</td><td>'+esc(l.ev)+'</td><td>'+esc(l.doc)+' '+esc(l.div)+'</td><td>'+esc(l.detail)+'</td></tr>'}).join('')+'</tbody></table>';
  }
  $('#recBody').innerHTML=bar+tabs+body;
}
$('#recBody').addEventListener('input',function(e){var k=e.target.dataset.rf;if(k==='q'){recState().q=e.target.value;var pos=e.target.selectionStart;renderRecs();var n=$('[data-rf=q]');n.focus();n.setSelectionRange(pos,pos);persist()}});
$('#recBody').addEventListener('change',function(e){var k=e.target.dataset.rf;if(k&&k!=='q'){recState()[k]=e.target.value;persist();renderRecs()}
  var ck=e.target.dataset.rck;if(ck){var s=recState().sel,i=s.indexOf(ck);if(e.target.checked&&i<0)s.push(ck);if(!e.target.checked&&i>-1)s.splice(i,1);renderRecs()}
  if(e.target.id==='rAll'){recState().sel=e.target.checked?recRows().map(function(r){return r.d.id}):[];renderRecs()}});
$('#recBody').addEventListener('click',function(e){
  var t=e.target,R=recState();
  if(t.dataset.rt){R.tab=t.dataset.rt;renderRecs();return}
  if(t.dataset.rpay){openPay(S.docs.filter(function(d){return d.id===t.dataset.rpay})[0]);e.stopPropagation();return}
  if(t.dataset.rprint){openPrint([t.dataset.rprint]);return}
  if(t.dataset.rck||t.id==='rAll')return;
  if(t.id==='rPrint'){openPrint(R.sel.slice());return}
  if(t.id==='rCsv'){exportRecordsCsv();return}
  if(t.id==='rXlsx'){exportXlsx({div:R.div,rows:recRows(),from:R.from,to:R.to});return}
  var tr=t.closest('[data-open]');if(tr)go('docs',tr.dataset.open);
});

/* ───── quick log of past work + CSV import ───── */
var QL=null;
function qlNew(keep){var div=keep?keep.div:curDiv().id;return {div:div,date:keep?keep.date:today(),client:'',contact:'',docno:'',lines:[{name:'',qty:'1',days:'',rate:''}],discount:'',full:true,paid:'',payDate:'',method:keep?keep.method:'Cash',notes:''}}
function qlTotal(){var div=divById(QL.div),rent=div.kind==='rental',s=QL.lines.reduce(function(a,l){return a+num(l.qty)*(rent?(num(l.days)||1):1)*num(l.rate)},0);return Math.max(0,s-num(QL.discount))}
function openQuick(){if(isStaff())return toast('Only an owner can log past work.');if(!QL)QL=qlNew();renderQuick();$('#dQuick').showModal()}
function renderQuick(){
  var div=divById(QL.div),rent=div.kind==='rental',o=function(v,l,s){return '<option value="'+v+'"'+(s===v?' selected':'')+'>'+l+'</option>'};
  var dn=[];['items','addons','packages'].forEach(function(k){div.lib[k].forEach(function(x){if(x.name)dn.push('<option value="'+esc(x.name)+'">')})});$('#dirList').innerHTML=dn.join('');
  $('#quickBody').innerHTML='<p style="margin:0 0 12px;color:var(--mut)">Quick entry for jobs or bills you already did. It creates a finished invoice (marked “logged”) so it counts in the dashboard and records. You do not need to fill the whole document.</p>'+
   '<div class="g4"><div class="f"><label>Division</label><select data-q="div">'+S.divisions.map(function(v){return o(v.id,esc(v.name+' '+v.sub),QL.div)}).join('')+'</select></div><div class="f"><label>Date of work / bill</label><input type="date" data-q="date" value="'+QL.date+'"></div><div class="f"><label>Client</label><input data-q="client" value="'+esc(QL.client)+'"></div><div class="f"><label>Contact (optional)</label><input data-q="contact" value="'+esc(QL.contact)+'"></div></div>'+
   '<div class="sec">What was done</div><table class="lg"><thead><tr><th>Item / service</th><th style="width:70px">Qty</th>'+(rent?'<th style="width:70px">Days</th>':'')+'<th style="width:110px">Rate (₱)</th><th class="r" style="width:110px">Total</th><th></th></tr></thead><tbody>'+
   QL.lines.map(function(l,i){return '<tr><td><input list="dirList" data-ql="'+i+'.name" value="'+esc(l.name)+'" placeholder="Pick from inventory or type"></td><td><input type="number" data-ql="'+i+'.qty" value="'+esc(l.qty)+'"></td>'+(rent?'<td><input type="number" data-ql="'+i+'.days" value="'+esc(l.days)+'"></td>':'')+'<td><input type="number" data-ql="'+i+'.rate" value="'+esc(l.rate)+'"></td><td class="r" id="qlt'+i+'">'+money(num(l.qty)*(rent?(num(l.days)||1):1)*num(l.rate))+'</td><td><button class="link" data-qdel="'+i+'">✕</button></td></tr>'}).join('')+'</tbody></table><button class="btn sm" id="qAdd" style="margin-top:8px">+ Add line</button>'+
   '<div class="g4" style="margin-top:14px"><div class="f"><label>Discount (₱)</label><input type="number" data-q="discount" value="'+esc(QL.discount)+'"></div><div class="f"><label>Doc no. (optional)</label><input data-q="docno" value="'+esc(QL.docno)+'" placeholder="auto"></div><div class="f"><label>Payment method</label><select data-q="method">'+['Cash','GCash','Maya','Bank transfer','Other'].map(function(m){return o(m,m,QL.method)}).join('')+'</select></div><div class="f"><label>Total</label><div id="qlTotal" style="font-size:20px;font-weight:800;padding-top:3px">'+peso(qlTotal())+'</div></div></div>'+
   '<div class="g4"><label class="f" style="display:flex;gap:7px;align-items:center;font-size:12px"><input type="checkbox" data-q="full"'+(QL.full?' checked':'')+'> Paid in full</label><div class="f"><label>Amount paid (if not full)</label><input type="number" data-q="paid" value="'+esc(QL.paid)+'"'+(QL.full?' disabled':'')+'></div><div class="f"><label>Payment date</label><input type="date" data-q="payDate" value="'+esc(QL.payDate)+'" placeholder=""></div><div class="f"><label>Notes</label><input data-q="notes" value="'+esc(QL.notes)+'"></div></div>'+
   '<div style="display:flex;gap:8px;justify-content:space-between;flex-wrap:wrap;margin-top:8px"><div style="display:flex;gap:8px"><button class="btn sm" id="qImp">Import from CSV</button><button class="btn sm" id="qTpl">Download CSV template</button></div><div style="display:flex;gap:8px"><button class="btn" id="qSaveMore">Save &amp; add another</button><button class="btn gold" id="qSave">Save</button></div></div>';
}
$('#quickBody').addEventListener('input',function(e){
  var k=e.target.dataset.q,l=e.target.dataset.ql;
  if(k&&k!=='div'&&k!=='full'){QL[k]=e.target.value;if(k==='discount')$('#qlTotal').textContent=peso(qlTotal())}
  if(l){var p=l.split('.'),i=+p[0];QL.lines[i][p[1]]=e.target.value;var rent=divById(QL.div).kind==='rental',ln=QL.lines[i];
    $('#qlt'+i).textContent=money(num(ln.qty)*(rent?(num(ln.days)||1):1)*num(ln.rate));$('#qlTotal').textContent=peso(qlTotal())}
});
$('#quickBody').addEventListener('change',function(e){
  var k=e.target.dataset.q,l=e.target.dataset.ql;
  if(k==='div'){QL.div=e.target.value;renderQuick()}
  if(k==='full'){QL.full=e.target.checked;renderQuick()}
  if(l&&l.slice(-5)==='.name'){var i=+l.split('.')[0],div=divById(QL.div),n=e.target.value.trim().toLowerCase(),hit=invByName(div,n);
    if(hit&&!num(QL.lines[i].rate)){QL.lines[i].rate=String(hit.rate);renderQuick()}}
});
function qlSave(more){
  if(!QL.client.trim())return toast('Add a client name.');
  var lines=QL.lines.filter(function(l){return String(l.name).trim()||num(l.rate)});if(!lines.length)return toast('Add at least one line.');
  var div=divById(QL.div),total=qlTotal(),paid=QL.full?total:num(QL.paid);
  var d=newDoc(div,'invoice',{date:QL.date,time:'12:00',due:QL.date,client:QL.client.trim(),contact:QL.contact,notes:QL.notes,logged:true,status:'Completed',discount:QL.discount,
    items:lines.map(function(l){var hit=invByName(div,l.name);return {inv:hit?hit.id:'',name:l.name,desc:'',inc:[],img:'',qty:l.qty||'1',days:l.days,rate:l.rate}}),vatOn:false});
  if(QL.docno.trim())d.no=QL.docno.trim();
  if(paid>0)d.payments.push({id:uid(),date:QL.payDate||QL.date,amount:paid,method:QL.method,ref:'',note:'Logged past work'});
  S.docs.push(d);log('created',d,'Logged past work · '+peso(total));persist();toast('Saved '+docLabel(d));
  QL=more?qlNew(QL):qlNew();if(more)renderQuick();else{$('#dQuick').close();renderAll()}
}
$('#quickBody').addEventListener('click',function(e){
  var t=e.target;
  if(t.id==='qAdd'){QL.lines.push({name:'',qty:'1',days:'',rate:''});renderQuick()}
  if(t.dataset.qdel!==undefined){QL.lines.splice(+t.dataset.qdel,1);if(!QL.lines.length)QL.lines.push({name:'',qty:'1',days:'',rate:''});renderQuick()}
  if(t.id==='qSave')qlSave(false);if(t.id==='qSaveMore')qlSave(true);
  if(t.id==='qImp')$('#fileCsv').click();
  if(t.id==='qTpl')downloadText('lumo-import-template.csv','\ufeffDate,Division,Doc no,Client,Contact,Item,Qty,Days,Rate,Discount,Paid,Paid date,Method,Notes\n2026-03-03,Rentals,0117,Juan Dela Cruz,0917 123 4567,Godox Litemons LA150R,1,2,1000,0,2000,2026-03-03,GCash,Wedding shoot\n2026-03-03,Rentals,0117,Juan Dela Cruz,0917 123 4567,K&F Light Stand,1,2,500,,,,,\n','text/csv');
});
$('#bQuick').addEventListener('click',openQuick);
$('#dQuick').addEventListener('close',function(){renderAll()});
function parseCSV(t){t=t.replace(/^\ufeff/,'');var rows=[],r=[],f='',q=false,i,c;
  for(i=0;i<t.length;i++){c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}else{if(c==='"')q=true;else if(c===','){r.push(f);f=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;r.push(f);f='';if(r.some(function(x){return x.trim()}))rows.push(r);r=[]}else f+=c}}
  if(f||r.length){r.push(f);if(r.some(function(x){return x.trim()}))rows.push(r)}return rows}
function parseDate(s){s=String(s||'').trim();if(!s)return '';var m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);if(m)return m[1]+'-'+pad(m[2],2)+'-'+pad(m[3],2);
  m=s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);if(m){var a=+m[1],b=+m[2],y=+m[3];if(y<100)y+=2000;var dd=a,mm=b;if(b>12&&a<=12){mm=a;dd=b}return y+'-'+pad(mm,2)+'-'+pad(dd,2)}return ''}
$('#fileCsv').addEventListener('change',function(e){
  var f=e.target.files[0];e.target.value='';if(!f)return;var rd=new FileReader();
  rd.onload=function(){
    var rows=parseCSV(rd.result);if(rows.length<2)return toast('That file looks empty.');
    var h=rows[0].map(function(x){return x.trim().toLowerCase()}),ix=function(n){return h.indexOf(n)};
    var col={date:ix('date'),div:ix('division'),no:ix('doc no'),client:ix('client'),contact:ix('contact'),item:ix('item'),qty:ix('qty'),days:ix('days'),rate:ix('rate'),amount:ix('amount'),disc:ix('discount'),paid:ix('paid'),pdate:ix('paid date'),method:ix('method'),notes:ix('notes')};
    if(col.client<0||col.item<0)return toast('Needs at least “Client” and “Item” columns. Use the template.');
    var g=function(r,k){return col[k]>-1?String(r[col[k]]||'').trim():''},groups={},order=[];
    rows.slice(1).forEach(function(r,n){var key=g(r,'no')?(g(r,'div')+'|'+g(r,'no')):'row'+n;if(!groups[key]){groups[key]=[];order.push(key)}groups[key].push(r)});
    var made=0;
    order.forEach(function(k){
      var rs=groups[k],r0=rs[0],dn=g(r0,'div').toLowerCase(),div=S.divisions.filter(function(v){return dn&&(dn.indexOf(v.sub.toLowerCase())>-1||(v.name+' '+v.sub).toLowerCase()===dn||v.kind===dn||(v.sub.toLowerCase()+'s')===dn)})[0]||curDiv();
      var date=parseDate(g(r0,'date'))||today(),items=rs.map(function(r){var q=g(r,'qty')||'1',days=g(r,'days'),rate=g(r,'rate');if(!rate&&g(r,'amount')){rate=String(num(g(r,'amount'))/((num(q)||1)*(div.kind==='rental'?(num(days)||1):1)))}return {name:g(r,'item'),desc:'',inc:[],img:'',qty:q,days:days,rate:rate}});
      var d=newDoc(div,'invoice',{date:date,time:'12:00',due:date,client:g(r0,'client'),contact:g(r0,'contact'),notes:g(r0,'notes'),logged:true,status:'Completed',discount:g(r0,'disc'),items:items,vatOn:false});
      if(g(r0,'no'))d.no=g(r0,'no');
      var paid=rs.reduce(function(a,r){return a+num(g(r,'paid'))},0);
      if(paid>0)d.payments.push({id:uid(),date:parseDate(g(r0,'pdate'))||date,amount:paid,method:g(r0,'method')||'Cash',ref:'',note:'Imported'});
      S.docs.push(d);made++;
    });
    log('import',null,made+' invoices imported from CSV');persist();toast('Imported '+made+' invoice'+(made===1?'':'s'));$('#dQuick').close();renderAll();
  };rd.readAsText(f);
});

function invByName(div,name){var n=String(name||'').trim().toLowerCase(),r=null;if(!n)return null;['items','addons','packages'].forEach(function(t){div.lib[t].forEach(function(x){if(!r&&String(x.name).trim().toLowerCase()===n)r=x})});return r}

/* ───── dashboard report page ───── */
function openReport(){openPopup('report',{title:S.app.name+' report',html:dashHTML(false)})}

/* ───── exports (real .xlsx written in the browser, no libraries) ───── */
function downloadBlob(name,blob){var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){a.remove()},500)}
function downloadText(name,text,type){downloadBlob(name,new Blob([text],{type:type||'text/plain'}))}
function crc32(b){var t=crc32.t,c,i;if(!t){t=crc32.t=[];for(var n=0;n<256;n++){c=n;for(var k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}}c=0xFFFFFFFF;for(i=0;i<b.length;i++)c=t[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
function zipStore(files){
  var enc=new TextEncoder(),parts=[],cd=[],off=0;
  files.forEach(function(f){
    var nm=enc.encode(f.name),d=enc.encode(f.data),crc=crc32(d),h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);h.setUint16(10,0,true);h.setUint16(12,23585,true);h.setUint32(14,crc,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,nm.length,true);h.setUint16(28,0,true);
    parts.push(h.buffer,nm,d);
    var c=new DataView(new ArrayBuffer(46));
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,0,true);c.setUint16(12,0,true);c.setUint16(14,23585,true);c.setUint32(16,crc,true);c.setUint32(20,d.length,true);c.setUint32(24,d.length,true);c.setUint16(28,nm.length,true);c.setUint32(42,off,true);
    cd.push(c.buffer,nm);off+=30+nm.length+d.length;
  });
  var cdSize=cd.reduce(function(a,b){return a+(b.byteLength!==undefined?b.byteLength:b.length)},0),e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cdSize,true);e.setUint32(16,off,true);
  return new Blob(parts.concat(cd,[e.buffer]),{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
function colName(i){var s='';i++;while(i>0){var m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s}
function xesc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]}).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'')}
/* cell: string | number | {m:number} money | {d:'YYYY-MM-DD'} date | {b:'text'} bold */
function sheetXml(sh){
  var rows=sh.rows.map(function(r,ri){
    return '<row r="'+(ri+1)+'">'+r.map(function(c,ci){
      var ref=colName(ci)+(ri+1),hd=sh.header&&ri===0;
      if(c===null||c===undefined||c==='')return '';
      if(typeof c==='number')return '<c r="'+ref+'" s="'+(hd?1:0)+'"><v>'+c+'</v></c>';
      if(typeof c==='object'){
        if(c.m!==undefined)return '<c r="'+ref+'" s="2"><v>'+c.m+'</v></c>';
        if(c.n!==undefined)return '<c r="'+ref+'"><v>'+c.n+'</v></c>';
        if(c.d){var ser=Math.round((Date.UTC(+c.d.slice(0,4),+c.d.slice(5,7)-1,+c.d.slice(8,10))-Date.UTC(1899,11,30))/864e5);return '<c r="'+ref+'" s="3"><v>'+ser+'</v></c>'}
        if(c.b!==undefined)return '<c r="'+ref+'" t="inlineStr" s="4"><is><t xml:space="preserve">'+xesc(c.b)+'</t></is></c>';
      }
      return '<c r="'+ref+'" t="inlineStr" s="'+(hd?1:0)+'"><is><t xml:space="preserve">'+xesc(c)+'</t></is></c>';
    }).join('')+'</row>';
  }).join('');
  var cols=(sh.widths||[]).map(function(w,i){return '<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>'}).join('');
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'+(sh.header?'<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>':'')+(cols?'<cols>'+cols+'</cols>':'')+'<sheetData>'+rows+'</sheetData></worksheet>';
}
function buildXlsx(sheets){
  var X='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  var files=[
   {name:'[Content_Types].xml',data:X+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map(function(s,i){return '<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'}).join('')+'</Types>'},
   {name:'_rels/.rels',data:X+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'},
   {name:'xl/workbook.xml',data:X+'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+sheets.map(function(s,i){return '<sheet name="'+xesc(s.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>'}).join('')+'</sheets></workbook>'},
   {name:'xl/_rels/workbook.xml.rels',data:X+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map(function(s,i){return '<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>'}).join('')+'<Relationship Id="rId'+(sheets.length+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'},
   {name:'xl/styles.xml',data:X+'<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEFDC9C"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'}
  ];
  sheets.forEach(function(s,i){files.push({name:'xl/worksheets/sheet'+(i+1)+'.xml',data:sheetXml(s)})});
  return zipStore(files);
}
function exportXlsx(o){
  o=o||{};var div=o.div||'',t=today(),rng=o.range;
  var docs=(o.rows?o.rows.map(function(r){return r.d}):S.docs).filter(function(d){return !div||d.div===div});
  var from=o.from||(rng&&rng.key!=='all'?rng.from:''),to=o.to||(rng&&rng.key!=='all'?rng.to:'');
  if(!o.rows)docs=docs.filter(function(d){return(!from||d.date>=from)&&(!to||d.date<=to)});
  var dRows=[['Date','Document','Type','Division','Client','Company','Contact','Project / event','Status','Payment','Subtotal','Discount','Extra fee','VAT','Total','Paid','Balance','Due date','Logged']];
  var iRows=[['Date','Document','Client','Division','Item','Description','Qty','Days','Rate','Line total']];
  docs.slice().sort(function(a,b){return a.date<b.date?-1:1}).forEach(function(d){
    var c=calc(d),dv=divOf(d);
    dRows.push([{d:d.date},docLabel(d),dv.types[d.type].label,dv.name+' '+dv.sub,d.client,d.company,d.contact,d.event,d.status,payStatus(c).toLowerCase(),{m:c.sub},{m:c.disc},{m:c.fee},{m:c.vat},{m:c.grand},{m:c.paid},{m:Math.max(0,c.balance)},d.due?{d:d.due}:'',d.logged?'yes':'']);
    if(d.type!=='checklist')d.items.forEach(function(it,i){var r=c.rows[i];if(!r.used)return;iRows.push([{d:d.date},docLabel(d),d.client,dv.sub,it.name,it.desc,{n:r.q},dv.kind==='rental'?{n:r.days}:'',{m:r.rate},{m:r.total}])});
  });
  var ids={};docs.forEach(function(d){ids[d.id]=1});
  var pays=payList(div).filter(function(x){return(!from||x.p.date>=from)&&(!to||x.p.date<=to)}).sort(function(a,b){return a.p.date<b.p.date?-1:1});
  var pRows=[['Date','Document','Client','Division','Method','Reference','Amount','Note']].concat(pays.map(function(x){return [{d:x.p.date},docLabel(x.d),x.d.client,divOf(x.d).sub,x.p.method,x.p.ref,{m:num(x.p.amount)},x.p.note]}));
  /* monthly */
  var mm={},allPays=payList(div),allInv=invList(div);
  allInv.forEach(function(d){var k=d.date.slice(0,7);(mm[k]=mm[k]||{inv:0,n:0,col:0,by:{}});var c=calc(d);mm[k].inv+=c.grand;mm[k].n++});
  allPays.forEach(function(x){var k=x.p.date.slice(0,7);(mm[k]=mm[k]||{inv:0,n:0,col:0,by:{}});mm[k].col+=num(x.p.amount);mm[k].by[x.d.div]=(mm[k].by[x.d.div]||0)+num(x.p.amount)});
  var dvs=S.divisions.filter(function(v){return !div||v.id===div});
  var mRows=[['Month','Invoices','Billed','Income received'].concat(dvs.map(function(v){return 'Income · '+v.name+' '+v.sub}))];
  Object.keys(mm).sort().forEach(function(k){var m=mm[k];mRows.push([k,{n:m.n},{m:m.inv},{m:m.col}].concat(dvs.map(function(v){return {m:m.by[v.id]||0}})))});
  /* summary */
  var r=rng||{from:from||'',to:to||'',label:from||to?fmtDate(from||'')+' – '+fmtDate(to||''):'All time'};
  var m1=metrics(div,from||'2000-01-01',to||'2099-12-31'),rec=receivables(div),od=rec.filter(function(x){return x.od>0});
  var sRows=[[{b:S.app.name+' — report'}],['Generated',new Date().toLocaleString()],['Period',r.label||'All time'],['Division',div?divById(div).name+' '+divById(div).sub:'All divisions'],[''],
    [{b:'Income received (payments)'},{m:m1.collected}],[{b:'Billed (invoices)'},{m:m1.invoiced}],[{b:'Invoices'},{n:m1.count}],[{b:'Average invoice'},{m:m1.avg}],[{b:'Share of billed that is paid'},Math.round(m1.share*100)+'%'],
    [{b:'Unpaid balance now (all open invoices)'},{m:rec.reduce(function(a,x){return a+x.c.balance},0)}],[{b:'Overdue now'},{m:od.reduce(function(a,x){return a+x.c.balance},0)}],[''],
    ['Notes'],['Income received counts every unique payment by the date it was received, including payments on cancelled documents (for example a forfeited downpayment). Billed counts non-cancelled invoices by document date.']];
  var blob=buildXlsx([{name:'Summary',rows:sRows,widths:[38,26]},{name:'Documents',rows:dRows,header:true,widths:[12,16,14,18,22,18,16,22,12,10,13,12,12,12,13,13,13,12,8]},{name:'Line items',rows:iRows,header:true,widths:[12,16,22,12,34,34,7,7,12,13]},{name:'Payments',rows:pRows,header:true,widths:[12,16,22,12,14,16,13,24]},{name:'Monthly',rows:mRows,header:true,widths:[10,10,14,14,24,24]}]);
  downloadBlob('lumo-report-'+t+'.xlsx',blob);log('export',null,'Excel report exported');toast('Excel report downloaded');
}
function exportRecordsCsv(){
  var q=function(s){return '"'+String(s==null?'':s).replace(/"/g,'""')+'"'},R=recState();
  var out=[['Date','Document','Division','Type','Client','Items','Status','Payment','Total','Paid','Balance'].map(q).join(',')];
  if(R.tab==='pays'){out=[['Date','Document','Client','Method','Reference','Amount'].map(q).join(',')];payList(R.div).filter(function(x){return(!R.from||x.p.date>=R.from)&&(!R.to||x.p.date<=R.to)}).forEach(function(x){out.push([x.p.date,docLabel(x.d),x.d.client,x.p.method,x.p.ref,num(x.p.amount).toFixed(2)].map(q).join(','))})}
  else recRows().forEach(function(r){out.push([r.d.date,docLabel(r.d),divOf(r.d).sub,r.d.type,r.d.client,r.d.items.map(function(i){return i.name}).filter(Boolean).join('; '),r.d.status,r.st.toLowerCase(),r.c.grand.toFixed(2),r.c.paid.toFixed(2),Math.max(0,r.c.balance).toFixed(2)].map(q).join(','))});
  downloadText('lumo-records-'+today()+'.csv','\ufeff'+out.join('\n'),'text/csv');log('export',null,'Records CSV exported');
}
/* ───── init: see boot.js ───── */
