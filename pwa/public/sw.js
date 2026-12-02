const CACHE = 'box-days-shell-v8';
const pad = n => String(n).padStart(2,'0');
const art = [
  'aside-clover-cloud.png','aside-ribbon.png','hero-soft.png','motif-cloud.png','motif-flower.png',
  'wrapper-closed.png','wrapper-crumpled.png','wrapper-peel-01.png','wrapper-peel-02.png',
  'wrapper-peel-03.png','wrapper-peel-04.png',
  ...Array.from({length:12},(_,i)=>'choco-'+pad(i+1)+'.png'),
  ...Array.from({length:7},(_,i)=>'doodle-'+pad(i+1)+'.png')
];
const shell = ['./','./index.html','./styles.css','./app.js','./data.js','./manifest.webmanifest',
  './icons/icon-192.png','./icons/icon-512.png','./icons/icon-maskable-512.png',...art.map(name=>'./assets/'+name)];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(shell)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('box-days-shell-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('message',event=>{
  if(event.data==='BOX_VERSION' && event.ports[0])event.ports[0].postMessage(CACHE);
});
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url),scope=new URL(self.registration.scope);
  if(request.method!=='GET'||url.origin!==scope.origin||url.pathname.startsWith(scope.pathname+'api/'))return;
  if(request.mode==='navigate'){
    event.respondWith(fetch(request).catch(()=>caches.match('./index.html')));
    return;
  }
  event.respondWith(caches.match(request).then(hit=>hit||fetch(request)));
});
