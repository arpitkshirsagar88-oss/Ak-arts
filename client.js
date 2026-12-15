/* client.js: customer side. Home, order flow, tracking modal, help, courses, player. UI copy is English. */
(function(){
'use strict';
var AK=window.AK,E=AK.esc,M=AK.money,V=AK.views,A=AK.acts,I=AK.inputs,D=AK.D;
var SZ=AK.SZ={A5:'Small',A4:'Standard',A3:'Large',A2:'Poster',A1:'Grand'};
var DIM=AK.DIM={A5:'14.8 × 21 cm',A4:'21 × 29.7 cm',A3:'29.7 × 42 cm',A2:'42 × 59.4 cm',A1:'59.4 × 84.1 cm'};
var WCM={A5:14.8,A4:21,A3:29.7,A2:42,A1:59.4};
var MEDIA=['Graphite','Polychromos'];
var MLAB={Graphite:'Graphite Realism',Polychromos:'Polychromos Colour'};
AK.STATES=['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Andaman and Nicobar Islands','Chandigarh','Dadra and Nagar Haveli and Daman and Diu','Delhi','Jammu and Kashmir','Ladakh','Lakshadweep','Puducherry'];
AK.rateTab='Graphite';AK.scaleSel='A4';AK.cart=null;

/* ---------- small icon set ---------- */
var IC={
 cam:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l1.6-2h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.6"/></svg>',
 pay:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10.5h18M7 15h4"/></svg>',
 trk:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
 help:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.2c-.8.5-1.2 1-1.2 1.9M12 17v.1"/></svg>',
 lock:'<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
 chev:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>'
};
AK.IC=IC;

/* ---------- shared order helpers ---------- */
AK.total=function(o){return Math.max(0,o.price+(o.extra||0)-(o.discount||0))};
AK.paidSum=function(o){var s=0;['advance','final'].forEach(function(k){if(o.pay[k]&&o.pay[k].status==='confirmed')s+=o.pay[k].amount});return s};
AK.balance=function(o){return Math.max(0,AK.total(o)-AK.paidSum(o))};
AK.orderLabel=function(o){
  var a=o.pay.advance,f=o.pay.final;
  if(o.stage===0)return a.status==='rejected'?{t:'Advance rejected',lv:'bad'}:{t:'Verify advance',lv:'warn'};
  if(o.stage===1)return {t:'In progress',lv:'gold'};
  if(o.stage===2)return f&&f.status==='pending'?{t:'Verify final payment',lv:'warn'}:f&&f.status==='confirmed'?{t:'Ready to ship',lv:'gold'}:{t:'Awaiting final payment',lv:'gold'};
  return {t:'Delivered',lv:'good'};
};
function clientLabel(o){
  var a=o.pay.advance,f=o.pay.final;
  if(o.stage===0)return a.status==='rejected'?{t:'Payment needs attention',lv:'bad'}:{t:'Verifying advance',lv:'warn'};
  if(o.stage===1)return {t:'Sketching in progress',lv:'gold'};
  if(o.stage===2)return f&&f.status==='confirmed'?{t:'Preparing dispatch',lv:'gold'}:{t:'Final payment due',lv:'warn'};
  return {t:'Delivered',lv:'good'};
}
AK.fullAddr=function(o){return [o.address,o.city,[o.state,o.pincode].filter(Boolean).join(' – ')].filter(Boolean).join(', ')};
AK.stars=function(n){var s='';for(var i=1;i<=5;i++)s+='<span class="'+(i<=n?'on':'')+'">★</span>';return '<span class="stars" aria-label="'+n+' of 5">'+s+'</span>'};
AK.qrBox=function(){
  var c=D.cfg;
  return '<div class="qr">'+(c.qrBlob?'<img alt="UPI QR code" data-blob="'+c.qrBlob+'">':'<div class="qr-empty">UPI QR is not set yet.<small>Artist: upload it in Settings</small></div>')+
    (c.upi?'<div class="upi"><span>'+E(c.upi)+'</span><button class="btn sm ghost tap" type="button" data-act="copy" data-t="'+E(c.upi)+'">Copy UPI ID</button></div>':'')+'</div>';
};
AK.bgBars=function(sel){
  return '<div class="bgc" role="img" aria-label="Background detail by paper size">'+AK.sizes.filter(function(s){return D.cfg.bg[s]!=null}).map(function(s){
    var p=D.cfg.bg[s];return '<div class="bgr'+(s===sel?' on':'')+'"><span>'+s+'</span><div class="m"><i style="--w:'+p+'%"></i></div><b>'+p+'%</b></div>';
  }).join('')+'</div>';
};
AK.ensureClient=function(name,phone,address){
  var p=AK.p10(phone),c=D.clients.filter(function(x){return x.phone===p})[0]||{phone:p,created:AK.iso()};
  c.name=name;if(address)c.address=address;return AK.put('clients',c);
};
AK.nextOrderId=function(){
  var ch='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',id;
  do{id='AK-';for(var i=0;i<6;i++)id+=ch.charAt(Math.floor(Math.random()*ch.length))}while(D.orders.some(function(o){return o.id===id}));
  return Promise.resolve(id);
};
AK.myPhone=function(){try{return localStorage.getItem('ak-phone')||''}catch(e){return ''}};
AK.setPhone=function(p){try{localStorage.setItem('ak-phone',AK.p10(p))}catch(e){}};
AK.purchaseState=function(c){
  var p=AK.myPhone();if(!p)return null;
  var l=D.purchases.filter(function(x){return x.courseId===c.id&&AK.p10(x.phone)===p});
  return l.some(function(x){return x.status==='confirmed'})?'confirmed':l.some(function(x){return x.status==='pending'})?'pending':null;
};
AK.hasAccess=function(c){return !c.price||AK.isAdmin()||AK.purchaseState(c)==='confirmed'};
AK.pubCourses=function(){return D.courses.filter(function(c){return c.published}).sort(function(a,b){return (a.order||0)-(b.order||0)})};
AK.plVideos=function(cid,pid){return D.videos.filter(function(v){return v.courseId===cid&&v.playlistId===pid}).sort(function(a,b){return a.order-b.order})};
AK.courseVideoCount=function(c){return D.videos.filter(function(v){return v.courseId===c.id}).length};

/* ---------- notice (only when the artist has posted one) ---------- */
function noticeOn(){
  var n=D.cfg.notice;if(!n||!n.on||!(n.title||n.text))return null;
  var t=new Date().toISOString().slice(0,10);
  if(n.from&&t<n.from)return null;if(n.to&&t>n.to)return null;
  try{if(sessionStorage.getItem('ak-nd')===AK.nkey(n))return null}catch(e){}
  return n;
}
AK.nkey=function(n){return (n.type||'')+'|'+(n.title||'')+'|'+(n.text||'')};
var NICON={info:'i',slots:'◔',holiday:'☾',offer:'%'};
AK.noticeCard=function(){var n=noticeOn();return n?AK.noticeHtml(n):''};
AK.noticeHtml=function(n){
  return '<aside class="notice nt-'+E(n.type||'info')+'" role="status"><span class="nt-i" aria-hidden="true">'+(NICON[n.type]||'i')+'</span><div class="nt-b">'+(n.title?'<b>'+E(n.title)+'</b>':'')+(n.text?'<p>'+E(n.text)+'</p>':'')+'</div><button class="nt-x tap" type="button" data-act="nclose" aria-label="Dismiss">×</button></aside>';
};
A.nclose=function(){var n=D.cfg.notice;try{sessionStorage.setItem('ak-nd',AK.nkey(n))}catch(e){}var el=AK.$('.notice');if(el){el.classList.add('out');setTimeout(function(){el.remove()},220)}};

/* ---------- showcase slides ---------- */
AK.slides=function(){
  var s=D.cfg.showcase||[];
  if(s.length)return s.map(function(x){return {blob:x.blob,t:x.title||''}});
  return [{src:'work1.jpg',t:'Turban portrait'},{src:'work2.jpg',t:'Masked hero study'},{src:'work3.jpg',t:'Veiled elder portrait'}];
};
function showcase(){
  var sl=AK.slides();
  return '<div class="show" id="show" aria-roledescription="carousel" aria-label="Selected works"><div class="show-s">'+sl.map(function(x,i){
    return '<figure class="sl'+(i===0?' on':'')+'" aria-hidden="'+(i===0?'false':'true')+'"><img alt="'+E(x.t||'Artwork')+'"'+(x.src?' src="'+x.src+'"':' data-blob="'+x.blob+'"')+(i?' loading="lazy"':'')+'><figcaption><small>Selected works</small><b>'+E(x.t)+'</b></figcaption></figure>';
  }).join('')+'</div><button class="sb prev tap" type="button" data-act="showprev" aria-label="Previous artwork">'+IC.chev+'</button><button class="sb next tap" type="button" data-act="shownext" aria-label="Next artwork">'+IC.chev+'</button><div class="show-d">'+sl.map(function(x,i){return '<button type="button" class="'+(i===0?'on':'')+'" data-act="showgo" data-i="'+i+'" aria-label="Artwork '+(i+1)+'"></button>'}).join('')+'</div><div class="show-bar"></div></div>';
}
var SH={i:0,t:null,paused:false,x:null};
function showGo(n,user){
  var root=AK.$('#show');if(!root)return;
  var sl=AK.$$('.sl',root),ds=AK.$$('.show-d button',root);if(!sl.length)return;
  SH.i=(n+sl.length)%sl.length;
  sl.forEach(function(s,i){s.classList.toggle('on',i===SH.i);s.setAttribute('aria-hidden',i===SH.i?'false':'true')});
  ds.forEach(function(d,i){d.classList.toggle('on',i===SH.i)});
  var bar=AK.$('.show-bar',root);bar.innerHTML='<i></i>';
  AK.hydrate(root);
  if(user)restartShow();
}
function restartShow(){
  clearInterval(SH.t);
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  SH.t=setInterval(function(){if(!SH.paused&&!document.hidden&&AK.$('#show'))showGo(SH.i+1)},4500);
}
AK.stopShow=function(){clearInterval(SH.t);SH.t=null};
AK.initShow=function(){
  var root=AK.$('#show');if(!root)return;SH.i=0;SH.paused=false;
  AK.$('.show-bar',root).innerHTML='<i></i>';
  root.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse'){SH.paused=true;root.classList.add('paused')}});
  root.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse'){SH.paused=false;root.classList.remove('paused')}});
  root.addEventListener('pointerdown',function(e){SH.x=e.clientX});
  root.addEventListener('pointerup',function(e){if(SH.x==null)return;var dx=e.clientX-SH.x;SH.x=null;if(Math.abs(dx)>40)showGo(SH.i+(dx<0?1:-1),true)});
  restartShow();
};
A.showprev=function(){showGo(SH.i-1,true)};
A.shownext=function(){showGo(SH.i+1,true)};
A.showgo=function(el){showGo(parseInt(el.dataset.i,10),true)};

/* ---------- home ---------- */
function sizeRows(m){
  var r=D.cfg.rates[m],c=D.cfg;
  return AK.avail(m).map(function(s){
    var inCart=AK.cart&&AK.cart.medium===m&&AK.cart.size===s,w=12+WCM[s]/59.4*20;
    return '<div class="sz'+(inCart?' on':'')+'"><div class="sz-i"><i style="width:'+w.toFixed(1)+'px;height:'+(w*1.414).toFixed(1)+'px"></i></div><div class="sz-m"><b>'+s+' <span>'+SZ[s]+'</span>'+(c.best[m]===s?'<em class="best">Best seller</em>':'')+(s==='A1'?'<em class="new">New</em>':'')+'</b><small>'+DIM[s]+' · background detail '+AK.bgPct(s)+'%</small></div><div class="sz-p"><b>'+M(r[s][0])+'</b><small>Couple '+M(r[s][1])+'</small></div><button type="button" class="add tap'+(inCart?' on':'')+'" data-act="cartadd" data-m="'+m+'" data-s="'+s+'" aria-pressed="'+(inCart?'true':'false')+'">'+(inCart?'✓ Added':'ADD')+'</button></div>';
  }).join('');
}
function scaleVis(){
  var stage=['A1','A2','A3','A4'].map(function(s,i){
    return '<button type="button" class="pp pp-'+s+(s===AK.scaleSel?' on':'')+'" style="--w:'+(WCM[s]/59.4*100).toFixed(2)+'%;--d:'+(i*110)+'ms" data-act="scalepick" data-s="'+s+'" aria-label="'+s+' paper, '+DIM[s]+'"><span>'+s+'</span></button>';
  }).join('');
  return '<div class="scale"><div class="sc-h"><div class="eyebrow">Paper scale</div><h3>See the difference size makes</h3></div><div class="sc-stage">'+stage+'</div><div class="sc-cap" id="scalecap">'+scaleCap()+'</div></div>';
}
function scaleCap(){
  var s=AK.scaleSel,m=AK.rateTab,r=D.cfg.rates[m][s],ok=r&&r[0]>0;
  return '<div><b>'+s+' · '+SZ[s]+'</b><small>'+DIM[s]+' · background detail '+AK.bgPct(s)+'%</small></div><div class="sc-p">'+(ok?'<b>'+M(r[0])+'</b><small>'+MLAB[m]+'</small>':'<b>On request</b><small>'+MLAB[m]+'</small>')+'</div>';
}
A.scalepick=function(el){AK.scaleSel=el.dataset.s;AK.$$('.pp').forEach(function(p){p.classList.toggle('on',p.dataset.s===AK.scaleSel)});AK.$('#scalecap').innerHTML=scaleCap()};
function steps3(){
  var l=[[IC.cam,'Quality check','Your reference photo is checked for detail'],[IC.pay,'50% advance','Secure your slot with a UPI payment'],[IC.trk,'Live tracking','Progress updates and a final review']];
  return '<section class="sec"><div class="steps3">'+l.map(function(x,i){return '<div class="s3" style="--i:'+i+'"><span class="s3-i">'+x[0]+'</span><div><b>'+x[1]+'</b><small>'+x[2]+'</small></div></div>'}).join('')+'</div></section>';
}
function courseCard(c){
  var n=AK.courseVideoCount(c),acc=AK.hasAccess(c)&&c.price&&!AK.isAdmin(),st=AK.purchaseState(c);
  var price=!c.price?'Free':acc?'Unlocked':st==='pending'?'Verifying':M(c.price);
  return '<a class="cc tap" href="#course-'+c.id+'"><div class="cc-t"'+(c.thumb?' data-blob="'+c.thumb+'"':'')+'><span class="lvl">'+E(c.level)+'</span><span class="cc-g">'+E(c.level.charAt(0))+'</span></div><div class="cc-b"><h3>'+E(c.title)+'</h3><p>'+E(c.desc||'')+'</p><div class="cc-f"><span>'+n+' lessons</span><b class="'+(acc||!c.price?'ok':'')+'">'+price+'</b></div></div></a>';
}
AK.courseCard=courseCard;
V.home=function(){
  var c=D.cfg,pubs=AK.pubCourses(),wall=D.orders.filter(function(o){return o.review&&o.review.wall});
  var h=AK.noticeCard();
  h+='<section class="hero"><div class="hero-t"><div class="eyebrow">Commission portal</div><h1>Art that lives <em>beyond</em> time.</h1><p class="lead">Handcrafted portraits. Timeless memories. Every detail drawn with intention. Your photograph becomes a detailed graphite or colour pencil artwork, created entirely by hand.</p><div class="acts"><a class="btn dark tap" href="#order">Commission your artwork</a><a class="btn ghost tap" href="#sizes">Explore my work</a></div><a class="ig tap" target="_blank" rel="noopener" href="https://instagram.com/arpitkshirsagar_arts">@arpitkshirsagar_arts</a></div>'+showcase()+'</section>';
  h+=steps3();
  h+='<section class="sec" id="sizes"><div class="sec-h"><div><div class="eyebrow">Pricing</div><h2>Choose your size</h2></div></div><div class="seg" role="tablist">'+MEDIA.map(function(m){return '<button type="button" role="tab" class="tap'+(AK.rateTab===m?' on':'')+'" data-act="ratetab" data-m="'+m+'">'+MLAB[m]+'</button>'}).join('')+'</div><div class="szl" id="ratebody">'+sizeRows(AK.rateTab)+'</div>'+
   '<div class="price-notes"><span>Extra faces: ½ of the single price each</span><span>Add-ons: background, timelapse, express, framing</span><span>50% advance to start</span></div>'+scaleVis()+
   '<div class="card terms"><div class="lab nm">Terms</div><ul>'+c.terms.map(function(t){return '<li>'+E(t)+'</li>'}).join('')+'</ul></div></section>';
  h+='<section class="sec"><div class="sec-h"><div><div class="eyebrow">Learn</div><h2>Sketching courses</h2></div><a href="#courses" class="more">See all</a></div>'+(pubs.length?'<div class="hscroll">'+pubs.map(courseCard).join('')+'</div>':'<div class="soon"><b>Courses are on the way</b><p>Step-by-step sketching lessons from Arpit. Follow on Instagram to hear first.</p></div>')+'</section>';
  if(wall.length)h+='<section class="sec"><div class="sec-h"><div><div class="eyebrow">Testimonials</div><h2>Kind words</h2></div></div><div class="hscroll">'+wall.map(function(o){
    return '<article class="tm">'+((o.refBlob||o.result)?'<div class="tm-i">'+(o.refBlob?'<figure><img alt="Reference" data-blob="'+o.refBlob+'"><figcaption>Reference</figcaption></figure>':'')+(o.result?'<figure><img alt="Artwork" data-blob="'+o.result+'"><figcaption>Artwork</figcaption></figure>':'')+'</div>':'')+AK.stars(o.review.rating)+'<p>“'+E(o.review.text)+'”</p><b>'+E(o.name.split(' ')[0])+' '+E((o.name.split(' ')[1]||'').charAt(0))+'.</b></article>';
  }).join('')+'</div></section>';
  h+='<footer class="foot"><b>Let’s create something worth keeping.</b><div class="acts c"><a class="btn ghost sm tap" target="_blank" rel="noopener" href="'+AK.wa(c.phone,'Hi Arpit, I would like to commission a portrait.')+'">WhatsApp</a><a class="btn ghost sm tap" target="_blank" rel="noopener" href="https://instagram.com/arpitkshirsagar_arts">Instagram</a><button class="btn ghost sm tap" type="button" data-act="helpopen">Help</button></div><small>Nagpur | Mumbai · +91 '+E(c.phone)+'</small><button class="adm tap" type="button" data-act="goadmin">Artist login</button></footer>';
  return h;
};
AK.afterHome=function(){AK.initShow()};
A.ratetab=function(el){AK.rateTab=el.dataset.m;AK.$$('.seg button').forEach(function(b){b.classList.toggle('on',b.dataset.m===AK.rateTab)});AK.$('#ratebody').innerHTML=sizeRows(AK.rateTab);AK.$('#scalecap').innerHTML=scaleCap()};
A.cartadd=function(el){
  var m=el.dataset.m,s=el.dataset.s;
  AK.cart=(AK.cart&&AK.cart.medium===m&&AK.cart.size===s)?null:{medium:m,size:s};
  AK.$('#ratebody').innerHTML=sizeRows(AK.rateTab);AK.drawCart();
};
A.cartx=function(){AK.cart=null;var b=AK.$('#ratebody');if(b)b.innerHTML=sizeRows(AK.rateTab);AK.drawCart()};
A.cartgo=function(){
  var d=AK.newDraft();d.medium=AK.cart.medium;d.size=AK.cart.size;AK.draft=d;AK.cart=null;AK.drawCart();location.hash='#order';
};
AK.drawCart=function(){
  var el=AK.$('#cart');if(!el)return;
  var r=(location.hash||'#home').slice(1),show=AK.cart&&(r==='home'||r==='courses');
  if(!show){el.classList.remove('on');return}
  var p=D.cfg.rates[AK.cart.medium][AK.cart.size];
  el.innerHTML='<div class="cb"><div><b>1 portrait · '+MLAB[AK.cart.medium]+' '+AK.cart.size+'</b><small>From '+M(p[0])+' · '+DIM[AK.cart.size]+'</small></div><button class="btn gold tap" type="button" data-act="cartgo">Continue '+IC.chev+'</button><button class="cb-x tap" type="button" data-act="cartx" aria-label="Remove">×</button></div>';
  el.classList.add('on');
};
A.goadmin=function(){AK.closeSheet();location.hash='#admin'};
A.copy=function(el){AK.copy(el.dataset.t)};

/* ---------- track modal ---------- */
function trackSheet(err,val){
  var last='';try{last=localStorage.getItem('ak-last')||''}catch(e){}
  return '<div class="sh"><div><div class="eyebrow">Order tracking</div><h3 class="sh-t">Track my order</h3></div><button class="x tap" type="button" data-act="closesheet" aria-label="Close">✕</button></div><p class="muted">Enter the tracking code you received after placing your order.</p><label class="fld">Tracking code<input class="input code'+(err?' bad':'')+'" id="tk-code" data-i="tkcode" value="'+E(val||'')+'" placeholder="AK-XXXXXX" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" inputmode="text"></label><p class="err" id="tk-err"'+(err?'':' hidden')+'>'+(err||'')+'</p>'+(last?'<div class="recent"><small>Recent</small><button type="button" class="fc tap" data-act="tkuse" data-v="'+E(last)+'">'+E(last)+'</button></div>':'')+'<div class="acts end"><button class="btn ghost tap" type="button" data-act="closesheet">Cancel</button><button class="btn gold tap grow" type="button" id="tk-go" data-act="tkgo">Track order</button></div><p class="muted sm" style="margin-top:12px">Lost your code? <a class="lnk" target="_blank" rel="noopener" href="'+AK.wa(D.cfg.phone,'Hi Arpit, I need my order tracking code.')+'">Ask on WhatsApp</a></p>';
}
A.trackopen=function(){AK.sheet(trackSheet(),'small');setTimeout(function(){var i=AK.$('#tk-code');if(i)i.focus()},260)};
I.tkcode=function(el,e){
  var raw=el.value.toUpperCase(),m=raw.match(/AK-?([A-Z0-9]{6})/),v;
  if(m)v='AK-'+m[1];
  else{
    raw=raw.replace(/[^A-Z0-9]/g,'');
    if(!raw)v='';
    else if(raw==='A'||raw==='AK')v=(e&&e.inputType==='deleteContentBackward')?(raw==='AK'?'A':''):raw==='AK'?'AK-':raw;
    else{var rest=raw.indexOf('AK')===0?raw.slice(2):raw;v='AK-'+rest.slice(0,6)}
  }
  el.value=v;el.classList.remove('bad');var er=AK.$('#tk-err');if(er)er.hidden=true;
  el.classList.toggle('ok',/^AK-[A-Z0-9]{6}$/.test(v));
};
A.tkuse=function(el){var i=AK.$('#tk-code');i.value=el.dataset.v;I.tkcode(i);A.tkgo()};
A.tkgo=function(){
  var i=AK.$('#tk-code'),v=i.value.trim().toUpperCase(),er=AK.$('#tk-err');
  function bad(t){i.classList.add('bad');i.classList.remove('shake');void i.offsetWidth;i.classList.add('shake');er.textContent=t;er.hidden=false}
  if(!/^AK-[A-Z0-9]{6}$/.test(v))return bad('Codes look like AK-7K3Q9P: “AK-” followed by 6 letters or numbers.');
  var o=AK.findOrder(v);
  if(!o)return bad('We could not find that code. Check your confirmation or message us on WhatsApp.');
  try{localStorage.setItem('ak-track',JSON.stringify({id:o.id}));localStorage.setItem('ak-last',o.id)}catch(e){}
  AK.closeSheet();if(location.hash!=='#track')location.hash='#track';else AK.render(true);
};
AK.trk=function(){try{return JSON.parse(localStorage.getItem('ak-track'))}catch(e){return null}};
AK.findOrder=function(id){id=String(id||'').trim().toUpperCase();return D.orders.filter(function(o){return o.id===id})[0]};

/* ---------- help ---------- */
var FAQ=[
 ['How does ordering work?','Choose a size, upload a clear reference photo, pay the 50% advance by UPI and enter the transaction ID. Once the artist verifies it, your tracking page opens.'],
 ['How long does a portrait take?','Usually 7–14 days after the advance is confirmed. Larger sizes like A1 can need the full window.'],
 ['What makes a good reference photo?','A sharp, well-lit photo where the face is clearly visible. We check resolution, lighting and contrast when you upload.'],
 ['Is the advance refundable?','The 50% booking deposit is non-refundable because your slot is reserved for you.'],
 ['What does delivery cost?','Delivery across India is complimentary. Prices are for unframed artwork; framing can be added as an option.'],
 ['What can raise the price?','Extra faces, detailed background, timelapse video, urgent express and framing. Complex details such as heavy jewellery may cost extra, and we tell you before work starts.'],
 ['Why is the background detail different per size?','Larger papers carry richer background detail (20% on A4 up to 50% on A1). Your subject always stays sharp and dominant.']
];
A.helpopen=function(){
  var o=AK.trk(),code=o&&AK.findOrder(o.id)?o.id:'';
  AK.sheet('<div class="sh"><div><div class="eyebrow">Help</div><h3 class="sh-t">How can we help?</h3></div><button class="x tap" type="button" data-act="closesheet" aria-label="Close">✕</button></div><div class="faq">'+FAQ.map(function(q){return '<details><summary>'+E(q[0])+'</summary><p>'+E(q[1])+'</p></details>'}).join('')+'</div><div class="lab">Ask us anything</div><textarea class="input" id="hq" data-i="hq" rows="3" placeholder="Type your question"></textarea><div class="acts"><a class="btn gold tap grow" id="hq-wa" target="_blank" rel="noopener" href="'+E(AK.wa(D.cfg.phone,'Hi Arpit, I have a question'+(code?' about order '+code:'')+'.'))+'">Ask on WhatsApp</a><a class="btn ghost tap" target="_blank" rel="noopener" href="https://instagram.com/arpitkshirsagar_arts">Instagram DM</a></div><p class="muted sm">Prefer a call? +91 '+E(D.cfg.phone)+'</p>','');
  AK.helpCode=code;
};
I.hq=function(el){var a=AK.$('#hq-wa');if(a)a.href=AK.wa(D.cfg.phone,(el.value.trim()||'Hi Arpit, I have a question')+(AK.helpCode?' (order '+AK.helpCode+')':''))};
A.account=function(){
  AK.sheet('<div class="sh"><div><div class="eyebrow">Account</div><h3 class="sh-t">Your space</h3></div><button class="x tap" type="button" data-act="closesheet" aria-label="Close">✕</button></div><div class="menu"><button type="button" class="mi tap" data-act="trackopen2"><span>'+IC.trk+'</span><b>Track my order</b>'+IC.chev+'</button><a class="mi tap" href="#courses" data-act="closesheet"><span>'+IC.cam+'</span><b>My courses</b>'+IC.chev+'</a><button type="button" class="mi tap" data-act="helpopen2"><span>'+IC.help+'</span><b>Help and FAQ</b>'+IC.chev+'</button><button type="button" class="mi tap art" data-act="goadmin"><span>★</span><b>Artist login</b>'+IC.chev+'</button></div>','small');
};
A.trackopen2=function(){AK.closeSheet();setTimeout(A.trackopen,240)};
A.helpopen2=function(){AK.closeSheet();setTimeout(A.helpopen,240)};

/* ---------- order flow ---------- */
function loadDraft(){try{return JSON.parse(sessionStorage.getItem('ak-draft'))||{}}catch(e){return {}}}
AK.saveDraft=function(){
  var d=AK.draft;if(!d)return;
  var x={};['name','phone','address','city','state','pincode','notes','medium','size','persons','ad'].forEach(function(k){x[k]=d[k]});
  try{sessionStorage.setItem('ak-draft',JSON.stringify(x))}catch(e){}
};
AK.newDraft=function(){
  var s=loadDraft();
  return Object.assign({step:1,medium:'Graphite',size:'A4',persons:1,notes:'',name:'',phone:'',address:'',city:'',state:'',pincode:'',ad:{},ref:null,refUrl:'',refInfo:null,shot:null,txn:'',agree:false},s);
};
function fixSize(d){
  var av=AK.avail(d.medium);
  if(av.indexOf(d.size)<0){var b=D.cfg.best[d.medium];d.size=av.indexOf(b)>-1?b:av[0]}
}
var ADD={bg:['Detailed background','Richer environment around your subject'],time:['Timelapse video','Speed-drawn video of your portrait'],exp:['Urgent express','Priority queue, dispatched in 5–7 days'],frame:['Framing','Ready-to-hang frame']};
function impact(d,k){
  var on=Object.assign({},d.ad),off=Object.assign({},d.ad);on[k]=true;off[k]=false;
  var a=AK.quote(d.medium,d.size,d.persons,on),b=AK.quote(d.medium,d.size,d.persons,off);return a&&b?a.total-b.total:0;
}
function dyn(d){
  fixSize(d);
  return '<div class="g2"><div><div class="lab nm">Medium</div><div class="seg">'+MEDIA.map(function(m){return '<button type="button" class="tap'+(d.medium===m?' on':'')+'" data-act="dset" data-k="medium" data-v="'+m+'">'+(m==='Graphite'?'Graphite':'Polychromos')+'</button>'}).join('')+'</div></div><div><div class="lab nm">Faces</div><div class="stepper"><button type="button" class="tap" data-act="pers" data-v="-1" aria-label="Fewer faces">−</button><b>'+d.persons+'</b><button type="button" class="tap" data-act="pers" data-v="1" aria-label="More faces">+</button><span>'+(d.persons===1?'Single':d.persons===2?'Couple':d.persons+' faces')+'</span></div></div></div>'+
  '<div class="lab">Paper size</div><div class="chips">'+AK.avail(d.medium).map(function(s){return '<button class="chip-b tap'+(d.size===s?' on':'')+'" type="button" data-act="dset" data-k="size" data-v="'+s+'">'+s+'<small>'+DIM[s].replace(' cm','')+'</small></button>'}).join('')+'</div>'+
  '<div class="lab">Add-ons</div><div class="aos">'+Object.keys(ADD).map(function(k){var on=!!d.ad[k];return '<button type="button" class="ao tap'+(on?' on':'')+'" data-act="adtog" data-k="'+k+'" aria-pressed="'+on+'"><i></i><span><b>'+ADD[k][0]+'</b><small>'+ADD[k][1]+'</small></span><em>+'+M(impact(d,k))+'</em></button>'}).join('')+'</div>'+
  '<p class="muted sm" style="margin-top:8px">Larger papers carry richer background detail ('+AK.bgPct(d.size)+'% on '+d.size+'). Your subject always stays sharp and dominant.</p>';
}
function nextOf(d){return d.step===1?['Continue '+IC.chev,'to2']:d.step===2?['Proceed to payment '+IC.chev,'to3']:['Place order','place']}
function sumCard(d){
  var q=AK.quote(d.medium,d.size,d.persons,d.ad);if(!q)return '<div class="card sum-c"><b>Price on request</b></div>';
  var adv=advOf(q);
  return '<div class="card sum-c"><div class="lab nm">Bill details</div><div class="bill">'+q.lines.map(function(l){return '<div class="ln"><span>'+E(l[0])+'</span><b>'+M(l[1])+'</b></div>'}).join('')+'<div class="ln tot"><span>Total amount</span><b>'+M(q.total)+'</b></div><div class="ln hl"><span>'+D.cfg.advancePct+'% advance due now</span><b>'+M(adv)+'</b></div><div class="ln"><span>Balance on completion</span><b>'+M(q.total-adv)+'</b></div></div><button class="btn gold block tap sum-btn" type="button" data-act="'+nextOf(d)[1]+'">'+nextOf(d)[0]+'</button></div>';
}
function advOf(q){return Math.round(q.total*D.cfg.advancePct/100)}
function bar(d){var label=nextOf(d)[0],act=nextOf(d)[1];
  var q=AK.quote(d.medium,d.size,d.persons,d.ad);
  return '<div class="stickybar" id="o-bar"><div><small>Total · pay '+D.cfg.advancePct+'% now</small><b>'+(q?M(q.total)+' · '+M(advOf(q)):'On request')+'</b></div><button class="btn gold tap" type="button" id="o-next" data-act="'+act+'">'+label+'</button></div>';
}
function stateOpts(v){return '<option value="">Select state</option>'+AK.STATES.map(function(s){return '<option'+(s===v?' selected':'')+'>'+s+'</option>'}).join('')}
function step1(d){
  return '<div class="wg"><div class="wg-l"><div class="card"><div class="lab nm">Your details</div><div class="form2"><label>Full name<input class="input" data-d="name" type="text" value="'+E(d.name)+'" autocomplete="name"></label><label>WhatsApp number<input class="input" data-d="phone" type="tel" inputmode="numeric" value="'+E(d.phone)+'" placeholder="10-digit number" autocomplete="tel"></label><label class="s2">Delivery address<textarea class="input" data-d="address" rows="2" placeholder="Full address, street and landmark" autocomplete="street-address">'+E(d.address)+'</textarea></label><label>City<input class="input" data-d="city" type="text" value="'+E(d.city)+'" autocomplete="address-level2"></label><label>Pincode<input class="input" data-d="pincode" type="text" inputmode="numeric" value="'+E(d.pincode)+'" placeholder="6 digits" autocomplete="postal-code"></label><label class="s2">State<select class="input" data-d="state" autocomplete="address-level1">'+stateOpts(d.state)+'</select></label></div></div>'+
   '<div class="card" id="o-dyn">'+dyn(d)+'</div><div class="card"><label class="fld">Notes (optional)<textarea class="input" data-d="notes" rows="2" placeholder="Anything we should know? Jewellery, background, occasion…">'+E(d.notes)+'</textarea></label></div></div><div class="wg-r" id="o-sum">'+sumCard(d)+'</div></div>'+bar(d);
}
function photoBlock(d){
  if(d.ref)return '<div class="prev"><img src="'+d.refUrl+'" alt="Reference preview"><div><div class="chips">'+AK.checks(d.refInfo).map(function(c){return '<span class="chip '+c.lv+'" title="'+E(c.k)+'">'+E(c.k)+': '+E(c.t)+'</span>'}).join('')+'</div><label class="btn ghost sm tap file-l">Change photo<input type="file" accept="image/*" data-i="ref" hidden></label></div></div>';
  return '<label class="drop tap"><input type="file" accept="image/*" data-i="ref" hidden><span class="drop-i">'+IC.cam+'</span><b>Upload your reference photo</b><small>Sharp, well-lit and high resolution works best</small></label>';
}
function step2(d){
  var c=D.cfg;
  return '<div class="wg"><div class="wg-l"><div class="card"><div class="lab nm">Reference photo</div><div id="o-photo">'+photoBlock(d)+'</div></div><div class="card terms"><div class="lab nm">Before you continue</div><ul>'+c.terms.map(function(t){return '<li>'+E(t)+'</li>'}).join('')+'</ul><label class="ck"><input type="checkbox" data-d="agree"'+(d.agree?' checked':'')+'><span>I have read the terms. The advance is non-refundable.</span></label></div></div><div class="wg-r">'+sumCard(d)+'<div class="card dl"><div class="lab nm">Delivering to</div><p>'+E(d.name)+'<br>'+E(AK.fullAddr(d))+'</p></div></div></div>'+bar(d);
}
function step3(d){
  var q=AK.quote(d.medium,d.size,d.persons,d.ad),rp=D.cfg.razorpay||{};
  return '<div class="wg"><div class="wg-l"><div class="card pay"><div class="lab nm">Payment options</div><div class="amt">'+M(advOf(q))+'</div><p class="muted sm">Pay the advance securely with Razorpay, or use the UPI / QR fallback below. Your Order ID is generated when you place the order.</p>'+
    (rp.keyId&&rp.createOrderUrl&&rp.verifyPaymentUrl?'<button class="btn gold block tap" type="button" data-act="razorpay">Pay securely with Razorpay</button>':'<div class="notice"><span>Razorpay is not configured yet. UPI fallback is available.</span></div>')+
    '<div class="lab">UPI / QR fallback</div>'+AK.qrBox()+'<label class="fld">UPI UTR / transaction ID<input class="input" data-d="txn" type="text" value="'+E(d.txn)+'" placeholder="Enter after UPI payment" autocomplete="off"></label><label class="fld">Payment screenshot (optional)<input class="input" data-i="shot" type="file" accept="image/*"></label><button class="btn gold block tap" type="button" data-act="place">Place order with UPI</button></div></div><div class="wg-r">'+sumCard(d)+'</div></div>';
}

V.order=function(){
  var d=AK.draft||(AK.draft=AK.newDraft());
  var st=['Details','Photo','Payment'];
  return '<section class="wiz"><div class="wiz-h"><button class="back tap" type="button" data-act="'+(d.step===1?'tohome':'to'+(d.step-1))+'" aria-label="Back">‹</button><div><div class="eyebrow">Commission details</div><h2>Let’s make it <em>personal</em></h2></div></div><div class="steps">'+st.map(function(s,i){return '<div class="stp'+(d.step===i+1?' on':d.step>i+1?' done':'')+'"><i>'+(d.step>i+1?'✓':i+1)+'</i><span>'+s+'</span></div>'}).join('')+'</div>'+(d.step===1?step1(d):d.step===2?step2(d):step3(d))+'</section>';
};
function go(step){AK.draft.step=step;AK.render(true);window.scrollTo(0,0)}
function refresh(){var d=AK.draft;AK.$('#o-dyn').innerHTML=dyn(d);AK.$('#o-sum').innerHTML=sumCard(d);var b=AK.$('#o-bar');if(b)b.outerHTML=bar(d);AK.saveDraft()}
A.tohome=function(){location.hash='#home'};
A.dset=function(el){var d=AK.draft;d[el.dataset.k]=el.dataset.v;fixSize(d);refresh()};
A.pers=function(el){var d=AK.draft;d.persons=Math.max(1,Math.min(6,d.persons+parseInt(el.dataset.v,10)));refresh()};
A.adtog=function(el){var d=AK.draft,k=el.dataset.k;d.ad[k]=!d.ad[k];refresh()};
A.to1=function(){go(1)};
A.to2=function(){
  var d=AK.draft;
  if(!d.name.trim())return AK.toast('Please enter your name');
  if(AK.p10(d.phone).length<10)return AK.toast('Enter a 10-digit WhatsApp number');
  if(!d.address.trim())return AK.toast('Enter your delivery address');
  if(!d.city.trim())return AK.toast('Enter your city');
  if(!d.state)return AK.toast('Select your state');
  if(!/^[1-9][0-9]{5}$/.test(d.pincode.trim()))return AK.toast('Enter a valid 6-digit pincode');
  if(!AK.quote(d.medium,d.size,d.persons,d.ad))return AK.toast('This size is on request. Please message us');
  go(2);
};
A.to3=function(){
  var d=AK.draft;
  if(!d.ref)return AK.toast('Upload your reference photo first');
  if(!d.agree)return AK.toast('Please accept the terms');
  go(3);
};
I.ref=function(el){
  var f=el.files[0];if(!f)return;var d=AK.draft;
  if(d.refUrl)URL.revokeObjectURL(d.refUrl);
  d.ref=f;d.refUrl=URL.createObjectURL(f);d.refInfo=null;AK.$('#o-photo').innerHTML=photoBlock(d);
  AK.analyze(f).then(function(a){d.refInfo=a;AK.$('#o-photo').innerHTML=photoBlock(d)}).catch(function(){d.ref=null;d.refUrl='';AK.$('#o-photo').innerHTML=photoBlock(d);AK.toast('That photo could not be opened. Try another one')});
};
I.shot=function(el){AK.draft.shot=el.files[0]||null};

function createOrderRecord(d,paymentMode){
  var q=AK.quote(d.medium,d.size,d.persons,d.ad),id,refId;
  return AK.nextOrderId().then(function(x){id=x;return AK.putBlob(d.ref,'reference')}).then(function(b){refId=b;return d.shot?AK.scale(d.shot,1400).then(function(s){return AK.putBlob(s,'payshot')}):null}).then(function(shotId){
    var o={id:id,created:AK.iso(),name:d.name.trim(),phone:AK.p10(d.phone),address:d.address.trim(),city:d.city.trim(),state:d.state,pincode:d.pincode.trim(),medium:d.medium,size:d.size,persons:d.persons,addons:d.ad,notes:d.notes.trim(),refBlob:refId,refInfo:d.refInfo,bgPct:AK.bgPct(d.size),price:q.total,extra:0,discount:0,stage:0,status:'Pending Payment',paymentMode:paymentMode,pay:{advance:{amount:advOf(q),txn:d.txn.trim(),status:'pending',date:AK.iso(),shot:shotId},final:null},wip:[],result:null,courier:'',review:null};
    return AK.put('orders',o).then(function(){return AK.ensureClient(o.name,o.phone,AK.fullAddr(o))}).then(function(){return o});
  });
}
function finishOrder(o){try{localStorage.setItem('ak-track',JSON.stringify({id:o.id}));localStorage.setItem('ak-last',o.id);sessionStorage.removeItem('ak-draft')}catch(e){}if(AK.draft&&AK.draft.refUrl)URL.revokeObjectURL(AK.draft.refUrl);AK.draft=null;AK.lastOrder=o.id;location.hash='#order-done';}
A.razorpay=function(el){
  var d=AK.draft,rp=D.cfg.razorpay||{};if(!rp.keyId||!rp.createOrderUrl||!rp.verifyPaymentUrl)return AK.toast('Razorpay setup is incomplete');
  if(!window.Razorpay)return AK.toast('Razorpay checkout script unavailable. Check your connection.');
  el.disabled=true;el.textContent='Preparing secure payment…';
  createOrderRecord(d,'razorpay').then(function(o){
    return fetch(rp.createOrderUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({orderId:o.id,amount:o.pay.advance.amount,currency:'INR',receipt:o.id})}).then(function(r){if(!r.ok)throw new Error('Could not create payment order');return r.json()}).then(function(data){
      if(!data.id)throw new Error('Payment server did not return a Razorpay order ID');
      var checkout=new Razorpay({key:rp.keyId,amount:data.amount||o.pay.advance.amount*100,currency:data.currency||'INR',name:'AK Artworks',description:'Advance for '+o.id,order_id:data.id,prefill:{name:o.name,contact:o.phone},notes:{artworkOrderId:o.id},handler:function(resp){
        fetch(rp.verifyPaymentUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({orderId:o.id,razorpay_order_id:resp.razorpay_order_id,razorpay_payment_id:resp.razorpay_payment_id,razorpay_signature:resp.razorpay_signature})}).then(function(r){if(!r.ok)throw new Error('Payment verification failed');return r.json()}).then(function(v){if(!v.verified)throw new Error('Payment could not be verified');o.pay.advance.status='confirmed';o.pay.advance.txn=resp.razorpay_payment_id;o.stage=1;o.status='Paid Advance';o.paymentVerifiedAt=AK.iso();return AK.put('orders',o)}).then(function(){finishOrder(o)}).catch(function(){AK.toast('Payment received? Verification is pending. Contact the artist with Order ID '+o.id);finishOrder(o)});
      },modal:{ondismiss:function(){AK.toast('Payment not completed. Your order is saved as Pending Payment.');finishOrder(o)}}});checkout.open();
    });
  }).catch(function(e){el.disabled=false;el.textContent='Pay securely with Razorpay';AK.toast(e.message||'Unable to start Razorpay checkout')});
};
A.place=function(el){
  var d=AK.draft;if(String(d.txn).trim().length<6)return AK.toast('Enter the UPI UTR / transaction ID');
  el.disabled=true;el.textContent='Placing order…';
  createOrderRecord(d,'upi').then(function(o){o.status='Pending Payment';return AK.put('orders',o).then(function(){return o})}).then(finishOrder).catch(function(){el.disabled=false;el.textContent='Place order with UPI';AK.toast('Could not save the order. Please try again')});
};
V['order-done']=function(){
  var o=D.orders.filter(function(x){return x.id===AK.lastOrder})[0];
  if(!o)return '<section class="empty-s"><h2>Start a new order</h2><a class="btn gold" href="#order">Commission a portrait</a></section>';
  return '<section class="done"><div class="tick">✓</div><h2>Order received</h2><p class="muted">Your tracking code</p><div class="oid">'+E(o.id)+'</div><div class="acts c"><button class="btn ghost sm tap" type="button" data-act="copy" data-t="'+E(o.id)+'">Copy code</button></div>'+
   '<p class="muted">Keep this code safe. Once your advance is verified, your portrait goes into the queue and you can follow every step with it.</p><div class="acts c"><a class="btn gold tap" href="#track">Open tracking</a><a class="btn ghost tap" target="_blank" rel="noopener" href="'+AK.wa(D.cfg.phone,'Hi Arpit, I placed order '+o.id+' ('+o.medium+' '+o.size+').')+'">Message on WhatsApp</a></div></section>';
};

