
(function(){
'use strict';
var NTFY=window.__RELAY||'https://ntfy.sh/';
function $(i){return document.getElementById(i)}
var RELAYU='https://tvrelay.djonesandres.workers.dev';
function relayTok(){return String(ls('rtok')||'').trim()}
function okFileUrl(u){u=String(u);return /^https:\/\/ntfy\.sh\/file\/[A-Za-z0-9._-]+$/.test(u)||/^https:\/\/tvrelay\.djonesandres\.workers\.dev\/f\/[a-f0-9]{32}$/.test(u)}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){}return null}
var enc=new TextEncoder(),dec=new TextDecoder(),subtle=window.crypto&&window.crypto.subtle;
function b64u(buf){var s='',b=new Uint8Array(buf);for(var i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function unb64u(s){s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';var r=atob(s),b=new Uint8Array(r.length);for(var i=0;i<r.length;i++)b[i]=r.charCodeAt(i);return b}
function hex(buf){return Array.prototype.map.call(new Uint8Array(buf),function(x){return('0'+x.toString(16)).slice(-2)}).join('')}
function two(n){return n<10?'0'+n:''+n}
function stamp(sec){var d=new Date(sec*1000),h=d.getHours();return(h%12||12)+':'+two(d.getMinutes())+' '+(h<12?'AM':'PM')}
function dayName(sec){var d=new Date(sec*1000),n=new Date();if(d.toDateString()===n.toDateString())return'Today';var y=new Date(n.getTime()-864e5);if(d.toDateString()===y.toDateString())return'Yesterday';return d.toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'})}
function rid(){return b64u(crypto.getRandomValues(new Uint8Array(9)))}
function sleep(ms){return new Promise(function(r){setTimeout(r,ms)})}
function nowSec(){return Math.floor(Date.now()/1000)}

/* ---- the secret key: kept in the link (after the #) AND on this phone, so the saved icon never loses it ---- */
var P={};location.hash.replace(/^#/,'').split('&').forEach(function(p){var i=p.indexOf('=');if(i>0){try{P[p.slice(0,i)]=decodeURIComponent(p.slice(i+1))}catch(e){}}});
function keyFrom(s){return(s||'').toLowerCase().replace(/[^a-z0-9]/g,'')}
var KEY=keyFrom(P.k);
if(KEY.length>=20){ls('xk',KEY);if(P.n&&!ls('xtv_set'))ls('xtv',P.n)}else KEY=ls('xk')||'';
var TVNAME=ls('xtv')||'TV',me=ls('xn')||'',EMO=ls('xe')||'',PH=ls('xph')||'',MS=+ls('xms')||0,MC=(ls('xmc')===null||ls('xmc')===undefined)?-1:+ls('xmc'),SH=ls('xshare')!=='0',DEV=ls('xd');if(!DEV){DEV=rid();ls('xd',DEV)}
var S={rr:ls('xrr')!=='0',keep:+ls('xkeep')||365,bg:+ls('xbg')||0,theme:ls('xtheme')||'auto',icon:ls('xicon')||'glass'};
var NTOPIC='',aes=null,TOPIC='',H={},tvSeen=0,tvAck=0,checkUntil=0,lastPing=0,es=null,lastId='',lastData=0,errs=0,started=false,firstLoad=true,reason='';
var box=$('msgs'),t=$('t'),sb=$('s');

/* keep the key in the address even if the page was opened without it: "Add to Home Screen" then saves a link that always works */
function linkNow(){return location.origin+location.pathname+'#k='+KEY+'&n='+encodeURIComponent(TVNAME)}
if(KEY){try{history.replaceState(null,'',location.pathname+location.search+'#k='+KEY+'&n='+encodeURIComponent(ls('xtv')||'TV'))}catch(e){}}

/* ---- look: light / dark / icon ---- */
function effTheme(){return S.theme==='auto'?(window.matchMedia&&matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'):S.theme}
function applyLook(){
 var r=document.documentElement;if(S.theme==='auto')r.removeAttribute('data-theme');else r.setAttribute('data-theme',S.theme);
 var m=effTheme(),ic='icons/'+S.icon+'-'+m+'-180.png',ic5='icons/'+S.icon+'-'+m+'-512.png';
 $('ati').setAttribute('href',ic);$('fav').setAttribute('href',ic);
 $('tc').setAttribute('content',m==='light'?'#f6f7fa':'#101a2c');
 box.className='bg'+S.bg;box.id='msgs';
 try{var mf={name:'TV Chat',short_name:'TV Chat',start_url:KEY?linkNow():location.href,scope:location.origin+location.pathname,display:'standalone',background_color:m==='light'?'#ffffff':'#0b1220',theme_color:m==='light'?'#f6f7fa':'#101a2c',icons:[{src:new URL(ic,location.href).href,sizes:'180x180',type:'image/png'},{src:new URL(ic5,location.href).href,sizes:'512x512',type:'image/png',purpose:'any'}]};
  if(window.__mfu)URL.revokeObjectURL(window.__mfu);window.__mfu=URL.createObjectURL(new Blob([JSON.stringify(mf)],{type:'application/manifest+json'}));$('mf').setAttribute('href',window.__mfu)}catch(e){}
}
if(window.matchMedia){try{matchMedia('(prefers-color-scheme: light)').addEventListener('change',applyLook)}catch(e){}}

/* ---- fill the whole screen, also with the keyboard open (no strip at the bottom) ---- */
var app=$('app');
function fit(){var v=window.visualViewport,full=Math.max(window.innerHeight||0,document.documentElement.clientHeight||0,screen&&screen.height||0);
 var kbUp=!!(v&&document.activeElement&&/^(TEXTAREA|INPUT)$/.test(document.activeElement.tagName)&&v.height<full-120);
 if(v&&kbUp){app.style.bottom='auto';app.style.height=v.height+'px';app.style.top=v.offsetTop+'px';$('bar').className='kb'}
 else{app.style.top='0';app.style.bottom='';app.style.height='';$('bar').className=''}   /* v330 v332: keyboard closed = the bar sits right on the bottom edge (the height comes from the CSS) */
 window.scrollTo(0,0)}
if(window.visualViewport){visualViewport.addEventListener('resize',fit);visualViewport.addEventListener('scroll',fit)}
window.addEventListener('orientationchange',function(){setTimeout(fit,300)});
t.addEventListener('focus',function(){$('bar').className='kb';setTimeout(function(){fit();box.scrollTop=box.scrollHeight},120);setTimeout(function(){fit();box.scrollTop=box.scrollHeight},400)});
try{var dr335=ls('xdraft');if(dr335&&!t.value){t.value=dr335;setTimeout(function(){try{t.dispatchEvent(new Event('input'))}catch(e){}},0)}}catch(e){}
t.addEventListener('input',function(){ls('xdraft',t.value?t.value:null)});
t.addEventListener('blur',function(){$('bar').className='';setTimeout(fit,60);setTimeout(fit,350);setTimeout(fit,800)});
document.addEventListener('visibilitychange',function(){if(!document.hidden)setTimeout(fit,200)});window.addEventListener('pageshow',function(){setTimeout(fit,200)});
document.addEventListener('touchmove',function(e){if(!e.target.closest('#msgs,.sheet'))e.preventDefault()},{passive:false});

/* v332: like iMessage: one to three emoji on their own are shown big without a bubble */
function jumbo(x){try{var s=String(x||'').replace(/\s+/g,'');if(!s||s.length>40)return false;return /^(?:\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}])*){1,3}$/u.test(s)}catch(e){return false}}
/* v332: an arrow to jump back to the newest message after scrolling up */
var jb=document.createElement('button');jb.id='jump';jb.type='button';jb.setAttribute('aria-label','Jump to latest');jb.textContent='\u2193';app.appendChild(jb);
function jumpShow(){jb.style.display=(box.scrollHeight-box.scrollTop-box.clientHeight>320&&box.style.display!=='none')?'flex':'none'}
box.addEventListener('scroll',jumpShow,{passive:true});
jb.addEventListener('click',function(){try{box.scrollTo({top:box.scrollHeight,behavior:'smooth'})}catch(e){box.scrollTop=box.scrollHeight}jb.style.display='none'});
var FTOPIC='';
async function init(){
 var kb=await subtle.digest('SHA-256',enc.encode('enc:'+KEY));
 aes=await subtle.importKey('raw',kb,'AES-GCM',false,['encrypt','decrypt']);
 TOPIC='xv1-'+hex(await subtle.digest('SHA-256',enc.encode('topic:'+KEY))).slice(0,40);
 NTOPIC='xn-'+hex(await subtle.digest('SHA-256',enc.encode('notify:'+KEY))).slice(0,40);
 FTOPIC='xf-'+hex(await subtle.digest('SHA-256',enc.encode('file:'+KEY))).slice(0,40);
}
async function seal(o){var iv=crypto.getRandomValues(new Uint8Array(12));var ct=await subtle.encrypt({name:'AES-GCM',iv:iv},aes,enc.encode(JSON.stringify(o)));var all=new Uint8Array(12+ct.byteLength);all.set(iv,0);all.set(new Uint8Array(ct),12);return b64u(all)}
async function unseal(str){try{var b=unb64u(String(str).trim());var pt=await subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},aes,b.slice(12));return JSON.parse(dec.decode(pt))}catch(e){return null}}


/* ---- v292: photos and GIFs at full quality: scrambled file on the relay's file store, kept on this phone ---- */
async function sealBytes(u8){var iv=crypto.getRandomValues(new Uint8Array(12));var ct=await subtle.encrypt({name:'AES-GCM',iv:iv},aes,u8);var all=new Uint8Array(12+ct.byteLength);all.set(iv,0);all.set(new Uint8Array(ct),12);return all}
async function unsealBytes(buf){var b=new Uint8Array(buf);return new Uint8Array(await subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},aes,b.slice(12)))}
var IDBP=null;function idb(){return IDBP||(IDBP=new Promise(function(ok,no){var r=indexedDB.open('tvchatfiles',1);r.onupgradeneeded=function(){r.result.createObjectStore('f')};r.onsuccess=function(){ok(r.result)};r.onerror=function(){no(r.error)}}))}
function idbPut(k,v){return idb().then(function(db){return new Promise(function(ok,no){var tx=db.transaction('f','readwrite');tx.objectStore('f').put(v,k);tx.oncomplete=ok;tx.onerror=no})})}
function idbGet(k){return idb().then(function(db){return new Promise(function(ok,no){var q=db.transaction('f').objectStore('f').get(k);q.onsuccess=function(){ok(q.result)};q.onerror=no})})}
var FU={};
function showBig(src){var ov=document.createElement('div');ov.style.cssText='position:fixed;left:0;top:0;right:0;bottom:0;background:rgba(0,0,0,.92);z-index:99;display:flex;align-items:center;justify-content:center';var i=document.createElement('img');i.src=src;i.style.cssText='max-width:100%;max-height:100%';ov.appendChild(i);ov.onclick=function(){document.body.removeChild(ov)};document.body.appendChild(ov)}
function fileImg(m){var el=document.createElement('img');el.className='pimg';var k=TOPIC+':'+m.id;
 var done=function(u){el.src=u;el.onclick=function(e){e.stopPropagation();showBig(u)}};
 if(FU[k])done(FU[k]);else idbGet(k).then(function(b){if(b){FU[k]=URL.createObjectURL(b);done(FU[k])}else{el.alt='Photo no longer available';el.style.minHeight='40px'}}).catch(function(){});
 return el}
function loadImgFile(f){return new Promise(function(ok,no){var u=URL.createObjectURL(f),im=new Image();im.onload=function(){URL.revokeObjectURL(u);ok(im)};im.onerror=function(){URL.revokeObjectURL(u);no(new Error('open'))};im.src=u})}
async function prepFile(f){
 var isGif=/gif/i.test(f.type)||/\.gif$/i.test(f.name),blob=f;
 try{if(!isGif){var im=await loadImgFile(f),s=Math.min(1,2048/Math.max(im.width,im.height)),cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(im.width*s));cv.height=Math.max(1,Math.round(im.height*s));cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);blob=await new Promise(function(ok){cv.toBlob(ok,'image/jpeg',.85)});if(!blob)throw new Error('x')}}
 catch(e){alert('Could not open that photo.');return}
 if(blob.size>14000000){alert('That file is too big (14 MB is the most).');return}
 var o={id:rid(),f:'p',d:DEV,n:me,x:isGif?'GIF':'\uD83D\uDCF7 Photo',fi:1,k:isGif?'gif':'jpg',ts:nowSec(),st:0};
 try{await idbPut(TOPIC+':'+o.id,blob)}catch(e){alert('This browser cannot keep pictures.');return}
 H[o.id]=o;render();box.scrollTop=box.scrollHeight;save();sendFile(o,blob)}
