'use strict';
/* Catálogo de serviços e planos (Configurações), orçamentos/propostas e recebimento didático. */
const money=v=>M(Math.round(Number(v)||0));
const cents=v=>Math.round(Number(String(v).replace(',','.'))*100)||0;
const reais=v=>has(v)&&v!==0?(v/100).toFixed(2):(v===0?'0.00':'');
const addMonths=(iso,n)=>{const d=new Date(iso+'T12:00:00'),day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n);const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(day,last));return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const splitCents=(total,n)=>Array.from({length:n},(_,i)=>Math.floor(total/n)+(i<total%n?1:0));

/* ============ Catálogo ============ */
const Catalog=(()=>{
 const GROUPS=['Consultas','Avaliações','Planos de acompanhamento','Pacotes combinados','Extras e materiais'];
 const KINDS={servico:'Serviço único',plano:'Plano com sessões',combo:'Pacote combinado'};
 const MODELS=[
  {name:'Consulta inicial',group:'Consultas',kind:'servico',duration:60,price:25000,description:'Anamnese completa, avaliação corporal e definição de metas.',includes:['Anamnese e histórico alimentar','Avaliação corporal','Metas combinadas com o paciente','Orientações iniciais']},
  {name:'Consulta de retorno',group:'Consultas',kind:'servico',duration:40,price:15000,description:'Reavaliação, ajustes no plano e novas orientações.',includes:['Reavaliação de medidas','Ajustes no plano alimentar','Revisão das metas']},
  {name:'Consulta online',group:'Consultas',kind:'servico',duration:50,price:20000,description:'Atendimento por videochamada com o mesmo cuidado do presencial.',includes:['Videochamada','Plano e orientações em PDF']},
  {name:'Consulta de gestante',group:'Consultas',kind:'servico',duration:60,price:26000,description:'Acompanhamento nutricional na gestação.',includes:['Anamnese gestacional','Plano alimentar adaptado','Orientações por trimestre']},
  {name:'Consulta infantil e adolescente',group:'Consultas',kind:'servico',duration:60,price:26000,description:'Avaliação e orientação com participação da família.',includes:['Anamnese com responsável','Avaliação do crescimento','Orientações para a família']},
  {name:'Avaliação com bioimpedância',group:'Avaliações',kind:'servico',duration:30,price:12000,description:'Composição corporal com laudo comparativo.',includes:['Bioimpedância','Relatório de evolução corporal']},
  {name:'Avaliação com dobras cutâneas',group:'Avaliações',kind:'servico',duration:30,price:10000,description:'Protocolo de dobras com percentual de gordura.',includes:['Medidas de dobras','Circunferências','Relatório comparativo']},
  {name:'Análise de exames',group:'Avaliações',kind:'servico',duration:30,price:10000,description:'Leitura nutricional dos exames laboratoriais.',includes:['Análise dos exames','Orientações nutricionais']},
  {name:'Plano mensal de acompanhamento',group:'Planos de acompanhamento',kind:'plano',sessions:2,validity:30,duration:50,price:48000,description:'Consulta e retorno em 30 dias, com ajustes e suporte.',includes:['1 consulta inicial','1 retorno','Plano alimentar personalizado','Ajustes e suporte por mensagem']},
  {name:'Plano trimestral',group:'Planos de acompanhamento',kind:'plano',sessions:4,validity:90,duration:50,price:110000,description:'Acompanhamento por 3 meses com reavaliações.',includes:['1 consulta inicial','3 retornos','Planos ajustados a cada consulta','Metas e acompanhamento contínuo']},
  {name:'Plano semestral',group:'Planos de acompanhamento',kind:'plano',sessions:7,validity:180,duration:50,price:195000,description:'Acompanhamento por 6 meses para mudanças duradouras.',includes:['1 consulta inicial','6 retornos','Reavaliações corporais','Metas e acompanhamento contínuo']},
  {name:'Plano emagrecimento 90 dias',group:'Planos de acompanhamento',kind:'plano',sessions:4,validity:90,duration:50,price:120000,description:'Foco em composição corporal com metas por etapa.',includes:['Avaliações corporais','Plano com substituições','Metas de peso e cintura']},
  {name:'Plano esportivo',group:'Planos de acompanhamento',kind:'plano',sessions:4,validity:90,duration:50,price:135000,description:'Nutrição para treino, competição e recuperação.',includes:['Estratégia pré e pós-treino','Hidratação e suplementação orientada','Reavaliações corporais']},
  {name:'Plano gestante e pós-parto',group:'Planos de acompanhamento',kind:'plano',sessions:6,validity:180,duration:50,price:170000,description:'Do pré-natal ao retorno da rotina.',includes:['Consultas por trimestre','Orientações no pós-parto','Suporte por mensagem']},
  {name:'Cardápio avulso',group:'Extras e materiais',kind:'servico',price:18000,description:'Plano alimentar entregue em PDF, sem consulta.',includes:['Plano alimentar em PDF','Lista de compras']},
  {name:'Lista de compras personalizada',group:'Extras e materiais',kind:'servico',price:6000,description:'Lista organizada a partir do plano.',includes:['Lista de compras em PDF']},
  {name:'Palestra ou workshop',group:'Extras e materiais',kind:'servico',duration:90,price:60000,description:'Ação de educação alimentar para empresas e grupos.',includes:['Conteúdo personalizado','Material de apoio']}
 ];
 let q='',grp='Todos',show='ativos';
 const ensure=()=>{state.catalog=state.catalog||[];state.quotes=state.quotes||[]};
 const find=id=>state.catalog.find(x=>x.id===id);
 function price(it){
  if(it.kind==='combo'&&it.autoPrice!==false){
   const sub=(it.components||[]).reduce((s,c)=>s+(find(c.id)?price(find(c.id))*c.qty:0),0);
   return Math.round(sub*(1-(Number(it.discount)||0)/100));
  }
  return Number(it.price)||0;
 }
 const listPrice=it=>(it.components||[]).reduce((s,c)=>s+(find(c.id)?price(find(c.id))*c.qty:0),0);
 function visible(){
  const t=q.trim().toLowerCase();
  return state.catalog.filter(i=>(show==='todos'||(show==='ativos'?i.active!==false:i.active===false))&&(grp==='Todos'||i.group===grp)&&(!t||i.name.toLowerCase().includes(t)||(i.description||'').toLowerCase().includes(t))).sort((a,b)=>(b.featured?1:0)-(a.featured?1:0)||GROUPS.indexOf(a.group)-GROUPS.indexOf(b.group)||a.name.localeCompare(b.name,'pt-BR'));
 }
 function card(it){
  const inactive=it.active===false,p=price(it);
  const comps=(it.components||[]).map(c=>({it:find(c.id),qty:c.qty})).filter(c=>c.it);
  const extra=it.kind==='combo'?`<ul class="cat-inc">${comps.map(c=>`<li>${c.qty}× ${E(c.it.name)}</li>`).join('')}</ul>${Number(it.discount)>0?`<p class="cat-save">Economia de ${money(listPrice(it)-p)} (${B(it.discount,0)}% de desconto)</p>`:''}`:`<ul class="cat-inc">${(it.includes||[]).map(x=>`<li>${E(x)}</li>`).join('')}</ul>`;
  return `<article class="card cat-card ${inactive?'inactive':''} ${it.featured?'featured':''}"><div class="row between wrap"><span class="pill ${it.kind==='combo'?'amber':it.kind==='plano'?'blue':'green'}">${KINDS[it.kind]||'Serviço'}</span>${it.featured?'<span class="pill amber">Destaque</span>':''}${inactive?'<span class="pill">Inativo</span>':''}</div>
  <h3>${E(it.name)}</h3><p class="cat-group">${E(it.group||'')}${it.duration?` · ${it.duration} min`:''}${it.sessions?` · ${it.sessions} sessões`:''}${it.validity?` · validade ${it.validity} dias`:''}</p>
  ${it.description?`<p class="small">${E(it.description)}</p>`:''}${extra}
  <div class="cat-price"><b>${money(p)}</b>${it.sessions>1?`<small>${money(p/it.sessions)} por sessão</small>`:''}</div>
  <div class="row wrap cat-actions">${btn('Orçamento',`Quotes.create('','${it.id}')`,'doc','small')}${btn('Editar',`Catalog.form('${it.id}')`,'edit','secondary small')}${btn('Duplicar',`Catalog.duplicate('${it.id}')`,'copy','secondary small')}${btn(inactive?'Ativar':'Desativar',`Catalog.toggle('${it.id}')`,'eye','secondary small')}</div></article>`;
 }
 function results(){const l=visible();return `<p class="lib-count" role="status"><b>${l.length}</b> ${l.length===1?'item':'itens'}</p><div class="cat-grid">${l.map(card).join('')}</div>${!l.length?empty(state.catalog.length?'Nada neste filtro':'Seu catálogo está vazio','Comece com os modelos prontos e ajuste valores e descrições ao seu atendimento.',state.catalog.length?'':"Catalog.models()",'Começar com modelos prontos','folder'):''}`}
 const paint=()=>{const el=document.getElementById('cat-results');if(el)el.innerHTML=results()};
 function screen(){
  ensure();
  const used=GROUPS.filter(g=>state.catalog.some(i=>i.group===g));
  return `<section class="card card-pad cat-intro"><div class="row between wrap"><div><h2>Catálogo de serviços e planos</h2><p class="section-subtitle">Cadastre uma vez o que você oferece. Depois é só usar nos orçamentos, apresentar seu portfólio ao paciente e lançar pacotes combinados.</p></div><div class="row wrap">${btn('Novo item',"Catalog.form()",'plus')}${btn('Pacote combinado',"Catalog.form('','combo')",'plate','secondary')}${btn('Modelos prontos',"Catalog.models()",'folder','secondary')}${btn('Apresentar portfólio',"Catalog.portfolio()",'doc','secondary')}</div></div></section>
  ${state.catalog.length?`<section class="card card-pad lib-filters" style="margin-top:18px"><div class="searchbox lib-search">${I('search',18)}<input aria-label="Buscar no catálogo" placeholder="Buscar no catálogo…" value="${E(q)}" oninput="Catalog.set('q',this.value)"></div><div class="chips lib-chips" role="group" aria-label="Grupos">${['Todos',...used].map(g=>`<button type="button" class="${g===grp?'on':''}" aria-pressed="${g===grp}" data-g="${E(g)}" onclick="Catalog.set('grp',this.dataset.g)">${E(g)}</button>`).join('')}</div><div class="lib-selects"><label>Mostrar<select onchange="Catalog.set('show',this.value)">${[['ativos','Ativos'],['inativos','Inativos'],['todos','Todos']].map(o=>`<option value="${o[0]}" ${o[0]===show?'selected':''}>${o[1]}</option>`).join('')}</select></label></div></section>`:''}
  <div id="cat-results" style="margin-top:18px">${results()}</div><div class="notice" style="margin-top:20px">Os valores dos modelos são exemplos. Ajuste preços, durações e descrições à sua realidade e às normas do seu conselho profissional sobre divulgação de serviços.</div>`;
 }
 function set(k,v){if(k==='q')q=v;else if(k==='grp')grp=v;else show=v;if(k==='q'||k==='show')paint();else render()}
 function form(id='',kind=''){
  ensure();const it=find(id)||{},k=it.kind||kind||'servico';
  const simple=state.catalog.filter(x=>x.kind!=='combo'&&x.id!==id&&x.active!==false);
  const comp=k==='combo'?(simple.length?`<div class="full cat-comps"><b>Itens do pacote</b><p class="small">Informe a quantidade de cada item (0 = fora do pacote).</p>${simple.map(s=>`<label class="cat-comp"><span>${E(s.name)} <small>${money(price(s))}</small></span><input type="number" name="comp_${s.id}" min="0" max="50" step="1" value="${(it.components||[]).find(c=>c.id===s.id)?.qty||0}" aria-label="Quantidade de ${E(s.name)}"></label>`).join('')}</div>${field('discount','Desconto do pacote (%)',it.discount??10,'number','min="0" max="90" step="1"')}<label class="check-item full"><input type="checkbox" name="autoPrice" ${it.autoPrice===false?'':'checked'}><div><b>Calcular o valor automaticamente</b><small>Soma dos itens menos o desconto. Desmarque para informar o valor manualmente.</small></div></label>`:'<div class="notice full">Cadastre antes os serviços que farão parte do pacote ou use os modelos prontos.</div>'):'';
  formDialog(id?'Editar item do catálogo':k==='combo'?'Novo pacote combinado':'Novo item do catálogo',
   field('name','Nome do serviço ou plano',it.name||'','text','required maxlength="90"')+selectField('group','Grupo',GROUPS,it.group||(k==='combo'?'Pacotes combinados':k==='plano'?'Planos de acompanhamento':'Consultas'))+
   `<input type="hidden" name="kind" value="${k}">`+
   field('price','Valor (R$)',reais(price(it)||it.price||''),'number','min="0" max="1000000" step="0.01"'+(k==='combo'?'':' required'))+
   (k==='combo'?'':field('duration','Duração (min)',it.duration||'','number','min="0" max="600" step="5"'))+
   (k==='plano'?field('sessions','Número de sessões',it.sessions||4,'number','min="1" max="60" step="1"')+field('validity','Validade (dias)',it.validity||90,'number','min="1" max="720" step="1"'):'')+
   `<div class="full">${area('description','Descrição para o paciente',it.description||'')}</div>`+
   (k==='combo'?'':area('includes','O que está incluído (um item por linha)',(it.includes||[]).join('\n')))+comp+
   `<label class="check-item full"><input type="checkbox" name="featured" ${it.featured?'checked':''}><div><b>Destacar no portfólio</b><small>Aparece primeiro na lista.</small></div></label>`,
   `Catalog.save(this,'${id}')`,true,id?btn('Excluir',`Catalog.remove('${id}')`,'trash','secondary danger-text'):'');
 }
 async function save(f,id){
  const raw=formValues(f),form=new FormData(f);
  const it={name:raw.name.trim(),group:raw.group,kind:raw.kind,description:raw.description||'',featured:form.has('featured'),active:true};
  if(it.kind!=='combo')it.includes=String(raw.includes||'').split('\n').map(x=>x.trim()).filter(Boolean);
  it.price=cents(raw.price);if(has(raw.duration)&&raw.duration!=='')it.duration=Number(raw.duration);
  if(it.kind==='plano'){it.sessions=Number(raw.sessions)||1;it.validity=Number(raw.validity)||0}
  if(it.kind==='combo'){
   it.components=[...form.keys()].filter(k=>k.startsWith('comp_')).map(k=>({id:k.slice(5),qty:Number(form.get(k))||0})).filter(c=>c.qty>0);
   if(!it.components.length)return formError('Escolha ao menos um item para o pacote.');
   it.discount=Number(raw.discount)||0;it.autoPrice=form.has('autoPrice');
   if(!it.autoPrice&&!it.price)return formError('Informe o valor do pacote.');
  }else if(!it.price&&it.price!==0)return formError('Informe o valor.');
  if(state.catalog.some(x=>x.id!==id&&x.name.toLowerCase()===it.name.toLowerCase()))return formError('Já existe um item com este nome.');
  const old=find(id);if(old)Object.assign(old,it,{active:old.active!==false});else state.catalog.push({...it,id:U(),createdAt:T});
  await persist('Item do catálogo salvo',it.name);closeModal();render();toast('Item salvo no catálogo');
 }
 async function duplicate(id){const it=find(id);if(!it)return;state.catalog.push({...structuredClone(it),id:U(),name:it.name+' (cópia)',featured:false});await persist('Item do catálogo duplicado',it.name);render();toast('Item duplicado')}
 async function toggle(id){const it=find(id);it.active=it.active===false;await persist(it.active?'Item ativado':'Item desativado',it.name);render()}
 function remove(id){const it=find(id);if(!it)return;const inCombo=state.catalog.filter(c=>(c.components||[]).some(x=>x.id===id));dialog('Excluir item',`<p>Excluir <b>${E(it.name)}</b> do catálogo? Orçamentos já criados mantêm seus valores.</p>${inCombo.length?`<div class="notice amber">Este item faz parte de: ${inCombo.map(c=>E(c.name)).join(', ')}. Ele será retirado desses pacotes.</div>`:''}`,btn('Cancelar','closeModal()','','secondary')+btn('Excluir item',`Catalog.doRemove('${id}')`,'trash','danger'))}
 async function doRemove(id){const it=find(id);state.catalog=state.catalog.filter(x=>x.id!==id);state.catalog.forEach(c=>{if(c.components)c.components=c.components.filter(x=>x.id!==id)});await persist('Item do catálogo excluído',it?.name||'');closeModal();render();toast('Item excluído')}
 function models(){
  ensure();const have=new Set(state.catalog.map(i=>i.name.toLowerCase()));
  dialog('Modelos prontos',`<p class="small">Marque os modelos que deseja adicionar. Os valores são exemplos: ajuste depois em Editar.</p><form id="active-form" onsubmit="event.preventDefault();Catalog.addModels(this)">${GROUPS.map(g=>{const m=MODELS.filter(x=>x.group===g);return m.length?`<h3 class="cat-mh">${g}</h3>${m.map((x,i)=>`<label class="check-item"><input type="checkbox" name="m_${MODELS.indexOf(x)}" ${have.has(x.name.toLowerCase())?'disabled':'checked'}><div><b>${E(x.name)}</b><small>${money(x.price)}${x.sessions?` · ${x.sessions} sessões`:''}${have.has(x.name.toLowerCase())?' · já no catálogo':''}</small></div></label>`).join('')}`:''}).join('')}<div id="form-error" class="form-error" role="alert"></div></form>`,btn('Cancelar','closeModal()','','secondary')+`<button type="submit" form="active-form" class="btn">${I('check',17)}Adicionar selecionados</button>`,true);
 }
 async function addModels(f){
  const fd=new FormData(f);let n=0;
  for(const k of fd.keys()){const m=MODELS[Number(k.slice(2))];if(m&&!state.catalog.some(i=>i.name.toLowerCase()===m.name.toLowerCase())){state.catalog.push({...structuredClone(m),id:U(),active:true,featured:false,createdAt:T});n++}}
  if(!n)return formError('Selecione ao menos um modelo.');
  await persist('Modelos adicionados ao catálogo',String(n));closeModal();render();toast(n+(n===1?' item adicionado':' itens adicionados'));
 }
 function portfolio(){
  ensure();const list=state.catalog.filter(i=>i.active!==false);
  if(!list.length)return dialog('Catálogo vazio','<p>Adicione itens ao catálogo para montar o portfólio.</p>',btn('Modelos prontos','Catalog.models()','folder'));
  const p=state.profile,secs=[{heading:'Quem cuida de você',text:[p.name||'Nutricionista',p.registration?crn():'',p.clinic,p.phone,p.email].filter(Boolean).join('\n')+'\n\nAtendimento nutricional individualizado, com plano alimentar, metas combinadas e acompanhamento entre as consultas.'}];
  for(const g of GROUPS){
   const items=list.filter(i=>i.group===g).sort((a,b)=>(b.featured?1:0)-(a.featured?1:0)||a.name.localeCompare(b.name,'pt-BR'));if(!items.length)continue;
   secs.push({heading:g,table:{headers:['Serviço ou plano','O que inclui','Duração / sessões','Valor'],rows:items.map(i=>{const inc=i.kind==='combo'?(i.components||[]).map(c=>`${c.qty}× ${find(c.id)?.name||'item'}`).join('\n')+(Number(i.discount)>0?`\nEconomia de ${money(listPrice(i)-price(i))}`:''):[i.description,...(i.includes||[]).map(x=>'• '+x)].filter(Boolean).join('\n');return [i.name+(i.featured?' ★':''),inc,[i.duration?i.duration+' min':'',i.sessions?i.sessions+' sessões':'',i.validity?'validade '+i.validity+' dias':''].filter(Boolean).join(' · ')||'—',money(price(i))]})}});
  }
  secs.push({heading:'Condições',text:`Valores válidos até ${D(AD(T,30))}. Formas de pagamento e parcelamento a combinar. Este material apresenta serviços e não substitui a avaliação nutricional individual.`});
  documentDraft={id:U(),kind:'report',patientId:'',title:'Portfólio de serviços e planos',type:'Portfólio',date:T,createdAt:new Date().toISOString(),profile:structuredClone(state.profile),demo:mode==='demo',sections:secs};
  view='document';render();
 }
 function open(){configTab=5;nav('settings','guide')}
 return {GROUPS,screen,set,form,save,duplicate,toggle,remove,doRemove,models,addModels,portfolio,open,price,listPrice,find,ensure,card,_models:MODELS};
})();

