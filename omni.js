'use strict';
/* Busca global com sugestões + sino de avisos (cobranças, contas, consultas, orçamentos). */
const Omni=(()=>{
 const norm=s=>String(s==null?'':s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const diff=d=>Math.round((new Date(d+'T12:00:00')-new Date(T+'T12:00:00'))/864e5);
 const when=d=>{const n=diff(d);return n<0?`venceu há ${-n} dia${n===-1?'':'s'}`:n===0?'vence hoje':n===1?'vence amanhã':`vence em ${n} dias`};
 const who=t=>patient(t.patientId)?.name||'';
 let items=[],active=-1,boxEl=null;

 /* ---------- índice de busca ---------- */
 const GROUPS={pay:['Pagamentos e lançamentos','wallet'],pat:['Pacientes','people'],quo:['Orçamentos','doc'],app:['Consultas','calendar'],plan:['Planos alimentares','plate'],task:['Tarefas','task'],doc:['Documentos','doc'],goal:['Metas','heart'],cat:['Catálogo e pacotes','plate'],food:['Alimentos','leaf'],go:['Ir para','arrow'],act:['Ações rápidas','plus']};
 const TXWORDS={Receita:'receita receber recebimento pagamento cobranca entrada',Despesa:'despesa pagar conta pagamento saida custo'};
 function txHay(t){const st=t.status==='Pendente'?(t.due<T?'vencido atrasado em aberto pendente':'em aberto pendente a vencer'):t.status==='Pago'?'pago lancado recebido quitado':'cancelado';return norm([t.description,t.category,who(t),t.method,t.kind,TXWORDS[t.kind],st,M(t.amount),D(t.due)].join(' '))}
 function all(){
  const L=[];
  state.transactions.forEach(t=>{const open=t.status==='Pendente',late=open&&t.due<T;L.push({g:'pay',hay:txHay(t),rank:late?0:open?1:t.status==='Pago'?3:4,date:t.due,title:(t.kind==='Receita'?'Receber: ':'Pagar: ')+t.description,sub:[who(t),'venc. '+D(t.due),t.status==='Pendente'&&late?'vencido':t.status].filter(Boolean).join(' · '),side:M(t.amount),tone:t.status==='Pago'&&t.kind==='Receita'?'in':t.kind==='Despesa'?'out':late?'late':'wait',go:()=>txSheet(t.id)})});
  state.patients.forEach(p=>L.push({g:'pat',hay:norm([p.name,p.goal,p.phone,p.email,'paciente ficha'].join(' ')),rank:2,title:p.name,sub:[p.goal,p.phone].filter(Boolean).join(' · '),go:()=>openPatient(p.id,'overview')}));
  (state.quotes||[]).forEach(q=>{const nm=patient(q.patientId)?.name||q.prospectName||'';L.push({g:'quo',hay:norm([q.number,nm,q.status,'orcamento proposta'].join(' ')),rank:q.status==='Enviado'?0:q.status==='Rascunho'?1:3,title:`${q.number} · ${nm||'sem nome'}`,sub:q.status,side:M(Quotes.tot(q)),go:()=>Quotes.open(q.id)})});
  state.appointments.forEach(a=>{const nm=patient(a.patientId)?.name||'';L.push({g:'app',hay:norm([nm,a.type,a.status,D(a.date),a.time,'consulta agenda atendimento horario'].join(' ')),rank:a.date>=T?1:3,date:a.date,title:`${a.type} · ${nm}`,sub:`${D(a.date)} às ${a.time} · ${a.status}`,go:()=>{agendaDay=a.date;nav('agenda');appointmentForm(a.id,a.patientId)}})});
  state.plans.forEach(p=>L.push({g:'plan',hay:norm([p.title||p.name,patient(p.patientId)?.name,'plano dieta cardapio alimentar'].join(' ')),rank:2,title:p.title||p.name||'Plano',sub:patient(p.patientId)?.name||'',go:()=>openPlan(p.id)}));
  state.tasks.forEach(t=>L.push({g:'task',hay:norm([t.title,patient(t.patientId)?.name,t.status,'tarefa retorno'].join(' ')),rank:t.status==='Concluída'?4:1,title:t.title,sub:[patient(t.patientId)?.name,t.status,t.due?'prazo '+D(t.due):''].filter(Boolean).join(' · '),go:()=>nav('tasks')}));
  state.documents.filter(d=>d.kind!=='log').forEach(d=>L.push({g:'doc',hay:norm([d.title,d.type,patient(d.patientId)?.name,'documento pdf arquivo'].join(' ')),rank:2,title:d.title||d.type,sub:[patient(d.patientId)?.name,d.date?D(d.date):''].filter(Boolean).join(' · '),go:()=>d.patientId?openPatient(d.patientId,'documents'):nav('docs')}));
  state.goals.forEach(g=>L.push({g:'goal',hay:norm([g.title,patient(g.patientId)?.name,'meta objetivo'].join(' ')),rank:g.done?4:2,title:g.title,sub:patient(g.patientId)?.name||'',go:()=>openPatient(g.patientId,'follow')}));
  (state.catalog||[]).forEach(c=>L.push({g:'cat',hay:norm([c.name,c.group,c.kind,'servico pacote plano catalogo combo preco'].join(' ')),rank:2,title:c.name,sub:c.group||'',side:M(Catalog.price(c)),go:()=>{configTab=5;nav('settings','guide');Catalog.form(c.id)}}));
  state.foods.forEach(f=>L.push({g:'food',hay:norm([f.name,f.category,'alimento comida'].join(' ')),rank:2,title:f.name,sub:`${f.category||''} · ${f.kcal} kcal / ${N.foodBasis(f).label}`,go:()=>Library.portion(f.id)}));
  menus.forEach(([id,icon,title])=>L.push({g:'go',hay:norm(title+' '+id),rank:2,title,sub:'Abrir tela',go:()=>nav(id)}));
  L.push({g:'go',hay:'orcamentos propostas',rank:2,title:'Orçamentos',sub:'Abrir tela',go:()=>nav('quotes')},{g:'go',hay:'a receber recebimentos cobrancas pendentes',rank:2,title:'A receber',sub:'Abrir tela',go:()=>nav('receipts')},{g:'go',hay:'catalogo servicos pacotes planos preco',rank:2,title:'Catálogo e pacotes',sub:'Abrir tela',go:()=>{configTab=5;nav('settings','guide')}});
  [['novo paciente cadastrar paciente','Novo paciente',()=>patientForm()],['nova consulta agendar consulta','Agendar consulta',()=>{nav('agenda');appointmentForm('','')}],['novo lancamento receita despesa','Novo lançamento financeiro',()=>transactionForm()],['conta de agua luz internet aluguel conta fixa','Cadastrar conta (água, luz, aluguel…)',()=>Alerts.billForm('')],['novo orcamento proposta','Novo orçamento',()=>Quotes.create('')],['importar planilha pdf ficha avaliação excel csv migrar dados','Importar planilha ou PDF',()=>EvoImport.start()],['backup copia seguranca','Fazer backup',()=>Protection.open()]].forEach(([h,t,go])=>L.push({g:'act',hay:h,rank:2,title:t,sub:'Ação rápida',go}));
  return L;
 }
 function shortcuts(){
  const open=state.transactions.filter(t=>t.status==='Pendente'),late=open.filter(t=>t.due<T);
  return [
   {g:'go',title:'Pagamentos em aberto',sub:`${open.length} lançamento(s)`,go:()=>show('pagamento em aberto',true)},
   {g:'go',title:'Vencidos',sub:`${late.length} lançamento(s)`,go:()=>show('vencido',true)},
   {g:'go',title:'Orçamentos',sub:`${(state.quotes||[]).length} no total`,go:()=>show('orcamento',true)},
   {g:'go',title:'Consultas',sub:'Próximas e anteriores',go:()=>show('consulta',true)},
   {g:'act',title:'Cadastrar conta (água, luz…)',sub:'Com repetição mensal',go:()=>Alerts.billForm('')},
   {g:'act',title:'Novo paciente',sub:'Cadastro',go:()=>patientForm()}];
 }
 function query(q){
  const toks=norm(q).split(/\s+/).filter(Boolean);if(!toks.length)return shortcuts();
  const hit=all().filter(x=>toks.every(t=>x.hay.includes(t)));
  hit.sort((a,b)=>a.rank-b.rank||(a.date||'').localeCompare(b.date||'')||a.title.localeCompare(b.title));
  const out=[],count={};
  for(const x of hit){count[x.g]=(count[x.g]||0)+1;if(count[x.g]<=(x.g==='pay'?8:5)&&out.length<30)out.push(x)}
  const order=Object.keys(GROUPS);out.sort((a,b)=>order.indexOf(a.g)-order.indexOf(b.g));
  out.total=count;return out;
 }
 /* ---------- renderização ---------- */
 function html(list,q){
  items=list;active=list.length?0:-1;if(!list.length)return `<div class="omni-empty">Nada encontrado para “${E(q)}”. Tente: <i>pagamento</i>, <i>orçamento</i>, <i>consulta</i>, nome de paciente ou de alimento.</div>`;
  let g='',h='';list.forEach((x,i)=>{if(x.g!==g){g=x.g;h+=`<div class="omni-group">${I(GROUPS[g][1],14)} ${GROUPS[g][0]}${list.total&&list.total[g]>5?` <small>${list.total[g]} no total</small>`:''}</div>`}
   h+=`<button type="button" class="omni-row ${x.tone?'t-'+x.tone:''}" data-i="${i}" onmousedown="event.preventDefault()" onclick="Omni.pick(${i})"><span class="omni-main"><b>${E(x.title)}</b><small>${E(x.sub||'')}</small></span>${x.side?`<em class="omni-side">${E(x.side)}</em>`:''}</button>`});
  return h;
 }
 function show(q,fromShortcut){
  const input=document.querySelector('.topbar .searchbox input'),ph=document.getElementById('omni-box-m');
  if(fromShortcut){if(input)input.value=q;if(ph){const i=ph.closest('form')?.querySelector('input');if(i)i.value=q}}
  const list=query(q),target=ph||boxFor(input);if(target)target.innerHTML=html(list,q),target.hidden=false;
 }
 function boxFor(input){if(!input)return null;let b=input.parentElement.querySelector('.omni-pop');if(!b){b=document.createElement('div');b.className='omni-pop';b.setAttribute('role','listbox');input.parentElement.append(b)}boxEl=b;return b}
 function hide(){document.querySelectorAll('.omni-pop').forEach(b=>b.hidden=true)}
 function pick(i){const x=items[i];if(!x)return;hide();closeModal();document.querySelectorAll('.topbar .searchbox input').forEach(e=>e.value='');x.go()}
 function mark(n){const rows=[...document.querySelectorAll('.omni-pop:not([hidden]) .omni-row, #omni-box-m .omni-row')];if(!rows.length)return;active=(n+rows.length)%rows.length;rows.forEach((r,i)=>r.classList.toggle('on',i===active));rows[active].scrollIntoView({block:'nearest'})}
 function key(e,input){
  if(e.key==='ArrowDown'){e.preventDefault();mark(active+1)}else if(e.key==='ArrowUp'){e.preventDefault();mark(active-1)}
  else if(e.key==='Escape'){hide();input.blur()}
  else if(e.key==='Enter'){e.preventDefault();if(items.length&&active>=0)pick(active);else globalSearch(input.value)}
 }
 function bind(){
  const input=document.querySelector('.topbar .searchbox input');if(!input||input.dataset.omni)return;input.dataset.omni='1';
  input.placeholder='Buscar paciente, pagamento, orçamento…';input.setAttribute('aria-label','Buscar no sistema');input.setAttribute('autocomplete','off');input.removeAttribute('onkeydown');
  input.addEventListener('input',()=>show(input.value));input.addEventListener('focus',()=>show(input.value));input.addEventListener('keydown',e=>key(e,input));
 }
 document.addEventListener('click',e=>{if(!e.target.closest('.searchbox'))hide()});
 /* celular: janela de busca */
 function mobile(){
  dialog('Buscar',`<form class="ph-search" onsubmit="event.preventDefault()"><input name="term" aria-label="Buscar no sistema" placeholder="Paciente, pagamento, orçamento…" type="search" autocomplete="off" oninput="Omni.show(this.value)"></form><div id="omni-box-m" class="omni-inline"></div>`);
  const i=document.querySelector('.ph-search input');i.addEventListener('keydown',e=>key(e,i));i.focus();show('');
 }
 /* ---------- ficha de um lançamento ---------- */
 function txSheet(id){
  const t=state.transactions.find(x=>x.id===id);if(!t)return;const open=t.status==='Pendente',rec=t.kind==='Receita';
  dialog(t.description,`<div class="tx-sheet"><div class="tx-amount ${rec?(open?'mv-wait':'mv-in'):'mv-out'}">${M(t.amount)}</div><p>${E(who(t)||'Consultório')} · ${t.kind} · ${E(t.category||'')}</p><p>${open?`Vencimento ${D(t.due)} (${when(t.due)})`:`${t.status}${t.paidAt?' em '+D(t.paidAt):''}`}</p></div>`,
   (open?btn(rec?'Receber':'Marcar como paga',`Alerts.${rec?'receive':'pay'}('${id}')`,'check'):'')+(open&&rec&&patient(t.patientId)?btn('Lembrar por WhatsApp',`Billing.waCharge('${id}')`,'send','wa'):'')+(!open&&rec&&t.status==='Pago'?btn('Recibo PDF',`Billing.receiptDoc('${id}')`,'doc','pdf-btn'):'')+btn('Editar',`transactionForm('${id}')`,'edit','secondary'));
 }
 return {show,pick,txSheet,mobile,bind,hide,diff,when};
})();

const Alerts=(()=>{
 const {diff,when}=Omni;let snooze=null,loadedFor='';
 const key=(t,id,d)=>t+':'+id+':'+d;
 async function load(){if(loadedFor===mode)return;snooze=(await N.read('alerts-'+mode))||{};loadedFor=mode;paintBadge()}
 const hidden=k=>snooze&&snooze[k]&&snooze[k]>=T;
 function list(){
  const out=[],name=t=>patient(t.patientId)?.name||'';
  state.transactions.filter(t=>t.status==='Pendente').forEach(t=>{
   const d=diff(t.due),rec=t.kind==='Receita',nm=name(t),k=key('tx',t.id,t.due);if(d>3)return;
   if(rec)out.push({k,sev:d<0?0:d<=1?1:2,tone:d<0?'late':'wait',title:d<0?`Pagamento ${nm?'de '+nm+' ':''}${when(t.due)}`:`Pagamento ${nm?'de '+nm+' ':''}${when(t.due)}. Deseja lembrar?`,sub:`${t.description} · ${M(t.amount)}`,acts:[(nm&&patient(t.patientId)?['Lembrar por WhatsApp',`Billing.waCharge('${t.id}')`,'wa']:null),['Receber',`Alerts.receive('${t.id}')`,'']].filter(Boolean)});
   else out.push({k,sev:d<0?0:d<=1?1:2,tone:'out',title:`${t.description} ${when(t.due)}`,sub:`Conta a pagar · ${M(t.amount)}`,acts:[['Marcar como paga',`Alerts.pay('${t.id}')`,''],['Ver',`Omni.txSheet('${t.id}')`,'secondary']]});
  });
  state.appointments.forEach(a=>{const d=diff(a.date),p=patient(a.patientId);if(!p)return;
   if(d===0&&a.status==='Agendada')out.push({k:key('ap',a.id,a.date),sev:1,tone:'wait',title:`Confirmar consulta de ${p.name} hoje às ${a.time}`,sub:a.type,acts:[['Pedir confirmação',`shareAppointment('${a.id}')`,'wa']]});
   if(d===1&&['Agendada','Confirmada'].includes(a.status))out.push({k:key('ap',a.id,a.date),sev:2,tone:'wait',title:`Consulta de ${p.name} amanhã às ${a.time}. Lembrar?`,sub:a.type,acts:[['Lembrar por WhatsApp',`shareAppointment('${a.id}')`,'wa']]});});
  Billing.needCharge().slice(0,5).forEach(a=>{const p=patient(a.patientId);out.push({k:key('nc',a.id,a.date),sev:1,tone:'wait',title:`Consulta de ${p?p.name:'paciente'} concluída sem cobrança`,sub:'Atendida em '+D(a.date),acts:[['Cobrar',`Billing.charge('${a.id}','${a.patientId}','now')`,'']]})});
  state.tasks.filter(t=>t.status!=='Concluída'&&t.due&&t.due<=T).forEach(t=>out.push({k:key('tk',t.id,t.due),sev:t.due<T?0:1,tone:'late',title:`Tarefa: ${t.title}`,sub:t.due<T?'Prazo vencido '+D(t.due):'Prazo hoje',acts:[['Ver tarefas',"nav('tasks')",'secondary']]}));
  (state.quotes||[]).filter(q=>q.status==='Enviado'&&q.validUntil&&diff(q.validUntil)<=3).forEach(q=>{const nm=patient(q.patientId)?.name||q.prospectName||'';out.push({k:key('qt',q.id,q.validUntil),sev:diff(q.validUntil)<0?0:2,tone:'wait',title:`Orçamento ${q.number}${nm?' de '+nm:''} ${diff(q.validUntil)<0?'expirou':'expira em breve'}`,sub:'Acompanhe a resposta do paciente',acts:[['Abrir',`Quotes.open('${q.id}')`,'secondary'],['WhatsApp',`Quotes.wa('${q.id}')`,'wa']]})});
  return out.filter(x=>!hidden(x.k)).sort((a,b)=>a.sev-b.sev);
 }
 const BILLS=['Conta de água','Conta de luz','Internet','Aluguel','Telefone','Contador','Outra conta'];
 function open(){
  const l=list(),sec=[[0,'Atrasados','late'],[1,'Hoje e amanhã','today'],[2,'Em breve','soon']];
  dialog('Avisos e lembretes',`<div class="alerts">${l.length?sec.map(([s,label,c])=>{const g=l.filter(x=>x.sev===s);return g.length?`<h3 class="al-h ${c}">${label} <small>${g.length}</small></h3>${g.map(x=>`<article class="al-card t-${x.tone}"><div><b>${E(x.title)}</b><small>${E(x.sub)}</small></div><div class="al-acts">${x.acts.map(([t,f,c])=>btn(t,f,c==='wa'?'send':'check',(c||'')+' small')).join('')}${btn('Adiar',`Alerts.later('${x.k}')`,'clock','secondary small')}</div></article>`).join('')}`:''}).join(''):`<div class="al-ok">${I('check',24)}<b>Tudo em dia!</b><small>Nenhum pagamento, conta, consulta ou orçamento precisa de atenção agora.</small></div>`}
   <h3 class="al-h">Cadastrar uma conta a pagar</h3><p class="small">Água, luz, aluguel… com repetição mensal, para o aviso aparecer sozinho.</p><div class="chips">${BILLS.map(b=>`<button type="button" class="chip" onclick="Alerts.billForm('${b}')">${b}</button>`).join('')}</div></div>`,btn('Ver financeiro',"nav('finance')",'wallet','secondary')+btn('Ver tarefas',"nav('tasks')",'task','secondary'),true);
 }
 async function later(k){snooze=snooze||{};snooze[k]=AD(T,1);await N.write('alerts-'+mode,snooze);closeModal();paintBadge();open();toast('Aviso adiado para amanhã')}
 function billForm(name){
  closeModal();
  formDialog('Conta a pagar',field('description','Descrição',name&&name!=='Outra conta'?name:'','text','required')+field('amount','Valor (R$)','','number','required min="0.01" step="0.01"')+field('due','Primeiro vencimento',AD(T,5),'date','required')+selectField('repeat','Repetir',['Não repetir','Todo mês · 6 meses','Todo mês · 12 meses'],'Todo mês · 12 meses')+`<div class="field-note full">Cada mês vira um lançamento pendente de despesa. O sino avisa quando a conta estiver perto de vencer.</div>`,'Alerts.saveBill(this)');
 }
 async function saveBill(f){
  const v=formValues(f),amount=cents(v.amount);if(!v.description||!amount||!v.due)return formError('Informe descrição, valor e vencimento.');
  const n=v.repeat==='Não repetir'?1:v.repeat.includes('12')?12:6;
  for(let i=0;i<n;i++)state.transactions.push({id:U(),description:v.description,kind:'Despesa',patientId:'',category:'Contas',amount,due:addMonths(v.due,i),status:'Pendente',method:'Pix',paidAt:''});
  await persist('Conta cadastrada',v.description);closeModal();render();toast(n>1?`${n} lançamentos criados`:'Conta cadastrada');
 }
 function pay(id){
  const t=state.transactions.find(x=>x.id===id);if(!t)return;closeModal();
  formDialog('Marcar como paga',`<div class="full"><b>${E(t.description)}</b><p class="small">venc. ${D(t.due)} · <b>${M(t.amount)}</b></p></div>`+field('paidAt','Data do pagamento',T,'date',`required max="${T}"`)+selectField('method','Forma de pagamento',['Pix','Dinheiro','Cartão de débito','Cartão de crédito','Transferência','Boleto'],t.method||'Pix'),`Alerts.savePay(this,'${id}')`);
 }
 async function savePay(f,id){const v=formValues(f),t=state.transactions.find(x=>x.id===id);if(!v.paidAt||v.paidAt>T)return formError('Informe uma data de hoje ou anterior.');Object.assign(t,{status:'Pago',paidAt:v.paidAt,method:v.method});await persist('Pagamento registrado',t.description);closeModal();render();toast('Pagamento registrado')}
 const receive=id=>{closeModal();Billing.receive(id)};
 function paintBadge(){const b=document.querySelector('.icon-btn[aria-label="Pendências"], .icon-btn[aria-label="Avisos"]');if(!b)return;b.setAttribute('aria-label','Avisos');b.querySelector('.bell-badge')?.remove();if(snooze===null)return;const n=list().length;if(n)b.insertAdjacentHTML('beforeend',`<span class="bell-badge" aria-hidden="true">${n>9?'9+':n}</span>`);b.title=n?`${n} aviso(s)`:'Sem avisos'}
 return {open,later,billForm,saveBill,pay,savePay,receive,list,load,paintBadge};
})();

notifications=function(){Alerts.open()};
Phone.search=Omni.mobile;
(()=>{const prev=render;render=function(){const r=prev.apply(this,arguments);Omni.bind();Alerts.paintBadge();Alerts.load();return r}})();
