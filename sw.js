// Guerra de Cores: service worker (v4). Todos os jogos ficam no mesmo endereço (edpbro1984.github.io),
// então este arquivo só mexe nos caches que começam com 'gdc-' e nunca apaga os dos outros jogos.
// SUBA O NÚMERO DA VERSÃO (gdc-v2, v3…) a cada atualização.
const PRE='gdc-',C=PRE+'v12',CORE=['./','./index.html','./js/live.js','./js/audio.js','./js/game.js','./manifest.json','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(CORE.map(f=>c.add(new Request(f,{cache:'reload'})).catch(()=>{})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith(PRE)&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.protocol.startsWith('ws'))return;
  if(u.origin!==location.origin)return;                                               // fotos do TikTok etc.: não mexe
  if(!u.pathname.startsWith(new URL(self.registration.scope).pathname))return;        // arquivos de outro jogo: não mexe
  // rede primeiro, sempre a versão nova; cache só quando a internet cair
  e.respondWith(fetch(r,{cache:'no-store'}).then(x=>{if(x.ok){const cp=x.clone();caches.open(C).then(c=>c.put(r,cp));}return x;})
    .catch(()=>caches.open(C).then(c=>c.match(r,{ignoreSearch:true})).then(x=>x||(r.mode==='navigate'?caches.open(C).then(c=>c.match('./index.html')):Response.error()))));});
