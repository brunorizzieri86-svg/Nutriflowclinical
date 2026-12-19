/* NutriFlow Clinical · Nuvem (Supabase): login + sincronização em tempo real entre aparelhos.
   Só sincroniza o ambiente "Meus registros" (nunca a demonstração).
   Os dados continuam salvos neste aparelho; a nuvem é a cópia comum.
   Chave usada: a PÚBLICA (publishable). A proteção está nas regras RLS do banco. */
const Cloud=(()=>{
 const URL_='https://nwmbrbcchlcmwvguxwos.supabase.co',KEY='sb_publishable_tr193gxewvygP39mc1K9hw_7olTFJbn';
 const COLS=['patients','appointments','evaluations','notes','plans','foods','goals','checkins','transactions','tasks','documents','audit','catalog','quotes'];
 const ID=/^[a-zA-Z0-9_-]{1,100}$/,esc=N.esc;
 let sb=null,user=null,chan=null,meta=null,timer=null,pollT=null,busy=false,again=false,st='off',lastErr='',queue=[],qTimer=null,renderT=null,wired=false,resumed=false;
 const held=new Map(),LINK=['appointments','evaluations','notes','plans','goals','checkins'];
 if(typeof icons!=='undefined'&&!icons.cloud)icons.cloud='<path d="M7 18a4 4 0 0 1-.6-7.96A6 6 0 0 1 18.3 9.4 4.3 4.3 0 0 1 17.5 18z"/><path d="m9 14 2 2 4-4"/>';

 /* ---------- utilidades ---------- */
 function canon(v){
  if(v===null||typeof v!=='object')return JSON.stringify(v===undefined?null:v);
  if(Array.isArray(v))return '['+v.map(canon).join(',')+']';
  return '{'+Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+canon(v[k])).join(',')+'}'
 }
 function hash(v){const s=canon(v);let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}
  a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);
  return (4294967296*(2097151&b)+(a>>>0)).toString(36)+'.'+s.length}
 const live=()=>!!user&&typeof mode!=='undefined'&&mode==='test';
 function setSt(s,err=''){st=s;lastErr=err;chip();if(document.getElementById('cloud-body'))body()}
 function when(iso){if(!iso)return 'ainda não';try{return new Date(iso).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}catch{return iso}}
 const label={off:'Nuvem desligada',connecting:'Conectando…',syncing:'Sincronizando…',live:'Tempo real ligado',offline:'Sem conexão · salvo neste aparelho',error:'Erro na sincronização',demo:'Demonstração não sincroniza'};

 /* ---------- biblioteca ---------- */
 function loadLib(){
  if(window.supabase?.createClient)return Promise.resolve();
  return new Promise((res,rej)=>{
   const s=document.createElement('script');
   if(window.__SBJS){s.src=URL.createObjectURL(new Blob([Uint8Array.from(atob(window.__SBJS),c=>c.charCodeAt(0))],{type:'text/javascript'}))}else s.src='vendor/supabase.js';
   s.onload=()=>window.supabase?.createClient?res():rej(Error('Biblioteca da nuvem indisponível.'));s.onerror=()=>rej(Error('Não foi possível carregar a biblioteca da nuvem. Verifique a conexão.'));document.head.appendChild(s)
  })
 }
 async function client(){
  if(sb)return sb;await loadLib();
  sb=window.supabase.createClient(URL_,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storageKey:'nf-cloud-auth'},realtime:{params:{eventsPerSecond:10}}});
  return sb
 }

 /* ---------- metadados locais (hashes do que já está na nuvem) ---------- */
 async function loadMeta(){
  let m=null;try{m=await N.read('cloud-meta')}catch{}
  if(!m||m.uid!==user.id)m={uid:user.id,hashes:{},lastPull:'',profileHash:'',profileAt:'',lastSync:'',linked:false,files:{}};
  if(!m.files)m.files={};
  meta=m
 }
 const saveMeta=()=>N.write('cloud-meta',meta).catch(()=>{});

 /* ---------- estado local ---------- */
 function snapshot(){
  const m=new Map();
  for(const c of COLS)for(const r of (state[c]||[])){if(r&&ID.test(String(r.id))&&!(c==='foods'&&r.base))m.set(c+'/'+r.id,{c,id:String(r.id),data:r,h:hash(r)})}
  return m
 }

 /* ---------- enviar (push) ---------- */
 function schedulePush(){if(!live())return;clearTimeout(timer);timer=setTimeout(()=>sync(false),1200);chip()}
 async function push(){
  const cur=snapshot(),up=[],sent=[],gone=[];
  for(const [k,v] of cur)if(meta.hashes[k]!==v.h){up.push({owner_id:user.id,collection:v.c,id:v.id,data:v.data,deleted:false});sent.push([k,v.h])}
  for(const k of Object.keys(meta.hashes))if(!cur.has(k)){const [c,...r]=k.split('/');up.push({owner_id:user.id,collection:c,id:r.join('/'),data:{},deleted:true});gone.push(k)}
  for(let i=0;i<up.length;i+=100){
   const {error}=await sb.from('records').upsert(up.slice(i,i+100),{onConflict:'owner_id,collection,id'});
   if(error)throw error
  }
  for(const [k,h] of sent)meta.hashes[k]=h;for(const k of gone)delete meta.hashes[k];
  const ph=hash(state.profile||{});
  if(ph!==meta.profileHash){
   const {error}=await sb.from('clinic_profile').upsert({owner_id:user.id,data:state.profile||{}},{onConflict:'owner_id'});
   if(error)throw error;meta.profileHash=ph
  }
  return up.length
 }

 /* ---------- receber (pull) ---------- */
 async function pull(first){
  const rows=[];let from=0;
  for(;;){
   let q=sb.from('records').select('collection,id,data,deleted,updated_at').order('updated_at',{ascending:true}).range(from,from+999);
   if(meta.lastPull)q=q.gte('updated_at',meta.lastPull);
   const {data,error}=await q;if(error)throw error;rows.push(...data);if(data.length<1000)break;from+=1000
  }
  const pr=await sb.from('clinic_profile').select('data,updated_at').maybeSingle();
  if(pr.error)throw pr.error;
  return apply(rows,pr.data,first)
 }
 function apply(rows,prof,first){
  let changed=0;const snap=structuredClone(state),cur=snapshot();let maxAt=meta.lastPull;
  if(held.size){rows=[...held.values(),...rows];held.clear()}
  for(const r of rows){
   if(!COLS.includes(r.collection)||!ID.test(String(r.id)))continue;
   if(r.updated_at>maxAt)maxAt=r.updated_at;
   const k=r.collection+'/'+r.id,here=cur.get(k),dirty=here&&meta.hashes[k]!==here.h;
   if(dirty)continue; // alteração local ainda não enviada: ela vence e será enviada
   const arr=state[r.collection]||(state[r.collection]=[]);
   if(r.deleted){held.delete(k);
    if(r.collection==='patients'&&LINK.some(c=>(state[c]||[]).some(x=>x.patientId===r.id&&meta.hashes[c+'/'+x.id]!==hash(x))))continue; // há registro novo deste aparelho ligado ao paciente: mantém
    if(here){const i=arr.findIndex(x=>String(x.id)===String(r.id));if(i>=0){arr.splice(i,1);changed++}}delete meta.hashes[k];continue}
   if(!here&&meta.hashes[k]!==undefined)continue; // apagado aqui e ainda não enviado: a exclusão vence
   const rh=hash(r.data);
   if(here&&here.h===rh){meta.hashes[k]=rh;continue}
   const i=arr.findIndex(x=>String(x.id)===String(r.id));
   if(i>=0)arr[i]=r.data;else arr.push(r.data);
   meta.hashes[k]=rh;changed++
  }
  {const pids=new Set((state.patients||[]).map(x=>x.id));
   for(const c of LINK){const arr=state[c]||[];for(let i=arr.length-1;i>=0;i--){const r=arr[i];if(pids.has(r.patientId))continue;const k=c+'/'+r.id;
    if(meta.hashes[k]===hash(r)){held.set(k,{collection:c,id:r.id,data:r,deleted:false,updated_at:''});arr.splice(i,1);delete meta.hashes[k]}}}}
  if(prof&&prof.data&&typeof prof.data==='object'){
   const lh=hash(state.profile||{}),rh=hash(prof.data);
   const adopt=first?Object.keys(prof.data).length>0:lh===meta.profileHash;
   if(rh!==lh&&adopt){state.profile=prof.data;changed++}
   if(rh===hash(state.profile||{}))meta.profileHash=rh
  }
  if(changed){
   try{N.validate(state)}catch(e){Object.keys(state).forEach(k=>delete state[k]);Object.assign(state,snap);throw Error('Dados recebidos da nuvem não passaram na validação: '+(e.message||e))}
   const env=mode,s2=structuredClone(state);saveQueue=saveQueue.catch(()=>{}).then(()=>N.write(env,s2))
  }
  if(maxAt&&maxAt!==meta.lastPull){const d=new Date(maxAt);meta.lastPull=new Date(d.getTime()-2000).toISOString()}
  return {changed}
 }


 /* ---------- anexos (PDF/fotos) no espaço privado 'attachments' ---------- */
 const BUCKET='attachments',failed=new Set();let fbusy=false,fagain=false;
 const wrapFile=async b=>b,unwrapFile=async b=>b; // ponto de encaixe para cifra extra no futuro
 const fpath=id=>user.id+'/'+id;
 const fileDocs=()=>(state.documents||[]).filter(d=>d&&d.kind==='file'&&ID.test(String(d.id)));
 async function fetchFile(id){
  if(!live()||!navigator.onLine||!sb)return null;
  try{
   const {data,error}=await sb.storage.from(BUCKET).download(fpath(id));
   if(error||!data)throw error||Error('sem arquivo');
   const doc=state.documents.find(d=>String(d.id)===String(id)),buf=await unwrapFile(await data.arrayBuffer());
   const rec={name:doc?.fileName||(doc?.title||'anexo'),type:doc?.mime||data.type||'application/octet-stream',data:buf};
   await N.write(mode+':'+id,rec,'assets');meta.files[id]=1;return rec
  }catch(e){failed.add(String(id));return null}
 }
 async function filesSync(){
  if(!live()||!navigator.onLine||fbusy&&(fagain=true))return;
  fbusy=true;
  try{
   const docs=fileDocs();
   for(const d of docs){
    let a=null;try{a=await N.read(mode+':'+d.id,'assets')}catch{}
    if(a&&!meta.files[d.id]){
     const body=await wrapFile(a.data),{error}=await sb.storage.from(BUCKET).upload(fpath(d.id),new Blob([body],{type:a.type}),{contentType:a.type,upsert:true});
     if(error){failed.add(String(d.id));continue}
     meta.files[d.id]=1
    }else if(!a&&!failed.has(String(d.id)))await fetchFile(d.id)
   }
   const have=new Set(docs.map(d=>String(d.id)));
   for(const id of Object.keys(meta.files))if(!have.has(id)){try{await sb.storage.from(BUCKET).remove([fpath(id)])}catch{}delete meta.files[id]}
   await saveMeta();if(document.getElementById('cloud-body'))body()
  }catch(e){console.warn('anexos',e)}
  finally{fbusy=false;if(fagain){fagain=false;setTimeout(filesSync,500)}}
 }

 /* ---------- ciclo ---------- */
 async function sync(full){
  if(!live())return;
  if(busy){again=true;return}
  busy=true;
  try{
   if(!navigator.onLine){setSt('offline');return}
   setSt('syncing');
   await saveQueue.catch(()=>{});
   const first=!meta.linked;
   const got=await pull(first);
   const sent=await push();
   if(first){meta.linked=true}
   meta.lastSync=new Date().toISOString();await saveMeta();
   setSt('live');
   filesSync();
   if(got.changed){softRender(first?'Dados combinados com a nuvem':'Atualizado com outro aparelho')}
   if(first&&full)toast('Nuvem conectada: '+(sent||0)+' registro(s) enviado(s)')
  }catch(e){
   console.error('cloud',e);
   const off=!navigator.onLine||/fetch|network|Failed|timeout/i.test(String(e?.message||e));
   setSt(off?'offline':'error',off?'':(e?.message||String(e)))
  }finally{busy=false;if(again){again=false;schedulePush()}}
 }
 function unsafeNow(){
  const a=document.activeElement,typing=a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
  return !!document.getElementById('modal')?.innerHTML||typing||!!document.querySelector('#config-body[data-dirty]')
 }
 function softRender(msg){
  clearTimeout(renderT);
  const go=()=>{if(unsafeNow()){renderT=setTimeout(go,2500);return}try{if(view==='patient'&&!patient(patientId))patientId=state.patients[0]?.id||'';render()}catch(e){console.error(e)}toast(msg)};
  go()
 }

 /* ---------- tempo real ---------- */
 function listen(){
  stop(false);
  chan=sb.channel('nf-'+user.id)
   .on('postgres_changes',{event:'*',schema:'public',table:'records',filter:'owner_id=eq.'+user.id},p=>{const r=p.new&&p.new.id?p.new:null;if(r){queue.push(r);clearTimeout(qTimer);qTimer=setTimeout(flushQ,350)}})
   .on('postgres_changes',{event:'*',schema:'public',table:'clinic_profile',filter:'owner_id=eq.'+user.id},()=>{clearTimeout(qTimer);qTimer=setTimeout(()=>{if(live())sync(false)},350)})
   .subscribe(s=>{if(s==='SUBSCRIBED'){if(live()&&st!=='syncing')setSt('live')}else if(s==='CHANNEL_ERROR'||s==='TIMED_OUT'||s==='CLOSED'){if(live()&&navigator.onLine&&st==='live')setSt('connecting')}})
 }
 function flushQ(){
  if(!live()){queue=[];return}
  const rows=queue.splice(0);if(!rows.length)return;
  try{
   const r=apply(rows,null,false);
   if(r.changed){saveMeta();softRender('Atualizado em outro aparelho');filesSync()}
  }catch(e){console.error(e);setSt('error',e.message)}
 }
 function stop(clearUser=true){
  if(chan&&sb){try{sb.removeChannel(chan)}catch{}chan=null}
  if(clearUser){clearInterval(pollT);pollT=null}
 }

 /* ---------- sessão ---------- */
 async function resume(){
  try{
   if(!localStorage.getItem('nf-cloud-auth'))return setSt('off');
   setSt('connecting');await client();
   const {data}=await sb.auth.getSession();
   if(!data.session)return setSt('off');
   user=data.session.user;await start()
  }catch(e){console.error(e);setSt(navigator.onLine?'error':'offline',navigator.onLine?e.message:'')}
 }
 async function start(){
  await loadMeta();
  if(mode!=='test'){setSt('demo');return}
  listen();
  clearInterval(pollT);pollT=setInterval(()=>{if(live()&&document.visibilityState==='visible')sync(false)},60000);
  await sync(true)
 }
 async function onMode(){
  if(!user)return;
  if(mode==='test'){await start()}else{stop(false);clearTimeout(timer);setSt('demo')}
 }
 async function signIn(create){
  const f=document.getElementById('cloud-form'),email=f.email.value.trim(),pass=f.password.value,err=document.getElementById('cloud-err');
  err.textContent='';
  if(!/^\S+@\S+\.\S+$/.test(email))return err.textContent='Informe um e-mail válido.';
  if(pass.length<8)return err.textContent='Use uma senha com pelo menos 8 caracteres.';
  const bs=f.querySelectorAll('button');bs.forEach(b=>b.disabled=true);
  try{
   await client();
   let r;
   if(create){
    r=await sb.auth.signUp({email,password:pass});
    if(r.error)throw r.error;
    if(!r.data.session){err.style.color='#0d6a53';err.textContent='Conta criada. Abra o e-mail de confirmação e depois clique em Entrar.';return}
   }else{
    r=await sb.auth.signInWithPassword({email,password:pass});
    if(r.error)throw r.error
   }
   user=r.data.session.user;f.password.value='';
   await start();open();toast('Conectado à nuvem')
  }catch(e){
   const m=String(e.message||e);
   err.style.color='';err.textContent=/Invalid login/i.test(m)?'E-mail ou senha incorretos.':/already registered/i.test(m)?'Este e-mail já tem conta. Clique em Entrar.':/Email not confirmed/i.test(m)?'Confirme seu e-mail antes de entrar (veja a caixa de entrada).':/rate limit/i.test(m)?'Muitas tentativas. Aguarde alguns minutos.':'Não foi possível conectar: '+m
  }finally{bs.forEach(b=>b.disabled=false)}
 }
 async function signOut(){
  if(typeof Access!=='undefined')return Access.signOut();
  if(!window.confirm('Sair da nuvem neste aparelho? Os dados continuam salvos aqui, mas deixam de sincronizar até você entrar de novo.'))return;
  clearTimeout(timer);stop();try{await sb?.auth.signOut()}catch{}
  failed.clear();user=null;meta=null;try{await N.del('cloud-meta')}catch{}
  setSt('off');open();toast('Você saiu da nuvem neste aparelho')
 }


 async function session(){const c=await client();const r=await c.auth.getSession();if(r.error)throw r.error;return r.data.session}
 async function authenticate(email,password,create=false,metadata={}){
  const c=await client();
  const r=create?await c.auth.signUp({email,password,options:{data:metadata,emailRedirectTo:location.origin+location.pathname}}):await c.auth.signInWithPassword({email,password});
  if(r.error)throw r.error;return r.data
 }
 async function requestRecovery(email){const c=await client();const r=await c.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});if(r.error)throw r.error}
 async function acceptLink(){
  const params=new URLSearchParams(location.hash.slice(1)),code=new URLSearchParams(location.search).get('code');
  if(!params.has('access_token')&&!code)return null;
  const c=await client();const r=code?await c.auth.exchangeCodeForSession(code):await c.auth.setSession({access_token:params.get('access_token'),refresh_token:params.get('refresh_token')});
  if(r.error)throw r.error;history.replaceState(null,'',location.pathname);return {session:r.data.session,recovery:params.get('type')==='recovery'}
 }
 async function changePassword(password){const c=await client();const r=await c.auth.updateUser({password});if(r.error)throw r.error}
 async function logout(){
  await saveQueue.catch(()=>{});clearTimeout(timer);clearTimeout(qTimer);clearTimeout(renderT);queue=[];stop();
  const r=await (await client()).auth.signOut({scope:'local'});if(r.error)throw r.error;
  user=null;meta=null;setSt('off')
 }

 /* ---------- telas ---------- */
 function chip(){
  const el=document.getElementById('cloud-chip');if(!el)return;
  const s=!user?'off':mode!=='test'?'demo':st,pend=live()&&timer&&st==='live';
  el.className='cloud-chip cc-'+s;el.title=label[s]||'';el.setAttribute('aria-label',label[s]||'');
  el.innerHTML=`<i></i><span>${s==='live'?'Conectado':s==='syncing'?'Sincronizando':s==='offline'?'Offline':s==='error'?'Erro':s==='connecting'?'Conectando':s==='demo'?'Demo':'Nuvem'}</span>`;
 }
 function body(){
  const b=document.getElementById('cloud-body');if(!b)return;
  if(!user){
   if(typeof Access!=='undefined'){b.innerHTML='<p class="cloud-lead">Entre na sua conta para sincronizar os registros entre o computador e o celular.</p><button class="btn" onclick="closeModal();Access.openLogin()">Entrar na minha conta</button>';return}
   b.innerHTML=`<p class="cloud-lead">Entre com seu e-mail para usar o NutriFlow no <b>celular</b> e no <b>computador</b> com os mesmos dados, atualizados em tempo real.</p>
   <form id="cloud-form" class="cloud-form" onsubmit="event.preventDefault();Cloud.signIn(false)">
    <label>E-mail<input name="email" type="email" autocomplete="username" required placeholder="voce@exemplo.com"></label>
    <label>Senha da nuvem<input name="password" type="password" autocomplete="current-password" minlength="8" required placeholder="mínimo de 8 caracteres"></label>
    <p id="cloud-err" role="alert" class="cloud-err"></p>
    <div class="cloud-actions"><button class="btn" type="submit">Entrar</button><button class="btn secondary" type="button" onclick="Cloud.signIn(true)">Criar conta</button></div>
   </form>
   <div class="notice cloud-note">${I('help',18)}<span>Use a <b>mesma conta</b> nos dois aparelhos. A sincronização vale só para <b>Meus registros</b>; a Demonstração nunca é enviada. Os dados seguem salvos neste aparelho mesmo sem internet. Anexos (PDF e fotos de até 5 MB) também vão para a nuvem e aparecem nos outros aparelhos.</span></div>`;return
  }
  const s=mode!=='test'?'demo':st;
  b.innerHTML=`<div class="cloud-status cc-${s}"><i></i><div><b>${label[s]}</b><small>${esc(user.email||'')}</small></div></div>
  ${lastErr?`<p class="cloud-err" role="alert">${esc(lastErr)}</p>`:''}
  ${mode!=='test'?`<div class="notice amber cloud-note">${I('help',18)}<span>Você está na <b>Demonstração</b>, que não sincroniza. Desligue a demonstração em Ajustes para voltar a sincronizar seus registros.</span></div>`:''}
  <dl class="cloud-dl"><div><dt>Última sincronização</dt><dd>${when(meta?.lastSync)}</dd></div><div><dt>Registros acompanhados</dt><dd>${meta?Object.keys(meta.hashes).length:0}</dd></div><div><dt>Anexos na nuvem</dt><dd>${meta?fileDocs().filter(d=>meta.files[d.id]).length:0} de ${fileDocs().length}</dd></div></dl>
  <div class="cloud-actions"><button class="btn" type="button" onclick="Cloud.now()">Sincronizar agora</button><button class="btn secondary" type="button" onclick="Cloud.signOut()">Sair neste aparelho</button></div>
  <p class="cloud-hint">Como funciona: cada alteração é enviada em segundos e aparece no outro aparelho sozinha. Se uma tela estiver aberta para edição, a atualização espera você terminar.</p>`
 }
 function open(){
  dialog('Nuvem e sincronização','<div id="cloud-body"></div>',btn('Fechar','closeModal()','','secondary'));
  body();chip()
 }
 async function now(){if(!live())return toast('Entre em Meus registros para sincronizar.');await sync(true);body();if(st==='live')toast('Tudo sincronizado')}

 /* ---------- ligação com o app ---------- */
 function wire(){
  if(wired)return;wired=true;
  const op=persist;persist=async function(){const r=await op.apply(this,arguments);schedulePush();return r};
  const rd=render;render=function(){const r=rd.apply(this,arguments);try{inject()}catch{}if(!resumed){resumed=true;resume()}return r};
  const sm=switchMode;switchMode=async function(){const r=await sm.apply(this,arguments);onMode();return r};
  addEventListener('online',()=>{if(user){chip();sync(false)}});
  addEventListener('offline',()=>{if(user)setSt('offline')});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&live())sync(false)})
 }
 function inject(){
  if(document.getElementById('cloud-chip'))return chip();
  const bell=document.querySelector('.icon-btn[aria-label="Pendências"], .icon-btn[aria-label="Avisos"]');
  if(!bell)return;
  bell.insertAdjacentHTML('beforebegin','<button type="button" id="cloud-chip" class="cloud-chip" onclick="Cloud.open()"></button>');chip()
 }
 function init(){wire()}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
 async function rpc(fn,args){const c=await client();const {data,error}=await c.rpc(fn,args||{});if(error)throw error;return data}
 return {open,signIn,signOut,now,hash,canon,sync,schedulePush,fetchFile,session,authenticate,requestRecovery,acceptLink,changePassword,logout,rpc,status:()=>st};
})();
