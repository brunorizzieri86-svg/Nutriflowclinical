'use strict';
/* Mensagens de WhatsApp: texto organizado (negrito, blocos, ícones) e assinatura sempre
   com o nome e o CRN preenchidos no Perfil da nutricionista. */
const Msg=(()=>{
 const m=v=>N.money(v),d=v=>N.date(v);
 const first=p=>((p&&p.name)||'').trim().split(' ')[0];
 const hi=p=>`Olá${first(p)?', '+first(p):''}! 👋`;
 const sign=()=>{const pr=state.profile||{},c=pr.registration?`CRN-${pr.region||''} ${pr.registration}`.replace('- ','-').trim():'';const n=(pr.name||'').trim();return [n?`*${n}*`:'',c].filter(Boolean).join(' · ')};
 const end=(...a)=>{const s=sign();return a.filter(x=>x!==null&&x!==undefined&&x!==false).join('\n').replace(/\n{3,}/g,'\n\n')+(s?'\n\n'+s:'')};
 const weekday=iso=>{try{return new Date(iso+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'long'})}catch(e){return''}};
 const days=(a,b)=>Math.round((new Date(a+'T12:00:00')-new Date(b+'T12:00:00'))/864e5);
 function charge(t,p){
  const diff=days(N.TODAY,t.due),when=diff===0?' (hoje)':diff===-1?' (amanhã)':diff>0?` (há ${diff} dia${diff>1?'s':''})`:'';
  return end(hi(p),'',diff>0?'Passando para lembrar, com todo o carinho, de um pagamento que ficou em aberto:':'Passando para lembrar de um pagamento:','',
   `🧾 *${t.description}*`,`💰 *Valor:* ${m(t.amount)}`,`📅 *${diff>0?'Venceu em':'Vencimento'}:* ${d(t.due)}${when}`,t.method?`💳 *Forma combinada:* ${t.method}`:null,'',
   'Se você já pagou, é só desconsiderar. 😊','Qualquer dúvida, estou à disposição!')}
 function appt(a,p){
  return end(hi(p),'','Sua consulta está agendada:','',`🗓️ *Data:* ${weekday(a.date)}, ${d(a.date)}`.replace(': ,',': '),`🕑 *Horário:* ${a.time}`,`📍 *Local:* ${a.location||'a confirmar'}`,a.type?`📋 *Tipo:* ${a.type}`:null,'',
   'Pode me confirmar a sua presença? ✅','Se precisar remarcar, é só me avisar.')}
 const contact=p=>end(hi(p),'','Como está o seu acompanhamento nutricional? 🥗','Conte para mim como estão as refeições e a rotina, e se surgiu alguma dúvida.');
 const doc=(p,title,date)=>end(hi(p),'',`Preparei o seu documento: *${title}* (${d(date)}) 📄`,'','O PDF segue em anexo, com as orientações para acompanhar.','Qualquer dúvida na hora de colocar em prática, me chame!');
 function quote(q,p,name,total,inst,valid,perInst){
  return end(`Olá${name?', '+name:''}! 👋`,'','Preparei a sua proposta de atendimento nutricional:','',`📋 *Proposta ${q.number}*`,`💰 *Total:* ${m(total)}`,inst>1?`💳 *Em ${inst}x de* ${m(perInst)}`:null,`⏳ *Válida até:* ${valid?d(valid):'a combinar'}`,'',
   'O PDF segue em anexo para você avaliar.','Fico à disposição para tirar qualquer dúvida! 🙂')}
 function evo(p,since,lines){return end(hi(p),'',`Veja como está a sua evolução 📈`,`*Desde ${since}:*`,'',...lines,'','Parabéns pelo esforço! 👏','Vou te mostrar os gráficos na próxima consulta.')}
 function result(p,cur,base,span,lines,notes){return end(hi(p),'',`Resultado da sua avaliação de *${cur}* 📊`,`Comparando com ${base} (${span}):`,'',...lines,'',notes?`📝 ${notes}`:null,notes?'':null,'Te explico tudo com calma na consulta. 😊')}
 const mark=ch=>ch&&ch.flat?'➖':ch&&ch.tone==='good'?'✅':ch&&ch.tone==='warn'?'⚠️':'';
 function payOpts(amount,p,rows){
  return end(`Olá${first(p)?', '+first(p):''}! 👋`,'',`Veja as formas de pagamento para *${m(amount)}*:`,'',`💚 *Pix, dinheiro ou débito:* ${m(amount)} à vista`,'',`💳 *Cartão de crédito:*`,...rows.map(o=>`   • ${o.n}x de ${m(o.parcela)}${o.free?' (sem juros)':' (total '+m(o.total)+')'}`))}
 function receipt(t,p){return end(`Olá${first(p)?', '+first(p):''}! ✅`,'',`Recebi o seu pagamento de *${m(t.amount)}* 🙏`,`🧾 ${t.description}`,`📅 ${d(t.paidAt||t.due)}${t.method?' · '+t.method:''}`,'','Muito obrigada! O recibo segue em anexo.')}
 return {charge,appt,contact,doc,quote,evo,result,mark,payOpts,receipt,sign};
})();
