const CACHE = 'box-days-shell-v13';

const art = [
  'pencil-box.webp','pencil-bonbons.webp','clover-cloud.webp','silk-ribbon.webp','tea-time.webp','paper-grain.webp'
];
const shell = ['./','./index.html','./styles.css?v=13','./paper.js?v=13','./mood.js?v=13','./ritual.js?v=13','./assets/widget.js?v=13','./assets/island.js?v=13','./app.js?v=13','./data.js','./manifest.webmanifest',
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
