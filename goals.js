'use strict';
/* Metas por paciente: tipos, valor inicial e alvo, prazo, prioridade, progresso e histórico.
   Metas ligadas a medidas (peso, cintura, % de gordura…) puxam o valor mais recente das avaliações. */
const Goals=(()=>{
 const TYPES={
  'Peso':{unit:'kg',metric:'weight',title:'Chegar a {t} kg',step:0.1},
  'Cintura':{unit:'cm',metric:'waist',title:'Reduzir a cintura para {t} cm',step:0.1},
  'Gordura corporal (bioimpedância)':{unit:'%',metric:'fatBia',title:'Chegar a {t}% de gordura',step:0.1},
  'Gordura corporal (dobras)':{unit:'%',metric:'fatFold',title:'Chegar a {t}% de gordura por dobras',step:0.1},
  'Massa livre de gordura':{unit:'kg',metric:'biaLean',title:'Alcançar {t} kg de massa livre de gordura',step:0.1},
  'Água':{unit:'ml/dia',title:'Beber {t} ml de água por dia',step:100},
  'Sono':{unit:'h/noite',title:'Dormir {t} h por noite',step:0.5},
  'Atividade física':{unit:'vezes/semana',title:'Praticar atividade física {t} vezes por semana',step:1},
  'Refeições organizadas':{unit:'refeições/dia',title:'Fazer {t} refeições organizadas por dia',step:1},
  'Frutas, verduras e legumes':{unit:'porções/dia',title:'Comer {t} porções de frutas e vegetais por dia',step:1},
  'Adesão ao plano':{unit:'%',title:'Seguir o plano em {t}% das refeições',step:5},
  'Hábito (cumpriu ou não)':{unit:'',title:'',step:1,habit:true},
  'Outra meta':{unit:'',title:'',step:1}
 };
 const SUGGEST=[['Peso',''],['Cintura',''],['Água',2000],['Sono',7],['Atividade física',3],['Frutas, verduras e legumes',5],['Adesão ao plano',80],['Refeições organizadas',4]];
 const PRIORITY=['Alta','Média','Baixa'];
 const num=v=>v===''||v==null?null:Number(v);
 const mine=pid=>state.goals.filter(g=>g.patientId===pid);
 function latest(pid,metric){
  const rows=state.evaluations.filter(e=>e.patientId===pid).sort((a,b)=>a.date.localeCompare(b.date));
  for(let i=rows.length-1;i>=0;i--){const v=Metrics.value(rows[i],metric);if(v!==null&&v!==undefined)return {value:v,date:rows[i].date}}
  return null;
 }
 function current(g){
  const t=TYPES[g.type];
  if(t?.metric){const l=latest(g.patientId,t.metric);if(l&&(!g.updatedAt||l.date>=g.updatedAt))return {value:l.value,date:l.date,auto:true}}
  return has(g.current)?{value:Number(g.current),date:g.updatedAt||'',auto:false}:null;
 }
 function progress(g){
  if(g.done)return 100;
  const t=TYPES[g.type]||{};if(t.habit||!has(g.target))return null;
  const c=current(g),s=num(g.start),tg=Number(g.target);if(!c||s===null||s===tg)return null;
  return Math.max(0,Math.min(100,Math.round((c.value-s)/(tg-s)*100)));
 }
 function status(g){
  if(g.done)return ['Concluída','green'];
  if(g.date&&g.date<T)return ['Atrasada','red'];
  const p=progress(g);
  if(p!==null&&p>=100)return ['Alvo atingido','green'];
  if(g.date&&g.date<=AD(T,7))return ['Vence em breve','amber'];
  return ['Em andamento','blue'];
 }
 const fmt=(v,u)=>has(v)?`${B(v,Math.abs(v)<100&&v%1?1:0)}${u?' '+u:''}`:'—';
 function card(g){
  const t=TYPES[g.type]||{},u=g.unit??t.unit??'',c=current(g),p=progress(g),[st,tone]=status(g);
  return `<article class="goal-card ${g.done?'done':''}" data-goal="${g.id}"><div class="row between wrap"><div><span class="goal-type">${E(g.type||'Meta')}${g.priority?` · prioridade ${E(g.priority.toLowerCase())}`:''}</span><h3 style="${g.done?'text-decoration:line-through;opacity:.7':''}">${E(g.title)}</h3></div><span class="pill ${tone}">${st}</span></div>
  ${p!==null?`<div class="goal-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}" aria-label="Progresso da meta"><i style="width:${p}%"></i></div><div class="goal-nums"><span>Início <b>${fmt(num(g.start),u)}</b></span><span>Agora <b>${c?fmt(c.value,u):'—'}</b>${c?.auto?' <small>(última avaliação)</small>':''}</span><span>Alvo <b>${fmt(num(g.target),u)}</b></span><span class="goal-pct">${p}%</span></div>`:(has(g.target)||c?`<div class="goal-nums"><span>Alvo <b>${fmt(num(g.target),u)}</b></span><span>Agora <b>${c?fmt(c.value,u):'—'}</b></span></div>`:'')}
  <p class="small">${g.date?'Prazo '+D(g.date):'Sem prazo'}${g.note?' · '+E(g.note):''}</p>
  <div class="row wrap goal-actions">${t.habit?'':btn('Atualizar valor',`Goals.update('${g.id}')`,'chart','secondary small')}<button type="button" class="btn secondary small" onclick="toggleGoal('${g.id}',${!g.done})">${I('check',16)}${g.done?'Reabrir':'Marcar concluída'}</button>${btn('Editar',`goalForm('${g.patientId}','${g.id}')`,'edit','secondary small')}</div></article>`;
 }
 const order=g=>(g.done?2:g.date&&g.date<T?0:1);
 function panel(p){
  const list=mine(p.id).sort((a,b)=>order(a)-order(b)||(a.date||'9999').localeCompare(b.date||'9999'));
  const open=list.filter(g=>!g.done),late=open.filter(g=>g.date&&g.date<T),done=list.length-open.length;
  return `<section class="card card-pad goals-panel"><div class="row between wrap"><div><h2>Metas de ${E(p.name.split(' ')[0])}</h2><p class="small">Combine alvos mensuráveis com prazo e acompanhe o progresso a cada consulta.</p></div>${btn('Nova meta',`goalForm('${p.id}')`,'plus')}</div>
  <div class="goal-summary"><span><b>${open.length}</b> em aberto</span><span><b>${late.length}</b> atrasada${late.length===1?'':'s'}</span><span><b>${done}</b> concluída${done===1?'':'s'}</span></div>
  <div class="goal-suggest"><small>Sugestões rápidas</small><div class="chips">${SUGGEST.map(([t,v])=>`<button type="button" onclick="goalForm('${p.id}','','${t}',${v===''?"''":v})">${E(t)}</button>`).join('')}</div></div>
  <div class="goal-list">${list.map(card).join('')||`<p class="small" style="margin:22px 0">Nenhuma meta definida. Use uma sugestão rápida ou toque em Nova meta.</p>`}</div></section>`;
 }
 function overview(){
  const rows=state.patients.map(p=>({p,l:mine(p.id)})).filter(x=>x.l.length);
  return `<section class="card" style="margin-bottom:22px"><div class="card-head"><h2>Metas por paciente</h2>${btn('Nova meta',"goalForm()",'plus','secondary small')}</div>${rows.length?`<div class="table-wrap"><table><thead><tr><th>Paciente</th><th>Em aberto</th><th>Atrasadas</th><th>Concluídas</th><th>Progresso médio</th><th><span class="sr-only">Ações</span></th></tr></thead><tbody>${rows.map(({p,l})=>{const open=l.filter(g=>!g.done),ps=l.map(progress).filter(x=>x!==null),avg=ps.length?Math.round(ps.reduce((a,b)=>a+b,0)/ps.length):null;return `<tr><td>${personCell(p)}</td><td>${open.length}</td><td>${open.filter(g=>g.date&&g.date<T).length}</td><td>${l.length-open.length}</td><td>${avg===null?'—':`<div class="goal-bar mini"><i style="width:${avg}%"></i></div> ${avg}%`}</td><td>${btn('Ver metas',`openPatient('${p.id}','follow')`,'eye','secondary small')}</td></tr>`}).join('')}</tbody></table></div>`:empty('Nenhuma meta ainda','Defina metas por paciente: peso, cintura, água, sono, atividade e hábitos.',"goalForm()",'Nova meta','heart')}</section>`;
 }
 function form(pid=patientId,id='',type='',target=''){
  if(!state.patients.length)return patientForm();
  const g=state.goals.find(x=>x.id===id)||{},ty=g.type||type||'Peso',t=TYPES[ty];
  const start=has(g.start)?g.start:(t?.metric&&!id?(latest(pid,t.metric)?.value??''):''),tg=has(g.target)?g.target:target;
  formDialog(id?'Editar meta':'Definir meta',pField(g.patientId||pid)+
   selectField('type','Tipo de meta',Object.keys(TYPES),ty)+
   `<div class="full">${field('title','Meta combinada com o paciente',g.title||'','text','required placeholder="Ex.: Chegar a 70 kg"')}</div>`+
   field('start','Valor inicial',start===''?'':Number(start).toFixed(1).replace(/\.0$/,''),'number','step="0.1"')+
   field('target','Valor alvo',tg,'number','step="0.1"')+
   field('unit','Unidade',g.unit??t.unit,'text','maxlength="20"')+
   field('date','Prazo',g.date||AD(T,30),'date','required')+
   selectField('priority','Prioridade',PRIORITY,g.priority||'Média')+
   area('note','Como o paciente vai cumprir (estratégia)',g.note||'')+
   `<div class="field-note full">${ty==='Hábito (cumpriu ou não)'||ty==='Outra meta'?'Para hábitos, marque como concluída quando o paciente cumprir.':'O valor atual é lido da última avaliação quando o tipo é uma medida corporal; nos demais, use Atualizar valor a cada consulta.'}</div>`,
   `Goals.save(this,'${id}')`,false,id?btn('Excluir',`Goals.remove('${id}')`,'trash','secondary danger-text'):'');
  const sel=document.querySelector('#active-form [name=type]'),ti=document.querySelector('#active-form [name=title]');
  sel?.addEventListener('change',()=>{const nt=TYPES[sel.value],u=document.querySelector('#active-form [name=unit]');if(u)u.value=nt.unit;const m=nt.metric&&latest(document.querySelector('#active-form [name=patientId]').value,nt.metric);const s=document.querySelector('#active-form [name=start]');if(s&&m&&!s.value)s.value=Number(m.value).toFixed(1).replace(/\.0$/,'')});
  const tgI=document.querySelector('#active-form [name=target]');
  const auto=()=>{const nt=TYPES[sel.value];if(ti&&nt.title&&!ti.dataset.edited&&tgI.value)ti.value=nt.title.replace('{t}',tgI.value)};
  ti?.addEventListener('input',()=>ti.dataset.edited='1');tgI?.addEventListener('input',auto);sel?.addEventListener('change',auto);
  if(!id&&target!==''&&ti&&!ti.value)auto();
 }
 async function save(f,id){
  const v=formValues(f);v.start=v.start===''?'':Number(v.start);v.target=v.target===''?'':Number(v.target);
  if(has(v.start)&&has(v.target)&&v.start===v.target)return formError('O valor inicial e o alvo precisam ser diferentes.');
  const old=state.goals.find(x=>x.id===id);
  if(old)Object.assign(old,v);else state.goals.push({...v,id:U(),done:false,createdAt:T,history:[]});
  await persist(id?'Meta atualizada':'Meta definida',patient(v.patientId).name);closeModal();render();toast('Meta salva');
 }
 function update(id){
  const g=state.goals.find(x=>x.id===id),c=current(g),t=TYPES[g.type]||{};
  formDialog('Atualizar valor da meta',`<div class="full"><b>${E(g.title)}</b><p class="small">${c?`Valor registrado: ${fmt(c.value,g.unit??t.unit)}`:'Ainda sem valor registrado.'}</p></div>`+field('current','Valor atual'+(g.unit??t.unit?` (${E(g.unit??t.unit)})`:''),c?.value??'','number','required step="0.1"')+field('on','Data',T,'date',`required max="${T}"`)+area('note','Observação (opcional)',''),`Goals.saveUpdate(this,'${id}')`);
 }
 async function saveUpdate(f,id){
  const v=formValues(f),g=state.goals.find(x=>x.id===id);g.current=Number(v.current);g.updatedAt=v.on;(g.history=g.history||[]).push({date:v.on,value:g.current,note:v.note||''});
  const p=progress(g);if(p!==null&&p>=100&&!g.done){g.done=true}
  await persist('Progresso da meta registrado',g.title);closeModal();render();toast(g.done?'Meta concluída. Parabéns!':'Valor atualizado');
 }
 function remove(id){
  const g=state.goals.find(x=>x.id===id);if(!g)return;
  dialog('Excluir meta',`<p>Excluir a meta <b>${E(g.title)}</b>? Não há como desfazer.</p>`,btn('Cancelar','closeModal()','','secondary')+btn('Excluir meta',`Goals.doRemove('${id}')`,'trash','danger'));
 }
 async function doRemove(id){const g=state.goals.find(x=>x.id===id);state.goals=state.goals.filter(x=>x.id!==id);await persist('Meta excluída',g?.title||'');closeModal();render();toast('Meta excluída')}
 return {TYPES,panel,overview,form,save,update,saveUpdate,remove,doRemove,progress,status,current,mine,card};
})();
goalForm=(pid=patientId,id='',type='',target='')=>Goals.form(pid,id,type,target);
(()=>{
 const orig=followPanel;
 followPanel=function(p){
  const html=orig(p),i=html.indexOf('<section class="card card-pad"><div class="row between"><h2>Metas combinadas');
  return i<0?html:html.slice(0,i)+Goals.panel(p)+'</div>';
 };
 const fp=followPage;
 followPage=function(){const h=fp(),m='<section class="card"><div class="card-head"><h2>Histórico de acompanhamentos';const i=h.indexOf(m);return i<0?h:h.slice(0,i)+Goals.overview()+h.slice(i)};
})();
