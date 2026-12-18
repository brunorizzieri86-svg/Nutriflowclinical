'use strict';
/* NutriFlow Clinical · Segurança e acesso (v0.9.0)
   Senha do aplicativo com criptografia dos dados no aparelho (AES-GCM 256 + PBKDF2), bloqueio automático,
   proteção contra tentativas seguidas e registro de atividades. A senha NÃO é enviada a nenhum servidor. */
const Security=(()=>{
 const ls={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}},del:k=>{try{localStorage.removeItem(k)}catch{}}};
 let onUnlock=null,locked=false,last=Date.now(),timer=null,actFilter='',tick=null;
 const supported=()=>!!(window.crypto&&crypto.subtle&&window.isSecureContext!==false);
 const weak=new Set(['12345678','123456789','1234567890','87654321','11111111','00000000','password','senha123','senha1234','abcd1234','qwerty123','nutricao','nutriflow','nutriflow123','12341234']);
 const fmt=iso=>iso?new Date(iso).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'}):'—';
 const el=id=>document.getElementById(id);
 function checkPassword(pw,confirm){
  if(typeof pw!=='string'||pw.length<8)return 'Use ao menos 8 caracteres.';
  if(weak.has(pw.toLowerCase())||/^(.)\1+$/.test(pw))return 'Essa senha é fácil de adivinhar. Use uma frase com 3 ou 4 palavras.';
  if(confirm!==undefined&&pw!==confirm)return 'As duas senhas precisam ser iguais.';
  return ''
 }
 /* ---------- tela de bloqueio ---------- */
 function eye(){return I('eye',19)}
 function lockHtml(note=''){
  return `<main class="sec-lock"><section class="sec-card" aria-labelledby="sec-title">
   <span class="nf-lockup" role="img" aria-label="NutriFlow Clinical"></span>
   <span class="sec-badge">${I('padlock',30)}</span>
   <h1 id="sec-title">Aplicativo protegido</h1>
   <p class="sec-sub">${note||'Digite a senha para abrir os registros deste aparelho.'}</p>
   <form id="sec-form" onsubmit="event.preventDefault();Security.submit()" autocomplete="on">
    <label class="sec-label" for="sec-pass">Senha</label>
    <div class="sec-pass"><input id="sec-pass" name="password" type="password" autocomplete="current-password" enterkeyhint="go" required><button type="button" class="sec-eye" aria-label="Mostrar ou ocultar a senha" onclick="Security.peek()">${eye()}</button></div>
    <p id="sec-err" class="sec-err" role="alert" aria-live="polite"></p>
    <button id="sec-go" class="btn sec-go" type="submit">Entrar</button>
   </form>
   <div class="sec-links"><button type="button" onclick="Security.hint()">Dica da senha</button><button type="button" onclick="Security.forgot()">Esqueci a senha</button></div>
   <small class="sec-foot">Os registros ficam cifrados neste aparelho. A senha não é enviada a nenhum servidor.<br><a href="privacidade.html" target="_blank" rel="noopener">Privacidade</a> · <a href="termos.html" target="_blank" rel="noopener">Termos de uso</a></small>
  </section><div class="sec-dev">${typeof developerMark==='function'?developerMark():''}</div></main>`
 }
 function showLock(note){
  document.getElementById('modal').innerHTML='';document.body.style.overflow='';
  document.title='Aplicativo protegido · NutriFlow Clinical';
  document.getElementById('app').innerHTML=lockHtml(note);
  refreshWait();setTimeout(()=>el('sec-pass')?.focus(),50)
 }
 function waitLeft(){return Math.max(0,Math.ceil(((+ls.get('nf_sec_until')||0)-Date.now())/1000))}
 function refreshWait(){
  clearInterval(tick);const go=el('sec-go'),pass=el('sec-pass'),err=el('sec-err');if(!go)return;
  const run=()=>{const s=waitLeft();if(!el('sec-go')){clearInterval(tick);return}
   if(s>0){go.disabled=true;pass.disabled=true;err.textContent=`Muitas tentativas. Aguarde ${s>=60?Math.ceil(s/60)+' min':s+' s'} para tentar de novo.`}
   else{if(go.disabled){go.disabled=false;pass.disabled=false;err.textContent='';pass.focus()}clearInterval(tick)}};
  run();if(waitLeft()>0)tick=setInterval(run,1000)
 }
 function peek(){const i=el('sec-pass');if(!i)return;i.type=i.type==='password'?'text':'password'}
 async function submit(){
  const pass=el('sec-pass'),err=el('sec-err'),go=el('sec-go');if(!pass||go.disabled)return;
  if(waitLeft()>0)return refreshWait();
  if(!pass.value){err.textContent='Digite a senha.';return}
  go.disabled=true;go.textContent='Verificando…';err.textContent='';
  try{
   await N.vault.unlock(pass.value);
   const fails=+ls.get('nf_sec_fails')||0;ls.del('nf_sec_bad');ls.del('nf_sec_until');ls.del('nf_sec_fails');
   locked=false;last=Date.now();const cb=onUnlock;onUnlock=null;pass.value='';
   if(cb)await cb();
   if(fails)setTimeout(()=>toast(fails===1?'1 tentativa de senha incorreta desde o último acesso.':fails+' tentativas de senha incorretas desde o último acesso.'),400)
  }catch(e){
   const wrong=/incorreta/i.test(e.message);
   if(wrong){
    const bad=(+ls.get('nf_sec_bad')||0)+1;ls.set('nf_sec_bad',bad);ls.set('nf_sec_fails',(+ls.get('nf_sec_fails')||0)+1);
    if(bad%5===0){const secs=Math.min(900,30*2**(bad/5-1));ls.set('nf_sec_until',Date.now()+secs*1000)}
    err.textContent=bad%5===0?'':'Senha incorreta. Tentativa '+((bad-1)%5+1)+' de 5.'
   }else err.textContent='Não foi possível abrir: '+e.message;
   go.disabled=false;go.textContent='Entrar';pass.select();refreshWait()
  }
 }
 function hint(){
  const h=N.vault.meta()?.hint;const err=el('sec-err');if(err)err.textContent=h?'Dica: '+h:'Nenhuma dica foi cadastrada.'
 }
 function forgot(){
  dialog('Esqueci a senha',`<p>A senha é a chave que cifra os dados deste aparelho. <b>Ela não pode ser recuperada</b>, nem por e-mail nem pelo desenvolvedor.</p>
   <div class="notice amber" style="margin:14px 0">Se você tem um arquivo de backup <b>.nfbackup</b>, os dados não se perdem: apague os dados deste aparelho, abra o aplicativo de novo e use <b>Restaurar backup</b> (com a senha do arquivo, que é outra).</div>
   <form id="active-form" onsubmit="event.preventDefault();Security.wipe(this)"><label class="full">Para apagar tudo neste aparelho, digite <b>APAGAR</b><input name="confirm" autocomplete="off" autocapitalize="characters" placeholder="APAGAR"></label><p id="form-error" role="alert" style="color:#ab4238;font-size:13px;margin-top:12px"></p></form>`,
   btn('Cancelar','closeModal()','','secondary')+'<button type="submit" form="active-form" class="btn danger">Apagar dados e recomeçar</button>')
 }
 async function wipe(f){
  if(f.elements.confirm.value.trim().toUpperCase()!=='APAGAR')return formError('Digite APAGAR para confirmar.');
  try{await N.vault.wipe();ls.del('nf_sec_bad');ls.del('nf_sec_until');ls.del('nf_sec_fails');location.reload()}catch(e){formError('Não foi possível apagar: '+e.message)}
 }
 /* ---------- bloqueio manual e automático ---------- */
 async function gate(cb){
  if(!N.vault.enabled()||N.vault.unlocked())return false;
  onUnlock=cb;locked=true;showLock();return true
 }
 async function lockNow(){
  if(!N.vault.enabled()||locked)return;
  locked=true;
  try{await saveQueue}catch{}
  N.vault.lock();
  state=N.empty();documentDraft=null;mealDraft=null;view='home';patientId='';
  const t=document.getElementById('toast');if(t){t.classList.remove('show');t.textContent=''}
  if(activeRecorder){try{activeRecorder.stop()}catch{}activeRecorder=null}
  onUnlock=boot;showLock('Aplicativo bloqueado. Digite a senha para continuar.')
 }
 function bump(){last=Date.now()}
 function limit(){return (N.vault.meta()?.autoLock||0)*60000}
 function checkIdle(){if(!locked&&N.vault.enabled()&&N.vault.unlocked()&&limit()&&Date.now()-last>=limit())lockNow()}
 function watch(){
  ['pointerdown','keydown','touchstart','wheel'].forEach(t=>window.addEventListener(t,bump,{passive:true,capture:true}));
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkIdle()});
  timer=setInterval(checkIdle,10000)
 }
 /* ---------- botão no topo ---------- */
 function paint(){
  if(!N.vault.enabled()||locked)return;
  const bar=document.querySelector('.top-actions');if(bar&&!bar.querySelector('.sec-lock-btn'))
   bar.insertAdjacentHTML('afterbegin',`<button class="icon-btn sec-lock-btn" onclick="Security.lockNow()" aria-label="Bloquear o aplicativo agora" title="Bloquear agora">${I('padlock',19)}</button>`);
  setTimeout(()=>{const lens=document.querySelector('.topbar .ph-lens');if(lens&&!document.querySelector('.ph-sec-lock'))lens.insertAdjacentHTML('afterend',`<button class="ph-only ph-lens ph-sec-lock" onclick="Security.lockNow()" aria-label="Bloquear o aplicativo agora">${I('padlock',21)}</button>`)},0)
 }
 /* ---------- Configurações · Senha do aplicativo ---------- */
 function relabel(text){const b=document.querySelector('[form=active-form]');if(b)b.textContent=text}
 const pwField=(name,label,hintId)=>`<div class="field-group full"><label>${label}<input name="${name}" type="password" required minlength="${name==='current'?1:8}" autocomplete="${name==='current'?'current-password':'new-password'}"></label></div>`;
 function screen(){
  const on=N.vault.enabled(),meta=N.vault.meta();
  if(!supported())return `<section class="card card-pad"><h2>Senha do aplicativo</h2><div class="notice amber">A criptografia exige uma conexão segura (HTTPS). Abra o aplicativo pelo endereço https:// publicado para ativar a senha.</div></section>`;
  const auto=[[0,'Nunca'],[5,'5 minutos'],[10,'10 minutos'],[15,'15 minutos'],[30,'30 minutos'],[60,'1 hora']];
  if(!on)return `<section class="card card-pad sec-panel"><div class="row between wrap"><h2>Senha do aplicativo</h2><span class="pill amber">Desativada</span></div>
   <p class="section-subtitle">Hoje qualquer pessoa que abrir este navegador consegue ver os registros dos pacientes. Com a senha ativa, os registros e os anexos ficam <b>cifrados</b> neste aparelho (AES-256) e só abrem depois de digitá-la.</p>
   <ul class="sec-list"><li>${I('check',16)}Bloqueio automático por inatividade e botão “Bloquear agora”.</li><li>${I('check',16)}Pausa progressiva após tentativas erradas seguidas.</li><li>${I('check',16)}Funciona sem internet e não envia a senha a servidor nenhum.</li></ul>
   <div class="notice amber"><b>Atenção:</b> a senha não tem recuperação. Quem a esquece só recupera os dados por um backup <b>.nfbackup</b>. Exporte um backup antes de ativar.</div>
   <div class="row wrap" style="margin-top:18px">${btn('Ativar senha e criptografia','Security.enableForm()','padlock')}${btn('Fazer backup agora','Protection.open()','shield','secondary')}</div></section>`;
  return `<section class="card card-pad sec-panel"><div class="row between wrap"><h2>Senha do aplicativo</h2><span class="pill green">Ativa</span></div>
   <div class="bk-banner">${I('padlock',26)}<div><b>Registros cifrados neste aparelho</b><small>Proteção ativada em ${fmt(meta.createdAt)} · AES-256 + PBKDF2</small></div></div>
   <div class="form-grid" style="margin-top:20px"><label>Bloquear sozinho após inatividade<select onchange="Security.setAuto(this.value)">${auto.map(([m,t])=>`<option value="${m}" ${meta.autoLock===m?'selected':''}>${t}</option>`).join('')}</select></label>
   <label>Dica da senha (opcional)<input id="sec-hint" maxlength="80" value="${E(meta.hint)}" placeholder="Nunca escreva a senha aqui" onchange="Security.setHint(this.value)"></label></div>
   <p class="bk-txt">Alterações ainda não salvas em formulários abertos são descartadas quando o aplicativo bloqueia.</p>
   <div class="row wrap" style="margin-top:14px">${btn('Bloquear agora','Security.lockNow()','padlock')}${btn('Alterar senha','Security.changeForm()','edit','secondary')}${btn('Desativar senha','Security.disableForm()','trash','secondary')}</div></section>`
 }
 function enableForm(){
  formDialog('Ativar senha do aplicativo',`<div class="notice amber full">Sem a senha não há como abrir os dados. Guarde-a em local seguro e mantenha um backup .nfbackup.</div>`+pwField('password','Nova senha (mínimo 8 caracteres)')+pwField('confirm','Repita a senha')+field('hint','Dica da senha (opcional)','','text','maxlength="80" placeholder="Nunca escreva a senha aqui"')+`<label class="full check-item"><input name="ack" type="checkbox" required><span>Entendo que a senha não pode ser recuperada e que o backup é a minha garantia.</span></label>`,'Security.doEnable(this)');relabel('Ativar proteção')
 }
 async function doEnable(f){
  const v=formValues(f),bad=checkPassword(v.password,v.confirm);if(bad)return formError(bad);
  const b=document.querySelector('[form=active-form]');b.disabled=true;b.textContent='Cifrando…';
  try{await saveQueue;await N.vault.enable(v.password,{hint:v.hint});locked=false;last=Date.now();await persist('Senha do aplicativo ativada','Registros cifrados');closeModal();render();toast('Proteção ativada. Os registros agora estão cifrados.')}
  catch(e){formError('Não foi possível ativar: '+e.message);b.disabled=false;b.textContent='Ativar proteção'}
 }
 function changeForm(){formDialog('Alterar senha',pwField('current','Senha atual')+pwField('password','Nova senha (mínimo 8 caracteres)')+pwField('confirm','Repita a nova senha'),'Security.doChange(this)');relabel('Alterar senha')}
 async function doChange(f){
  const v=formValues(f),bad=checkPassword(v.password,v.confirm);if(bad)return formError(bad);
  if(v.password===v.current)return formError('A nova senha precisa ser diferente da atual.');
  const b=document.querySelector('[form=active-form]');b.disabled=true;b.textContent='Recifrando…';
  try{await saveQueue;await N.vault.change(v.current,v.password);await persist('Senha do aplicativo alterada','');closeModal();render();toast('Senha alterada.')}
  catch(e){formError(/incorreta/i.test(e.message)?'A senha atual não confere.':'Não foi possível alterar: '+e.message);b.disabled=false;b.textContent='Alterar senha'}
 }
 function disableForm(){formDialog('Desativar senha',`<div class="notice amber full">Os registros voltam a ficar abertos neste aparelho, sem criptografia. Confirme com a senha atual.</div>`+pwField('current','Senha atual'),'Security.doDisable(this)');relabel('Desativar proteção')}
 async function doDisable(f){
  const v=formValues(f),b=document.querySelector('[form=active-form]');b.disabled=true;b.textContent='Abrindo registros…';
  try{await saveQueue;await N.vault.disable(v.current);await persist('Senha do aplicativo desativada','');closeModal();render();toast('Senha desativada.')}
  catch(e){formError(/incorreta/i.test(e.message)?'A senha atual não confere.':'Não foi possível desativar: '+e.message);b.disabled=false;b.textContent='Desativar proteção'}
 }
 async function setAuto(v){try{await N.vault.settings({autoLock:+v});toast(+v?'Bloqueio automático em '+v+' min.':'Bloqueio automático desligado.')}catch(e){toast(e.message)}}
 async function setHint(v){try{await N.vault.settings({hint:v});toast('Dica salva.')}catch(e){toast(e.message)}}
 /* ---------- Configurações · Registro de atividades ---------- */
 function rows(){const q=actFilter.trim().toLowerCase();return state.audit.filter(a=>!q||(a.action+' '+a.entity).toLowerCase().includes(q))}
 function table(){
  const r=rows();
  return r.length?`<div class="table-wrap"><table><thead><tr><th>Data e hora</th><th>Ação</th><th>Item</th></tr></thead><tbody>${r.slice(0,200).map(a=>`<tr><td>${fmt(a.at)}</td><td>${E(a.action)}</td><td>${E(a.entity||'—')}</td></tr>`).join('')}</tbody></table></div>`:empty('Nenhuma atividade','Alterações de cadastros, financeiro e segurança aparecem aqui.','','','folder')
 }
 function activity(){
  return `<section class="card card-pad"><div class="row between wrap"><div><h2>Registro de atividades</h2><p class="section-subtitle">Quem mexeu em quê e quando, neste aparelho. Guarda os últimos 300 eventos e não inclui o conteúdo clínico.</p></div>${btn('Baixar CSV','Security.exportLog()','download','secondary small')}</div>
  <label class="sec-search">${I('search',17)}<input type="search" aria-label="Filtrar atividades" placeholder="Filtrar por ação ou nome…" value="${E(actFilter)}" oninput="Security.filter(this.value)"></label><div id="act-body">${table()}</div></section>`
 }
 function filter(v){actFilter=v;const b=el('act-body');if(b)b.innerHTML=table()}
 function exportLog(){exportCSV('NutriFlow-Atividades-'+T+'.csv',[['Data e hora','Ação','Item'],...state.audit.map(a=>[fmt(a.at),a.action,a.entity||''])])}
 watch();
 window.addEventListener('nf-render',paint);
 return {gate,lockNow,submit,peek,hint,forgot,wipe,screen,enableForm,doEnable,changeForm,doChange,disableForm,doDisable,setAuto,setHint,activity,filter,exportLog,checkPassword,supported}
})();
