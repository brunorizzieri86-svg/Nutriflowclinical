'use strict';
/* NutriFlow · Instalar o app (celular e computador).
   Chrome, Edge e Android: usa o convite nativo do navegador (beforeinstallprompt).
   iPhone/iPad e Safari: mostra o passo a passo, porque esses navegadores não têm botão automático.
   Aparece sozinho depois de entrar (uma vez; se a pessoa tocar em "Agora não", volta em 7 dias)
   e fica sempre disponível em Configurações e no menu. */
const Install=(()=>{
 let deferred=null,shownThisSession=false,waitT=null;
 const KEY='nf-install',DAY=864e5;
 const ua=navigator.userAgent||'';
 const ios=/iphone|ipad|ipod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const android=/android/i.test(ua);
 const safari=/safari/i.test(ua)&&!/chrome|crios|fxios|edg|android/i.test(ua);
 const firefox=/firefox|fxios/i.test(ua);
 const mobile=ios||android||/mobi/i.test(ua);
 const installed=()=>matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: window-controls-overlay)').matches||navigator.standalone===true||localStorage.getItem(KEY+':done')==='1';
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;refresh()});
 addEventListener('appinstalled',()=>{deferred=null;localStorage.setItem(KEY+':done','1');closeModal?.();toast?.('NutriFlow instalado! Abra pelo ícone na sua tela.');refresh()});
 function refresh(){document.querySelectorAll('[data-install-state]').forEach(el=>el.textContent=sub())}
 function sub(){return installed()?'Já instalado neste aparelho':deferred?'Abra o NutriFlow como aplicativo, com ícone próprio':ios?'Adicione à Tela de Início do iPhone ou iPad':'Abra o NutriFlow como aplicativo, com ícone próprio'}
 const share='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7.5 7.5 4.5-4.5 4.5 4.5"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
 const plus='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
 const dots='<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>';
 const dl='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 7v6m-3-3 3 3 3-3"/></svg>';
 function steps(){
  if(ios)return [['Toque em <b>Compartilhar</b>',share,'na barra do Safari'],['Escolha <b>Adicionar à Tela de Início</b>',plus,'role a lista se precisar'],['Toque em <b>Adicionar</b>','<b class="ins-ic-txt">OK</b>','o ícone aparece na sua tela']];
  if(safari)return [['No menu <b>Arquivo</b>',dl,'na barra do Safari no Mac'],['Clique em <b>Adicionar ao Dock</b>',plus,'Safari 17 ou mais novo'],['Abra pelo <b>Dock</b>','<b class="ins-ic-txt">OK</b>','como um aplicativo']];
  if(firefox)return [['Abra no <b>Chrome</b> ou <b>Edge</b>',dl,'o Firefox não instala apps da web'],['Toque em <b>Instalar app</b>',plus,'no menu ou na barra de endereço'],['Pronto','<b class="ins-ic-txt">OK</b>','abra pelo ícone']];
  if(android)return [['Toque no menu <b>⋮</b>',dots,'no canto do Chrome'],['Escolha <b>Instalar app</b>',plus,'ou "Adicionar à tela inicial"'],['Confirme em <b>Instalar</b>','<b class="ins-ic-txt">OK</b>','o ícone aparece na sua tela']];
  return [['Clique no ícone <b>Instalar</b>',dl,'no canto direito da barra de endereço'],['Ou abra o menu <b>⋮</b>',dots,'e escolha "Instalar NutriFlow"'],['Confirme em <b>Instalar</b>','<b class="ins-ic-txt">OK</b>','ele abre em janela própria']]
 }
 function open(auto=false){
  const done=installed(),native=!!deferred&&!done;
  const feats=[['Ícone na tela','abra direto, sem procurar o site'],['Tela cheia','sem barra do navegador'],['Funciona sem internet','seus registros ficam no aparelho'],['Mais rápido','carrega na hora']];
  document.getElementById('modal').innerHTML=`<div class="overlay plan-overlay" onclick="if(event.target===this)Install.later()"><section class="plan-modal ins-modal" role="dialog" aria-modal="true" aria-label="Instalar o NutriFlow"><button type="button" class="plan-x" onclick="Install.later()" aria-label="Fechar">${I('close',20)}</button>
  <div class="ins-hero"><div class="ins-device ${mobile?'phone':'desk'}"><img src="nf-192.png" alt="" width="64" height="64"><span>NutriFlow</span></div><div class="ins-copy"><span class="plan-kicker">${mobile?'NO SEU CELULAR':'NO SEU COMPUTADOR'}</span><h2>${done?'O NutriFlow já está<br>instalado aqui.':'Instale o NutriFlow<br>como aplicativo.'}</h2><p>${done?'Abra sempre pelo ícone na sua tela.':'Um toque e o seu consultório abre direto, em tela cheia.'}</p></div></div>
  <div class="plan-body"><ul class="ins-feats">${feats.map(f=>`<li>${I('check',16)}<span><b>${f[0]}</b><small>${f[1]}</small></span></li>`).join('')}</ul>
  ${done?'':native?`<button type="button" class="btn plan-cta ins-go" onclick="Install.prompt()">${dl}Instalar agora</button><p class="ins-note">Gratuito · não ocupa quase nada · seus dados continuam na mesma conta</p>`:`<ol class="ins-steps">${steps().map((s,i)=>`<li><i>${s[1]}</i><span><em>${i+1}</em>${s[0]}<small>${s[2]}</small></span></li>`).join('')}</ol>`}
  <div class="plan-actions">${done?`<button type="button" class="btn plan-cta" onclick="closeModal()">Entendi</button>`:`${native?'':`<button type="button" class="btn plan-cta" onclick="Install.markDone()">Já instalei</button>`}<button type="button" class="btn secondary" onclick="Install.later()">${auto?'Agora não':'Fechar'}</button>`}</div></div></section></div>`;
  document.body.style.overflow='hidden';
 }
 async function prompt(){
  if(!deferred)return open();
  const e=deferred;deferred=null;
  try{e.prompt();const r=await e.userChoice;if(r?.outcome==='accepted'){localStorage.setItem(KEY+':done','1');closeModal();toast('Instalando o NutriFlow…')}else{open()}}catch{open()}
 }
 function later(){localStorage.setItem(KEY+':later',String(Date.now()));closeModal()}
 function markDone(){localStorage.setItem(KEY+':done','1');closeModal();toast('Pronto! Abra o NutriFlow pelo ícone na sua tela.')}
 function due(){if(installed())return false;const l=+localStorage.getItem(KEY+':later')||0;return Date.now()-l>7*DAY}
 function auto(){ // logo depois de entrar: espera outros avisos fecharem
  if(shownThisSession||!due()||(typeof mode!=='undefined'&&mode==='demo'))return;shownThisSession=true;let tries=0;clearInterval(waitT);
  waitT=setInterval(()=>{tries++;if(tries>60){clearInterval(waitT);return}
   if(document.querySelector('#modal .overlay')||document.body.classList.contains('access-open')||!document.getElementById('main'))return;
   clearInterval(waitT);open(true)},1200)
 }
 function attach(){
  if(typeof settingsHub==='function'&&!settingsHub.__install){const hub=settingsHub;window.settingsHub=function(){let h=hub.apply(this,arguments);
   return h.replace('<h2>Cadastro profissional</h2></header>',`<h2>Cadastro profissional</h2></header><button class="cfg-link ins-line" onclick="Install.open()"><span>${dl}</span><span><b>Instalar o app</b><small data-install-state>${sub()}</small></span>${I('chevron',16)}</button>`)};window.settingsHub.__install=true}
 }
 function decorate(){
  const tut=document.querySelector('.sidebar .tutorial-nav');
  if(tut&&!document.querySelector('.sidebar .ins-nav')&&!installed())tut.insertAdjacentHTML('beforebegin',`<button class="nav-btn ins-nav" onclick="Install.open()" aria-label="Instalar o app">${dl}<span class="nav-text">Instalar o app</span></button>`);
 }
 addEventListener('nf-render',()=>{attach();decorate();auto()});
 return {open,prompt,later,markDone,installed,_reset:()=>{localStorage.removeItem(KEY+':later');localStorage.removeItem(KEY+':done');shownThisSession=false},_fake:e=>{deferred=e;refresh()}};
})();
