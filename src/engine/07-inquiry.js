/* ---- inquiry ---- */
var mode="shoot";
function setMode(m){
  mode=m;
  $(".seg").style.setProperty("--i",m==="rental"?"1":"0");
  $$(".seg button").forEach(function(b){b.setAttribute("aria-pressed",String(b.getAttribute("data-mode")===m))});
  $("#fShoot").hidden=m!=="shoot";$("#fRental").hidden=m!=="rental";
  $("#iErr").textContent="";renderInqList();
}
function renderInqList(){
  var ids=Object.keys(picked);
  $("#iList").innerHTML=ids.length?ids.map(function(id){return '<span>'+esc(gearById(id).name)+'<button type="button" data-idrop="'+id+'" aria-label="Remove">&times;</button></span>'}).join(""):'<span class="empty" style="border:0;padding:0">Nothing selected. Choose gear on the Rental page first.</span>';
}
$("#iList").addEventListener("click",function(e){var b=e.target.closest("[data-idrop]");if(!b)return;delete picked[b.getAttribute("data-idrop")];renderInqList();syncPicks();renderList()});
/* limits on what can be typed: Details / Notes (CONFIG.inquiry.notesMax, up to 900), with a live counter, and sensible caps on the short fields.
   The server (api/inquiry.js) enforces the same limits, so they cannot be skipped by editing the page. */
var NOTES_MAX=Math.min(900,Math.max(50,Math.round(+((CONFIG.inquiry||{}).notesMax)||600)));
var LIM_FIELDS={iName:100,iEmail:160,rPurpose:120};
Object.keys(LIM_FIELDS).forEach(function(id){var n=$("#"+id);if(n)n.maxLength=LIM_FIELDS[id]});
function noteCount(ta,out){
  var n=ta.value.length;
  out.textContent=n+" / "+NOTES_MAX;
  out.classList.toggle("hi",n>=NOTES_MAX*0.9&&n<NOTES_MAX);out.classList.toggle("full",n>=NOTES_MAX);
}
[["sNotes","sNotesN"],["rNotes","rNotesN"]].forEach(function(p){
  var ta=$("#"+p[0]),out=$("#"+p[1]);if(!ta||!out)return;
  ta.maxLength=NOTES_MAX;noteCount(ta,out);
  ta.addEventListener("input",function(){noteCount(ta,out)});
});
function noteCountAll(){[["sNotes","sNotesN"],["rNotes","rNotesN"]].forEach(function(p){noteCount($("#"+p[0]),$("#"+p[1]))})}
var inqOpenedAt=Date.now();
function openInquiry(m){
  lastFocus=document.activeElement;inqOpenedAt=Date.now();
  var hp=$("#iWebsite");if(hp)hp.value="";
  $("#iForm").hidden=false;$("#iDone").hidden=true;$("#iFallback").hidden=true;$(".seg").hidden=false;
  var t=todayStr();["sDate","rFrom","rTo"].forEach(function(id){$("#"+id).min=t});
  setMode(m||mode);noteCountAll();showAnim(inq);lock();$("#iEmail").focus();
}
function closeInquiry(){hideAnim(inq,function(){unlock();if(lastFocus&&lastFocus.focus)lastFocus.focus()})}
$(".seg").addEventListener("click",function(e){var b=e.target.closest("[data-mode]");if(b)setMode(b.getAttribute("data-mode"))});
$("#iClose").addEventListener("click",closeInquiry);$("#iDoneClose").addEventListener("click",closeInquiry);
inq.addEventListener("click",function(e){if(e.target===inq)closeInquiry()});
document.addEventListener("keydown",function(e){if(e.key==="Escape"){if(!$("#lb").hidden)return;if(!inq.hidden)closeInquiry();else if(!modal.hidden)closeModal();else if(!drawer.hidden)closeDrawer();else if(listIsOpen())closeList()}});
$("#inquire").addEventListener("click",function(){openInquiry(currentView==="rental"&&Object.keys(picked).length?"rental":"shoot")});
document.addEventListener("click",function(e){var b=e.target.closest("[data-inq]");if(b)openInquiry(b.getAttribute("data-inq"))});

function copyText(txt,note,okMsg){
  function ok(){if(note)note.textContent=okMsg}
  function fb(){var t=document.createElement("textarea");t.value=txt;document.body.appendChild(t);t.select();var done=false;try{done=document.execCommand("copy")}catch(e){}document.body.removeChild(t);if(note)note.textContent=done?okMsg:"Copying is blocked here. Select the text and copy it by hand."}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(ok,fb)}else{fb()}
}
$("#copyPhone").addEventListener("click",function(){copyText(CONFIG.phone,$("#phoneNote"),"Number copied.")});
$("#iCopyMsg").addEventListener("click",function(){copyText($("#iMsg").value,$("#iCopyNote"),"Message copied.")});

