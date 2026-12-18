'use strict';
const Phone=(()=>{
 const q=s=>document.querySelector(s);
 const moreIcon='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">'+[3,13].flatMap(x=>[3,13].map(y=>`<rect x="${x}" y="${y}" width="7.5" height="7.5" rx="2"/>`)).join('')+'</svg>';
 function more(){
  dialog('Mais opções',`<div class="ph-menu more-grid">${menus.slice(4).map(([id,icon,title])=>`<button onclick="nav('${id}')">${I(icon,21)}${title}</button>`).join('')}<button onclick="Protection.open()">${I('shield')}Backup</button><button onclick="configTab=3;nav('settings','guide')">${I('padlock')}Senha e bloqueio</button>${N.vault.enabled()?`<button onclick="closeModal();Security.lockNow()">${I('padlock')}Bloquear agora</button>`:''}<button onclick="tutorialOpen()">${I('help')}Tutorial guiado</button><button onclick="notifications()">${I('bell')}Pendências</button></div>`)
 }
 function search(){
  dialog('Buscar paciente',`<form class="ph-search" onsubmit="event.preventDefault();Phone.find(this.elements.term.value)"><input name="term" aria-label="Nome ou telefone" placeholder="Nome, objetivo ou telefone" type="search" autocomplete="off"><button class="btn">Buscar</button></form>`);q('.ph-search input').focus()
 }
 function find(text){nav('patients');if(view==='patients'){query=text.trim();patientFilter='Todos';render()}}
 function jump(){
  dialog('Ir para uma data',`<form class="ph-search" onsubmit="event.preventDefault();Phone.day(this.elements.when.value)"><input aria-label="Escolher data" type="date" name="when" value="${agendaDay}" min="1900-01-01" max="2200-12-31" required><button class="btn">Abrir</button></form>`)
 }
 function day(d){agendaDay=d;period='Dia';closeModal();render()}
 function changePeriod(p){period=p;render()}
 function calendar(){
  const monday=bounds(agendaDay,'Semana')[0],extra=['Quinzena','Semestre','Ano'],week=['Dia','Semana'].includes(period);
  const [from,to]=bounds(agendaDay,period);
  const title=period==='Ano'?agendaDay.slice(0,4):period==='Semestre'?(+agendaDay.slice(5,7)>6?'2º':'1º')+' semestre · '+agendaDay.slice(0,4):D(agendaDay,{month:'long',year:'numeric'}).replace(' de ',' ');
  const count=d=>state.appointments.filter(a=>a.date===d&&a.status!=='Cancelada'&&(!dayStatus||dayStatus==='Ativas'||dayStatus===a.status)).length;
  const days=['S','T','Q','Q','S','S','D'].map((x,i)=>{
   const d=AD(monday,i),n=count(d);
   return `<button class="${d===agendaDay?'picked':''} ${d===T?'current':''}" onclick="Phone.day('${d}')" aria-label="${D(d)} · ${n} consultas"><span>${x}</span><b>${+d.slice(-2)}</b><i class="${n?'has':''}"></i></button>`
  }).join('');
  q('.view-agenda .periods').insertAdjacentHTML('beforebegin',`<section class="ph-only ph-calendar">
  <div class="ph-period">${['Dia','Semana','Mês'].map(p=>`<button aria-pressed="${p===period}" onclick="Phone.changePeriod('${p}')">${p}</button>`).join('')}<label class="${extra.includes(period)?'selected':''}">${extra.includes(period)?period:'Mais'} ▾<select aria-label="Outros períodos" onchange="Phone.changePeriod(this.value)"><option disabled selected>Período</option>${extra.map(p=>`<option>${p}</option>`).join('')}</select></label></div>
  <div class="ph-month"><button aria-label="Escolher data" onclick="Phone.jump()">${I('calendar',17)}${title} ▾</button><button onclick="openToday('')">Hoje</button><button aria-label="Período anterior" onclick="stepPeriod(-1)">${I('arrow',17)}</button><button aria-label="Próximo período" onclick="stepPeriod(1)">${I('chevron',17)}</button></div>
  ${week?`<div class="ph-week">${days}</div>`:''}</section>`);
  if(!week)q('.ph-calendar').innerHTML=`<div class="full-period">${['Dia','Semana','Quinzena','Mês','Semestre','Ano'].map(k=>`<button aria-pressed="${period===k}" onclick="Phone.changePeriod('${k}')">${k==='Ano'?'Anual':k}</button>`).join('')}</div><div class="full-range"><button onclick="Phone.jump()">${D(from)} – ${D(to)}</button><button onclick="Phone.day(T)">${I('calendar',15)} Hoje</button></div>${period!=='Mês'?`<div class="full-range"><button onclick="stepPeriod(-1)">‹ Anterior</button><button onclick="stepPeriod(1)">Próximo ›</button></div>`:''}`;
  const grid=q('.view-agenda .monthview,.view-agenda .yearview');grid.classList.toggle('ph-short',week);

 }
 function paint(){
  const main=q('#main');if(!main||q('.ph-dock'))return;
  const tabs=q(".case-tabs"),chosen=tabs?.querySelector("[aria-selected=true]");if(chosen)tabs.scrollLeft=chosen.offsetLeft-14;
  if(view==="patients")q(".roster-search select").value=patientSort;
  const active=({patient:'patients',plan:'plans',receipts:'more'})[view]||view;
  const bar=q('.topbar');
  bar.insertAdjacentHTML('afterbegin',`<button class="ph-only ph-brand" onclick="nav('home')" aria-label="NutriFlow · Início"><span class="nf-lockup" role="img" aria-label="NutriFlow Clinical"></span></button><button class="ph-only ph-lens" onclick="Phone.search()" aria-label="Procurar paciente">${I('search',21)}</button>`);
  const primary=menus.slice(0,4);
  q('.work').insertAdjacentHTML('beforeend',`<nav class="ph-only ph-dock" aria-label="Navegação principal">${[...primary,['more','menu','Mais']].map(([id,icon],i)=>`<button ${(active===id||id==='more'&&!primary.some(m=>m[0]===active))?'aria-current="page"':''} onclick="${i===4?'Phone.more()':`nav('${id}')`}"><span>${i===4?moreIcon:I(icon,22)}</span>${['Início','Agenda','Pacientes','Planos','Mais'][i]}</button>`).join('')}</nav>`);
  if(view==='agenda')calendar();
  if(view==='home'){
   const b=q('.banner-top'),date=D(T,{weekday:'long',day:'numeric',month:'long'});
   b.insertAdjacentHTML('afterbegin',`<button class="ph-only ph-date" onclick="openToday()">${I('calendar',16)} ${date[0].toUpperCase()+date.slice(1)}</button>`);
   q('.view-home>.stats').insertAdjacentHTML('beforebegin','<h2 class="ph-heading">Resumo do consultório</h2>');
   q('.view-home .daily-banner').insertAdjacentHTML('beforebegin',`<div class="ph-only ph-intro"><h1>Meu dia</h1><button onclick="patientForm()">${I('plus',16)} Paciente</button><button onclick="agendaDay=T;appointmentForm()">${I('plus',16)} Consulta</button><p>Olá! Aqui está o resumo do seu consultório.</p></div>`);
  }
  if(view==='plans')main.querySelectorAll('.stack>.card').forEach(el=>el.classList.add('ph-plan'));
  main.querySelectorAll('.schedule-row').forEach(row=>{
   const status=row.querySelector('.pill')?.innerText;
   row.dataset.stage=status||'';
  });
  const footer=main.querySelector('.app-footer>span:first-child');
  footer?.insertAdjacentHTML('afterend',`<small class="ph-only">NutriFlow · v${N.VERSION}</small>`);
 }
 matchMedia("(max-width:760px)").addEventListener("change",()=>{if(view==="patients")refreshPatients()});
 window.addEventListener('nf-render',paint);
 if(document.querySelector('#main'))paint();
 return {more,search,find,jump,day,changePeriod}
})();