async function sendFile(m,blob){
 var url=m.u;
 try{if(!url){var enc2=await sealBytes(new Uint8Array(await blob.arrayBuffer()));
   var r=await fetch(NTFY+FTOPIC,{method:'PUT',body:enc2,headers:{'Filename':'f.bin'}});
   if(!r.ok)throw new Error('upload '+r.status);var j=await r.json();url=j&&j.attachment&&j.attachment.url;if(!url)throw new Error('no link');m.u=url}}
 catch(e){m.st=-1;reason='The picture could not be uploaded';save();render();return}
 var body=await seal({t:'fi',id:m.id,f:'p',d:DEV,n:me,ts:m.ts,u:url,k:m.k,x:m.x}),code=-1;
 for(var i=0;i<4;i++){code=await pushRaw(body);if(code===200)break;await sleep(code===429?4000:700*(i+1))}
 if(code===200){if(m.st<1)m.st=1;reason=''}else{m.st=-1;reason=code===429?'The message relay is busy, wait a minute':(code===-1?'No connection':'The relay refused ('+code+')')}
 save();render()}
async function recvFile(o,ntime){
 var gif=o.k==='gif',m={id:o.id,f:o.f,d:o.d||'',n:String(o.n||'').slice(0,20),x:gif?'GIF':'\uD83D\uDCF7 Photo',fi:1,k:gif?'gif':'jpg',ts:+o.ts||ntime,st:o.d===DEV?1:0};
 H[o.id]=m;
 try{if(!okFileUrl(o.u))throw new Error('link');var r=await fetch(o.u);if(!r.ok)throw new Error('gone');var plain=await unsealBytes(await r.arrayBuffer());await idbPut(TOPIC+':'+o.id,new Blob([plain],{type:gif?'image/gif':'image/jpeg'}))}
 catch(e){m.gone=1;m.x='\uD83D\uDCF7 Photo (could not load, it was sent more than 3 hours ago)';m.fi=0}
 if(o.f==='tv'){fire(env('d',{ref:o.id}));if(!document.hidden&&S.rr)fire(env('r',{ref:o.id}));else if(document.hidden)m.unr=1}
 save();render()}


/* ---- v299: videos and big files too: a file goes in pieces of 12 MB, the TV and this page put them back together ---- */
var VK={mp4:'video/mp4',m4v:'video/mp4',mov:'video/quicktime',webm:'video/webm',mkv:'video/x-matroska','3gp':'video/3gpp'};
function isVid(k){return !!VK[k]}
function fileKind(f){var n=(f.name||'').toLowerCase(),e=n.indexOf('.')>=0?n.split('.').pop():'';if(/gif/i.test(f.type)||e==='gif')return 'gif';if(/^video\//i.test(f.type)||VK[e]){if(VK[e])return e;if(/quicktime/i.test(f.type))return 'mov';if(/webm/i.test(f.type))return 'webm';return 'mp4'}return 'jpg'}
function fileImg(m){var vid=isVid(m.k),el=document.createElement(vid?'video':'img');el.className='pimg';el.style.maxHeight='260px';var k=TOPIC+':'+m.id;
 if(vid){el.controls=true;el.setAttribute('playsinline','');el.preload='metadata'}
 var done=function(u){el.src=u;if(!vid)el.onclick=function(e){e.stopPropagation();showBig(u)}};
 if(FU[k])done(FU[k]);else idbGet(k).then(function(b){if(b){FU[k]=URL.createObjectURL(b);done(FU[k])}else{el.alt='No longer available';el.style.minHeight='40px'}}).catch(function(){});
 return el}
async function prepFile(f){
 var kind=fileKind(f),isGif=kind==='gif',vid=isVid(kind),blob=f;
 try{if(!isGif&&!vid){var im=await loadImgFile(f),s=Math.min(1,2048/Math.max(im.width,im.height)),cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(im.width*s));cv.height=Math.max(1,Math.round(im.height*s));cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);blob=await new Promise(function(ok){cv.toBlob(ok,'image/jpeg',.85)});if(!blob)throw new Error('x')}}
 catch(e){alert('Could not open that photo.');return}
 var big=relayTok()?60000000:(vid?40000000:14000000);if((vid||isGif)&&blob.size>big){alert('That file is too big ('+Math.round(big/1000000)+' MB is the most'+(relayTok()?'':'. Add your relay password in Settings for 60 MB')+').');return}
 if(!vid&&!isGif&&blob.size>14000000){alert('That photo is too big (14 MB is the most).');return}
 if(blob.size>LIM-used()){alert('Too big for what is left today ('+mb(Math.max(0,LIM-used()))+'). Resets in '+resets()+'.');return}
 var o={id:rid(),f:'p',d:DEV,n:me,x:vid?'\uD83C\uDFAC Video':(isGif?'GIF':'\uD83D\uDCF7 Photo'),fi:1,k:kind,sz:blob.size,ts:nowSec(),st:0};use(o.id,blob.size,'p');
 try{await idbPut(TOPIC+':'+o.id,blob)}catch(e){alert('This browser cannot keep this file.');return}
 H[o.id]=o;render();box.scrollTop=box.scrollHeight;save();sendFile(o,blob)}
async function sendFile(m,blob){
 var urls=m.us;
 try{if(!urls){urls=[];var P=10000000;for(var off=0;off<blob.size;off+=P){var part=blob.slice(off,Math.min(blob.size,off+P));var enc2=await sealBytes(new Uint8Array(await part.arrayBuffer()));var url=null,err='';
   for(var tr=0;tr<3&&!url;tr++){try{var tk=relayTok();var r=tk?await fetch(RELAYU+'/up',{method:'PUT',body:enc2,headers:{'X-Token':tk}}):await fetch(NTFY+FTOPIC,{method:'PUT',body:enc2,headers:{'Filename':'f.bin'}});if(!r.ok){err='upload '+r.status+(r.status===401?' (wrong relay password)':'');if(r.status===413||r.status===401)break;await sleep(1500);continue}var j=await r.json();url=tk?(j&&j.url):(j&&j.attachment&&j.attachment.url);if(!url)err='no link'}catch(e2){err=String(e2&&e2.message||e2);await sleep(1500)}}
   if(!url)throw new Error(err||'upload failed');urls.push(url)}
  m.us=urls;m.u=urls[0]}}
 catch(e){m.st=-1;reason=/401/.test(String(e&&e.message||e))?'The relay password in Settings is wrong.':/413/.test(String(e&&e.message||e))?(relayTok()?'That file piece was too big for the relay.':'The free message relay is full for your Wi-Fi right now. Add your relay password in Settings, or wait a few hours.'):'The file could not be uploaded ('+String(e&&e.message||e).slice(0,60)+')';save();render();return}
 var body=await seal({t:'fi',id:m.id,f:'p',d:DEV,n:me,ts:m.ts,u:urls[0],us:urls,k:m.k,sz:m.sz,x:m.x}),code=-1;
 for(var i=0;i<4;i++){code=await pushRaw(body);if(code===200)break;await sleep(code===429?4000:700*(i+1))}
 if(code===200){if(m.st<1)m.st=1;reason=''}else{m.st=-1;reason=code===429?'The message relay is busy, wait a minute':(code===-1?'No connection':'The relay refused ('+code+')')}
 save();render()}
async function recvFile(o,ntime){
 var kind=String(o.k||'jpg');if(kind!=='gif'&&kind!=='jpg'&&!VK[kind])kind='jpg';
 var vid=isVid(kind),m={id:o.id,f:o.f,d:o.d||'',n:String(o.n||'').slice(0,20),x:vid?'\uD83C\uDFAC Video':(kind==='gif'?'GIF':'\uD83D\uDCF7 Photo'),fi:1,k:kind,ts:+o.ts||ntime,st:o.d===DEV?1:0};
 H[o.id]=m;
 try{var us=Array.isArray(o.us)&&o.us.length?o.us.slice(0,6):[o.u],parts=[];
  for(var i=0;i<us.length;i++){if(!okFileUrl(us[i]))throw new Error('link');var r=await fetch(us[i]);if(!r.ok)throw new Error('gone');parts.push(await unsealBytes(await r.arrayBuffer()))}
  await idbPut(TOPIC+':'+o.id,new Blob(parts,{type:vid?VK[kind]:(kind==='gif'?'image/gif':'image/jpeg')}))}
 catch(e){m.gone=1;m.x=(vid?'\uD83C\uDFAC Video':'\uD83D\uDCF7 Photo')+' (could not load, it was sent more than 3 hours ago)';m.fi=0}
 if(!m.gone&&Math.floor(m.ts/86400)===Math.floor(Date.now()/864e5)){m.sz=parts.reduce(function(s,p){return s+p.byteLength},0);use(o.id,m.sz,'tv')}
 if(o.f==='tv'){fire(env('d',{ref:o.id}));if(!document.hidden&&S.rr)fire(env('r',{ref:o.id}));else if(document.hidden)m.unr=1}
 save();render()}

/* ---- history on this phone (the relay only keeps 12 hours) ---- */
function load(){try{JSON.parse(ls('xh'+TOPIC)||'[]').forEach(function(m){H[m.id]=m})}catch(e){}tvSeen=+ls('xseen'+TOPIC)||0;prune()}
function save(){var a0=null;var a=Object.keys(H).map(function(k){return H[k]}).sort(function(x,y){return x.ts-y.ts}).slice(-400);var pk=0;for(var pi=a.length-1;pi>=0;pi--){if(a[pi].img){pk++;if(pk>8)delete a[pi].img}}try{ls('xh'+TOPIC,JSON.stringify(a))}catch(e){}}
function BIN(){try{return JSON.parse(ls('xbin'+TOPIC)||'[]')}catch(e){return[]}}
function toBin(ms){var b=BIN(),n=nowSec();ms.forEach(function(m){b.push({d:n,m:m})});ls('xbin'+TOPIC,JSON.stringify(b.slice(-200)))}
function prune(){var cut=nowSec()-S.keep*86400,ch=0;Object.keys(H).forEach(function(k){if(H[k].ts<cut){delete H[k];ch=1}});
 var old=nowSec()-30*86400,b=BIN(),nb=b.filter(function(x){return x.d>old});if(nb.length!==b.length)ls('xbin'+TOPIC,JSON.stringify(nb));if(ch)save()}
function DEL(){try{return JSON.parse(ls('xdel'+TOPIC)||'[]')}catch(e){return[]}}
function delId(ids){ls('xdel'+TOPIC,JSON.stringify(DEL().concat(ids).slice(-800)))}
function gone(id){return DEL().indexOf(id)>=0}

/* ---- is the TV there? ---- */
function online(){var n=nowSec();return(tvAck&&n-tvAck<240)||(tvSeen&&n-tvSeen<1380)}
function paintStatus(){
 var el=$('st'),now=Date.now();
 if(!KEY||!aes){el.textContent='';return}
 var tp=Object.keys(typers).map(function(k){return typers[k]}).filter(function(x){return x.u>now});
 if(tp.length){el.textContent=(tp.length>1?'Several people are':tp[0].n+' is')+' typing\u2026';return}
 if(online())el.innerHTML='<span class="dot on"></span>Online<br>\uD83D\uDD12 Encrypted';
 else if(now<checkUntil)el.innerHTML='<span class="dot wait"></span>Checking\u2026 \u00B7 \uD83D\uDD12 Encrypted';
 else el.innerHTML='<span class="dot"></span>Offline'+(tvSeen?' \u00B7 last seen '+(dayName(tvSeen)==='Today'?'':dayName(tvSeen)+' ')+stamp(tvSeen):'');
}
function setAvatar(el,photo,emoji,fallback){el.textContent='';if(photo){var i=document.createElement('img');i.src='data:image/jpeg;base64,'+photo;el.appendChild(i)}else el.textContent=emoji||fallback}

