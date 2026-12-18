'use strict';
/* Account entry reuses Cloud's existing Supabase client. Local vault remains independent.
   The original local dataset is never deleted or silently attached to a new account. */
const Access=(()=>{
 let current=null,screen='login',continuation=null,ready=false,demo=false,local=false,busy=false;
 const original={read:N.read,write:N.write,del:N.del,restore:N.restore};let namespace='';
 const scoped=k=>namespace&&(k==='test'||k.startsWith('test:')||k.startsWith('test-')||k==='cloud-meta')?namespace+k:k;
 N.read=(k,store)=>original.read(scoped(k),store);
 N.write=(k,v,store)=>original.write(scoped(k),v,store);
 N.del=(k,store)=>original.del(scoped(k),store);
 N.restore=(env,data,items,previous)=>original.restore(scoped(env),data,items,previous);
 const E=N.esc;
 function identity(){return '<span class="nf-lockup" role="img" aria-label="NutriFlow Clinical"></span>'}
 function pw(label,name,confirm=false){return `<label>${label}<span class="access-password"><input name="${name}" id="access-${name}" type="password" required minlength="8" maxlength="200" autocomplete="${screen==='login'?'current-password':'new-password'}" placeholder="${confirm?'Repita sua senha':'Mínimo de 8 caracteres'}"><button type="button" onclick="Access.peek('${name}')" aria-label="Mostrar ou ocultar ${label.toLowerCase()}">${I('eye',19)}</button></span></label>`}
 const email=()=>'<label>E-mail profissional<input name="email" type="email" required maxlength="254" autocomplete="username" placeholder="voce@exemplo.com"></label>';
 function show(which='login',message=''){
  screen=which;document.getElementById('modal').innerHTML='';document.body.style.overflow='';document.body.classList.add('access-open');
  document.title=(which==='signup'?'Criar conta':'Acesse seu consultório')+' · NutriFlow Clinical';
  const signup=which==='signup',recover=which==='recover',reset=which==='reset',confirm=which==='confirm';
  const titles={login:'Acesse seu consultório',signup:'Crie sua conta',recover:'Recupere seu acesso',reset:'Defina uma nova senha',confirm:'Confira seu e-mail'};
  const subtitles={login:'Entre para continuar seu cuidado.',signup:'Comece pelo seu acesso profissional.',recover:'Enviaremos um link para redefinir a senha da sua conta.',reset:'Escolha uma senha com pelo menos 8 caracteres.',confirm:'Abra a mensagem de confirmação para ativar sua conta.'};
  document.getElementById('app').innerHTML=`<main class="access-shell"><aside class="access-brand">${identity()}<div class="access-pitch"><span class="access-kicker">SEU ESPAÇO DE CUIDADO</span><h1>Seu consultório,<br>conectado.</h1><p>Pacientes, agenda e evolução<br>em um só lugar.</p><div class="access-benefits"><span>${I('calendar',18)} Sua rotina organizada</span><span>${I('heart',18)} Cuidado em cada etapa</span></div></div><img class="access-food" src="prato.webp" alt="Prato com alimentos variados"></aside><section class="access-main"><div class="access-form-card">${signup?'<div class="access-steps"><b>1 · Conta</b><span>2 · Perfil profissional</span></div>':''}<span class="access-mobile-brand">${identity()}</span><h2>${titles[which]}</h2><p class="access-subtitle">${subtitles[which]}</p>${confirm?`<div class="access-confirm">${I('send',30)}<p>${E(message||'Depois de confirmar, volte para entrar com seu e-mail e senha.')}</p></div><button class="btn access-submit" onclick="Access.show('login')">Voltar para entrar</button>`:`<form id="access-form" onsubmit="event.preventDefault();Access.submit(this)">${signup?'<label>Nome completo<input name="name" required maxlength="150" autocomplete="name" placeholder="Seu nome completo"></label>':''}${!reset?email():''}${!recover?pw('Senha','password'):''}${signup||reset?pw('Confirmar senha','confirm',true):''}${signup?'<label>Nome do consultório <small>(opcional)</small><input name="clinic" maxlength="150" autocomplete="organization" placeholder="Nome do seu consultório"></label><label class="access-consent"><input name="consent" type="checkbox" required><span>Li e aceito os <a href="termos.html" target="_blank" rel="noopener">Termos de Uso</a> e a <a href="privacidade.html" target="_blank" rel="noopener">Política de Privacidade</a>.</span></label>':''}${which==='login'?'<button type="button" class="access-forgot" onclick="Access.show(\'recover\')">Esqueceu sua senha?</button>':''}<p class="access-error" id="access-error" role="alert">${E(message)}</p><button class="btn access-submit" type="submit">${signup?'Criar conta':recover?'Enviar link de recuperação':reset?'Salvar nova senha':'Entrar'}</button></form>`}${which==='login'?`<div class="access-divider">Primeiro acesso?</div><button type="button" class="btn secondary access-submit" onclick="Access.show('signup')">Criar minha conta</button><p class="access-hint">Use a mesma conta no computador e no celular.</p><div class="access-alternatives"><button onclick="Access.explore()">Explorar demonstração</button><button id="access-local" hidden onclick="Access.localEntry()">Abrir registros deste aparelho</button></div>`:!confirm?`<p class="access-return">${signup?'Já tem uma conta?':''} <button onclick="Access.show('login')">Voltar para entrar</button></p>`:''}</div><footer class="access-footer"><span><a href="privacidade.html" target="_blank" rel="noopener">Privacidade</a> · <a href="termos.html" target="_blank" rel="noopener">Termos</a></span>${developerMark()}</footer></section></main>`;
  original.read('test').then(d=>{const b=document.getElementById('access-local');if(b&&d)b.hidden=false}).catch(()=>{});
 }
 function error(e){
  const m=String(e?.message||e);return /Invalid login/i.test(m)?'E-mail ou senha incorretos.':/already registered/i.test(m)?'Este e-mail já tem conta. Entre com sua senha.':/Email not confirmed/i.test(m)?'Confirme seu e-mail antes de entrar.':/rate limit|too many/i.test(m)?'Muitas tentativas. Aguarde alguns minutos.':/fetch|network|offline/i.test(m)?'Não foi possível conectar. Confira sua internet e tente novamente.':'Não foi possível concluir. '+m
 }
 async function scopeFor(session){
  current=session.user;namespace='account:'+current.id+':';
  // Existing cloud users retain their own previously synchronized local cache, without moving or deleting it.
  const oldMeta=await original.read('cloud-meta');
  if(oldMeta?.uid===current.id&&!await N.read('test')){
   const old=await original.read('test');if(old){await N.write('test',old);await N.write('cloud-meta',oldMeta);
    for(const d of old.documents||[])if(d.kind==='file'){const a=await original.read('test:'+d.id,'assets');if(a)await N.write('test:'+d.id,a,'assets')}
   }
  }
 }
 async function gate(cb){
  continuation=cb;if(ready)return false;
  try{
   const link=await Cloud.acceptLink();
   if(link?.recovery){current=link.session.user;show('reset');return true}
   const session=link?.session||await Cloud.session();
   if(session){await scopeFor(session);const pref=await original.read('preference');if(pref?.mode!=='demo')await original.write('preference',{mode:'test'});ready=true;document.body.classList.remove('access-open');return false}
  }catch(e){show('login',error(e));return true}
  show();return true
 }
 async function submit(f){
  if(busy||!f.reportValidity())return;const v=Object.fromEntries(new FormData(f)),err=document.getElementById('access-error');
  if((screen==='signup'||screen==='reset')&&v.password!==v.confirm){err.textContent='As senhas precisam ser iguais.';return}
  busy=true;const b=f.querySelector('[type=submit]'),label=b.textContent;b.disabled=true;b.textContent='Aguarde…';err.textContent='';
  try{
   if(screen==='recover'){await Cloud.requestRecovery(v.email.trim());show('confirm','Se houver uma conta para este e-mail, você receberá as instruções para redefinir a senha.');return}
   if(screen==='reset'){await Cloud.changePassword(v.password);await Cloud.logout();current=null;show('login','Senha atualizada. Entre com sua nova senha.');return}
   const signup=screen==='signup',data=await Cloud.authenticate(v.email.trim(),v.password,signup,{name:v.name?.trim(),clinic:v.clinic?.trim()});
   if(!data.session){show('confirm');return}
   await scopeFor(data.session);await original.write('preference',{mode:'test'});ready=true;demo=false;local=false;
   document.body.classList.remove('access-open');await continuation();
   // Profile defaults only when a profile is genuinely blank. Existing cloud profile is loaded by sync.
   if(!state.profile.name){state.profile.name=current.user_metadata?.name||'';state.profile.clinic=current.user_metadata?.clinic||'';state.profile.email=current.email||'';await persist();render()}
  }catch(e){if(document.getElementById('access-error'))err.textContent=error(e)}
  finally{busy=false;if(b?.isConnected){b.disabled=false;b.textContent=label}}
 }
 async function explore(){if(busy)return;namespace='';demo=true;local=false;current=null;ready=true;await original.write('preference',{mode:'demo'});document.body.classList.remove('access-open');await continuation()}
 async function localEntry(){if(busy)return;namespace='';local=true;demo=false;current=null;ready=true;await original.write('preference',{mode:'test'});document.body.classList.remove('access-open');await continuation()}
 function peek(name){const el=document.getElementById('access-'+name);if(el)el.type=el.type==='password'?'text':'password'}
 async function signOut(){
  if(!window.confirm('Sair da conta neste aparelho? Os registros salvos serão preservados.'))return;
  try{await Cloud.logout();location.reload()}catch(e){toast(error(e))}
 }
 function openLogin(){location.reload()}
 function account(){
  dialog('Minha conta',`<div class="account-summary">${I('people',26)}<h3>${E(state.profile.name||current?.user_metadata?.name||'Meu consultório')}</h3><p>${E(current?.email||(demo?'Ambiente de demonstração':'Registros locais deste aparelho'))}</p></div><div class="stack account-options">${btn('Perfil profissional',"configSelect(0);nav('settings','guide')",'people','secondary')}${btn('Nuvem e sincronização','Cloud.open()','cloud','secondary')}${btn('Senha e bloqueio',"configSelect(3);nav('settings','guide')",'padlock','secondary')}${current?btn('Sair da conta','Access.signOut()','arrow','secondary'):btn('Entrar na minha conta','Access.openLogin()','arrow')}</div>`)
 }
 return {gate,show,submit,peek,explore,localEntry,signOut,openLogin,account,user:()=>current};
})();
