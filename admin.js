/* admin.js: owner dashboard. Orders (long-press multi delete), payments, courses and playlists, clients, config. */
(function(){
'use strict';
var AK=window.AK,E=AK.esc,M=AK.money,V=AK.views,A=AK.acts,I=AK.inputs,D=AK.D;
AK.changes={};AK.af='all';AK.aq='';AK.pf='all';AK.pk='all';AK.sel={on:false,ids:{}};
function selIds(){return Object.keys(AK.sel.ids)}
function head(t,sub,right){return '<div class="ph"><div><div class="eyebrow">Admin</div><h2>'+t+'</h2>'+(sub?'<p class="muted sm">'+sub+'</p>':'')+'</div>'+(right||'')+'</div>'}
function find(store,id){return D[store].filter(function(x){return x.id===id})[0]}
AK.putMany=function(store,list){
  return Promise.all(list.map(function(o){return AK.dbPut(store,o)})).then(function(){
    var arr=D[store];list.forEach(function(o){var i=-1;for(var j=0;j<arr.length;j++)if(arr[j].id===o.id){i=j;break}if(i>-1)arr[i]=o;else arr.push(o)});AK.notify();
  });
};
function hashPin(pin){
  if(window.crypto&&crypto.subtle&&window.TextEncoder)return crypto.subtle.digest('SHA-256',new TextEncoder().encode('ak|'+pin)).then(function(b){return Array.from(new Uint8Array(b)).map(function(x){return ('0'+x.toString(16)).slice(-2)}).join('')});
  var h=5381;for(var i=0;i<pin.length;i++)h=((h<<5)+h+pin.charCodeAt(i))|0;return Promise.resolve('x'+h);
}

/* ---------- login ---------- */
V.admin=function(){
  var first=!D.cfg.pinHash;
  return '<section class="wiz login"><div class="eyebrow">Admin</div><h2>'+(first?'Set your admin PIN':'Artist login')+'</h2><p class="muted">'+(first?'Pehli baar: 4 se 8 digit ka PIN banao. Yeh PIN is browser me save hota hai.':'Apna PIN daalo.')+'</p><div class="card"><div class="form"><label>PIN<input class="input" id="a-pin" type="password" inputmode="numeric" autocomplete="off"></label>'+(first?'<label>PIN dobara<input class="input" id="a-pin2" type="password" inputmode="numeric" autocomplete="off"></label>':'')+'</div><button class="btn gold block tap" type="button" data-act="alogin" style="margin-top:12px">'+(first?'PIN set karo':'Login')+'</button></div>'+(first?'':'<button class="linkbtn" type="button" data-act="aforgot">PIN bhool gaye? Saara data reset karo</button>')+'</section>';
};
A.alogin=function(){
  var p=AK.$('#a-pin').value,first=!D.cfg.pinHash;
  if(!/^\d{4,8}$/.test(p))return AK.toast('PIN 4 se 8 digit ka ho');
  if(first){
    if(p!==AK.$('#a-pin2').value)return AK.toast('Dono PIN same nahi hain');
    hashPin(p).then(function(h){D.cfg.pinHash=h;return AK.saveCfg()}).then(function(){try{sessionStorage.setItem('ak-admin','1')}catch(e){}location.hash='#admin-orders'});
  }else hashPin(p).then(function(h){
    if(Date.now()<(AK.lockUntil||0))return AK.toast('Thodi der baad try karo');
    if(h!==D.cfg.pinHash){AK.tries=(AK.tries||0)+1;var i=AK.$('#a-pin');i.classList.remove('shake');void i.offsetWidth;i.classList.add('shake','bad');if(AK.tries>=5){AK.lockUntil=Date.now()+60000;AK.tries=0;return AK.toast('5 galat try. 60 second ruko')}return AK.toast('PIN galat hai')}
    try{sessionStorage.setItem('ak-admin','1')}catch(e){}location.hash='#admin-orders';
  });
};
A.aforgot=function(){AK.confirm({title:'Saara data reset karein?',text:'Saare orders, courses, videos aur settings hat jaayenge. PIN dobara set karna hoga.',ok:'Haan, reset',danger:true}).then(function(ok){if(ok)AK.dbClearAll().then(function(){location.reload()})})};
A.alogout=function(){try{sessionStorage.removeItem('ak-admin')}catch(e){}AK.sel={on:false,ids:{}};location.hash='#home'};

/* ---------- orders ---------- */
function filteredOrders(){
  var q=AK.aq.toLowerCase(),f=AK.af;
  return D.orders.filter(function(o){
    if(f==='action'&&!(o.stage===0&&o.pay.advance.status==='pending'||o.stage===2&&o.pay.final&&o.pay.final.status==='pending'))return false;
    if(f==='progress'&&o.stage!==1)return false;
    if(f==='ready'&&o.stage!==2)return false;
    if(f==='done'&&o.stage!==3)return false;
    return !q||(o.name+' '+o.phone+' '+o.id+' '+(o.city||'')+' '+(o.pincode||'')).toLowerCase().indexOf(q)>-1;
  }).sort(function(a,b){return a.created<b.created?1:-1});
}
function oCard(o){
  var lb=AK.orderLabel(o),on=!!AK.sel.ids[o.id];
  return '<article class="oc tap'+(on?' sel':'')+'" data-id="'+o.id+'" data-act="ocard">'+(AK.sel.on?'<span class="ck-c'+(on?' on':'')+'"></span>':'')+
   (o.refBlob?'<div class="oc-t" data-blob="'+o.refBlob+'"></div>':'<div class="oc-t">'+E(o.name.charAt(0))+'</div>')+
   '<div class="oc-m"><b>'+E(o.name)+(o.example?'<em class="ex">Example</em>':'')+'</b><small>'+o.id+' · '+E(o.medium)+' '+o.size+(o.persons>1?' · '+o.persons+' persons':'')+(o.city?' · '+E(o.city):'')+'</small><span class="chip '+lb.lv+'">'+E(lb.t)+'</span></div>'+
   '<div class="oc-r"><b>'+M(AK.total(o))+'</b><small>'+AK.fdate(o.created)+'</small>'+(nextAct(o)?'<span class="nx">'+nextAct(o)+' →</span>':'')+'</div></article>';
}
function nextAct(o){
  var f=o.pay.final;
  if(o.stage===0)return o.pay.advance.status==='pending'?'Verify advance':'';
  if(o.stage===1)return o.wip.length<2?'Add update':'Mark ready';
  if(o.stage===2)return f&&f.status==='pending'?'Verify final':f&&f.status==='confirmed'?'Ship order':'';
  return '';
}
function selBar(){
  if(!AK.sel.on)return '';
  var n=selIds().length,all=filteredOrders();
  var allOn=all.length&&all.every(function(o){return AK.sel.ids[o.id]});
  return '<div class="selbar"><b>'+n+' selected</b><span class="sp"></span><button class="btn ghost sm tap" type="button" data-act="selall">'+(allOn?'Clear all':'Select all')+'</button><button class="btn red sm tap" type="button" data-act="seldel"'+(n?'':' disabled')+'>Delete'+(n?' ('+n+')':'')+'</button><button class="btn ghost sm tap" type="button" data-act="selcancel">Cancel</button></div>';
}
function howto(){
  try{if(localStorage.getItem('ak-how')==='1')return ''}catch(e){}
  return '<div class="howto"><b>How to accept an order</b><ol><li>Open the order and check the reference photo.</li><li>Check the advance screenshot, then press Confirm. The order moves to In progress.</li><li>Post up to 2 progress updates, then mark it ready and collect the final payment.</li></ol><button class="btn ghost sm tap" type="button" data-act="howhide">Got it</button></div>';
}
A.howhide=function(){try{localStorage.setItem('ak-how','1')}catch(e){}AK.render(false)};
AK.drawOrders=function(){
  var l=AK.$('#olist');if(!l)return;
  var rows=filteredOrders();
  l.innerHTML=rows.length?rows.map(oCard).join(''):'<div class="empty">Koi order nahi mila.</div>';
  AK.$('#selbar').innerHTML=selBar();AK.hydrate(l);
  var s=AK.$('#selbtn');if(s)s.hidden=AK.sel.on;
};
V['admin-orders']=function(){
  var act=D.orders.filter(function(o){return o.stage<3}).length;
  var need=D.orders.filter(function(o){return o.stage===0&&o.pay.advance.status==='pending'||o.stage===2&&o.pay.final&&o.pay.final.status==='pending'}).length;
  var rev=D.orders.reduce(function(a,o){return a+AK.paidSum(o)},0);
  var ch=[['all','Sab'],['action','Action chahiye'],['progress','In progress'],['ready','Ready'],['done','Delivered']];
  var ex=D.orders.some(function(o){return o.example})||D.courses.some(function(c){return c.example});
  return head('Orders','Kisi order ko dabake rakho (long-press) multi-select aur delete ke liye.','<button class="btn ghost sm tap" id="selbtn" type="button" data-act="selstart">Select</button>')+
   howto()+(ex?'<div class="banner">Yeh example data hai taaki app dekh sako. <button class="btn sm tap" type="button" data-act="rmex">Example hatao</button></div>':'')+
   '<div class="stats"><div class="stat"><span>Active</span><b>'+act+'</b></div><div class="stat'+(need?' hot':'')+'"><span>Action chahiye</span><b>'+need+'</b></div><div class="stat"><span>Mil chuka</span><b>'+M(rev)+'</b></div></div>'+
   '<input class="input" id="a-q" type="search" placeholder="Naam, phone ya order ID" value="'+E(AK.aq)+'" data-i="aq"><div class="chips scroll-x" id="fchips">'+ch.map(function(c){return '<button type="button" class="fc tap'+(AK.af===c[0]?' on':'')+'" data-act="afilt" data-f="'+c[0]+'">'+c[1]+'</button>'}).join('')+'</div>'+
   '<div id="selbar"></div><div class="olist" id="olist"></div>';
};
AK.afterOrders=function(){AK.drawOrders()};
I.aq=function(el){AK.aq=el.value;AK.drawOrders()};
A.afilt=function(el){AK.af=el.dataset.f;AK.$$('#fchips .fc').forEach(function(b){b.classList.toggle('on',b.dataset.f===AK.af)});AK.drawOrders()};
A.selstart=function(){AK.sel.on=true;AK.drawOrders();AK.toast('Orders chuno, phir Delete dabao')};
A.selcancel=function(){AK.sel={on:false,ids:{}};AK.drawOrders()};
A.selall=function(){
  var all=filteredOrders(),allOn=all.length&&all.every(function(o){return AK.sel.ids[o.id]});
  AK.sel.ids={};if(!allOn)all.forEach(function(o){AK.sel.ids[o.id]=1});AK.drawOrders();
};
A.seldel=function(){
  var ids=selIds();if(!ids.length)return;
  AK.confirm({title:'Delete '+ids.length+' order'+(ids.length>1?'s':'')+'?',text:'Yeh orders aur unki reference, WIP aur payment photos <b>database se permanently</b> hat jaayengi. Refresh karne par bhi wapas nahi aayengi.',ok:'Haan, delete karo',danger:true})
   .then(function(ok){if(ok)AK.deleteOrders(ids)});
};
AK.deleteOrders=function(ids){
  var set={},blobs=[];ids.forEach(function(i){set[i]=1});
  D.orders.forEach(function(o){
    if(!set[o.id])return;blobs.push(o.refBlob,o.result);
    (o.wip||[]).forEach(function(w){blobs.push(w.blob)});
    ['advance','final'].forEach(function(k){if(o.pay[k])blobs.push(o.pay[k].shot)});
  });
  AK.sel={on:false,ids:{}};
  return AK.del('orders',ids).then(function(){return AK.delBlobs(blobs)}).then(function(){return AK.dbAll('orders')}).then(function(rest){
    AK.closeSheet();AK.toast(ids.length+' order database se hata diye · '+rest.length+' bache');
  });
};
A.ocard=function(el){
  if(AK.sel.on){
    var id=el.dataset.id;if(AK.sel.ids[id])delete AK.sel.ids[id];else AK.sel.ids[id]=1;
    if(!selIds().length)AK.sel.on=false;AK.drawOrders();return;
  }
  AK.openOrder(el.dataset.id);
};
/* long-press (touch and mouse) and right-click open multi-select */
var lp={t:null,x:0,y:0,fired:false,el:null};
document.addEventListener('pointerdown',function(e){
  var c=e.target.closest&&e.target.closest('.oc');if(!c||!AK.isAdmin())return;
  lp.fired=false;lp.x=e.clientX;lp.y=e.clientY;lp.el=c;clearTimeout(lp.t);c.classList.add('pressing');
  lp.t=setTimeout(function(){
    lp.fired=true;c.classList.remove('pressing');if(navigator.vibrate)try{navigator.vibrate(12)}catch(x){}
    AK.sel.on=true;AK.sel.ids[c.dataset.id]=1;AK.drawOrders();
  },480);
});
function lpEnd(){clearTimeout(lp.t);if(lp.el)lp.el.classList.remove('pressing')}
document.addEventListener('pointerup',lpEnd);document.addEventListener('pointercancel',lpEnd);
document.addEventListener('pointermove',function(e){if(lp.t&&(Math.abs(e.clientX-lp.x)>10||Math.abs(e.clientY-lp.y)>10))lpEnd()});
document.addEventListener('click',function(e){if(lp.fired&&e.target.closest&&e.target.closest('.oc')){e.preventDefault();e.stopPropagation();lp.fired=false}},true);
document.addEventListener('contextmenu',function(e){
  var c=e.target.closest&&e.target.closest('.oc');if(!c||!AK.isAdmin())return;
  e.preventDefault();lpEnd();if(!AK.sel.on){AK.sel.on=true;AK.sel.ids[c.dataset.id]=1;AK.drawOrders()}
});

/* ---------- order detail sheet ---------- */
function payRow(o,k){
  var p=o.pay[k];if(!p)return '';
  var st=p.status;
  return '<div class="prow"><div><b>'+(k==='advance'?'Advance':'Final')+' · '+M(p.amount)+'</b><small>UTR '+E(p.txn)+' · '+AK.fdate(p.date)+'</small>'+(p.shot?'<img class="shot" alt="Payment screenshot" data-blob="'+p.shot+'">':'')+'</div><div class="pa"><span class="chip '+(st==='confirmed'?'good':st==='rejected'?'bad':'warn')+'">'+st+'</span>'+(st==='pending'?'<button class="btn gold sm tap" type="button" data-act="payok" data-id="'+o.id+'" data-k="'+k+'">Confirm</button><button class="btn ghost sm tap" type="button" data-act="payno" data-id="'+o.id+'" data-k="'+k+'">Reject</button>':'')+'</div></div>';
}
function msgFor(o){
  var n=o.name.split(' ')[0];
  if(o.stage===0)return 'Namaste '+n+', order '+o.id+' ka advance verify kar raha hoon. Thodi der mein update dunga.';
  if(o.stage===1)return 'Namaste '+n+', aapke portrait ('+o.id+') par kaam chal raha hai. Tracking page par update dekh sakte ho.';
  if(o.stage===2)return 'Namaste '+n+', aapka portrait ('+o.id+') ready hai! Final balance '+M(AK.balance(o))+'. Tracking page se payment kar sakte ho.';
  return 'Namaste '+n+', aapka portrait ('+o.id+') bhej diya gaya hai. Review dena mat bhoolna!';
}
function orderSheet(o){
  var lb=AK.orderLabel(o),f=o.pay.final,adn=o.addons||{};
  var names={bg:'Detailed background',time:'Timelapse',exp:'Urgent express',frame:'Framing'},ads=Object.keys(names).filter(function(k){return adn[k]}).map(function(k){return names[k]});
  var h='<div class="sh"><div><div class="eyebrow">'+o.id+(o.example?' · Example':'')+'</div><h3 class="sh-t">'+E(o.name)+'</h3></div><button class="x tap" type="button" data-act="closesheet" aria-label="Close">✕</button></div><span class="chip '+lb.lv+'">'+E(lb.t)+'</span>';
  h+='<div class="blk"><div class="lab">1. Payments</div>'+payRow(o,'advance')+(f?payRow(o,'final'):'<p class="muted sm">Final payment abhi nahi maangi gayi.</p>')+'</div>';
  h+='<div class="blk"><div class="lab">2. Kaam ka stage</div>';
  if(o.stage===0)h+='<p class="muted sm">Advance confirm karte hi order "In progress" ho jaayega aur client ko tracking dikhegi.</p>';
  if(o.stage===1)h+='<p class="muted sm">WIP updates: '+o.wip.length+' of 2 post kiye.</p><div class="acts"><button class="btn ghost tap" type="button" data-act="wipnew" data-id="'+o.id+'"'+(o.wip.length>=2?' disabled':'')+'>WIP update post karo</button><button class="btn gold tap" type="button" data-act="readyform" data-id="'+o.id+'">Artwork ready, final payment maango</button></div>';
  if(o.stage===2){
    h+='<div class="form"><label>Courier / tracking note<input class="input" id="ob-courier" value="'+E(o.courier||'')+'" placeholder="Courier naam, tracking number"></label></div><div class="acts">'+
      (!f?'<button class="btn ghost tap" type="button" data-act="finalmanual" data-id="'+o.id+'">Final payment direct mil gayi</button>':'')+
      '<button class="btn gold tap" type="button" data-act="deliver" data-id="'+o.id+'"'+(f&&f.status==='confirmed'?'':' disabled')+'>Delivered mark karo</button></div>'+(f&&f.status==='confirmed'?'':'<p class="muted sm">Delivered tabhi hoga jab final payment confirm ho.</p>');
  }
  if(o.stage===3)h+='<p class="muted sm">Delivered'+(o.courier?': '+E(o.courier):'')+'</p>';
  h+='</div>';
  h+='<div class="blk"><div class="lab">Client</div><div class="kv"><span>Phone</span><b>'+E(o.phone)+'</b></div><div class="kv"><span>Deliver to</span><b>'+E(AK.fullAddr(o)||'-')+'</b></div><div class="acts"><a class="btn ghost sm tap" target="_blank" rel="noopener" href="'+AK.wa(o.phone,msgFor(o))+'">WhatsApp message</a><button class="btn ghost sm tap" type="button" data-act="copy" data-t="'+E(o.name+', '+AK.fullAddr(o)+', Phone '+o.phone)+'">Copy address</button></div></div>';
  h+='<div class="blk"><div class="lab">Reference photo</div>'+(o.refBlob?'<img class="ref-big" alt="Reference" data-blob="'+o.refBlob+'">':'<div class="empty sm">Example order, photo nahi hai.</div>')+'<div class="chips" style="margin-top:8px">'+AK.checks(o.refInfo).map(function(c){return '<span class="chip '+c.lv+'">'+E(c.k)+': '+E(c.t)+'</span>'}).join('')+'</div>'+(o.notes?'<p class="muted sm">Notes: '+E(o.notes)+'</p>':'')+'</div>';
  var bp=o.bgPct!=null?o.bgPct:AK.bgPct(o.size);
  h+='<div class="blk"><div class="lab">Kya banana hai</div><div class="kv"><span>Medium · Size</span><b>'+E(o.medium)+' · '+o.size+'</b></div><div class="kv"><span>Faces</span><b>'+o.persons+'</b></div><div class="kv"><span>Add-ons</span><b>'+(ads.length?ads.join(', '):'None')+'</b></div><div class="kv"><span>Background detail</span><b>'+bp+'%</b></div>'+AK.bgBars(o.size)+'</div>';
  h+='<div class="blk"><div class="lab">Bill</div><div class="kv"><span>Portrait (add-ons included)</span><b>'+M(o.price)+'</b></div><div class="g2" style="margin-top:8px"><label>Extra (heavy jewellery etc.)<input class="input" id="ob-extra" type="number" min="0" value="'+(o.extra||0)+'" data-i="billcalc"></label><label>Discount<input class="input" id="ob-disc" type="number" min="0" value="'+(o.discount||0)+'" data-i="billcalc"></label></div><div class="kv tot"><span>Total</span><b id="ob-total">'+M(AK.total(o))+'</b></div><div class="kv"><span>Mil chuka / Baaki</span><b>'+M(AK.paidSum(o))+' / '+M(AK.balance(o))+'</b></div><button class="btn ghost sm tap" type="button" data-act="savebill" data-id="'+o.id+'" style="margin-top:10px">Bill save karo</button></div>';
  if(o.wip.length)h+='<div class="blk"><div class="lab">WIP updates</div>'+o.wip.map(function(u){return '<div class="wip">'+(u.blob?'<img alt="WIP" data-blob="'+u.blob+'">':'')+'<div><b>Update '+u.n+'</b><small>'+AK.fdate(u.date)+'</small><p>'+E(u.note||'')+'</p></div></div>'}).join('')+'</div>';
  if(o.review)h+='<div class="blk"><div class="lab">Client review</div>'+AK.stars(o.review.rating)+'<p>“'+E(o.review.text)+'”</p><button class="btn '+(o.review.wall?'gold':'ghost')+' sm tap" type="button" data-act="wall" data-id="'+o.id+'">'+(o.review.wall?'Testimonial wall par hai · hatao':'Testimonial wall par dikhao')+'</button></div>';
  h+='<div class="acts end"><button class="btn ghost-red sm tap" type="button" data-act="delone" data-id="'+o.id+'">Order delete karo</button></div>';
  return h;
}
AK.openOrder=function(id){var o=find('orders',id);if(o)AK.sheet(orderSheet(o),'wide')};
function resheet(o){AK.sheetSet(orderSheet(o))}
I.billcalc=function(){var o=find('orders',AK.$('#ov [data-act="savebill"]').dataset.id);var t=Math.max(0,o.price+(parseFloat(AK.$('#ob-extra').value)||0)-(parseFloat(AK.$('#ob-disc').value)||0));AK.$('#ob-total').textContent=M(t)};
A.savebill=function(el){var o=find('orders',el.dataset.id);o.extra=Math.max(0,parseFloat(AK.$('#ob-extra').value)||0);o.discount=Math.max(0,parseFloat(AK.$('#ob-disc').value)||0);AK.put('orders',o).then(function(){resheet(o);AK.toast('Bill save ho gaya')})};
A.payok=function(el){
  var o=find('orders',el.dataset.id),k=el.dataset.k;o.pay[k].status='confirmed';
  if(k==='advance'&&o.stage===0){o.stage=1;o.status='Paid Advance';}if(k==='final'&&o.pay.final.status==='confirmed')o.status='Completed';
  AK.put('orders',o).then(function(){if(!AK.$('#ov').hidden&&AK.$('#ov [data-act="savebill"]'))resheet(o);AK.toast('Payment confirm ho gayi')});
};
A.payno=function(el){var o=find('orders',el.dataset.id);o.pay[el.dataset.k].status='rejected';AK.put('orders',o).then(function(){if(!AK.$('#ov').hidden&&AK.$('#ov [data-act="savebill"]'))resheet(o);AK.toast('Payment reject ki')})};
A.wipnew=function(el){
  var o=find('orders',el.dataset.id);
  AK.sheetSet('<div class="sh"><h3 class="sh-t">WIP update '+(o.wip.length+1)+' of 2</h3><button class="x tap" type="button" data-act="closesheet">✕</button></div><div class="form"><label>Photo<input class="input" id="w-photo" type="file" accept="image/*"></label><label>Note<textarea class="input" id="w-note" rows="3" placeholder="Abhi kya kaam hua"></textarea></label></div><div class="acts"><button class="btn ghost tap" type="button" data-act="backorder" data-id="'+o.id+'">← Wapas</button><button class="btn gold tap grow" type="button" data-act="wipgo" data-id="'+o.id+'">Update post karo</button></div>');
};
A.backorder=function(el){resheet(find('orders',el.dataset.id))};
A.wipgo=function(el){
  var o=find('orders',el.dataset.id),f=AK.$('#w-photo').files[0],note=AK.$('#w-note').value.trim();
  if(o.wip.length>=2)return AK.toast('Sirf 2 updates allowed hain');
  if(!f&&!note)return AK.toast('Photo ya note daalo');
  el.disabled=true;
  (f?AK.scale(f,1400).then(function(b){return AK.putBlob(b,'wip')}):Promise.resolve(null)).then(function(b){
    o.wip.push({n:o.wip.length+1,note:note,blob:b,date:AK.iso()});o.status='In Progress';return AK.put('orders',o);
  }).then(function(){resheet(o);AK.toast('Update post ho gaya')});
};
A.readyform=function(el){
  var o=find('orders',el.dataset.id);
  AK.sheetSet('<div class="sh"><h3 class="sh-t">Artwork ready</h3><button class="x tap" type="button" data-act="closesheet">✕</button></div><p class="muted sm">Final artwork ki photo (optional) client ko aur testimonial wall ke liye dikhegi. Client ko final payment maangi jaayegi: '+M(AK.balance(o))+'.</p><div class="form"><label>Final artwork photo<input class="input" id="r-photo" type="file" accept="image/*"></label></div><div class="acts"><button class="btn ghost tap" type="button" data-act="backorder" data-id="'+o.id+'">← Wapas</button><button class="btn gold tap grow" type="button" data-act="readygo" data-id="'+o.id+'">Ready mark karo</button></div>');
};
A.readygo=function(el){
  var o=find('orders',el.dataset.id),f=AK.$('#r-photo').files[0];el.disabled=true;
  (f?AK.scale(f,1800).then(function(b){return AK.putBlob(b,'result')}):Promise.resolve(null)).then(function(b){if(b)o.result=b;o.stage=2;o.status='In Progress';return AK.put('orders',o)}).then(function(){resheet(o);AK.toast('Final payment maangi gayi')});
};
A.finalmanual=function(el){var o=find('orders',el.dataset.id);o.pay.final={amount:AK.balance(o),txn:'direct',status:'confirmed',date:AK.iso()};o.status='Completed';AK.put('orders',o).then(function(){resheet(o)})};
A.deliver=function(el){var o=find('orders',el.dataset.id);o.courier=AK.$('#ob-courier').value.trim();o.stage=3;o.status='Completed';AK.put('orders',o).then(function(){resheet(o);AK.toast('Delivered mark ho gaya')})};
A.wall=function(el){var o=find('orders',el.dataset.id);o.review.wall=!o.review.wall;AK.put('orders',o).then(function(){resheet(o);AK.toast(o.review.wall?'Homepage ke testimonials mein aa gaya':'Wall se hata diya')})};
A.delone=function(el){
  var id=el.dataset.id;
  AK.confirm({title:'Order '+id+' delete karein?',text:'Yeh order aur uski photos <b>database se permanently</b> hat jaayengi.',ok:'Haan, delete karo',danger:true}).then(function(ok){if(ok)AK.deleteOrders([id])});
};

/* ---------- payments ---------- */
function allPays(){
  var l=[];
  D.orders.forEach(function(o){['advance','final'].forEach(function(k){var p=o.pay[k];if(p)l.push({kind:'order',k:k,id:o.id,label:(k==='advance'?'Advance':'Final')+' · '+o.id,name:o.name,phone:o.phone,amount:p.amount,status:p.status,date:p.date,txn:p.txn,ex:o.example})})});
  D.purchases.forEach(function(p){var c=find('courses',p.courseId);l.push({kind:'course',id:p.id,label:'Course · '+(c?c.title:'(delete ho gaya)'),name:p.name,phone:p.phone,amount:p.amount,status:p.status,date:p.date,txn:p.txn,ex:p.example})});
  return l.sort(function(a,b){return a.date<b.date?1:-1});
}
function filteredPays(){return allPays().filter(function(p){return (AK.pf==='all'||p.status===AK.pf)&&(AK.pk==='all'||p.kind===AK.pk)})}
V['admin-payments']=function(){
  var all=allPays(),ok=all.filter(function(p){return p.status==='confirmed'}),pend=all.filter(function(p){return p.status==='pending'});
  var ppl={};ok.forEach(function(p){ppl[AK.p10(p.phone)]=1});
  var sum=ok.reduce(function(a,p){return a+p.amount},0);
  return head('Payments','Jinhone paise diye unki list. Orders aur courses dono.','<button class="btn ghost sm tap" type="button" data-act="paycsv">CSV copy</button>')+
   '<div class="stats"><div class="stat"><span>Confirmed</span><b>'+M(sum)+'</b></div><div class="stat"><span>Paise dene wale</span><b>'+Object.keys(ppl).length+'</b></div><div class="stat'+(pend.length?' hot':'')+'"><span>Verify baaki</span><b>'+pend.length+'</b></div></div>'+
   '<div class="chips scroll-x" id="pchips"></div><div class="olist" id="plist"></div>';
};
AK.afterPays=function(){drawPays()};
function drawPays(){
  var c=AK.$('#pchips');if(!c)return;
  c.innerHTML=[['all','Sab'],['pending','Pending'],['confirmed','Confirmed'],['rejected','Rejected']].map(function(x){return '<button type="button" class="fc tap'+(AK.pf===x[0]?' on':'')+'" data-act="pf" data-f="'+x[0]+'">'+x[1]+'</button>'}).join('')+'<span class="vsep"></span>'+[['all','Saare'],['order','Orders'],['course','Courses']].map(function(x){return '<button type="button" class="fc tap'+(AK.pk===x[0]?' on':'')+'" data-act="pk" data-f="'+x[0]+'">'+x[1]+'</button>'}).join('');
  var l=filteredPays();
  AK.$('#plist').innerHTML=l.length?l.map(function(p){
    return '<article class="oc nolp"><div class="oc-t">'+E(p.name.charAt(0))+'</div><div class="oc-m"><b>'+E(p.name)+(p.ex?'<em class="ex">Example</em>':'')+'</b><small>'+E(p.label)+'</small><small>UTR '+E(p.txn||'-')+' · '+AK.fdate(p.date)+'</small>'+(p.status==='pending'?'<div class="acts"><button class="btn gold sm tap" type="button" data-act="pset" data-kind="'+p.kind+'" data-id="'+p.id+'" data-k="'+(p.k||'')+'" data-s="confirmed">Confirm</button><button class="btn ghost sm tap" type="button" data-act="pset" data-kind="'+p.kind+'" data-id="'+p.id+'" data-k="'+(p.k||'')+'" data-s="rejected">Reject</button></div>':'')+'</div><div class="oc-r"><b>'+M(p.amount)+'</b><span class="chip '+(p.status==='confirmed'?'good':p.status==='rejected'?'bad':'warn')+'">'+p.status+'</span></div></article>';
  }).join(''):'<div class="empty">Is filter mein koi payment nahi.</div>';
}
A.pf=function(el){AK.pf=el.dataset.f;drawPays()};
A.pk=function(el){AK.pk=el.dataset.f;drawPays()};
A.pset=function(el){
  var s=el.dataset.s;
  if(el.dataset.kind==='order'){
    var o=find('orders',el.dataset.id),k=el.dataset.k;o.pay[k].status=s;if(s==='confirmed'&&k==='advance'&&o.stage===0){o.stage=1;o.status='Paid Advance';}if(s==='confirmed'&&k==='final')o.status='Completed';
    AK.put('orders',o).then(function(){AK.toast('Payment '+s)});
  }else{
    var p=find('purchases',el.dataset.id);p.status=s;AK.put('purchases',p).then(function(){AK.toast(s==='confirmed'?'Course unlock ho gaya':'Payment reject ki')});
  }
};
A.paycsv=function(){
  function q(v){v=String(v==null?'':v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}
  AK.copy(['name,phone,for,amount,status,date,utr'].concat(filteredPays().map(function(p){return [p.name,p.phone,p.label,p.amount,p.status,p.date.slice(0,10),p.txn].map(q).join(',')})).join('\n'));
};

/* ---------- courses ---------- */
V['admin-courses']=function(){
  var l=D.courses.slice().sort(function(a,b){return (a.order||0)-(b.order||0)});
  return head('Courses','Course banao, playlist aur videos jodo, publish karte hi homepage par aa jaata hai.','<button class="btn gold sm tap" type="button" data-act="newcourse">+ New course</button>')+
   (l.length?'<div class="olist">'+l.map(function(c){
     var n=AK.courseVideoCount(c);
     return '<article class="oc nolp"><div class="oc-t"'+(c.thumb?' data-blob="'+c.thumb+'"':'')+'>'+(c.thumb?'':E(c.level.charAt(0)))+'</div><div class="oc-m"><b>'+E(c.title)+(c.example?'<em class="ex">Example</em>':'')+'</b><small>'+E(c.level)+' · '+n+' videos · '+(c.price?M(c.price):'Free')+'</small><span class="chip '+(c.published?'good':'warn')+'">'+(c.published?'Published':'Draft')+'</span><div class="acts"><a class="btn ghost sm tap" href="#admin-course-'+c.id+'">Edit</a><button class="btn '+(c.published?'ghost':'gold')+' sm tap" type="button" data-act="pubtoggle" data-id="'+c.id+'">'+(c.published?'Unpublish':'Publish')+'</button></div></div></article>';
   }).join('')+'</div>':'<div class="empty">Abhi koi course nahi. + New course dabao.</div>');
};
A.newcourse=function(){
  AK.sheet('<div class="sh"><h3 class="sh-t">Naya course</h3><button class="x tap" type="button" data-act="closesheet">✕</button></div><div class="form"><label>Course ka naam<input class="input" id="nc-t" placeholder="Beginner Sketching"></label><label>Level<select class="input" id="nc-l"><option>Beginner</option><option>Intermediate</option><option>Advanced</option><option>Special</option></select></label><label>Price (₹, free ke liye 0)<input class="input" id="nc-p" type="number" min="0" value="0"></label></div><button class="btn gold block tap" type="button" data-act="nccreate" style="margin-top:12px">Course banao</button>');
};
A.nccreate=function(){
  var t=AK.$('#nc-t').value.trim();if(!t)return AK.toast('Course ka naam daalo');
  var lvl=AK.$('#nc-l').value,max=D.courses.reduce(function(a,c){return Math.max(a,c.order||0)},0);
  var c={id:'c'+AK.uid(),title:t,level:lvl,desc:'',price:Math.max(0,parseFloat(AK.$('#nc-p').value)||0),thumb:null,published:false,created:AK.iso(),order:max+1,playlists:[{id:'p'+AK.uid(),title:lvl}]};
  AK.put('courses',c).then(function(){AK.closeSheet();location.hash='#admin-course-'+c.id;AK.toast('Course ban gaya. Ab videos upload karo')});
};
A.pubtoggle=function(el){
  var c=find('courses',el.dataset.id);c.published=!c.published;
  AK.put('courses',c).then(function(){AK.toast(c.published?'Published: homepage ke Courses mein aa gaya':'Unpublish: homepage se hat gaya')});
};
V['admin-course']=function(id){
  var c=find('courses',id);
  if(!c)return '<section class="empty-s"><h2>Course nahi mila</h2><a class="btn gold" href="#admin-courses">Courses</a></section>';
  var n=AK.courseVideoCount(c);
  var h='<a class="back tap" href="#admin-courses">← Courses</a>'+head(E(c.title),n+' videos · '+(c.published?'Homepage par live':'Draft, customers ko nahi dikh raha'),'<div class="acts"><a class="btn ghost sm tap" href="#course-'+c.id+'">Customer view</a><button class="btn '+(c.published?'ghost':'gold')+' sm tap" type="button" data-act="pubtoggle" data-id="'+c.id+'">'+(c.published?'Unpublish':'Publish')+'</button></div>');
  h+='<div class="card"><div class="lab" style="margin-top:0">Course details</div><div class="form"><label>Naam<input class="input" id="ac-t" value="'+E(c.title)+'"></label><div class="g2"><label>Level<select class="input" id="ac-l">'+['Beginner','Intermediate','Advanced','Special'].map(function(x){return '<option'+(x===c.level?' selected':'')+'>'+x+'</option>'}).join('')+'</select></label><label>Price (₹)<input class="input" id="ac-p" type="number" min="0" value="'+c.price+'"></label></div><label>Description<textarea class="input" id="ac-d" rows="3">'+E(c.desc||'')+'</textarea></label><label>Course thumbnail<input class="input" type="file" accept="image/*" data-i="cthumb" data-c="'+c.id+'"></label>'+(c.thumb?'<img class="ref-big" alt="Thumbnail" data-blob="'+c.thumb+'">':'')+'</div><button class="btn gold sm tap" type="button" data-act="savecourse" data-id="'+c.id+'" style="margin-top:10px">Details save karo</button></div>';
  h+='<div id="upl"></div>';
  (c.playlists||[]).forEach(function(pl){
    var vs=AK.plVideos(c.id,pl.id);
    h+='<div class="card plb"><div class="plb-h"><input class="input" value="'+E(pl.title)+'" data-i="pltitle" data-c="'+c.id+'" data-pl="'+pl.id+'" aria-label="Playlist ka naam"><span class="muted sm">'+vs.length+' videos</span></div><div class="acts"><label class="btn gold sm tap">+ Videos upload<input type="file" accept="video/*" multiple hidden data-i="vidup" data-c="'+c.id+'" data-pl="'+pl.id+'"></label><button class="btn ghost sm tap" type="button" data-act="addlink" data-c="'+c.id+'" data-pl="'+pl.id+'">+ Video link</button><button class="btn ghost sm tap" type="button" data-act="addph" data-c="'+c.id+'" data-pl="'+pl.id+'">+ Khali slot</button><button class="btn ghost sm tap danger" type="button" data-act="delpl" data-c="'+c.id+'" data-pl="'+pl.id+'">Playlist delete</button></div><div class="vl">'+
      (vs.length?vs.map(function(v,i){return vRow(v,i,vs.length)}).join(''):'<div class="empty sm">Abhi koi video nahi. Upload ya link jodo.</div>')+'</div></div>';
  });
  h+='<div class="card"><div class="lab" style="margin-top:0">Nayi playlist</div><div class="inl"><input class="input" id="np-t" placeholder="Jaise: Beginner, Intermediate"><button class="btn gold tap" type="button" data-act="addpl" data-c="'+c.id+'">Playlist banao</button></div></div>';
  h+='<div class="acts end"><button class="btn red ghost-red sm tap" type="button" data-act="delcourse" data-id="'+c.id+'">Course delete karo</button></div>';
  return h;
};
function vRow(v,i,n){
  var src=v.media?'Video file uploaded':v.url?'Link':'Upload baaki';
  return '<div class="vrow"><span class="no">'+(i+1)+'</span><label class="vthumb tap" title="Thumbnail badlo"><div class="vt"'+(v.thumb?' data-blob="'+v.thumb+'"':'')+'></div><input type="file" accept="image/*" hidden data-i="vthumb" data-v="'+v.id+'"></label><div class="vm"><input class="input" value="'+E(v.title)+'" data-i="vtitle" data-v="'+v.id+'" aria-label="Video title"><small>'+src+(v.free?' · Free preview':'')+'</small></div><div class="vact"><button type="button" class="ib tap'+(v.free?' on':'')+'" data-act="vfree" data-v="'+v.id+'" title="Free preview">Free</button><button type="button" class="ib tap" data-act="vmove" data-v="'+v.id+'" data-d="-1"'+(i?'':' disabled')+' aria-label="Upar">↑</button><button type="button" class="ib tap" data-act="vmove" data-v="'+v.id+'" data-d="1"'+(i<n-1?'':' disabled')+' aria-label="Neeche">↓</button><button type="button" class="ib tap" data-act="vedit" data-v="'+v.id+'" aria-label="Edit">✎</button><button type="button" class="ib tap danger" data-act="vdel" data-v="'+v.id+'" aria-label="Delete">×</button></div></div>';
}
A.savecourse=function(el){
  var c=find('courses',el.dataset.id),t=AK.$('#ac-t').value.trim();if(!t)return AK.toast('Naam khali nahi ho sakta');
  c.title=t;c.level=AK.$('#ac-l').value;c.price=Math.max(0,parseFloat(AK.$('#ac-p').value)||0);c.desc=AK.$('#ac-d').value.trim();
  AK.put('courses',c).then(function(){AK.toast('Course details save ho gaye')});
};
I.cthumb=function(el){
  var f=el.files[0],c=find('courses',el.dataset.c);if(!f)return;
  AK.scale(f,900).then(function(b){return AK.putBlob(b,'cthumb')}).then(function(id){var old=c.thumb;c.thumb=id;return AK.put('courses',c).then(function(){return AK.delBlobs([old])})}).then(function(){AK.toast('Thumbnail set ho gaya')});
};
AK.changes.pltitle=function(el){
  var c=find('courses',el.dataset.c),pl=c.playlists.filter(function(p){return p.id===el.dataset.pl})[0],t=el.value.trim();
  if(!t){el.value=pl.title;return}pl.title=t;AK.put('courses',c).then(function(){AK.toast('Playlist ka naam badal gaya')});
};
AK.changes.vtitle=function(el){
  var v=find('videos',el.dataset.v),t=el.value.trim();if(!t){el.value=v.title;return}v.title=t;AK.put('videos',v).then(function(){AK.toast('Title save ho gaya')});
};
I.vthumb=function(el){
  var f=el.files[0],v=find('videos',el.dataset.v);if(!f)return;
  AK.scale(f,640).then(function(b){return AK.putBlob(b,'vthumb')}).then(function(id){var old=v.thumb;v.thumb=id;return AK.put('videos',v).then(function(){return AK.delBlobs([old])})}).then(function(){AK.toast('Video thumbnail set ho gaya')});
};
A.addpl=function(el){
  var t=AK.$('#np-t').value.trim();if(!t)return AK.toast('Playlist ka naam daalo');
  var c=find('courses',el.dataset.c);c.playlists.push({id:'p'+AK.uid(),title:t});AK.put('courses',c).then(function(){AK.toast('Playlist ban gayi')});
};
A.delpl=function(el){
  var c=find('courses',el.dataset.c),pid=el.dataset.pl,vs=AK.plVideos(c.id,pid);
  AK.confirm({title:'Playlist delete karein?',text:'Is playlist ke '+vs.length+' videos aur unki files <b>permanently</b> hat jaayengi.',ok:'Haan, delete',danger:true}).then(function(ok){
    if(!ok)return;var b=[];vs.forEach(function(v){b.push(v.media,v.thumb)});
    c.playlists=c.playlists.filter(function(p){return p.id!==pid});
    AK.del('videos',vs.map(function(v){return v.id})).then(function(){return AK.delBlobs(b)}).then(function(){return AK.put('courses',c)}).then(function(){AK.toast('Playlist delete ho gayi')});
  });
};
function nextOrder(cid,pid){return AK.plVideos(cid,pid).reduce(function(a,v){return Math.max(a,v.order)},0)+1}
function cleanName(n){return n.replace(/\.[^.]+$/,'').replace(/[_]+/g,' ').replace(/\s+/g,' ').trim()||'Video'}
I.vidup=function(el){
  var cid=el.dataset.c,pid=el.dataset.pl,files=Array.prototype.slice.call(el.files).sort(function(a,b){return a.name.localeCompare(b.name,undefined,{numeric:true})});
  el.value='';if(!files.length)return;
  var box=AK.$('#upl'),total=files.length,done=0;AK.busy=true;
  function paint(msg){box.innerHTML='<div class="card upl"><b>Upload ho raha hai: '+done+' / '+total+'</b><div class="meter"><i style="width:'+(done/total*100)+'%"></i></div><small class="muted">'+E(msg)+'</small></div>'}
  paint('Shuru...');
  var chain=Promise.resolve();
  files.forEach(function(f){
    chain=chain.then(function(){
      paint(f.name);
      return Promise.all([AK.putBlob(f,f.name),AK.videoThumb(f).then(function(t){return t?AK.putBlob(t,'thumb'):null})]).then(function(r){
        var v={id:'v'+AK.uid(),courseId:cid,playlistId:pid,title:cleanName(f.name),thumb:r[1],media:r[0],url:'',free:false,order:nextOrder(cid,pid),size:f.size};
        return AK.dbPut('videos',v).then(function(){D.videos.push(v);done++});
      });
    });
  });
  chain.then(function(){AK.busy=false;box.innerHTML='';AK.notify();AK.toast(done+' videos upload ho gaye. Publish karte hi homepage par aayenge')}).catch(function(){AK.busy=false;AK.notify();AK.toast('Upload beech mein ruk gaya. Storage kam ho sakti hai')});
};
A.addph=function(el){
  var v={id:'v'+AK.uid(),courseId:el.dataset.c,playlistId:el.dataset.pl,title:'Naya video',thumb:null,media:null,url:'',free:false,order:nextOrder(el.dataset.c,el.dataset.pl)};
  AK.put('videos',v).then(function(){AK.toast('Khali slot jud gaya, ✎ se file attach karo')});
};
A.addlink=function(el){
  AK.sheet('<div class="sh"><h3 class="sh-t">Video link jodo</h3><button class="x tap" type="button" data-act="closesheet">✕</button></div><p class="muted sm">YouTube jaisa link daalo. Customer ke liye yeh naye tab mein khulega.</p><div class="form"><label>Title<input class="input" id="al-t"></label><label>Link (https://...)<input class="input" id="al-u" type="url"></label></div><button class="btn gold block tap" type="button" data-act="addlinkgo" data-c="'+el.dataset.c+'" data-pl="'+el.dataset.pl+'" style="margin-top:12px">Jodo</button>');
};
A.addlinkgo=function(el){
  var t=AK.$('#al-t').value.trim(),u=AK.$('#al-u').value.trim();
  if(!t)return AK.toast('Title daalo');if(!/^https?:\/\//i.test(u))return AK.toast('Link https:// se shuru hona chahiye');
  var v={id:'v'+AK.uid(),courseId:el.dataset.c,playlistId:el.dataset.pl,title:t,thumb:null,media:null,url:u,free:false,order:nextOrder(el.dataset.c,el.dataset.pl)};
  AK.put('videos',v).then(function(){AK.closeSheet();AK.toast('Link jud gaya')});
};
A.vfree=function(el){var v=find('videos',el.dataset.v);v.free=!v.free;AK.put('videos',v)};
A.vmove=function(el){
  var v=find('videos',el.dataset.v),l=AK.plVideos(v.courseId,v.playlistId),i=l.indexOf(v),j=i+parseInt(el.dataset.d,10);
  if(j<0||j>=l.length)return;var t=l[i].order;l[i].order=l[j].order;l[j].order=t;AK.putMany('videos',[l[i],l[j]]);
};
A.vedit=function(el){
  var v=find('videos',el.dataset.v);
  AK.sheet('<div class="sh"><h3 class="sh-t">Video edit karo</h3><button class="x tap" type="button" data-act="closesheet">✕</button></div><div class="form"><label>Title<input class="input" id="ve-t" value="'+E(v.title)+'"></label><label>Nayi video file (replace)<input class="input" type="file" accept="video/*" data-i="vfile" data-v="'+v.id+'"></label><label>Ya video link<input class="input" id="ve-u" type="url" value="'+E(v.url||'')+'" placeholder="https://..."></label></div><div class="acts"><button class="btn gold tap grow" type="button" data-act="vsave" data-v="'+v.id+'">Save</button></div><p class="muted sm" id="ve-s">'+(v.media?'Abhi file attached hai.':v.url?'Abhi link attached hai.':'Abhi koi file ya link nahi.')+'</p>');
};
I.vfile=function(el){
  var f=el.files[0],v=find('videos',el.dataset.v);if(!f)return;
  var s=AK.$('#ve-s');s.textContent='File process ho rahi hai...';AK.busy=true;
  Promise.all([AK.putBlob(f,f.name),v.thumb?Promise.resolve(null):AK.videoThumb(f).then(function(t){return t?AK.putBlob(t,'thumb'):null})]).then(function(r){
    var old=v.media;v.media=r[0];v.url='';if(r[1])v.thumb=r[1];AK.busy=false;return AK.put('videos',v).then(function(){return AK.delBlobs([old])});
  }).then(function(){s.textContent='File attach ho gayi.';AK.toast('Video file attach ho gayi')}).catch(function(){AK.busy=false;s.textContent='File save nahi hui.'});
};
A.vsave=function(el){
  var v=find('videos',el.dataset.v),t=AK.$('#ve-t').value.trim(),u=AK.$('#ve-u').value.trim();
  if(!t)return AK.toast('Title daalo');if(u&&!/^https?:\/\//i.test(u))return AK.toast('Link https:// se shuru ho');
  v.title=t;if(u){v.url=u;if(v.media){AK.delBlobs([v.media]);v.media=null}}else if(!v.media)v.url='';
  AK.put('videos',v).then(function(){AK.closeSheet();AK.toast('Video save ho gaya')});
};
A.vdel=function(el){
  var v=find('videos',el.dataset.v);
  AK.confirm({title:'Video delete karein?',text:'“'+E(v.title)+'” aur uski file permanently hat jaayegi.',ok:'Haan, delete',danger:true}).then(function(ok){
    if(!ok)return;AK.del('videos',v.id).then(function(){return AK.delBlobs([v.media,v.thumb])}).then(function(){AK.toast('Video delete ho gaya')});
  });
};
A.delcourse=function(el){
  var c=find('courses',el.dataset.id),vs=D.videos.filter(function(v){return v.courseId===c.id});
  AK.confirm({title:'Course delete karein?',text:'“'+E(c.title)+'” aur uske '+vs.length+' videos permanently hat jaayenge.',ok:'Haan, delete',danger:true}).then(function(ok){
    if(!ok)return;var b=[c.thumb];vs.forEach(function(v){b.push(v.media,v.thumb)});
    AK.del('videos',vs.map(function(v){return v.id})).then(function(){return AK.del('courses',c.id)}).then(function(){return AK.delBlobs(b)}).then(function(){location.hash='#admin-courses';AK.toast('Course delete ho gaya')});
  });
};

/* ---------- clients ---------- */
V['admin-clients']=function(){
  var l=D.clients.slice().sort(function(a,b){return a.created<b.created?1:-1});
  return head('Clients','Har order ya course purchase se client apne aap register hota hai.')+(l.length?'<div class="olist">'+l.map(function(c){
    var os=D.orders.filter(function(o){return AK.p10(o.phone)===c.phone}),ps=D.purchases.filter(function(p){return AK.p10(p.phone)===c.phone&&p.status==='confirmed'});
    var paid=os.reduce(function(a,o){return a+AK.paidSum(o)},0)+ps.reduce(function(a,p){return a+p.amount},0);
    return '<article class="oc nolp"><div class="oc-t">'+E((c.name||'?').charAt(0))+'</div><div class="oc-m"><b>'+E(c.name)+'</b><small>'+E(c.phone)+' · '+os.length+' orders · '+ps.length+' courses</small><div class="acts"><a class="btn ghost sm tap" target="_blank" rel="noopener" href="'+AK.wa(c.phone)+'">WhatsApp</a></div></div><div class="oc-r"><b>'+M(paid)+'</b><small>total diya</small></div></article>';
  }).join('')+'</div>':'<div class="empty">Abhi koi client nahi.</div>');
};

/* ---------- config ---------- */
V['admin-config']=function(){
  var c=D.cfg,h=head('Settings','Theme, notice banner, showcase, prices aur UPI yahin se badlo.','<button class="btn ghost sm tap" type="button" data-act="alogout">Lock</button>');
  var n=c.notice||{};
  h+='<div class="card"><div class="lab nm">App theme</div><div class="themes">'+[['light','Light','th-l'],['dark','Dark','th-d'],['system','System','th-s']].map(function(t){return '<button type="button" class="th tap '+t[2]+(c.theme===t[0]?' on':'')+'" data-act="theme" data-v="'+t[0]+'"><i></i>'+t[1]+'</button>'}).join('')+'</div></div>';
  h+='<div class="card"><div class="lab nm">Client notice banner</div><p class="muted sm">Jab tak active nahi karoge, client ko kuch nahi dikhega.</p>'+((n.title||n.text)?'<div style="margin:10px 0">'+AK.noticeHtml(n).replace('<button class="nt-x tap" type="button" data-act="nclose" aria-label="Dismiss">×</button>','')+'</div>':'')+'<div class="form"><label class="sw"><input type="checkbox" id="nt-on"'+(n.on?' checked':'')+'> Notice active hai</label><div class="g2"><label>Type<select class="input" id="nt-type">'+[['info','Information'],['important','Important'],['slots','Slots'],['holiday','Holiday / Delivery']].map(function(t){return '<option value="'+t[0]+'"'+(n.type===t[0]?' selected':'')+'>'+t[1]+'</option>'}).join('')+'</select></label><label>Title<input class="input" id="nt-title" value="'+E(n.title||'')+'" maxlength="70" placeholder="Slots are filling fast"></label></div><label>Message<textarea class="input" id="nt-text" rows="2" maxlength="220" placeholder="Orders placed now will start from 20 December.">'+E(n.text||'')+'</textarea></label><div class="g2"><label>Start date (optional)<input class="input" id="nt-from" type="date" value="'+E(n.from||'')+'"></label><label>End date (optional)<input class="input" id="nt-to" type="date" value="'+E(n.to||'')+'"></label></div></div><div class="acts"><button class="btn gold sm tap" type="button" data-act="nsave">Notice save karo</button><button class="btn ghost sm tap" type="button" data-act="nclear">Clear</button></div></div>';
  h+='<div class="card"><div class="lab nm">Homepage showcase</div><p class="muted sm">Yeh photos homepage ke ek animated box me chalti hain. Kuch upload nahi karoge to tumhari 3 bundled works dikhengi.</p><div class="shw">'+(c.showcase||[]).map(function(s){return '<figure><img alt="Showcase" data-blob="'+s.blob+'"><button type="button" data-act="showdel" data-id="'+s.id+'" aria-label="Remove">×</button></figure>'}).join('')+'</div><div class="acts"><label class="btn gold sm tap">+ Photos upload<input type="file" accept="image/*" multiple hidden data-i="showup"></label>'+((c.showcase||[]).length?'<button class="btn ghost sm tap" type="button" data-act="showreset">Default par wapas</button>':'')+'</div></div>';
  h+='<div class="card"><div class="lab" style="margin-top:0">Business</div><div class="form"><label>Artist admin email<input class="input" id="cf-email" type="email" value="'+E(c.artistEmail||'arpitkshirsagar88@gmail.com')+'" readonly></label><label>WhatsApp number<input class="input" id="cf-phone" value="'+E(c.phone)+'"></label><label>UPI ID<input class="input" id="cf-upi" value="'+E(c.upi||'')+'" placeholder="name@upi"></label><label>UPI QR image<input class="input" type="file" accept="image/*" data-i="qr"></label><div class="lab">Razorpay server configuration</div><label>Razorpay Key ID<input class="input" id="cf-rp-key" value="'+E((c.razorpay||{}).keyId||'')+'" placeholder="rzp_live_…"></label><label>Create-order endpoint URL<input class="input" id="cf-rp-create" value="'+E((c.razorpay||{}).createOrderUrl||'')+'" placeholder="https://your-server/api/razorpay/order"></label><label>Verify-payment endpoint URL<input class="input" id="cf-rp-verify" value="'+E((c.razorpay||{}).verifyPaymentUrl||'')+'" placeholder="https://your-server/api/razorpay/verify"></label><p class="muted sm">Never put the Razorpay secret key in this browser app. The endpoint must create orders and verify signatures on your server.</p><div class="lab">Supabase connection</div><label>Project URL<input class="input" id="cf-supa-url" value="'+E((c.supabase||{}).url||'')+'" placeholder="https://project.supabase.co"></label><label>Anon / publishable key<input class="input" id="cf-supa-key" value="'+E((c.supabase||{}).anonKey||'')+'" placeholder="Public anon key only"></label><p class="muted sm">Supabase sync needs the SQL schema and Row Level Security policies supplied with this upgrade.</p>'+(c.qrBlob?'<img class="qr-prev" alt="QR" data-blob="'+c.qrBlob+'">':'')+'<div class="g2"><label>Timelapse +%<input class="input" id="cf-ax-time" type="number" min="0" value="'+c.addons.time+'"></label><label>Urgent express +%<input class="input" id="cf-ax-exp" type="number" min="0" value="'+c.addons.exp+'"></label></div><div class="g2"><label>Framing (₹)<input class="input" id="cf-ax-frame" type="number" min="0" value="'+c.addons.frame+'"></label><span></span></div><div class="g2"><label>Advance %<input class="input" id="cf-adv" type="number" min="0" max="100" value="'+c.advancePct+'"></label><label>Timeline<input class="input" id="cf-tl" value="'+E(c.timeline)+'"></label></div><label>Terms (har line ek point)<textarea class="input" id="cf-terms" rows="5">'+E(c.terms.join('\n'))+'</textarea></label></div><button class="btn gold sm tap" type="button" data-act="savebiz" style="margin-top:10px">Save karo</button></div>';
  h+='<div class="card"><div class="lab" style="margin-top:0">Rates (₹) · 0 ka matlab offer nahi</div><div class="rg"><span></span><b>Single</b><b>Couple</b>';
  ['Graphite','Polychromos'].forEach(function(m){AK.sizes.forEach(function(s){var r=c.rates[m][s]||[0,0];h+='<span>'+m.slice(0,4)+' '+s+'</span><input class="input" id="cf-r-'+m+'-'+s+'-0" type="number" min="0" value="'+r[0]+'" aria-label="'+m+' '+s+' single"><input class="input" id="cf-r-'+m+'-'+s+'-1" type="number" min="0" value="'+r[1]+'" aria-label="'+m+' '+s+' couple">'})});
  h+='</div><div class="lab">Best seller</div><div class="g2">'+['Graphite','Polychromos'].map(function(m){return '<label>'+m+'<select class="input" id="cf-best-'+m+'">'+AK.sizes.map(function(s){return '<option'+(c.best[m]===s?' selected':'')+'>'+s+'</option>'}).join('')+'</select></label>'}).join('')+'</div></div>';
  h+='<div class="card"><div class="lab" style="margin-top:0">Background detail % (paper size ke hisaab se)</div><div class="rg4">'+AK.sizes.map(function(s){return '<label>'+s+'<input class="input" id="cf-bg-'+s+'" type="number" min="0" max="100" value="'+(c.bg[s]||0)+'"></label>'}).join('')+'</div><p class="muted sm">Subject hamesha clear aur dominant rehta hai. Yeh sirf background ki detail control karta hai.</p><button class="btn gold sm tap" type="button" data-act="saverates">Rates aur background save karo</button></div>';
  h+='<div class="card"><div class="lab" style="margin-top:0">Admin PIN badlo</div><div class="inl"><input class="input" id="cf-pin" type="password" inputmode="numeric" placeholder="Naya PIN (4 se 8 digit)"><button class="btn ghost tap" type="button" data-act="savepin">Badlo</button></div></div>';
  h+='<div class="card"><div class="lab" style="margin-top:0">Data</div><p class="muted sm">Data is browser ke database mein save hota hai (photos aur videos ke saath). Doosre device par yeh nahi dikhega.</p><div class="acts"><button class="btn ghost sm tap" type="button" data-act="backup">Backup copy (JSON)</button><button class="btn ghost sm tap danger" type="button" data-act="factory">Sab kuch delete karo</button></div></div>';
  return h;
};
I.qr=function(el){
  var f=el.files[0];if(!f)return;
  AK.scale(f,900,0.92).then(function(b){return AK.putBlob(b,'qr')}).then(function(id){var old=D.cfg.qrBlob;D.cfg.qrBlob=id;return AK.saveCfg().then(function(){return AK.delBlobs([old])})}).then(function(){AK.toast('QR set ho gaya')});
};
A.savebiz=function(){
  var c=D.cfg;c.phone=AK.$('#cf-phone').value.trim()||c.phone;c.artistEmail='arpitkshirsagar88@gmail.com';c.upi=AK.$('#cf-upi').value.trim();c.razorpay={keyId:AK.$('#cf-rp-key').value.trim(),createOrderUrl:AK.$('#cf-rp-create').value.trim(),verifyPaymentUrl:AK.$('#cf-rp-verify').value.trim()};c.supabase={url:AK.$('#cf-supa-url').value.trim(),anonKey:AK.$('#cf-supa-key').value.trim()};AK._supa=null;c.advancePct=Math.max(0,Math.min(100,parseFloat(AK.$('#cf-adv').value)||0));c.timeline=AK.$('#cf-tl').value.trim();
  c.addons={time:Math.max(0,parseFloat(AK.$('#cf-ax-time').value)||0),exp:Math.max(0,parseFloat(AK.$('#cf-ax-exp').value)||0),frame:Math.max(0,parseFloat(AK.$('#cf-ax-frame').value)||0)};c.terms=AK.$('#cf-terms').value.split('\n').map(function(x){return x.trim()}).filter(Boolean);AK.saveCfg().then(function(){AK.toast('Save ho gaya')});
};
A.saverates=function(){
  var c=D.cfg;
  ['Graphite','Polychromos'].forEach(function(m){AK.sizes.forEach(function(s){c.rates[m][s]=[Math.max(0,parseFloat(AK.$('#cf-r-'+m+'-'+s+'-0').value)||0),Math.max(0,parseFloat(AK.$('#cf-r-'+m+'-'+s+'-1').value)||0)]});c.best[m]=AK.$('#cf-best-'+m).value});
  AK.sizes.forEach(function(s){c.bg[s]=Math.max(0,Math.min(100,parseFloat(AK.$('#cf-bg-'+s).value)||0))});
  AK.saveCfg().then(function(){AK.toast('Rates aur background detail save ho gaye')});
};
A.savepin=function(){
  var p=AK.$('#cf-pin').value;if(!/^\d{4,8}$/.test(p))return AK.toast('PIN 4 se 8 digit ka ho');
  hashPin(p).then(function(h){D.cfg.pinHash=h;return AK.saveCfg()}).then(function(){AK.$('#cf-pin').value='';AK.toast('PIN badal gaya')});
};
A.backup=function(){AK.copy(JSON.stringify({orders:D.orders,clients:D.clients,courses:D.courses,videos:D.videos.map(function(v){var x=Object.assign({},v);return x}),purchases:D.purchases,cfg:Object.assign({},D.cfg,{pinHash:null})}))};
A.factory=function(){AK.confirm({title:'Sab kuch delete karein?',text:'Saare orders, courses, videos aur settings <b>permanently</b> hat jaayenge.',ok:'Haan, sab delete',danger:true}).then(function(ok){if(ok)AK.dbClearAll().then(function(){try{sessionStorage.removeItem('ak-admin')}catch(e){}location.hash='#home';location.reload()})})};
A.rmex=function(){
  AK.confirm({title:'Example data hatayein?',text:'Example orders, courses aur payments hat jaayenge. Tumhara asli data safe rahega.',ok:'Haan, hatao'}).then(function(ok){
    if(!ok)return;
    var oi=D.orders.filter(function(o){return o.example}).map(function(o){return o.id}),cs=D.courses.filter(function(c){return c.example}),cid=cs.map(function(c){return c.id});
    var vs=D.videos.filter(function(v){return cid.indexOf(v.courseId)>-1}),ps=D.purchases.filter(function(p){return p.example}).map(function(p){return p.id});
    AK.del('purchases',ps).then(function(){return AK.del('videos',vs.map(function(v){return v.id}))}).then(function(){return AK.del('courses',cid)}).then(function(){return AK.deleteOrders(oi)}).then(function(){AK.toast('Example data hat gaya')});
  });
};

A.theme=function(el){D.cfg.theme=el.dataset.v;AK.applyTheme();AK.saveCfg().then(function(){AK.toast('Theme: '+el.dataset.v)})};
A.nsave=function(){
  var n={on:AK.$('#nt-on').checked,type:AK.$('#nt-type').value,title:AK.$('#nt-title').value.trim(),text:AK.$('#nt-text').value.trim(),from:AK.$('#nt-from').value,to:AK.$('#nt-to').value};
  if(n.on&&!n.title&&!n.text)return AK.toast('Title ya message daalo');
  D.cfg.notice=n;AK.saveCfg().then(function(){AK.toast(n.on?'Notice live hai':'Notice save hua, abhi inactive hai')});
};
A.nclear=function(){D.cfg.notice={on:false,type:'info',title:'',text:'',from:'',to:''};AK.saveCfg().then(function(){AK.toast('Notice clear ho gaya')})};
I.showup=function(el){
  var files=Array.prototype.slice.call(el.files);el.value='';if(!files.length)return;
  AK.busy=true;var chain=Promise.resolve();
  files.forEach(function(f){chain=chain.then(function(){return AK.scale(f,1400,.86).then(function(b){return AK.putBlob(b,'showcase')}).then(function(id){D.cfg.showcase=D.cfg.showcase||[];D.cfg.showcase.push({id:'s'+AK.uid(),blob:id,title:f.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ')})})})});
  chain.then(function(){AK.busy=false;return AK.saveCfg()}).then(function(){AK.toast(files.length+' photo(s) add ho gayi')}).catch(function(){AK.busy=false;AK.toast('Upload fail hua')});
};
A.showdel=function(el){
  var l=D.cfg.showcase||[],s=l.filter(function(x){return x.id===el.dataset.id})[0];if(!s)return;
  D.cfg.showcase=l.filter(function(x){return x.id!==s.id});AK.saveCfg().then(function(){return AK.delBlobs([s.blob])});
};
A.showreset=function(){var b=(D.cfg.showcase||[]).map(function(s){return s.blob});D.cfg.showcase=[];AK.saveCfg().then(function(){return AK.delBlobs(b)})};
})();
