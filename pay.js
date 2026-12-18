/* Maquininhas, taxas e parcelamento: configuração e simulação na hora de receber */
const Pay=(()=>{
 const esc=N.esc,money=N.money,date=N.date;
 const R2=v=>Math.round(v*100)/100,num=v=>{const n=parseFloat(String(v).replace(',','.'));return isFinite(n)&&n>=0?n:0};
 const defaults=()=>({freeUpTo:3,beyond:'repasse',monthly:2.99,maxInst:12,minParcel:3000,machines:[{id:'m1',name:'Maquininha principal',debit:1.5,pix:0,credit:[3.2,4.5,5.1,5.7,6.3,6.9,7.6,8.2,8.8,9.4,10,10.6]}]});
 function cfg(){const p=state.profile;if(!p.pay||!Array.isArray(p.pay.machines)||!p.pay.machines.length)p.pay=defaults();const c=p.pay;c.freeUpTo=Math.min(12,Math.max(1,Math.round(num(c.freeUpTo))||1));c.maxInst=Math.min(24,Math.max(1,Math.round(num(c.maxInst))||12));return c}
 const machine=id=>{const c=cfg();return c.machines.find(m=>m.id===id)||c.machines[0]};
 const rateOf=(m,method,n)=>method==='Cartão de crédito'?num((m.credit||[])[Math.min(n,12)-1]??(m.credit||[]).slice(-1)[0]):method==='Cartão de débito'?num(m.debit):method==='Pix'?num(m.pix):0;
 function calc(amount,method,n=1,mid=''){
  const c=cfg(),m=machine(mid),credit=method==='Cartão de crédito';n=credit?Math.max(1,n|0):1;
  const f=rateOf(m,method,n)/100,free=!credit||n<=c.freeUpTo;let total=amount;
  if(credit&&!free){if(c.beyond==='repasse')total=f>=1?amount:Math.round(amount/(1-f));else if(c.beyond==='juros'){const i=num(c.monthly)/100;total=i?Math.round(amount*i/(1-Math.pow(1+i,-n)))*n:amount}}
  const parcela=Math.round(total/n),fee=Math.round(total*f);
  return {n,total,parcela,fee,net:total-fee,free:total===amount,rate:f*100,extra:total-amount,machine:m.name}
 }
 function options(amount,mid){const c=cfg(),out=[];for(let n=1;n<=c.maxInst;n++){const o=calc(amount,'Cartão de crédito',n,mid);if(n>1&&amount/n<c.minParcel)break;out.push(o)}return out}
 const label=(o,amount)=>`${o.n}x de ${money(o.parcela)} · ${o.free?'sem juros':'total '+money(o.total)+' (+'+money(o.total-amount)+')'}`;
 function table(amount,mid){const rows=options(amount,mid);return `<div class="pay-tbl-wrap"><table class="pay-tbl"><thead><tr><th>Parcelas</th><th>Valor da parcela</th><th>Total do cliente</th><th>Acréscimo</th><th>Taxa da maquininha</th><th>Você recebe</th></tr></thead><tbody>${rows.map((o,i)=>`<tr class="${o.free?'free':''}"><td><b>${o.n}x</b>${o.free&&o.n>1?' <small>sem juros</small>':''}</td><td>${money(o.parcela)}</td><td>${money(o.total)}</td><td>${o.extra?'+'+money(o.extra):'—'}${i>0&&rows[i-1]&&o.parcela>0?'':''}</td><td>${money(o.fee)} <small>(${o.rate.toFixed(2).replace('.',',')}%)</small></td><td><b>${money(o.net)}</b></td></tr>`).join('')}</tbody></table></div>`}
 /* ---- configurações ---- */
 const mcard=(m,k)=>`<section class="pay-m" data-m="${esc(m.id)}"><header><label>Nome da maquininha<input data-f="name" value="${esc(m.name)}" maxlength="40"></label>${cfg().machines.length>1?`<button type="button" class="btn secondary small" onclick="Pay.removeMachine('${esc(m.id)}')">Remover</button>`:''}</header>
  <div class="pay-row"><label>Débito (%)<input data-f="debit" inputmode="decimal" value="${String(m.debit).replace('.',',')}"></label><label>Pix na maquininha (%)<input data-f="pix" inputmode="decimal" value="${String(m.pix).replace('.',',')}"></label></div>
  <p class="small">Taxa do crédito por número de parcelas (%)</p><div class="pay-grid">${Array.from({length:12},(_,i)=>`<label>${i+1}x<input data-f="c${i}" inputmode="decimal" value="${String((m.credit||[])[i]??'').replace('.',',')}"></label>`).join('')}</div></section>`;
 function open(){const c=cfg();
  dialog('Maquininhas e parcelamento',`<p class="small">Cadastre as taxas da sua maquininha. Na hora de receber, o sistema mostra quanto fica cada parcela para o cliente e quanto você recebe líquido. Confira as taxas no contrato da sua maquininha.</p>
  <section class="pay-rules"><h3>Regras para o cliente</h3><div class="pay-row">
  <label>Sem juros até<select id="pay-free">${Array.from({length:12},(_,i)=>`<option value="${i+1}"${c.freeUpTo===i+1?' selected':''}>${i+1}x</option>`).join('')}</select></label>
  <label>Acima disso<select id="pay-beyond"><option value="repasse"${c.beyond==='repasse'?' selected':''}>Repassar a taxa ao cliente</option><option value="juros"${c.beyond==='juros'?' selected':''}>Cobrar juros fixo</option><option value="absorver"${c.beyond==='absorver'?' selected':''}>Eu absorvo a taxa</option></select></label>
  <label>Juros ao mês (%)<input id="pay-monthly" inputmode="decimal" value="${String(c.monthly).replace('.',',')}"><small>Usado só se escolher “Cobrar juros fixo”</small></label>
  <label>Máximo de parcelas<select id="pay-max">${Array.from({length:12},(_,i)=>`<option value="${i+1}"${c.maxInst===i+1?' selected':''}>${i+1}x</option>`).join('')}</select></label>
  <label>Valor mínimo da parcela (R$)<input id="pay-min" inputmode="decimal" value="${(c.minParcel/100).toFixed(2).replace('.',',')}"></label></div></section>
  <div id="pay-machines">${c.machines.map(mcard).join('')}</div>
  <p>${btn('Adicionar outra maquininha','Pay.addMachine()','plus','secondary small')}</p>
  <section class="pay-sim"><h3>Simulador</h3><label>Valor da consulta (R$)<input id="pay-sim-v" inputmode="decimal" value="300,00" oninput="Pay.sim()"></label><div id="pay-sim-out"></div></section>`,
  `${btn('Fechar','closeModal()','x','secondary')}${btn('Salvar taxas','Pay.save()','check','')}`,true);Pay.sim()}
 function read(){const c=cfg(),next={...c};next.freeUpTo=+document.getElementById('pay-free').value;next.beyond=document.getElementById('pay-beyond').value;next.monthly=num(document.getElementById('pay-monthly').value);next.maxInst=+document.getElementById('pay-max').value;next.minParcel=Math.round(num(document.getElementById('pay-min').value)*100);
  next.machines=[...document.querySelectorAll('.pay-m')].map(el=>{const g=f=>el.querySelector(`[data-f="${f}"]`).value;return {id:el.dataset.m,name:g('name').trim()||'Maquininha',debit:num(g('debit')),pix:num(g('pix')),credit:Array.from({length:12},(_,i)=>num(g('c'+i)))}});return next}
 async function save(){const n=read();if(n.machines.some(m=>[m.debit,m.pix,...m.credit].some(x=>x>30)))return toast('Confira as taxas: há valores acima de 30%.');state.profile.pay=n;await persist('Taxas de maquininha atualizadas','Pagamentos');closeModal();render();toast('Taxas salvas')}
 function sim(){const el=document.getElementById('pay-sim-out');if(!el)return;const n=read(),old=state.profile.pay;state.profile.pay=n;const a=Math.round(num(document.getElementById('pay-sim-v').value)*100);el.innerHTML=a?table(a,n.machines[0].id):'<p class="small">Informe um valor.</p>';state.profile.pay=old}
 function addMachine(){state.profile.pay=read();state.profile.pay.machines.push({id:'m'+Date.now().toString(36),name:'Nova maquininha',debit:1.5,pix:0,credit:[3.2,4.5,5.1,5.7,6.3,6.9,7.6,8.2,8.8,9.4,10,10.6]});open()}
 function removeMachine(id){state.profile.pay=read();state.profile.pay.machines=state.profile.pay.machines.filter(m=>m.id!==id);open()}
 /* ---- na hora de receber ---- */
 const cur={};
 function box(id){const t=state.transactions.find(x=>x.id===id),f=document.getElementById('active-form'),b=document.getElementById('pay-box');if(!t||!f||!b)return;const method=f.method.value,c=cfg();
  if(!['Cartão de crédito','Cartão de débito','Pix'].includes(method)){b.innerHTML='';return}
  const mid=f.machine?f.machine.value:c.machines[0].id,credit=method==='Cartão de crédito',keep=f.inst?+f.inst.value:1;
  const opts=credit?options(t.amount,mid):[calc(t.amount,method,1,mid)],n=opts.some(o=>o.n===keep)?keep:1,o=calc(t.amount,method,n,mid);
  b.innerHTML=`${c.machines.length>1?`<label>Maquininha<select name="machine" onchange="Pay.box('${id}')">${c.machines.map(m=>`<option value="${esc(m.id)}"${m.id===mid?' selected':''}>${esc(m.name)}</option>`).join('')}</select></label>`:`<input type="hidden" name="machine" value="${esc(mid)}">`}
  ${credit?`<label>Parcelas<select name="inst" onchange="Pay.box('${id}')">${opts.map(x=>`<option value="${x.n}"${x.n===n?' selected':''}>${esc(label(x,t.amount))}</option>`).join('')}</select></label>`:'<input type="hidden" name="inst" value="1">'}
  <div class="pay-sum"><div><span>Cliente paga</span><b>${credit&&o.n>1?o.n+'x de '+money(o.parcela):money(o.total)}</b><small>${credit&&o.n>1?'Total '+money(o.total):''}${o.extra?' · acréscimo de '+money(o.extra):o.n>1?' · sem juros':''}</small></div><div><span>Taxa da maquininha</span><b class="out">${money(o.fee)}</b><small>${o.rate.toFixed(2).replace('.',',')}%</small></div><div><span>Você recebe líquido</span><b class="in">${money(o.net)}</b></div></div>
  ${credit?`<details class="pay-more"><summary>Ver todas as opções de parcelamento</summary>${table(t.amount,mid)}</details><p>${btn('Enviar opções ao cliente (WhatsApp)',`Pay.wa('${id}')`,'send','secondary wa small')}</p>`:''}`}
 function receive(id){const t=state.transactions.find(x=>x.id===id);if(!t)return;
  formDialog('Receber',`<div class="full"><b>${esc(t.description)}</b><p class="small">${esc(patient(t.patientId)?.name||'Consultório')} · vencimento ${date(t.due)} · <b>${money(t.amount)}</b></p></div><label>Data do recebimento<input type="date" name="paidAt" value="${T}" max="${T}" required></label><label>Forma de pagamento<select name="method" onchange="Pay.box('${id}')">${['Pix','Dinheiro','Cartão de débito','Cartão de crédito','Transferência','Boleto'].map(x=>`<option${x===(t.method||'Pix')?' selected':''}>${x}</option>`).join('')}</select></label><div id="pay-box" class="full"></div><div class="field-note full">Ao confirmar, a situação muda para Pago e o valor entra em Recebido no mês da data informada. Nos cartões, o valor líquido considera a taxa cadastrada em Configurações › Maquininhas e parcelamento.</div>`,`Pay.saveReceive(this,'${id}')`,true);box(id)}
 async function saveReceive(f,id){const v=formValues(f),t=state.transactions.find(x=>x.id===id);if(!v.paidAt||v.paidAt>T)return formError('Informe uma data de hoje ou anterior.');
  const card=['Cartão de crédito','Cartão de débito','Pix'].includes(v.method),o=card?calc(t.amount,v.method,+(v.inst||1),v.machine):null;
  Object.assign(t,{status:'Pago',paidAt:v.paidAt,method:v.method});
  if(o){Object.assign(t,{installments:o.n,installmentValue:o.parcela,chargedTotal:o.total,fee:o.fee,net:o.net,machine:o.machine})}else{delete t.installments;delete t.installmentValue;delete t.chargedTotal;delete t.fee;delete t.net;delete t.machine}
  await persist('Recebimento registrado',t.description);closeModal();render();toast(o?`Recebimento registrado · líquido ${money(o.net)}`:'Recebimento registrado')}
 function text(amount,who){const rows=options(amount,cfg().machines[0].id);return Msg.payOpts(amount,who?{name:who}:null,rows)}
 function wa(id){const t=state.transactions.find(x=>x.id===id),p=patient(t.patientId),f=document.getElementById('active-form'),mid=f&&f.machine?f.machine.value:'';shareDialog(p||{},Msg.payOpts(t.amount,p,options(t.amount,mid)))}
 Billing.receive=receive;Billing.saveReceive=saveReceive;
 return {cfg,calc,options,table,open,save,sim,addMachine,removeMachine,box,receive,saveReceive,wa,text,_defaults:defaults};
})();
