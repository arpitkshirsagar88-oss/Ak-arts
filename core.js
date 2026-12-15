/* core.js: data layer (IndexedDB), pricing, image tools, shared UI helpers. Everything hangs off window.AK. */
(function(){
'use strict';
var AK=window.AK={D:{orders:[],clients:[],courses:[],videos:[],purchases:[],cfg:null},acts:{},inputs:{},views:{},subs:[],sizes:['A5','A4','A3','A2','A1']};
var STORES=['orders','clients','courses','videos','blobs','purchases','settings'];
var KP={clients:'phone',settings:'key'};
var idb=null,mem=null;
AK.persist=true;
/* Optional remote adapter. Configure Supabase URL + anon key in Admin settings and load supabase-js. Local IndexedDB remains the offline/test fallback. */
AK.remoteConfig=function(){return window.AK_PUBLIC_CONFIG&&window.AK_PUBLIC_CONFIG.supabase&&window.AK_PUBLIC_CONFIG.supabase.url?window.AK_PUBLIC_CONFIG.supabase:(AK.D.cfg&&AK.D.cfg.supabase)||{}};
AK.remoteReady=function(){var x=AK.remoteConfig();return !!(window.supabase&&x.url&&x.anonKey)};
AK.remoteClient=function(){if(!AK.remoteReady())return null;if(!AK._supa){var x=AK.remoteConfig();AK._supa=window.supabase.createClient(x.url,x.anonKey)}return AK._supa;};

/* ---------- small helpers ---------- */
AK.esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
AK.$=function(s,e){return (e||document).querySelector(s)};
AK.$$=function(s,e){return Array.prototype.slice.call((e||document).querySelectorAll(s))};
AK.uid=function(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)};
AK.money=function(n){return '₹'+Math.round(+n||0).toLocaleString('en-IN')};
AK.iso=function(){return new Date().toISOString()};
AK.fdate=function(s){var d=new Date(s);return isNaN(d)?'':d.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})};
AK.p10=function(p){return String(p||'').replace(/\D/g,'').slice(-10)};
AK.wa=function(phone,text){return 'https://wa.me/91'+AK.p10(phone)+(text?'?text='+encodeURIComponent(text):'')};
AK.sleep=function(ms){return new Promise(function(r){setTimeout(r,ms)})};