/* ============ Orçamentos ============ */
let quoteId='';
const Quotes=(()=>{
 const STATUS=['Rascunho','Enviado','Aprovado','Recusado'];
 let filter='Todos';
 const get=id=>state.quotes.find(q=>q.id===id);
 const expired=q=>['Rascunho','Enviado'].includes(q.status)&&q.validUntil&&q.validUntil<T;
 const label=q=>expired(q)?'Expirado':q.status;
 const sub=q=>(q.items||[]).reduce((s,i)=>s+Math.round((Number(i.qty)||0)*(Number(i.price)||0)),0);
 const dsc=q=>q.discountType==='%'?Math.round(sub(q)*Math.min(100,Number(q.discount)||0)/100):Math.min(sub(q),Math.round((Number(q.discount)||0)*100));
 const tot=q=>Math.max(0,sub(q)-dsc(q));
 const who=q=>patient(q.patientId)?.name||q.prospectName||'Sem nome';
 const nextNumber=()=>'ORC-'+String(Math.max(0,...state.quotes.map(q=>Number(String(q.number).replace(/\D/g,''))||0))+1).padStart(4,'0');
 const tone=s=>({Aprovado:'green',Recusado:'red',Expirado:'red',Enviado:'blue',Rascunho:'amber'})[s]||'blue';
 function page(){
  Catalog.ensure();
  const list=state.quotes.filter(q=>filter==='Todos'||label(q)===filter).sort((a,b)=>b.date.localeCompare(a.date)||b.number.localeCompare(a.number));
  const open=state.quotes.filter(q=>['Rascunho','Enviado'].includes(q.status)&&!expired(q)),appr=state.quotes.filter(q=>q.status==='Aprovado'),dec=state.quotes.filter(q=>['Aprovado','Recusado'].includes(q.status));
  return head('Orçamentos e propostas.','Monte propostas com itens do catálogo, envie ao paciente e transforme as aprovadas em cobranças e consultas.',btn('Novo orçamento',"Quotes.create()",'plus'))+Billing.tabs('quotes')+
  `<div class="grid stats">${stat('Em aberto',money(open.reduce((s,q)=>s+tot(q),0)),open.length+' orçamento(s) aguardando resposta','doc')}${stat('Aprovados',money(appr.reduce((s,q)=>s+tot(q),0)),appr.length+' orçamento(s) aprovados','check')}${stat('Taxa de aprovação',dec.length?Math.round(appr.length/dec.length*100)+'%':'—','Aprovados entre os respondidos','chart')}${stat('Catálogo',state.catalog.filter(i=>i.active!==false).length,'Itens ativos para orçar','folder')}</div>
  <div class="periods" role="group" aria-label="Filtrar orçamentos">${['Todos','Rascunho','Enviado','Aprovado','Recusado','Expirado'].map(s=>`<button aria-pressed="${filter===s}" onclick="Quotes.setFilter('${s}')">${s}</button>`).join('')}</div>
  <section class="card">${list.length?`<div class="table-wrap"><table><thead><tr><th>Orçamento</th><th>Para</th><th>Data</th><th>Validade</th><th>Valor</th><th>Situação</th><th><span class="sr-only">Ações</span></th></tr></thead><tbody>${list.map(q=>`<tr><td><b>${E(q.number)}</b><small style="display:block">${(q.items||[]).length} item(ns)</small></td><td>${E(who(q))}</td><td>${D(q.date)}</td><td>${q.validUntil?D(q.validUntil):'—'}</td><td class="money">${money(tot(q))}</td><td><span class="pill ${tone(label(q))}">${label(q)}</span></td><td>${btn('Abrir',`Quotes.open('${q.id}')`,'eye','secondary small')}</td></tr>`).join('')}</tbody></table></div>`:empty('Nenhum orçamento','Crie propostas para consultas, planos e pacotes. Você pode partir de um item do catálogo.',"Quotes.create()",'Novo orçamento','doc')}</section>
  <div class="notice" style="margin-top:20px">Fluxo: <b>Rascunho</b> → <b>Enviado</b> → <b>Aprovado</b>. Ao aprovar, o sistema cria a cobrança (à vista, entrada ou parcelas) e, se quiser, agenda a primeira consulta.</div>`;
 }
 function create(pid='',catId=''){
  Catalog.ensure();
  const q={id:U(),number:nextNumber(),patientId:pid&&patient(pid)?pid:'',prospectName:'',prospectContact:'',date:T,validUntil:AD(T,15),items:[],discount:0,discountType:'%',method:'Pix',installments:1,notes:'',status:'Rascunho',createdAt:new Date().toISOString()};
  const it=catId&&Catalog.find(catId);if(it)q.items.push(lineFrom(it));
  state.quotes.push(q);quoteId=q.id;view='quote';persist('Orçamento criado',q.number).then(()=>{closeModal();render();window.scrollTo(0,0)});
 }
 const lineFrom=it=>({name:it.name,desc:it.kind==='combo'?(it.components||[]).map(c=>`${c.qty}× ${Catalog.find(c.id)?.name||''}`).join(', '):(it.description||''),qty:1,price:Catalog.price(it),catalogId:it.id,group:it.group});
 function open(id){quoteId=id;view='quote';render();window.scrollTo(0,0)}
 const editable=q=>['Rascunho','Enviado'].includes(q.status);
 function editor(){
  const q=get(quoteId);if(!q){view='quotes';return page()}
  const ed=editable(q),dis=ed?'':'disabled',st=label(q);
  const catOpts=state.catalog.filter(i=>i.active!==false).map(i=>`<option value="${i.id}">${E(i.name)} · ${money(Catalog.price(i))}</option>`).join('');
  return head('Orçamento '+q.number,'Monte a proposta, confira os valores e gere o PDF para o paciente.',btn('Orçamentos',"nav('quotes')",'arrow','secondary'))+
  `<div class="two-col quote-layout"><div class="stack">
  <section class="card card-pad"><div class="row between wrap"><h2>${E(q.number)}</h2><span class="pill ${tone(st)}">${st}</span></div>${!ed?`<div class="notice" style="margin:14px 0">Este orçamento está ${q.status==='Aprovado'?'aprovado':'fechado'}. ${btn('Reabrir como rascunho',`Quotes.reopen('${q.id}')`,'edit','secondary small')}</div>`:''}
  <div class="form-grid" style="margin-top:18px"><label>Paciente<select ${dis} onchange="Quotes.set('patientId',this.value,true)"><option value="">Ainda não é paciente</option>${state.patients.map(p=>`<option value="${p.id}" ${p.id===q.patientId?'selected':''}>${E(p.name)}</option>`).join('')}</select></label>
  ${q.patientId?'':`<label>Nome da pessoa<input ${dis} value="${E(q.prospectName)}" maxlength="120" onchange="Quotes.set('prospectName',this.value)"></label><label>Contato (telefone ou e-mail)<input ${dis} value="${E(q.prospectContact)}" maxlength="120" onchange="Quotes.set('prospectContact',this.value)"></label>`}
  <label>Data<input type="date" ${dis} value="${q.date}" onchange="Quotes.set('date',this.value)"></label><label>Válido até<input type="date" ${dis} value="${q.validUntil||''}" onchange="Quotes.set('validUntil',this.value)"></label></div></section>
  <section class="card card-pad"><div class="row between wrap"><h2>Itens do orçamento</h2></div>
  <div class="table-wrap"><table class="quote-items"><thead><tr><th>Item</th><th>Qtd</th><th>Valor unit. (R$)</th><th>Subtotal</th><th><span class="sr-only">Remover</span></th></tr></thead><tbody id="quote-rows">${rows(q,ed)}</tbody></table></div>
  ${ed?`<div class="quote-add"><select id="quote-cat" aria-label="Item do catálogo"><option value="">Escolha do catálogo…</option>${catOpts}</select>${btn('Adicionar do catálogo',"Quotes.addCatalog()",'plus','secondary small')}${btn('Linha avulsa',"Quotes.addCustom()",'edit','secondary small')}</div>${state.catalog.length?'':'<p class="small">Seu catálogo está vazio. '+btn('Modelos prontos','Catalog.open()','folder','secondary small')+'</p>'}`:''}</section>
  <section class="card card-pad"><h2>Pagamento e observações</h2><div class="form-grid" style="margin-top:16px"><label>Forma de pagamento proposta<select ${dis} onchange="Quotes.set('method',this.value)">${['Pix','Dinheiro','Cartão de débito','Cartão de crédito','Transferência','Boleto'].map(m=>`<option ${m===q.method?'selected':''}>${m}</option>`).join('')}</select></label><label>Parcelas<input type="number" min="1" max="24" ${dis} value="${q.installments}" onchange="Quotes.set('installments',Math.max(1,Math.min(24,Number(this.value)||1)),true)"></label>
  <label class="full">Observações e condições<textarea ${dis} maxlength="1500" onchange="Quotes.set('notes',this.value)" placeholder="Ex.: Pagamento da primeira parcela na primeira consulta. Remarcações com 24 h de antecedência.">${E(q.notes)}</textarea></label></div></section></div>
  <aside class="stack doc-actions"><section class="card card-pad" id="quote-totals">${totals(q,ed)}</section>
  <section class="card card-pad"><span class="feature-tag">PRÓXIMOS PASSOS</span><div class="stack" style="gap:12px;margin-top:14px">${btn('Gerar proposta em PDF',`Quotes.document('${q.id}')`,'download')}${btn('Enviar por WhatsApp',`Quotes.wa('${q.id}')`,'send')}${q.status==='Rascunho'?btn('Marcar como enviado',`Quotes.status('${q.id}','Enviado')`,'send','secondary'):''}${ed?btn('Aprovar e lançar cobrança',`Quotes.approveDialog('${q.id}')`,'check'):''}${ed?btn('Registrar recusa',`Quotes.status('${q.id}','Recusado')`,'close','secondary'):''}${btn('Duplicar orçamento',`Quotes.duplicate('${q.id}')`,'copy','secondary')}${btn('Excluir',`Quotes.remove('${q.id}')`,'trash','secondary danger-text')}</div></section>
  ${q.status==='Aprovado'?linked(q):''}<div class="notice">Gerar o PDF não envia a proposta. Envie o arquivo ao paciente pelo canal que preferir e marque como enviado.</div></aside></div>`;
 }
 function rows(q,ed){
  return (q.items||[]).map((i,n)=>`<tr><td><input aria-label="Descrição do item" ${ed?'':'disabled'} value="${E(i.name)}" maxlength="120" onchange="Quotes.item(${n},'name',this.value)">${i.desc?`<small style="display:block">${E(i.desc)}</small>`:''}</td><td><input aria-label="Quantidade" type="number" min="1" max="99" step="1" ${ed?'':'disabled'} value="${i.qty}" onchange="Quotes.item(${n},'qty',this.value)" style="width:64px"></td><td><input aria-label="Valor unitário" type="number" min="0" step="0.01" ${ed?'':'disabled'} value="${(i.price/100).toFixed(2)}" onchange="Quotes.item(${n},'price',this.value)" style="width:110px"></td><td class="money" id="line-${n}">${money(i.qty*i.price)}</td><td>${ed?`<button type="button" class="icon-btn" aria-label="Remover item" onclick="Quotes.removeItem(${n})">${I('trash',17)}</button>`:''}</td></tr>`).join('')||`<tr><td colspan="5" class="small">Nenhum item. Adicione do catálogo ou crie uma linha avulsa.</td></tr>`;
 }
 function totals(q,ed){
  const t=tot(q),n=Math.max(1,Number(q.installments)||1);
  return `<h2>Resumo</h2><dl class="quote-sum"><div><dt>Subtotal</dt><dd>${money(sub(q))}</dd></div><div><dt>Desconto</dt><dd>− ${money(dsc(q))}</dd></div><div class="total"><dt>Total</dt><dd>${money(t)}</dd></div>${n>1?`<div><dt>${n}× de</dt><dd>${money(Math.ceil(t/n))}</dd></div>`:''}</dl>
  <div class="form-grid" style="margin-top:12px"><label>Desconto<input type="number" min="0" step="0.01" ${ed?'':'disabled'} value="${q.discount||0}" onchange="Quotes.set('discount',Math.max(0,Number(this.value)||0),true)"></label><label>Tipo<select ${ed?'':'disabled'} onchange="Quotes.set('discountType',this.value,true)"><option value="%" ${q.discountType==='%'?'selected':''}>Porcentagem (%)</option><option value="R$" ${q.discountType==='R$'?'selected':''}>Valor (R$)</option></select></label></div>`;
 }
 const paintTotals=()=>{const q=get(quoteId),el=document.getElementById('quote-totals');if(q&&el)el.innerHTML=totals(q,editable(q))};
 function linked(q){
  const tx=state.transactions.filter(t=>t.quoteId===q.id);
  return `<section class="card card-pad"><h3>Cobrança gerada</h3>${tx.length?tx.map(t=>`<div class="row between" style="padding:6px 0"><span class="small">${E(t.description)}<br>Vence ${D(t.due)}</span><span>${money(t.amount)} ${pill(t.status)}</span></div>`).join(''):'<p class="small">Nenhum lançamento vinculado (podem ter sido excluídos).</p>'}${btn('Ver no financeiro',"nav('finance')",'wallet','secondary small')}</section>`;
 }
 async function set(k,v,rerender=false){const q=get(quoteId);if(!q||!editable(q))return;q[k]=v;await persist();if(rerender)render();else paintTotals()}
 async function item(n,k,v){const q=get(quoteId),i=q.items[n];if(!i||!editable(q))return;if(k==='qty')i.qty=Math.max(1,Math.min(99,Math.round(Number(v))||1));else if(k==='price')i.price=cents(v);else i.name=String(v).slice(0,120)||i.name;await persist();const el=document.getElementById('line-'+n);if(el)el.textContent=money(i.qty*i.price);paintTotals()}
 async function addCatalog(){const q=get(quoteId),id=document.getElementById('quote-cat')?.value;if(!id)return toast('Escolha um item do catálogo.');const it=Catalog.find(id);q.items.push(lineFrom(it));await persist();render()}
 async function addCustom(){const q=get(quoteId);q.items.push({name:'Novo item',desc:'',qty:1,price:0});await persist();render()}
 async function removeItem(n){const q=get(quoteId);q.items.splice(n,1);await persist();render()}
 async function status(id,s){const q=get(id);if(s==='Recusado')return formDialog('Registrar recusa',area('reason','Motivo (opcional)',q.reason||''),`Quotes.reject(this,'${id}')`);q.status=s;if(s==='Enviado')q.sentAt=T;await persist('Orçamento '+s.toLowerCase(),q.number);render();toast('Orçamento '+s.toLowerCase())}
 async function reject(f,id){const q=get(id),v=formValues(f);q.status='Recusado';q.reason=v.reason||'';await persist('Orçamento recusado',q.number);closeModal();render();toast('Recusa registrada')}
 async function reopen(id){const q=get(id);q.status='Rascunho';await persist('Orçamento reaberto',q.number);render()}
 async function duplicate(id){const q=get(id),c=structuredClone(q);Object.assign(c,{id:U(),number:nextNumber(),status:'Rascunho',date:T,validUntil:AD(T,15),createdAt:new Date().toISOString()});delete c.approvedAt;delete c.sentAt;delete c.reason;state.quotes.push(c);quoteId=c.id;await persist('Orçamento duplicado',c.number);render();toast('Orçamento duplicado')}
 function remove(id){const q=get(id);const tx=state.transactions.filter(t=>t.quoteId===id).length;dialog('Excluir orçamento',`<p>Excluir <b>${E(q.number)}</b>? Não há como desfazer.</p>${tx?`<div class="notice amber">As cobranças já geradas (${tx}) continuam no financeiro.</div>`:''}`,btn('Cancelar','closeModal()','','secondary')+btn('Excluir orçamento',`Quotes.doRemove('${id}')`,'trash','danger'))}
 async function doRemove(id){const q=get(id);state.quotes=state.quotes.filter(x=>x.id!==id);await persist('Orçamento excluído',q?.number||'');closeModal();nav('quotes');toast('Orçamento excluído')}
 function approveDialog(id){
  const q=get(id);if(!q.items.length)return toast('Adicione ao menos um item antes de aprovar.');
  const t=tot(q);if(t<=0)return toast('O total do orçamento precisa ser maior que zero.');
  const first=q.items.find(i=>i.catalogId&&Catalog.find(i.catalogId)?.kind!=='combo'&&(Catalog.find(i.catalogId)?.duration||0)>0);
  formDialog('Aprovar e lançar cobrança',
   `<div class="full"><b>${E(q.number)} · ${E(who(q))}</b><p class="small">Total ${money(t)}. Escolha como será o recebimento. Os lançamentos ficam pendentes até você dar baixa.</p></div>`+
   (q.patientId?'':`<label class="check-item full"><input type="checkbox" name="createPatient" ${q.prospectName?'checked':''}><div><b>Cadastrar ${E(q.prospectName||'a pessoa')} como paciente</b><small>Cria um cadastro simples com o nome e o contato do orçamento. Complete depois na ficha.</small></div></label>`)+
   field('entry','Entrada (R$) — opcional',0,'number','min="0" step="0.01"')+
   `<label class="check-item"><input type="checkbox" name="entryPaid"><div><b>Entrada já recebida</b><small>Marca a entrada como paga hoje.</small></div></label>`+
   field('installments','Parcelas do restante',q.installments||1,'number','required min="1" max="24" step="1"')+
   field('firstDue','Vencimento da primeira parcela',AD(T,7),'date','required')+
   selectField('method','Forma de pagamento',['Pix','Dinheiro','Cartão de débito','Cartão de crédito','Transferência','Boleto'],q.method||'Pix')+
   `<label class="check-item full"><input type="checkbox" name="schedule" ${first?'checked':''}><div><b>Agendar a primeira consulta</b><small>Cria o horário na agenda para o paciente.</small></div></label>`+
   field('apptDate','Dia da consulta',AD(T,3),'date')+field('apptTime','Horário','09:00','time')+field('apptDuration','Duração (min)',first?Catalog.find(first.catalogId).duration:50,'number','min="10" max="240"')+selectField('apptType','Atendimento',['Consulta inicial','Retorno','Avaliação','Teleconsulta'],'Consulta inicial'),
   `Quotes.approve(this,'${id}')`,true);
 }
 async function approve(f,id){
  const q=get(id),v=formValues(f),fd=new FormData(f),t=tot(q);
  const entry=cents(v.entry),n=Math.max(1,Number(v.installments)||1);
  if(entry>t)return formError('A entrada não pode ser maior que o total.');
  const rest=t-entry;if(rest>0&&rest<n)return formError('O valor restante é insuficiente para o número de parcelas.');
  let pid=q.patientId;
  if(!pid){
   if(!fd.has('createPatient'))return formError('Escolha um paciente no orçamento ou marque a opção de cadastrar a pessoa.');
   if(!q.prospectName.trim())return formError('Informe o nome da pessoa no orçamento antes de aprovar.');
   const p={id:U(),name:q.prospectName.trim(),birth:'',sex:'',phone:/@/.test(q.prospectContact)?'':q.prospectContact,email:/@/.test(q.prospectContact)?q.prospectContact:'',goal:'',status:'Ativo',createdAt:new Date().toISOString()};
   state.patients.push(p);pid=p.id;
  }
  let appt=null;
  if(fd.has('schedule')){
   if(!v.apptDate||!v.apptTime)return formError('Informe o dia e o horário da consulta.');
   appt={id:U(),patientId:pid,type:v.apptType,date:v.apptDate,time:v.apptTime,duration:Number(v.apptDuration)||50,status:'Agendada',location:'Consultório',value:0,notes:'Agendada a partir do orçamento '+q.number,quoteId:q.id};
   const c=N.conflict(state,appt);if(c)return formError('Conflito com a consulta das '+c.time+'. Escolha outro horário.');
  }
  const cat=q.items.some(i=>/plano|pacote/i.test(i.group||i.name))?'Planos e pacotes':'Consultas',base='Orçamento '+q.number,made=[];
  const mk=(description,amount,due,paid)=>({id:U(),description,kind:'Receita',patientId:pid,category:cat,amount,due,status:paid?'Pago':'Pendente',paidAt:paid?T:'',method:v.method,quoteId:q.id});
  if(entry>0)made.push(mk(base+' · Entrada',entry,fd.has('entryPaid')?T:v.firstDue,fd.has('entryPaid')));
  if(rest>0)splitCents(rest,n).forEach((amt,i)=>made.push(mk(base+(n>1?` · ${i+1}/${n}`:''),amt,addMonths(v.firstDue,i),false)));
  state.transactions.push(...made);if(appt)state.appointments.push(appt);
  Object.assign(q,{status:'Aprovado',approvedAt:T,patientId:pid});
  await persist('Orçamento aprovado',q.number);closeModal();render();toast(`Aprovado. ${made.length} lançamento(s)${appt?' e 1 consulta agendada':''} criado(s).`);
 }
 function document_(id){
  const q=get(id),p=patient(q.patientId),pr=state.profile,secs=[];
  secs.push({heading:'Proposta de atendimento nutricional',text:[`Orçamento: ${q.number}`,`Para: ${who(q)}`,`Data: ${D(q.date)}`,q.validUntil?`Válido até: ${D(q.validUntil)}`:''].filter(Boolean).join('\n')});
  secs.push({heading:'Serviços propostos',table:{headers:['Item','Qtd','Valor unitário','Subtotal'],rows:q.items.map(i=>[i.name+(i.desc?'\n'+i.desc:''),String(i.qty),money(i.price),money(i.qty*i.price)])}});
  secs.push({heading:'Resumo financeiro',text:[`Subtotal: ${money(sub(q))}`,dsc(q)?`Desconto: ${money(dsc(q))}`:'',`Total: ${money(tot(q))}`,Number(q.installments)>1?`Parcelamento: ${q.installments}× de ${money(Math.ceil(tot(q)/q.installments))}`:'',`Forma de pagamento proposta: ${q.method}`].filter(Boolean).join('\n')});
  if(q.notes?.trim())secs.push({heading:'Condições e observações',text:q.notes.trim()});
  secs.push({heading:'Aceite',text:`Estou de acordo com a proposta acima.\n\nNome: ________________________________   Data: ____ / ____ / ________\n\nAssinatura: ________________________________\n\nEsta proposta apresenta serviços e valores. Não constitui prescrição ou diagnóstico nutricional, que dependem de avaliação individual.`});
  documentDraft={id:U(),kind:'report',patientId:p?p.id:'',patientName:p?.name||q.prospectName,title:'Proposta '+q.number,type:'Orçamento',date:q.date,createdAt:new Date().toISOString(),profile:structuredClone(pr),demo:mode==='demo',sections:secs};
  view='document';render();
 }
 function wa(id){const q=get(id),p=patient(q.patientId),name=(p?.name||q.prospectName||'').split(' ')[0];shareDialog(p||{phone:/@/.test(q.prospectContact||'')?'':q.prospectContact||''},Msg.quote(q,p,name,tot(q),Number(q.installments)||1,q.validUntil,Math.ceil(tot(q)/(Number(q.installments)||1))),true)}
 return {wa,page,editor,create,open,set,item,addCatalog,addCustom,removeItem,status,reject,reopen,duplicate,remove,doRemove,approveDialog,approve,document:document_,setFilter:f=>{filter=f;render()},tot,sub,label,editable};
})();

