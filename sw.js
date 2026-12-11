self.addEventListener('push',function(e){e.waitUntil((async function(){
 var c=await caches.open('badge'),r=await c.match('/n'),n=(r?+(await r.text()):0)+1;await c.put('/n',new Response(String(n)));
 if(self.navigator.setAppBadge)await self.navigator.setAppBadge(n);
 await self.registration.showNotification('TV',{body:n>1?n+' new messages':'New message',tag:'tv'});
})())});
self.addEventListener('notificationclick',function(e){e.notification.close();e.waitUntil(clients.openWindow('./'))});
