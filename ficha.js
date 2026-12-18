'use strict';
/* Fichas mais claras e didáticas: Anamnese, Prontuário, Planos, Consultas e Tarefas do paciente,
   lançamentos do Financeiro e "Recebimentos a conferir". Cada bloco tem legenda curta. */
const Ficha=(()=>{
 const money=v=>financePrivate?'••••':M(v);
 const mon=d=>D(d,{month:'short'}).replace('.','');
 const day=d=>String(d).slice(8,10);
 const days=(a,b)=>Math.round((new Date(a+'T12:00:00')-new Date(b+'T12:00:00'))/864e5);
 const hint=t=>`<p class="fx-hint">${t}</p>`;
 const sec=(title,sub,right='')=>`<div class="fx-head"><div><h2>${title}</h2><p>${sub}</p></div>${right}</div>`;

 /* ---------- Anamnese ---------- */
 const AN=[
  ['Objetivo','O que o paciente quer alcançar','heart',`patientForm`,[['goal','Objetivo e expectativa','Por que veio e o que espera do acompanhamento.']]],
  ['Saúde','Base clínica para montar o plano com segurança','task',`anamneseForm`,[['conditions','Histórico de saúde','Doenças, cirurgias, exames e queixas.'],['medications','Medicamentos e suplementos','Tudo o que toma, com dose se souber.'],['allergies','Alergias e intolerâncias','Aparecem em destaque no topo da ficha.']]],
  ['Hábitos','Como a pessoa come e vive hoje','plate',`anamneseForm`,[['habits','Rotina e hábitos alimentares','Horários, sono, atividade e hidratação.'],['preferences','Preferências e aversões','O que gosta e o que não come.'],['history','História alimentar / recordatório','Relato do que come em um dia comum.']]],
  ['Observações','Qualquer contexto que ajude','doc',`anamneseForm`,[['notes','Observações','Rotina de trabalho, família, orçamento e outros pontos.']]]];
 function anamnesePage(p){
  const all=AN.flatMap(g=>g[4]),filled=all.filter(f=>(p[f[0]]||'').trim()).length,pct=Math.round(filled/all.length*100);
  return `<section class="card card-pad fx">${sec('Anamnese nutricional','Informações preenchidas e revisadas pela profissional.',btn('Atualizar anamnese',`anamneseForm('${p.id}')`,'edit'))}
  <div class="fx-prog"><div><b>${filled} de ${all.length} campos preenchidos</b><small>${filled===all.length?'Anamnese completa.':'Campos vazios aparecem em cinza. Clique em Preencher.'}</small></div><div class="fx-bar" role="progressbar" aria-label="Anamnese preenchida" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div></div>
  ${AN.map(([g,sub,ic,fn,fs])=>`<div class="an-group"><div class="an-gh"><span class="an-ic">${I(ic,17)}</span><div><b>${g}</b><small>${sub}</small></div></div><div class="an-grid">${fs.map(([k,label,h])=>{const v=(p[k]||'').trim(),warn=k==='allergies'&&v;return `<div class="an-f ${v?'':'is-empty'} ${warn?'warn':''}"><div class="an-fh"><b>${label}</b>${v?'':`<button type="button" class="btn secondary small" onclick="${fn}('${p.id}')">Preencher</button>`}</div><small>${h}</small><p>${v?E(v):'Não informado'}</p></div>`}).join('')}</div></div>`).join('')}</section>`;
 }

 /* ---------- Prontuário ---------- */
 const NT={'Anamnese':'blue','Orientação':'violet','Retorno':'blue','Evolução':'green','Conduta':'amber','Orientações':'violet','Adendo / correção':'gray'};
 function notesPanel(p){
  const ns=state.notes.filter(n=>n.patientId===p.id).sort((a,b)=>(b.date+b.createdAt).localeCompare(a.date+a.createdAt));
  const tm=n=>{try{return new Date(n.createdAt).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit',timeZone:'America/Sao_Paulo'})}catch(e){return''}};
  return `<section class="card card-pad fx">${sec('Prontuário contínuo','Um registro por consulta. Para corrigir algo antigo, crie um adendo: o original fica preservado.',btn('Novo registro',`noteForm('${p.id}')`,'plus'))}
  <div class="nt-legend">${['Anamnese','Evolução','Conduta','Orientações','Adendo / correção'].map(k=>`<span class="nt-tag ${NT[k]}">${k}</span>`).join('')}</div>
  ${ns.length?`<ol class="nt-list">${ns.map(n=>`<li class="nt-item"><div class="nt-date"><b>${day(n.date)}</b><small>${mon(n.date)}</small><em>${String(n.date).slice(0,4)}</em></div><article><div class="nt-top"><span class="nt-tag ${NT[n.type]||'gray'}">${E(n.type)}</span><small>${D(n.date)} · ${tm(n)}</small></div><p>${E(n.text)}</p></article></li>`).join('')}</ol>`:empty('A consulta começa com a escuta','Registre anamnese, evolução ou conduta.',`noteForm('${p.id}')`,'Novo registro','doc')}</section>`;
 }

 /* ---------- Planos ---------- */
 function planCard(p){
  const n=N.nutrients(p,state),tg=Number(p.target)||0,pc=tg?Math.min(130,Math.round(n.kcal/tg*100)):0;
  return `<section class="card card-pad pl-card ${/Revisado|Finaliz/.test(p.status)?'done':''}"><div class="row between wrap"><div><h3>${E(p.title)}</h3><p class="small">${E(patient(p.patientId)?.name)} · ${D(p.date)}</p></div><div class="row">${pill(p.status)}${btn('Abrir plano',`openPlan('${p.id}')`,'plate','secondary')}</div></div>
  <div class="pl-kcal"><div><b>${B(n.kcal,0)} kcal</b><small>${tg?`de ${B(tg,0)} kcal planejadas (${pc}%)`:'calculadas pelas refeições'}</small></div>${tg?`<div class="fx-bar"><i style="width:${Math.min(100,pc)}%"></i></div>`:''}</div>
  <div class="pl-macros"><span><small>Refeições</small><b>${p.meals.length}</b></span><span><small>Proteína</small><b>${B(n.protein,0)} g</b></span><span><small>Carboidrato</small><b>${B(n.carbs,0)} g</b></span><span><small>Gordura</small><b>${B(n.fat,0)} g</b></span></div></section>`;
 }
 function plansPanel(p){
  const a=state.plans.filter(x=>x.patientId===p.id).sort((x,y)=>y.date.localeCompare(x.date));
  return `${sec('Planejamento alimentar','Cada plano reúne refeições, alimentos e metas. Rascunho ainda pode mudar; Revisado está pronto para entregar.',btn('Novo plano',`planForm('${p.id}')`,'plus'))}${a.length?`<div class="stack">${a.map(planCard).join('')}</div>`:empty('Planejamento individualizado','Monte refeições e orientações para o paciente.',`planForm('${p.id}')`,'Criar plano','plate')}`;
 }

 /* ---------- Consultas e Tarefas do paciente ---------- */
 const ST={'Concluída':'green','Em andamento':'blue','A fazer':'amber'};
 function dueBadge(due,done){
  if(done)return `<span class="fx-due ok">${I('check',13)} Feita</span>`;
  const d=days(due,T);
  return d<0?`<span class="fx-due late">Atrasada ${-d} ${-d===1?'dia':'dias'}</span>`:d===0?'<span class="fx-due today">Para hoje</span>':`<span class="fx-due">Prazo ${D(due)}</span>`;
 }
 function taskRow(t){
  const done=t.status==='Concluída';
  return `<div class="tk-row ${done?'done':''}"><button type="button" class="tk-check" aria-label="${done?'Reabrir':'Concluir'} tarefa ${E(t.title)}" title="${done?'Reabrir':'Concluir'}" onclick="Ficha.toggle('${t.id}')">${done?I('check',16):''}</button><button type="button" class="tk-main" onclick="taskForm('${t.id}')"><b>${E(t.title)}</b>${t.description?`<small>${E(t.description)}</small>`:''}</button><span class="pill ${ST[t.status]||'blue'}">${E(t.status)}</span>${dueBadge(t.due,done)}</div>`;
 }
 function tasksTab(p){
  const rows=state.tasks.filter(x=>x.patientId===p.id).sort((a,b)=>a.due.localeCompare(b.due)),open=rows.filter(t=>t.status!=='Concluída'),done=rows.filter(t=>t.status==='Concluída');
  const late=open.filter(t=>t.due<T);
  return `<section class="card card-pad fx">${sec('Tarefas deste paciente','Lembretes e próximos passos. Marque o círculo quando terminar.',btn('Nova tarefa','taskForm()','plus'))}
  <div class="fx-sum"><span><b>${open.length}</b><small>em aberto</small></span><span class="${late.length?'bad':''}"><b>${late.length}</b><small>atrasadas</small></span><span><b>${done.length}</b><small>concluídas</small></span></div>
  ${open.length?`<div class="tk-list">${open.map(taskRow).join('')}</div>`:rows.length?'<p class="fx-ok">Tudo em dia: nenhuma tarefa em aberto.</p>':empty('Nenhuma tarefa ainda','Crie lembretes como retornar contato, pedir exames ou enviar o plano.','taskForm()','Nova tarefa','task')}
  ${done.length?`<details class="tk-done"><summary>Concluídas (${done.length})</summary><div class="tk-list">${done.slice().reverse().map(taskRow).join('')}</div></details>`:''}</section>`;
 }
 function visitRow(a){
  const past=a.date<T||a.status==='Concluída';
  return `<div class="vs-row ${past?'past':''}"><div class="nt-date"><b>${day(a.date)}</b><small>${mon(a.date)}</small><em>${E(a.time)}</em></div><button type="button" class="tk-main" onclick="appointmentForm('${a.id}')"><b>${E(a.type)}</b><small>${E(a.location||'Consultório')} · ${E(a.duration||'')} min</small></button>${pill(a.status)}<button type="button" class="btn secondary small" onclick="appointmentForm('${a.id}')">Editar</button></div>`;
 }
 function visitsTab(p){
  const rows=state.appointments.filter(x=>x.patientId===p.id),next=rows.filter(a=>a.date>=T&&a.status!=='Cancelada'&&a.status!=='Concluída').sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)),prev=rows.filter(a=>!next.includes(a)).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time));
  return `<section class="card card-pad fx">${sec('Consultas deste paciente','Próximas primeiro; o histórico fica logo abaixo.',btn('Agendar',`agendaDay=T;appointmentForm('','${p.id}')`,'plus'))}
  ${next.length?`<h3 class="fx-sub">Próximas · ${next.length}</h3><div class="tk-list">${next.map(visitRow).join('')}</div>`:'<p class="fx-ok">Nenhuma consulta futura marcada. Agende o retorno.</p>'}
  ${prev.length?`<h3 class="fx-sub">Histórico · ${prev.length}</h3><div class="tk-list">${prev.map(visitRow).join('')}</div>`:''}</section>`;
 }
 function edit(id){transactionForm(id)}
 async function toggle(id){const t=state.tasks.find(x=>x.id===id);if(!t)return;t.status=t.status==='Concluída'?'A fazer':'Concluída';await persist('Tarefa atualizada',t.title);render();toast(t.status==='Concluída'?'Tarefa concluída':'Tarefa reaberta')}

 /* ---------- Financeiro: lista de lançamentos ---------- */
 function acts(t){
  const e=`<button type="button" class="btn secondary small" onclick="Ficha.edit('${t.id}')">Editar</button>`;
  if(t.kind!=='Receita'||typeof Billing==='undefined')return e;
  return t.status==='Pago'?`<button type="button" class="btn secondary small" onclick="Billing.receiptDoc('${t.id}')">Recibo PDF</button>${e}`:t.status==='Pendente'?`<button type="button" class="btn small" onclick="Billing.receive('${t.id}')">Receber</button><button type="button" class="btn secondary small" onclick="Billing.waCharge('${t.id}')">WhatsApp</button>${e}`:e;
 }
 function ledgerRows(rows){
  const inc=rows.filter(t=>t.kind==='Receita'&&t.status!=='Cancelado').reduce((s,t)=>s+t.amount,0),out=rows.filter(t=>t.kind==='Despesa'&&t.status!=='Cancelado').reduce((s,t)=>s+t.amount,0);
  return `<div class="fl-wrap"><div class="fl-sum"><span><b>${rows.length}</b> ${rows.length===1?'lançamento':'lançamentos'}</span><span class="in">Entradas <b>${money(inc)}</b></span><span class="out">Saídas <b>${money(out)}</b></span><small>Data mostrada: pagamento, se já pago; senão o vencimento.</small></div>
  <div class="fl-list">${rows.map(t=>{const late=t.status==='Pendente'&&t.due<T,when=t.status==='Pago'&&t.paidAt?t.paidAt:t.due,pt=patient(t.patientId);
  return `<article class="fl-row ${t.kind==='Receita'?'in':'out'} ${late?'late':''} ${t.status==='Cancelado'?'off':''}"><div class="fl-date"><b>${day(when)}</b><small>${mon(when)}</small></div><div class="fl-main"><b>${E(t.description)}</b><small>${pt?`<button type="button" class="fl-pt" onclick="openPatient('${pt.id}','money')">${E(pt.name)}</button>`:'Consultório'} · ${E(t.category)} · ${E(t.method)}</small></div><div class="fl-val"><b>${t.kind==='Receita'?'+':'−'} ${money(t.amount)}</b>${pill(late?'Vencido':t.status)}</div><div class="fl-acts">${acts(t)}</div></article>`}).join('')}</div></div>`;
 }

 /* ---------- Recebimentos a conferir ---------- */
 function receiptsPage(){
  const rows=state.transactions.filter(t=>t.kind==='Receita'&&t.status==='Pendente').sort((a,b)=>a.due.localeCompare(b.due));
  const G=[['Vencidos','Já passaram do prazo: cobre primeiro.','late',t=>t.due<T],['Vencem hoje','Cobrar ou receber hoje.','today',t=>t.due===T],['A vencer','Ainda dentro do prazo.','soon',t=>t.due>T]];
  const sum=l=>l.reduce((s,t)=>s+t.amount,0);
  const row=t=>{const p=patient(t.patientId),d=days(t.due,T),tag=d<0?`<span class="fx-due late">Venceu há ${-d} ${-d===1?'dia':'dias'}</span>`:d===0?'<span class="fx-due today">Vence hoje</span>':`<span class="fx-due">Vence em ${d} ${d===1?'dia':'dias'} · ${D(t.due)}</span>`;
   return `<article class="rc-row">${p?avatar(p,true):''}<div class="rc-main"><b>${E(p?.name||t.description)}</b><small>${E(t.description)} · ${E(t.method)}</small>${tag}</div><div class="rc-val"><b>${money(t.amount)}</b></div><div class="fl-acts"><button type="button" class="btn small" onclick="Billing.receive('${t.id}')">Receber</button><button type="button" class="btn secondary small" onclick="Billing.waCharge('${t.id}')">WhatsApp</button><button type="button" class="btn secondary small" onclick="transactionForm('${t.id}')">Conferir</button></div></article>`};
  return `<div class="pagehead"><div class="pagehead-copy"><h1>${I('wallet',23)} Recebimentos a conferir</h1></div>${btn('Financeiro',"nav('finance')",'arrow','secondary small')}</div><p class="receipt-desc">Receitas que ainda aguardam baixa.</p>
  <section class="receipt-total">${I('wallet',30)}<div>Total a conferir<b>${money(sum(rows))}</b></div><span class="pill blue">${rows.length} ${rows.length===1?'recebimento':'recebimentos'}</span></section>
  <div class="rc-legend"><span><b>Receber</b> dá baixa e registra data e forma.</span><span><b>WhatsApp</b> envia um lembrete de cobrança.</span><span><b>Conferir</b> abre o lançamento para ver ou corrigir.</span></div>
  ${rows.length?G.map(([title,sub,cls,f])=>{const l=rows.filter(f);return l.length?`<section class="rc-group ${cls}"><div class="rc-gh"><div><b>${title}</b><small>${sub}</small></div><span>${l.length} · ${money(sum(l))}</span></div><div class="care-list">${l.map(row).join('')}</div></section>`:''}).join(''):empty('Tudo conferido','Nenhuma receita pendente.','','','check')}`;
 }

 return {edit,anamnesePage,notesPanel,planCard,plansPanel,tasksTab,visitsTab,toggle,ledgerRows,receiptsPage};
})();
anamnesePage=Ficha.anamnesePage;notesPanel=Ficha.notesPanel;planCard=Ficha.planCard;plansPanel=Ficha.plansPanel;receiptsPage=Ficha.receiptsPage;
window.Ficha=Ficha;
(()=>{const cl=caseList;caseList=function(p,kind){return kind==='tasks'?Ficha.tasksTab(p):kind==='visits'?Ficha.visitsTab(p):cl.apply(this,arguments)}})();