/* ---- the chat ---- */
function rcText(m){
 if(m.st===-1)return[(reason?reason+'. ':'')+'Not Delivered \u00B7 tap to resend',1];
 if(m.st===0)return['Sending\u2026',0];
 if(m.st===1)return['Sent '+stamp(m.ts)+(online()?'':' \u00B7 waiting for the TV'),0];
 if(m.st===2)return['Delivered '+stamp(m.t2||m.ts),0];
 if(m.st===3)return['Read '+stamp(m.t3||m.t2||m.ts),0];
 return['',0];
}
var PCS={};var replying=null,typers={},lastTyped=0,srchQ='';
function quoteOf(m){return m&&m.rq?m.rq:''}
function fillText(b,s){
 var re=/(https?:\/\/[^\s]+|@[A-Za-z0-9_]{2,20})/g,last=0,mm;s=String(s);
 while((mm=re.exec(s))){if(mm.index>last)b.appendChild(document.createTextNode(s.slice(last,mm.index)));
  var w=mm[0];if(w.charAt(0)==='@'){var u=document.createElement('b');u.textContent=w;b.appendChild(u)}
  else{var tail='';while(/[.,!?)]$/.test(w)){tail=w.slice(-1)+tail;w=w.slice(0,-1)}var a=document.createElement('a');a.href=w;a.target='_blank';a.rel='noopener noreferrer';a.style.color='inherit';a.style.textDecoration='underline';a.textContent=w;a.addEventListener('touchstart',function(e){e.stopPropagation()},{passive:true});b.appendChild(a);if(tail)b.appendChild(document.createTextNode(tail))}
  last=mm.index+mm[0].length}
 if(last<s.length)b.appendChild(document.createTextNode(s.slice(last)))}
function render(){
 var list=Object.keys(H).map(function(k){return H[k]}).sort(function(a,b){return a.ts-b.ts});
 if(srchQ){var qq=srchQ.toLowerCase();list=list.filter(function(m){return !m.un&&String(m.x||'').toLowerCase().indexOf(qq)>=0})}
 var near=box.scrollHeight-box.scrollTop-box.clientHeight<90,mine=null;
 for(var i=list.length-1;i>=0;i--)if(list[i].d===DEV){mine=list[i];break}
 box.textContent='';var ecl=document.createElement('div');ecl.className='day';ecl.textContent='\uD83D\uDD12 Encrypted';box.appendChild(ecl);
 if(!list.length){var e=document.createElement('div');e.id='empty';e.textContent='Say hello. Your messages are scrambled on your phone and only your TV can read them.';box.appendChild(e);return}
 var lastDay='',prev='';
 var has={};list.forEach(function(x){has[x.id]=1});var thr={},main=[];list.forEach(function(x){if(x.rp&&has[x.rp]&&x.rp!==x.id&&!x.un)(thr[x.rp]=thr[x.rp]||[]).push(x);else{x.thr=0;main.push(x)}});var list2=[],seen={};function addT(x,dp){if(seen[x.id]||dp>8)return;seen[x.id]=1;list2.push(x);(thr[x.id]||[]).forEach(function(y){y.thr=1;addT(y,dp+1)})}main.forEach(function(x){addT(x,0)});list.forEach(function(x){if(!seen[x.id])addT(x,0)});list=list2;   /* v346: every reply (text or photo) sits right under the message it answers */
 list.forEach(function(m){
  var dn=dayName(m.ts);if(dn!==lastDay){lastDay=dn;var dd=document.createElement('div');dd.className='day';dd.textContent=dn;box.appendChild(dd);prev=''}
  var isMe=m.d===DEV,fromTv=m.f==='tv';
  var row=document.createElement('div');row.className='row '+(isMe?'me':'them')+(m.thr?' thr':'');
  var who=fromTv?TVNAME:(m.n||'Someone');
  if(!isMe&&!fromTv&&who!==prev){var w=document.createElement('div');w.className='who';w.textContent=who;row.appendChild(w)}
  prev=isMe?'':who;
  var b=document.createElement('div');b.className='b'+(m.st===-1&&isMe?' fail':'');if(m.un){b.className+=' un';b.textContent=isMe?'You unsent a message':who+' unsent a message'}else{if(m.rq&&!m.thr){var qm=m.rp&&H[m.rp],qd;if(false){if(qm.img){qd=document.createElement('img');qd.src=qm.img}else qd=fileImg(qm);qd.classList.add('qi')}else{qd=document.createElement('div');qd.className='q';qd.textContent=(qm&&!qm.un&&(qm.img||qm.fi))?'\u21A9 Photo':m.rq}b.appendChild(qd)}if(m.img){var im=document.createElement('img');im.className='pimg';im.src=m.img;b.appendChild(im)}else if(m.fi){b.appendChild(fileImg(m))}else fillText(b,m.x+(m.ed?'  (edited)':''))}if(!m.un&&!m.img&&!m.fi&&!m.rq&&jumbo(m.x))b.className+=' jumbo';wire(b,m);
  row.appendChild(b);
  var rxe=[m.rx,m.my].filter(function(z){return z}).map(rxOf).join('');if(rxe&&!m.un){row.className+=' hasrx';var rxd=document.createElement('div');rxd.className='rx';rxd.textContent=rxe;row.appendChild(rxd)}
  if(isMe&&(m===mine||m.st===-1||m.show)){var r=rcText(m);if(r[0]){var rc=document.createElement('div');rc.className='rc'+(r[1]?' bad':'');rc.textContent=r[0];if(m.st===-1)rc.onclick=function(){resend(m)};row.appendChild(rc)}}
  else if(!isMe&&m.show){var tm=document.createElement('div');tm.className='tm';tm.textContent=stamp(m.ts);row.appendChild(tm)}
  box.appendChild(row);
 });
 if(near||firstLoad)box.scrollTop=box.scrollHeight;
}
function wire(b,m){
 var tmr=null,lp=false;
 function start(){lp=false;tmr=setTimeout(function(){lp=true;actions(m)},520)}
 function stop(){clearTimeout(tmr)}
 b.addEventListener('touchstart',start,{passive:true});b.addEventListener('touchend',stop);b.addEventListener('touchmove',stop);b.addEventListener('touchcancel',stop);
 b.addEventListener('contextmenu',function(e){e.preventDefault();actions(m)});
 var sx=0,sy=0,swd=false;b.addEventListener('touchstart',function(e){var q=e.touches[0];sx=q.clientX;sy=q.clientY},{passive:true});
 b.addEventListener('touchend',function(e){var q=e.changedTouches&&e.changedTouches[0];if(!q||m.un)return;var dx=q.clientX-sx,dy=q.clientY-sy;if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*2){swd=true;setTimeout(function(){swd=false},450);startReply(m)}},{passive:true});
 var last=0;b.addEventListener('click',function(){if(swd){swd=false;return}if(lp){lp=false;return}
  if(m.un)return;if(m.st===-1&&m.d===DEV){resend(m);return}
  var n=Date.now();if(n-last<350&&m.f==='tv'&&!m.un){heart(m);return}last=n;m.show=!m.show;render()});
}
var editing=null;
function startReply(m){replying={id:m.id,q:String(m.x||'').slice(0,80)};$('rpt').textContent='Replying to: '+replying.q;$('rpb').style.display='block';t.focus()}
function stopReply(){replying=null;$('rpb').style.display='none'}
$('rpx').onclick=stopReply;
function startEdit(m){editing=m;$('ed').style.display='block';t.value=m.x;t.oninput();t.focus()}
function stopEdit(){editing=null;$('ed').style.display='none';t.value='';t.oninput()}
$('edx').onclick=stopEdit;
function react(m,e){m.my=(m.my===e?'':e);fire(env('x',{ref:m.id,e:m.my}));save();render()}
function heart(m){react(m,'\u2764\uFE0F')}
function unsend(m){m.un=1;m.x='';fire(env('u',{ref:m.id}));save();render()}
function rxOf(e){return e===1||e==='1'?'\u2764\uFE0F':(e===0||e==='0'||!e?'':String(e).slice(0,12))}
function actionsOld(m){
 $('ah').textContent=m.x.length>40?m.x.slice(0,40)+'\u2026':m.x;var ab=$('ab');ab.textContent='';
 function btn(txt,bad,fn){var x=document.createElement('b');x.className='act'+(bad?' bad':'');x.textContent=txt;x.onclick=function(){$('act').style.display='none';fn()};ab.appendChild(x)}
 if(m.un){btn('Delete (only on my phone)',1,function(){delId([m.id]);delete H[m.id];save();render()});$('act').style.display='flex';return}
 if(m.f==='tv'){var rr=document.createElement('div');rr.className='rxr';['\u2764\uFE0F','\uD83D\uDC4D','\uD83D\uDC4E','\uD83D\uDE02','\u203C\uFE0F','\u2753'].forEach(function(e){var x=document.createElement('b');x.textContent=e;if(m.my===e)x.className='on';x.onclick=function(){$('act').style.display='none';react(m,e)};rr.appendChild(x)});ab.appendChild(rr);
  var oi=document.createElement('input');oi.className='fld';oi.placeholder='Any other emoji: tap here, pick one';oi.autocomplete='off';oi.oninput=function(){var e=emoOf(oi.value);if(e){$('act').style.display='none';react(m,e)}else oi.value=''};ab.appendChild(oi)}
 btn('Reply',0,function(){startReply(m)});
 if(m.d===DEV&&m.st===-1)btn('Resend',0,function(){resend(m)});
 if(m.d===DEV&&m.st>=1)btn('Edit',0,function(){startEdit(m)});
 if(m.d===DEV&&m.st>=1)btn('Unsend',1,function(){unsend(m)});
 btn('Delete (only on my phone)',1,function(){delId([m.id]);toBin([m]);delete H[m.id];save();render();$('binN').textContent=BIN().length});
 $('act').style.display='flex';
}
var LIM=1e9;
function udb(){var d=Math.floor(Date.now()/864e5),u;try{u=JSON.parse(ls('xuse')||'{}')}catch(e){u={}}return u.d===d?u:{d:d,i:{}}}
function use(id,sz,who){var u=udb();u.i[id]=[sz,who];ls('xuse',JSON.stringify(u))}
function used(w){var i=udb().i,n=0;for(var k in i)if(!w||i[k][1]===w)n+=i[k][0];return n}
function mb(b){return b>=1e9?'1 GB':(b<1e7?(b/1e6).toFixed(1):Math.round(b/1e6))+' MB'}
function resets(){var m=Math.ceil((864e5-Date.now()%864e5)/6e4);return Math.floor(m/60)+' h '+m%60+' min'}
var UB='border:0;border-radius:16px;background:var(--fld);color:inherit;font-size:16px;font-weight:600;padding:16px 0;';
function panel(h){var o=document.createElement('div');o.style.cssText='position:fixed;left:0;right:0;top:0;bottom:0;z-index:99;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center';var s=document.createElement('div');s.style.cssText='background:var(--card);width:min(520px,100%);box-sizing:border-box;border-radius:24px 24px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom))';s.innerHTML=h;o.appendChild(s);o.onclick=function(e){if(e.target===o||e.target.getAttribute('data-x'))o.remove()};document.body.appendChild(o);return s}
function line(a,b){return '<div style="display:flex;justify-content:space-between;gap:12px"><span style="color:var(--sub)">'+a+'</span><b>'+b+'</b></div>'}
function pick(){var n=used(),pc=Math.min(100,n/LIM*100),c=pc>=90?'#ff5a5f':pc>=75?'#ffb020':'#0a84ff';
 var s=panel(line('Today\u2019s file limit','Resets in '+resets())+'<div style="font-size:38px;font-weight:700">'+mb(Math.max(0,LIM-n))+' <small style="font-size:16px;color:var(--sub)">left</small></div><div style="height:10px;border-radius:9px;background:var(--fld)"><div style="height:10px;border-radius:9px;width:'+pc+'%;background:'+c+'"></div></div><div style="color:var(--sub);margin:8px 0 14px">'+mb(n)+' used of 1 GB \u00b7 Phone '+mb(used('p'))+' \u00b7 TV '+mb(used('tv'))+'</div><div style="display:flex;gap:10px">'+[['Photo','image/*'],['GIF','image/gif'],['Video','video/*']].map(function(x){return '<button type="button" data-a="'+x[1]+'" style="flex:1;'+UB+'">'+x[0]+'</button>'}).join('')+'</div>');
 [].forEach.call(s.querySelectorAll('[data-a]'),function(b){b.onclick=function(){$('pfile').accept=b.getAttribute('data-a');s.parentNode.remove();$('pfile').click()}})}
function info(m){var s=panel('<b style="font-size:20px">File info</b><div class="inf" style="line-height:2.3"></div><button type="button" data-x="1" style="width:100%;'+UB+'">Done</button>');
 idbGet(TOPIC+':'+m.id).then(function(f){var el=s.querySelector('.inf'),sz=m.sz||(f&&f.size)||0;el.innerHTML=line('Size used',sz?mb(sz):'Not recorded')+line('Type',f&&f.type?f.type.split('/')[1].toUpperCase():'Unknown')+line('Sent',new Date(m.ts*1000).toLocaleString())+line('Counted today',udb().i[m.id]?(sz/LIM*100).toFixed(2)+'% of 1 GB':'No');
  if(f&&f.type.indexOf('image')===0){var im=new Image();im.onload=function(){el.innerHTML+=line('Dimensions',im.width+' \u00d7 '+im.height);URL.revokeObjectURL(im.src)};im.src=URL.createObjectURL(f)}})}
