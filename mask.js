/* Máscaras de campo: dinheiro (R$), telefone, CPF, CNPJ, RG, CEP.
   Atua por delegação de eventos, então vale para qualquer formulário (inclusive os que abrem depois).
   Os formulários continuam recebendo valores "limpos" (ex.: 1234.56) no envio — nada muda nos salvamentos. */
(()=>{
const dg=s=>String(s==null?'':s).replace(/\D/g,'');
const fmt={
 phone(s){let d=dg(s);if(d.length>11&&d.startsWith('55'))d=d.slice(2);d=d.slice(0,11);
  if(d.length<=2)return d.length?'('+d:'';
  if(d.length<=6)return`(${d.slice(0,2)}) ${d.slice(2)}`;
  if(d.length<=10)return`(${d.slice(0,2)}) ${d.slice(2,6)}-${d.slice(6)}`;
  return`(${d.slice(0,2)}) ${d.slice(2,7)}-${d.slice(7)}`},
 cep(s){const d=dg(s).slice(0,8);return d.length>5?d.slice(0,5)+'-'+d.slice(5):d},
 cpf(s){const d=dg(s).slice(0,11);return d.replace(/^(\d{3})(\d)/,'$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/,'$1.$2.$3').replace(/\.(\d{3})(\d)/,'.$1-$2')},
 cnpj(s){const d=dg(s).slice(0,14);return d.replace(/^(\d{2})(\d)/,'$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/,'$1.$2.$3').replace(/\.(\d{3})(\d)/,'.$1/$2').replace(/(\d{4})(\d)/,'$1-$2')},
 rg(s){const t=String(s||'').toUpperCase().replace(/[^0-9X]/g,'').slice(0,9);
  return t.replace(/^(\d{2})(\d)/,'$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/,'$1.$2.$3').replace(/\.(\d{3})(\d)/,'.$1-$2')},
 money(s){const d=dg(s).replace(/^0+(?=\d)/,'');if(!d)return'';const p=d.padStart(3,'0'),i=p.slice(0,-2).replace(/\B(?=(\d{3})+(?!\d))/g,'.');return i+','+p.slice(-2)}
};
const MONEY_NAME=/^(amount|value|price|entry|cost|fee|total)$/;
function kind(el){
 if(!el||el.tagName!=='INPUT')return'';
 if(el.dataset.mask)return el.dataset.mask;
 const n=el.name||'',al=el.getAttribute('aria-label')||'',oc=el.getAttribute('onchange')||'';
 let k='';
 if(/^(phone|whats|whatsapp|telefone|celular)$/i.test(n))k='phone';
 else if(/^cep$/i.test(n))k='cep';
 else if(/^cpf$/i.test(n))k='cpf';
 else if(/^cnpj$/i.test(n))k='cnpj';
 else if(/^rg$/i.test(n))k='rg';
 else if(el.type==='number'&&(MONEY_NAME.test(n)||/^Valor/i.test(al)||/Quotes\.(item|set)\([^)]*'(price|discount)'/.test(oc)))k='money';
 else if(el.type==='number'&&el.step==='0.01'&&/R\$/.test(el.closest('label')?.textContent||''))k='money';
 if(k)el.dataset.mask=k;return k}
function valid(k,el){
 const d=dg(el.value);let msg='';
 if(k==='cpf'&&d){msg=d.length!==11||!cpfOk(d)?'CPF inválido — confira os números.':''}
 if(k==='cnpj'&&d){msg=d.length!==14||!cnpjOk(d)?'CNPJ inválido — confira os números.':''}
 if(k==='cep'&&d){msg=d.length!==8?'CEP incompleto (8 números).':''}
 if(k==='phone'&&d){msg=d.length<10?'Telefone incompleto — informe DDD e número.':''}
 if(k==='money'){const n=num(el.value),mn=el.dataset.min,mx=el.dataset.max;
  if(el.value&&mn!==undefined&&n<Number(mn))msg='Informe um valor de '+fmt.money(String(Math.round(Number(mn)*100)))+' ou mais.';
  else if(el.value&&mx!==undefined&&n>Number(mx))msg='Valor acima do permitido.'}
 el.setCustomValidity(msg)}
function cpfOk(d){if(/^(\d)\1+$/.test(d))return false;for(let t=9;t<11;t++){let s=0;for(let i=0;i<t;i++)s+=d[i]*(t+1-i);if((s*10%11)%10!=d[t])return false}return true}
function cnpjOk(d){if(/^(\d)\1+$/.test(d))return false;const w=[5,4,3,2,9,8,7,6,5,4,3,2];for(let t=12;t<14;t++){let s=0;for(let i=0;i<t;i++)s+=d[i]*(t===12?w[i]:[6,...w][i]);const r=s%11,v=r<2?0:11-r;if(v!=d[t])return false}return true}
const num=v=>{const s=String(v||'').trim();if(!s)return NaN;return /,/.test(s)?Number(s.replace(/\./g,'').replace(',','.')):Number(s)};
function prep(el){const k=kind(el);if(!k)return'';
 if(el.dataset.mDone)return k;el.dataset.mDone='1';
 if(k==='money'){if(el.min!=='')el.dataset.min=el.min;if(el.max!=='')el.dataset.max=el.max;
  const v=el.value;el.removeAttribute('min');el.removeAttribute('max');el.removeAttribute('step');
  try{el.type='text'}catch(e){}
  el.inputMode='numeric';el.autocomplete='off';
  if(v!==''&&!isNaN(Number(v)))el.value=fmt.money(String(Math.round(Number(v)*100)));
  if(!el.placeholder)el.placeholder='0,00'}
 else{el.inputMode=k==='rg'?'text':'numeric';el.autocomplete='off';
  const ph={phone:'(11) 91234-5678',cep:'00000-000',cpf:'000.000.000-00',cnpj:'00.000.000/0000-00',rg:'00.000.000-0'}[k];if(ph&&!el.placeholder)el.placeholder=ph;
  if(el.value)el.value=fmt[k](el.value)}
 valid(k,el);return k}
function scan(root){(root||document).querySelectorAll?.('input').forEach(prep)}
document.addEventListener('input',e=>{const el=e.target,k=prep(el);if(!k||e.isComposing)return;
 const before=el.value,pos=el.selectionStart,digitsBefore=k==='rg'?0:dg(before.slice(0,pos)).length;
 const out=fmt[k](before);if(out!==before){el.value=out;
  if(k!=='money'&&document.activeElement===el){let c=0,p=0;while(p<out.length&&c<digitsBefore){if(/\d/.test(out[p]))c++;p++}try{el.setSelectionRange(p,p)}catch(x){}}
  else if(document.activeElement===el)try{el.setSelectionRange(out.length,out.length)}catch(x){}}
 valid(k,el)},true);
/* No envio e no "onchange" inline, o campo de dinheiro entrega número limpo (1234.56) ao salvamento. */
const stash=new Map();
function clean(el){if(el.dataset?.mask==='money'&&el.value&&!stash.has(el)){const n=num(el.value);if(!isNaN(n)){stash.set(el,el.value);el.value=n.toFixed(2)}}}
function restore(){stash.forEach((v,el)=>{if(el.isConnected&&/^-?\d+(\.\d+)?$/.test(el.value))el.value=v});stash.clear()}
document.addEventListener('submit',e=>{e.target.querySelectorAll('input[data-mask=money]').forEach(clean);
 setTimeout(restore,0)},true);
document.addEventListener('change',e=>{if(e.target.dataset?.mask==='money'){clean(e.target);setTimeout(restore,0)}},true);
document.addEventListener('focusin',e=>{prep(e.target);if(e.target.dataset?.mask==='money')try{e.target.select()}catch(x){}});
const mo=new MutationObserver(m=>{for(const r of m)r.addedNodes.forEach(n=>{if(n.nodeType===1){if(n.tagName==='INPUT')prep(n);else scan(n)}})});
const start=()=>{scan(document);mo.observe(document.body,{childList:true,subtree:true})};
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',start):start();
window.Mask={fmt,num,scan,cpfOk,cnpjOk};
})();
