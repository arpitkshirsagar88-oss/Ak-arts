/* main.js: boot, default config + example data, router, app shell (header, tabs), delegated events. */
(function(){
'use strict';
var AK=window.AK,D=AK.D,V=AK.views,A=AK.acts,E=AK.esc;
var CAP=['Tools and paper setup','Holding the pencil and control','Hatching basics','Cross-hatching and blending','Value scale and shading','Basic shapes in 3D','Light, shadow and form','Sphere and cube study','Proportions and measuring','Drawing the eyes','Nose and lips','Ears and hair','Putting the face together','Skin texture and soft shading','Your first portrait, part 1','Finishing and fixing mistakes'];

/* ---------- theme (light / dark / system) ---------- */
AK.applyTheme=function(){
  var t=(D.cfg&&D.cfg.theme)||'system',eff=t;
  if(t==='system')eff=(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light';
  document.documentElement.setAttribute('data-theme',eff);
  try{localStorage.setItem('ak-theme',t)}catch(e){}
};
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',function(){if(!D.cfg||D.cfg.theme==='system')AK.applyTheme()})}catch(e){}

/* ---------- defaults and seed ---------- */
function defaults(){
  return {seeded:true,phone:'8485816402',artistEmail:'arpitkshirsagar88@gmail.com',upi:'8485816402@ybl',qrBlob:null,pinHash:null,advancePct:50,timeline:'7–14 days',theme:'system',razorpay:{keyId:'',createOrderUrl:'',verifyPaymentUrl:''},supabase:{url:'',anonKey:''},
    notice:{on:false,type:'info',title:'',text:'',from:'',to:''},showcase:[],
    addons:{time:20,exp:30,frame:600},
    rates:{Graphite:{A5:[1599,2400],A4:[2850,4650],A3:[5550,8100],A2:[10500,15000],A1:[19900,29850]},Polychromos:{A5:[0,0],A4:[3750,5550],A3:[6999,11400],A2:[13200,21300],A1:[24900,37350]}},
    bg:{A5:15,A4:20,A3:30,A2:40,A1:50},best:{Graphite:'A4',Polychromos:'A4'},
    terms:['50% non-refundable deposit to start your order','Timeline: 7–14 days','Complimentary pan-India delivery','Prices are for unframed artwork. Complex details (for example heavy jewellery) may cost extra']};
}
function fill(c){
  var d=defaults();Object.keys(d).forEach(function(k){if(c[k]==null)c[k]=d[k]});
  ['Graphite','Polychromos'].forEach(function(m){AK.sizes.forEach(function(s){if(!c.rates[m][s])c.rates[m][s]=d.rates[m][s]})});
  c.rates.Graphite.A1=c.rates.Graphite.A1||d.rates.Graphite.A1; c.rates.Polychromos.A1=c.rates.Polychromos.A1||d.rates.Polychromos.A1;
  if(c.rates.Graphite.A1[0]===14850)c.rates.Graphite.A1[0]=19900; if(c.rates.Polychromos.A1[0]===18668)c.rates.Polychromos.A1[0]=24900;
  if(!c.artistEmail)c.artistEmail='arpitkshirsagar88@gmail.com'; if(!c.razorpay)c.razorpay={keyId:'',createOrderUrl:'',verifyPaymentUrl:''}; if(!c.supabase)c.supabase={url:'',anonKey:''};
  AK.sizes.forEach(function(s){if(c.bg[s]==null)c.bg[s]=d.bg[s]});
  return c;
}
function ago(d,h){return new Date(Date.now()-d*864e5-(h||0)*36e5).toISOString()}
function seed(){
  /* Fresh installs start clean: no fictional customers, orders, payments or courses. */
  return AK.dbPut('settings',{key:'cfg',value:D.cfg}).then(AK.load);
}

/* ---------- router ---------- */
function route(){
  var h=(location.hash||'#home').slice(1)||'home',m;
  if(h==='admin')return {name:AK.isAdmin()?'admin-orders':'admin',redirect:AK.isAdmin()};
  if((m=h.match(/^admin-course-(.+)$/)))return {name:'admin-course',arg:m[1],admin:true};
  if((m=h.match(/^course-(.+)$/)))return {name:'course',arg:m[1]};
  var admin=/^admin-/.test(h);
  return {name:V[h]?h:'home',admin:admin};
}
function need(){return D.orders.filter(function(o){return o.stage===0&&o.pay.advance.status==='pending'||o.stage===2&&o.pay.final&&o.pay.final.status==='pending'}).length+D.purchases.filter(function(p){return p.status==='pending'}).length}

/* ---------- shell ---------- */
function logo(){return '<svg class="logo" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="11" fill="currentColor"/><text x="20" y="26" text-anchor="middle" font-family="DM Serif Display,serif" font-size="19" fill="var(--bg)">AK</text></svg>'}
function tabItem(href,act,icon,label,on,cls,badge){
  var tag=href?'a':'button',attr=href?' href="'+href+'"':' type="button" data-act="'+act+'"';
  return '<'+tag+' class="tb tap'+(on?' on':'')+(cls?' '+cls:'')+'"'+attr+(on?' aria-current="page"':'')+'><span class="tb-i">'+icon+(badge?'<em class="bdg">'+badge+'</em>':'')+'</span><span class="tb-l">'+label+'</span></'+tag+'>';
}
var IC2={
 home:'<svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/></svg>',
 book:'<svg viewBox="0 0 24 24"><path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10"/></svg>',
 plus:'<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
 user:'<svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="3.6"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>',
 list:'<svg viewBox="0 0 24 24"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>',
 rupee:'<svg viewBox="0 0 24 24"><path d="M7 5h10M7 9h10M7 5c5 0 7 2 7 4s-2 4-7 4l7 6"/></svg>',
 users:'<svg viewBox="0 0 24 24"><circle cx="9" cy="9" r="3.2"/><path d="M3 19a6 6 0 0 1 12 0M16 6.5a3 3 0 0 1 0 5.8M18 19a5 5 0 0 0-2.5-4.3"/></svg>',
 gear:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"/></svg>'
};
function shell(r){
  var adm=AK.isAdmin()&&/^admin/.test(r.name)&&r.name!=='admin',n=r.name,tb='',hd='';
  document.body.dataset.shell=adm?'admin':'client';
  if(adm){
    var nd=need();
    tb=tabItem('#admin-orders',0,IC2.list,'Orders',n==='admin-orders',0,nd||'')+tabItem('#admin-payments',0,IC2.rupee,'Payments',n==='admin-payments')+tabItem('#admin-courses',0,IC2.book,'Courses',n==='admin-courses'||n==='admin-course')+tabItem('#admin-clients',0,IC2.users,'Clients',n==='admin-clients')+tabItem('#admin-config',0,IC2.gear,'Settings',n==='admin-config');
    hd='<a class="brand" href="#admin-orders">'+logo()+'<span><b>AK Studio</b><small>Artist workspace</small></span></a><div class="dnav">'+tb+'</div><div class="hr"><button class="pill tap" type="button" data-act="alogout">Lock</button><a class="pill tap" href="#home">Exit to site</a></div>';
  }else{
    var tr=AK.trk();
    tb=tabItem('#home',0,IC2.home,'Home',n==='home')+tabItem('#courses',0,IC2.book,'Courses',n==='courses'||n==='course')+tabItem('#order',0,IC2.plus,'Order',n==='order'||n==='order-done','mid')+tabItem(0,'trackopen',AK.IC.trk,'Track',n==='track')+tabItem(0,'account',IC2.user,'Account',n==='admin');
    hd='<a class="brand" href="#home">'+logo()+'<span><b>AK ARTWORKS</b><small>AK Studio</small></span></a><div class="dnav">'+tb.replace(/ mid/g,'')+'</div><div class="hr"><span class="pill soft" title="Delivery across India">Free delivery · '+E(D.cfg.timeline)+'</span><button class="pill tap" type="button" data-act="helpopen">Help</button></div>';
  }
  AK.$('#top').innerHTML=hd;AK.$('#tabs').innerHTML=tb;
  AK.$('#fab').hidden=adm||n==='order'||n==='admin';
}

/* ---------- render ---------- */
var last='';
AK.render=function(anim){
  var r=route();
  if(r.redirect){location.replace('#admin-orders');return}
  if(r.admin&&!AK.isAdmin()){location.replace('#admin');return}
  AK.stopShow&&AK.stopShow();
  var fn=V[r.name]||V.home,view=AK.$('#view');
  view.innerHTML=fn(r.arg);AK.hydrate(view);
  view.classList.remove('enter');if(anim){void view.offsetWidth;view.classList.add('enter')}
  if(r.name==='home'&&AK.afterHome)AK.afterHome();
  if(r.name==='admin-orders'&&AK.afterOrders)AK.afterOrders();
  if(r.name==='admin-payments'&&AK.afterPays)AK.afterPays();
  shell(r);AK.drawCart&&AK.drawCart();
  var b=AK.$('#mem');if(b)b.hidden=AK.persist;
};
var raf=0;
function onChange(){
  if(AK.busy)return;
  cancelAnimationFrame(raf);raf=requestAnimationFrame(function(){
    var r=route();
    if(r.name==='order'||r.name==='admin')return;
    var a=document.activeElement;if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&AK.$('#view').contains(a)&&a.type!=='file')return;
    AK.render(false);
  });
}
window.addEventListener('hashchange',function(){
  if(!AK.$('#ov').hidden)AK.closeSheet();
  if(!/^#?(admin|admin-orders)$/.test(location.hash)&&!AK.isAdmin()){}
  window.scrollTo(0,0);
  var n=(location.hash||'').slice(1);if(n!==last){AK.sel=AK.sel&&{on:false,ids:{}}}
  last=n;AK.render(true);
});

/* ---------- delegated events ---------- */
document.addEventListener('click',function(e){
  var t=e.target;
  if(t.id==='ov')return AK.closeSheet();
  var el=t.closest&&t.closest('[data-act]');if(!el)return;
  var f=A[el.dataset.act];if(f)f(el,e);
});
document.addEventListener('input',function(e){
  var t=e.target,d=t.dataset;
  if(d.d&&AK.draft){
    if(d.d==='pincode'||d.d==='phone'){var c=t.value.replace(/\D/g,'');c=d.d==='pincode'?c.slice(0,6):c.slice(-10);if(c!==t.value)t.value=c}
    AK.draft[d.d]=t.type==='checkbox'?t.checked:t.value;AK.saveDraft&&AK.saveDraft();
  }else if(d.i&&t.type!=='file'){var f=AK.inputs[d.i];if(f)f(t,e)}
});
document.addEventListener('change',function(e){
  var t=e.target,d=t.dataset;
  if(d.d&&AK.draft){AK.draft[d.d]=t.type==='checkbox'?t.checked:t.value;AK.saveDraft&&AK.saveDraft()}
  else if(d.i){
    if(t.type==='file'){var f=AK.inputs[d.i];if(f)f(t,e)}
    else if(AK.changes&&AK.changes[d.i])AK.changes[d.i](t);
  }
});
document.addEventListener('keydown',function(e){
  if(e.key==='Escape'){if(!AK.$('#ov2').hidden)return;if(!AK.$('#ov').hidden)AK.closeSheet()}
  if(e.key==='Enter'){
    var id=e.target.id;
    if(id==='tk-code'){e.preventDefault();A.tkgo()}
    else if(id==='a-pin'||id==='a-pin2'){e.preventDefault();A.alogin()}
  }
});

/* ---------- boot ---------- */
AK.open().then(AK.load).then(function(){
  if(!D.cfg){D.cfg=defaults();return seed()}
  fill(D.cfg);
}).then(function(){
  AK.applyTheme();
  AK.subs.push(onChange);
  last=(location.hash||'').slice(1);
  AK.render(false);
  var l=AK.$('#boot');if(l)l.remove();
}).catch(function(e){console.error(e);AK.$('#view').innerHTML='<section class="empty-s"><h2>Something went wrong</h2><p class="muted">Please reload the page.</p></section>'});
})();