/* ---------- tracking ---------- */
function eta(o){
  var m=String(D.cfg.timeline).match(/(\d+)\D+(\d+)/),a=m?+m[1]:7,b=m?+m[2]:14,t=new Date(o.pay.advance.date||o.created);
  var x=new Date(t.getTime()+a*864e5),y=new Date(t.getTime()+b*864e5);
  function f(d){return d.toLocaleDateString('en-IN',{day:'numeric',month:'short'})}
  return f(x)+' – '+f(y);
}
function tlItem(t,d,s){return '<li class="'+s+'"><i></i><div><b>'+E(t)+'</b><small>'+E(d)+'</small></div></li>'}
V.track=function(){
  var t=AK.trk(),o=t&&AK.findOrder(t.id);
  if(!o)return '<section class="empty-s"><div class="eyebrow">Tracking</div><h2>Where is my portrait?</h2><p class="muted">Enter your tracking code to see live progress.</p><button class="btn gold tap" type="button" data-act="trackopen">Track my order</button></section>';
  var a=o.pay.advance,f=o.pay.final,st=o.stage,lb=clientLabel(o);
  var tl=tlItem('Order received',AK.fdate(o.created),'done')+
    tlItem('Advance payment',a.status==='confirmed'?'Verified':a.status==='rejected'?'Could not verify. Please message us on WhatsApp':'Being verified',a.status==='confirmed'?'done':a.status==='rejected'?'bad':'now')+
    tlItem('Sketching in progress',o.wip.length?o.wip.length+' of 2 updates shared':'Updates appear here',st>=2?'done':st===1?'now':'wait')+
    tlItem('Final preview and balance',st<2?'When the artwork is ready':f&&f.status==='confirmed'?'Received':f&&f.status==='pending'?'Being verified':'Balance payment due',st>=3||(f&&f.status==='confirmed')?'done':st===2?'now':'wait')+
    tlItem('Dispatched',st===3?(o.courier||'On its way'):'Complimentary pan-India delivery',st===3?'done':'wait');
  var h=AK.noticeCard()+'<section class="wiz"><div class="trk-h"><div><div class="eyebrow">Order '+E(o.id)+'</div><h2>'+E(o.name)+'</h2></div><span class="chip '+lb.lv+'">'+E(lb.t)+'</span></div>'+
   '<div class="card eta"><div><small>Estimated delivery</small><b>'+(st>=3?'Delivered':a.status==='confirmed'?eta(o):'After advance is verified')+'</b></div><div><small>Window</small><b>'+E(D.cfg.timeline)+'</b></div></div>'+
   '<div class="card sum">'+(o.refBlob?'<img class="ref" alt="Reference" data-blob="'+o.refBlob+'">':'')+'<div><b>'+MLAB[o.medium]+' · '+o.size+'</b><div class="muted sm">'+(o.persons===1?'Single':o.persons===2?'Couple':o.persons+' faces')+' · background detail '+(o.bgPct!=null?o.bgPct:AK.bgPct(o.size))+'%</div><div class="muted sm">Delivering to '+E(AK.fullAddr(o))+'</div></div></div>'+
   '<div class="card"><ol class="tl">'+tl+'</ol></div>';
  if(o.wip.length){var w=o.wip.slice().reverse();h+='<div class="card"><div class="lab nm">Work in progress</div>'+w.map(function(u,i){return '<div class="wip'+(i?' old':'')+'">'+(u.blob?'<img alt="Work in progress '+u.n+'" data-blob="'+u.blob+'">':'')+'<div><b>Update '+u.n+' of 2</b><small>'+AK.fdate(u.date)+'</small><p>'+E(u.note||'')+'</p></div></div>'}).join('')+'</div>'}
  if(st>=2&&o.result)h+='<div class="card"><div class="lab nm">Your artwork</div><img class="res" alt="Final artwork" data-blob="'+o.result+'"></div>';
  if(st===2&&(!f||f.status==='rejected'))h+='<div class="card pay"><div class="lab nm">Final payment</div><div class="amt">'+M(AK.balance(o))+'</div>'+(f&&f.status==='rejected'?'<p class="err">The last payment could not be verified. Please resend with the correct UTR.</p>':'<p class="muted sm">Your artwork is ready. Pay the balance by UPI and it ships right after.</p>')+AK.qrBox()+'<div class="form" style="margin-top:12px"><label>UTR / transaction ID<input class="input" id="t-txn" placeholder="12-digit UTR" autocomplete="off"></label></div><button class="btn gold block tap" type="button" data-act="payfinal" data-id="'+o.id+'" style="margin-top:12px">I have paid</button></div>';
  if(st>=2){
    h+='<div class="card"><div class="lab nm">Your review</div>';
    if(o.review)h+=AK.stars(o.review.rating)+'<p>“'+E(o.review.text)+'”</p><p class="muted sm">Thank you!</p>';
    else{var r=AK.rate||5;h+='<div class="rate" id="rate">'+[1,2,3,4,5].map(function(i){return '<button type="button" class="tap'+(i<=r?' on':'')+'" data-act="rate" data-v="'+i+'" aria-label="'+i+' star">★</button>'}).join('')+'</div><textarea class="input" id="t-rev" rows="3" placeholder="How does your portrait feel?"></textarea><button class="btn gold block tap" type="button" data-act="sendrev" data-id="'+o.id+'" style="margin-top:10px">Send review</button>'}
    h+='</div>';
  }
  h+='<div class="card"><div class="lab nm">Bill</div><div class="bill"><div class="ln"><span>Portrait</span><b>'+M(o.price)+'</b></div>'+(o.extra?'<div class="ln"><span>Extra (complex details)</span><b>'+M(o.extra)+'</b></div>':'')+(o.discount?'<div class="ln"><span>Discount</span><b>− '+M(o.discount)+'</b></div>':'')+'<div class="ln tot"><span>Total</span><b>'+M(AK.total(o))+'</b></div><div class="ln"><span>Paid</span><b>'+M(AK.paidSum(o))+'</b></div><div class="ln hl"><span>Balance</span><b>'+M(AK.balance(o))+'</b></div></div></div>'+
   '<div class="acts c"><a class="btn ghost sm tap" target="_blank" rel="noopener" href="'+AK.wa(D.cfg.phone,'Hi Arpit, about order '+o.id+'.')+'">Message Arpit</a><button class="btn ghost sm tap" type="button" data-act="trackclear">Track another order</button></div></section>';
  return h;
};
A.trackclear=function(){try{localStorage.removeItem('ak-track')}catch(e){}A.trackopen()};
A.rate=function(el){AK.rate=parseInt(el.dataset.v,10);AK.$$('#rate button').forEach(function(b){b.classList.toggle('on',parseInt(b.dataset.v,10)<=AK.rate)})};
A.sendrev=function(el){
  var o=D.orders.filter(function(x){return x.id===el.dataset.id})[0],txt=AK.$('#t-rev').value.trim();
  if(!txt)return AK.toast('Please write a line or two');
  o.review={rating:AK.rate||5,text:txt,date:AK.iso(),wall:false};AK.rate=0;AK.put('orders',o).then(function(){AK.toast('Thank you for your review')});
};
A.payfinal=function(el){
  var o=D.orders.filter(function(x){return x.id===el.dataset.id})[0],tx=AK.$('#t-txn').value.trim();
  if(tx.length<6)return AK.toast('Enter the UTR / transaction ID');
  o.pay.final={amount:AK.balance(o),txn:tx,status:'pending',date:AK.iso()};
  AK.put('orders',o).then(function(){AK.toast('Sent for verification')});
};