function showUse(){var n=used(),pc=Math.min(100,n/LIM*100),e=$('use');if(e)e.innerHTML='<div style="font-size:12px;color:var(--sub);text-align:center;padding:4px">'+mb(n)+' used of 1 GB \u00b7 Phone '+mb(used('p'))+' \u00b7 TV '+mb(used('tv'))+'</div><div style="height:4px;background:var(--fld)"><div style="height:4px;width:'+pc+'%;background:'+(pc>=90?'#ff5a5f':pc>=75?'#ffb020':'#0a84ff')+'"></div></div>'}
setTimeout(showUse,0);setInterval(showUse,3000);
function actions(m){
 var old=document.getElementById('ctx');if(old&&old.parentNode)old.parentNode.removeChild(old);
 var ov=document.createElement('div');ov.id='ctx';
 ov.style.cssText='position:fixed;left:0;top:0;right:0;bottom:0;z-index:98;background:rgba(0,0,0,.55);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:18px;gap:12px;overflow:auto';
 function close(){if(ov.parentNode)ov.parentNode.removeChild(ov)}
 ov.onclick=function(e){if(e.target===ov)close()};
 var cardCss='background:var(--card);box-shadow:0 8px 30px rgba(0,0,0,.45);';
 if(!m.un){
  var pill=document.createElement('div');pill.style.cssText=cardCss+'display:flex;align-items:center;gap:2px;padding:8px 10px;border-radius:34px;max-width:100%;overflow-x:auto';
  ['\u2764\uFE0F','\uD83D\uDC4D','\uD83D\uDC4E','\uD83D\uDE02','\u203C\uFE0F','\u2753'].forEach(function(e){var x=document.createElement('b');x.textContent=e;x.style.cssText='font-size:30px;padding:4px 7px;border-radius:20px;font-weight:400'+(m.my===e?';background:var(--fld)':'');x.onclick=function(){close();react(m,e)};pill.appendChild(x)});
  var plus=document.createElement('b');plus.textContent='\uFF0B';plus.style.cssText='font-size:26px;padding:4px 12px;border-radius:20px;background:var(--fld);color:var(--sub);font-weight:400';
  var oi=document.createElement('input');oi.className='fld';oi.placeholder='Tap the smiley key on your keyboard';oi.autocomplete='off';oi.style.cssText='display:none;width:min(320px,86vw);text-align:center;font-size:22px';
  oi.oninput=function(){var e=emoOf(oi.value);if(e){close();react(m,e)}else oi.value=''};
  plus.onclick=function(e){e.stopPropagation();oi.style.display='block';oi.focus()};
  pill.appendChild(plus);ov.appendChild(pill);ov.appendChild(oi);
 }
 var card=document.createElement('div');card.style.cssText=cardCss+'border-radius:22px;width:min(300px,86vw);overflow:hidden';
 var first=true;
 function row(ic,txt,bad,fn){var r=document.createElement('div');r.style.cssText='display:flex;align-items:center;justify-content:space-between;padding:14px 18px;font-size:18px;cursor:pointer;'+(bad?'color:var(--bad);':'')+(first?'':'border-top:1px solid var(--line);');first=false;var s=document.createElement('span');s.textContent=txt;var i=document.createElement('span');i.textContent=ic;i.style.cssText='font-size:20px;opacity:.85';r.appendChild(s);r.appendChild(i);r.onclick=function(){close();fn()};card.appendChild(r)}
 var isTxt=!m.un&&!m.fi&&!m.img;
 if(m.un){row('\uD83D\uDDD1','Delete (only on my phone)',1,function(){delId([m.id]);delete H[m.id];save();render()})}
 else{
  row('\u21A9','Reply',0,function(){startReply(m)});
  if(m.fi)row('\u2139','Info',0,function(){close();info(m)});
  if(isTxt)row('\u29C9','Copy',0,function(){try{navigator.clipboard.writeText(String(m.x||''))}catch(e){}});
  if(m.d===DEV&&m.st===-1)row('\u27F3','Resend',0,function(){resend(m)});
  if(m.d===DEV&&m.st>=1&&isTxt)row('\u270E','Edit',0,function(){startEdit(m)});
  if(m.d===DEV&&m.st>=1)row('\u21BA','Undo Send',1,function(){unsend(m)});
  row('\uD83D\uDDD1','Delete on both sides',1,function(){if(!confirm('Delete this on the phone and on the TV?'))return;fire(env('dx',{ref:m.id}));delId([m.id]);toBin([m]);delete H[m.id];save();render();$('binN').textContent=BIN().length});
  row('\uD83D\uDDD1','Delete (only on my phone)',1,function(){delId([m.id]);toBin([m]);delete H[m.id];save();render();$('binN').textContent=BIN().length});
 }
 ov.appendChild(card);document.body.appendChild(ov);
}
$('ac').onclick=function(){$('act').style.display='none'};

function env(type,extra){var o={t:type,id:rid(),f:'p',d:DEV,n:me,ts:nowSec()};for(var k in extra)o[k]=extra[k];return o}
function got(o,ntime){
 if(!o||!o.t)return;
 try{if(o.f==='tv')tvProfIn(o)}catch(e){}
 if(o.f==='tv'){var n=o.ts||ntime;if(n>tvSeen){tvSeen=n;ls('xseen'+TOPIC,String(tvSeen))}if(o.t==='a')tvAck=nowSec();if(o.tn){var nn=String(o.tn).replace(/[\r\n]/g,' ').trim().slice(0,28);if(nn&&nn!==ls('xtvn')){ls('xtvn',nn);TVNAME=nn;ls('xtv',nn);title()}}}
 if(o.t==='y'&&o.d&&o.d!==DEV&&nowSec()-(o.ts||ntime)<20){typers[o.d]={n:String(o.n||'Someone').slice(0,20),u:Date.now()+6000};paintStatus();setTimeout(paintStatus,6200);return}
 if(o.t==='fi'&&o.id&&o.d!==DEV&&typeof o.u==='string'){if(!gone(o.id)&&!H[o.id])recvFile(o,ntime);return}
 if(o.t==='pc'&&o.pid&&o.d!==DEV&&typeof o.x==='string'){var P=(PCS[o.pid]=PCS[o.pid]||{n:+o.cn||0,p:{}});P.p[+o.ci]=o.x;if(P.n>0&&P.n<=12&&Object.keys(P.p).length>=P.n&&!H[o.pid]&&!gone(o.pid)){var all='';for(var pi=0;pi<P.n;pi++)all+=P.p[pi]||'';H[o.pid]={id:o.pid,f:'p',d:o.d,n:String(o.n||'').slice(0,20),x:'\uD83D\uDCF7 Photo',img:'data:image/jpeg;base64,'+all,ts:+o.ts||ntime,st:1};delete PCS[o.pid];save();render()}return}
 if(o.t==='m'&&o.id&&typeof o.x==='string'){
  if(gone(o.id))return;
  var old=H[o.id];
  if(old){if(old.st<1)old.st=1;if(old.d===DEV&&o.un)old.un=1}
  else{H[o.id]={id:o.id,f:o.f,d:o.d||'',n:String(o.n||'').slice(0,20),x:o.x.slice(0,2000),ts:+o.ts||ntime,st:o.d===DEV?1:0,rp:String(o.rp||'').slice(0,40),rq:String(o.rq||'').slice(0,90)};delete typers[o.d||'tv'];
   if(o.f==='tv'){if(S.snd&&!inQuiet()&&!document.hidden&&!firstLoad&&nowSec()-(+o.ts||ntime)<60)ding();fire(env('d',{ref:o.id}));if(!document.hidden&&S.rr)fire(env('r',{ref:o.id}));else if(document.hidden)H[o.id].unr=1}}
 }else if(o.t==='x'&&o.f==='tv'&&o.ref){var hm=H[o.ref];if(hm&&hm.d===DEV)hm.rx=rxOf(o.e)}
 else if(o.t==='e'&&o.f==='tv'&&o.ref&&typeof o.x==='string'){var em2=H[o.ref];if(em2&&em2.d!==DEV&&!em2.un){em2.x=o.x.slice(0,2000);em2.ed=1}}
 else if(o.t==='dx'&&o.f==='tv'&&o.ref){var dxm=H[o.ref];if(dxm){delId([dxm.id]);toBin([dxm]);delete H[o.ref];save();render();$('binN').textContent=BIN().length}}
 else if(o.t==='u'&&o.f==='tv'&&o.ref){var um=H[o.ref];if(um&&um.d!==DEV){um.un=1;um.x=''}}
 else if((o.t==='d'||o.t==='r')&&o.ref){var m=H[o.ref],v=o.t==='r'?3:2;if(m&&m.d===DEV&&m.st<v){m.st=v;if(v>=2&&!m.t2)m.t2=o.ts||ntime;if(v===3)m.t3=o.ts||ntime}}
 save();render();paintStatus();
}

/* ---- sending: tries again by itself, and says so when it could not ---- */
async function pushRaw(body){
 var ctl=window.AbortController?new AbortController():null,to=setTimeout(function(){if(ctl)ctl.abort()},10000);
 try{var r=await fetch(NTFY+TOPIC,{method:'POST',body:body,signal:ctl?ctl.signal:undefined});return r.status}catch(e){return -1}finally{clearTimeout(to)}
}
async function post(m){
 if(m.fi){idbGet(TOPIC+':'+m.id).then(function(b){if(b)sendFile(m,b);else{m.st=-1;save();render()}});return}
 if(m.img)return sendPhoto(m);
 var po={t:'m',id:m.id,f:'p',d:m.d,n:m.n,x:m.x,ts:m.ts};if(m.rp){po.rp=m.rp;po.rq=m.rq}var body=await seal(po),code=-1;
 for(var i=0;i<4;i++){code=await pushRaw(body);if(code===200)break;await sleep(code===429?4000:700*(i+1))}
 if(code===200){if(m.st<1)m.st=1;reason='';if(!online())ping(true)}
 else{m.st=-1;reason=code===429?'The message relay is busy, wait a minute':(code===-1?'No connection':'The relay refused ('+code+')')}
 save();render();
}
function resend(m){m.st=0;render();post(m)}
function send(text){ls('xdraft',null);
 if(replying){var e302=emoOf(text);if(e302&&e302===String(text).trim()&&H[replying.id]){var tg=H[replying.id];stopReply();react(tg,e302);return}}
 var o={id:rid(),f:'p',d:DEV,n:me,x:text,ts:nowSec(),st:0};if(replying){o.rp=replying.id;o.rq=replying.q;stopReply()}H[o.id]=o;render();box.scrollTop=box.scrollHeight;save();post(o)
}
async function fire(o){try{var b=await seal(o);var c=await pushRaw(b);if(c!==200){await sleep(1500);await pushRaw(b)}}catch(e){}}
function profile(){if(me)fire(env('i',SH?{e:EMO,ph:PH,ms:MS,mc:MC}:{e:'',ph:'',ms:0,mc:-1}))}
function ping(force){
 var now=Date.now();if(!force&&now-lastPing<60000)return;lastPing=now;checkUntil=now+9000;paintStatus();setTimeout(paintStatus,9200);
 fire({t:'p',id:rid(),f:'p',d:DEV,ts:nowSec()});
}

/* ---- the live connection ---- */
function connect(){
 if(es){try{es.close()}catch(e){}es=null}
 var since=lastId||'12h';
 try{es=new EventSource(NTFY+TOPIC+'/sse?since='+encodeURIComponent(since))}catch(e){setTimeout(connect,4000);return}
 lastData=Date.now();
 es.onopen=function(){errs=0;lastData=Date.now();setTimeout(function(){firstLoad=false},900)};
 es.addEventListener('keepalive',function(){lastData=Date.now()});
 es.onmessage=function(e){lastData=Date.now();var o;try{o=JSON.parse(e.data)}catch(x){return}
  if(o.event!=='message'||!o.message)return;lastId=o.id;
  unseal(o.message).then(function(p){got(p,o.time)})};
 es.onerror=function(){try{es.close()}catch(x){}es=null;errs++;setTimeout(connect,Math.min(15000,1500*errs))};
}
function beat(){if(me)fire({t:'h',id:rid(),f:'p',d:DEV,n:me,ts:nowSec()})}
function wake(){if(!started)return;beat();if(!es||Date.now()-lastData>80000)connect();ping(false);
 Object.keys(H).forEach(function(k){if(H[k].unr){H[k].unr=0;if(S.rr)fire(env('r',{ref:k}))}});save();fit()}

