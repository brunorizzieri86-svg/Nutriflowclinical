'use strict';
/* Presentation layer only. Existing forms, calculations, imports and sync remain authoritative. */
const Layout=(()=>{
 function greet(){
  const name=state?.profile?.name||Access.user()?.user_metadata?.name||'';
  document.querySelectorAll('[data-greeting]').forEach(el=>el.textContent=localGreeting(name));
 }
 function weekly(){
  if(view!=='agenda'||period!=='Semana')return;
  const main=document.getElementById('main'),start=bounds(agendaDay,'Semana')[0],days=Array.from({length:7},(_,i)=>AD(start,i));
  const items=state.appointments.filter(a=>days.includes(a.date)&&(!dayStatus||(dayStatus==='Ativas'?a.status!=='Cancelada':a.status===dayStatus)));
  // Honor arbitrary appointment times and durations; include early/late appointments in the visible range.
  const minute=a=>Number(a.time.slice(0,2))*60+Number(a.time.slice(3,5));
  const from=Math.min(480,...items.map(a=>Math.floor(minute(a)/60)*60));
  const to=Math.max(1080,...items.map(a=>Math.ceil((minute(a)+Number(a.duration))/60)*60));
  const ticks=Array.from({length:(to-from)/60+1},(_,i)=>from+i*60);
  const hh=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  const axis=`<div class="week-axis"><div class="week-day-label">Horário</div><div class="week-times" style="height:${to-from}px">${ticks.map(t=>`<span style="top:${t-from}px">${hh(t)}</span>`).join('')}</div></div>`;
  const cols=days.map(d=>`<div class="week-day ${d===T?'week-today':''}"><button class="week-day-label" onclick="Phone.day('${d}')"><small>${D(d,{weekday:'short'}).replace('.','')}</small><b>${D(d,{day:'2-digit',month:'2-digit'})}</b></button><div class="week-slots" style="height:${to-from}px">${items.filter(a=>a.date===d).map(a=>`<button class="week-appointment" data-status="${E(a.status)}" style="top:${minute(a)-from}px;min-height:${Math.max(28,Number(a.duration)-3)}px;height:${Math.max(28,Number(a.duration)-3)}px" onclick="appointmentForm('${a.id}')" aria-label="${E(patient(a.patientId)?.name)} · ${a.time} · ${E(a.status)}"><b>${E(a.time)} · ${E(patient(a.patientId)?.name||'Paciente')}</b><small>${E(a.type)}</small><span>${E(a.status)}</span></button>`).join('')}</div></div>`).join('');
  const box=document.createElement('section');box.className='layout-week card';box.setAttribute('aria-label','Agenda semanal');box.innerHTML=`<div class="week-toolbar"><strong>${items.filter(a=>a.status!=='Cancelada').length} atendimentos na semana</strong><span>Selecione um atendimento para editar · todos os dias incluídos</span></div><div class="week-scroll"><div class="week-grid">${axis}${cols}</div></div>`;
  main.querySelector('.monthview')?.before(box);
  main.classList.add('has-week-grid');
 }
 function paint(){
  if(!document.getElementById('main'))return;
  const heading=document.querySelector('.view-home .pagehead h1');
  if(heading){heading.setAttribute('data-greeting','');const p=document.querySelector('.view-home .pagehead-copy p');if(p)p.textContent='Seu dia, seus pacientes e os próximos cuidados em um só lugar.'}
  const mobile=document.querySelector('.ph-intro p');if(mobile){mobile.setAttribute('data-greeting','')}
  const label=document.querySelector('.account-label');if(label)label.title=state.profile.name||'Meu consultório';
  document.querySelectorAll('button[onclick]').forEach(b=>{
   const a=b.getAttribute('onclick')||'',txt=b.textContent;
   if(/reportForm|ReportHub|pdf\(|\.pdf\(|\.receipt|receiptPDF|printPDF|portfolioPDF|downloadPDF|evolutionPDF|resultPDF|financialReport|receiptDoc|portfolioPDF/.test(a)&&/PDF|Recibo|Portfólio|Relatório/.test(txt))b.classList.add('pdf-action');
   if(/share|Share|Contact|WhatsApp|whats/i.test(a)&&/WhatsApp/.test(txt))b.classList.add('whatsapp-action');
  });
  if(view==='finance'){
   const main=document.getElementById('main'),tabs=main.querySelector('.fin-tabs'),toolbar=main.querySelector(':scope>.toolbar'),summary=main.querySelector('.balances'),jump=main.querySelector('.receivable-jump');
   if(tabs&&toolbar){tabs.after(toolbar);if(summary){toolbar.after(summary);if(jump)summary.after(jump)}}
  }
  weekly();greet();
 }
 window.addEventListener('nf-render',paint);
 // Re-evaluate greeting when an open session returns or the hour changes.
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&typeof state!=='undefined'&&state)greet()});
 setInterval(()=>{if(typeof state!=='undefined'&&state&&!document.hidden)greet()},60000);
 return {paint,greet};
})();