/* ---------- database ---------- */
AK.open=function(){
  return new Promise(function(res){
    function fb(){mem={};STORES.forEach(function(s){mem[s]=new Map()});AK.persist=false;res()}
    try{
      var r=indexedDB.open('ak-artworks-v1',1);
      r.onupgradeneeded=function(){var d=r.result;STORES.forEach(function(s){if(!d.objectStoreNames.contains(s))d.createObjectStore(s,{keyPath:KP[s]||'id'})})};
      r.onsuccess=function(){idb=r.result;res()};
      r.onerror=fb;r.onblocked=fb;
    }catch(e){fb()}
  });
};
function keyOf(s,v){return v[KP[s]||'id']}
function run(store,mode,fn){
  return new Promise(function(res,rej){
    var t=idb.transaction(store,mode),rq=fn(t.objectStore(store));
    t.oncomplete=function(){res(rq&&rq.result)};
    t.onerror=t.onabort=function(){rej(t.error)};
  });
}
AK.dbAll=function(s){var local=mem?Promise.resolve(Array.from(mem[s].values())):run(s,'readonly',function(o){return o.getAll()});var c=AK.remoteClient();if(!c)return local;return c.from('ak_records').select('payload').eq('store',s).then(function(r){if(r.error)throw r.error;var remote=(r.data||[]).map(function(x){return x.payload});return local.then(function(loc){var merged=new Map();loc.forEach(function(v){merged.set(keyOf(s,v),v)});remote.forEach(function(v){merged.set(keyOf(s,v),v)});var rows=Array.from(merged.values());return Promise.all(rows.map(function(v){return mem?(mem[s].set(keyOf(s,v),v),Promise.resolve()):run(s,'readwrite',function(o){return o.put(v)})})).then(function(){return rows})})}).catch(function(e){console.warn('Supabase read fallback:',e.message||e);return local})};
AK.dbGet=function(s,k){var local=mem?Promise.resolve(mem[s].get(k)):run(s,'readonly',function(o){return o.get(k)});var c=AK.remoteClient();if(!c)return local;return c.from('ak_records').select('payload').eq('store',s).eq('record_id',String(k)).maybeSingle().then(function(r){if(r.error)throw r.error;if(!r.data)return local;var v=r.data.payload;return (mem?(mem[s].set(keyOf(s,v),v),Promise.resolve()):run(s,'readwrite',function(o){return o.put(v)})).then(function(){return v})}).catch(function(){return local})};
AK.dbPut=function(s,v){var local=mem?(mem[s].set(keyOf(s,v),v),Promise.resolve()):run(s,'readwrite',function(o){return o.put(v)});return local.then(function(){return s==='blobs'?null:AK.syncRemote(s,v).catch(function(e){console.warn('Supabase sync pending:',e.message||e);});});};
AK.dbDelMany=function(s,keys){
  if(mem){keys.forEach(function(k){mem[s].delete(k)});return Promise.resolve()}
  return run(s,'readwrite',function(o){keys.forEach(function(k){o.delete(k)})});
};
AK.dbClearAll=function(){
  if(mem){STORES.forEach(function(s){mem[s].clear()});return Promise.resolve()}
  return Promise.all(STORES.map(function(s){return run(s,'readwrite',function(o){return o.clear()})}));
};
var CACHE={orders:1,clients:1,courses:1,videos:1,purchases:1};
AK.remoteTable=function(store){return ({orders:'ak_orders',clients:'ak_clients',courses:'ak_courses',videos:'ak_videos',purchases:'ak_purchases',settings:'ak_settings'})[store]||null};
AK.syncRemote=function(store,obj){var c=AK.remoteClient(),table=AK.remoteTable(store);if(!c||!table)return Promise.resolve();var id=store==='settings'?obj.key:(obj.id||obj.phone);var row={store:store,record_id:String(id),payload:obj,updated_at:new Date().toISOString()};return c.from(table).upsert(row,{onConflict:'store,record_id'}).then(function(r){if(r.error)throw r.error;});};
AK.load=function(){
  var D=AK.D;
  return Promise.all(['orders','clients','courses','videos','purchases','settings'].map(AK.dbAll)).then(function(a){
    D.orders=a[0];D.clients=a[1];D.courses=a[2];D.videos=a[3];D.purchases=a[4];
    var c=a[5].filter(function(r){return r.key==='cfg'})[0];D.cfg=c?c.value:null;
  });
};
AK.put=function(store,obj){
  return AK.dbPut(store,obj).then(function(){
    var arr=AK.D[store],k=KP[store]||'id',i=-1;
    for(var j=0;j<arr.length;j++)if(arr[j][k]===obj[k]){i=j;break}
    if(i>-1)arr[i]=obj;else arr.push(obj);
    AK.notify();
  });
};
AK.del=function(store,ids){
  ids=[].concat(ids);
  return AK.dbDelMany(store,ids).then(function(){
    var k=KP[store]||'id';AK.D[store]=AK.D[store].filter(function(x){return ids.indexOf(x[k])<0});
    AK.notify();
  });
};
AK.saveCfg=function(){return AK.dbPut('settings',{key:'cfg',value:AK.D.cfg}).then(AK.notify)};

/* live sync: same browser tabs share the database and refresh each other */
var bc=null;
try{bc=new BroadcastChannel('ak-sync');bc.onmessage=function(){AK.load().then(AK.emit)}}catch(e){}
AK.notify=function(){AK.emit();try{bc&&bc.postMessage(1)}catch(e){}};
AK.emit=function(){AK.subs.forEach(function(f){try{f()}catch(e){console.error(e)}})};

/* ---------- blobs ---------- */
var urls={};
AK.putBlob=function(blob,name){var id='b'+AK.uid();return AK.dbPut('blobs',{id:id,blob:blob,type:blob.type,name:name||''}).then(function(){var c=AK.remoteClient();if(!c)return id;return c.storage.from('ak-media').upload(id,blob,{contentType:blob.type||'application/octet-stream',upsert:true}).then(function(r){if(r.error)throw r.error;return id}).catch(function(e){console.warn('Cloud media upload unavailable; kept locally:',e.message||e);return id})})};
AK.delBlobs=function(ids){
  ids=ids.filter(Boolean);
  ids.forEach(function(i){if(urls[i]){urls[i].then(function(u){URL.revokeObjectURL(u)});delete urls[i]}});
  return ids.length?AK.dbDelMany('blobs',ids):Promise.resolve();
};
AK.blobUrl=function(id){
  if(!urls[id])urls[id]=AK.dbGet('blobs',id).then(function(r){if(r)return URL.createObjectURL(r.blob);var c=AK.remoteClient();if(!c)return '';return c.storage.from('ak-media').download(id).then(function(x){if(x.error)throw x.error;return URL.createObjectURL(x.data)}).catch(function(){return ''})});
  return urls[id];
};
AK.hydrate=function(root){
  AK.$$('[data-blob]',root).forEach(function(el){
    var id=el.getAttribute('data-blob');if(!id)return;
    AK.blobUrl(id).then(function(u){
      if(!u)return;
      if(el.tagName==='IMG'||el.tagName==='VIDEO')el.src=u;else el.style.backgroundImage='url("'+u+'")';
      el.classList.add('loaded');
    });
  });
};

