'use strict';
/* Lançamento financeiro (ficha do paciente e Financeiro): passos numerados, linguagem simples,
   atalhos de serviço, valor com máscara, parcelas e taxa da maquininha na hora. */
const Lanc=(()=>{
 const esc=N.esc,mny=N.money;
 const METHODS=[['Pix','Pix'],['Dinheiro','Dinheiro'],['Cartão de débito','Débito'],['Cartão de crédito','Crédito'],['Transferência','Transferência'],['Boleto','Boleto']];
 const CAT_IN=['Consultas','Planos e pacotes','Avaliações','Retornos','Produtos','Outros'],CAT_OUT=['Aluguel','Material','Marketing','Taxas e impostos','Equipamentos','Outros'];
 let again=false,cur={};
 const iso=(d)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 const addDays=(n)=>{const d=new Date(T+'T12:00:00');d.setDate(d.getDate()+n);return iso(d)};
 const cents=v=>Math.round(Number(String(v||'').replace(',','.'))*100)||0;
 const priceOf=it=>{try{return Catalog.price(it)}catch(e){return Number(it.price)||0}};
 function quick(pid){
  const out=[],seen=new Set();
  (state.catalog||[]).filter(i=>i.active!==false&&priceOf(i)>0).slice(0,8).forEach(i=>{out.push({d:i.name,c:i.group||'Consultas',a:priceOf(i)});seen.add(i.name.toLowerCase())});
  state.transactions.filter(t=>t.kind==='Receita'&&(!pid||t.patientId===pid)).sort((a,b)=>b.due.localeCompare(a.due)).forEach(t=>{const n=t.description.replace(/ · \d+\/\d+$/,'');if(!seen.has(n.toLowerCase())&&out.length<10){seen.add(n.toLowerCase());out.push({d:n,c:t.category,a:t.amount,recent:1})}});
  if(!out.length)[['Consulta inicial',280],['Retorno',200],['Avaliação física',150]].forEach(([d,a])=>out.push({d,c:'Consultas',a:a*100}));
  return out.slice(0,8)}
 const seg=(name,items,val,on)=>`<div class="lc-seg" role="radiogroup">${items.map(([v,l,s])=>`<label class="${v===val?'on':''}"><input type="radio" name="${name}" value="${esc(v)}" ${v===val?'checked':''} onchange="Lanc.sync()"><b>${l}</b>${s?`<small>${s}</small>`:''}</label>`).join('')}</div>`;
 function open(id='',o={}){
  const t=state.transactions.find(x=>x.id===id)||{},edit=!!t.id;
  const pid=t.patientId||o.pid||(!edit&&view==='patient'?patientId:''),p=patient(pid);
  const kind=t.kind||o.kind||'Receita',status=t.status||o.status||'Pago';
  cur={id,edit,pid};
  const when=status==='Pago'?(t.paidAt||T):(t.due||addDays(0));
  const chips=quick(pid);
  const body=`
  ${p?`<div class="full lc-who">${avatar(p,true)}<div><small>Lançamento para</small><b>${esc(p.name)}</b></div><input type="hidden" name="patientId" value="${p.id}"></div>`:`<label class="full">Paciente <small>(deixe em branco se não for de um paciente)</small><select name="patientId">${pOpts(pid,true)}</select></label>`}
  <div class="full lc-step"><h3><i>1</i>O que você está lançando?</h3>
   ${seg('kind',[['Receita','Entrada','dinheiro que entra'],['Despesa','Saída','dinheiro que sai']],kind)}
   <div id="lc-quick" class="lc-chips" ${kind==='Receita'?'':'hidden'}><small>Toque para preencher sozinho:</small>${chips.map((c,i)=>`<button type="button" class="lc-chip" onclick="Lanc.fill(${i})"><b>${esc(c.d)}</b><span>${mny(c.a)}${c.recent?' · último':''}</span></button>`).join('')}</div>
   <div class="lc-two"><label>Descrição<input name="description" value="${esc(t.description||'')}" required maxlength="120" placeholder="Ex.: Consulta de retorno" autocomplete="off"></label>
   <label>Categoria <small>(para os relatórios)</small><input name="category" list="lc-cats" value="${esc(t.category||(kind==='Despesa'?'Outros':'Consultas'))}" required maxlength="60"><datalist id="lc-cats">${(kind==='Despesa'?CAT_OUT:CAT_IN).map(c=>`<option value="${c}">`).join('')}</datalist></label></div></div>
  <div class="full lc-step"><h3><i>2</i>Qual o valor?</h3>
   <label class="lc-money"><span>R$</span><input name="amount" type="number" step="0.01" min="0.01" max="1000000" required value="${has(t.amount)?(t.amount/100).toFixed(2):''}" oninput="Lanc.sync()" aria-label="Valor total em reais" data-mask="money"></label>
   <small class="lc-hint">Digite só os números: 28000 vira R$ 280,00.</small></div>
  <div class="full lc-step"><h3><i>3</i><span id="lc-q3">${kind==='Receita'?'O paciente já pagou?':'Você já pagou?'}</span></h3>
   ${seg('status',[['Pago','Sim, já foi pago','entra no caixa hoje'],['Pendente','Ainda não','fica em “A receber”'],...(edit?[['Cancelado','Cancelado','não conta em nada']]:[])],status)}
   <div id="lc-paid" ${status==='Pago'?'':'hidden'}>
    <div class="lc-line"><label>Data do pagamento<input type="date" name="paidAt" value="${status==='Pago'?(t.paidAt||T):T}" max="${T}"></label>
     <div class="lc-dates"><button type="button" onclick="Lanc.date('paidAt',0)">Hoje</button><button type="button" onclick="Lanc.date('paidAt',-1)">Ontem</button></div></div>
    <p class="lc-lbl">Como foi pago?</p>${seg('method',METHODS.map(([v,l])=>[v,l,'']),t.method||'Pix')}
    <div id="lc-card"></div></div>
   <div id="lc-late" ${status==='Pendente'?'':'hidden'}>
    <div class="lc-line"><label>Vence em<input type="date" name="due" value="${t.due||addDays(0)}"></label>
     <div class="lc-dates"><button type="button" onclick="Lanc.date('due',0)">Hoje</button><button type="button" onclick="Lanc.date('due',7)">7 dias</button><button type="button" onclick="Lanc.date('due',15)">15 dias</button><button type="button" onclick="Lanc.date('due',30)">30 dias</button></div></div>
    ${edit?'':`<label class="lc-split">Dividir em quantas vezes?<span class="lc-step-n"><button type="button" onclick="Lanc.inst(-1)" aria-label="Menos uma parcela">−</button><input name="installments" type="number" min="1" max="24" step="1" value="1" oninput="Lanc.sync()"><button type="button" onclick="Lanc.inst(1)" aria-label="Mais uma parcela">+</button></span></label><p id="lc-prev" class="lc-hint"></p>`}</div></div>
  <details class="full lc-more" ${t.notes?'open':''}><summary>Observação (opcional)</summary><textarea name="notes" rows="2" maxlength="300" placeholder="Ex.: pacote de 3 meses, desconto combinado…">${esc(t.notes||'')}</textarea></details>
  ${edit?'':`<div class="full lc-after" id="lc-after"></div>`}`;
  formDialog(edit?'Editar lançamento':'Novo lançamento',body,`Lanc.save(this,'${id}')`,true,edit?btn('Excluir',`Manage.remove('transactions','${id}')`,'trash','secondary danger-text'):`<button type="button" class="btn secondary" onclick="Lanc.again(true);document.getElementById('active-form').requestSubmit()">Salvar e lançar outro</button>`);
  cur.t=t;sync();setTimeout(()=>document.querySelector('#active-form [name=description]')?.focus(),30);
 }
 const f=()=>document.getElementById('active-form');
 const val=n=>{const el=f()?.elements[n];if(!el)return'';if(el instanceof RadioNodeList)return el.value;return el.value};
 function amountC(){const el=f().elements.amount;return cents(window.Mask&&el.dataset.mask==='money'?String(Mask.num(el.value)):el.value)}
 function sync(){
  const fm=f();if(!fm)return;const kind=val('kind'),st=val('status'),meth=val('method'),a=amountC();
  fm.querySelectorAll('.lc-seg label').forEach(l=>l.classList.toggle('on',l.querySelector('input').checked));
  document.getElementById('lc-q3').textContent=kind==='Receita'?'O paciente já pagou?':'Você já pagou?';
  document.getElementById('lc-quick').hidden=kind!=='Receita';
  const dl=document.getElementById('lc-cats');if(dl&&dl.dataset.k!==kind){dl.dataset.k=kind;dl.innerHTML=(kind==='Despesa'?CAT_OUT:CAT_IN).map(c=>`<option value="${c}">`).join('')}
  document.getElementById('lc-paid').hidden=st!=='Pago';document.getElementById('lc-late').hidden=st!=='Pendente';
  const card=document.getElementById('lc-card'),isCard=kind==='Receita'&&st==='Pago'&&['Cartão de crédito','Cartão de débito','Pix'].includes(meth)&&a>0&&typeof Pay!=='undefined';
  if(!isCard)card.innerHTML='';else{
   const c=Pay.cfg(),mid=fm.elements.machine?fm.elements.machine.value:c.machines[0].id,credit=meth==='Cartão de crédito',opts=credit?Pay.options(a,mid):[Pay.calc(a,meth,1,mid)],keep=fm.elements.inst?+fm.elements.inst.value:(cur.t?.installments||1),n=opts.some(o=>o.n===keep)?keep:1,o=Pay.calc(a,meth,n,mid);
   if(!fm.elements.inst||card.dataset.k!==meth+'|'+a+'|'+mid||true){
    card.innerHTML=`<div class="lc-card"><p class="lc-lbl">Taxa da maquininha <small>(só para você saber quanto sobra)</small></p>
    ${c.machines.length>1?`<label>Maquininha<select name="machine" onchange="Lanc.sync()">${c.machines.map(m=>`<option value="${esc(m.id)}"${m.id===mid?' selected':''}>${esc(m.name)}</option>`).join('')}</select></label>`:`<input type="hidden" name="machine" value="${esc(mid)}">`}
    ${credit?`<label>Em quantas parcelas?<select name="inst" onchange="Lanc.sync()">${opts.map(x=>`<option value="${x.n}"${x.n===n?' selected':''}>${x.n===1?'À vista':x.n+'x de '+mny(x.parcela)}${x.free?'':' (com juros)'}</option>`).join('')}</select></label>`:'<input type="hidden" name="inst" value="1">'}
    <div class="pay-sum"><div><span>Cliente paga</span><b>${credit&&o.n>1?o.n+'x de '+mny(o.parcela):mny(o.total)}</b></div><div><span>Taxa</span><b class="out">${mny(o.fee)}</b><small>${o.rate.toFixed(2).replace('.',',')}%</small></div><div><span>Sobra para você</span><b class="in">${mny(o.net)}</b></div></div></div>`}}
  const pv=document.getElementById('lc-prev');
  if(pv){const n=Math.max(1,Math.min(24,+(fm.elements.installments?.value)||1));pv.textContent=a>0?(n>1?`${n} parcelas de ${mny(Math.floor(a/n))}, uma por mês (a primeira vence na data acima).`:`Uma cobrança de ${mny(a)}.`):'Informe o valor para ver as parcelas.'}
  const af=document.getElementById('lc-after');
  if(af){af.innerHTML=kind==='Receita'?(st==='Pago'?`<label class="lc-ck"><input type="checkbox" name="after_receipt" ${af.dataset.r==='0'?'':'checked'} onchange="this.closest('.lc-after').dataset.r=this.checked?1:0"> Gerar o recibo depois de salvar</label>`:st==='Pendente'?`<label class="lc-ck"><input type="checkbox" name="after_wa" ${af.dataset.w==='1'?'checked':''} onchange="this.closest('.lc-after').dataset.w=this.checked?1:0"> Lembrar o paciente por WhatsApp depois de salvar</label>`:''):''}
 }
 function fill(i){const c=quick(cur.pid)[i];if(!c)return;const fm=f();fm.elements.description.value=c.d;fm.elements.category.value=c.c||'Consultas';const el=fm.elements.amount;el.value=(c.a/100).toFixed(2);if(window.Mask&&el.dataset.mask==='money')el.value=Mask.fmt.money(String(c.a));el.dispatchEvent(new Event('input',{bubbles:true}));fm.elements.description.dispatchEvent(new Event('input',{bubbles:true}))}
 function date(n,d){const el=f().elements[n];el.value=addDays(d);if(n==='paidAt'&&el.value>T)el.value=T}
 function inst(d){const el=f().elements.installments;el.value=Math.max(1,Math.min(24,(+el.value||1)+d));sync()}
 async function save(form,id){
  const v=formValues(form),t=state.transactions.find(x=>x.id===id);
  const amount=cents(v.amount);if(amount<=0)return formError('Informe o valor (maior que zero).');
  if(!v.description)return formError('Escreva uma descrição curta, por exemplo: Consulta de retorno.');
  const n=v.status==='Pendente'?Math.max(1,Math.min(24,Number(v.installments)||1)):1;
  if(v.status==='Pago'&&(!v.paidAt||v.paidAt>T))return formError('A data do pagamento precisa ser hoje ou antes.');
  if(v.status==='Pendente'&&!v.due)return formError('Informe quando vence.');
  if(amount<n)return formError('O valor é pequeno demais para essa quantidade de parcelas.');
  const base={description:v.description,kind:v.kind,patientId:v.patientId||'',category:v.category||'Outros',status:v.status,method:v.method||'Pix',notes:v.notes||''};
  if(!base.notes)delete base.notes;
  const paid=v.status==='Pago',card=paid&&v.kind==='Receita'&&['Cartão de crédito','Cartão de débito','Pix'].includes(v.method)&&typeof Pay!=='undefined';
  const extra={};if(card){const o=Pay.calc(amount,v.method,+(v.inst||1),v.machine);Object.assign(extra,{installments:o.n,installmentValue:o.parcela,chargedTotal:o.total,fee:o.fee,net:o.net,machine:o.machine})}
  const clr=x=>{['installments','installmentValue','chargedTotal','fee','net','machine'].forEach(k=>delete x[k])};
  let first;
  if(t){Object.assign(t,base,{amount,due:paid?(t.due||v.paidAt):v.due,paidAt:paid?v.paidAt:''});clr(t);Object.assign(t,extra);first=t}
  else for(let i=0;i<n;i++){const d=new Date(v.due?v.due+'T12:00:00':v.paidAt+'T12:00:00'),tm=d.getMonth()+i,day=d.getDate();d.setDate(1);d.setMonth(tm);d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));
   const row={...base,id:U(),amount:Math.floor(amount/n)+(i<amount%n?1:0),due:paid?v.paidAt:iso(d),paidAt:paid?v.paidAt:'',description:v.description+(n>1?` · ${i+1}/${n}`:'')};Object.assign(row,extra);state.transactions.push(row);if(!first)first=row}
  const wantR=!!v.after_receipt&&paid&&v.kind==='Receita',wantW=!!v.after_wa&&!paid&&v.kind==='Receita',pid=base.patientId,kind=base.kind;
  await persist('Lançamento financeiro salvo',v.description);closeModal();render();
  toast(paid?(extra.net?`Salvo · sobram ${mny(extra.net)} depois da taxa`:'Pagamento registrado'):(n>1?`${n} parcelas lançadas em A receber`:'Lançado em A receber'));
  if(!id&&again){again=false;return open('',{pid,kind})}
  if(wantR&&typeof Billing!=='undefined')return Billing.receiptDoc(first.id);
  if(wantW&&typeof Billing!=='undefined'&&patient(pid))return Billing.waCharge(first.id);
 }
 /* aba Financeiro da ficha */
 function tab(p){
  const rows=state.transactions.filter(x=>x.patientId===p.id).sort((a,b)=>(b.paidAt||b.due).localeCompare(a.paidAt||a.due));
  const paid=rows.filter(t=>t.status==='Pago'&&t.kind==='Receita').reduce((s,t)=>s+t.amount,0),open_=rows.filter(t=>t.status==='Pendente'&&t.kind==='Receita'),wait=open_.reduce((s,t)=>s+t.amount,0),late=open_.filter(t=>t.due<T).reduce((s,t)=>s+t.amount,0);
  const m=v=>financePrivate?'••••':mny(v);
  const badge=t=>t.status==='Pago'?['ok','Pago']:t.status==='Cancelado'?['off','Cancelado']:t.due<T?['late','Atrasado']:['wait','A receber'];
  return `<section class="card card-pad lc-tab"><div class="lc-top"><div><h2>Financeiro deste paciente</h2><p class="small">Registre aqui, na hora da consulta. Cada lançamento aparece também no Financeiro do consultório.</p></div></div>
  <div class="lc-acts"><button type="button" class="lc-act g" onclick="Lanc.open('',{pid:'${p.id}',status:'Pago'})"><b>${I('check',20)}Recebi agora</b><small>O paciente acabou de pagar</small></button><button type="button" class="lc-act y" onclick="Lanc.open('',{pid:'${p.id}',status:'Pendente'})"><b>${I('calendar',20)}Vai pagar depois</b><small>Cobrança com data ou parcelas</small></button><button type="button" class="lc-act r" onclick="Lanc.open('',{pid:'${p.id}',status:'Pago',kind:'Despesa'})"><b>${I('wallet',20)}Registrar uma saída</b><small>Gasto ligado a este paciente</small></button></div>
  <div class="lc-sum"><div class="g"><small>Já recebido</small><b>${m(paid)}</b></div><div class="y"><small>A receber</small><b>${m(wait)}</b></div><div class="${late?'r':''}"><small>Em atraso</small><b>${m(late)}</b></div></div>
  <h3 class="lc-h3">Histórico · ${rows.length}</h3>
  ${rows.map(t=>{const [c,l]=badge(t);return `<button type="button" class="lc-row ${c}" onclick="Lanc.open('${t.id}')"><span class="lc-dot"></span><span class="lc-info"><b>${esc(t.description)}</b><small>${t.status==='Pago'?'Pago em '+D(t.paidAt)+' · '+esc(t.method||''):'Vence em '+D(t.due)}${t.fee?' · sobra '+m(t.net):''}</small></span><em>${l}</em><strong class="${t.kind==='Despesa'?'out':''}">${t.kind==='Despesa'?'− ':''}${m(t.amount)}</strong>${I('chevron',16)}</button>`}).join('')||`<div class="lc-empty"><b>Nenhum lançamento ainda</b><p>Use um dos três botões acima. Leva menos de 10 segundos.</p></div>`}</section>`}
 return {open,sync,fill,date,inst,save,tab,again:v=>{again=!!v}};
})();
window.transactionForm=(id='')=>Lanc.open(id);window.Lanc=Lanc;