function collect(){
  var d={name:$("#iName").value.trim(),email:$("#iEmail").value.trim()};
  if(mode==="shoot"){
    d.type="Shoot";d.from=$("#sDate").value;d.to="";d.purpose=$("#sType").value;d.items="";
    d.details="Where: "+$("#sPlace").value+($("#sNotes").value.trim()?"\n"+$("#sNotes").value.trim():"");
  }else{
    d.type="Rental";d.from=$("#rFrom").value;d.to=$("#rTo").value;d.purpose=$("#rPurpose").value.trim();
    d.items=Object.keys(picked).map(function(id){return gearById(id).name}).join(", ");d.details=$("#rNotes").value.trim();
  }
  return d;
}
function validate(d){
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email))return "Please enter a valid email so we can reply.";
  var nt=$(mode==="shoot"?"#sNotes":"#rNotes");
  if(nt&&nt.value.length>NOTES_MAX)return "Please keep the "+(mode==="shoot"?"details":"notes")+" under "+NOTES_MAX+" characters.";
  if(!d.from)return mode==="shoot"?"Please choose a preferred date.":"Please choose a pickup date.";
  if(mode==="rental"){
    if(!d.to)return "Please choose a return date.";
    if(d.to<d.from)return "The return date is before the pickup date.";
    if(!d.purpose)return "Please tell us the purpose of the rental.";
    if(!d.items)return "Add at least one piece of equipment first.";
  }
  return "";
}
function buildMessage(d){
  var L=[(d.type==="Shoot"?"Shoot inquiry":"Rental inquiry")+" - Lumo Room",""];
  if(d.name)L.push("Name: "+d.name);
  L.push("Email: "+d.email);
  if(d.type==="Shoot"){L.push("Type of shoot: "+d.purpose,"Preferred date: "+d.from)}
  else{L.push("Pickup: "+d.from,"Return: "+d.to,"Purpose: "+d.purpose,"Equipment: "+d.items)}
  if(d.details)L.push("",d.details);
  return L.join("\n");
}
function mailFallback(d){
  var msg=buildMessage(d), subj=(d.type==="Shoot"?"Shoot inquiry":"Rental inquiry")+(d.name?" - "+d.name:"");
  var href="mailto:"+CONFIG.email+"?subject="+encodeURIComponent(subj)+"&body="+encodeURIComponent(msg);
  var gm="https://mail.google.com/mail/?view=cm&fs=1&to="+encodeURIComponent(CONFIG.email)+"&su="+encodeURIComponent(subj)+"&body="+encodeURIComponent(msg);
  $("#iMsg").value=msg;$("#iMail").href=href;$("#iGmail").href=gm;$("#iCopyNote").textContent="";
  var desk=!!(window.matchMedia&&matchMedia("(hover:hover) and (pointer:fine)").matches);
  $("#iFbText").innerHTML=(desk?"Gmail should open in a new tab with your message ready. Press <b>Send</b> there to finish. ":"Your email app should open with your message ready. Press <b>Send</b> to finish. ")+"If nothing opened, use an option below, or copy it and send it to <b>"+esc(CONFIG.email)+"</b>.";
  $("#iForm").hidden=true;$(".seg").hidden=true;$("#iFallback").hidden=false;
  /* PC: open Gmail on the web (never Outlook). Phone: open the email app. */
  if(desk){var w=window.open(gm,"_blank","noopener");if(!w){/* popup blocked: the buttons below still work */}}
  else{var a=document.createElement("a");a.href=href;a.target="_blank";a.rel="noopener";document.body.appendChild(a);a.click();document.body.removeChild(a)}
}
$("#iForm").addEventListener("submit",function(e){
  e.preventDefault();
  var d=collect(),err=validate(d);$("#iErr").textContent=err;if(err)return;
  if(CONFIG.delivery==="form"){
    /* Sent to YOUR server (api/inquiry.js), which passes it to the Google Form. The Google link and question codes are never in this page.
       If the server says no (or cannot be reached), the visitor gets the Gmail / email-app option instead, so nothing is lost. */
    var btn=$("#iSend");btn.disabled=true;btn.textContent="Sending...";
    var ctl=window.AbortController?new AbortController():null,tm=setTimeout(function(){if(ctl)ctl.abort()},12000);
    function reset(){clearTimeout(tm);btn.disabled=false;btn.textContent="Send inquiry"}
    var body=JSON.stringify({type:d.type,name:d.name,email:d.email,from:d.from,to:d.to,purpose:d.purpose,items:d.items,details:d.details,website:($("#iWebsite")||{}).value||"",elapsed:Date.now()-inqOpenedAt});
    fetch("/api/inquiry",{method:"POST",headers:{"Content-Type":"application/json"},body:body,signal:ctl?ctl.signal:undefined,credentials:"same-origin"})
      .then(function(r){return r.json().then(function(j){return {r:r,j:j}},function(){return {r:r,j:{}}})})
      .then(function(x){
        reset();
        if(x.r.ok&&x.j.ok){
          if(x.j.debug)console.info("Inquiry debug:",x.j.debug);
          $("#iForm").hidden=true;$(".seg").hidden=true;$("#iDone").hidden=false;
          if(d.type==="Rental"){picked={};renderGear();renderList()}
        }else if(x.r.status===429||x.r.status===400){$("#iErr").textContent=(x.j&&x.j.error)||"Please check your details and try again."}
        else{if(x.j&&x.j.debug)console.info("Inquiry debug:",x.j.debug);mailFallback(d)}
      })
      .catch(function(){reset();mailFallback(d)});
  }else{mailFallback(d)}
});
