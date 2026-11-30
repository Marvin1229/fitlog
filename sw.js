/* FitLog 離線快取：App 本體和 Firebase 程式庫存在手機裡，網路不好也能打開 */
const V='fitlog-v1';
const SHELL=['./','./manifest.json','./apple-touch-icon.png?v=3','./icon-512.png?v=3'];
const SDK=['firebase-app.js','firebase-auth.js','firebase-firestore.js'].map(f=>'https://www.gstatic.com/firebasejs/13.2.0/'+f);
self.addEventListener('install',e=>{e.waitUntil((async()=>{const c=await caches.open(V);
  await Promise.all([...SHELL.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})),
    ...SDK.map(u=>fetch(u,{mode:'cors'}).then(r=>r.ok&&c.put(u,r)).catch(()=>{}))]);
  await self.skipWaiting()})())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==V)await caches.delete(k);await self.clients.claim()})())});
const timeout=(p,ms)=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(new Error('timeout')),ms))]);
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  /* App 頁面：網路 2 秒內有回應就用最新版，否則用手機裡的版本 */
  if(r.mode==='navigate'&&u.origin===location.origin){e.respondWith((async()=>{const c=await caches.open(V);
    const net=fetch(r.url,{cache:'no-cache',credentials:'same-origin'}).then(res=>{if(res.ok)c.put('./',res.clone());return res});
    e.waitUntil(net.catch(()=>{}));
    try{return await timeout(net,2000)}catch(_){const hit=await c.match('./');if(hit)return hit;return net}})());return}
  /* Firebase 程式庫（固定版本）：有存就直接用 */
  if(u.href.includes('/firebasejs/')){e.respondWith((async()=>{const c=await caches.open(V),hit=await c.match(r.url);if(hit)return hit;
    const res=await fetch(r);if(res.ok)c.put(r.url,res.clone());return res})());return}
  /* 同網站的其他檔案（icon、manifest）：先用手機裡的，背景更新 */
  if(u.origin===location.origin){e.respondWith((async()=>{const c=await caches.open(V),hit=await c.match(r);
    const net=fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res});
    if(hit){e.waitUntil(net.catch(()=>{}));return hit}return net})());return}
  /* 其他（Firestore、登入）不經過快取 */
});