/* ---- settings ---- */
function emoOf(s){var m=s.match(/(\p{Extended_Pictographic}(\uFE0F|\u200D\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}])*|[\u{1F1E6}-\u{1F1FF}]{2})/u);return m?m[0]:''}
function paintSheet(){
 setAvatar($('pv'),PH,EMO,(me||'?').slice(0,1).toUpperCase());
 Array.prototype.forEach.call($('seg').children,function(b){b.className=b.getAttribute('data-v')===S.theme?'on':''});
 Array.prototype.forEach.call($('bgs').children,function(b){b.className=(+b.getAttribute('data-v'))===S.bg?'on':''});
 $('rr').className='tog'+(S.rr?' on':'');$('snd').className='tog'+(S.snd?' on':'');$('qh').className='tog'+(S.qh?' on':'');$('qa').value=S.qa;$('qb').value=S.qb;$('qrow').style.display=S.qh?'flex':'none';$('keep').value=String(S.keep);$('binN').textContent=BIN().length;
 var ib=$('icons');ib.textContent='';['glass','green','blue','teal'].forEach(function(st){var im=document.createElement('img');im.src='icons/'+st+'-'+effTheme()+'-180.png';im.alt=st;if(S.icon===st)im.className='on';im.onclick=function(){S.icon=st;ls('xicon',st);applyLook();paintSheet()};ib.appendChild(im)});
}
function sheet(first){
 $('sh2').textContent=first?'Who are you?':'Settings';
 $('n').value=me;$('tn').value=TVNAME;$('emo').value=EMO;$('clr').style.display=first?'none':'block';$('binBox').style.display='none';
 paintSheet();$('sheet').style.display='flex';setTimeout(function(){if(first||!me)$('n').focus()},250);
}
$('gear').onclick=function(){sheet(false)};
$('emo').oninput=function(){var e=emoOf($('emo').value);EMO=e;if(e)PH='';$('emo').value=e;paintSheet()};
$('pickPhoto').onclick=function(){$('file').click()};
$('rmPhoto').onclick=function(){PH='';paintSheet()};
$('file').onchange=function(){
 var f=this.files&&this.files[0];if(!f)return;var img=new Image(),u=URL.createObjectURL(f);
 img.onload=function(){
  var best='';[[96,.72],[96,.55],[80,.55],[72,.5],[64,.45],[56,.4]].some(function(c){
   var cv=document.createElement('canvas');cv.width=cv.height=c[0];var x=cv.getContext('2d'),s=Math.min(img.width,img.height);
   x.drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,c[0],c[0]);var d=cv.toDataURL('image/jpeg',c[1]).split(',')[1];best=d;return d.length<=2500});
  PH=best;EMO='';$('emo').value='';URL.revokeObjectURL(u);paintSheet();
 };
 img.onerror=function(){URL.revokeObjectURL(u)};img.src=u;this.value='';
};
Array.prototype.forEach.call($('seg').children,function(b){b.onclick=function(){S.theme=b.getAttribute('data-v');ls('xtheme',S.theme);applyLook();paintSheet()}});
Array.prototype.forEach.call($('bgs').children,function(b){b.onclick=function(){S.bg=+b.getAttribute('data-v');ls('xbg',String(S.bg));applyLook();paintSheet()}});
S.snd=ls('xsnd')!=='0';S.qh=ls('xqh')==='1';S.qa=ls('xqa')||'22:00';S.qb=ls('xqb')||'07:00';
function qsave(){ls('xqh',S.qh?'1':'0');ls('xqa',S.qa);ls('xqb',S.qb);try{caches.open('badge').then(function(c){return c.put('/q',new Response(JSON.stringify({on:S.qh,a:S.qa,b:S.qb})))})}catch(e){}}
function inQuiet(){if(!S.qh)return false;var n=new Date(),m=n.getHours()*60+n.getMinutes();function mm(s){var p=String(s).split(':');return(+p[0]||0)*60+(+p[1]||0)}var a=mm(S.qa),b=mm(S.qb);return a<=b?(m>=a&&m<b):(m>=a||m<b)}
$('qh').onclick=function(){S.qh=!S.qh;qsave();paintSheet()};$('qa').onchange=function(){S.qa=this.value||'22:00';qsave()};$('qb').onchange=function(){S.qb=this.value||'07:00';qsave()};
$('snd').onclick=function(){S.snd=!S.snd;ls('xsnd',S.snd?'1':'0');paintSheet();if(S.snd)ding()};
function ding(){try{var C=window.AudioContext||window.webkitAudioContext;if(!C)return;var x=ding.c||(ding.c=new C());if(x.state==='suspended')x.resume();var o=x.createOscillator(),g=x.createGain(),n=x.currentTime;o.type='sine';o.frequency.setValueAtTime(880,n);o.frequency.exponentialRampToValueAtTime(1320,n+0.12);g.gain.setValueAtTime(0.0001,n);g.gain.exponentialRampToValueAtTime(0.25,n+0.02);g.gain.exponentialRampToValueAtTime(0.0001,n+0.35);o.connect(g);g.connect(x.destination);o.start(n);o.stop(n+0.4)}catch(e){}}
$('rr').onclick=function(){S.rr=!S.rr;ls('xrr',S.rr?'1':'0');paintSheet()};
$('keep').onchange=function(){S.keep=+this.value;ls('xkeep',String(S.keep));prune();render()};
$('binN').parentNode.onclick=function(){var n=BIN().length;$('binBox').style.display=$('binBox').style.display==='none'&&n?'block':'none'};
$('recov').onclick=function(){BIN().forEach(function(x){if(!H[x.m.id]){H[x.m.id]=x.m;var a=DEL().filter(function(i){return i!==x.m.id});ls('xdel'+TOPIC,JSON.stringify(a))}});ls('xbin'+TOPIC,'[]');save();render();paintSheet();$('binBox').style.display='none'};
$('binDel').onclick=function(){ls('xbin'+TOPIC,'[]');paintSheet();$('binBox').style.display='none'};
$('rtok').value=relayTok();$('rtoks').onclick=function(){var v=$('rtok').value.trim();ls('rtok',v||null);$('rtoks').textContent=v?'Saved':'Removed';setTimeout(function(){$('rtoks').textContent='Save relay password'},1500)};
if(0)$('ntf').onclick=function(){if(!NTOPIC)return;var base=NTFY.replace(/\/$/,'');try{navigator.clipboard.writeText(NTOPIC)}catch(e){}var hp=$('ntfhelp');if(hp){hp.textContent='The ntfy page opened. Tap Subscribe there. To get alerts while this app is closed: in Safari tap Share, then Add to Home Screen, and allow notifications (iPhone with iOS 16.4 or newer). Or use the free ntfy app and subscribe to this name (copied): '+NTOPIC;hp.style.display='block'}window.open(base+'/'+NTOPIC,'_blank')};
if($('ntc'))$('ntc').onclick=function(){var b=this;if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(NTOPIC).then(function(){b.textContent='Copied';setTimeout(function(){b.textContent='Copy the notification name'},1800)},function(){prompt('Copy this name',NTOPIC)})}else{try{prompt('Copy this name',NTOPIC)}catch(e){}}};
$('copy').onclick=function(){var l=linkNow(),b=this;function done(){b.textContent='Copied';setTimeout(function(){b.textContent='Copy my private link'},1800)}
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(l).then(done,function(){prompt('Copy this link',l)})}else{try{prompt('Copy this link',l)}catch(e){}}};
$('clr').onclick=function(){if($('clr').getAttribute('data-s')!=='1'){$('clr').setAttribute('data-s','1');$('clr').textContent='Tap again to clear';return}
 $('clr').removeAttribute('data-s');$('clr').textContent='Clear this chat on my phone';var ms=Object.keys(H).map(function(k){return H[k]});toBin(ms);delId(Object.keys(H));H={};save();$('sheet').style.display='none';render()};
$('ok').onclick=function(){
 var v=$('n').value.replace(/[\n]/g,'').trim();if(!v){$('n').focus();return}
 me=v;ls('xn',me);ls('xe',EMO);ls('xph',PH);
 var tn=$('tn').value.trim();if(tn){TVNAME=tn;ls('xtv',tn);ls('xtv_set','1')}
 $('sheet').style.display='none';title();render();begin();profile();applyLook();
};
$('sheet').onclick=function(e){if(e.target===$('sheet')&&me)$('ok').click()};
function applySize(){var v=+ls('xsize')||0;document.documentElement.style.setProperty('--fs',[17,20,24][v]+'px');Array.prototype.forEach.call($('szs').children,function(b){b.className=(+b.getAttribute('data-v'))===v?'on':''})}
Array.prototype.forEach.call($('szs').children,function(b){b.onclick=function(){ls('xsize',b.getAttribute('data-v'));applySize()}});applySize();
var PQ=[[[160,.6],[128,.5],[96,.45]],[[320,.6],[280,.5],[240,.45],[200,.4]],[[480,.62],[420,.52],[360,.45],[300,.4]]],CH=2300;
function pqVal(){var v=ls('xpq');return(v===null||v===undefined||v==='')?1:Math.max(0,Math.min(2,+v||0))}
function applyPQ(){var v=pqVal();Array.prototype.forEach.call($('pqs').children,function(b){b.className=(+b.getAttribute('data-v'))===v?'on':''})}
Array.prototype.forEach.call($('pqs').children,function(b){b.onclick=function(){ls('xpq',b.getAttribute('data-v'));applyPQ()}});applyPQ();
async function sendPhoto(m){
 var b64=String(m.img).split(',')[1]||'',parts=[];for(var i=0;i<b64.length;i+=CH)parts.push(b64.slice(i,i+CH));
 if(!parts.length||parts.length>12){m.st=-1;reason='Photo too big';save();render();return}
 var ok=true,code=-1;
 for(var j=0;j<parts.length;j++){
  var body=await seal({t:'pc',id:rid(),f:'p',d:DEV,n:me,ts:m.ts,pid:m.id,ci:j,cn:parts.length,x:parts[j]});code=-1;
  for(var r=0;r<4;r++){code=await pushRaw(body);if(code===200)break;await sleep(code===429?5000:800*(r+1))}
  if(code!==200){ok=false;reason=code===429?'The message relay is busy, wait a minute':(code===-1?'No connection':'The relay refused ('+code+')');break}
  await sleep(200)}
 if(ok){if(m.st<1)m.st=1;reason=''}else m.st=-1;
 save();render()}
$('att').onclick=function(){if(!me){sheet(true);return}$('pfile').click()};
$('pfile').onchange=function(){var f=this.files&&this.files[0];this.value='';if(f)prepFile(f)};
var LATER=function(){try{return JSON.parse(ls('xlater'+TOPIC)||'[]')}catch(e){return[]}};
function runLater(){var q=LATER(),now=nowSec(),keep=[],due=[];q.forEach(function(x){(x.at<=now?due:keep).push(x)});if(due.length){ls('xlater'+TOPIC,JSON.stringify(keep));due.forEach(function(x){send(x.x)})}}
setInterval(runLater,15000);
(function(){var tm=null,done=false,sbtn=$('s');
 sbtn.addEventListener('touchstart',function(){done=false;tm=setTimeout(function(){var v=t.value.trim();if(!v)return;done=true;var m=prompt('Send later: in how many minutes? (page must be open then)','30');var n=parseInt(m,10);if(n>0&&n<=1440){var q=LATER();q.push({at:nowSec()+n*60,x:v});ls('xlater'+TOPIC,JSON.stringify(q));t.value='';t.oninput();alert('Scheduled in '+n+' min. Keep this page open.')}},650)},{passive:true});
 ['touchend','touchmove','touchcancel'].forEach(function(ev){sbtn.addEventListener(ev,function(e){clearTimeout(tm);if(done&&ev==='touchend')e.preventDefault()})})})();
$('lvb').onclick=function(){var b=this;if(b.getAttribute('data-s')!=='1'){b.setAttribute('data-s','1');b.textContent='Tap again to leave this chat';return}b.textContent='Leaving\u2026';if(me)fire(env('lv',{}));setTimeout(function(){$('clr').setAttribute('data-s','1');$('clr').click()},1000)};
$('srch').onclick=function(){var b=$('sb');var on=b.style.display!=='block';b.style.display=on?'block':'none';if(on)$('sq').focus();else{$('sq').value='';srchQ='';render()}};
$('sq').oninput=function(){srchQ=$('sq').value.trim();render()};
function title(){$('ttl').textContent=TVNAME;document.title=TVNAME;try{tvFace($('av'))}catch(e){setAvatar($('av'),'',TV_EMO,'')}}
var TV_EMO='\uD83D\uDCFA';

