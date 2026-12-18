'use strict';
/* NutriFlow Clinical · Exclusão segura, portabilidade e termo de consentimento (v0.9.0) */
const Manage=(()=>{
 const dateBr=iso=>D(iso);
 const kinds={
  appointments:{one:'consulta',list:'appointments',log:'Consulta excluída',name:r=>(patient(r.patientId)?.name||'')+' · '+D(r.date)+' '+r.time},
  transactions:{one:'lançamento',list:'transactions',log:'Lançamento excluído',name:r=>r.description},
  tasks:{one:'tarefa',list:'tasks',log:'Tarefa excluída',name:r=>r.title},
  foods:{one:'alimento',list:'foods',log:'Alimento excluído',name:r=>r.name}
 };
 function confirmBox(title,intro,warn,handler,label,typed=false,extra=''){
  dialog(title,`${intro}${warn?`<div class="notice amber" style="margin:14px 0">${warn}</div>`:''}<form id="active-form" onsubmit="event.preventDefault();${handler}">${typed?`<label class="full">Para confirmar, digite <b>EXCLUIR</b><input name="confirm" autocomplete="off" autocapitalize="characters" placeholder="EXCLUIR"></label>`:''}<p id="form-error" role="alert" style="color:#ab4238;font-size:13px;margin-top:12px"></p></form>`,
   `${extra}${btn('Cancelar','closeModal()','','secondary')}<button type="submit" form="active-form" class="btn danger">${label}</button>`)
 }
 function remove(kind,id){
  const k=kinds[kind],r=state[k.list].find(x=>x.id===id);if(!r)return;
  let warn='',extra='';
  if(kind==='appointments'&&r.status!=='Cancelada'){warn='Para manter o histórico, você pode apenas marcar a consulta como cancelada.';extra=btn('Só cancelar',`Manage.cancelAppointment('${id}')`,'check','secondary')}
  if(kind==='transactions'&&r.status==='Pago')warn='Este lançamento está <b>pago</b>. Excluir altera o resultado financeiro. Para manter o histórico, use a situação “Cancelado”.';
  if(kind==='foods'){
   const used=state.plans.filter(p=>p.status==='Rascunho'&&p.meals.some(m=>m.items.some(i=>i.foodId===id)));
   if(used.length)return dialog('Alimento em uso',`<p>“${E(r.name)}” está em rascunhos de plano: <b>${used.map(p=>E(p.title)).join(', ')}</b>. Remova o alimento desses planos antes de excluir.</p>`,btn('Entendi','closeModal()','check'));
   warn='Planos já revisados mantêm a composição que usavam e não são alterados.'
  }
  confirmBox('Excluir '+k.one,`<p>Excluir <b>${E(k.name(r))}</b>? Esta ação não pode ser desfeita.</p>`,warn,`Manage.doRemove('${kind}','${id}')`,'Excluir definitivamente',false,extra)
 }
 async function cancelAppointment(id){const a=state.appointments.find(x=>x.id===id);if(!a)return;a.status='Cancelada';await persist('Consulta cancelada',patient(a.patientId)?.name||'');closeModal();render();toast('Consulta marcada como cancelada.')}
 async function doRemove(kind,id){
  const k=kinds[kind],r=state[k.list].find(x=>x.id===id);if(!r)return closeModal();
  const label=k.name(r);state[k.list]=state[k.list].filter(x=>x.id!==id);
  try{await persist(k.log,kind==='appointments'?'':label)}catch{return}
  closeModal();render();toast(k.one[0].toUpperCase()+k.one.slice(1)+' excluído.')
 }
 /* ----- paciente ----- */
 function related(id){
  const c=n=>state[n].filter(x=>x.patientId===id);
  return {appointments:c('appointments'),evaluations:c('evaluations'),notes:c('notes'),plans:c('plans'),goals:c('goals'),checkins:c('checkins'),tasks:c('tasks'),transactions:c('transactions'),documents:c('documents')}
 }
 function exportData(id){
  const p=patient(id);if(!p)return;const r=related(id);
  r.documents=r.documents.filter(d=>d.kind==='report').map(d=>({id:d.id,title:d.title,type:d.type,date:d.date,sections:d.sections}));
  const slug=p.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'paciente';
  download('NutriFlow-Dados-'+slug+'-'+T+'.json',JSON.stringify({formato:'nutriflow-dados-do-paciente',geradoEm:new Date().toISOString(),paciente:p,...r},null,2),'application/json');
  toast('Arquivo baixado. Ele não tem senha: guarde com cuidado.')
 }
 function patientDelete(id){
  const p=patient(id);if(!p)return;const r=related(id);
  const rows=[['Consultas',r.appointments.length],['Avaliações',r.evaluations.length],['Registros de prontuário',r.notes.length],['Planos alimentares',r.plans.length],['Acompanhamentos e metas',r.checkins.length+r.goals.length],['Tarefas',r.tasks.length],['Documentos e anexos',r.documents.length]];
  confirmBox('Excluir paciente',`<p>Você vai excluir <b>${E(p.name)}</b> e todos os registros ligados a ela(e):</p><ul class="sec-list">${rows.map(x=>`<li>${x[0]}: <b>${x[1]}</b></li>`).join('')}</ul>`,
   `<b>Não há como desfazer.</b> Lançamentos financeiros (${r.transactions.length}) ficam sem vínculo, por obrigação fiscal. Confira as normas do seu conselho profissional sobre guarda de prontuário antes de excluir. Backups já exportados continuam com os dados.`,
   `Manage.doPatient('${id}')`,'Excluir paciente',true,btn('Baixar cópia dos dados',`Manage.exportData('${id}')`,'download','secondary'))
 }
 async function doPatient(id,f){
  const form=document.getElementById('active-form');if(String(form?.elements.confirm?.value||'').trim().toUpperCase()!=='EXCLUIR')return formError('Digite EXCLUIR para confirmar.');
  const p=patient(id);if(!p)return closeModal();const env=mode,name=p.name;
  const btnEl=document.querySelector('[form=active-form]');btnEl.disabled=true;
  try{
   await saveQueue;
   for(const d of state.documents.filter(d=>d.patientId===id&&d.kind==='file'))await N.del(env+':'+d.id,'assets');
   for(const c of ['appointments','evaluations','notes','plans','goals','checkins','tasks','documents','quotes'])state[c]=(state[c]||[]).filter(x=>x.patientId!==id);
   state.transactions.forEach(t=>{if(t.patientId===id)t.patientId=''});
   state.audit.forEach(a=>{if(a.entity===name)a.entity='[paciente excluído]'});
   state.patients=state.patients.filter(x=>x.id!==id);
   await persist('Paciente excluído','');
   await N.del(env+'-nf-previous');await N.del(env+'-nf-previous-info');
   await Protection.capture().catch(()=>{});
   if(patientId===id)patientId=state.patients[0]?.id||'';
   closeModal();view='patients';render();toast('Paciente excluída(o). Gere um novo backup para atualizar o arquivo externo.')
  }catch(e){formError('Não foi possível excluir: '+e.message);btnEl.disabled=false}
 }
 /* ----- termo de consentimento ----- */
 function consentSections(p,v){
  const prof=state.profile,who=prof.name||'o(a) nutricionista responsável',reg=prof.registration?`, ${crn()}`:'';
  const lines=['Paciente / responsável legal: ________________________________','Data: ____ / ____ / ________','Profissional: '+who+reg];
  return [
   {heading:'Termo de consentimento para tratamento de dados pessoais (LGPD)',text:`Eu, ${p.name}${p.guardian?', representado(a) por '+p.guardian:''}, declaro que fui informado(a) de que ${who}${prof.clinic?' ('+prof.clinic+')':''} tratará meus dados pessoais e dados pessoais sensíveis de saúde para a prestação do acompanhamento nutricional.`},
   {heading:'Quais dados e para quê',text:'Dados de identificação e contato, histórico de saúde, hábitos alimentares, medidas corporais, planos alimentares, registros de consultas e informações financeiras do atendimento. Finalidades: avaliação e acompanhamento nutricional, elaboração de planos e relatórios, agendamento, comunicação sobre o atendimento e cobrança dos serviços.'},
   {heading:'Base legal',text:'Tutela da saúde, em procedimento realizado por profissional de saúde (art. 11, II, “f”, da Lei 13.709/2018), e o meu consentimento específico e destacado para os tratamentos que dele dependam.'},
   {heading:'Compartilhamento',text:'Os dados não são vendidos nem compartilhados para publicidade. Poderão ser compartilhados somente com outros profissionais que eu autorizar, com prestadores necessários ao atendimento (por exemplo, meios de pagamento) ou por exigência legal ou de órgão de fiscalização profissional.'},
   {heading:'Armazenamento e segurança',text:'Os registros são guardados com medidas de proteção, como senha de acesso e criptografia, e mantidos pelo tempo exigido pelas normas profissionais e legais aplicáveis. Após esse período, serão eliminados ou anonimizados.'},
   {heading:'Meus direitos',text:'Posso, a qualquer momento e mediante pedido ao(à) profissional, confirmar o tratamento, acessar, corrigir e portar meus dados, pedir anonimização ou eliminação quando cabível, saber com quem foram compartilhados e revogar este consentimento, sem prejuízo do tratamento já realizado e dos dados que a lei obriga a manter.'},
   {heading:'Autorização',text:lines.join('\n')+'\n\nModelo de apoio. Revise o texto com assessoria jurídica e com as normas do seu conselho profissional antes do uso.'}
  ]
 }
 return {remove,doRemove,cancelAppointment,patient:patientDelete,doPatient:id=>doPatient(id),exportData,consentSections}
})();
