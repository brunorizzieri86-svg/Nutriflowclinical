'use strict';
const Protection=(()=>{
 const date=t=>new Date(t).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'});
 const key=(env,kind)=>env+'-nf-'+kind;
 const id=d=>d.audit[0]?.id||'initial';
 const busy=new Set();
 function changes(d,ref){
  if(!ref)return d.audit.length;
  if(ref===id(d))return 0;
  const i=d.audit.findIndex(x=>x.id===ref);return i<0?null:i
 }
 function screen(){
  return `<section class="card card-pad" id="backup-section"><div class="row between wrap"><h2>Central de Proteção</h2><span class="pill ${mode==='demo'?'red-demo':'blue'}">${mode==='demo'?'Demonstração':'Meus registros'}</span></div>
  <div id="bk-info" aria-live="polite">Conferindo cópias…</div>
  <div class="bk-actions">${btn('Exportar backup','backupDialog()','download')}${btn('Restaurar backup','restoreDialog()','folder','secondary')}</div>
  <p class="bk-txt">O arquivo .nfbackup inclui registros e anexos. A senha é obrigatória e não pode ser recuperada. Guarde uma cópia fora deste aparelho.</p>
  <button class="detail-jump" onclick="Protection.verify()">${I('shield')}<span><b>Verificar arquivo de backup</b><small>Confere a senha, os registros e os anexos sem alterar os dados.</small></span>${I('chevron')}</button>
  <div id="bk-local"></div>
  <div class="notice amber">Os dados e as cópias locais ficam neste navegador. Limpar os dados do site pode apagar ambos. Esta versão é para validação com dados fictícios.</div></section>`
 }
 async function snapshot(env,data){
  const items=await Promise.all(data.documents.filter(d=>d.kind==='file').map(async f=>{
   const a=await N.read(env+':'+f.id,'assets');if(!a)throw Error('Anexo ausente: '+f.title);
   return {id:f.id,...a}
  }));
  return {data,items,at:Date.now(),env}
 }
 async function capture(auto=false){
  const env=mode;if(busy.has(env))return;
  busy.add(env);
  try{
   await saveQueue;if(env!==mode)return;
   const data=structuredClone(state),meta=await N.read(key(env,'local-info'));
   if(auto&&(!data.audit.length||meta?.day===T||meta?.revision===id(data)))return;
   const snap=await snapshot(env,data);
   await N.write(key(env,'local'),snap);
   await N.write(key(env,'local-info'),{at:snap.at,day:T,revision:id(data)});
   if(!auto)toast('Cópia local atualizada')
  }catch(e){if(!auto)toast('Não foi possível salvar a cópia local. Exporte um arquivo.')}
  finally{busy.delete(env);if(mode===env)refresh()}
 }
 async function refresh(){
  const env=mode,el=document.getElementById('bk-info'),home=document.querySelector('.view-home>.stats');
  if(!el&&!home)return;
  const [ext,local,prev,days]=await Promise.all(['external','local-info','previous-info','days'].map(k=>N.read(key(env,k))));
  if(env!==mode||!(el||home).isConnected)return;
  const change=changes(state,ext?.revision),freq=days||7;
  const due=(!ext||Date.now()-ext.at>=freq*86400000)&&change!==0;
  const status=ext?(ext.verified?'Arquivo conferido':'Última exportação')+' · '+date(ext.at):'Nenhum backup externo registrado';
  const msg=ext?(change===null?'Há alterações desde a última cópia':change===0?'Nenhuma alteração desde a cópia':change+' alterações desde a cópia'):'Exporte um arquivo protegido por senha.';
  if(home){
   document.getElementById('bk-reminder')?.remove();
   if(env!=='demo'&&due)home.insertAdjacentHTML('afterend',`<button id="bk-reminder" class="detail-jump" onclick="Protection.open()">${I('shield')}<span><b>Hora de fazer backup</b><small>${msg} · Abrir Central de Proteção</small></span>${I('chevron')}</button>`);
   return
  }
  el.innerHTML=`<div class="bk-banner">${I('shield',26)}<div><b>${status}</b><small>${msg}</small></div></div>
  <label class="bk-frequency">Lembrar no painel quando houver alterações<select onchange="Protection.interval(+this.value)">${[[1,'Diariamente'],[7,'A cada 7 dias'],[30,'A cada 30 dias']].map(([n,t])=>`<option value="${n}" ${freq===n?'selected':''}>${t}</option>`).join('')}</select></label>`;
  document.getElementById('bk-local').innerHTML=`<h3>Cópia local</h3><p class="bk-txt">${local?'Última cópia · '+date(local.at):'Nenhuma cópia local ainda.'} O app guarda uma cópia por ambiente, atualizada na primeira abertura ou gravação do dia com alterações. A cópia manual substitui a anterior.</p><div class="bk-actions">${btn('Salvar cópia local','Protection.capture()','copy','secondary')}${local?btn('Recuperar cópia',"Protection.recover('local')",'arrow','secondary'):''}</div>${prev?`<button class="detail-jump" onclick="Protection.recover('previous')">${I('arrow')}<span><b>Voltar ao estado anterior à restauração</b><small>${date(prev.at)}</small></span></button>`:''}`
 }
 async function interval(n){await N.write(key(mode,'days'),n);toast('Lembrete atualizado')}
 function open(){configTab=2;nav('settings','guide')}
 function verify(){formDialog('Verificar backup',`<label class="full">Arquivo .nfbackup<input type="file" name="file" accept=".nfbackup,application/json" required></label>`+field('password','Senha do arquivo','','password','required'),'prepareRestore(this,true)');document.querySelector('[form=active-form]').textContent='Verificar arquivo'}
 async function verified(d){
  const ts=Date.parse(d.exportedAt);if(Number.isFinite(ts)&&ts<=Date.now()&&id(d)===id(state)&&d.environment===mode)await N.write(key(mode,'external'),{at:ts,revision:id(d),verified:true});
  dialog('Backup verificado',`<p>A senha foi aceita e a estrutura foi conferida. Nenhum dado foi restaurado.</p><p class="bk-txt">${d.patients.length} pacientes · ${d.evaluations.length} avaliações · ${d.assets?.length||0} anexos</p>`,btn('Concluir','closeModal()','check'));refresh()
 }
 async function exported(d){await N.write(key(d.environment,'external'),{at:Date.parse(d.exportedAt),revision:id(d)});refresh()}
 async function recover(kind){
  const env=mode,s=await N.read(key(env,kind));if(!s||s.env!==mode)return toast('Cópia indisponível');
  try{N.validate(s.data)}catch{return toast('A cópia não pôde ser validada.')}
  dialog('Recuperar cópia local',`<div class="notice amber">Os dados deste ambiente serão substituídos pela cópia de ${date(s.at)}. O estado atual ficará disponível para retorno.</div><p class="bk-txt">${s.data.patients.length} pacientes · ${s.data.appointments.length} consultas · ${s.items.length} anexos</p>`,btn('Cancelar','closeModal()','','secondary')+btn('Confirmar recuperação',`Protection.restore('${kind}')`,'check'))
 }
 let restoring=false;
 async function restore(kind){
  if(restoring)return;restoring=true;
  const env=mode;
  try{
   await saveQueue;
   const incoming=kind==='external'?pendingRestore:null;
   if(incoming?.environment&&incoming.environment!==env)throw Error();
   const src=incoming?{data:structuredClone(incoming),env,items:(incoming.assets||[]).map(a=>({...a,data:Uint8Array.from(atob(a.data),c=>c.charCodeAt(0)).buffer}))}:await N.read(key(env,kind));
   if(!src||src.env!==env)throw Error();
   const d=N.validate(src.data);delete d.assets;delete d.exportedAt;delete d.environment;
   const previous=await snapshot(env,structuredClone(state));
   if(mode!==env)throw Error();
   d.audit.unshift({id:U(),action:'Backup restaurado',entity:env,at:new Date().toISOString()});
   await N.restore(env,d,src.items,previous);
   state=d;pendingRestore=null;patientId=d.patients[0]?.id||'';lastList=null;patientFilter='Todos';documentDraft=null;closeModal();open();toast('Registros recuperados')
  }catch(e){toast('Falha ao recuperar. Confira o espaço livre e a cópia.')}finally{restoring=false}
 }
 function auto(){if(typeof state!=='undefined'&&state)capture(true)}
 window.addEventListener('nf-render',()=>{refresh();if(!busy.has(mode)&&state.audit.length)auto()});
 return {screen,open,capture,verify,verified,exported,restore,recover,interval,auto}
})();
