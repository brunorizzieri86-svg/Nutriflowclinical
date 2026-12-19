'use strict';
/* NutriFlow PRO · 30 dias grátis no primeiro acesso, avisos de vencimento e ativação por código.
   A validade vem do servidor (função nf_meu_plano). Sem internet, vale a última validade conferida.
   A demonstração (dados fictícios) nunca é bloqueada. Os dados do profissional nunca são apagados:
   com o plano vencido, o app só pede a renovação e continua permitindo baixar o backup. */
const Plano=(()=>{
 const E=s=>N.esc(s),DAY=864e5,TRIAL=30;
 /* Preço e contato de venda. WHATS: número com DDI e DDD, só dígitos (ex.: 5511999999999). */
 const PRICE='R$ 99,00',WHATS='5511953525141';
 const PLANS=[
  {id:'mensal',name:'Mensal',price:'99,00',per:'/mês',tag:'PROMOÇÃO DE LANÇAMENTO',note:'Renove todo mês, sem fidelidade.',on:true},
  {id:'semestral',name:'6 meses',price:null,per:'',tag:'EM BREVE',note:'Pagamento único para 6 meses.',on:false},
  {id:'anual',name:'1 ano',price:null,per:'',tag:'EM BREVE',note:'O melhor valor para o ano inteiro.',on:false}];
 const FEATURES=['Pacientes, agenda e retornos sem limite','Avaliações, evolução e planos alimentares','Financeiro, recibos e orçamentos','PDFs com a sua marca e assinatura','Mesma conta no celular e no computador','Backup protegido com senha'];
 let info=null,offset=0,loaded=false,loading=null,installed=true,lastKey='',blockedNow=false;

 const uid=()=>typeof Access!=='undefined'&&Access.user()?Access.user().id:'';
 const isDemo=()=>typeof mode!=='undefined'&&mode==='demo';
 const now=()=>Date.now()+offset;
 const ate=()=>{const v=info?.plano_ate;if(!v)return 0;if(/infinity/i.test(v))return Infinity;return Date.parse(v)||0};
 const unlimited=()=>info?.plano==='ilimitado'||ate()===Infinity;
 const daysLeft=()=>unlimited()?Infinity:Math.max(0,Math.ceil((ate()-now())/DAY));
 const active=()=>unlimited()||ate()>now();
 const trial=()=>info?.plano==='gratis';
 const fmt=t=>t===Infinity?'sem vencimento':new Date(t).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'});
 const plural=n=>n===1?'1 dia':n+' dias';
 const label={gratis:'Teste grátis',mensal:'PRO Mensal',semestral:'PRO 6 meses',anual:'PRO 1 ano',cortesia:'PRO Cortesia',dias:'PRO',ilimitado:'PRO Ilimitado',encerrado:'Plano encerrado'};
 const key=()=>uid()?'nf-plan:'+uid():'nf-plan:local';
 function save(){try{localStorage.setItem(key(),JSON.stringify({info,offset,at:Date.now()}))}catch{}}
 function cached(){try{const c=JSON.parse(localStorage.getItem(key())||'null');if(c?.info){info=c.info;offset=c.offset||0;return true}}catch{}return false}
 function localTrial(){ // registros só deste aparelho, sem conta: 30 dias contados aqui
  let s=null;try{s=JSON.parse(localStorage.getItem('nf-plan:local')||'null')}catch{}
  if(!s?.info){const t=new Date();s={info:{cod:'',plano:'gratis',gratis_inicio:t.toISOString(),plano_ate:new Date(t.getTime()+TRIAL*DAY).toISOString(),local:true},offset:0};try{localStorage.setItem('nf-plan:local',JSON.stringify(s))}catch{}}
  info=s.info;offset=0
 }
 function missing(e){const m=String(e?.message||e?.code||e);return /PGRST202|could not find the function|nf_meu_plano/i.test(m)}

 async function load(force=false){
  if(isDemo())return null;
  if(loading&&!force)return loading;
  loading=(async()=>{
   if(!uid()){localTrial();loaded=true;return info}
   const had=cached();
   try{const r=await Cloud.rpc('nf_meu_plano');if(r&&r.cod){info=r;offset=Date.parse(r.agora)-Date.now()||0;save();installed=true}}
   catch(e){if(missing(e)&&!had)installed=false;/* sem rede: segue a última validade conferida */}
   loaded=true;return info
  })();
  try{return await loading}finally{loading=null}
 }
 const blocked=()=>!isDemo()&&loaded&&installed&&!!info&&!active();

 /* ---------- elementos dentro do app ---------- */
 function chip(){
  if(isDemo()||!info||!installed)return '';
  const d=daysLeft(),cls=!active()?'over':trial()?'trial':d<=5?'soon':'pro';
  const txt=!active()?'Plano vencido':trial()?`PRO grátis · ${plural(d)}`:unlimited()?'PRO Ilimitado':`PRO · até ${fmt(ate()).slice(0,5)}`;
  const short=!active()?'Vencido':trial()?`PRO ${d}d`:'PRO';
  return `<button type="button" class="plan-chip ${cls}" onclick="Plano.open()" aria-label="Meu plano: ${E(txt)}">${I('leaf',15)}<span class="plan-chip-l">${E(txt)}</span><span class="plan-chip-s">${E(short)}</span></button>`
 }
 function strip(){
  if(isDemo()||!info||!installed||!active()||unlimited())return '';
  const d=daysLeft();if(trial()?d>7:d>5)return '';
  const msg=trial()?(d<=1?'Seu teste grátis termina <b>hoje</b>.':`Faltam <b>${plural(d)}</b> do seu teste grátis.`):(d<=1?'Seu plano PRO vence <b>hoje</b>.':`Seu plano PRO vence em <b>${plural(d)}</b>.`);
  return `<div class="plan-strip ${d<=3?'hot':''}" role="status">${I('clock',16)}<span>${msg} Assine para continuar sem interrupção. Nada é apagado.</span><button type="button" onclick="Plano.open()">${trial()?'Assinar o PRO':'Renovar'}</button></div>`
 }
 function decorate(){
  const tut=document.querySelector('.sidebar .tutorial-nav');if(tut&&!document.querySelector('.sidebar .plan-nav'))tut.insertAdjacentHTML('beforebegin',`<button class="nav-btn plan-nav" onclick="Plano.open()" aria-label="Planos">${I('leaf',19)}<span class="nav-text">Planos</span>${isDemo()||!info?'':`<em class="plan-nav-tag ${!active()?'over':''}">${!active()?'Vencido':trial()?daysLeft()+'d grátis':'PRO'}</em>`}</button>`);
  const top=document.querySelector('.topbar .top-actions');if(top&&!top.querySelector('.plan-chip'))top.insertAdjacentHTML('afterbegin',chip());
  const ft=document.querySelector('.fixed-tools');if(ft&&!ft.querySelector('.plan-strip')){const s=strip();if(s)ft.insertAdjacentHTML('beforeend',s)}
 }

 /* ---------- janelas ---------- */
 function overlay(cls,html,closable=true){
  document.getElementById('modal').innerHTML=`<div class="overlay plan-overlay" ${closable?'onclick="if(event.target===this)closeModal()"':''}><section class="plan-modal ${cls}" role="dialog" aria-modal="true">${closable?`<button type="button" class="plan-x" onclick="closeModal()" aria-label="Fechar">${I('close',20)}</button>`:''}${html}</section></div>`;
  document.body.style.overflow='hidden';document.querySelector('.plan-modal button:not(.plan-x),.plan-modal input')?.focus()
 }
 function welcome(){
  const start=Date.parse(info.gratis_inicio)||now(),end=ate(),warn=end-7*DAY;
  overlay('plan-welcome',`<div class="plan-hero"><span class="nf-lockup" role="img" aria-label="NutriFlow Clinical"></span><span class="plan-kicker">BEM-VINDO(A) AO NUTRIFLOW PRO</span><h2>Seus <em>30 dias grátis</em><br>começaram hoje.</h2><p>Use tudo do NutriFlow, sem limite e sem cartão de crédito.</p></div>
  <div class="plan-body"><ol class="plan-time"><li class="on"><b>Hoje</b><span>${fmt(start)}</span><small>Acesso completo liberado</small></li><li><b>Aviso</b><span>${fmt(warn)}</span><small>Lembramos você 7 dias antes</small></li><li><b>Fim do teste</b><span>${fmt(end)}</span><small>Assine para continuar</small></li></ol>
  <ul class="plan-feats">${FEATURES.map(f=>`<li>${I('check',16)}${E(f)}</li>`).join('')}</ul>
  <div class="plan-actions"><button type="button" class="btn plan-cta" onclick="closeModal()">Começar a usar</button><button type="button" class="btn secondary" onclick="Plano.open()">Ver planos</button></div></div>`)
 }
 function reminder(){
  const d=daysLeft(),t=trial();
  overlay('plan-remind',`<div class="plan-remind-ic ${d<=3?'hot':''}"><b>${d}</b><small>${d===1?'dia':'dias'}</small></div><h2>${t?(d<=1?'Seu teste grátis termina hoje':`Faltam ${plural(d)} do seu teste grátis`):(d<=1?'Seu PRO vence hoje':`Seu PRO vence em ${plural(d)}`)}</h2>
  <p>${t?'Para continuar atendendo com o NutriFlow depois de':'Renove antes de'} <b>${fmt(ate())}</b>${t?', assine o plano PRO.':' para não interromper seu uso.'} Seus pacientes e registros continuam guardados.</p>
  <div class="plan-price-mini"><span class="plan-badge">PROMOÇÃO DE LANÇAMENTO</span><b>${PRICE}</b><small>/mês</small></div>
  <div class="plan-actions"><button type="button" class="btn plan-cta" onclick="Plano.open()">${t?'Assinar o PRO':'Renovar agora'}</button><button type="button" class="btn secondary" onclick="closeModal()">Lembrar depois</button></div>`)
 }
 function idBox(){
  if(!info?.cod)return `<div class="plan-id muted">${I('people',18)}<span><b>Sem conta</b><small>Entre na sua conta para assinar. Os códigos são ligados à conta.</small></span></div>`;
  return `<div class="plan-id">${I('people',18)}<span><small>ID da sua conta</small><b>${E(info.cod)}</b></span><button type="button" onclick="Plano.copyId()">${I('copy',15)}Copiar</button></div>`
 }
 function codeForm(){
  if(!info?.cod)return `<button type="button" class="btn plan-cta" onclick="Access.openLogin()">Entrar na minha conta</button>`;
  return `<form class="plan-code" onsubmit="event.preventDefault();Plano.activate(this)"><label>Já tenho o código<span><input name="code" required autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="14" placeholder="NF-XXXX-XXXX" oninput="Plano.mask(this)"><button type="submit" class="btn">Ativar plano</button></span></label><p class="plan-err" role="alert"></p></form>`
 }
 function status(){
  if(isDemo())return `<div class="plan-status demo"><span class="plan-kicker">MODO DEMONSTRAÇÃO</span><h3>Dados fictícios, sem prazo</h3><p>Entre na sua conta para começar seus 30 dias grátis do PRO.</p></div>`;
  if(!info)return '';
  const d=daysLeft(),a=active();
  return `<div class="plan-status ${!a?'over':trial()?'trial':'pro'}"><span class="plan-kicker">${!a?'PLANO VENCIDO':trial()?'TESTE GRÁTIS ATIVO':'PLANO ATIVO'}</span><h3>${E(label[info.plano]||'PRO')}</h3>${unlimited()?'<p>Acesso PRO sem vencimento.</p>':`<p>${a?`Válido até <b>${fmt(ate())}</b> · ${d===1?'falta':'faltam'} ${plural(d)}`:`Venceu em <b>${fmt(ate())}</b>`}</p>`}${trial()&&a&&ate()!==Infinity?`<div class="plan-bar"><i style="width:${Math.max(4,Math.min(100,(TRIAL-d)/TRIAL*100))}%"></i></div><small>${TRIAL-d} de ${TRIAL} dias usados</small>`:''}</div>`
 }
 function cards(){
  return `<div class="plan-cards">${PLANS.map(p=>`<article class="plan-card ${p.on?'hot':'soon'}"><span class="plan-badge ${p.on?'':'grey'}">${p.tag}</span><h3>${p.name}</h3>${p.price?`<div class="plan-price"><small>R$</small><b>${p.price}</b><span>${p.per}</span></div>`:`<div class="plan-price soon"><b>Em breve</b></div>`}<p>${p.note}</p>${p.on?`<button type="button" class="btn plan-cta" onclick="Plano.buy('${p.id}')">${I('send',16)}Assinar pelo WhatsApp</button>`:`<button type="button" class="btn secondary" disabled>Disponível em breve</button>`}</article>`).join('')}</div>`
 }
 function steps(){return `<ol class="plan-steps"><li><b>1</b><span>Toque em <em>Assinar pelo WhatsApp</em> e envie a mensagem com o ID da sua conta.</span></li><li><b>2</b><span>Faça o pagamento e receba seu código <em>NF-XXXX-XXXX</em>.</span></li><li><b>3</b><span>Cole o código abaixo e toque em <em>Ativar plano</em>. Os dias somam aos que você ainda tem.</span></li></ol>`}
 async function open(){
  if(!isDemo()&&!loaded)await load();
  overlay('plan-page',`<header class="plan-head"><span class="plan-kicker">NUTRIFLOW PRO</span><h2>Meu plano</h2><p>Tudo o que você precisa para cuidar dos seus pacientes, em um só lugar.</p></header><div class="plan-grid"><div class="plan-col">${status()}${idBox()}<ul class="plan-feats">${FEATURES.map(f=>`<li>${I('check',16)}${E(f)}</li>`).join('')}</ul></div><div class="plan-col">${cards()}${isDemo()?'':steps()+codeForm()}</div></div>`)
 }
 function success(r){
  overlay('plan-ok',`<div class="plan-ok-ic">${I('check',38)}</div><span class="plan-kicker">PAGAMENTO CONFIRMADO</span><h2>NutriFlow PRO ativado!</h2><p>${unlimited()?'Seu acesso agora é <b>ilimitado</b>, sem vencimento.':`Seu plano vale até <b>${fmt(ate())}</b>.`}</p><div class="plan-ok-row"><span>Código</span><b>${E(r.codigo||'')}</b></div><div class="plan-ok-row"><span>Conta</span><b>${E(info.cod)}</b></div><button type="button" class="btn plan-cta" onclick="closeModal();render()">Continuar</button>`)
 }

 /* ---------- tela de plano vencido ---------- */
 function renderBlock(){
  document.title='Plano vencido · NutriFlow Clinical';document.body.classList.add('access-open');
  const local=!info?.cod;
  document.getElementById('app').innerHTML=`<main class="access-shell plan-block"><aside class="access-brand"><span class="nf-lockup" role="img" aria-label="NutriFlow Clinical"></span><div class="access-pitch"><span class="access-kicker">SEU ESPAÇO DE CUIDADO</span><h1>Seu cuidado<br>não pode parar.</h1><p>Renove o PRO e continue de onde parou.<br>Todos os seus registros estão guardados.</p><div class="access-benefits"><span>${I('shield',18)} Nada foi apagado</span><span>${I('cloud',18)} Mesma conta no celular e no computador</span></div></div><img class="access-food" src="prato.webp" alt=""></aside>
  <section class="access-main"><div class="access-form-card plan-block-card"><div class="plan-m-hero"><span class="nf-lockup" role="img" aria-label="NutriFlow Clinical"></span><span class="access-kicker">SEU ESPAÇO DE CUIDADO</span><b>Seu cuidado não pode parar.</b><small>${I('shield',15)} Nada foi apagado · seus registros estão guardados</small></div><span class="plan-lock">${I('padlock',22)}</span><h2>${trial()?'Seu teste grátis terminou':'Seu plano PRO venceu'}</h2><p class="access-subtitle">${trial()?'Os 30 dias grátis acabaram em':'O acesso venceu em'} <b>${fmt(ate())}</b>. Assine para voltar a atender com o NutriFlow.</p>
  <div class="plan-card hot solo"><span class="plan-badge">PROMOÇÃO DE LANÇAMENTO</span><div class="plan-solo-row"><div><h3>PRO Mensal</h3><p>Acesso completo, sem fidelidade.</p></div><div class="plan-price"><small>R$</small><b>99,00</b><span>/mês</span></div></div><button type="button" class="btn plan-cta access-submit" onclick="Plano.buy('mensal')">${I('send',16)}Assinar pelo WhatsApp</button><small class="plan-soon-line">Planos de 6 meses e 1 ano: <b>em breve</b></small></div>
  ${local?`<button type="button" class="btn access-submit" onclick="Access.openLogin()">Entrar na minha conta</button>`:idBox()+codeForm()}
  <div class="plan-block-links"><button type="button" onclick="backupDialog()">${I('download',15)}Baixar backup dos meus dados</button>${local?'':`<button type="button" onclick="Access.signOut()">${I('arrow',15)}Sair da conta</button>`}</div></div><footer class="access-footer"><span><a href="privacidade.html" target="_blank" rel="noopener">Privacidade</a> · <a href="termos.html" target="_blank" rel="noopener">Termos</a></span>${developerMark()}</footer></section></main>`;
  window.scrollTo(0,0)
 }

 /* ---------- ações ---------- */
 function mask(el){let v=el.value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(v.startsWith('NF'))v=v.slice(2);v=v.slice(0,8);el.value=v?'NF-'+(v.length>4?v.slice(0,4)+'-'+v.slice(4):v):''}
 const ERR={codigo_invalido:'Código não encontrado. Confira as letras e os números.',codigo_usado:'Este código já foi usado.',codigo_cancelado:'Este código foi cancelado. Fale com o suporte.',codigo_de_outra_conta:'Este código foi gerado para outra conta. Confira o ID da sua conta.',muitas_tentativas:'Muitas tentativas. Aguarde uma hora e tente de novo.',sem_login:'Entre na sua conta para ativar.'};
 async function activate(f){
  const b=f.querySelector('[type=submit]'),err=f.querySelector('.plan-err'),code=f.code.value.trim();err.textContent='';
  if(!/^NF-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)){err.textContent='O código tem o formato NF-XXXX-XXXX.';return}
  const t=b.textContent;b.disabled=true;b.textContent='Ativando…';
  try{const r=await Cloud.rpc('nf_ativar',{p_codigo:code});
   if(r?.erro){err.textContent=ERR[r.erro]||'Não foi possível ativar.';return}
   info=r;offset=Date.parse(r.agora)-Date.now()||0;save();blockedNow=false;document.body.classList.remove('access-open');
   if(document.querySelector('.plan-block'))render();success(r)}
  catch(e){err.textContent=/fetch|network|Failed/i.test(String(e?.message||e))?'Sem conexão. Confira a internet e tente de novo.':(ERR[String(e?.message||'')]||'Não foi possível ativar. Tente de novo.')}
  finally{if(b.isConnected){b.disabled=false;b.textContent=t}}
 }
 function buy(id){
  const p=PLANS.find(x=>x.id===id)||PLANS[0],pr=state?.profile||{},u=typeof Access!=='undefined'?Access.user():null;
  const nome=pr.name||u?.user_metadata?.name||'',email=u?.email||pr.email||'',clin=pr.clinic||'';
  const status=!info?'':!active()?'Meu acesso venceu em '+fmt(ate())+'.':trial()?'Estou no teste grátis (faltam '+plural(daysLeft())+').':'Meu PRO vale até '+fmt(ate())+' e quero renovar.';
  const msg=`Olá, Bruno! 🌿 Tudo bem?\n\nQuero assinar o *NutriFlow Clinical PRO*.\n\n📋 *Plano escolhido:* ${p.name}${p.price?' · R$ '+p.price+p.per+' (Promoção de Lançamento)':''}\n🆔 *ID da minha conta:* ${info?.cod||'ainda sem conta'}`+(nome?`\n👤 *Nome:* ${nome}`:'')+(clin?`\n🏥 *Consultório:* ${clin}`:'')+(email?`\n✉️ *E-mail:* ${email}`:'')+(status?`\n\n${status}`:'')+`\n\nComo faço o pagamento para receber meu código de ativação?`;
  window.open('https://wa.me/'+WHATS+'?text='+encodeURIComponent(msg),'_blank','noopener,noreferrer')
 }
 async function copyId(){try{await navigator.clipboard.writeText(info.cod);toast('ID copiado: '+info.cod)}catch{toast('Seu ID: '+info.cod)}}

 /* ---------- avisos automáticos (uma vez por dia) ---------- */
 function notices(){
  if(isDemo()||!info||!installed||!active()||document.querySelector('#modal .overlay'))return;
  const id=key(),seenW=localStorage.getItem(id+':welcome');
  if(trial()&&!seenW){localStorage.setItem(id+':welcome','1');return welcome()}
  if(unlimited())return;const d=daysLeft();if(trial()?d>7:d>5)return;
  const today=new Date().toDateString();if(localStorage.getItem(id+':remind')===today)return;
  localStorage.setItem(id+':remind',today);reminder()
 }
 /* ---------- ligação com o app ---------- */
 function attach(){
  if(typeof render!=='function'||render.__plan)return;
  const base=render;
  window.render=function(){if(blocked()){blockedNow=true;return renderBlock()}if(blockedNow){blockedNow=false;document.body.classList.remove('access-open')}return base.apply(this,arguments)};
  window.render.__plan=true;
  if(typeof settingsHub==='function'){const hub=settingsHub;window.settingsHub=function(){let h=hub.apply(this,arguments);
   h=h.replace('<h2>Cadastro profissional</h2></header>',`<h2>Cadastro profissional</h2></header><button class="cfg-link plan-line" onclick="Plano.open()"><span>${I('leaf',20)}</span><span><b>Planos</b><small>Teste grátis, assinatura PRO e ativação por código</small></span>${I('chevron',16)}</button>`);return `<button type="button" class="plan-hub" onclick="Plano.open()"><span class="plan-hub-ic">${I('leaf',22)}</span><span><b>NutriFlow PRO · Meu plano</b><small>${isDemo()?'Conheça os planos e o teste grátis de 30 dias':!info?'Plano e ativação por código':!active()?'Plano vencido · renove para continuar':trial()?`Teste grátis · ${plural(daysLeft())} restantes`:unlimited()?'Acesso ilimitado':'Válido até '+fmt(ate())}</small></span><span class="plan-hub-go">${isDemo()||trial()||!active()?'Assinar':'Ver plano'}${I('chevron',16)}</span></button>`+h}}
 }
 addEventListener('nf-render',()=>{
  attach();if(isDemo()){decorate();return}
  const k=uid()+'|'+mode;
  if(k!==lastKey){lastKey=k;loaded=false;info=null;if(uid())cached();else localTrial();loaded=!!info;
   if(blocked()){render();return}
   load().then(()=>{if(blocked()||document.querySelector('.plan-block')&&!blocked())return render();
    if(!document.querySelector('.plan-chip'))decorate();notices()})}
  decorate()
 });
 return {open,load,activate,mask,buy,copyId,renderBlock,welcome,reminder,success,_state:()=>({info,offset,loaded,installed,days:daysLeft(),active:active(),blocked:blocked()}),_set:(i,o=0)=>{info=i;offset=o;loaded=true;installed=true;save()}};
})();
