(function(){
  // ---- Signup endpoint (FormSubmit -> band inbox; copied to the band's Google Sheet) ----
  var FORM_ENDPOINT = "https://formsubmit.co/ajax/a346b549271b12230ef4f84ecf9feb1b";

  var MONTHS=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  var DAYS=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  function parse(d){var p=d.split("-");return new Date(+p[0],+p[1]-1,+p[2]);}
  function today(){
    // "today" in Newport Beach (America/Los_Angeles)
    try{var s=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Los_Angeles",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());return parse(s);}
    catch(e){var n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate());}
  }
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
  function mapLink(g){ if(!g.address||!/\d/.test(g.address)) return ""; return ' · <a class="map" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(g.venue+", "+g.address)+'">Map</a>'; }

  function card(g,upcoming){
    var d=parse(g.date), dateHtml;
    if(g.approx){ dateHtml='<div class="date approx"><span class="d">'+esc(g.approxLabel||(MONTHS[d.getMonth()]+" "+d.getFullYear()))+'</span><span class="y">approx.</span></div>'; }
    else { dateHtml='<div class="date"><span class="m">'+MONTHS[d.getMonth()]+'</span><span class="d">'+d.getDate()+'</span><span class="y">'+d.getFullYear()+'</span></div>'; }
    var title = g.title ? esc(g.title)+' <span style="font-weight:500">@ '+esc(g.venue)+'</span>' : esc(g.venue);
    var tag = (upcoming && g.featured) ? '<span class="tag">Next up</span>' : '';
    var when = g.approx ? '' : DAYS[d.getDay()]+", "+MONTHS[d.getMonth()]+" "+d.getDate()+", "+d.getFullYear();
    var bits=[when, g.time].filter(Boolean).join(" · ");
    var meta='<p class="meta">'+esc(bits)+(bits&&g.address?'<br>':'')+esc(g.address||"")+mapLink(g)+'</p>';
    return '<article class="gig'+(upcoming&&g.featured?' featured':'')+'">'+dateHtml+'<div><h3>'+title+tag+'</h3>'+meta+(g.note&&upcoming?'<p class="note">'+esc(g.note)+'</p>':'')+'</div></article>';
  }

  var gigs=(window.FIRESIDE_GIGS||[]).slice(), t=today();
  var up=gigs.filter(function(g){return parse(g.date)>=t;}).sort(function(a,b){return parse(a.date)-parse(b.date);});
  var past=gigs.filter(function(g){return parse(g.date)<t;}).sort(function(a,b){return parse(b.date)-parse(a.date);});
  if(up.length){ up[0].featured=true; }
  document.getElementById("upcoming").innerHTML = up.length ? up.map(function(g){return card(g,true);}).join("") :
    '<div class="empty">New dates are being booked. Join the list below and you\'ll hear first.</div>';
  document.getElementById("past").innerHTML = past.map(function(g){return card(g,false);}).join("");
  if(up.length){
    var n=up[0], nd=parse(n.date);
    document.getElementById("next-show").innerHTML='<span class="lbl">Next show</span><span class="big">'+esc(n.venue)+' · '+DAYS[nd.getDay()].slice(0,3)+', '+MONTHS[nd.getMonth()]+' '+nd.getDate()+'</span>'+(n.time?'<br><span>'+esc(n.time)+'</span>':'');
  }

  // ---- signup ----
  var form=document.getElementById("signup"), msg=document.getElementById("signup-msg");
  form.addEventListener("submit",function(e){
    e.preventDefault();
    var name=form.name.value.trim(), email=form.email.value.trim();
    msg.className="form-msg"; msg.textContent="";
    if(!name){msg.className="form-msg err";msg.textContent="Please add your name.";return;}
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){msg.className="form-msg err";msg.textContent="That email doesn't look quite right.";return;}
    if(form._honey.value){msg.className="form-msg ok";msg.textContent="You're on the list!";form.reset();return;}
    var btn=form.querySelector("button"); btn.disabled=true; btn.textContent="Adding you…";
    var done=false;
    function ok(){ if(done) return; done=true; msg.className="form-msg ok"; msg.textContent="You're on the list, "+name.split(" ")[0]+"! See you by the fire."; form.reset(); btn.disabled=false; btn.textContent="Count me in"; }
    function fail(){ if(done) return; done=true; msg.className="form-msg err"; msg.innerHTML='Hmm, that didn\'t go through. Email us at <a href="mailto:firesidechats5@gmail.com?subject=Add%20me%20to%20the%20list">firesidechats5@gmail.com</a> and we\'ll add you.'; btn.disabled=false; btn.textContent="Count me in"; }
    // The form service can be slow to answer; the request keeps going in the background (keepalive),
    // so after a few seconds we thank the visitor instead of making them wait.
    var timer=setTimeout(ok,5000);
    fetch(FORM_ENDPOINT,{method:"POST",keepalive:true,headers:{"Content-Type":"application/json","Accept":"application/json"},
      body:JSON.stringify({name:name,email:email,source:"firesidechats website",_subject:"New email list signup: "+name,_template:"table",_captcha:"false"})})
    .then(function(r){return r.json().catch(function(){return {};}).then(function(j){return {ok:r.ok,j:j};});})
    .then(function(res){ clearTimeout(timer); if(res.ok && String(res.j.success)!=="false") ok(); else fail(); })
    .catch(function(){ clearTimeout(timer); fail(); });
  });
})();
