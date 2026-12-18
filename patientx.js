'use strict';
/* Ficha do paciente: cabeçalho com atalhos, abas agrupadas por etapa do cuidado,
   explicação sempre visível de cada aba e jornada do paciente (o que falta fazer). */
const PatientX=(()=>{
 const GROUPS=[
  ['Conhecer',[['overview','Ficha','people'],['anamnese','Anamnese','task']]],
  ['Atender',[['notes','Prontuário','doc'],['evaluations','Avaliações','chart'],['visits','Consultas','calendar']]],
  ['Planejar',[['plans','Planos','plate'],['follow','Acompanhamento','heart'],['tasks','Tarefas','task']]],
  ['Guardar e cobrar',[['files','Exames e arquivos','folder'],['documents','Relatórios','doc'],['money','Financeiro','wallet']]]];
 const INTRO={
  overview:['Visão geral do paciente','Comece por aqui: veja o que já foi feito e o que falta no cuidado deste paciente.'],
  anamnese:['Conhecer o paciente','Objetivo, histórico de saúde, medicamentos, alergias e hábitos. Atualize sempre que algo mudar.'],
  notes:['Registro de cada consulta','Escreva o que foi conversado e orientado. Para corrigir algo antigo, use um adendo.'],
  evaluations:['Medidas e evolução','Peso, cintura e outras medidas de cada dia. O sistema calcula IMC e mostra a evolução.'],
  visits:['Consultas deste paciente','Consultas passadas e futuras. Agende um retorno sem sair daqui.'],
  plans:['Planos alimentares','Cada plano reúne refeições, alimentos e metas de energia e macronutrientes.'],
  follow:['Acompanhamento entre consultas','Relato do paciente, adesão e metas combinadas, com progresso.'],
  tasks:['Próximos passos','Tarefas e retornos ligados a este paciente.'],
  files:['Exames e arquivos','Guarde exames, fotos e anexos para consultar depois.'],
  documents:['Relatórios e PDFs','Escolha o relatório que quer gerar e veja o que já foi emitido para este paciente.'],
  money:['Pagamentos do paciente','Veja o que já foi pago e o que está em aberto. Verde recebido, amarelo a receber.']};
 const CAP={"overview": "Resumo e o que falta", "anamnese": "Saúde, alergias e hábitos", "notes": "O que foi conversado", "evaluations": "Peso, medidas e evolução", "visits": "Histórico e retornos", "plans": "Refeições e metas", "follow": "Relatos e adesão", "tasks": "Lembretes e retornos", "files": "Exames, fotos e anexos", "documents": "PDFs e relatórios", "money": "Pagamentos e recibos"},GSUB={"Conhecer": "Quem é o paciente", "Atender": "Durante a consulta", "Planejar": "O que vem depois", "Guardar e cobrar": "Arquivos e pagamentos"};
 const COUNT=(p,k)=>({notes:state.notes.filter(x=>x.patientId===p.id).length,evaluations:state.evaluations.filter(x=>x.patientId===p.id).length,visits:state.appointments.filter(x=>x.patientId===p.id).length,plans:state.plans.filter(x=>x.patientId===p.id).length,follow:state.checkins.filter(x=>x.patientId===p.id).length,tasks:state.tasks.filter(x=>x.patientId===p.id&&x.status!=='Concluída').length,documents:state.documents.filter(x=>x.patientId===p.id).length,money:state.transactions.filter(x=>x.patientId===p.id&&x.status==='Pendente').length}[k]);
 function nextApp(p){return state.appointments.filter(a=>a.patientId===p.id&&a.date>=T&&['Agendada','Confirmada','Em atendimento'].includes(a.status)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))[0]}
 function lastApp(p){return state.appointments.filter(a=>a.patientId===p.id&&a.date<=T&&a.status==='Concluída').sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time))[0]}
 function journey(p){
  const ev=state.evaluations.filter(e=>e.patientId===p.id),pl=state.plans.filter(x=>x.patientId===p.id),gl=state.goals.filter(g=>g.patientId===p.id),nx=nextApp(p);
  const steps=[
   [!!(p.phone&&p.birth&&p.goal),'Cadastro completo','Telefone, nascimento e objetivo preenchidos.',"Completar",`patientForm('${p.id}')`],
   [!!(p.conditions||p.medications||p.habits),'Anamnese','Histórico, medicamentos e hábitos registrados.','Preencher',`anamneseForm('${p.id}')`],
   [ev.length>0,'Primeira avaliação','Peso e medidas para acompanhar a evolução.','Registrar',`evaluationForm('','${p.id}')`],
   [pl.length>0,'Plano alimentar','Refeições e metas de energia definidas.','Criar plano',`caseTab('plans')`],
   [gl.length>0,'Metas do paciente','Objetivos combinados com prazo.','Definir meta',`caseTab('follow')`],
   [!!nx,'Retorno agendado','Próxima consulta marcada.','Agendar',`agendaDay=T;appointmentForm('','${p.id}')`]];
  const done=steps.filter(s=>s[0]).length,pct=Math.round(done/steps.length*100);
  return `<section class="card card-pad journey"><div class="row between wrap"><div><h2>Jornada do paciente</h2><p class="small">${done===steps.length?'Tudo em dia. Continue registrando as consultas.':'Siga a ordem: cada etapa concluída fica em verde.'}</p></div><div class="journey-pct"><b>${done}/${steps.length}</b><small>etapas</small></div></div><div class="journey-bar" role="progressbar" aria-label="Progresso da jornada do paciente" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div><ol class="journey-list">${steps.map(([ok,t,h,a,f],i)=>`<li class="${ok?'ok':''}"><span class="jn">${ok?I('check',15):i+1}</span><span class="jt"><b>${t}</b><small>${h}</small></span>${ok?'<em>Feito</em>':`<button type="button" class="btn secondary small" onclick="${f}">${a}</button>`}</li>`).join('')}</ol></section>`;
 }
 function strip(p){
  const l=lastApp(p),n=nextApp(p),open=state.transactions.filter(t=>t.patientId===p.id&&t.status==='Pendente'&&t.kind==='Receita'),sum=open.reduce((s,t)=>s+t.amount,0),late=open.some(t=>t.due<T),ev=N.latest(state,p.id),first=state.evaluations.filter(e=>e.patientId===p.id).sort((a,b)=>a.date.localeCompare(b.date))[0];
  const dw=ev&&first&&first.id!==ev.id?Math.round((ev.weight-first.weight)*10)/10:null;
  return `<div class="px-strip"><div><small>Última consulta</small><b>${l?D(l.date):'—'}</b></div><div><small>Próxima consulta</small><b>${n?D(n.date)+' · '+E(n.time):'Não agendada'}</b></div><div class="${open.length?(late?'mv-late':'mv-wait'):''}"><small>Em aberto</small><b>${open.length?M(sum):'Nada pendente'}</b></div><div><small>Variação de peso</small><b>${dw===null?'—':(dw>0?'+':'')+B(dw)+' kg'}</b></div></div>`;
 }
 function page(){
  const p=patient(patientId);if(!p)return empty('Paciente não encontrado','Volte à lista de pacientes.');
  const ev=N.latest(state,p.id),nx=nextApp(p),cur=patientTab,openT=state.transactions.filter(t=>t.patientId===p.id&&t.kind==='Receita'&&t.status==='Pendente');
  const kind=cur==='follow'?'Acompanhamento':cur==='plans'?'Plano alimentar':cur==='anamnese'||cur==='notes'?'Orientações':'Evolução corporal';
  const intro=INTRO[cur]||INTRO.overview;
  return `<section class="case-hero px-hero"><div class="case-actions"><button onclick="backToList()">${I('arrow',16)} Pacientes</button><button class="edit-btn" title="Editar dados do paciente" aria-label="Editar dados do paciente" onclick="patientForm('${p.id}')"><span class="eb-ic">${I('edit',16)}</span> Editar ficha</button><button class="pdf-btn" onclick="Reports.menu('${p.id}')">${I('doc',16)} Relatórios e PDFs</button></div>
  <div class="case-id">${avatar(p)}<div><h1>${E(p.name)}</h1><div class="fh-chips">${[[p.birth?N.age(p.birth)+' anos':'','people'],[p.sex,'people'],[p.goal,'heart'],[p.phone,'send']].filter(c=>c[0]).map(c=>`<span>${I(c[1],13)}${E(c[0])}</span>`).join('')}</div></div>${pill(p.status)}</div>
  <div class="fh-facts"><span><small>Próxima consulta</small><b>${nx?D(nx.date)+' · '+E(nx.time):'Não marcada'}</b></span><span class="${openT.length?(openT.some(t=>t.due<T)?'bad':'warn'):''}"><small>Em aberto</small><b>${openT.length?(financePrivate?'••••':M(openT.reduce((s,t)=>s+t.amount,0))):'Nada pendente'}</b></span></div>
  <div class="px-quick fh-quick"><button type="button" class="btn" onclick="agendaDay=T;appointmentForm('','${p.id}')"><span class="fh-ic">${I('calendar',18)}</span><span><b>Agendar</b><small>Marcar consulta</small></span></button><button type="button" class="btn wa" onclick="patientContact()"><span class="fh-ic">${I('send',18)}</span><span><b>WhatsApp</b><small>Enviar mensagem</small></span></button><button type="button" class="btn secondary" onclick="evaluationForm('','${p.id}')"><span class="fh-ic">${I('plus',18)}</span><span><b>Avaliação</b><small>Pesar e medir</small></span></button><button type="button" class="btn secondary" onclick="noteForm('${p.id}')"><span class="fh-ic">${I('plus',18)}</span><span><b>Registro</b><small>Anotar consulta</small></span></button></div></section>
  ${p.allergies?`<div class="notice amber case-alert"><b>Alergias e restrições</b> · ${E(p.allergies)}</div>`:''}
  <nav class="case-nav px-nav" aria-label="Seções da ficha"><div class="case-tabs" role="tablist" aria-label="Ficha do paciente">${GROUPS.map(([g,tabs],gi)=>`<div class="px-group g${gi}" role="presentation" style="--n:${tabs.length}"><span class="px-glabel"><i class="px-gdot"></i><b>${g}</b><small>${GSUB[g]||''}</small></span><div class="px-gtabs">${tabs.map(([k,t,ic])=>{const c=COUNT(p,k);return `<button role="tab" aria-selected="${cur===k}" class="${cur===k?'on':''}" onclick="caseTab('${k}')">${I(ic,16)}<span class="px-t">${t}</span><small class="px-c">${CAP[k]||''}</small>${c?`<i class="px-count ${k==='money'?'warn':''}">${c}</i>`:''}</button>`}).join('')}</div></div>`).join('')}</div></nav>
  <section class="px-intro" aria-live="polite"><span class="px-ic">${I('help',18)}</span><div><b>${intro[0]}</b><p>${intro[1]}</p></div></section>
  ${cur==='overview'?`<section class="card case-contact"><div class="px-contact"><span>${E(p.phone||'Telefone não informado')}</span><span>${E(p.email||'E-mail não informado')}</span><button class="detail-jump" onclick="caseTab('visits')">${I('calendar',17)}<span>${nx?'Consulta · '+D(nx.date)+' às '+E(nx.time):'Consultar agenda'}</span>${I('chevron',16)}</button></div><div class="case-links"><button onclick="patientContact()">${I('send',15)} WhatsApp</button><button class="pdf-btn" onclick="reportForm('${p.id}','Ficha nutricional')">${I('doc',15)} Ficha em PDF</button></div><details><summary>Dados cadastrais</summary>${[['Nascimento',p.birth?D(p.birth):''],['Sexo',p.sex],['Responsável',p.guardian],['Profissão',p.job],['Endereço',p.address],['Contato de emergência',p.emergency]].map(([k,v])=>`<p><b>${k}</b> ${E(v||'—')}</p>`).join('')}</details></section>${strip(p)}${journey(p)}`:''}
  <div class="case-panel" role="tabpanel">${({overview:()=>patientOverview(p,ev),anamnese:()=>anamnesePage(p),notes:()=>notesPanel(p),evaluations:()=>evaluationsPanel(p),plans:()=>plansPanel(p),follow:()=>followPanel(p),files:()=>filesPanel(p),documents:()=>docsPanel(p)}[cur]||(()=>caseList(p,cur)))()}</div>`;
 }
 return {page,journey};
})();
patientPage=PatientX.page;