/* ---------- pricing and background detail ---------- */
AK.avail=function(m){var r=AK.D.cfg.rates[m]||{};return AK.sizes.filter(function(s){return r[s]&&r[s][0]>0})};
AK.quote=function(m,size,persons,ad){
  var c=AK.D.cfg,r=(c.rates[m]||{})[size];if(!r||!r[0]||!r[1])return null;
  persons=Math.max(1,parseInt(persons,10)||1);ad=ad||{};var lines=[],run,v;
  if(persons===1){run=r[0];lines.push([m+' '+size+' · Single',run])}
  else{
    run=r[1];lines.push([m+' '+size+' · Couple',r[1]]);
    if(persons>2){var ex=Math.round((persons-2)*r[0]*0.5);run+=ex;lines.push([(persons-2)+' extra '+(persons===3?'face':'faces')+' (½ of single)',ex])}
  }
  var base=run,ax=c.addons||{time:20,exp:30,frame:600};
  if(ad.bg){v=Math.round(run*AK.bgPct(size)/100);lines.push(['Detailed background (+'+AK.bgPct(size)+'%)',v]);run+=v}
  if(ad.time){v=Math.round(run*ax.time/100);lines.push(['Timelapse video (+'+ax.time+'%)',v]);run+=v}
  if(ad.exp){v=Math.round(run*ax.exp/100);lines.push(['Urgent express (+'+ax.exp+'%)',v]);run+=v}
  if(ad.frame){lines.push(['Framing',ax.frame]);run+=ax.frame}
  return {lines:lines,total:Math.round(run),base:Math.round(base)};
};
AK.bgPct=function(size){var v=AK.D.cfg.bg[size];return v==null?0:v};
AK.isAdmin=function(){try{return sessionStorage.getItem('ak-admin')==='1'}catch(e){return false}};

/* ---------- images ---------- */
function loadImg(blob){return new Promise(function(res,rej){var u=URL.createObjectURL(blob),i=new Image();i.onload=function(){res({img:i,url:u})};i.onerror=function(){URL.revokeObjectURL(u);rej(new Error('img'))};i.src=u})}
AK.analyze=function(blob){
  return loadImg(blob).then(function(o){
    var w=o.img.naturalWidth,h=o.img.naturalHeight,s=Math.min(1,200/Math.max(w,h)),c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(w*s));c.height=Math.max(1,Math.round(h*s));
    var g=c.getContext('2d');g.drawImage(o.img,0,0,c.width,c.height);
    var d=g.getImageData(0,0,c.width,c.height).data,n=c.width*c.height,sum=0,sq=0;
    for(var i=0;i<d.length;i+=4){var y=.299*d[i]+.587*d[i+1]+.114*d[i+2];sum+=y;sq+=y*y}
    var m=sum/n,sd=Math.sqrt(Math.max(0,sq/n-m*m));URL.revokeObjectURL(o.url);
    return {w:w,h:h,bright:Math.round(m),contrast:Math.round(sd)};
  });
};
AK.checks=function(a){
  if(!a)return [];
  var mn=Math.min(a.w,a.h);
  return [
    {k:'Resolution',lv:mn>=1500?'good':mn>=900?'warn':'bad',t:a.w+'×'+a.h+(mn>=1500?' · sharp':mn>=900?' · acceptable':' · low, may look soft')},
    {k:'Lighting',lv:a.bright<60?'bad':(a.bright<80||a.bright>200)?'warn':'good',t:a.bright<80?'Too dark':a.bright>200?'Too bright':'Good lighting'},
    {k:'Contrast',lv:a.contrast<35?'warn':'good',t:a.contrast<35?'Flat, shadows are weak':'Details are clear'}
  ];
};
AK.scale=function(blob,max,q){
  return loadImg(blob).then(function(o){
    var w=o.img.naturalWidth,h=o.img.naturalHeight,s=Math.min(1,max/Math.max(w,h)),c=document.createElement('canvas');
    c.width=Math.round(w*s);c.height=Math.round(h*s);c.getContext('2d').drawImage(o.img,0,0,c.width,c.height);URL.revokeObjectURL(o.url);
    return new Promise(function(res){c.toBlob(function(b){res(b||blob)},'image/jpeg',q||0.85)});
  }).catch(function(){return blob});
};
AK.videoThumb=function(file){
  return new Promise(function(res){
    var v=document.createElement('video'),u=URL.createObjectURL(file),done=false;
    function fin(b){if(done)return;done=true;URL.revokeObjectURL(u);res(b)}
    v.muted=true;v.preload='metadata';v.playsInline=true;
    v.onloadeddata=function(){try{v.currentTime=Math.min(1,(v.duration||2)*0.1)}catch(e){fin(null)}};
    v.onseeked=function(){
      try{var c=document.createElement('canvas'),w=Math.min(480,v.videoWidth||480);c.width=w;c.height=Math.round(w*(v.videoHeight||270)/(v.videoWidth||480));
        c.getContext('2d').drawImage(v,0,0,c.width,c.height);c.toBlob(function(b){fin(b)},'image/jpeg',0.8)}catch(e){fin(null)}
    };
    v.onerror=function(){fin(null)};
    setTimeout(function(){fin(null)},6000);
    v.src=u;
  });
};

