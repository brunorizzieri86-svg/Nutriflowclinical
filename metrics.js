'use strict';
const Metrics=(()=>{
const groups=[
 ['Medidas gerais',[['weight','Peso','kg',2],['height','Altura','m',2],['bmi','IMC','kg/m²',1],['mass','Massa muscular informada','kg',2]]],
 ['Circunferências',[['waist','Cintura'],['abdomen','Abdômen'],['chest','Tórax'],['arm','Braço'],['hip','Quadril'],['thigh','Coxa'],['calf','Panturrilha']].map(x=>[...x,'cm',1])],
 ['Dobras cutâneas',[['foldChest','Torácica'],['foldAx','Axilar média'],['foldBack','Subescapular'],['foldTri','Tricipital'],['foldBi','Bicipital'],['foldHip','Suprailíaca'],['foldAb','Abdominal'],['foldLeg','Coxa']].map(x=>[...x,'mm',1])],
 ['Composição por dobras',[['fatFold','Gordura por dobras','%',1],['foldFat','Massa gorda','kg',2],['foldLean','Massa livre de gordura','kg',2]]],
 ['Bioimpedância',[['fatBia','Gordura por bioimpedância','%',1],['biaFat','Massa gorda','kg',2],['biaLean','Massa livre de gordura','kg',2],['muscle','Músculo esquelético','%',1],['visceral','Gordura visceral','nível',1],['bodyAge','Idade corporal','anos',0],['basal','Metabolismo basal','kcal/dia',0]]]
];
const all=groups.flatMap(g=>g[1]),derived=['bmi','foldFat','foldLean','biaFat','biaLean'],inputs=all.filter(([k])=>!derived.includes(k));
const valid=v=>v!==''&&v!=null&&Number.isFinite(+v);
function value(e,k){
 if(!e)return null;
 if(k==='bmi')return e.weight>0&&e.height>0?N.bmi(e):null;
 if(derived.includes(k)){if(!(e.weight>0))return null;const b=N.body(e,k.startsWith('bia')?'fatBia':'fatFold');return b?b[k.endsWith('Fat')?'fat':'lean']:null}
 return valid(e[k])?+e[k]:null
}
function fmt(e,m){const n=value(e,m[0]);return n===null?'—':B(n,m[3])}
function compatible(a,b,k){
 if(!a||!b)return false;
 if(['fatFold','foldFat','foldLean'].includes(k)&&(!a.method||a.method.trim().toLowerCase()!==b.method?.trim().toLowerCase()))return false;
 if(groups[4][1].some(m=>m[0]===k)&&a.device&&b.device&&a.device.trim().toLowerCase()!==b.device.trim().toLowerCase())return false;
 return true
}
function delta(a,b,m,unit=true){
 const [k,,u,d]=m,x=value(a,k),y=value(b,k);
 if(x===null||y===null)return '—';
 if(!compatible(a,b,k))return 'N/C';
 const diff=+(y-x).toFixed(d);
 return (diff>0?'+':'')+B(diff,d)+(unit?' '+(u==='%'?'p.p.':u):'')
}
function rows(pid){return state.evaluations.filter(e=>e.patientId===pid).sort((a,b)=>a.date.localeCompare(b.date))}
function makeGroups(list){return groups.map(([title,ms])=>[title,ms.filter(m=>list.some(e=>value(e,m[0])!==null))]).filter(g=>g[1].length)}
function pair(list,previous){return [list.length>1?list.at(-2):previous,list.at(-1)]}
function table(list,previous){
 const [a,b]=pair(list,previous);if(!b)return '';
 return `<div class="cmp"><h3>${a?'Comparação com a avaliação anterior':'Primeira avaliação'}</h3><p>${a?D(a.date)+' → ':''}${D(b.date)}</p><div class="cmp-line labels"><b>Medida</b><b>Anterior</b><b>Atual</b><b>Variação</b></div>${makeGroups([a,b]).map(([title,ms])=>`<h4>${title}</h4>${ms.map(m=>`<div class="cmp-line"><span>${m[1]} <small>${m[2]}</small></span><span>${fmt(a,m)}</span><b>${fmt(b,m)}</b><span>${delta(a,b,m,false)}${m[2]==='%'&&valid(value(a,m[0]))&&valid(value(b,m[0]))&&compatible(a,b,m[0])?' pp':''}</span></div>`).join('')}`).join('')}<small>— sem medida · pp = pontos percentuais · N/C = método ou aparelho diferente ou protocolo ausente. As massas gorda e livre de gordura são estimativas de cada método.</small></div>`
}
function points(list,m,w,h){
 const dates=list.map(e=>Date.parse(e.date)),vals=list.map(e=>value(e,m[0])),nums=vals.filter(valid);
 if(!nums.length)return [];
 const min=Math.min(...nums),max=Math.max(...nums),span=max-min||1;
 return vals.map((v,i)=>v===null?null:{x:dates.at(-1)===dates[0]?list.length===1?w/2:i*w/(list.length-1):w*(dates[i]-dates[0])/(dates.at(-1)-dates[0]),y:max===min?h/2:h*(max-v)/span,v,i,link:i>0&&vals[i-1]!==null&&compatible(list[i-1],list[i],m[0])})
}
function trend(a,b,m,goals={}){
 const [key,,u,d]=m,g=goals?.[key],x=value(a,key),y=value(b,key);
 const neutral=(label)=>({label,color:'#285EA5'});
 if(!valid(g)||+g<=0)return neutral('Sem meta');
 if(x===null||y===null||!compatible(a,b,key))return neutral('Sem comparação');
 const scale=10**d,dist=v=>Math.abs(Math.round(v*scale)-Math.round(g*scale)),diff=dist(y)-dist(x);
 if(diff>0)return {label:'Regressão',color:'#C12339'};
 if(!dist(y))return {label:'Meta atingida',color:'#057552'};
 return diff<0?{label:'Progresso',color:'#057552'}:neutral('Mesma distância')
}
function target(m,goals){const g=goals?.[m[0]];return valid(g)&&+g>0?'Meta '+B(+g,m[3])+' '+m[2]:''}
function graph(list,m,goals={}){
 const pts=points(list,m,264,68),[a,b]=pair(list);
 if(!pts.length)return '';
 const status=trend(a,b,m,goals),goal=target(m,goals);
 const segment=i=>trend(list[i-1],list[i],m,goals);
 const path=pts.map((v,i)=>{if(!v?.link)return '';const prev=pts[i-1],mid=(prev.x+v.x)/2;return `<path d="M${prev.x} ${prev.y} C${mid} ${prev.y} ${mid} ${v.y} ${v.x} ${v.y}" fill="none" stroke="${segment(i).color}" stroke-width="2.6"/>`}).join('');
 return `<article class="curve" style="color:${status.color};background:linear-gradient(135deg,${status.color}0e,#fbfdff)"><header><b>${m[1]} · ${m[2]}</b><strong>${fmt(b,m)}</strong></header><div class="trend-line"><b>${status.label}</b><span>${goal}</span></div><small>Desde a anterior &nbsp; ${delta(a,b,m)}</small><svg viewBox="0 0 300 116" role="img" aria-label="${m[1]} ao longo do tempo"><g transform="translate(18 18)">${[0,34,68].map(y=>`<path d="M0 ${y}h264" stroke="#dce6f1" stroke-dasharray="3 3"/>`).join('')}${path}${pts.map(v=>v?`<circle cx="${v.x}" cy="${v.y}" r="${v.i===pts.length-1?5:3.5}" stroke="white" stroke-width="1.5" fill="${segment(v.i).color}"><title>${segment(v.i).label} · ${D(list[v.i].date)} · ${fmt(list[v.i],m)}</title></circle>${pts.length<=7?`<text x="${v.x}" y="${v.y-8}" text-anchor="middle" font-size="9" fill="#133459">${fmt(list[v.i],m)}</text>`:''}`:'').join('')}</g><text x="1" y="110" font-size="10" fill="#466480">${D(list[0].date)}</text><text x="299" y="110" text-anchor="end" font-size="10" fill="#466480">${D(b.date)}</text></svg></article>`
}
function top(list){return ['weight','waist','fatBia','biaLean','fatFold','foldLean','hip','muscle','abdomen','bmi'].map(k=>all.find(m=>m[0]===k)).filter(m=>list.filter(e=>value(e,m[0])!==null).length>=2).slice(0,4)}
function dashboard(list,previous,goals={}){
 if(!list.length)return '';
 const series=list.length===1&&previous?[previous,...list]:list;
 return `<section class="evo-board"><div class="curve-heading"><h2>Curvas de evolução</h2><span>${series.length} ${series.length===1?'avaliação':'avaliações'}</span></div>${series.length>1?`<div class="trend-key"><b style="color:#057552">Progresso</b> mais perto da meta · <b style="color:#C12339">Regressão</b> mais longe · <b style="color:#285EA5">Azul</b> neutro</div><div class="curve-grid">${top(series).map(m=>graph(series,m,goals)).join('')}</div><button class="detail-jump" onclick="Metrics.explore()"><span>Explorar todas as medidas por período</span>${I('chevron')}</button>`:'<p>As curvas aparecerão após a próxima avaliação.</p>'}${table(list,previous)}</section>`
}
function explore(){
 const list=view==='document'?documentDraft.assessments:rows(patientId);
 const series=view==='document'&&list.length===1&&documentDraft.previous?[documentDraft.previous,...list]:list;
 const opts=makeGroups(series).map(([name,ms])=>`<optgroup label="${name}">${ms.map(m=>`<option value="${m[0]}">${m[1]} (${m[2]})</option>`).join('')}</optgroup>`).join('');
 dialog('Evolução por medida',`<div class="stack"><select aria-label="Medida" id="curve-id">${opts}</select><select aria-label="Período" id="curve-count"><option value="0">Todo o histórico disponível</option><option value="3">Últimas 3 avaliações</option><option value="6">Últimas 6 avaliações</option><option value="12">Últimas 12 avaliações</option></select><div id="curve-detail"></div></div>`);
 const get=id=>document.getElementById(id),update=()=>{const m=all.find(m=>m[0]===get('curve-id').value),data=series.slice(-Number(get('curve-count').value));get('curve-detail').innerHTML=(graph(data,m,view==='document'?documentDraft.goals:goalsFor(patient(patientId)))||'<p>Sem medidas neste período.</p>')+[...data].reverse().map(e=>`<div class="curve-heading"><span>${D(e.date)}</span><b>${fmt(e,m)} ${m[2]}</b></div>`).join('')};
 get('curve-id').onchange=get('curve-count').onchange=update;update()
}
return {trend,target,groups,all,inputs,value,fmt,delta,rows,makeGroups,pair,table,points,top,dashboard,explore}
})();