/* ============ Recebimento didático e cobrança ============ */
const Billing=(()=>{
 const METHODS=['Pix','Dinheiro','Cartão de débito','Cartão de crédito','Transferência','Boleto'];
 function tabs(active){
  const t=[['finance','Visão geral',"nav('finance')"],['receipts','A receber',"nav('receipts')"],['quotes','Orçamentos',"nav('quotes')"],['catalog','Catálogo e pacotes',"Catalog.open()"]];
  return `<nav class="fin-tabs" aria-label="Seções do financeiro">${t.map(x=>`<button type="button" class="${x[0]===active?'on':''}" ${x[0]===active?'aria-current="page"':''} onclick="${x[2]}">${x[1]}</button>`).join('')}</nav>${legend()}`;
 }

 const legend=()=>`<div class="money-legend" role="note" aria-label="Legenda de cores"><span class="lg-in"><i></i> Verde: dinheiro recebido (caixa)</span><span class="lg-wait"><i></i> Amarelo: a receber</span><span class="lg-out"><i></i> Vermelho: saídas e despesas</span></div>`;
 function howItWorks(){
  const steps=[['calendar','1. Atendimento','Você agenda e realiza a consulta na Agenda. Agendar não gera cobrança sozinho.'],['wallet','2. Cobrança','Crie o lançamento de receita: por “Cobrar consulta”, por um orçamento aprovado ou em Novo lançamento. Fica como Pendente.'],['check','3. Recebimento','Quando o dinheiro cair, toque em Receber, informe a data e a forma. A situação vira Pago.'],['chart','4. Conferência','O valor Pago entra em Recebido pela data do pagamento. O que não foi pago continua em A receber.']];
  return `<details class="how-pay" open><summary>${I('help',18)} Como funciona o recebimento de uma consulta?</summary><div class="how-steps">${steps.map(s=>`<div class="how-step"><span>${I(s[0],22)}</span><b>${s[1]}</b><p>${s[2]}</p></div>`).join('')}</div>
  <div class="how-cases"><b>O que você quer fazer agora?</b><div class="how-acts"><button type="button" onclick="Billing.charge()"><strong>Recebi o pagamento</strong><small>Lança a cobrança já como Pago</small></button><button type="button" onclick="Billing.charge('','','later')"><strong>Vou receber depois</strong><small>Lança como Pendente, em “A receber”</small></button><button type="button" onclick="Quotes.create()"><strong>Montar um orçamento</strong><small>Para plano ou pacote de consultas</small></button><button type="button" onclick="nav('receipts')"><strong>Ver o que falta receber</strong><small>Lista de pendentes e vencidos</small></button></div></div>
  <dl class="how-glossary"><div><dt>Pendente</dt><dd>Ainda não recebi. Conta em “A receber”.</dd></div><div><dt>Pago</dt><dd>Já recebi. Conta em “Recebido” no mês do pagamento.</dd></div><div><dt>Vencido</dt><dd>Pendente com a data de vencimento no passado.</dd></div><div><dt>Cancelado</dt><dd>Não entra em nenhum total.</dd></div></dl></details>`;
 }
 const needCharge=()=>state.appointments.filter(a=>a.status==='Concluída'&&Number(a.value)>0&&!state.transactions.some(t=>t.appointmentId===a.id&&t.status!=='Cancelado')).sort((a,b)=>b.date.localeCompare(a.date));
 function toCharge(){
  const l=needCharge();if(!l.length)return '';
  return `<section class="card to-charge"><div class="card-head"><h2>Consultas concluídas para cobrar</h2><small>${l.length} sem cobrança lançada</small></div>${l.slice(0,6).map(a=>`<div class="tc-row"><div><b>${E(patient(a.patientId)?.name||'Paciente')}</b><small>${E(a.type)} · ${D(a.date)} · ${money(a.value)}</small></div>${btn('Cobrar',`Billing.charge('${a.id}')`,'wallet','small')}</div>`).join('')}</section>`;
 }
 function charge(apptId='',pid='',mode='now'){
  if(!state.patients.length)return patientForm();
  const a=state.appointments.find(x=>x.id===apptId),p=a?.patientId||pid||(view==='patient'?patientId:'');
  formDialog('Cobrar consulta',
   (a?`<div class="full"><b>${E(patient(a.patientId)?.name||'')}</b><p class="small">${E(a.type)} em ${D(a.date)} às ${a.time}</p></div><input type="hidden" name="patientId" value="${a.patientId}">`:pField(p))+
   `<input type="hidden" name="appointmentId" value="${apptId}">`+
   field('description','Descrição',a?`${a.type} · ${D(a.date)}`:'Consulta nutricional','text','required')+
   field('amount','Valor (R$)',a&&a.value?(a.value/100).toFixed(2):'','number','required min="0.01" step="0.01"')+
   selectField('when','Situação do pagamento',[['now','Já recebi'],['later','Vai pagar depois']].map(x=>x[1]),mode==='later'?'Vai pagar depois':'Já recebi')+
   field('date','Data (do pagamento ou do vencimento)',T,'date','required')+
   selectField('method','Forma de pagamento',METHODS,'Pix')+
   `<div class="field-note full">“Já recebi” lança como Pago na data informada. “Vai pagar depois” lança como Pendente, com vencimento na data informada, e aparece em A receber.</div>`,
   'Billing.saveCharge(this)');
 }
 async function saveCharge(f){
  const v=formValues(f),paid=v.when==='Já recebi',amount=cents(v.amount);
  if(!v.patientId)return formError('Selecione o paciente.');if(amount<=0)return formError('Informe um valor maior que zero.');
  if(paid&&v.date>T)return formError('A data do pagamento deve ser hoje ou anterior.');
  state.transactions.push({id:U(),description:v.description,kind:'Receita',patientId:v.patientId,category:'Consultas',amount,due:v.date,status:paid?'Pago':'Pendente',paidAt:paid?v.date:'',method:v.method,appointmentId:v.appointmentId||undefined});
  await persist('Consulta cobrada',v.description);closeModal();render();toast(paid?'Recebimento registrado':'Cobrança lançada em A receber');
 }
 function receive(id){
  const t=state.transactions.find(x=>x.id===id);if(!t)return;
  formDialog('Receber',`<div class="full"><b>${E(t.description)}</b><p class="small">${E(patient(t.patientId)?.name||'Consultório')} · vencimento ${D(t.due)} · <b>${money(t.amount)}</b></p></div>`+field('paidAt','Data do recebimento',T,'date',`required max="${T}"`)+selectField('method','Forma de pagamento',METHODS,t.method||'Pix')+`<div class="field-note full">Ao confirmar, a situação muda para Pago e o valor entra em Recebido no mês da data informada.</div>`,`Billing.saveReceive(this,'${id}')`);
 }
 async function saveReceive(f,id){const v=formValues(f),t=state.transactions.find(x=>x.id===id);if(!v.paidAt||v.paidAt>T)return formError('Informe uma data de hoje ou anterior.');Object.assign(t,{status:'Pago',paidAt:v.paidAt,method:v.method});await persist('Recebimento registrado',t.description);closeModal();render();toast('Recebimento registrado')}

 const U1=['','um','dois','três','quatro','cinco','seis','sete','oito','nove','dez','onze','doze','treze','quatorze','quinze','dezesseis','dezessete','dezoito','dezenove'],T1=['','','vinte','trinta','quarenta','cinquenta','sessenta','setenta','oitenta','noventa'],H1=['','cento','duzentos','trezentos','quatrocentos','quinhentos','seiscentos','setecentos','oitocentos','novecentos'];
 const below1000=n=>n===100?'cem':[H1[Math.floor(n/100)],n%100<20?U1[n%100]:T1[Math.floor(n%100/10)]+(n%10?' e '+U1[n%10]:'')].filter(Boolean).join(' e ');
 function extenso(c){
  const r=Math.floor(c/100),ct=c%100,parts=[];
  if(r>=1000){const m=Math.floor(r/1000);parts.push((m===1?'mil':below1000(m)+' mil'))}
  const rest=r%1000;if(rest||!parts.length)parts.push(below1000(rest)||'zero');
  let t=parts.join(rest&&(rest<100||rest%100===0)&&r>=1000?' e ':' ');
  t=r===0&&ct?'':t+(r===1?' real':' reais');
  if(ct){const w=ct<20?U1[ct]:T1[Math.floor(ct/10)]+(ct%10?' e '+U1[ct%10]:'');t+=(t?' e ':'')+w+(ct===1?' centavo':' centavos')}
  return t||'zero real';
 }
 function waCharge(id){
  const t=state.transactions.find(x=>x.id===id),p=patient(t.patientId);
  shareDialog(p||{},Msg.charge(t,p));
 }
 function receiptDoc(id){
  const t=state.transactions.find(x=>x.id===id);if(!t)return;
  const p=patient(t.patientId),pr=state.profile,when=t.paidAt||t.due;
  documentDraft={id:U(),kind:'report',patientId:p?p.id:'',patientName:p?.name||'',title:'Recibo de pagamento',type:'Recibo',date:when,createdAt:new Date().toISOString(),profile:structuredClone(pr),demo:mode==='demo',sections:[
   {heading:'Recibo',text:`Valor: ${money(t.amount)}\n(${extenso(t.amount)})`},
   {heading:'Pagamento',text:[`Pagador: ${p?.name||'________________'}`,`Referente a: ${t.description}`,`Forma de pagamento: ${t.method}${Number(t.installments)>1?' em '+t.installments+'x':''}`,`Data: ${D(when)}`,`Recibo nº ${String(t.id).replace(/[^a-z0-9]/gi,'').slice(-6).toUpperCase()}`].join('\n')},
   {heading:'Declaração',text:`Recebi de ${p?.name||'________________'} a quantia de ${money(t.amount)} (${extenso(t.amount)}), referente a ${t.description}, em ${D(when)}, por meio de ${t.method}.\n\nPor ser verdade, firmo o presente recibo.`},
   {heading:'Emitente',text:[pr.name||'Nutricionista',pr.registration?crn():'',pr.clinic,pr.address,pr.phone].filter(Boolean).join('\n')+'\n\nAssinatura: ________________________________'}]};
  view='document';render();
 }
 function waReceipt(id){const t=state.transactions.find(x=>x.id===id);receiptDoc(id);if(documentDraft.patientId&&t)shareDialog(patient(t.patientId),Msg.receipt(t,patient(t.patientId)),true)}
 return {tabs,howItWorks,toCharge,charge,saveCharge,receive,saveReceive,needCharge,waCharge,receiptDoc,waReceipt,extenso,legend};
})();