t.addEventListener('input',function(){if(me&&t.value.trim()&&Date.now()-lastTyped>3000){lastTyped=Date.now();fire(env('y',{}))}});
t.oninput=function(){t.style.height='auto';t.style.height=Math.min(120,t.scrollHeight)+'px';sb.className=t.value.trim()?'on':''};
$('f').onsubmit=function(e){e.preventDefault();var v=t.value.trim();if(!v)return;if(!me){sheet(true);return}
 if(editing){var em=editing;em.x=v.slice(0,2000);em.ed=1;fire(env('e',{ref:em.id,x:em.x}));save();stopEdit();render();return}
 t.value='';t.oninput();send(v);t.focus()};
t.onkeydown=function(e){if(e.key==='Enter'&&!e.shiftKey&&!/iPhone|iPad|Android/.test(navigator.userAgent)){e.preventDefault();$('f').onsubmit(e)}};
$('hx').onclick=function(){$('hint').style.display='none';ls('xhint','1')};
var standalone=window.navigator.standalone||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches);
if(!standalone&&!ls('xhint')){$('hint').style.display='block';if(!/iPhone|iPad/.test(navigator.userAgent))$('sh').textContent='the browser menu'}

function begin(){
 if(started||!me||!aes)return;started=true;
 load();render();paintStatus();ping(true);profile();connect();
 setInterval(paintStatus,5000);
 setInterval(function(){if(!document.hidden)beat()},240000);
 setInterval(function(){if(!document.hidden&&(!es||Date.now()-lastData>80000))connect()},20000);
 document.addEventListener('visibilitychange',function(){if(!document.hidden)wake();else if(me)fire({t:'o',id:rid(),f:'p',d:DEV,n:me,ts:nowSec()})});
 window.addEventListener('pageshow',wake);window.addEventListener('focus',wake);
 window.addEventListener('online',function(){connect();Object.keys(H).forEach(function(k){if(H[k].st===-1&&H[k].d===DEV){H[k].st=0;post(H[k])}})});
}
function showHub(){$('hub').style.display='block';$('msgs').style.display='none';$('f').style.display='none';$('gear').style.display='none'}
$('clip').onclick=function(){try{navigator.clipboard.readText().then(function(x){$('paste').value=x;$('usel').click()})}catch(e){}};
$('usel').onclick=function(){var s=$('paste').value,i=s.indexOf('k='),k=keyFrom(i>=0?s.slice(i+2).split('&')[0]:s);
 if(k.length>=20){ls('xk',k);var m=s.match(/[#&]n=([^&]*)/);if(m){try{ls('xtv',decodeURIComponent(m[1]))}catch(e){}}location.hash='#k='+k;location.reload()}else $('paste').value=''};
applyLook();title();
(async function(){
 if(!subtle){$('empty').textContent='This page needs a secure (https) address to scramble messages.';return}
 if(!KEY){showHub();return}
 try{await init()}catch(e){$('empty').textContent='Could not start. Open the link from the TV again.';return}
 load();render();
 if(!me)sheet(true);else{begin()}
 setTimeout(fit,100);
})();
(function(){var btn=document.getElementById('ntf');if(!btn)return;
function key(s){s=atob(s.replace(/-/g,'+').replace(/_/g,'/'));var u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}
function clear(){try{navigator.clearAppBadge&&navigator.clearAppBadge();caches.open('badge').then(function(c){c.delete('/n')})}catch(e){}}
document.addEventListener('visibilitychange',function(){if(!document.hidden)clear()});clear();
btn.textContent='Turn on notifications';
btn.onclick=async function(){try{
 if(!('PushManager' in window)){alert('Open this from the Home Screen icon (iOS 16.4 or newer).');return}
 if(await Notification.requestPermission()!=='granted'){alert('Notifications were not allowed.');return}
 await navigator.serviceWorker.register('sw.js');var reg=await navigator.serviceWorker.ready;
 var sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key('BKQS7MUK_gnGsgDy2pOD9WBCIkMagJZedPv_R7KeWBEFND_8XG1Zg8E5A4YmCjBe3lEtp5IxwKmvJpkrplE6rQA')});
 await fire({t:'ps',id:'ps'+Date.now(),f:'ph',d:DEV,ep:sub.endpoint,ts:Math.floor(Date.now()/1000)});
 btn.textContent='Notifications on';paintNt(true)}catch(e){alert('Could not turn on: '+e.message)}};
function paintNt(on){var s=document.getElementById('ntst');if(s)s.textContent=on?'On':'Off';if(on)btn.textContent='Notifications on'}
(async function(){try{if(!('PushManager' in window)||!('Notification' in window)||Notification.permission!=='granted')return;var reg=await navigator.serviceWorker.getRegistration();var sb=reg&&await reg.pushManager.getSubscription();if(!sb)return;paintNt(true);
 for(var w=0;w<40&&!aes;w++)await new Promise(function(r){setTimeout(r,500)});
 var k='ps330'+TOPIC;if(aes&&!sessionStorage.getItem(k)){sessionStorage.setItem(k,'1');await fire({t:'ps',id:'ps'+Date.now(),f:'ph',d:DEV,ep:sb.endpoint,ts:Math.floor(Date.now()/1000)})}}catch(e){}})();
})();
/* v345: one phone app, several TVs: switch in Settings */
(function(){
 function list(){try{return JSON.parse(ls('xtvs')||'[]')}catch(e){return[]}}
 function save(l){ls('xtvs',JSON.stringify(l))}
 if(KEY){var l=list(),f=l.filter(function(x){return x.k===KEY})[0];if(f)f.n=TVNAME;else l.push({k:KEY,n:TVNAME});save(l)}
 function go(x){ls('xk',x.k);ls('xtv',x.n);ls('xtv_set','1');location.hash='#k='+x.k+'&n='+encodeURIComponent(x.n);location.reload()}
 function btn(t){var b=document.createElement('button');b.type='button';b.textContent=t;b.style.cssText='padding:12px 14px;border-radius:14px;border:1px solid var(--line);background:var(--bar);color:var(--tx);font:inherit;text-align:left';return b}
 function build(hub){var d=document.createElement('div');d.style.cssText='margin:14px 0;display:flex;flex-direction:column;gap:8px';
  var t=document.createElement('div');t.textContent='My TVs';t.style.cssText='font-weight:600;opacity:.7;font-size:14px';d.appendChild(t);
  list().forEach(function(x){var b=btn(x.n+(x.k===KEY?'  \u2713':''));b.onclick=function(){if(x.k!==KEY)go(x)};d.appendChild(b)});
  if(!hub){var a=btn('+ Add another TV');a.onclick=function(){ls('xk',null);location.hash='';location.reload()};d.appendChild(a)}
  return d}
 var c=$('clr');if(c&&c.parentNode)c.parentNode.insertBefore(build(false),c);
 var p=$('paste');if(p&&p.parentNode&&list().length)p.parentNode.appendChild(build(true));
})();

/* v348: Messages list with pinned TVs, Select Messages, Edit Pins, Name & Photo */
var GR=[['#aec0e6','#6f78b8'],['#f2a672','#b5483a'],['#86cdae','#2d7a66'],['#eba3c9','#9f4589'],['#f4da78','#c4843a'],['#6f8eff','#16288a']];
var FF=['-apple-system,Helvetica,Arial,sans-serif','Georgia,"Times New Roman",serif','-apple-system,Helvetica,Arial,sans-serif','Menlo,Courier,monospace'];
(function(){var s=document.createElement('style');s.textContent=[
'#lst{position:absolute;left:56px;top:calc(env(safe-area-inset-top,0px) + 17px);width:38px;height:38px;border-radius:50%;border:0;background:var(--fld);color:var(--tx);display:flex;align-items:center;justify-content:center;padding:0;font-size:20px}',
'.v8ov{position:absolute;left:0;right:0;top:0;bottom:0;z-index:12;background:var(--bg);display:none;flex-direction:column}',
'.v8top{flex:none;display:flex;align-items:center;justify-content:space-between;padding:calc(env(safe-area-inset-top,0px) + 10px) 14px 8px;position:relative}',
'.v8top h1{margin:0;font-size:19px;font-weight:700}',
'.v8btn{min-width:42px;height:42px;border-radius:21px;border:1px solid var(--line);background:var(--bar);color:var(--tx);font:inherit;font-size:16px;font-weight:600;padding:0 14px;display:flex;align-items:center;justify-content:center}',
'.v8btn.blue{background:var(--acc);color:#fff;border-color:var(--acc)}.v8btn.bad{color:var(--bad)}',
'.v8sc{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding-bottom:calc(env(safe-area-inset-bottom,0px) + 80px)}',
'#v8p{display:none;gap:16px;padding:10px 16px 14px;justify-content:center;flex-wrap:wrap}',
'.v8pc{position:relative;width:88px;text-align:center}',
'.v8pav,.v8av{display:flex;align-items:center;justify-content:center;color:#fff;overflow:hidden}',
'.v8pav{width:84px;height:84px;border-radius:50%;margin:0 auto;font-size:34px;box-shadow:0 6px 16px rgba(0,0,0,.25)}',
'.v8pav img,.v8av img{width:100%;height:100%;object-fit:cover}',
'.v8pn{font-size:13px;color:var(--sub);margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.v8pm{position:absolute;left:0;top:0;width:28px;height:28px;border-radius:50%;background:#6e6e73;color:#fff;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:700}',
'.v8r{display:flex;align-items:center;gap:12px;padding:10px 16px;border-bottom:1px solid var(--line)}',
'.v8av{width:48px;height:48px;border-radius:50%;flex:none;font-size:21px}',
'.v8c{flex:1;min-width:0}.v8n{font-weight:700;font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.v8v{font-size:14px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.v8t{font-size:13px;color:var(--sub)}',
'.v8pin{width:38px;height:38px;border-radius:50%;background:#f5c842;display:flex;align-items:center;justify-content:center;font-size:18px;flex:none}',
'.v8chk{width:26px;height:26px;border-radius:50%;border:2px solid var(--sub);flex:none;display:flex;align-items:center;justify-content:center;color:#fff;font-size:16px}.v8chk.on{background:var(--acc);border-color:var(--acc)}',
'#v8m{position:absolute;right:14px;top:calc(env(safe-area-inset-top,0px) + 58px);background:var(--bg2);border:1px solid var(--line);border-radius:20px;box-shadow:0 8px 30px rgba(0,0,0,.4);padding:6px 0;display:none;z-index:3;min-width:240px}',
'#v8m div{padding:13px 18px;font-size:17px}',
'#v8s{position:absolute;left:0;right:0;bottom:0;display:none;gap:8px;padding:10px 14px calc(env(safe-area-inset-bottom,0px) + 10px);background:var(--bar);border-top:1px solid var(--line)}',
'#v8s .v8btn{flex:1}',
'.v8e{z-index:14;overflow-y:auto}',
'.v8seg{display:flex;background:rgba(127,127,127,.25);border-radius:22px;padding:3px}.v8seg b{padding:9px 20px;border-radius:19px;font-size:15px;font-weight:600}.v8seg b.on{background:rgba(0,0,0,.28)}',
'#v8pv{margin:8px auto 4px;display:flex;align-items:center;justify-content:center;color:#fff;overflow:hidden;font-size:80px;flex:none}',
'#v8pv.c{width:210px;height:210px;border-radius:50%}#v8pv.p{width:168px;height:270px;border-radius:30px;flex-direction:column}',
'#v8pv img{width:100%;height:100%;object-fit:cover}',
'.v8in{width:calc(100% - 28px);margin:6px 14px;border:0;background:rgba(127,127,127,.25);color:var(--tx);border-radius:12px;padding:12px 14px;font:inherit;font-size:17px;outline:none}',
'.v8chips{display:flex;gap:12px;padding:6px 14px 12px;overflow-x:auto}',
'.v8chip{width:64px;height:64px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;color:#fff;font-size:24px;border:3px solid transparent;overflow:hidden}.v8chip.on{border-color:#fff}',
'.v8lab{margin:8px 18px 2px;font-size:13px;opacity:.75;font-weight:600}',
'.v8row{display:flex;align-items:center;justify-content:space-between;margin:10px 14px;padding:13px 16px;border-radius:14px;background:rgba(127,127,127,.25);font-size:17px}'
].join('\n');document.head.appendChild(s)})();

function pinsL(){try{return JSON.parse(ls('xpins')||'[]')}catch(e){return[]}}
function setPins(a){ls('xpins',JSON.stringify(a.slice(0,9)))}
function tvsL(){try{return JSON.parse(ls('xtvs')||'[]')}catch(e){return[]}}
function prevOf(k){try{return JSON.parse(ls('xprev'+k)||'null')}catch(e){return null}}
function tprof(k){try{return JSON.parse(ls('xtvp'+k)||'{}')}catch(e){return{}}}
function chr1(s){return Array.from(s)[0]||''}
function initialsOf(n){n=String(n||'').trim();if(!n)return'?';var w=n.split(/\s+/);return(chr1(w[0])+(w.length>1?chr1(w[w.length-1]):'')).toUpperCase()}
function hashOf(s){var h=0;s=String(s||'');for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return Math.abs(h)}
function paintFace(el,o){
 el.textContent='';el.style.background='';el.style.fontFamily='';el.style.fontWeight='';el.style.fontStyle='';
 if(o.photo){var i=document.createElement('img');i.src='data:image/jpeg;base64,'+o.photo;el.appendChild(i);return}
 var c=(o.col===undefined||o.col<0)?hashOf(o.text)%GR.length:(o.col%GR.length),g=GR[c];
 el.style.background='linear-gradient(180deg,'+g[0]+','+g[1]+')';
 if(o.emoji){el.textContent=o.emoji;return}
 var st=(o.style|0)%4;el.textContent=initialsOf(o.text);el.style.fontFamily=FF[st];el.style.fontWeight=st===1?'400':'700';el.style.fontStyle=st===2?'italic':'normal';
}
function tvFaceOpts(k,name){var p=tprof(k),has=(p.e!==undefined||p.p||p.m!==undefined||p.c!==undefined);return{photo:p.p||'',emoji:has?(p.e||''):TV_EMO,text:name,style:p.m||0,col:p.c===undefined?-1:p.c}}
function tvFace(el){paintFace(el,tvFaceOpts(KEY,TVNAME))}
function tvProfIn(o){
 if(o.te===undefined&&o.tm===undefined&&o.tc===undefined&&typeof o.tph!=='string')return;
 var p=tprof(KEY),ch=0;
 if(typeof o.te==='string'){var e=o.te.slice(0,12);if(p.e!==e){p.e=e;ch=1}}
 if(o.tm!==undefined&&p.m!==(+o.tm|0)){p.m=+o.tm|0;ch=1}
 if(o.tc!==undefined&&p.c!==(+o.tc|0)){p.c=+o.tc|0;ch=1}
 if(typeof o.tph==='string'&&o.tph.length<=2500&&p.p!==o.tph){p.p=o.tph;ch=1}
 if(ch){ls('xtvp'+KEY,JSON.stringify(p));title()}
}
var _render=render;render=function(){var r=_render.apply(this,arguments);try{var best=null;Object.keys(H).forEach(function(k){var m=H[k];if(m&&!m.un&&(!best||m.ts>best.ts))best=m});if(best)ls('xprev'+KEY,JSON.stringify({x:best.img?'\uD83D\uDCF7 Photo':String(best.x||'').slice(0,60),ts:best.ts,me:best.d===DEV?1:0}))}catch(e){}return r};

/* ---- the Messages list ---- */
var app=$('app'),mode='list',sel={};
var ov=document.createElement('div');ov.className='v8ov';ov.id='v8ov';
ov.innerHTML='<div class="v8top"><button type="button" class="v8btn" id="v8x">\u2715</button><h1>Messages</h1><button type="button" class="v8btn" id="v8mb" aria-label="Menu">\u2630</button><div id="v8m"></div></div><div class="v8sc"><div id="v8p"></div><div id="v8r"></div></div><div id="v8s"></div>';
app.appendChild(ov);
var lb=document.createElement('button');lb.type='button';lb.id='lst';lb.setAttribute('aria-label','Messages');lb.textContent='\u2630';$('top').appendChild(lb);
function openTv(x){if(x.k===KEY){closeList();return}ls('xk',x.k);ls('xtv',x.n);ls('xtv_set','1');location.hash='#k='+x.k+'&n='+encodeURIComponent(x.n);location.reload()}
function openList(){mode='list';sel={};ov.style.display='flex';drawList()}
function closeList(){ov.style.display='none';$('v8m').style.display='none'}
function when(ts){return dayName(ts)==='Today'?stamp(ts):dayName(ts)}
function tvAv(el,x){paintFace(el,tvFaceOpts(x.k,x.n))}
function drawList(){
 var L=tvsL(),P=pinsL(),pr=$('v8p'),rows=$('v8r'),byK={};pr.textContent='';rows.textContent='';
 L.forEach(function(x){byK[x.k]=x});
 var pl=P.filter(function(k){return byK[k]});
 pr.style.display=pl.length?'flex':'none';
 $('v8x').textContent=mode==='pins'?'\u2713':'\u2715';$('v8x').className='v8btn'+(mode==='pins'?' blue':'');
 $('v8mb').style.visibility=mode==='list'?'visible':'hidden';
 pl.forEach(function(k){var x=byK[k],c=document.createElement('div');c.className='v8pc';
  var av=document.createElement('div');av.className='v8pav';tvAv(av,x);c.appendChild(av);
  if(mode==='pins'){var m=document.createElement('b');m.className='v8pm';m.textContent='\u2212';c.appendChild(m)}
  var nm=document.createElement('div');nm.className='v8pn';nm.textContent=x.n;c.appendChild(nm);
  c.onclick=function(){if(mode==='pins'){setPins(pl.filter(function(q){return q!==k}));drawList()}else if(mode==='select'){tog(k)}else openTv(x)};
  pr.appendChild(c)});
 L.filter(function(x){return pl.indexOf(x.k)<0}).forEach(function(x){
  var r=document.createElement('div');r.className='v8r';
  if(mode==='select'){var ck=document.createElement('div');ck.className='v8chk'+(sel[x.k]?' on':'');ck.textContent=sel[x.k]?'\u2713':'';r.appendChild(ck)}
  var av=document.createElement('div');av.className='v8av';tvAv(av,x);r.appendChild(av);
  var cc=document.createElement('div');cc.className='v8c';var n=document.createElement('div');n.className='v8n';n.textContent=x.n;cc.appendChild(n);
  var pv=prevOf(x.k),v=document.createElement('div');v.className='v8v';v.textContent=pv?((pv.me?'You: ':'')+pv.x):'No messages yet';cc.appendChild(v);r.appendChild(cc);
  if(pv&&mode!=='pins'){var tt=document.createElement('div');tt.className='v8t';tt.textContent=when(pv.ts);r.appendChild(tt)}
  if(mode==='pins'){var pb=document.createElement('div');pb.className='v8pin';pb.textContent='\uD83D\uDCCC';r.appendChild(pb)}
  r.onclick=function(){if(mode==='pins'){if(pl.length>=9){alert('Nine pins is the most');return}setPins(pl.concat([x.k]));drawList()}else if(mode==='select'){tog(x.k)}else openTv(x)};
  rows.appendChild(r)});
 var sb=$('v8s');sb.style.display=mode==='select'?'flex':'none';
 if(mode==='select'){var n=Object.keys(sel).length;sb.innerHTML='';
  function b(t,cls,fn){var e=document.createElement('button');e.type='button';e.className='v8btn '+(cls||'');e.textContent=t;e.onclick=fn;sb.appendChild(e);return e}
  var allP=n>0&&Object.keys(sel).every(function(k){return P.indexOf(k)>=0});
  b(allP?'Unpin':'Pin',null,function(){var cur=pinsL();if(allP)cur=cur.filter(function(k){return!sel[k]});else Object.keys(sel).forEach(function(k){if(cur.indexOf(k)<0)cur.push(k)});setPins(cur);mode='list';sel={};drawList()});
  var rm=b('Remove ('+n+')','bad',function(){if(!n)return;if(rm.getAttribute('data-s')!=='1'){rm.setAttribute('data-s','1');rm.textContent='Sure?';return}
   var keep=tvsL().filter(function(x){return!sel[x.k]||x.k===KEY});ls('xtvs',JSON.stringify(keep));setPins(pinsL().filter(function(k){return!sel[k]||k===KEY}));Object.keys(sel).forEach(function(k){if(k!==KEY)ls('xprev'+k,null)});mode='list';sel={};drawList()});
  b('Done',null,function(){mode='list';sel={};drawList()})}
}
function tog(k){if(sel[k])delete sel[k];else sel[k]=1;drawList()}
lb.onclick=openList;$('v8x').onclick=function(){if(mode==='pins'){mode='list';drawList()}else closeList()};
$('v8mb').onclick=function(e){e.stopPropagation();var m=$('v8m');if(m.style.display==='block'){m.style.display='none';return}m.innerHTML='';
 [['\u2611  Select Messages',function(){mode='select';sel={};drawList()}],['\uD83D\uDCCC  Edit Pins',function(){mode='pins';drawList()}],['\uD83D\uDC64  Set Up Name & Photo',function(){openNpe()}],['\u2699\uFE0F  Settings',function(){closeList();sheet(false)}]].forEach(function(it){var d=document.createElement('div');d.textContent=it[0];d.onclick=function(ev){ev.stopPropagation();m.style.display='none';it[1]()};m.appendChild(d)});m.style.display='block'};
ov.onclick=function(){$('v8m').style.display='none'};

/* ---- Name & Photo ---- */
var npe=document.createElement('div');npe.className='v8ov v8e';npe.id='v8e';
npe.innerHTML='<div class="v8top"><button type="button" class="v8btn" id="v8ex">\u2715</button><div class="v8seg" id="v8sg"><b data-p="0">Avatar</b><b data-p="1">Poster</b></div><button type="button" class="v8btn" id="v8ok">\u2713</button></div><div id="v8pv" class="c"></div><input class="v8in" id="v8nm" placeholder="Your name" maxlength="20" autocomplete="off"><input class="v8in" id="v8em" placeholder="Emoji (tap and pick one)" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"><div class="v8row" id="v8ph"><span>Choose a photo</span><span>\uD83D\uDDBC\uFE0F</span></div><div class="v8row" id="v8rp"><span>Use my initials instead</span><span></span></div><div class="v8lab">Initials style</div><div class="v8chips" id="v8st"></div><div class="v8lab">Colour</div><div class="v8chips" id="v8cl"></div><div class="v8row"><span>Name and Photo Sharing</span><button class="tog" id="v8sh" type="button" aria-label="Sharing"></button></div><div class="small" style="margin:0 20px 24px">When it is on, the TV shows your name, picture and colour. When it is off, the TV only sees your first letter.</div>';
app.appendChild(npe);
var snap=null,poster=0,nameDraft='';
function colOf(){return MC<0?hashOf(nameDraft||me)%GR.length:MC}
function drawNpe(){
 var pv=$('v8pv');pv.className=poster?'p':'c';pv.textContent='';pv.style.background='';
 var o={photo:poster?'':PH,emoji:EMO,text:nameDraft||me,style:MS,col:colOf()};
 if(poster){var g=GR[colOf()%GR.length];pv.style.background='linear-gradient(180deg,'+g[0]+','+g[1]+')';var c=document.createElement('div');c.style.cssText='width:96px;height:96px;border-radius:50%;background:rgba(255,255,255,.2);border:2px solid rgba(255,255,255,.4);display:flex;align-items:center;justify-content:center;font-size:'+(EMO?'46':'40')+'px;overflow:hidden';paintFace(c,{photo:PH,emoji:EMO,text:nameDraft||me,style:MS,col:colOf()});if(!PH){c.style.background='rgba(255,255,255,.2)'}pv.appendChild(c);var n=document.createElement('div');n.style.cssText='font-size:19px;font-weight:700;margin-top:14px;padding:0 10px;text-align:center';n.textContent=nameDraft||me||'You';pv.appendChild(n)}
 else paintFace(pv,o);
 var bgc=GR[colOf()%GR.length];npe.style.background='linear-gradient(180deg,'+bgc[1]+',#0b1220)';npe.style.color='#fff';
 Array.prototype.forEach.call($('v8sg').children,function(b){b.className=(+b.getAttribute('data-p'))===poster?'on':''});
 $('v8rp').style.display=(EMO||PH)?'flex':'none';$('v8sh').className='tog'+(SH?' on':'');
 var st=$('v8st');st.textContent='';[0,1,2,3].forEach(function(i){var c=document.createElement('div');c.className='v8chip'+(MS===i?' on':'');paintFace(c,{emoji:'',text:nameDraft||me,style:i,col:colOf()});c.style.fontSize='22px';c.onclick=function(){MS=i;EMO='';$('v8em').value='';drawNpe()};st.appendChild(c)});
 var cl=$('v8cl');cl.textContent='';GR.forEach(function(g,i){var c=document.createElement('div');c.className='v8chip'+(colOf()===i?' on':'');c.style.background='linear-gradient(180deg,'+g[0]+','+g[1]+')';c.onclick=function(){MC=i;drawNpe()};cl.appendChild(c)});
}
function openNpe(){closeList();snap={me:me,EMO:EMO,PH:PH,MS:MS,MC:MC,SH:SH};nameDraft=me;poster=0;$('v8nm').value=me;$('v8em').value=EMO;npe.style.display='flex';drawNpe()}
$('v8nm').oninput=function(){nameDraft=this.value.replace(/[\n]/g,'').slice(0,20);drawNpe()};
$('v8em').oninput=function(){var e=emoOf(this.value);EMO=e;if(e)PH='';this.value=e;drawNpe()};
$('v8ph').onclick=function(){$('pickPhoto').click()};
$('v8rp').onclick=function(){EMO='';PH='';$('v8em').value='';drawNpe()};
$('v8sh').onclick=function(){SH=!SH;drawNpe()};
Array.prototype.forEach.call($('v8sg').children,function(b){b.onclick=function(){poster=+b.getAttribute('data-p');drawNpe()}});
$('v8ex').onclick=function(){if(snap){me=snap.me;EMO=snap.EMO;PH=snap.PH;MS=snap.MS;MC=snap.MC;SH=snap.SH}npe.style.display='none'};
$('v8ok').onclick=function(){var v=(nameDraft||'').trim();if(!v){$('v8nm').focus();return}
 me=v;ls('xn',me);ls('xe',EMO);ls('xph',PH);ls('xms',String(MS));ls('xmc',String(MC));ls('xshare',SH?'1':'0');
 npe.style.display='none';title();render();begin();profile();applyLook()};
var _paintSheet=paintSheet;paintSheet=function(){_paintSheet();if(npe.style.display==='flex'){$('v8em').value=EMO;drawNpe()}};
title();

/* v349: quick replies above the message box */
var QR=['Hello','Hello, how are you doing?','Hi! What\'s up?','Good morning!','Good night!','On my way','Be right back','Thank you!','Sounds good','Okay','Yes','No','Can you call me?','I love you','Dinner is ready','What are we watching?','I\'m home','Come to the living room','Happy birthday!','See you soon'];
(function(){var s=document.createElement('style');s.textContent='#qr{display:none;flex:none;gap:8px;overflow-x:auto;white-space:nowrap;padding:7px 10px;background:var(--bar);border-top:1px solid var(--line);-webkit-overflow-scrolling:touch}#qr b{flex:none;padding:7px 13px;border-radius:17px;background:var(--fld);color:var(--tx);font-size:15px;font-weight:500}';document.head.appendChild(s)})();
var qrBox=document.createElement('div');qrBox.id='qr';$('f').insertBefore(qrBox,$('bar'));
function qrPool(){var seen={},out=[];Object.keys(H).map(function(k){return H[k]}).filter(function(m){return m&&m.d===DEV&&!m.un&&m.x&&m.x.length>1&&m.x.length<80&&!m.img}).sort(function(a,b){return b.ts-a.ts}).forEach(function(m){if(!seen[m.x]&&out.length<8){seen[m.x]=1;out.push(m.x)}});QR.forEach(function(q){if(!seen[q]){seen[q]=1;out.push(q)}});return out}
function qrPick(){var raw=t.value.trim(),lo=raw.toLowerCase(),pool=qrPool(),out=[];
 if(lo){pool.forEach(function(p){if(out.length<6&&p.toLowerCase().indexOf(lo)===0&&p.toLowerCase()!==lo)out.push(p)});
  var last=lo.slice(lo.lastIndexOf(' ')+1);
  if(last)pool.forEach(function(p){if(out.length>=6||out.indexOf(p)>=0||p.toLowerCase()===lo)return;if(p.toLowerCase().split(/\s+/).some(function(w){return w.indexOf(last)===0}))out.push(p)})}
 pool.forEach(function(p){if(out.length<6&&out.indexOf(p)<0&&p.toLowerCase()!==lo)out.push(p)});return out}
function qrDraw(){var on=!editing&&(document.activeElement===t||t.value.trim());qrBox.style.display=on&&me?'flex':'none';if(!on)return;qrBox.textContent='';
 qrPick().forEach(function(p){var b=document.createElement('b');b.textContent=p;b.onclick=function(){t.value=p;t.oninput();t.focus();qrDraw()};qrBox.appendChild(b)});qrBox.scrollLeft=0}
t.addEventListener('input',qrDraw);t.addEventListener('focus',qrDraw);t.addEventListener('blur',function(){setTimeout(qrDraw,250)});
var _send=send;send=function(x){var r=_send.apply(this,arguments);setTimeout(qrDraw,50);return r};
/* v350: pin a message, auto-delete on this phone, delete history with a TV */
(function(){
var bar=document.createElement('div');bar.style.cssText='display:none;flex:none;align-items:center;gap:10px;padding:9px 14px;background:var(--bar);border-bottom:1px solid var(--line)';
var bt=document.createElement('span');bt.style.cssText='flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis';
var bx=document.createElement('b');bx.textContent='\u2715';bx.style.padding='0 6px';bar.appendChild(bt);bar.appendChild(bx);box.parentNode.insertBefore(bar,box);
function pinId(){return null}
function label(m){return m.img?'Photo':String(m.x||'File')}
function banner(){var m=H[pinId()];bar.style.display=m&&!m.un?'flex':'none';if(m)bt.textContent='\uD83D\uDCCC '+label(m)}
bx.onclick=function(){ls('xpm'+KEY,null);banner()};
function expire(){var t=+ls('xttl'+KEY)||0;if(!t)return 0;var now=Date.now()/1000,ids=Object.keys(H).filter(function(k){var s=H[k].ts;return now-(s>1e12?s/1000:s)>t*86400});if(ids.length){delId(ids);ids.forEach(function(k){delete H[k]});save()}return ids.length}
var r0=render;render=function(){expire();var r=r0.apply(this,arguments);banner();return r};
setInterval(function(){if(expire())render()},60000);
var mi=document.createElement('div'),days=[0,1,7,30];
function name(){var t=+ls('xttl'+KEY)||0;mi.textContent='\u23F1  Auto-delete here: '+(t?t+(t>1?' days':' day'):'Off')}
mi.onclick=function(e){e.stopPropagation();var t=days[(days.indexOf(+ls('xttl'+KEY)||0)+1)%4];
 if(t&&!confirm('Delete messages in this chat older than '+t+' day(s) from this phone? The TV keeps its copy.'))t=0;
 ls('xttl'+KEY,t?String(t):null);name();render()};
name();$('v8m').appendChild(mi);
var d0=drawList;drawList=function(){d0.apply(this,arguments);if(mode!=='select')return;var rm=$('v8s').querySelector('.bad');if(!rm)return;var f=rm.onclick;rm.textContent=rm.textContent.replace('Remove','Delete');
 rm.onclick=function(){var go=rm.getAttribute('data-s')==='1',ks=Object.keys(sel).filter(function(k){return k!==KEY});f();if(go)ks.forEach(function(k){subtle.digest('SHA-256',enc.encode('topic:'+k)).then(function(h){ls('xh'+'xv1-'+hex(h).slice(0,40),null)})});ks.forEach(function(k){if(go)ls('xpm'+k,null)})}};
render();
})();
(function(){var d=document.createElement('div');d.textContent='\u27F3  Resend all failed';d.onclick=function(e){e.stopPropagation();$('v8m').style.display='none';closeList();Object.keys(H).forEach(function(k){var m=H[k];if(m.d===DEV&&m.st===-1)resend(m)})};$('v8m').appendChild(d)})();
/* v352: poster designer (saved on this phone) */
(function(){var row=document.createElement('div');row.style.cssText='display:none;gap:8px;justify-content:center;flex:none;padding:6px';
var P;try{P=JSON.parse(ls('xpd')||'{}')}catch(e){P={}}
var COL=['#fff','#ffe45c','#ff8fb1','#7ee8ff','#111'],SIZE=[22,30,40],ANG=[180,135,90,0];
[['Background','a',ANG],['Name color','c',COL],['Name size','s',SIZE]].forEach(function(o){var b=document.createElement('button');b.type='button';b.className='v8btn';b.textContent=o[0];b.onclick=function(){P[o[1]]=((P[o[1]]|0)+1)%o[2].length;ls('xpd',JSON.stringify(P));drawNpe()};row.appendChild(b)});
$('v8pv').parentNode.insertBefore(row,$('v8pv').nextSibling);
var d0=drawNpe;drawNpe=function(){d0.apply(this,arguments);row.style.display=poster?'flex':'none';if(!poster)return;var pv=$('v8pv'),g=GR[colOf()%GR.length];pv.style.background='linear-gradient('+ANG[P.a|0]+'deg,'+g[0]+','+g[1]+')';var nm=pv.lastElementChild;if(nm){nm.style.color=COL[P.c|0];nm.style.fontSize=SIZE[P.s|0]+'px'}}})();
/* v354: Name & Photo scrolls, emoji picks */
(function(){var st=document.createElement('style');st.textContent='.v8e>*{flex-shrink:0!important}.v8e{padding-bottom:calc(env(safe-area-inset-bottom,0px) + 40px)}';document.head.appendChild(st);
var lab=document.createElement('div');lab.className='v8lab';lab.textContent='Quick emoji';var row=document.createElement('div');row.className='v8chips';
['\uD83D\uDC2F','\uD83D\uDC36','\uD83D\uDC31','\uD83E\uDD81','\uD83D\uDC3C','\uD83D\uDE0E','\uD83D\uDE00','\uD83D\uDD25','\u2B50','\uD83C\uDFAE','\u26BD','\uD83C\uDF0A'].forEach(function(e){var c=document.createElement('div');c.className='v8chip';c.textContent=e;c.style.fontSize='24px';c.onclick=function(){EMO=e;$('v8em').value=e;drawNpe()};row.appendChild(c)});
var at=$('v8ph');at.parentNode.insertBefore(lab,at);at.parentNode.insertBefore(row,at)})();
/* v355: Name & Photo details: name counter, how the TV sees you, poster choices in words, reset poster */
(function(){try{
var nm=$('v8nm'),par=nm.parentNode;
var cnt=document.createElement('div');cnt.className='small';cnt.style.cssText='margin:-2px 22px 4px;text-align:right';
var lab=document.createElement('div');lab.className='v8lab';lab.textContent='How the TV sees you';
var tv=document.createElement('div');tv.style.cssText='margin:4px 18px 8px;padding:10px 14px;border-radius:28px;background:rgba(127,127,127,.22);display:flex;align-items:center;gap:12px;flex:none';
var face=document.createElement('div');face.style.cssText='width:40px;height:40px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;color:#fff;overflow:hidden;font-size:20px';
var tx=document.createElement('div');tx.style.cssText='min-width:0;line-height:1.25';
tv.appendChild(face);tv.appendChild(tx);
par.insertBefore(cnt,nm.nextSibling);par.insertBefore(lab,cnt.nextSibling);par.insertBefore(tv,lab.nextSibling);
var ps=document.createElement('div');ps.className='small';ps.style.cssText='margin:2px 22px 6px;text-align:center;display:none';par.insertBefore(ps,nm);
var rs=document.createElement('div');rs.className='v8row';rs.innerHTML='<span>Reset poster style</span><span></span>';rs.style.display='none';
var shRow=$('v8sh').parentNode;par.insertBefore(rs,shRow);
var ANGN=['Down','Diagonal','Sideways','Up'],COLN=['White','Yellow','Pink','Blue','Black'],SIZN=['Small','Medium','Large'];
function pd(){try{return JSON.parse(ls('xpd')||'{}')}catch(e){return {}}}
rs.onclick=function(){ls('xpd',null);drawNpe()};
var d1=drawNpe;drawNpe=function(){d1.apply(this,arguments);try{
 var n=(nameDraft||me||'').trim();cnt.textContent=(nameDraft||'').length+' / 20';
 face.textContent='';face.style.background='';
 if(SH){paintFace(face,{photo:PH,emoji:EMO,text:n,style:MS,col:colOf()});tx.innerHTML='';var a=document.createElement('div');a.style.fontWeight='700';a.textContent=n||'You';var b=document.createElement('div');b.className='small';b.textContent='Hey';tx.appendChild(a);tx.appendChild(b)}
 else{var g=GR[colOf()%GR.length];face.style.background='linear-gradient(180deg,'+g[0]+','+g[1]+')';face.textContent=(n.charAt(0)||'?').toUpperCase();tx.innerHTML='';var a2=document.createElement('div');a2.style.fontWeight='700';a2.textContent='Sharing is off';var b2=document.createElement('div');b2.className='small';b2.textContent='The TV only sees your first letter';tx.appendChild(a2);tx.appendChild(b2)}
 var p=pd();ps.style.display=poster?'block':'none';rs.style.display=poster?'flex':'none';
 ps.textContent='Background: '+ANGN[p.a|0]+'  \u00B7  Name color: '+COLN[p.c|0]+'  \u00B7  Name size: '+SIZN[p.s|0];
}catch(e){}};
drawNpe();
}catch(e){}})();
})();
