self.addEventListener('push',function(e){e.waitUntil((async function(){
 var c=await caches.open('badge'),r=await c.match('/n'),n=(r?+(await r.text()):0)+1;await c.put('/n',new Response(String(n)));
 if(self.navigator.setAppBadge)await self.navigator.setAppBadge(n);
 var q=false;try{var qr=await c.match('/q'),qo=qr?await qr.json():null;if(qo&&qo.on){var d=new Date(),m=d.getHours()*60+d.getMinutes(),mm=function(x){var p=String(x).split(':');return(+p[0]||0)*60+(+p[1]||0)},a=mm(qo.a),b=mm(qo.b);q=a<=b?(m>=a&&m<b):(m>=a||m<b)}}catch(e){}
 await self.registration.showNotification('TV',{body:n>1?n+' new messages':'New message',tag:'tv',silent:q});
})())});
self.addEventListener('notificationclick',function(e){e.notification.close();e.waitUntil(clients.openWindow('./'))});