/* ============ Integração com o app ============ */
(()=>{
 const rv=renderView;
 renderView=function(){Catalog.ensure();if(view==='quotes')return Quotes.page();if(view==='quote')return Quotes.editor();return rv.apply(this,arguments)};
 const fin=financePage;
 financePage=function(){
  const h=fin(),m='<div class="toolbar">',i=h.indexOf(m);
  let out=i<0?h:h.slice(0,i)+Billing.tabs('finance')+Billing.howItWorks()+Billing.toCharge()+h.slice(i);
  out=out.replace(/<button[^>]*onclick="transactionForm\('([^']+)'\)"[^>]*>(?:(?!<\/button>).)*Editar<\/button>/g,(m,id)=>{const t=state.transactions.find(x=>x.id===id);if(!t||t.kind!=='Receita')return m;return t.status==='Pago'?`<button type="button" class="btn secondary small" onclick="Billing.receiptDoc('${id}')">Recibo PDF</button> `+m:t.status==='Pendente'?`<button type="button" class="btn small" onclick="Billing.receive('${id}')">Receber</button> <button type="button" class="btn secondary small" onclick="Billing.waCharge('${id}')">WhatsApp</button> `+m:m});
  return out;
 };
 const rec=receiptsPage;
 receiptsPage=function(){
  let h=rec();
  h=h.replace(/<button type="button" class="btn secondary small" onclick="transactionForm\('([^']+)'\)">Conferir<\/button>/g,(m,id)=>`<button type="button" class="btn small" onclick="Billing.receive('${id}')">Receber</button> <button type="button" class="btn secondary small" onclick="Billing.waCharge('${id}')">WhatsApp</button> `+m);
  return Billing.tabs('receipts')+h+`<div style="margin-top:18px">${btn('Cobrar uma consulta',"Billing.charge()",'wallet','secondary')}</div>`;
 };
 const af=appointmentForm;
 appointmentForm=function(id='',pid){
  af(id,pid);
  const a=state.appointments.find(x=>x.id===id);
  if(a&&!state.transactions.some(t=>t.appointmentId===id&&t.status!=='Cancelado')){const foot=document.querySelector('.dialog-footer');if(foot)foot.insertAdjacentHTML('afterbegin',`<button type="button" class="btn secondary" onclick="Billing.charge('${id}')">${I('wallet',17)}Cobrar</button>`)}
 };

 const colorize=()=>{
  const ledger=document.querySelectorAll('#ledger ~ .card tbody tr');
  ledger.forEach(r=>{const c=[...r.children],kind=c[3]?.textContent.trim(),pill=r.querySelector('.pill')?.textContent.trim(),m=r.querySelector('.money');if(!m)return;
   m.classList.remove('mv-in','mv-wait','mv-late','mv-out');
   if(kind==='Receita')m.classList.add(pill==='Pago'?'mv-in':pill==='Vencido'?'mv-late':'mv-wait');else m.classList.add('mv-out');
   m.style.color='';});
  document.querySelectorAll('.care-row.receipt b,.receipt-total b').forEach(e=>e.classList.add('mv-wait'));
  document.querySelectorAll('.bal.in b').forEach(e=>e.classList.add('mv-in'));document.querySelectorAll('.bal.out b').forEach(e=>e.classList.add('mv-out'));
  document.querySelectorAll('.forecastline').forEach(f=>{const l=f.firstChild.textContent.trim(),b=f.querySelector('b');b.classList.add(l==='A receber'?'mv-wait':l==='A pagar'?'mv-out':'mv-in')});
  document.querySelectorAll('.bal.net b').forEach(e=>e.classList.add('mv-in'));
 };
 const _r2=render;render=function(){const r=_r2.apply(this,arguments);colorize();return r};
 screenGuides.quotes={title:'Orçamentos',section:'GESTÃO',description:'Propostas para consultas, planos e pacotes.',heading:'Da proposta ao recebimento.',text:'Crie o orçamento com itens do catálogo, gere o PDF e, ao aprovar, lance a cobrança e agende a consulta.',icon:'doc',steps:[['Crie o orçamento','Escolha a pessoa e adicione itens do catálogo ou linhas avulsas.'],['Envie a proposta','Gere o PDF, envie ao paciente e marque como enviado.'],['Aprove e lance','Ao aprovar, escolha entrada, parcelas e se quer agendar a primeira consulta.']]};
 screenGuides.quote={...screenGuides.quotes,title:'Editor do orçamento'};
})();
