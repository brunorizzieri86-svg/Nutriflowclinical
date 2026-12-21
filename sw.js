/* NutriFlow Clinical · service worker v0.13.1
   Rede primeiro (sempre a versão mais nova); sem rede, abre a cópia guardada neste aparelho.
   Só arquivos do próprio site. Nada de dados de pacientes passa por aqui. */
const CACHE='nutriflow-clinical-v0.13.1';
const CORE=['./install.js','./install.css','./plano.js','./plano.css','./nutriflow-t.png','./bruno-rizzieri-t.png','./developer-signatures-t.webp','./library-v12.css','./layout.css','./layout.js','./access.js','./developer-signatures.webp','./','./index.html','./manifest.webmanifest','./icon.svg','./nf-180.png','./nf-192.png','./nf-512.png','./nutriflow.png','./bruno-rizzieri.png','./prato.webp','./dna.webp','./azul.webp','./menta.webp','./bowl.png','./pdf-lib.min.js','./core.js','./experience.js','./security.js','./protection.js','./metrics.js','./voice.js','./report.js','./app.js','./manage.js','./foodbase.js','./library.js','./goals.js','./catalog.js','omni.js','patientx.js','progress.js','reports.js','pay.js','evoimport.js','cloud.js','mask.js','lanc.js','msg.js','ficha.js','ficha.css','vendor/supabase.js','vendor/pdf.min.mjs','vendor/pdf.worker.min.mjs','./tutorial.js','./import.js','./phone.js','./styles.css','./upgrade.css','./import.css','./phone.css','./clinical.css','./identity.css','./studio.css','./collection.css','./security.css','./catalog.css','./privacidade.html','./termos.html'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>Promise.all(CORE.map(u=>c.add(u).catch(()=>{})))))});
self.addEventListener('activate',e=>{e.waitUntil(Promise.all([self.clients.claim(),caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('nutriflow-clinical-')&&k!==CACHE).map(k=>caches.delete(k))))]))});
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;
 const u=new URL(r.url);if(u.origin!==self.location.origin)return;
 e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>{
  if(res&&res.status===200&&res.type==='basic'){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp)).catch(()=>{})}
  return res
 }).catch(async()=>(await caches.match(r,{ignoreSearch:true}))||(r.mode==='navigate'?await caches.match('./index.html'):new Response('',{status:504,statusText:'Sem conexão'}))))
});