/* ---------- courses ---------- */
function phoneBox(){
  var p=AK.myPhone();
  return '<div class="card inl-card"><div class="lab nm">Already purchased?</div><div class="inl"><input class="input" id="c-phone" type="tel" placeholder="Phone number used to buy" value="'+E(p)+'" autocomplete="tel"><button class="btn ghost tap" type="button" data-act="unlock">Unlock</button></div></div>';
}
V.courses=function(){
  var l=AK.pubCourses();
  return '<section class="wiz"><div class="eyebrow">Learn with Arpit</div><h2>Sketching courses</h2><p class="muted">From first strokes to hyper-realism. Step-by-step video lessons you can watch at your own pace.</p>'+phoneBox()+(l.length?'<div class="cgrid">'+l.map(courseCard).join('')+'</div>':'<div class="soon"><b>Courses are on the way</b><p>Nothing is published yet. Check back soon.</p></div>')+'</section>';
};
A.unlock=function(){
  var p=AK.$('#c-phone').value;if(AK.p10(p).length<10)return AK.toast('Enter a 10-digit number');
  AK.setPhone(p);
  var has=D.purchases.some(function(x){return AK.p10(x.phone)===AK.p10(p)&&x.status==='confirmed'});
  AK.toast(has?'Your courses are unlocked':'No confirmed purchase found for this number');AK.render(false);
};
V.course=function(id){
  var c=D.courses.filter(function(x){return x.id===id})[0];
  if(!c||(!c.published&&!AK.isAdmin()))return '<section class="empty-s"><h2>Course not found</h2><p class="muted">This course is not available right now.</p><a class="btn gold" href="#courses">All courses</a></section>';
  var acc=AK.hasAccess(c),st=AK.purchaseState(c),n=AK.courseVideoCount(c);
  var cta=!c.price?'<span class="chip good">Free course</span>':AK.isAdmin()&&!c.published?'<span class="chip warn">Draft preview</span>':st==='confirmed'?'<span class="chip good">Enrolled</span>':st==='pending'?'<span class="chip warn">Payment being verified</span>':'<button class="btn gold tap" type="button" data-act="enroll" data-c="'+c.id+'">Unlock · '+M(c.price)+'</button>';
  var h='<section class="wiz"><a class="back2 tap" href="#courses">‹ Courses</a><div class="c-hero"'+(c.thumb?' data-blob="'+c.thumb+'"':'')+'><span class="lvl">'+E(c.level)+'</span></div><div class="sec-h"><h2>'+E(c.title)+'</h2></div><p class="muted">'+E(c.desc||'')+'</p><div class="c-meta"><span>'+n+' lessons</span><span>'+(c.playlists||[]).length+' playlist'+((c.playlists||[]).length===1?'':'s')+'</span>'+cta+'</div>';
  if(c.price&&!acc)h+=phoneBox();
  (c.playlists||[]).forEach(function(pl){
    var vs=AK.plVideos(c.id,pl.id);
    h+='<div class="pl"><div class="pl-h"><h3>'+E(pl.title)+'</h3><span>'+vs.length+' lessons</span></div><div class="vlist">'+(vs.length?vs.map(function(v,i){
      var open=acc||v.free,has=v.media||v.url;
      return '<button type="button" class="vr tap" data-act="play" data-v="'+v.id+'"><span class="no">'+(i+1)+'</span><span class="vt"'+(v.thumb?' data-blob="'+v.thumb+'"':'')+'>'+(open&&has?'<i class="pl-i">▶</i>':'<i class="lk">'+IC.lock+'</i>')+'</span><span class="vn">'+E(v.title)+'<small>'+(!has?'Coming soon':v.free&&!acc?'Free preview':open?'Watch':'Locked')+'</small></span></button>';
    }).join(''):'<div class="empty sm">Lessons are coming soon.</div>')+'</div></div>';
  });
  return h+'</section>';
};
A.enroll=function(el){AK.enrollSheet(el.dataset.c)};
AK.enrollSheet=function(cid){
  var c=D.courses.filter(function(x){return x.id===cid})[0];if(!c)return;
  var tr=AK.trk(),o=tr&&AK.findOrder(tr.id),ph=AK.myPhone()||(o&&o.phone)||'';
  AK.sheet('<div class="sh"><h3 class="sh-t">'+E(c.title)+'</h3><button class="x tap" type="button" data-act="closesheet" aria-label="Close">✕</button></div><div class="pay"><div class="amt">'+M(c.price)+'</div>'+AK.qrBox()+'</div><div class="form"><label>Name<input class="input" id="e-name" autocomplete="name"></label><label>WhatsApp number<input class="input" id="e-ph" type="tel" value="'+E(ph)+'" autocomplete="tel"></label><label>UTR / transaction ID<input class="input" id="e-tx" autocomplete="off" placeholder="After you pay"></label></div><button class="btn gold block tap" type="button" data-act="enrollgo" data-c="'+c.id+'" style="margin-top:12px">I have paid</button><p class="muted sm">Arpit verifies the payment, then the course unlocks for this number.</p>');
};
A.enrollgo=function(el){
  var c=D.courses.filter(function(x){return x.id===el.dataset.c})[0],name=AK.$('#e-name').value.trim(),ph=AK.$('#e-ph').value,tx=AK.$('#e-tx').value.trim();
  if(!name)return AK.toast('Enter your name');
  if(AK.p10(ph).length<10)return AK.toast('Enter a 10-digit number');
  if(tx.length<6)return AK.toast('Enter the UTR / transaction ID');
  AK.setPhone(ph);
  AK.put('purchases',{id:'pu'+AK.uid(),courseId:c.id,name:name,phone:AK.p10(ph),amount:c.price,txn:tx,status:'pending',date:AK.iso()})
    .then(function(){return AK.ensureClient(name,ph)}).then(function(){AK.closeSheet();AK.toast('Sent for verification')});
};
A.closesheet=function(){AK.closeSheet()};
A.play=function(el){if(el.dataset.v)AK.openPlayer(el.dataset.v)};
AK.openPlayer=function(vid){
  var v=D.videos.filter(function(x){return x.id===vid})[0];if(!v)return;
  var c=D.courses.filter(function(x){return x.id===v.courseId})[0];
  if(!(AK.hasAccess(c)||v.free)){AK.toast('Unlock the course to watch this lesson');return AK.enrollSheet(c.id)}
  var list=AK.plVideos(c.id,v.playlistId),i=list.indexOf(v),prev=list[i-1],next=list[i+1];
  var media=v.media?'<video class="vid" controls playsinline preload="metadata" data-blob="'+v.media+'"></video><p class="err" id="vmsg" hidden>This video could not be played. MP4 (H.264) works best.</p>':
    v.url?'<div class="linkv"><p class="muted">This lesson is hosted outside the app.</p><a class="btn gold" target="_blank" rel="noopener" href="'+E(v.url)+'">Open video</a></div>':'<div class="linkv"><p class="muted">This lesson has not been uploaded yet. It is coming soon.</p></div>';
  AK.sheet('<div class="sh"><div><div class="eyebrow">'+E(c.title)+'</div><h3 class="sh-t">'+(i+1)+'. '+E(v.title)+'</h3></div><button class="x tap" type="button" data-act="closesheet" aria-label="Close">✕</button></div>'+media+
    '<div class="acts"><button class="btn ghost tap grow" type="button" data-act="play" data-v="'+(prev?prev.id:'')+'"'+(prev?'':' disabled')+'>‹ Previous</button><button class="btn gold tap grow" type="button" data-act="play" data-v="'+(next?next.id:'')+'"'+(next?'':' disabled')+'>Next ›</button></div>','wide');
  AK.curVid=v.id;
};
document.addEventListener('ended',function(e){
  if(!(e.target.matches&&e.target.matches('video.vid')))return;
  var v=D.videos.filter(function(x){return x.id===AK.curVid})[0];if(!v)return;
  var c=D.courses.filter(function(x){return x.id===v.courseId})[0],list=AK.plVideos(c.id,v.playlistId),n=list[list.indexOf(v)+1];
  if(n&&(AK.hasAccess(c)||n.free))AK.openPlayer(n.id);
},true);
document.addEventListener('error',function(e){if(e.target.matches&&e.target.matches('video.vid')){var m=AK.$('#vmsg');if(m)m.hidden=false}},true);
})();
