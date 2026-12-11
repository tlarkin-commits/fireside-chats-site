(function(){
  "use strict";
  // Signups go to FormSubmit, which emails each one to the band inbox (firesidechats5@gmail.com).
  var FORM_ENDPOINT = "https://formsubmit.co/ajax/a346b549271b12230ef4f84ecf9feb1b";

  var MONTHS=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  var DAYS=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  function parse(d){var p=d.split("-");return new Date(+p[0],+p[1]-1,+p[2]);}
  function today(){
    try{return parse(new Intl.DateTimeFormat("en-CA",{timeZone:"America/Los_Angeles",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()));}
    catch(e){var n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate());}
  }
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
  function mapUrl(g){return (g.address&&/\d/.test(g.address))?"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(g.venue+", "+g.address):"";}

  function card(g,up,first){
    var d=parse(g.date), date;
    if(g.approx){date='<div class="date approx"><span class="d">'+esc(g.approxLabel||MONTHS[d.getMonth()]+" "+d.getFullYear())+'</span><span class="y">approx.</span></div>';}
    else{date='<div class="date"><span class="m">'+MONTHS[d.getMonth()]+'</span><span class="d">'+d.getDate()+'</span><span class="y">'+d.getFullYear()+'</span></div>';}
    var when=g.approx?"":DAYS[d.getDay()]+", "+MONTHS[d.getMonth()]+" "+d.getDate();
    var bits=[when,g.time].filter(Boolean).join(" · ");
    var meta='<p class="meta">'+esc(bits)+(bits&&g.address?" · ":"")+esc(g.address||"")+'</p>';
    var acts=[], m=mapUrl(g);
    if(up&&m) acts.push('<a class="chip primary" target="_blank" rel="noopener" href="'+m+'">Directions</a>');
    if(g.poster) acts.push('<button class="chip lb" data-src="'+esc(g.poster)+'" data-cap="'+esc(g.venue+(when?", "+when+", "+d.getFullYear():""))+'">Flyer</button>');
    return '<article class="gig'+(first?' featured':'')+(up?' reveal':'')+'">'+date+
      '<div>'+'<h3>'+(first?'<small>Next show</small>':'')+(g.title?esc(g.title)+' <span style="color:var(--soft)">@</span> ':'')+esc(g.venue)+'</h3>'+meta+
      (up&&g.note?'<p class="note">'+esc(g.note)+'</p>':'')+'</div>'+
      (acts.length?'<div class="actions">'+acts.join("")+'</div>':'<div></div>')+'</article>';
  }

  var gigs=(window.FIRESIDE_GIGS||[]).slice(), t=today();
  var up=gigs.filter(function(g){return parse(g.date)>=t;}).sort(function(a,b){return parse(a.date)-parse(b.date);});
  var past=gigs.filter(function(g){return parse(g.date)<t;}).sort(function(a,b){return parse(b.date)-parse(a.date);});
  document.getElementById("upcoming").innerHTML=up.length?up.map(function(g,i){return card(g,true,i===0);}).join(""):
    '<div class="empty">New dates are being booked. Join the list and you\'ll hear first.</div>';
  document.getElementById("past").innerHTML=past.map(function(g){return card(g,false,false);}).join("");
  if(up.length){
    var n=up[0],nd=parse(n.date);
    document.getElementById("next-show").innerHTML='<span class="pulse"></span><div><span class="lbl">Next show</span><span class="what">'+esc(n.venue)+' · '+DAYS[nd.getDay()].slice(0,3)+', '+MONTHS[nd.getMonth()]+' '+nd.getDate()+(n.time?' · '+esc(n.time):'')+'</span></div>';
  }

  // sticky nav state
  var nav=document.getElementById("nav");
  function onScroll(){nav.classList.toggle("scrolled",window.scrollY>30);}
  window.addEventListener("scroll",onScroll,{passive:true}); onScroll();

  // reveal on scroll
  var els=[].slice.call(document.querySelectorAll(".reveal"));
  if("IntersectionObserver" in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target);}});},{rootMargin:"0px 0px -8% 0px",threshold:.08});
    els.forEach(function(el){io.observe(el);});
  } else els.forEach(function(el){el.classList.add("in");});

  // lightbox
  var lb=document.getElementById("lightbox"), lbImg=lb.querySelector("img"), lbCap=lb.querySelector("figcaption"), items=[], idx=0, lastFocus=null;
  function show(i){idx=(i+items.length)%items.length;var b=items[idx];lbImg.src=b.getAttribute("data-src");lbImg.alt=b.getAttribute("data-cap")||"";lbCap.textContent=b.getAttribute("data-cap")||"";}
  function open(btn){items=[].slice.call(document.querySelectorAll(".lb"));lastFocus=btn;show(items.indexOf(btn));lb.hidden=false;requestAnimationFrame(function(){lb.classList.add("open");});document.body.style.overflow="hidden";lb.querySelector(".lb-close").focus();}
  function close(){lb.classList.remove("open");document.body.style.overflow="";setTimeout(function(){lb.hidden=true;},250);if(lastFocus)lastFocus.focus();}
  document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest(".lb");if(b){e.preventDefault();open(b);}});
  lb.querySelector(".lb-close").onclick=close;
  lb.querySelector(".lb-prev").onclick=function(){show(idx-1);};
  lb.querySelector(".lb-next").onclick=function(){show(idx+1);};
  lb.addEventListener("click",function(e){if(e.target===lb)close();});
  document.addEventListener("keydown",function(e){if(lb.hidden)return;if(e.key==="Escape")close();if(e.key==="ArrowLeft")show(idx-1);if(e.key==="ArrowRight")show(idx+1);});

  // forms (email list + contact): both post to FormSubmit, which emails the band inbox
  var EMAIL_RE=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  function wireForm(form,msg,cfg){
    var btn=form.querySelector("button[type=submit]"), label=btn.textContent;
    form.addEventListener("submit",function(e){
      e.preventDefault();
      msg.className="form-msg"; msg.textContent="";
      var f=function(n){return form.elements[n]?form.elements[n].value.trim():"";};
      var name=f("name"), email=f("email"), err=cfg.check(f);
      if(err){msg.className="form-msg err";msg.textContent=err;return;}
      if(form.elements._honey.value){cfg.done(form,msg,name,true);return;}
      btn.disabled=true; btn.textContent=cfg.busy;
      var done=false;
      function ok(){if(done)return;done=true;btn.disabled=false;btn.textContent=label;cfg.done(form,msg,name,false);}
      function fail(){if(done)return;done=true;msg.className="form-msg err";msg.innerHTML=cfg.failHtml;btn.disabled=false;btn.textContent=label;}
      // The form service can be slow to reply. The request keeps going (keepalive), so thank the visitor after 5 seconds.
      var timer=setTimeout(ok,5000);
      fetch(FORM_ENDPOINT,{method:"POST",keepalive:true,headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify(cfg.payload(f))})
      .then(function(r){return r.json().catch(function(){return {};}).then(function(j){return {ok:r.ok,j:j};});})
      .then(function(res){clearTimeout(timer);if(res.ok&&String(res.j.success)!=="false")ok();else fail();})
      .catch(function(){clearTimeout(timer);fail();});
    });
  }
  var nameErr="Add your name so we know who's writing.", emailErr="That email doesn't look right. Mind checking it?";
  wireForm(document.getElementById("signup"),document.getElementById("signup-msg"),{
    busy:"Adding you…",
    check:function(f){if(!f("name"))return "Add your name so we know who's coming.";if(!EMAIL_RE.test(f("email")))return emailErr;return "";},
    payload:function(f){return {name:f("name"),email:f("email"),source:"firesidechats website",_subject:"New email list signup: "+f("name"),_template:"table",_captcha:"false"};},
    done:function(form,msg,name){msg.className="form-msg ok";msg.textContent="You're on the list, "+name.split(" ")[0]+". See you by the fire.";form.reset();},
    failHtml:'That didn\'t go through. Email <a href="mailto:firesidechats5@gmail.com?subject=Add%20me%20to%20the%20list">firesidechats5@gmail.com</a> and we\'ll add you.'
  });
  var cf=document.getElementById("contact-form");
  if(cf){
    var cd=cf.elements.gig_date;
    if(cd){var t0=today();cd.min=t0.getFullYear()+"-"+("0"+(t0.getMonth()+1)).slice(-2)+"-"+("0"+t0.getDate()).slice(-2);}
    wireForm(cf,document.getElementById("contact-msg"),{
      busy:"Sending…",
      check:function(f){if(!f("name"))return nameErr;if(!EMAIL_RE.test(f("email")))return emailErr;if(f("message").length<3)return "Write us a quick note so we know what you're after.";return "";},
      payload:function(f){var d=f("gig_date");return {name:f("name"),email:f("email"),gig_date:d||"(not given)",message:f("message"),source:"firesidechats website contact form",_subject:"Website message from "+f("name")+(d?" (gig date "+d+")":""),_template:"table",_captcha:"false"};},
      done:function(form,msg){msg.textContent="";form.reset();form.classList.add("sent");var ok=form.querySelector(".form-ok");if(ok)ok.focus();},
      failHtml:'That didn\'t go through. Email us directly at <a href="mailto:firesidechats5@gmail.com?subject=Booking%20Fireside%20Chats">firesidechats5@gmail.com</a>.'
    });
    if(/[?&]sent=contact/.test(location.search)){cf.classList.add("sent");}
  }

  // floating Instagram follow button (phones): appears after the hero, hides where a form or the follow section is on screen
  var fl=document.getElementById("ig-float");
  if(fl){
    var hide=0;
    function upd(){fl.classList.toggle("show",window.scrollY>500&&hide===0);}
    window.addEventListener("scroll",upd,{passive:true}); upd();
    if("IntersectionObserver" in window){
      var fio=new IntersectionObserver(function(es){es.forEach(function(e){hide+=e.isIntersecting?1:-1;});hide=Math.max(0,hide);upd();});
      ["contact","join","follow"].forEach(function(id){var el=document.getElementById(id);if(el)fio.observe(el);});
    }
  }

  // tell a friend
  var sb=document.getElementById("share-btn");
  if(sb){sb.addEventListener("click",function(){
    var data={title:"Fireside Chats",text:"Fireside Chats, a Newport Beach live cover band. Rock, pop and dance-floor bangers.",url:"https://firesidechatsoc.com/"};
    if(navigator.share){navigator.share(data).catch(function(){});}
    else if(navigator.clipboard){navigator.clipboard.writeText(data.url).then(function(){sb.textContent="Link copied";setTimeout(function(){sb.textContent="Tell a friend";},2500);});}
    else{location.href="mailto:?subject="+encodeURIComponent(data.title)+"&body="+encodeURIComponent(data.text+" "+data.url);}
  });}

  // keep the MusicEvent structured data pointed at the next upcoming show
  (function(){
    var node=document.getElementById("ld-json"); if(!node) return;
    try{
      var g=JSON.parse(node.textContent), idx=-1;
      g["@graph"].forEach(function(x,i){if(x["@type"]==="MusicEvent")idx=i;});
      if(idx<0) return;
      if(!up.length){g["@graph"].splice(idx,1);}
      else{
        var n=up[0], d=parse(n.date), mm=d.getMonth(), dst=(mm>2&&mm<10)||(mm===2&&d.getDate()>=8)||(mm===10&&d.getDate()<2);
        var off=dst?"-07:00":"-08:00", iso=n.date, tm=/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i.exec(n.time||"");
        if(tm){var h=+tm[1]%12+(/pm/i.test(tm[3])?12:0);iso+="T"+("0"+h).slice(-2)+":"+(tm[2]||"00")+":00"+off;}
        var ev=g["@graph"][idx];
        ev.name="Fireside Chats live at "+n.venue+(n.title?": "+n.title:"");
        ev.startDate=iso; delete ev.endDate;
        if(n.note) ev.description=n.note+" "+(n.time||"")+" at "+n.venue+"."; else ev.description="Fireside Chats live at "+n.venue+", "+(n.address||"")+".";
        var a=(n.address||"").split(","); 
        ev.location={"@type":"Place","name":n.venue,"address":{"@type":"PostalAddress","streetAddress":a[0]||"","addressLocality":(a[1]||"").trim()||"Newport Beach","addressRegion":"CA","postalCode":((/\b\d{5}\b/.exec(n.address||"")||[""])[0]),"addressCountry":"US"}};
        if(n.poster) ev.image=["https://firesidechatsoc.com/"+n.poster,"https://firesidechatsoc.com/img/og-preview-campfire.jpg"];
        else ev.image=["https://firesidechatsoc.com/img/og-preview-campfire.jpg"];
      }
      node.textContent=JSON.stringify(g);
    }catch(e){}
  })();
})();