/* ---------- UI: toast, sheet, confirm, ripple, copy ---------- */
var tt;
AK.toast=function(t){var e=AK.$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(tt);tt=setTimeout(function(){e.classList.remove('show')},2300)};
function openOv(id,html,cls){
  var ov=AK.$(id);ov.classList.remove('closing');ov.hidden=false;
  var sh=AK.$('.sheet',ov);sh.className='sheet'+(cls?' '+cls:'');sh.innerHTML=html;sh.scrollTop=0;AK.hydrate(sh);document.body.classList.add('noscroll');
}
function closeOv(id){
  var ov=AK.$(id);if(ov.hidden)return;ov.classList.add('closing');
  setTimeout(function(){ov.hidden=true;ov.classList.remove('closing');AK.$('.sheet',ov).innerHTML='';if(AK.$('#ov').hidden&&AK.$('#ov2').hidden)document.body.classList.remove('noscroll')},220);
}
AK.sheet=function(html,cls){openOv('#ov',html,cls)};
AK.sheetSet=function(html){var sh=AK.$('#ov .sheet'),y=sh.scrollTop;sh.innerHTML=html;sh.scrollTop=y;AK.hydrate(sh)};
AK.closeSheet=function(){
  var v=AK.$('#ov video');if(v)try{v.pause()}catch(e){}
  closeOv('#ov');
};
AK.confirm=function(o){
  return new Promise(function(res){
    openOv('#ov2','<h3 class="sh-t">'+AK.esc(o.title)+'</h3><p class="muted">'+o.text+'</p><div class="acts end"><button class="btn ghost" type="button" data-cf="0">Cancel</button><button class="btn '+(o.danger?'red':'gold')+'" type="button" data-cf="1">'+AK.esc(o.ok||'Yes')+'</button></div>','small');
    function h(e){var b=e.target.closest('[data-cf]');if(!b&&e.target.id!=='ov2')return;AK.$('#ov2').removeEventListener('click',h);closeOv('#ov2');res(!!b&&b.dataset.cf==='1')}
    AK.$('#ov2').addEventListener('click',h);
  });
};
AK.copy=function(text){
  function fb(){var ta=document.createElement('textarea');ta.value=text;ta.style.cssText='position:fixed;opacity:0';document.body.appendChild(ta);ta.select();var ok=false;try{ok=document.execCommand('copy')}catch(e){}ta.remove();AK.toast(ok?'Copied':'Select and copy manually')}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(function(){AK.toast('Copied')},fb);else fb();
};
document.addEventListener('pointerdown',function(e){
  var t=e.target.closest('.tap');if(!t||t.disabled)return;
  var r=t.getBoundingClientRect(),s=document.createElement('span'),d=Math.max(r.width,r.height)*1.6;
  s.className='rip';s.style.cssText='width:'+d+'px;height:'+d+'px;left:'+(e.clientX-r.left-d/2)+'px;top:'+(e.clientY-r.top-d/2)+'px';
  t.appendChild(s);setTimeout(function(){s.remove()},650);
});
})();
