'use strict';
/* Evolução visual para o paciente: curvas juntas, faixas de referência, antes e depois, PDF e WhatsApp. */
const Progress=(()=>{
 const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const fmt=(n,d=1)=>Number(n).toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
 const dshort=iso=>{const [y,m,d]=iso.split('-');return d+'/'+m+'/'+y.slice(2)};
 const MON=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
 const dmon=iso=>{const [y,m]=iso.split('-');return MON[+m-1]+'/'+y.slice(2)};
 /* k, nome, unidade, casas, melhor direção, cor */
 const MET=[
  ['weight','Peso','kg',1,'down','#1f6feb'],['bmi','IMC','',1,'down','#1864ab'],
  ['waist','Cintura','cm',0,'down','#e8590c'],['abdomen','Abdômen','cm',0,'down','#f08c00'],['hip','Quadril','cm',0,'down','#5f3dc4'],['thigh','Coxa','cm',0,'down','#364fc7'],['arm','Braço','cm',0,'down','#2b8a3e'],['chest','Tórax','cm',0,'down','#868e96'],
  ['fatFold','Gordura (dobras)','%',1,'down','#c2255c'],['fatBia','Gordura (bioimpedância)','%',1,'down','#9c36b5'],
  ['muscle','Músculo esquelético','%',1,'up','#12805c'],['mass','Massa muscular','kg',1,'up','#0b7285'],
  ['visceral','Gordura visceral','nível',0,'down','#8d5524'],['bodyAge','Idade corporal','anos',0,'down','#a61e4d'],['basal','Metabolismo basal','kcal',0,'up','#495057'],
  ['whr','Cintura / quadril','',2,'down','#d6336c']
 ];
 const FOLD=[['foldChest','Dobra torácica'],['foldAx','Dobra axilar'],['foldBack','Dobra subescapular'],['foldTri','Dobra tricipital'],['foldBi','Dobra bicipital'],['foldHip','Dobra suprailíaca'],['foldAb','Dobra abdominal'],['foldLeg','Dobra coxa']];
 FOLD.forEach(([k,n],i)=>MET.push([k,n,'mm',0,'down',['#fa5252','#d9480f','#e67700','#5c940d','#2f9e44','#0c8599','#1971c2','#6741d9'][i]]));
const PAL={weight:'#2f5dda',bmi:'#20406f',waist:'#ed621d',abdomen:'#d09011',hip:'#610eaa',thigh:'#1da7ed',arm:'#0b8423',chest:'#8c949c',fatFold:'#ed1d99',fatBia:'#791573',muscle:'#206f4f',mass:'#22bfb4',visceral:'#6f3520',bodyAge:'#9c1c1c',basal:'#6f6f20',whr:'#ae325c',foldChest:'#ed1d46',foldAx:'#c86e41',foldBack:'#8baa0e',foldTri:'#11d011',foldBi:'#1d1ded',foldHip:'#ed1ded',foldAb:'#11d083',foldLeg:'#151c79'};
 MET.forEach(m=>{if(PAL[m[0]])m[5]=PAL[m[0]]});
 const M=Object.fromEntries(MET.map(m=>[m[0],m]));
 const PRESETS={emag:['Emagrecimento',['weight','waist','fatFold','fatBia']],magra:['Massa magra',['muscle','mass','fatFold','fatBia']],medidas:['Medidas do corpo',['waist','abdomen','hip','thigh','arm','chest']],dobras:['Dobras',FOLD.map(f=>f[0])],saude:['Saúde',['visceral','bodyAge','bmi','whr']]};
 const CATS=[['all','Todas',null],['basico','Peso e IMC',['weight','bmi']],['medidas','Medidas do corpo',['waist','abdomen','hip','thigh','arm','chest','whr']],['dobras','Dobras',FOLD.map(f=>f[0])],['comp','Gordura e músculo',['fatFold','fatBia','muscle','mass']],['saude','Saúde',['visceral','bodyAge','basal','bmi']]];
 const st={view:'lines',vb:{unit:'pct',sort:'chg'},vr:{cmp:'first'},vc:{src:'auto',n:8},vt:{show:'sel'},cat:'all',pid:'',sel:['weight','waist','fatFold'],mode:'rel',range:'all',a:'',b:'',pick:-1};
 /* ---------- dados ---------- */
 const list=pid=>state.evaluations.filter(e=>e.patientId===pid).sort((a,b)=>a.date.localeCompare(b.date));
 function val(e,k){
  if(!e)return null;
  if(k==='whr')return e.waist>0&&e.hip>0?e.waist/e.hip:null;
  if(k==='bmi')return e.weight>0&&e.height>0?e.weight/(e.height*e.height):null;
  const v=e[k];return v===''||v==null||!Number.isFinite(+v)||+v===0&&k!=='visceral'?null:+v;
 }
 const cut=(a,r)=>{if(r==='all'||!a.length)return a;const last=new Date(a[a.length-1].date),days=r==='1y'?365:r==='6m'?183:92,lim=new Date(last.getTime()-days*864e5).toISOString().slice(0,10);return a.filter(e=>e.date>=lim)};
 const serie=(a,k)=>a.map(e=>({date:e.date,t:new Date(e.date+'T12:00:00').getTime(),v:val(e,k)})).filter(x=>x.v!==null);
 const ageOf=p=>{if(!p?.birth)return null;const b=new Date(p.birth),n=new Date();let y=n.getFullYear()-b.getFullYear();if(n<new Date(n.getFullYear(),b.getMonth(),b.getDate()))y--;return y>0&&y<120?y:null};
 const sexOf=p=>p?.sex==='F'?'F':p?.sex==='M'?'M':'';
 /* ---------- faixas de referência ---------- */
 /* zonas: [limite superior, rótulo, tom]; tons: low, ok, warn, high */
 const TONE={low:'#6c9bd1',ok:'#2f9e6e',warn:'#f2b134',high:'#e8790b'};
 function band(arr,i){return arr[i<0?0:Math.min(i,arr.length-1)]}
 function ref(k,p){
  const sex=sexOf(p),age=ageOf(p),ai=age==null?0:age<40?0:age<60?1:2;
  if(k==='bmi')return {lo:15,hi:40,z:[[18.5,'abaixo do peso','low'],[25,'faixa ideal','ok'],[30,'sobrepeso','warn'],[99,'obesidade','high']],note:'Referência da OMS para adultos.'};
  if(k==='visceral')return {lo:0,hi:20,z:[[10,'faixa ideal','ok'],[15,'alta','warn'],[99,'muito alta','high']],note:'Nível de 1 a 9 é considerado normal.'};
  if(k==='whr'&&sex)return {lo:.6,hi:1.1,z:sex==='F'?[[.85,'faixa ideal','ok'],[.9,'atenção','warn'],[9,'alta','high']]:[[.9,'faixa ideal','ok'],[1,'atenção','warn'],[9,'alta','high']],note:'Relação entre cintura e quadril (OMS).'};
  if(k==='waist'&&sex)return {lo:55,hi:130,z:sex==='F'?[[80,'faixa ideal','ok'],[88,'atenção','warn'],[999,'risco aumentado','high']]:[[94,'faixa ideal','ok'],[102,'atenção','warn'],[999,'risco aumentado','high']],note:'Circunferência da cintura (OMS/IDF).'};
  if((k==='fatBia'||k==='fatFold')&&sex){
   const t=sex==='F'?[[21,33,39],[23,34,40],[24,36,42]][ai]:[[8,20,25],[11,22,28],[13,25,30]][ai];
   return {lo:Math.max(2,t[0]-8),hi:t[2]+12,z:[[t[0],'abaixo do ideal','low'],[t[1],'faixa ideal','ok'],[t[2],'acima do ideal','warn'],[99,'muito acima','high']],note:'Faixas gerais por sexo e idade. Dobras e bioimpedância medem de formas diferentes.'};
  }
  if(k==='muscle'&&sex){
   const t=sex==='F'?[[24.3,30.3,35.3],[24.1,30.1,35.1],[23.9,29.9,34.9]][ai]:[[33.3,39.3,44],[33.1,39.1,43.8],[32.9,38.9,43.6]][ai];
   return {lo:t[0]-8,hi:t[2]+8,z:[[t[0],'abaixo do ideal','low'],[t[1]+.05,'faixa ideal','ok'],[99,'acima do ideal','ok']],note:'Músculo esquelético (%) por sexo e idade.'};
  }
  if(k==='bodyAge'&&age)return {lo:Math.max(15,age-15),hi:age+25,z:[[age+1,'melhor ou igual à idade real','ok'],[age+6,'um pouco acima da idade real','warn'],[99,'bem acima da idade real','high']],note:'Idade real: '+age+' anos.'};
  return null;
 }
 const zone=(r,v)=>{const i=r.z.findIndex(z=>v<z[0]);return r.z[i<0?r.z.length-1:i]};
 const zlabel=(z)=>z[1];
 /* ---------- gráfico de linhas (SVG puro, serve para tela e PDF) ---------- */
 function lineSvg(a,keys,mode,W,H,opt={}){
  const small=W<500,fs=small?11:12,pad={l:small?44:54,r:small?14:22,t:16,b:small?44:40};
  const ss=keys.map(k=>({k,m:M[k],s:serie(a,k)})).filter(x=>x.s.length>=1);
  if(!ss.length)return '';
  const rel=mode==='rel'||new Set(ss.map(x=>x.m[2])).size>1;
  const all=ss.flatMap(x=>x.s),t0=Math.min(...all.map(p=>p.t)),t1=Math.max(...all.map(p=>p.t)),span=Math.max(t1-t0,864e5*7);
  const pts=ss.map(x=>({...x,p:x.s.map(q=>({...q,y:rel?(q.v/x.s[0].v-1)*100:q.v}))}));
  let ys=pts.flatMap(x=>x.p.map(q=>q.y)),r=null;
  if(!rel&&pts.length===1&&opt.person){r=ref(pts[0].k,opt.person);if(r){ys=ys.concat([r.z[0][0]<90?r.z[0][0]:ys[0]])}}
  let lo=Math.min(...ys,rel?0:Infinity),hi=Math.max(...ys,rel?0:-Infinity);
  if(!rel&&r){const ok=r.z.filter(z=>z[2]==='ok');if(ok.length){const lb=r.z[r.z.indexOf(ok[0])-1]?.[0]??lo,ub=ok[ok.length-1][0]<90?ok[ok.length-1][0]:hi;lo=Math.min(lo,lb);hi=Math.max(hi,ub)}}
  const pd=(hi-lo||1)*.12;lo-=pd;hi+=pd;
  const X=t=>pad.l+(t-t0)/span*(W-pad.l-pad.r),Y=v=>pad.t+(hi-v)/(hi-lo)*(H-pad.t-pad.b);
  let g='';
  const raw=(hi-lo)/4,mag=Math.pow(10,Math.floor(Math.log10(raw))),f=raw/mag,step=(f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*mag,dp=rel?0:step<1?(step<.1?2:1):0;
  for(let v=Math.ceil(lo/step-1e-9)*step;v<=hi+1e-9;v+=step){const y=Y(v);g+=`<line x1="${pad.l}" x2="${W-pad.r}" y1="${y}" y2="${y}" stroke="#e3ebe6" stroke-width="1"/><text x="${pad.l-6}" y="${y+4}" text-anchor="end" font-size="${fs}" fill="#5a6b63">${rel?(v>0?'+':'')+fmt(v,0)+'%':fmt(v,dp)}</text>`}
  if(rel)g+=`<line x1="${pad.l}" x2="${W-pad.r}" y1="${Y(0)}" y2="${Y(0)}" stroke="#7a8c83" stroke-width="1.5" stroke-dasharray="5 4"/><text x="${W-pad.r}" y="${Y(0)-5}" text-anchor="end" font-size="${fs-1}" fill="#5a6b63">ponto de partida</text>`;
  let bandSvg='';
  if(!rel&&r){let from=-Infinity;for(const z of r.z){if(z[2]==='ok'){const a0=Math.max(from,lo),b0=Math.min(z[0],hi);if(b0>a0)bandSvg+=`<rect x="${pad.l}" width="${W-pad.l-pad.r}" y="${Y(b0)}" height="${Y(a0)-Y(b0)}" fill="#2f9e6e" opacity=".13"/>`}from=z[0]}
   if(bandSvg)bandSvg+=`<text x="${pad.l+6}" y="${pad.t+12}" font-size="${fs-1}" fill="#1f7a55">faixa ideal em verde</text>`}
  const ticks=[];const nt=small?4:6;for(let i=0;i<nt;i++)ticks.push(t0+span*i/(nt-1));
  const xl=ticks.map(t=>{const d=new Date(t).toISOString().slice(0,10);return `<text x="${X(t)}" y="${H-pad.b+18}" text-anchor="middle" font-size="${fs}" fill="#5a6b63">${dmon(d)}</text>`}).join('');
  const lines=pts.map(x=>{
   const c=x.m[5],path=x.p.map(q=>X(q.t).toFixed(1)+','+Y(q.y).toFixed(1)).join(' ');
   const last=x.p[x.p.length-1];
   const many=keys.length>4;const dots=x.p.map((q,i)=>many&&i<x.p.length-1?'':`<circle cx="${X(q.t)}" cy="${Y(q.y)}" r="${many?3.6:i===x.p.length-1?5.5:3.8}" fill="${i===x.p.length-1?c:'#fff'}" stroke="${c}" stroke-width="2.2"/>`).join('');
   return `<polyline points="${path}" fill="none" stroke="${c}" stroke-width="${many?1.8:3}" stroke-opacity="${many?.85:1}" stroke-linejoin="round" stroke-linecap="round"/>${dots}`}).join('');
  /* áreas clicáveis por data */
  const dates=[...new Set(all.map(p=>p.date))].sort();
  const hit=opt.click?dates.map((d,i)=>{const tt=new Date(d+'T12:00:00').getTime(),x=X(tt);return `<rect x="${x-14}" y="${pad.t}" width="28" height="${H-pad.t-pad.b}" fill="${st.pick===i?'#145cd0':'transparent'}" opacity="${st.pick===i?.09:1}" onclick="Progress.pick(${i})" style="cursor:pointer"/>`}).join(''):'';
  const sel=opt.click&&st.pick>=0&&dates[st.pick]?`<line x1="${X(new Date(dates[st.pick]+'T12:00:00').getTime())}" x2="${X(new Date(dates[st.pick]+'T12:00:00').getTime())}" y1="${pad.t}" y2="${H-pad.b}" stroke="#145cd0" stroke-width="1.5" stroke-dasharray="3 3"/>`:'';
  return {svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Arial,Helvetica,sans-serif" role="img" aria-label="Gráfico de evolução">${bandSvg}${g}${xl}${sel}${lines}${hit}</svg>`,dates,rel};
 }
 /* ---------- medidor de referência ---------- */
 function gaugeSvg(k,now,start,p,W=420){
  const r=ref(k,p);if(!r||now==null)return null;
  const m=M[k],H=62,pl=8,pr=8,bw=W-pl-pr,sc=v=>pl+Math.max(0,Math.min(1,(v-r.lo)/(r.hi-r.lo)))*bw;
  let from=r.lo,segs='';
  r.z.forEach((z,i)=>{const to=Math.min(z[0],r.hi);if(to>from){segs+=`<rect x="${sc(from)}" y="24" width="${Math.max(2,sc(to)-sc(from))}" height="16" fill="${TONE[z[2]]}"${i===0?' rx="8"':''}/>`;from=to}});
  const tri=(v,c,fill)=>`<path d="M${sc(v)-8} 12 L${sc(v)+8} 12 L${sc(v)} 24 Z" fill="${fill}" stroke="${c}" stroke-width="2"/>`;
  let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Arial,Helvetica,sans-serif"><clipPath id="gc${k}"><rect x="${pl}" y="24" width="${bw}" height="16" rx="8"/></clipPath><g clip-path="url(#gc${k})">${segs}</g>`;
  if(start!=null&&start!==now)s+=tri(start,'#5a6b63','#fff');
  s+=tri(now,'#102e4d','#102e4d');
  const marks=[...new Set(r.z.slice(0,-1).map(z=>z[0]).filter(v=>v>r.lo&&v<r.hi))];
  marks.forEach(v=>{s+=`<text x="${sc(v)}" y="56" text-anchor="middle" font-size="11" fill="#5a6b63">${fmt(v,v<2?2:v%1?1:0)}</text>`});
  return s+'</svg>';
 }
 /* ---------- leitura em linguagem simples ---------- */
 function change(k,a0,a1,focus){
  const m=M[k],d=a1-a0,pct=a0?d/a0*100:0,dir=focus==='massa'&&['weight','arm','thigh','chest'].includes(k)?'up':m[4],good=dir==='down'?d<0:d>0,flat=Math.abs(pct)<0.5;
  const verb=flat?'ficou estável':d<0?'diminuiu':'aumentou';
  return {d,pct,flat,tone:flat?'flat':good?'good':'warn',txt:`${d>0?'+':d<0?'-':''}${fmt(Math.abs(d),m[3])}${m[2]?' '+m[2]:''}`,verb}
 }
 function headline(a,p){
  const keys=['weight','waist','fatFold','fatBia','muscle'].filter(k=>serie(a,k).length>=2).slice(0,4);
  return keys.map(k=>{const s=serie(a,k),f=s[0],l=s[s.length-1],c=change(k,f.v,l.v),m=M[k],r=ref(k,p),z=r?zone(r,l.v):null;
   return `<article class="pg-card pg-${c.tone}"><small>${esc(m[1])}</small><div class="pg-big">${fmt(l.v,m[3])}<span> ${esc(m[2])}</span></div><div class="pg-delta">${c.flat?'Estável':(c.d<0?'▼ ':'▲ ')+c.txt}</div><p>Era ${fmt(f.v,m[3])} ${esc(m[2])} em ${dshort(f.date)}. ${c.flat?'Sem mudança relevante.':'Variação de '+fmt(Math.abs(c.pct),1)+'%.'}</p>${z?`<span class="pg-chip" style="background:${TONE[z[2]]}22;color:#1b2b24;border-color:${TONE[z[2]]}">${esc(z[1])}</span>`:''}</article>`}).join('');
 }
 function sentence(k,now,start,p){
  const r=ref(k,p),m=M[k];if(!r)return '';const z=zone(r,now),ok=r.z.filter(x=>x[2]==='ok'),ok0=r.z[r.z.indexOf(ok[0])-1]?.[0],ok1=ok[ok.length-1][0];
  const dec=m[3]===1?1:m[3],ok1d=m[3]===1&&Number.isInteger(ok1)&&ok1<90?ok1-.1:ok1;const range=ok.length?(ok0==null?'até '+fmt(ok1d,dec):ok1>90?'a partir de '+fmt(ok0,m[3]):'de '+fmt(ok0,dec)+' a '+fmt(ok1d,dec)):'';
  let t=`${m[1]}: ${fmt(now,m[3])}${m[2]?' '+m[2]:''}, ${z[1]}.`;
  if(k==='bodyAge')t=`Idade corporal: ${fmt(now,0)} anos, ${z[1]}.`;
  if(range&&k!=='bodyAge')t+=` Faixa ideal: ${range}${m[2]?' '+m[2]:''}.`;
  if(start!=null&&start!==now){const zs=zone(r,start);if(zs[1]!==z[1])t+=` Antes estava ${zs[1]}.`}
  return t;
 }
 function gauges(a,p){
  const keys=['bmi','waist','whr','fatBia','fatFold','muscle','visceral','bodyAge'];
  const out=keys.map(k=>{const s=serie(a,k);if(!s.length)return '';const now=s[s.length-1].v,start=s.length>1?s[0].v:null,gs=gaugeSvg(k,now,start,p);if(!gs)return '';
   const z=zone(ref(k,p),now);return `<article class="pg-gauge"><header><b>${esc(M[k][1])}</b><span class="pg-chip" style="background:${TONE[z[2]]}22;border-color:${TONE[z[2]]}">${esc(z[1])}</span></header><div class="pg-gsvg">${gs}</div><p>${esc(sentence(k,now,start,p))}</p><small>${esc(ref(k,p).note)}</small></article>`}).join('');
  const hint=!sexOf(p)?`<p class="pg-hint">Informe o <b>sexo</b> na ficha do paciente para ver as faixas de cintura, gordura e músculo.</p>`:'';
  return out?`<div class="pg-gauges">${out}</div><div class="pg-legend"><span><b style="color:#8a9a92">▽</b> antes</span><span><b style="color:#102e4d">▼</b> agora</span><span><i style="background:${TONE.ok}"></i>ideal</span><span><i style="background:${TONE.warn}"></i>atenção</span><span><i style="background:${TONE.high}"></i>alto</span><span><i style="background:${TONE.low}"></i>abaixo</span></div>${hint}`:hint;
 }
 /* ---------- painel na ficha ---------- */
 function avail(a){return MET.filter(m=>serie(a,m[0]).length>=1).map(m=>m[0])}

 /* ---------- outros tipos de gráfico ---------- */
 const VIEWS=[['lines','Linhas','Evolução no tempo'],['bars','Barras','Quanto mudou'],['radar','Radar','Antes × agora'],['comp','Composição','Gordura × massa magra'],['table','Tabela','Semáforo e números']];
 const TC={good:'#12805c',warn:'#e8790b',flat:'#7a8c83'};
 const opt=(label,key,sub,cur,choices)=>`<div class="pg-opt"><span>${label}</span><div class="seg" role="group" aria-label="${label}">${choices.map(c=>`<button type="button" class="${cur===c[0]?'on':''}" onclick="Progress.vopt('${key}','${sub}','${c[0]}')">${c[1]}</button>`).join('')}</div></div>`;
 function endpoints(a,k){const f=a.find(e=>val(e,k)!=null),l=[...a].reverse().find(e=>val(e,k)!=null);return f&&l&&f!==l?[f,l]:null}
 function barsView(a,sel){
  const cutA=cut(a,st.range);
  let rows=sel.map(k=>{const ep=endpoints(cutA,k);if(!ep)return null;const c=change(k,val(ep[0],k),val(ep[1],k));return {k,c,f:ep[0],l:ep[1]}}).filter(Boolean);
  if(!rows.length)return '<p class="muted">Escolha medidas que tenham ao menos duas avaliações no período.</p>';
  const pctM=st.vb.unit==='pct';
  rows.sort((x,y)=>st.vb.sort==='chg'?Math.abs(y.c.pct)-Math.abs(x.c.pct):MET.findIndex(m=>m[0]===x.k)-MET.findIndex(m=>m[0]===y.k));
  const mx=Math.max(...rows.map(r=>Math.abs(pctM?r.c.pct:r.c.d)),.0001);
  return `<div class="pgb">${rows.map(r=>{const m=M[r.k],v=pctM?r.c.pct:r.c.d,w=Math.abs(v)/mx*50,neg=v<0,col=TC[r.c.tone];
   return `<div class="pgb-row"><span class="pgb-n"><i style="background:${m[5]}"></i>${esc(m[1])}</span><div class="pgb-track"><u></u><i class="pgb-bar" style="${neg?'right:50%':'left:50%'};width:${w}%;background:${col}"></i></div><b style="color:${col}">${r.c.flat?'estável':(pctM?(v>0?'+':'-')+fmt(Math.abs(v),1)+'%':r.c.txt)}</b><small>${fmt(val(r.f,r.k),m[3])} → ${fmt(val(r.l,r.k),m[3])} ${esc(m[2])}</small></div>`}).join('')}</div>
  <div class="pg-legend"><span><i style="background:${TC.good}"></i>mudou na direção esperada</span><span><i style="background:${TC.warn}"></i>merece atenção</span><span><i style="background:${TC.flat}"></i>estável</span></div>`}
 function radarView(a,sel){
  const keys=sel.filter(k=>k!=='whr').slice(0,8);if(keys.length<3)return '<p class="muted">Escolha de 3 a 8 medidas para desenhar o radar.</p>';
  const last=a[a.length-1];let base=a[0];if(st.vr.cmp!=='first'){const days=+st.vr.cmp*30,lim=new Date(new Date(last.date).getTime()-days*864e5).toISOString().slice(0,10);base=[...a].reverse().find(e=>e.date<=lim)||a[0]}
  const ks=keys.filter(k=>val(base,k)!=null&&val(last,k)!=null);if(ks.length<3)return '<p class="muted">Faltam medidas nas duas datas escolhidas. Troque a comparação ou as medidas.</p>';
  const S=420,cx=S/2,cy=S/2+6,R=150,n=ks.length,ang=i=>-Math.PI/2+i*2*Math.PI/n,rad=r=>Math.max(.04,Math.min(1,(r-.6)/.8))*R,pt=(i,r)=>[cx+Math.cos(ang(i))*rad(r),cy+Math.sin(ang(i))*rad(r)];
  const ring=r=>`<polygon points="${ks.map((_,i)=>pt(i,r).map(v=>v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${r===1?'#7a8c83':'#dfe8e3'}" stroke-width="${r===1?1.6:1}" ${r===1?'stroke-dasharray="5 4"':''}/>`;
  const axes=ks.map((k,i)=>{const [x,y]=pt(i,1.4),[lx,ly]=pt(i,1.52),c=Math.cos(ang(i));return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#e3ebe6"/><text x="${lx.toFixed(1)}" y="${(ly+4).toFixed(1)}" text-anchor="${c>.3?'start':c<-.3?'end':'middle'}" font-size="12" font-weight="700" fill="#24372f">${esc(M[k][1].replace(' (bioimpedância)',' (bio)').replace(' (dobras)',' (dobras)'))}</text>`}).join('');
  const poly=ks.map((k,i)=>pt(i,val(last,k)/val(base,k)).map(v=>v.toFixed(1)).join(',')).join(' ');
  const dots=ks.map((k,i)=>{const [x,y]=pt(i,val(last,k)/val(base,k)),c=change(k,val(base,k),val(last,k));return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="${TC[c.tone]}" stroke="#fff" stroke-width="2"/>`}).join('');
  return `<div class="pg-svg pg-radar"><svg viewBox="0 0 ${S+120} ${S+20}" role="img" aria-label="Radar antes e agora"><g transform="translate(60 0)">${ring(.8)}${ring(1.2)}${axes}${ring(1)}<polygon points="${poly}" fill="rgba(31,111,235,.18)" stroke="#1f6feb" stroke-width="2.6" stroke-linejoin="round"/>${dots}</g></svg></div>
  <div class="pg-legend"><span><b style="color:#7a8c83">- - -</b> ${D(base.date)} (ponto de partida)</span><span><b style="color:#1f6feb">▬</b> ${D(last.date)} (agora)</span><span><i style="background:${TC.good}"></i>bom</span><span><i style="background:${TC.warn}"></i>atenção</span></div>`}
 function compView(a){
  const cnt=k=>a.filter(e=>val(e,k)!=null).length;let fk=st.vc.src==='bia'?'fatBia':st.vc.src==='dobras'?'fatFold':(cnt('fatBia')>=cnt('fatFold')?'fatBia':'fatFold');
  let rows=a.filter(e=>val(e,'weight')!=null&&val(e,fk)!=null);if(rows.length<2)return '<p class="muted">Para a composição corporal é preciso peso e % de gordura (bioimpedância ou dobras) em ao menos duas avaliações.</p>';
  if(st.vc.n!=='all')rows=rows.slice(-(+st.vc.n));rows=rows.slice(-16);
  const data=rows.map(e=>{const w=val(e,'weight'),g=w*val(e,fk)/100;return {d:e.date,g,m:w-g,w}}),mx=Math.max(...data.map(x=>x.w))*1.08,W2=720,H2=330,pl=44,pb=34,pt2=14,bw=Math.min(54,(W2-pl-10)/data.length*.62),gap=(W2-pl-10)/data.length,Y=v=>pt2+(H2-pt2-pb)*(1-v/mx);
  let g='';for(let v=0;v<=mx;v+=Math.max(5,Math.round(mx/5/5)*5)){g+=`<line x1="${pl}" x2="${W2-8}" y1="${Y(v)}" y2="${Y(v)}" stroke="#e3ebe6"/><text x="${pl-6}" y="${Y(v)+4}" text-anchor="end" font-size="11" fill="#5a6b63">${v}</text>`}
  data.forEach((x,i)=>{const cx=pl+gap*i+gap/2-bw/2;g+=`<rect x="${cx}" y="${Y(x.m)}" width="${bw}" height="${Y(0)-Y(x.m)}" fill="#12805c" rx="3"/><rect x="${cx}" y="${Y(x.w)}" width="${bw}" height="${Y(x.m)-Y(x.w)}" fill="#f08c00" rx="3"/><text x="${cx+bw/2}" y="${(Y(x.m)+Y(0))/2+4}" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">${fmt(x.m,1)}</text><text x="${cx+bw/2}" y="${(Y(x.w)+Y(x.m))/2+4}" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">${fmt(x.g,1)}</text><text x="${cx+bw/2}" y="${H2-12}" text-anchor="middle" font-size="11" fill="#5a6b63">${dmon(x.d)}</text>`});
  const f=data[0],l=data[data.length-1],df=l.g-f.g,dm=l.m-f.m;
  return `<div class="pg-svg"><svg viewBox="0 0 ${W2} ${H2}" role="img" aria-label="Composição corporal por avaliação">${g}</svg></div>
  <div class="pg-legend"><span><i style="background:#f08c00"></i>massa gorda (kg)</span><span><i style="background:#12805c"></i>massa magra (kg)</span></div>
  <p class="pg-tip"><b>Resumo:</b> massa gorda ${fmt(f.g,1)} → ${fmt(l.g,1)} kg (${df>0?'+':''}${fmt(df,1)}); massa magra ${fmt(f.m,1)} → ${fmt(l.m,1)} kg (${dm>0?'+':''}${fmt(dm,1)}). Calculado com peso × % de gordura (${fk==='fatBia'?'bioimpedância':'dobras'}).</p>`}
 function tableView(a,p,sel){
  const cutA=cut(a,st.range),keys=st.vt.show==='all'?MET.map(m=>m[0]):st.vt.show==='main'?['weight','bmi','waist','abdomen','fatFold','fatBia','muscle','visceral'].filter(k=>MET.some(m=>m[0]===k)):sel;
  const rows=keys.map(k=>{const ep=endpoints(cutA,k);if(!ep)return '';const m=M[k],x0=val(ep[0],k),x1=val(ep[1],k),c=change(k,x0,x1),r=ref(k,p),z=r?zone(r,x1):null;
   return `<tr><th scope="row"><i style="background:${m[5]}"></i>${esc(m[1])}</th><td>${fmt(x0,m[3])}</td><td><b>${fmt(x1,m[3])}</b> <small>${esc(m[2])}</small></td><td><span class="pg-tag pg-${c.tone}">${c.flat?'estável':(c.d<0?'▼ ':'▲ ')+c.txt}</span></td><td>${z?`<span class="pg-chip" style="background:${TONE[z[2]]}22;border-color:${TONE[z[2]]}">${esc(z[1])}</span>`:'<small class="muted">—</small>'}</td></tr>`}).filter(Boolean).join('');
  if(!rows)return '<p class="muted">Nenhuma medida com duas avaliações no período.</p>';
  return `<div class="table-wrap"><table class="pgt"><thead><tr><th>Medida</th><th>Início</th><th>Agora</th><th>Mudança</th><th>Faixa de referência</th></tr></thead><tbody>${rows}</tbody></table></div>`}
 function viewBar(){return `<div class="pg-views" role="group" aria-label="Tipo de gráfico">${VIEWS.map(v=>`<button type="button" class="${st.view===v[0]?'on':''}" aria-pressed="${st.view===v[0]}" onclick="Progress.view('${v[0]}')"><b>${v[1]}</b><small>${v[2]}</small></button>`).join('')}</div>`}
 function chartBlock(a,p){
  const W=Math.min(760,Math.max(300,(document.querySelector('.work')?.clientWidth||innerWidth)-48)),H=W<500?300:360;
  const av=avail(a),sel=st.sel.filter(k=>av.includes(k));
  const c=lineSvg(cut(a,st.range),sel,st.mode,Math.round(W),H,{click:true,person:p});
  const cdef=CATS.find(c=>c[0]===st.cat)||CATS[0];const vis=MET.filter(m=>av.includes(m[0])&&(!cdef[2]||cdef[2].includes(m[0])));
  const catBar=CATS.filter(c=>!c[2]||c[2].some(k=>av.includes(k))).map(c=>{const n=c[2]?c[2].filter(k=>av.includes(k)).length:av.length;return `<button type="button" class="pg-cat${st.cat===c[0]?' on':''}" aria-pressed="${st.cat===c[0]}" onclick="Progress.cat('${c[0]}')">${c[1]} <em>${n}</em></button>`}).join('');
  const allOn=vis.length>0&&vis.every(m=>sel.includes(m[0]));
  const chips=vis.map(m=>`<button type="button" class="pg-chipbtn${sel.includes(m[0])?' on':''}" style="--c:${m[5]}" aria-pressed="${sel.includes(m[0])}" onclick="Progress.toggle('${m[0]}')"><i></i>${esc(m[1])}</button>`).join('');
  const pre=Object.entries(PRESETS).filter(([,v])=>v[1].some(k=>av.includes(k))).map(([id,v])=>`<button type="button" class="btn secondary small" onclick="Progress.preset('${id}')">${v[0]}</button>`).join('');
  const rangeSel=`<label class="pg-range">Período <select onchange="Progress.setRange(this.value)"><option value="all"${st.range==='all'?' selected':''}>Tudo</option><option value="1y"${st.range==='1y'?' selected':''}>Último ano</option><option value="6m"${st.range==='6m'?' selected':''}>6 meses</option><option value="3m"${st.range==='3m'?' selected':''}>3 meses</option></select></label>`;
  const picker=`<div class="pg-filter"><div class="pg-cats" role="group" aria-label="Filtrar medidas por categoria">${catBar}</div><div class="pg-selact"><button type="button" class="pg-all${allOn?' on':''}" onclick="Progress.selAll()">${allOn?'✓ Tudo selecionado':'Selecionar tudo'}${cdef[2]?' ('+cdef[1]+')':''}</button><button type="button" class="pg-clear" onclick="Progress.selNone()">Limpar</button><span class="pg-count">${sel.length} de ${av.length} selecionadas</span></div></div>
   <div class="pg-chips" role="group" aria-label="Escolha o que mostrar">${chips}</div>`;
  if(st.view!=='lines'){const body=st.view==='bars'?barsView(a,sel):st.view==='radar'?radarView(a,sel):st.view==='comp'?compView(a):tableView(a,p,sel);
   const needSel=st.view==='bars'||st.view==='radar'||(st.view==='table'&&st.vt.show==='sel');
   const opts=st.view==='bars'?opt('Mostrar','vb','unit',st.vb.unit,[['pct','Em %'],['abs','Em valores']])+opt('Ordenar','vb','sort',st.vb.sort,[['chg','Maior mudança'],['ord','Ordem das medidas']]):st.view==='radar'?opt('Comparar com','vr','cmp',st.vr.cmp,[['first','Primeira avaliação'],['1','1 mês atrás'],['3','3 meses atrás'],['6','6 meses atrás']]):st.view==='comp'?opt('Fonte da gordura','vc','src',st.vc.src,[['auto','Automática'],['bia','Bioimpedância'],['dobras','Dobras']])+opt('Quantas avaliações','vc','n',st.vc.n,[['6','Últimas 6'],['12','Últimas 12'],['all','Todas']]):opt('Medidas','vt','show',st.vt.show,[['sel','As escolhidas'],['main','Principais'],['all','Todas']]);
   const how={bars:'<b>Como ler:</b> cada barra mostra quanto a medida mudou entre o começo e o fim do período. Verde: mudou na direção esperada para a saúde. Laranja: merece atenção.',radar:'<b>Como ler:</b> o círculo tracejado é o ponto de partida. Pontos <b>para dentro</b> do círculo diminuíram; <b>para fora</b>, aumentaram. Quanto mais afastado, maior a mudança.',comp:'<b>Como ler:</b> cada coluna é uma avaliação; a parte laranja é a gordura e a verde é a massa magra, em kg. O ideal costuma ser a laranja diminuir e a verde se manter ou crescer.',table:'<b>Como ler:</b> compara o início e o fim do período, com a faixa de referência de cada medida quando há sexo e idade informados.'}[st.view];
   return `<section class="pg-chart">${viewBar()}<div class="pg-bar"><div class="pg-opts">${opts}</div>${rangeSel}</div>${needSel?picker:''}${body}<p class="pg-how">${how}</p></section>`}
  const multi=st.mode==='multi'||(sel.length>5&&!st.force);
  const rel=!multi&&c&&c.rel;
  const dates=c?c.dates:[];const pk=st.pick>=0&&dates[st.pick]?dates[st.pick]:'';
  const read=pk?`<div class="pg-read"><b>${D(pk)}</b>${sel.map(k=>{const e=a.find(x=>x.date===pk),v=val(e,k);return v==null?'':`<span style="--c:${M[k][5]}"><i></i>${esc(M[k][1])}: <b>${fmt(v,M[k][3])} ${esc(M[k][2])}</b></span>`}).join('')}</div>`:'<p class="pg-tip">Toque em uma data no gráfico para ver os valores daquele dia.</p>';
  const cutA=cut(a,st.range),mw=Math.round(Math.min(360,Math.max(260,(W-12)/(W>620?2:1)-8)));
  const minis=multi?`<div class="pg-multi">${sel.map(k=>{const m=M[k],f=cutA.find(e=>val(e,k)!=null),l=[...cutA].reverse().find(e=>val(e,k)!=null),ch=f&&l&&f!==l?change(k,val(f,k),val(l,k),'all'):null,one=lineSvg(cutA,[k],'abs',mw,170,{person:p});return `<article class="pg-mini" style="--c:${m[5]}"><header><span><i></i>${esc(m[1])}</span><b>${l?fmt(val(l,k),m[3])+' '+esc(m[2]):'—'}</b></header>${ch?`<p class="pg-d ${ch.tone||''}">${esc(ch.txt||'')}</p>`:''}${one?one.svg:''}</article>`}).join('')}</div>`:'';
  return `<section class="pg-chart">${viewBar()}<div class="pg-bar"><div class="pg-presets" role="group" aria-label="Atalhos de comparação">${pre}</div>
   <div class="seg" role="group" aria-label="Modo do gráfico"><button type="button" class="${st.mode==='rel'?'on':''}" onclick="Progress.setMode('rel')">Juntar curvas (%)</button><button type="button" class="${st.mode==='abs'?'on':''}" onclick="Progress.setMode('abs')">Valores reais</button><button type="button" class="${multi?'on':''}" onclick="Progress.setMode('multi')">Um quadro por medida</button></div>
   ${rangeSel}</div>
   ${picker}
   ${multi&&st.mode!=='multi'?'<p class="pg-tip">Você escolheu mais de 5 medidas. Para não ficar confuso, cada uma aparece no seu próprio quadro. <button type="button" class="pg-force" onclick="Progress.force(true)">Ver tudo junto mesmo assim</button></p>':''}${!multi&&sel.length>5?'<p class="pg-tip">Muitas linhas juntas ficam difíceis de ler. <button type="button" class="pg-force" onclick="Progress.force(false)">Voltar a um quadro por medida</button></p>':''}${multi?minis:`<div class="pg-svg">${c?c.svg:'<p class="muted">Escolha ao menos uma medida acima.</p>'}</div>
   ${read}`}
   <p class="pg-how">${multi?'<b>Como ler:</b> cada quadro mostra uma medida. O número grande é o valor mais recente; a faixa verde, quando aparece, é a referência.':rel?'<b>Como ler:</b> a linha tracejada é o ponto de partida (0%). Linhas abaixo dela <b>diminuíram</b>; acima, <b>aumentaram</b>. Assim medidas diferentes podem ser comparadas no mesmo gráfico.':'<b>Como ler:</b> cada ponto é uma avaliação. '+(sel.length===1&&ref(sel[0],p)?'A faixa verde é a referência ideal.':'')}</p></section>`;
 }
 function compare(a){
  if(a.length<2)return '';
  const A=a.find(e=>e.date===st.a)||a[0],B=a.find(e=>e.date===st.b)||a[a.length-1];
  const opts=sel=>a.map(e=>`<option value="${e.date}"${e.date===sel.date?' selected':''}>${D(e.date)}</option>`).join('');
  const rows=MET.filter(m=>!['whr'].includes(m[0])&&val(A,m[0])!=null&&val(B,m[0])!=null).map(m=>{const c=change(m[0],val(A,m[0]),val(B,m[0]));
   const mx=Math.max(val(A,m[0]),val(B,m[0]))||1;
   return `<tr><th scope="row">${esc(m[1])}</th><td>${fmt(val(A,m[0]),m[3])} ${esc(m[2])}</td><td>${fmt(val(B,m[0]),m[3])} ${esc(m[2])}</td><td><span class="pg-tag pg-${c.tone}">${c.flat?'estável':(c.d<0?'▼ ':'▲ ')+c.txt}</span></td></tr>`}).join('');
  return `<section class="pg-compare"><h3>Antes e depois</h3><div class="pg-pick"><label>De <select onchange="Progress.setA(this.value)">${opts(A)}</select></label><label>Para <select onchange="Progress.setB(this.value)">${opts(B)}</select></label></div><div class="table-wrap"><table><thead><tr><th>Medida</th><th>${dshort(A.date)}</th><th>${dshort(B.date)}</th><th>Mudança</th></tr></thead><tbody>${rows}</tbody></table></div><p class="pg-tip">Verde: mudou na direção esperada para a saúde. Laranja: merece atenção na consulta. Dobras e bioimpedância só são comparadas entre medições do mesmo método.</p></section>`;
 }
 function inner(p){
  const a=list(p.id);
  if(a.length<2)return `<div class="empty pg-empty"><b>Sua evolução começa aqui</b><p>${a.length?'Falta uma avaliação para desenhar as curvas.':'Registre a primeira avaliação.'} Você também pode <a href="#" onclick="EvoImport.start();return false">importar uma ficha em PDF ou Excel</a>.</p></div>`;
  return `<div class="pg-cards">${headline(a,p)}</div><h3 class="pg-h">Onde você está hoje</h3>${gauges(a,p)}<h3 class="pg-h">Suas curvas</h3>${chartBlock(a,p)}${compare(a)}`;
 }
 function panel(p){
  if(st.pid!==p.id){st.pid=p.id;st.pick=-1;st.a=st.b='';const av=avail(list(p.id));const d=st.sel.filter(k=>av.includes(k));if(d.length<2)st.sel=PRESETS.emag[1].filter(k=>av.includes(k)).slice(0,3).concat(d.length?[]:[]).slice(0,3);if(!st.sel.length)st.sel=av.slice(0,3)}
  const n=list(p.id).length;
  return `<section class="pg" id="px-prog" aria-label="Evolução visual"><header class="pg-head"><div><h2>Minha evolução</h2><small>Resultados em gráficos simples, com faixas de referência. ${n} avaliação(ões).</small></div><div class="row wrap">${btn('Resultado da avaliação',`Progress.result('${p.id}')`,'chart','secondary')}${btn('Mostrar ao paciente',`Progress.show('${p.id}')`,'eye','secondary')}${btn('Enviar resumo',`Progress.wa('${p.id}')`,'send','secondary wa')}${btn('Gerar PDF da evolução',`Progress.makePDF('${p.id}')`,'doc','secondary pdf-btn')}</div></header><div id="pg-body">${inner(p)}</div></section>`;
 }
 function redraw(){const p=patient(st.pid),b=document.getElementById('pg-body'),d=document.getElementById('pg-dialog');if(p){if(b)b.innerHTML=inner(p);if(d)d.innerHTML=inner(p)}}
 /* ---------- ações ---------- */
 const act={
  view(v){st.view=v;st.pick=-1;redraw()},
  vopt(g,k,v){({vb:st.vb,vr:st.vr,vc:st.vc,vt:st.vt})[g][k]=v;redraw()},
  force(v){st.force=v;redraw()},
  cat(id){st.cat=id;redraw()},
  selAll(){const av=avail(list(st.pid)),d=CATS.find(c=>c[0]===st.cat)||CATS[0],ks=av.filter(k=>!d[2]||d[2].includes(k));const on=ks.every(k=>st.sel.includes(k));st.sel=on?st.sel.filter(k=>!ks.includes(k)):[...new Set([...st.sel,...ks])];if(st.sel.length>4&&st.mode==='abs')st.mode='multi';st.pick=-1;redraw()},
  selNone(){st.sel=[];st.pick=-1;redraw()},
  toggle(k){st.sel=st.sel.includes(k)?st.sel.filter(x=>x!==k):[...st.sel,k];st.pick=-1;redraw()},
  preset(id){const av=avail(list(st.pid));st.sel=PRESETS[id][1].filter(k=>av.includes(k));st.pick=-1;if(id==='medidas'||id==='dobras')st.mode='multi';else if(st.mode==='multi')st.mode='rel';redraw()},
  setMode(m){st.mode=m;redraw()},setRange(r){st.range=r;st.pick=-1;redraw()},setA(v){st.a=v;redraw()},setB(v){st.b=v;redraw()},pick(i){st.pick=st.pick===i?-1:i;redraw()},
  show(pid){const p=patient(pid);if(!p)return;st.pid=pid;dialog('Evolução de '+p.name,`<div class="pg pg-present" id="pg-dialog">${inner(p)}</div>`,btn('Fechar','closeModal()','','ghost'),true)},
  wa(pid){const p=patient(pid),a=list(pid);if(!p||a.length<2)return toast('Registre ao menos duas avaliações.');
   const lines=['weight','waist','fatFold','fatBia','muscle'].filter(k=>serie(a,k).length>=2).map(k=>{const s=serie(a,k),c=change(k,s[0].v,s[s.length-1].v);return `${{weight:'⚖️',waist:'📏',fatFold:'🔥',fatBia:'🔥',muscle:'💪'}[k]||'•'} *${M[k][1]}:* ${fmt(s[0].v,M[k][3])} → ${fmt(s[s.length-1].v,M[k][3])} ${M[k][2]} (*${c.flat?'estável':c.txt}*) ${Msg.mark(c)}`.trim()});
   shareDialog(p,Msg.evo(p,dshort(a[0].date),lines))},
 };
 /* ---------- PDF ---------- */
 const png=(svg,W,H,sc=2)=>new Promise((ok,no)=>{const tryLoad=(src,revoke,last)=>{const img=new Image();img.onload=()=>{try{const c=document.createElement('canvas');c.width=W*sc;c.height=H*sc;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);if(revoke)URL.revokeObjectURL(src);c.toBlob(async b=>b?ok(new Uint8Array(await b.arrayBuffer())):no(Error('gráfico')),'image/png')}catch(e){no(Error('gráfico'))}};img.onerror=()=>{if(revoke)URL.revokeObjectURL(src);last?no(Error('gráfico')):tryLoad('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg),false,true)};img.src=src};let u;try{u=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));tryLoad(u,true,false)}catch(e){tryLoad('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg),false,true)}});
 async function makePDF(pid){
  try{
   const p=patient(pid),a=list(pid);if(!p||a.length<2)return toast('Registre ao menos duas avaliações.');
   const {PDFDocument,StandardFonts,rgb}=PDFLib,pdf=await PDFDocument.create(),nf=await pdf.embedFont(StandardFonts.Helvetica),bf=await pdf.embedFont(StandardFonts.HelveticaBold);
   const col=h=>rgb(...h.replace('#','').match(/../g).map(v=>parseInt(v,16)/255)),clean=s=>String(s??'').replace(/[▼▲]/g,'').replace(/[^\x20-\x7e\xa0-\xff]/g,'-');
   const W=595.28,H=841.89,L=36,A=W-2*L,prof=state.profile||{};let pg,y,n=0;const pages=[];
   const T=(s,x,yy,size=10,f=nf,c='#102e4d',al='l',max=A)=>{s=clean(s);let sz=size;while(f.widthOfTextAtSize(s,sz)>max&&sz>6)sz-=.5;const w=f.widthOfTextAtSize(s,sz);pg.drawText(s,{x:al==='r'?x-w:al==='c'?x-w/2:x,y:yy,size:sz,font:f,color:col(c)})};
   const wrap=(s,w,size,f=nf)=>{const out=[];let ln='';for(const wd of clean(s).split(/\s+/)){const t=ln?ln+' '+wd:wd;if(f.widthOfTextAtSize(t,size)>w&&ln){out.push(ln);ln=wd}else ln=t}if(ln)out.push(ln);return out};
   const para=(s,x,yy,w,size=9.5,c='#334a42',lh=13)=>{for(const l of wrap(s,w,size)){T(l,x,yy,size,nf,c);yy-=lh}return yy};
   const newPage=()=>{pg=pdf.addPage([W,H]);pages.push(pg);n++;pg.drawRectangle({x:0,y:H-70,width:W,height:70,color:col('#0a284b')});T(prof.clinic||prof.name||'NutriFlow Clinical',L,H-34,16,bf,'#ffffff',  'l',A-150);T('Relatório de evolução',L,H-54,10.5,nf,'#cfe0f2');T(p.name,W-L,H-34,13,bf,'#ffffff','r',200);T(dshort(a[0].date)+' a '+dshort(a[a.length-1].date)+' · '+a.length+' avaliações',W-L,H-54,9.5,nf,'#cfe0f2','r',220);y=H-96};
   const blank=(w,h)=>new Promise(r=>{const c=document.createElement('canvas');c.width=w*2;c.height=h*2;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#6b7f90';x.font='28px sans-serif';x.fillText('Gráfico indisponível neste navegador',24,56);c.toBlob(async b=>r(new Uint8Array(await b.arrayBuffer())),'image/png')});const embed=async(svg,w,h)=>pdf.embedPng(await png(svg,w,h,2).catch(()=>blank(w,h)));
   const img=(im,x,yy,w)=>{const h=w*im.height/im.width;pg.drawImage(im,{x,y:yy-h,width:w,height:h});return h};
   newPage();
   T('Como você evoluiu',L,y,14,bf);y-=20;
   const keys=['weight','waist','fatFold','fatBia','muscle'].filter(k=>serie(a,k).length>=2).slice(0,4),cw=(A-12*(keys.length-1))/Math.max(keys.length,1);
   keys.forEach((k,i)=>{const s=serie(a,k),f0=s[0],l=s[s.length-1],c=change(k,f0.v,l.v),m=M[k],x=L+i*(cw+12),tone=c.tone==='good'?'#12805c':c.tone==='warn'?'#c27a00':'#5a6b63';
    pg.drawRectangle({x,y:y-92,width:cw,height:92,color:col('#f4f8f6'),borderColor:col('#d3e0d9'),borderWidth:1});pg.drawRectangle({x,y:y-92,width:4,height:92,color:col(tone)});
    T(m[1],x+12,y-16,9,nf,'#5a6b63','l',cw-16);T(fmt(l.v,m[3])+' '+m[2],x+12,y-40,18,bf,'#102e4d','l',cw-16);T(c.flat?'estável':(c.d<0?'diminuiu ':'aumentou ')+c.txt.replace(/^[-+]/,''),x+12,y-58,10.5,bf,tone,'l',cw-16);T('era '+fmt(f0.v,m[3])+' em '+dshort(f0.date),x+12,y-76,8.5,nf,'#5a6b63','l',cw-16)});
   y-=112;
   const gk=['bmi','waist','whr','fatBia','fatFold','muscle','visceral','bodyAge'].filter(k=>{const s=serie(a,k);return s.length&&ref(k,p)});
   if(gk.length){T('Onde você está hoje',L,y,14,bf);y-=16;y=para('Cada barra mostra as faixas de referência: verde é a faixa ideal. O triângulo escuro é a sua medida mais recente; o triângulo claro mostra onde você começou.',L,y,A,9,'#47607a');y-=6;
    const cols=2,gw=(A-16)/cols;let i=0;
    for(const k of gk){const s=serie(a,k),now=s[s.length-1].v,start=s.length>1?s[0].v:null,gs=gaugeSvg(k,now,start,p,420),col_=i%cols,x=L+col_*(gw+16);
     if(col_===0&&y<150){newPage()}
     const im=await embed(gs,420,62),z=zone(ref(k,p),now);
     T(M[k][1],x,y,10,bf,'#102e4d','l',gw-90);pg.drawRectangle({x:x+gw-92,y:y-4,width:92,height:14,color:col(TONE[z[2]]),opacity:.35});T(z[1],x+gw-46,y,8,bf,'#102e4d','c',88);
     const h=img(im,x,y-6,gw);const lines=wrap(sentence(k,now,start,p),gw,8.5);lines.slice(0,3).forEach((l,j)=>T(l,x,y-6-h-10-j*11,8.5,nf,'#334a42'));
     if(col_===cols-1||k===gk[gk.length-1])y-=6+h+10+36+10;i++}
   }else y=para('Informe o sexo e a data de nascimento na ficha para incluir as faixas de referência neste relatório.',L,y,A,9,'#47607a');
   newPage();
   T('Suas curvas juntas',L,y,14,bf);y-=16;
   const av=avail(a),sel=st.sel.filter(k=>av.includes(k)).length?st.sel.filter(k=>av.includes(k)):PRESETS.emag[1].filter(k=>av.includes(k));
   const many=sel.length>5,jsel=many?PRESETS.emag[1].filter(k=>av.includes(k)).slice(0,4):sel;
   const cl=lineSvg(a,jsel,'rel',720,380,{});
   if(cl){const im=await embed(cl.svg,720,380);const h=img(im,L,y,A);y-=h+8;
    if(many){T('Para ficar legível, aqui aparecem só as principais medidas. Todas as demais estão nos quadros individuais a seguir.',L,y,8.5,nf,'#47607a','l',A);y-=14}
    let x=L;for(const k of jsel){const t=M[k][1];const w=bf.widthOfTextAtSize(clean(t),8.5)+22;if(x+w>W-L){x=L;y-=14}pg.drawRectangle({x,y:y-1,width:10,height:10,color:col(M[k][5])});T(t,x+14,y,8.5,bf,'#102e4d');x+=w+8}
    y-=18;y=para('Como ler: a linha tracejada é o seu ponto de partida (0%). Linhas abaixo dela indicam que a medida diminuiu; acima, que aumentou. Assim medidas diferentes aparecem no mesmo gráfico.',L,y,A,9,'#47607a');y-=10}
   T('Cada medida em detalhe',L,y,14,bf);y-=14;
   const ind=(many?sel:['weight','waist','fatFold','fatBia','muscle','abdomen']).filter(k=>serie(a,k).length>=2).slice(0,many?24:6),NC=many?3:2,gw2=(A-14*(NC-1))/NC;
   for(let i=0;i<ind.length;i++){const k=ind[i],x=L+(i%NC)*(gw2+14),m=M[k],s=serie(a,k),c=change(k,s[0].v,s[s.length-1].v);
    if(i%NC===0&&y<(many?170:230)){newPage()}
    const o=lineSvg(a,[k],'abs',420,220,{person:p});const im=await embed(o.svg,420,220);
    T(m[1],x,y,10,bf,m[5],'l',gw2);const h=img(im,x,y-4,gw2);T(`${fmt(s[0].v,m[3])} -> ${fmt(s[s.length-1].v,m[3])} ${m[2]}  (${c.flat?'estável':c.txt})`,x,y-4-h-10,8.5,nf,'#334a42','l',gw2);
    if(i%NC===NC-1||i===ind.length-1)y-=4+h+26}
   newPage();
   T('Antes e depois',L,y,14,bf);y-=18;
   const A0=a[0],B0=a[a.length-1];T('Medida',L,y,9,bf,'#5a6b63');T(dshort(A0.date),L+210,y,9,bf,'#5a6b63','r');T(dshort(B0.date),L+300,y,9,bf,'#5a6b63','r');T('Mudança',L+330,y,9,bf,'#5a6b63');y-=6;pg.drawLine({start:{x:L,y},end:{x:W-L,y},thickness:.8,color:col('#c9d6ce')});y-=14;
   for(const m of MET){if(m[0]==='whr')continue;const x0=val(A0,m[0]),x1=val(B0,m[0]);if(x0==null||x1==null)continue;if(y<90){newPage()}
    const c=change(m[0],x0,x1);T(m[1],L,y,9.5,nf);T(fmt(x0,m[3])+' '+m[2],L+210,y,9.5,nf,'#102e4d','r');T(fmt(x1,m[3])+' '+m[2],L+300,y,9.5,nf,'#102e4d','r');T(c.flat?'estável':(c.d<0?'diminuiu ':'aumentou ')+c.txt.replace(/^[-+]/,''),L+330,y,9.5,bf,c.tone==='good'?'#12805c':c.tone==='warn'?'#c27a00':'#5a6b63');y-=15}
   y-=10;y=para('Este relatório acompanha a sua evolução e usa faixas gerais de referência (OMS e tabelas por sexo e idade). Ele não é um diagnóstico e não substitui a orientação do seu nutricionista. Dobras cutâneas e bioimpedância só são comparáveis quando medidas pelo mesmo método e aparelho.',L,y,A,8.5,'#5a6b63',12);
   pages.forEach((pp,i)=>{pg=pp;pg.drawLine({start:{x:L,y:40},end:{x:W-L,y:40},thickness:.6,color:col('#d3e0d9')});T([prof.name,prof.registration&&('CRN '+prof.registration),prof.phone].filter(Boolean).join(' · ')||'NutriFlow Clinical',L,28,8,nf,'#47607a','l',300);T('NutriFlow Clinical v'+(typeof VERSION!=='undefined'?VERSION:'')+' · Desenvolvido por Bruno Rizzieri  |  '+(i+1)+'/'+pages.length,W-L,28,8,nf,'#47607a','r',300)});
   const bytes=await pdf.save();download('Evolucao-'+p.name.replace(/[^\p{L}\p{N}]+/gu,'-')+'.pdf',bytes,'application/pdf');
   try{Reports.log(pid,'Evolução completa de '+p.name,'Evolução completa');await persist('Relatório de evolução gerado',p.name)}catch{}
   toast('PDF da evolução gerado.');
  }catch(e){console.error(e);toast('Não foi possível gerar o PDF: '+(e.message||e))}
 }

 /* ================= Resultado da avaliação (comparativos à escolha) ================= */
 const FOCUS={all:['Completo',null],emag:['Emagrecimento',['weight','waist','abdomen','fatFold','fatBia','bmi','hip','whr']],massa:['Ganho de massa',['weight','mass','muscle','arm','thigh','chest','fatFold','fatBia']],saude:['Saúde',['bmi','waist','whr','visceral','bodyAge','fatBia','weight']]};
 const BASES=[['prev','Última avaliação'],['1m','Há cerca de 1 mês'],['3m','Há cerca de 3 meses'],['6m','Há cerca de 6 meses'],['1y','Há cerca de 1 ano'],['first','Desde a primeira avaliação']];
 const DAYS={'1m':30,'3m':91,'6m':183,'1y':365};
 const span=d=>d<14?d+' dia'+(d===1?'':'s'):d<60?Math.round(d/7)+' semanas':d<700?Math.round(d/30.4)+' meses':fmt(d/365,1)+' anos';
 const diffDays=(x,y)=>Math.round((new Date(y+'T12:00:00')-new Date(x+'T12:00:00'))/864e5);
 const rs={pid:'',cur:'',base:'prev',focus:'all',gauges:true,curve:true,table:true,notes:''};
 function baseFor(a,cur,mode){
  const prev=a.filter(e=>e.date<cur.date);if(!prev.length)return null;
  if(mode==='prev')return prev[prev.length-1];if(mode==='first')return prev[0];
  if(mode.startsWith('id:'))return prev.find(e=>e.id===mode.slice(3))||prev[prev.length-1];
  const target=new Date(new Date(cur.date+'T12:00:00').getTime()-DAYS[mode]*864e5).toISOString().slice(0,10);
  return prev.reduce((b,e)=>Math.abs(diffDays(e.date,target))<Math.abs(diffDays(b.date,target))?e:b,prev[0]);
 }
 const near=m=>DAYS[rs.base]&&m.B&&Math.abs(m.days-DAYS[rs.base])/DAYS[rs.base]>.4?'Não há avaliação exatamente nessa época. Usamos a mais próxima, de '+dshort(m.B.date)+' ('+span(m.days)+' antes).':'';
 function model(pid){
  const p=patient(pid),a=list(pid);if(!p||!a.length)return null;
  const C=a.find(e=>e.id===rs.cur)||a[a.length-1],B=baseFor(a,C,rs.base);
  const av=FOCUS[rs.focus][1],order=av||MET.map(m=>m[0]);
  const keys=order.filter(k=>M[k]&&val(C,k)!=null&&(!B||val(B,k)!=null));
  const rows=keys.map(k=>({k,b:B?val(B,k):null,c:val(C,k),ch:B?change(k,val(B,k),val(C,k),rs.focus):null}));
  return {p,a,C,B,days:B?diffDays(B.date,C.date):0,keys,rows,focusName:FOCUS[rs.focus][0]};
 }
 function resultHtml(m){
  if(!m)return '';const {p,C,B,rows}=m;
  if(!B)return `<div class="pg-empty empty"><b>Primeira avaliação</b><p>Ainda não há avaliação anterior para comparar. Mostramos só os valores de ${D(C.date)}.</p></div>${rows.map(r=>`<span class="pg-chip">${esc(M[r.k][1])}: ${fmt(r.c,M[r.k][3])} ${esc(M[r.k][2])}</span> `).join('')}`;
  const cards=rows.slice(0,4).map(r=>{const mm=M[r.k],c=r.ch,z=ref(r.k,p)?zone(ref(r.k,p),r.c):null;return `<article class="pg-card pg-${c.tone}"><small>${esc(mm[1])}</small><div class="pg-big">${fmt(r.c,mm[3])}<span> ${esc(mm[2])}</span></div><div class="pg-delta">${c.flat?'Estável':(c.d<0?'▼ ':'▲ ')+c.txt}</div><p>Antes: ${fmt(r.b,mm[3])} ${esc(mm[2])} em ${dshort(B.date)}.</p>${z?`<span class="pg-chip" style="background:${TONE[z[2]]}22;border-color:${TONE[z[2]]}">${esc(z[1])}</span>`:''}</article>`}).join('');
  const gk=rs.gauges?rows.filter(r=>ref(r.k,p)):[];
  const gs=gk.map(r=>{const g=gaugeSvg(r.k,r.c,r.b,p),z=zone(ref(r.k,p),r.c);return g?`<article class="pg-gauge"><header><b>${esc(M[r.k][1])}</b><span class="pg-chip" style="background:${TONE[z[2]]}22;border-color:${TONE[z[2]]}">${esc(z[1])}</span></header><div class="pg-gsvg">${g}</div><p>${esc(sentence(r.k,r.c,r.b,p))}</p></article>`:''}).join('');
  let curve='';
  if(rs.curve){const part=m.a.filter(e=>e.date>=B.date&&e.date<=C.date),ks=rows.map(r=>r.k).filter(k=>serie(part,k).length>=2).slice(0,4);if(part.length>=2&&ks.length){const W=Math.min(700,Math.max(300,(document.querySelector('#modal')?.clientWidth||innerWidth)-60));const o=lineSvg(part,ks,'rel',Math.round(W),W<500?260:300,{});if(o)curve=`<h3 class="pg-h">Curva no período</h3><div class="pg-svg">${o.svg}</div><div class="pg-chips">${ks.map(k=>`<span class="pg-chipbtn on" style="--c:${M[k][5]}"><i></i>${esc(M[k][1])}</span>`).join('')}</div>`}}
  const table=rs.table?`<h3 class="pg-h">Todas as medidas</h3><div class="table-wrap"><table><thead><tr><th>Medida</th><th>${dshort(B.date)}</th><th>${dshort(C.date)}</th><th>Mudança</th></tr></thead><tbody>${rows.map(r=>`<tr><th scope="row">${esc(M[r.k][1])}</th><td>${fmt(r.b,M[r.k][3])} ${esc(M[r.k][2])}</td><td>${fmt(r.c,M[r.k][3])} ${esc(M[r.k][2])}</td><td><span class="pg-tag pg-${r.ch.tone}">${r.ch.flat?'estável':(r.ch.d<0?'▼ ':'▲ ')+r.ch.txt}</span></td></tr>`).join('')}</tbody></table></div>`:'';
  return `<p class="pg-how"><b>${esc(m.focusName)}</b> · comparando <b>${D(B.date)}</b> com <b>${D(C.date)}</b> (${span(m.days)} de diferença)</p>${near(m)?`<p class="pg-hint">${esc(near(m))}</p>`:''}<div class="pg-cards">${cards}</div>${gs?`<h3 class="pg-h">Faixas de referência</h3><div class="pg-gauges">${gs}</div>`:''}${curve}${table}${rs.notes?`<div class="pg-read"><b>Orientações:</b> ${esc(rs.notes)}</div>`:''}`;
 }
 function resultDialog(pid,evalId){
  const a=list(pid),p=patient(pid);if(!p)return;if(!a.length)return toast('Registre uma avaliação primeiro.');
  rs.pid=pid;rs.cur=evalId||a[a.length-1].id;if(rs.cur&&!a.find(e=>e.id===rs.cur))rs.cur=a[a.length-1].id;
  const evo=a.map(e=>`<option value="${e.id}"${e.id===rs.cur?' selected':''}>${D(e.date)}</option>`).join('');
  dialog('Resultado da avaliação · '+p.name,`<div class="rs-form"><label>Avaliação de<select onchange="Progress.rs('cur',this.value)">${evo}</select></label>
   <label>Comparar com<select onchange="Progress.rs('base',this.value)">${BASES.map(([k,t])=>`<option value="${k}"${rs.base===k?' selected':''}>${t}</option>`).join('')}<optgroup label="Uma avaliação específica">${a.map(e=>`<option value="id:${e.id}"${rs.base==='id:'+e.id?' selected':''}>${D(e.date)}</option>`).join('')}</optgroup></select></label>
   <label>Foco<select onchange="Progress.rs('focus',this.value)">${Object.entries(FOCUS).map(([k,v])=>`<option value="${k}"${rs.focus===k?' selected':''}>${v[0]}</option>`).join('')}</select></label>
   <fieldset class="rs-opts"><legend>Incluir</legend><label><input type="checkbox" ${rs.gauges?'checked':''} onchange="Progress.rs('gauges',this.checked)"> Faixas de referência</label><label><input type="checkbox" ${rs.curve?'checked':''} onchange="Progress.rs('curve',this.checked)"> Curva no período</label><label><input type="checkbox" ${rs.table?'checked':''} onchange="Progress.rs('table',this.checked)"> Tabela completa</label></fieldset>
   <label class="rs-notes">Orientações para o paciente (opcional)<textarea rows="3" oninput="Progress.rs('notes',this.value,true)" placeholder="Ex.: manter a hidratação e retornar em 30 dias.">${esc(rs.notes)}</textarea></label></div>
   <div class="pg pg-present" id="rs-prev">${resultHtml(model(pid))}</div>`,
   btn('Fechar','closeModal()','','ghost')+btn('Enviar por WhatsApp','Progress.resultWa()','send','secondary wa')+btn('Gerar PDF do resultado','Progress.resultPDF()','doc','secondary pdf-btn'),true);
 }
 function rsSet(k,v,quiet){rs[k]=v;if(k==='cur'&&rs.base.startsWith('id:'))rs.base='prev';const el=document.getElementById('rs-prev');if(el&&!(quiet&&k==='notes'))el.innerHTML=resultHtml(model(rs.pid));else if(el&&k==='notes')el.innerHTML=resultHtml(model(rs.pid))}
 function resultWa(){
  const m=model(rs.pid);if(!m)return;if(!m.B)return toast('Ainda não há avaliação anterior para comparar.');
  const lines=m.rows.slice(0,6).map(r=>`▪️ *${M[r.k][1]}:* ${fmt(r.b,M[r.k][3])} → ${fmt(r.c,M[r.k][3])} ${M[r.k][2]} (*${r.ch.flat?'estável':r.ch.txt}*) ${Msg.mark(r.ch)}`.trim());
  shareDialog(m.p,Msg.result(m.p,dshort(m.C.date),dshort(m.B.date),span(m.days),lines,rs.notes));
 }
 async function resultPDF(){
  try{
   const m=model(rs.pid);if(!m)return;const {p,C,B,rows,a}=m;if(!B)return toast('Ainda não há avaliação anterior para comparar.');
   const {PDFDocument,StandardFonts,rgb}=PDFLib,pdf=await PDFDocument.create(),nf=await pdf.embedFont(StandardFonts.Helvetica),bf=await pdf.embedFont(StandardFonts.HelveticaBold);
   const col=h=>rgb(...h.replace('#','').match(/../g).map(v=>parseInt(v,16)/255)),clean=x=>String(x??'').replace(/[▼▲]/g,'').replace(/[^\x20-\x7e\xa0-\xff]/g,'-');
   const W=595.28,H=841.89,L=36,A=W-2*L,prof=state.profile||{};let pg,y;const pages=[];
   const T=(t,x,yy,size=10,f=nf,c='#102e4d',al='l',max=A)=>{t=clean(t);let sz=size;while(f.widthOfTextAtSize(t,sz)>max&&sz>6)sz-=.5;const w=f.widthOfTextAtSize(t,sz);pg.drawText(t,{x:al==='r'?x-w:al==='c'?x-w/2:x,y:yy,size:sz,font:f,color:col(c)})};
   const wrap=(t,w,size)=>{const out=[];let ln='';for(const wd of clean(t).split(/\s+/)){const q=ln?ln+' '+wd:wd;if(nf.widthOfTextAtSize(q,size)>w&&ln){out.push(ln);ln=wd}else ln=q}if(ln)out.push(ln);return out};
   const para=(t,x,yy,w,size=9.5,c='#334a42',lh=13)=>{for(const l of wrap(t,w,size)){T(l,x,yy,size,nf,c);yy-=lh}return yy};
   const newPage=()=>{pg=pdf.addPage([W,H]);pages.push(pg);pg.drawRectangle({x:0,y:H-70,width:W,height:70,color:col('#0a284b')});T(prof.clinic||prof.name||'NutriFlow Clinical',L,H-34,16,bf,'#ffffff','l',A-170);T('Resultado da avaliação · '+m.focusName,L,H-54,10.5,nf,'#cfe0f2');T(p.name,W-L,H-34,13,bf,'#ffffff','r',200);T(dshort(C.date)+' comparada com '+dshort(B.date),W-L,H-54,9.5,nf,'#cfe0f2','r',230);y=H-96};
   const blank=(w,h)=>new Promise(r=>{const c=document.createElement('canvas');c.width=w*2;c.height=h*2;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#6b7f90';x.font='28px sans-serif';x.fillText('Gráfico indisponível neste navegador',24,56);c.toBlob(async b=>r(new Uint8Array(await b.arrayBuffer())),'image/png')});const embed=async(svg,w,h)=>pdf.embedPng(await png(svg,w,h,2).catch(()=>blank(w,h)));const img=(im,x,yy,w)=>{const h=w*im.height/im.width;pg.drawImage(im,{x,y:yy-h,width:w,height:h});return h};
   newPage();
   T('Comparando '+dshort(B.date)+' com '+dshort(C.date),L,y,14,bf);y-=15;T(span(m.days)+' de diferença entre as duas avaliações.'+(near(m)?' '+near(m):''),L,y,9.5,nf,'#47607a','l',A);y-=18;
   const top=rows.slice(0,4),cw=(A-12*(top.length-1))/Math.max(top.length,1);
   top.forEach((r,i)=>{const mm=M[r.k],c=r.ch,x=L+i*(cw+12),tone=c.tone==='good'?'#12805c':c.tone==='warn'?'#c27a00':'#5a6b63';
    pg.drawRectangle({x,y:y-92,width:cw,height:92,color:col('#f4f8f6'),borderColor:col('#d3e0d9'),borderWidth:1});pg.drawRectangle({x,y:y-92,width:4,height:92,color:col(tone)});
    T(mm[1],x+12,y-16,9,nf,'#5a6b63','l',cw-16);T(fmt(r.c,mm[3])+' '+mm[2],x+12,y-40,18,bf,'#102e4d','l',cw-16);T(c.flat?'estável':(c.d<0?'diminuiu ':'aumentou ')+c.txt.replace(/^[-+]/,''),x+12,y-58,10.5,bf,tone,'l',cw-16);T('antes: '+fmt(r.b,mm[3])+' em '+dshort(B.date),x+12,y-76,8.5,nf,'#5a6b63','l',cw-16)});
   y-=112;
   const gk=rs.gauges?rows.filter(r=>ref(r.k,p)):[];
   if(gk.length){T('Faixas de referência',L,y,14,bf);y-=16;y=para('Verde é a faixa ideal. O triângulo escuro é a medida desta avaliação; o claro mostra a avaliação anterior.',L,y,A,9,'#47607a');y-=6;
    const gw=(A-16)/2;let i=0;
    for(const r of gk){const cc=i%2,x=L+cc*(gw+16);if(cc===0&&y<150)newPage();const im=await embed(gaugeSvg(r.k,r.c,r.b,p,420),420,62),z=zone(ref(r.k,p),r.c);
     T(M[r.k][1],x,y,10,bf,'#102e4d','l',gw-90);pg.drawRectangle({x:x+gw-92,y:y-4,width:92,height:14,color:col(TONE[z[2]]),opacity:.35});T(z[1],x+gw-46,y,8,bf,'#102e4d','c',88);
     const h=img(im,x,y-6,gw);wrap(sentence(r.k,r.c,r.b,p),gw,8.5).slice(0,3).forEach((l,j)=>T(l,x,y-6-h-10-j*11,8.5,nf,'#334a42'));
     if(cc===1||r===gk[gk.length-1])y-=6+h+10+36+10;i++}
   }
   if(rs.curve){const part=a.filter(e=>e.date>=B.date&&e.date<=C.date),ks=rows.map(r=>r.k).filter(k=>serie(part,k).length>=2).slice(0,4);
    if(part.length>=2&&ks.length){if(y<330)newPage();T('Curva no período',L,y,14,bf);y-=14;const o=lineSvg(part,ks,'rel',720,340,{});const im=await embed(o.svg,720,340),h=img(im,L,y,A);y-=h+8;
     let x=L;for(const k of ks){const t=M[k][1],w=bf.widthOfTextAtSize(clean(t),8.5)+22;if(x+w>W-L){x=L;y-=14}pg.drawRectangle({x,y:y-1,width:10,height:10,color:col(M[k][5])});T(t,x+14,y,8.5,bf,'#102e4d');x+=w+8}y-=22;
     y=para('A linha tracejada é o ponto de partida (0%). Abaixo dela, a medida diminuiu; acima, aumentou.',L,y,A,9,'#47607a');y-=12}}
   if(rs.table){if(y<200)newPage();T('Todas as medidas',L,y,14,bf);y-=18;T('Medida',L,y,9,bf,'#5a6b63');T(dshort(B.date),L+210,y,9,bf,'#5a6b63','r');T(dshort(C.date),L+300,y,9,bf,'#5a6b63','r');T('Mudança',L+330,y,9,bf,'#5a6b63');y-=6;pg.drawLine({start:{x:L,y},end:{x:W-L,y},thickness:.8,color:col('#c9d6ce')});y-=14;
    for(const r of rows){if(y<110)newPage();const mm=M[r.k];T(mm[1],L,y,9.5,nf);T(fmt(r.b,mm[3])+' '+mm[2],L+210,y,9.5,nf,'#102e4d','r');T(fmt(r.c,mm[3])+' '+mm[2],L+300,y,9.5,nf,'#102e4d','r');T(r.ch.flat?'estável':(r.ch.d<0?'diminuiu ':'aumentou ')+r.ch.txt.replace(/^[-+]/,''),L+330,y,9.5,bf,r.ch.tone==='good'?'#12805c':r.ch.tone==='warn'?'#c27a00':'#5a6b63');y-=15}y-=8}
   if(rs.notes.trim()){if(y<130)newPage();pg.drawRectangle({x:L,y:y-16-Math.max(1,wrap(rs.notes,A-24,10).length)*14-6,width:A,height:Math.max(1,wrap(rs.notes,A-24,10).length)*14+30,color:col('#eef6ff'),borderColor:col('#c7dcf3'),borderWidth:1});T('Orientações para você',L+12,y-14,10.5,bf,'#145cd0');y=para(rs.notes,L+12,y-30,A-24,10,'#24372f',14)-16}
   if(y<90)newPage();y=para('Este resultado compara duas avaliações e usa faixas gerais de referência (OMS e tabelas por sexo e idade). Não é diagnóstico e não substitui a orientação do seu nutricionista. Dobras e bioimpedância só são comparáveis quando medidas pelo mesmo método e aparelho.',L,y-4,A,8.5,'#5a6b63',12);
   pages.forEach((pp,i)=>{pg=pp;pg.drawLine({start:{x:L,y:40},end:{x:W-L,y:40},thickness:.6,color:col('#d3e0d9')});T([prof.name,prof.registration&&('CRN '+prof.registration),prof.phone].filter(Boolean).join(' · ')||'NutriFlow Clinical',L,28,8,nf,'#47607a','l',300);T('NutriFlow Clinical v'+(typeof VERSION!=='undefined'?VERSION:'')+' · Desenvolvido por Bruno Rizzieri  |  '+(i+1)+'/'+pages.length,W-L,28,8,nf,'#47607a','r',300)});
   download('Resultado-'+p.name.replace(/[^\p{L}\p{N}]+/gu,'-')+'-'+C.date+'.pdf',await pdf.save(),'application/pdf');
   try{Reports.log(p.id,'Resultado da avaliação de '+dshort(C.date)+' (comparado com '+dshort(B.date)+')','Resultado da avaliação');await persist('Resultado da avaliação gerado',p.name)}catch{}
   toast('PDF do resultado gerado.');
  }catch(e){console.error(e);toast('Não foi possível gerar o PDF: '+(e.message||e))}
 }
 Object.assign(act,{result:resultDialog,rs:rsSet,resultWa,resultPDF,_model:model,_baseFor:baseFor});
 act.makePDF=makePDF;
 const _ep=typeof evaluationsPanel==='function'?evaluationsPanel:null;
 if(_ep)evaluationsPanel=function(p){const h=_ep(p).replace(/(<button[^>]*onclick="evaluationForm\('([^']+)'\)"[^>]*>(?:(?!<\/button>)[\s\S])*<\/button>)/g,(m0,b,id)=>b+`<button type="button" class="btn secondary small pdf-btn" onclick="Progress.result('${p.id}','${id}')">Resultado PDF</button>`);return panel(p)+h};
 return Object.assign(act,{panel,_lineSvg:lineSvg,_ref:ref,_zone:zone,_change:change});
})();
