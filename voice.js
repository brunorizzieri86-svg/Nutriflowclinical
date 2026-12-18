'use strict';
const MeasureVoice=(()=>{
const words='zero um dois tres quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove'.split(' ');
const num=Object.fromEntries(words.map((w,i)=>[w,i]));
Object.assign(num,{uma:1,duas:2,catorze:14,vinte:20,trinta:30,quarenta:40,cinquenta:50,sessenta:60,setenta:70,oitenta:80,noventa:90,cem:100,cento:100,duzentos:200,trezentos:300,quatrocentos:400,quinhentos:500,seiscentos:600,setecentos:700,oitocentos:800,novecentos:900,mil:1000});
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9.,%]+/g,' ').trim();
const names={weight:'peso corporal|peso',height:'altura|estatura',waist:'cintura',abdomen:'abdomen|abdominal',chest:'torax|peitoral',hip:'quadril',arm:'braco direito|braco',thigh:'coxa',calf:'panturrilha',mass:'massa muscular em quilos|massa muscular',fatFold:'gordura por dobras|gordura de dobras|gordura nas dobras|gordura dobras|percentual de gordura por dobras',fatBia:'gordura por bioimpedancia|gordura bioimpedancia|gordura bia|gordura da bioimpedancia|percentual de gordura por bioimpedancia',muscle:'musculo esqueletico',visceral:'gordura visceral',bodyAge:'idade corporal',basal:'metabolismo basal',foldChest:'dobra toracica',foldAx:'dobra axilar media',foldBack:'dobra subescapular',foldTri:'dobra tricipital',foldBi:'dobra bicipital',foldHip:'dobra suprailiaca|dobra supra iliaca',foldAb:'dobra abdominal',foldLeg:'dobra da coxa|dobra coxa'};
const lookup=Object.fromEntries(Object.entries(names).flatMap(([k,s])=>s.split('|').map(n=>[n,k])));
const pattern=new RegExp('\\b('+Object.keys(lookup).sort((a,b)=>b.length-a.length).join('|')+')\\b','g');
function number(s){
 if(/^\d+$/.test(s))return s;
 const parts=s.split(/\s+/).filter(x=>x!=='e');if(!parts.length||parts.some(x=>!Object.hasOwn(num,x)))return null;
 if(parts.every(x=>num[x]<10))return parts.map(x=>num[x]).join('');
 let sum=0,last=Infinity;
 for(const part of parts){const n=num[part];if(n===1000){sum=(sum||1)*1000;last=1000;continue}if(n>=last)return null;sum+=n;last=n}
 return String(sum)
}
function parse(text){
 const s=normalize(text).replace(/(\d),(\s*)(?=\d)/g,'$1.').replace(/\bvirgula\b/g,'.');
 const matches=Array.from(s.matchAll(pattern));
 const items=matches.map((match,i)=>{
  const k=lookup[match[1]],m=Metrics.inputs.find(m=>m[0]===k);
  let raw=s.slice(match.index+match[0].length,matches[i+1]?.index).trim().replace(/^[, ]+|[, .]+$/g,'').replace(/^(?:de |e |igual a )/,'').replace(/ e$/,'');
  const unit=raw.match(/\s*(kg|quilos?|quilogramas?|cm|centimetros?|mm|milimetros?|metros?|m|%|por cento|anos?|kcal|calorias?)$/);
  const u=unit?.[1]||'';
  if(unit)raw=raw.slice(0,unit.index).trim();
  if(k==='height')raw=raw.replace(/^(um|1)\s*metros?\s+(?:e )?/,'1.');
  const parts=raw.split('.').map(x=>number(x.trim()));
  let n=parts.includes(null)||parts.length>2?NaN:Number(parts.join('.'));
  const fromCm=k==='height'&&(n>=30||u==='cm'||u.startsWith('centimetro'))&&!raw.startsWith('1.');
  if(fromCm)n=+(n/100).toFixed(3);
  const units={kg:/^(kg|quilos?|quilogramas?)$/,cm:/^(cm|centimetros?)$/,mm:/^(mm|milimetros?)$/,m:/^(m|metros?|cm|centimetros?)$/,'%':/^(%|por cento)$/,anos:/^anos?$/,'kcal/dia':/^(kcal|calorias?)$/};
  if(u&&!units[m[2]]?.test(u))n=NaN;
  return {k,m,n,raw}
 });
 return items.map(x=>({...x,repeat:items.filter(z=>z.k===x.k).length>1}))
}
function panel(){return `<div class="full voice-box"><b>${I('mic',18)} Avaliação por voz</b><p>Diga o nome de cada medida e o valor. Exemplo: “Peso 74 vírgula 8, altura 170 centímetros, cintura 81, gordura por bioimpedância 29 vírgula 6”.</p><label class="check-item"><input type="checkbox" id="voice-consent">Tenho autorização para usar o serviço de voz do navegador, que pode enviar áudio para processamento externo.</label><textarea id="measure-words" rows="3" placeholder="Dite, digite ou cole as medidas aqui" oninput="MeasureVoice.invalidate()"></textarea><div class="row wrap">${btn('Ditar medidas',"dictate('measure-words',true)",'mic','small')}${btn('Parar','stopDictation()','close','secondary small')}${btn('Conferir medidas','MeasureVoice.review()','check','secondary small')}</div><small id="voice-status" role="status">A gravação só começa ao tocar em Ditar medidas.</small><div id="measure-review"></div></div>`}
const get=id=>document.getElementById(id);
function invalidate(){const box=get('measure-review');if(box)box.innerHTML=''}
function review(){
 if(activeRecorder){toast('Pare o ditado antes de conferir.');return}
 const data=parse(get('measure-words').value),form=get('active-form');
 get('measure-review').innerHTML=data.length?`<p>Confira também o texto original. Somente os itens marcados serão aplicados. Valores já preenchidos exigem seleção.</p>`+data.map(({k,m,n,repeat})=>{
 const el=form.elements[k],probe=el.cloneNode();probe.value=String(n);
 if(!Number.isFinite(n)||repeat||!probe.checkValidity())return `<p class="voice-error">${m[1]} · ${repeat?'repetida':'valor ou unidade inválida'}. Corrija o texto.</p>`;
 return `<label class="check-item"><input type="checkbox" data-key="${k}" value="${n}" ${el.value?'':'checked'}>${m[1]} · ${el.value?E(el.value)+' → ':''}${B(n,m[3])} ${m[2]}</label>`
 }).join('')+btn('Aplicar selecionadas','MeasureVoice.apply()','check','small'):'<p>Nenhuma medida reconhecida. Confira o nome e o valor.</p>'
}
function apply(){
 const form=get('active-form'),items=document.querySelectorAll('#measure-review input:checked');
 if(!items.length)return toast('Selecione as medidas que deseja aplicar.');
 items.forEach(el=>form.elements[el.dataset.key].value=el.value);
 invalidate();get('measure-words').value='';compare();get('voice-status').textContent=items.length+' medidas aplicadas. Confira os valores antes de salvar.'
}
function compare(){
 const form=get('active-form'),box=get('measure-comparison');if(!form||!box)return;
 const v=formValues(form),previous=Metrics.rows(box.dataset.pid).filter(e=>e.id!==box.dataset.id&&e.date<=v.date).at(-1);
 box.innerHTML=Metrics.table([v],previous)
}
return {parse,panel,review,apply,compare,invalidate}
})();
