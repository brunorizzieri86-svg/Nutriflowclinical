'use strict';
/* Importação de fichas de evolução corporal (PDF ou Excel): datas nas colunas, medidas nas linhas. */
const EvoImport=(()=>{
 const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const pad=x=>String(x).padStart(2,'0');
 let files=[],busy=false;
 const LABEL={fields:{weight:'Peso',height:'Altura',mass:'Massa muscular',fatFold:'% gordura (dobras)',waist:'Cintura',abdomen:'Abdômen',chest:'Tórax',arm:'Braço',hip:'Quadril',thigh:'Coxa',calf:'Panturrilha',foldChest:'Dobra torácica',foldAx:'Dobra axilar média',foldBack:'Dobra subescapular',foldTri:'Dobra tricipital',foldBi:'Dobra bicipital',foldHip:'Dobra suprailíaca',foldAb:'Dobra abdominal',foldLeg:'Dobra coxa',fatBia:'% gordura (bioimpedância)',muscle:'Músculo esquelético',visceral:'Gordura visceral',bodyAge:'Idade corporal',basal:'Metabolismo basal'}};
 /* ---------- datas e números ---------- */
 function toDate(v){
  const s=String(v??'').trim();let m=s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2}|\d{4})$/);
  if(m){let y=+m[3];if(y<100)y+=y>=70?1900:2000;const d=+m[1],mo=+m[2];if(mo<1||mo>12||d<1||d>31||y<1990||y>2100)return '';return y+'-'+pad(mo)+'-'+pad(d)}
  m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return m[0];
  if(/^\d{5}(\.\d+)?$/.test(s)&&+s>30000&&+s<60000){const d=new Date(Date.UTC(1899,11,30)+Math.floor(+s)*864e5);return d.toISOString().slice(0,10)}
  return '';
 }
 function toNum(t,key){
  let s=String(t??'').trim();if(!s||/^[-–—]+$/.test(s))return null;
  s=s.replace(/[^\d.,\-]/g,'');if(!/\d/.test(s))return null;
  if(s.includes(',')) s=s.replace(/\./g,'').replace(',','.');
  else if(key==='basal'||/^\d{1,3}(\.\d{3})+$/.test(s)&&key!=='weight') s=s.replace(/\./g,'');
  const n=Number(s);return Number.isFinite(n)?n:null;
 }
 /* ---------- rótulo → campo ---------- */
 function field(label,sec){
  const n=norm(label);if(!n||n==='referencia')return null;
  if(n==='imc'||n.startsWith('imc'))return 'skip';
  if(n==='peso'||n==='pesokg')return 'weight';
  if(n.startsWith('altura'))return 'height';
  if(n.includes('massamuscular'))return 'mass';
  if(n.includes('idadecorporal'))return 'bodyAge';
  if(n.includes('visceral'))return 'visceral';
  if(n.includes('metabolismo')||n==='tmb'||n==='basal')return 'basal';
  if(n.includes('gordura')||n.includes('gord')){return sec==='bia'||n.includes('corporal')||n.includes('bioimped')?'fatBia':'fatFold'}
  if(n.includes('musculo'))return 'muscle';
  const dob=sec==='dobras';
  if(n.startsWith('torax')||n.startsWith('toraci')) return dob?'foldChest':'chest';
  if(n.startsWith('axilar'))return 'foldAx';
  if(n.startsWith('subescap'))return 'foldBack';
  if(n.startsWith('tricip'))return 'foldTri';
  if(n.startsWith('bicip'))return 'foldBi';
  if(n.startsWith('supra'))return 'foldHip';
  if(n.startsWith('abdom'))return dob?'foldAb':'abdomen';
  if(n.startsWith('coxa'))return dob?'foldLeg':'thigh';
  if(n.startsWith('cintura'))return 'waist';
  if(n.startsWith('braco'))return 'arm';
  if(n.startsWith('quadril'))return 'hip';
  if(n.startsWith('pantur'))return 'calf';
  return null;
 }
 const secOf=n=>n.includes('circunfer')?'circ':n.includes('dobra')&&n.length<14?'dobras':n.includes('bioimped')?'bia':n.includes('medidasgerais')||n.includes('antropom')?'geral':null;
 /* ---------- grade → avaliações ---------- */
 function transpose(g){const w=Math.max(0,...g.map(r=>r.length)),t=[];for(let j=0;j<w;j++)t.push(g.map(r=>r[j]??''));return t}
 function fromGrid(grid){
  for(const g of [grid,transpose(grid)]){
   let hi=-1,cols=[];
   for(let i=0;i<Math.min(g.length,40);i++){const c=[];(g[i]||[]).forEach((x,j)=>{const d=toDate(x);if(d)c.push({j,date:d})});if(c.length>=2&&c.length>cols.length){hi=i;cols=c}}
   if(hi<0)continue;
   const evs=cols.map(c=>({date:c.date,v:{},warn:[]}));let sec=null;const found=new Set();
   for(let i=hi+1;i<g.length;i++){
    const r=g[i]||[];let label='',li=-1;
    for(let j=0;j<cols[0].j;j++){if(String(r[j]??'').trim()){label=String(r[j]).trim();li=j;break}}
    if(!label)continue;
    const hasVal=cols.some(c=>String(r[c.j]??'').trim());
    if(!hasVal){const s=secOf(norm(label));if(s)sec=s;continue}
    const k=field(label,sec);if(!k||k==='skip')continue;
    cols.forEach((c,x)=>{
     const raw=String(r[c.j]??'').trim();if(!raw)return;
     if(k==='muscle'&&/kg/i.test(raw)){evs[x].warn.push('Músculo esquelético veio em kg ('+raw+') e foi ignorado; o sistema usa %.');return}
     let n=toNum(raw,k);if(n==null)return;
     if(k==='height'&&n>=50&&n<=250)n=n/100;
     if(k==='weight'&&(n<20||n>400)){evs[x].warn.push('Peso fora do esperado ('+raw+') ignorado.');return}
     evs[x].v[k]=n;found.add(k);
    });
   }
   const out=evs.filter(e=>Object.keys(e.v).length);
   if(out.length)return {evs:out,fields:[...found]};
  }
  return null;
 }
 /* ---------- leitura de arquivos ---------- */
 let pdfjs=null;
 async function loadPdf(){
  if(pdfjs)return pdfjs;
  try{
   if(window.__PDFJS){const blob=(b,t)=>URL.createObjectURL(new Blob([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],{type:t}));pdfjs=await import(blob(window.__PDFJS.lib,'text/javascript'));pdfjs.GlobalWorkerOptions.workerSrc=blob(window.__PDFJS.worker,'text/javascript')}
   else{pdfjs=await import('./vendor/pdf.min.mjs');pdfjs.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.min.mjs',document.baseURI).href}}
  catch(e){pdfjs=null;throw Error('Não consegui ler este PDF neste navegador. Tente abrir o sistema pelo Chrome ou, se preferir, salve a ficha como Excel (.xlsx) e importe de novo.')}
  return pdfjs;
 }
 async function pdfGrid(file){
  const lib=await loadPdf(),doc=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;let best=null;
  for(let p=1;p<=doc.numPages;p++){
   const tc=await (await doc.getPage(p)).getTextContent();
   const raw=tc.items.filter(x=>x.str).map(x=>({s:x.str,x:x.transform[4],w:x.width||0,y:x.transform[5]}));
   if(!raw.length)continue;
   const lines=[];for(const it of raw){const r=lines.find(r=>Math.abs(r.y-it.y)<=3);r?r.it.push(it):lines.push({y:it.y,it:[it]})}
   const rows=lines.sort((a,b)=>b.y-a.y).map(r=>{
    r.it.sort((a,b)=>a.x-b.x);const out=[];let cur=null;
    for(const i of r.it){
     if(!i.s.trim()){cur=null;continue}
     if(cur&&i.x-(cur.x+cur.w)<3.5&&!/^\s/.test(i.s)){cur.s+=i.s;cur.w=i.x+i.w-cur.x}
     else{cur={s:i.s,x:i.x,w:i.w};out.push(cur)}
    }
    out.forEach(o=>o.s=o.s.trim());return {y:r.y,it:out};
   }).filter(r=>r.it.length);
   if(!rows.length)continue;
   const h=rows.find(r=>r.it.filter(i=>toDate(i.s)).length>=2);if(!h)continue;
   const dc=h.it.filter(i=>toDate(i.s)).map(i=>i.x+i.w/2);
   const refItem=h.it.find(i=>norm(i.s)==='referencia'),refC=refItem?refItem.x+refItem.w/2:null;
   const gap=dc.length>1?Math.min(...dc.slice(1).map((c,i)=>c-dc[i])):60;
   const first=dc[0]-gap/2;
   const grid=[];
   for(const r of rows){
    const line=new Array(dc.length+1).fill('');
    const lab=r.it.filter(i=>i.x+i.w/2<first);line[0]=lab.map(i=>i.s).join(' ');
    for(const i of r.it.filter(i=>i.x+i.w/2>=first)){
     const c=i.x+i.w/2,all=refC==null?dc:[...dc,refC];
     let bi=0,bd=1e9;all.forEach((x,k)=>{const d=Math.abs(x-c);if(d<bd){bd=d;bi=k}});
     if(bi<dc.length)line[bi+1]=(line[bi+1]+' '+i.s).trim();
    }
    grid.push(line);
   }
   const hr=grid.findIndex(l=>l.slice(1).filter(toDate).length>=2);
   const hrow=grid[hr];hrow.forEach((x,k)=>{if(k>0&&!toDate(x)){const d=h.it.filter(i=>toDate(i.s))[k-1];if(d)hrow[k]=d.s}});
   if(!best||grid.length>best.length)best=grid;
  }
  if(!best)throw Error('Não encontrei a linha de datas neste PDF. Ele precisa ter as datas nas colunas e as medidas nas linhas.');
  return best;
 }
 async function readFile(file){
  const nm=file.name,patient=guessName(nm);
  let grid;
  if(/\.pdf$/i.test(nm))grid=await pdfGrid(file);
  else{const b=await Migration.book(file),tabs=b.names;let res=null;for(let k=0;k<tabs.length&&!res;k++){const g=(await b.read(k)).map(r=>r||[]);res=fromGrid(g)}
   if(!res)throw Error('Não encontrei uma linha de datas com medidas nesta planilha.');return {file:nm,name:patient,...res,pick:true}}
  const res=fromGrid(grid);if(!res)throw Error('Encontrei as datas, mas nenhuma medida conhecida (peso, circunferências, dobras...).');
  return {file:nm,name:patient,...res};
 }
 function guessName(f){
  let s=f.replace(/\.[^.]+$/,'').replace(/_/g,' ');
  s=s.replace(/^[0-9a-f]{8}-/i,'');if(/(corporal|f[ií]sica|antropom\S*)/i.test(s))s=s.replace(/^.*?(corporal|f[ií]sica|antropom\S*)\s*/i,'');else s=s.replace(/^(avalia\S*|ficha|planilha)\s*(de\s*)?/i,'');
  s=s.replace(/\s*\d{1,2}\s+\d{1,2}\s+\d{2,4}.*$/,'').replace(/\s*\d{6,}.*$/,'').replace(/\s*\(\d+\)\s*$/,'').trim();
  return s.replace(/\b\w/g,c=>c.toUpperCase());
 }
 /* ---------- interface ---------- */
 const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 function start(){
  files=[];
  dialog('Importar planilhas e PDFs',`<div class="evo-choose">
   <section class="imp-hero"><span class="imp-tag">PDF ou Excel · mais usado</span><h3>Fichas de evolução do paciente</h3>
   <p>A ficha que a nutricionista já usa hoje: <b>datas nas colunas</b> e medidas nas linhas (peso, circunferências, dobras, bioimpedância). Cada arquivo vira a <b>evolução de um paciente</b>. Pode escolher <b>vários arquivos de uma vez</b>: o nome do paciente é lido do nome do arquivo e você confere antes de importar.</p>
   <label class="imp-big" ondragover="event.preventDefault();this.classList.add('drag')" ondragleave="this.classList.remove('drag')" ondrop="event.preventDefault();this.classList.remove('drag');EvoImport.pick({files:event.dataTransfer.files})">Escolher fichas ou arrastar e soltar aqui<input id="evoFiles" type="file" multiple accept=".pdf,.xlsx,.csv" onchange="EvoImport.pick(this)"></label>
   <small>Sem pasta específica: pode selecionar todos os PDFs de uma vez.</small></section>
   <section class="imp-lists"><h3>Planilhas de lista (Excel ou CSV)</h3><p class="muted">Uma linha por registro. Escolha o tipo e o assistente sugere as colunas.</p>
   <div class="imp-grid">${[['patients','Pacientes','Cadastro de todos os pacientes'],['evaluations','Avaliações corporais','Peso, medidas e dobras por data'],['appointments','Consultas e agenda','Datas e horários marcados'],['follow','Acompanhamentos','Adesão, água, sono e relatos'],['goals','Metas','Metas e prazos dos pacientes'],['foods','Alimentos','Entram na Biblioteca'],['transactions','Financeiro','Receitas e despesas'],['notes','Prontuários','Relatos datados por paciente']].map(x=>`<button type="button" class="imp-opt" onclick="closeModal();Migration.start('${x[0]}')"><b>${x[1]}</b><span>${x[2]}</span></button>`).join('')}</div></section>
   <div id="evoOut"></div></div>`,btn('Fechar','closeModal()','', 'ghost'),true);
 }
 async function pick(input){
  const list=[...input.files];if(!list.length||busy)return;busy=true;
  const out=document.getElementById('evoOut');out.innerHTML='<p class="muted">Lendo '+list.length+' arquivo(s)...</p>';
  files=[];const errs=[];
  let done=0;const bar=()=>{out.innerHTML=`<div class="imp-prog" role="status"><div class="imp-bar"><i style="width:${Math.round(done/list.length*100)}%"></i></div><p>Lendo ${Math.min(done+1,list.length)} de ${list.length} arquivo(s)…</p></div>`};bar();
  for(const f of list){try{if(f.size>16*1024*1024)throw Error('Arquivo maior que 16 MB.');files.push(await readFile(f))}catch(e){errs.push(f.name+': '+e.message)}done++;bar();await new Promise(r=>setTimeout(r,0))}
  busy=false;
  if(!files.length){out.innerHTML='<p class="error-text" role="alert">'+errs.map(esc).join('<br>')+'</p>';return}
  review(errs);
 }
 function matches(name){const n=norm(name);return state.patients.find(p=>norm(p.name)===n)}
 function review(errs=[]){
  const body=files.map((f,i)=>{
   const p=matches(f.name),have=new Set(p?state.evaluations.filter(e=>e.patientId===p.id).map(e=>e.date):[]);
   f.evs.forEach(e=>{if(e.use===undefined)e.use=!have.has(e.date);e.dup=have.has(e.date)});
   const ks=f.fields.map(k=>LABEL.fields[k]||k);
   const needH=f.evs.some(e=>e.v.height==null)&&!knownH(f);
   return `<section class="evo-file" data-i="${i}"><header><b>${esc(f.file)}</b><span class="pill">${f.evs.length} avaliações</span></header>
    <div class="evo-who"><label>Paciente <small>(escolha um da lista para juntar à ficha existente)</small><input list="evoPts" value="${esc(f.name)}" oninput="EvoImport.name(${i},this.value)" aria-label="Nome do paciente do arquivo ${esc(f.file)}"></label>
    <span class="evo-status" id="evoSt${i}">${p?'Já cadastrado: as avaliações entram na ficha dele.':'Novo cadastro será criado.'}</span></div>
    ${needH?`<label class="evo-h">Altura (m) — a ficha não traz altura<input inputmode="decimal" placeholder="1,65" value="${f.h||''}" oninput="EvoImport.h(${i},this.value)" aria-label="Altura em metros"></label>`:''}
    <div class="table-wrap"><table><thead><tr><th>Usar</th><th>Data</th><th>Peso</th><th>Cintura</th><th>% gordura</th><th>Medidas lidas</th></tr></thead><tbody>${f.evs.map((e,j)=>`<tr${e.dup?' class="evo-dup"':''}><td><input type="checkbox" ${e.use?'checked':''} onchange="EvoImport.use(${i},${j},this.checked)" aria-label="Importar ${D(e.date)}"></td><td>${D(e.date)}${e.dup?' <small>(já existe)</small>':''}</td><td>${e.v.weight??'-'}</td><td>${e.v.waist??'-'}</td><td>${e.v.fatFold??e.v.fatBia??'-'}</td><td>${Object.keys(e.v).length}${e.warn.length?' <small title="'+esc(e.warn.join(' '))+'">⚠</small>':''}</td></tr>`).join('')}</tbody></table></div>
    <p class="muted"><small>Campos reconhecidos: ${esc(ks.join(', '))}.</small></p></section>`}).join('');
  const sumP=new Set(files.map(f=>norm(f.name))).size,sumNew=files.filter(f=>!matches(f.name)).length,sumE=files.reduce((a,f)=>a+f.evs.filter(x=>x.use).length,0);
  dialog('Conferir antes de importar',`<section class="imp-sum" role="status"><div><b>${files.length}</b><span>arquivo(s)</span></div><div><b>${sumP}</b><span>paciente(s)${sumNew?' · '+sumNew+' novo(s)':''}</span></div><div><b>${sumE}</b><span>avaliações para importar</span></div></section><p class="muted">Está tudo certo? Clique em <b>Importar tudo</b>. Se algum nome estiver errado, corrija abaixo antes.</p><datalist id="evoPts">${state.patients.map(p=>`<option value="${esc(p.name)}"></option>`).join('')}</datalist>`+(errs.length?'<p class="error-text" role="alert">'+errs.map(esc).join('<br>')+'</p>':'')+'<p class="muted">Cada coluna de data vira uma avaliação na ficha do paciente. Datas que já existem ficam desmarcadas.</p>'+body,btn('Voltar','EvoImport.start()','','ghost')+btn('Importar tudo','EvoImport.save()','download','primary'),true);
 }
 function knownH(f){
  if(f.h)return f.h;const own=f.evs.find(e=>e.v.height!=null);if(own)return own.v.height;
  const p=matches(f.name);const old=p&&state.evaluations.filter(e=>e.patientId===p.id&&e.height).sort((a,b)=>b.date.localeCompare(a.date))[0];return old?old.height:0;
 }
 function h(i,v){const n=toNum(v,'height');files[i].h=n&&n>=0.5&&n<=2.5?n:(n>=50&&n<=250?n/100:0)}
 function name(i,v){files[i].name=v;const p=matches(v),el=document.getElementById('evoSt'+i);if(el)el.textContent=p?'Já cadastrado: as avaliações entram na ficha dele.':'Novo cadastro será criado.'}
 function use(i,j,v){files[i].evs[j].use=v}
 async function save(){
  try{
   const copy=structuredClone(state);let np=0,ne=0,skipped=0;
   for(const f of files){
    const nm=f.name.trim();if(!nm)throw Error('Informe o nome do paciente de '+f.file+'.');
    const sel=f.evs.filter(e=>e.use);if(!sel.length)continue;
    let p=copy.patients.find(x=>norm(x.name)===norm(nm));
    if(!p){p={id:U(),name:nm,birth:'',phone:'',email:'',sex:'',goal:'',status:'Ativo',createdAt:new Date().toISOString()};copy.patients.push(p);np++}
    const have=new Set(copy.evaluations.filter(e=>e.patientId===p.id).map(e=>e.date));
    for(const e of sel){
     if(have.has(e.date))continue;
     const rec={id:U(),patientId:p.id,date:e.date,device:'',notes:'Importado de '+f.file,...e.v};
     if(rec.height==null)rec.height=knownH(f);
     if(!(rec.weight>0)||!(rec.height>0)){skipped++;continue}
     if(rec.fatFold!=null)rec.method='Importado da ficha (protocolo não informado)';
     if(rec.mass!=null&&rec.weight!=null&&rec.mass>rec.weight)delete rec.mass;
     copy.evaluations.push(rec);ne++;
    }
   }
   if(!ne)throw Error(skipped?'Faltam peso ou altura nas avaliações marcadas. Informe a altura e tente de novo.':'Nenhuma avaliação marcada para importar.');
   copy.audit.unshift({id:U(),action:'Importação de ficha de evolução',entity:ne+' avaliações · '+np+' pacientes novos',at:new Date().toISOString()});
   N.validate(copy);
   await (saveQueue=saveQueue.catch(()=>{}).then(()=>N.write(mode,copy)));
   state=copy;render();
   dialog('Importação concluída','<p><b>'+ne+' avaliação(ões)</b> importada(s)'+(np?' e <b>'+np+' paciente(s) novo(s)</b> cadastrado(s)':'')+'.</p>'+(skipped?'<p class="muted">'+skipped+' avaliação(ões) ficaram de fora por falta de peso ou altura.</p>':'')+'<p>Abra a ficha do paciente e acesse <b>Avaliações e evolução</b> para ver os gráficos.</p><p class="muted"><small>As páginas explicativas do PDF (tabelas de referência) não são importadas. Confira os valores na ficha.</small></p>',btn('Fechar','closeModal()','check','primary'));
  }catch(e){toast(e.message||'Falha ao importar.')}
 }
 return {start,pick,name,use,h,save,_fromGrid:fromGrid,_toNum:toNum,_toDate:toDate,_guess:guessName};
})();
