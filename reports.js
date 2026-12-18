'use strict';
/* Central de relatórios e PDFs dentro da ficha de cada paciente. */
const Reports=(()=>{
 const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 /* cada item: título, para que serve, ação principal (PDF), extras */
 function groups(p){
  const id=p.id,ev=state.evaluations.filter(e=>e.patientId===id).length;
  const need=ev<2?'Precisa de 2 avaliações ou mais.':'';
  return [
   {c:'evo',name:'Evolução e resultados',hint:'Para mostrar ao paciente como ele está indo.',items:[
    {t:'Resultado da avaliação',d:'Uma avaliação comparada com a última, 1 mês, 3 meses, 6 meses, 1 ano ou o início. Foco em emagrecimento, ganho de massa ou saúde.',pdf:`Progress.result('${id}')`,label:'Montar e gerar PDF',off:ev<1?'Registre uma avaliação.':''},
    {t:'Evolução completa (meses ou anos)',d:'Cartões, medidores de referência e curvas juntas de todo o acompanhamento.',pdf:`Progress.makePDF('${id}')`,wa:`Progress.wa('${id}')`,show:`Progress.show('${id}')`,off:need}]},
   {c:'ana',name:'Análises',hint:'Para o consultório e para conversar com outros profissionais.',items:[
    {t:'Análise corporal comparativa',d:'Compara medidas entre datas escolhidas, respeitando o método de cada medição.',pdf:`reportForm('${id}','Evolução corporal')`,label:'Gerar PDF'},
    {t:'Acompanhamento e metas',d:'Adesão, água, sono e metas do período.',pdf:`reportForm('${id}','Acompanhamento')`,label:'Gerar PDF'}]},
   {c:'pla',name:'Plano e orientações',hint:'O que o paciente leva para casa.',items:[
    {t:'Plano alimentar',d:'Refeições, quantidades e substituições.',pdf:`reportForm('${id}','Plano alimentar')`,label:'Gerar PDF'},
    {t:'Lista de compras',d:'Tudo que o plano pede, somado por alimento.',pdf:`reportForm('${id}','Lista de compras')`,label:'Gerar PDF'},
    {t:'Orientações',d:'Texto livre com recomendações para o paciente.',pdf:`reportForm('${id}','Orientações')`,label:'Gerar PDF'}]},
   {c:'adm',name:'Documentos do consultório',hint:'Cadastro, comparecimento e consentimento.',items:[
    {t:'Ficha nutricional',d:'Resumo do cadastro, anamnese e objetivos.',pdf:`reportForm('${id}','Ficha nutricional')`,label:'Gerar PDF'},
    {t:'Declaração de comparecimento',d:'Para o paciente apresentar no trabalho ou na escola.',pdf:`reportForm('${id}','Declaração de comparecimento')`,label:'Gerar PDF'},
    {t:'Termo de consentimento (LGPD)',d:'Autorização para tratar os dados de saúde.',pdf:`reportForm('${id}','Termo de consentimento (LGPD)')`,label:'Gerar PDF'}]},
   {c:'fin',name:'Cobrança',hint:'Valores combinados com o paciente.',items:[
    {t:'Orçamento e recibo',d:'Propostas e recibos ficam em Orçamentos e no Financeiro deste paciente.',pdf:`openPatient('${id}','money')`,label:'Abrir Financeiro',plain:true}]}
  ];
 }
 const grid=p=>groups(p).map(g=>`<section class="rp-group rp-${g.c}"><header><h3>${esc(g.name)}</h3><small>${esc(g.hint)}</small></header><div class="rp-items">${g.items.map(i=>`<article class="rp-item"><b>${esc(i.t)}</b><p>${esc(i.d)}</p>${i.off?`<small class="rp-off">${esc(i.off)}</small>`:''}<div class="rp-btns">${i.show?`<button type="button" class="btn secondary small" onclick="closeModal();${i.show}">Ver na tela</button>`:''}${i.wa?`<button type="button" class="btn secondary small wa" onclick="closeModal();${i.wa}">WhatsApp</button>`:''}<button type="button" class="btn secondary small${i.plain?'':' pdf-btn'}"${i.off?' disabled':''} onclick="closeModal();${i.pdf}">${esc(i.label||'Gerar PDF')}</button></div></article>`).join('')}</div></section>`).join('');
 function history(p){
  const a=state.documents.filter(d=>d.patientId===p.id&&(d.kind==='report'||d.kind==='log')).sort((x,y)=>(y.createdAt||y.date||'').localeCompare(x.createdAt||x.date||''));
  return `<section class="rp-history"><h3>Já gerados para ${esc(p.name.split(' ')[0])}</h3>${a.length?`<ul>${a.map(d=>`<li><span class="rp-dot"></span><div><b>${esc(d.title)}</b><small>${D(d.date)} · ${esc(d.type||'')}</small></div>${d.kind==='report'?`<button type="button" class="btn secondary small" onclick="openDocument('${d.id}')">Visualizar</button>`:`<button type="button" class="btn secondary small pdf-btn" onclick="Reports.again('${p.id}','${esc(d.type)}')">Gerar de novo</button>`}</li>`).join('')}</ul>`:'<p class="muted">Nada gerado ainda. Os PDFs que você criar aparecem aqui, com a data.</p>'}</section>`;
 }
 function panel(p){
  return `<section class="rp"><header class="rp-head"><div><h2>Relatórios e PDFs</h2><small>Escolha o relatório, ajuste o que mostrar e gere. Vermelho é PDF, verde é WhatsApp.</small></div>${btn('Novo documento livre',`reportForm('${p.id}')`,'plus','secondary')}</header>${grid(p)}${history(p)}</section>`;
 }
 function menu(pid){const p=patient(pid);if(!p)return;dialog('Relatórios e PDFs · '+p.name,`<div class="rp rp-menu">${grid(p)}</div>`,btn('Fechar','closeModal()','','ghost'),true)}
 function again(pid,type){
  if(type==='Evolução completa')return Progress.makePDF(pid);
  if(type==='Resultado da avaliação')return Progress.result(pid);
  reportForm(pid,type)
 }
 /* registra no histórico do paciente quando um PDF do Progress é gerado */
 function log(pid,title,type){state.documents.push({id:'g'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),patientId:pid,kind:'log',title,type,date:T,createdAt:new Date().toISOString()})}
 if(typeof docsPanel==='function')docsPanel=function(p){return panel(p)};
 return {panel,menu,again,log};
})();
