'use strict';
const Migration=(()=>{
 const fail=m=>{throw Error(m)}, norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const trim=x=>String(x??'').trim(), pad=x=>String(x).padStart(2,'0');
 const limit=16*1024*1024;
 function csv(s,sep){
  const rows=[];let row=[],v='',q=false;
  for(let i=0;i<=s.length;i++){
   const c=s[i];
   if(c==='"'){if(q&&s[i+1]==='"'){v+='"';i++}else q=!q}
   else if(i===s.length||(!q&&(c===sep||c==='\n'||c==='\r'))){
    row.push(trim(v));v='';if(row.length>150)fail('Máximo de 150 colunas.');
    if(c!==sep){rows.push(row);row=[];if(c==='\r'&&s[i+1]==='\n')i++;if(rows.length>10002)fail('Divida em arquivos de até 10 mil linhas.')}
   }else v+=c
  }
  if(q)fail('Aspas incompletas no CSV.');return rows
 }
 async function book(file){
  if(file.size>limit)fail('Escolha um arquivo de até 16 MB.');
  const b=new Uint8Array(await file.arrayBuffer()),dec=new TextDecoder();
  if(/\.csv$/i.test(file.name)){
   let s=dec.decode(b);if(s.includes('�'))s=new TextDecoder('windows-1252').decode(b);
   let sep=s.match(/^sep=(.)\r?\n/i)?.[1];if(sep)s=s.slice(s.indexOf('\n')+1);
   const first=s.split(/\r?\n/,12).find(l=>/[;,\t]/.test(l))||'';
   sep=sep||(first.includes('\t')?'\t':first.includes(';')?';':',');
   return {names:['CSV'],read:async()=>csv(s,sep)}
  }
  if(!/\.xlsx$/i.test(file.name))fail('Salve no Excel como .xlsx ou CSV e tente novamente.');
  const d=new DataView(b.buffer),u=i=>d.getUint16(i,true),w=i=>d.getUint32(i,true),files=new Map();
  let z=b.length-22;
  while(z>=0&&z>b.length-65558&&w(z)!==0x06054b50)z--;
  if(z<0||w(z)!==0x06054b50)fail('Abra no Excel e salve uma cópia .xlsx sem senha.');
  let p=w(z+16);
  for(let n=u(z+10);n--;){
   if(w(p)!==0x02014b50)fail('Arquivo Excel incompleto.');
   const path=dec.decode(b.slice(p+46,p+46+u(p+28)));
   files.set(path,[w(p+42),w(p+20),u(p+10),w(p+24)]);p+=46+u(p+28)+u(p+30)+u(p+32)
  }
  async function xml(path){
   if(!files.has(path))fail('Estrutura incompatível. Salve uma cópia em CSV.');
   const [a,size,method,len]=files.get(path),i=a+30+u(a+26)+u(a+28);
   if(len>limit||![0,8].includes(method))fail('Aba muito grande ou compactação incompatível.');
   let stream=new Blob([b.subarray(i,i+size)]).stream();
   if(method)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'));
   const reader=stream.getReader(),buf=new Uint8Array(len);let offset=0;
   while(true){const {value,done}=await reader.read();if(done)break;if(offset+value.length>len){reader.cancel();fail('Tamanho inválido.')}buf.set(value,offset);offset+=value.length}
   const src=dec.decode(buf);if(offset!==len||/<!DOCTYPE/i.test(src))fail('XML inválido.');
   const doc=new DOMParser().parseFromString(src,'application/xml');if(doc.querySelector('parsererror'))fail('Não foi possível ler a aba.');return doc
  }
  const all=(e,k)=>Array.from(e.getElementsByTagNameNS('*',k)),str=e=>all(e,'t').map(t=>t.textContent).join('');
  const wb=await xml('xl/workbook.xml'),rel=await xml('xl/_rels/workbook.xml.rels');
  const links=new Map(all(rel,'Relationship').map(e=>[e.getAttribute('Id'),e.getAttribute('Target')]));
  const tabs=all(wb,'sheet').filter(e=>!['hidden','veryHidden'].includes(e.getAttribute('state')));
  const strings=files.has('xl/sharedStrings.xml')?all(await xml('xl/sharedStrings.xml'),'si').map(str):[];
  return {names:tabs.map(e=>e.getAttribute('name')),old:['1','true'].includes(all(wb,'workbookPr')[0]?.getAttribute('date1904')),async read(k){
   const path=links.get(tabs[k].getAttribute('r:id'))||'';
   const doc=await xml(path.startsWith('/')?path.slice(1):'xl/'+path),rows=[];
   for(const r of all(doc,'row')){
    const idx=Number(r.getAttribute('r')||rows.length+1)-1;if(idx>=10001)fail('Divida a aba em blocos de até 10 mil registros.');
    const row=rows[idx]=[];
    for(const c of all(r,'c')){
     const col=(c.getAttribute('r')||'').replace(/\d/g,'');
     const j=col?[...col].reduce((a,x)=>a*26+x.charCodeAt(0)-64,0)-1:row.length;
     const type=c.getAttribute('t'),v=all(c,'v')[0]?.textContent;
     if(v==null&&type!=='inlineStr'&&!all(c,'f').length)continue;
     if(j>=150)fail('Máximo de 150 colunas com dados.');
     row[j]=type==='e'||(v==null&&type!=='inlineStr')?'⚠ erro na célula':trim(type==='s'?strings[+v]:type==='inlineStr'?str(c):v)
    }
   }return rows
  }}
 }
 const person={name:'Paciente|Nome|Nome completo|Cliente|Nome do paciente|Nome do cliente',birth:'Nascimento|Data de nascimento|Dt nasc|Data nasc|DN',email:'E-mail|Email do paciente'};
 const types={
 patients:['Pacientes','Um cadastro por linha. Cadastros existentes serão preservados.',{...person,phone:'Telefone|Celular|WhatsApp|Fone|Contato|WhatsApp com DDD',sex:'Sexo|Gênero',goal:'Objetivo|Meta|Objetivo do acompanhamento',status:'Situação|Status',guardian:'Responsável',job:'Profissão',address:'Endereço',emergency:'Contato de emergência',allergies:'Alergias|Alergias e intolerâncias',conditions:'Histórico de saúde|Condições',medications:'Medicamentos|Medicamentos e suplementos',habits:'Hábitos|Rotina alimentar',preferences:'Preferências',history:'Recordatório alimentar',notes:'Observações|Obs|Notas'},['name']],
 notes:['Relatórios e prontuários','Cada linha vira um registro datado no prontuário. Importe primeiro os pacientes. Use colunas extras para juntar diferentes partes do relato.',{...person,date:'Data|Data da consulta|Data do relatório|Data do registro',text:'Relatório|Evolução|Registro|Texto|Registro clínico|Prontuário|Anamnese|Observações|Descrição|Relato',part:'Texto adicional 1|Conduta',extra:'Texto adicional 2|Orientações'},['name','date','text']],
 evaluations:['Avaliações corporais','Uma avaliação por data e paciente. Use peso em kg, altura em m ou cm e circunferências em cm.',{...person,date:'Data|Data da avaliação|Data da consulta',weight:'Peso|Peso kg|Peso atual',height:'Altura|Estatura|Altura cm|Altura m',waist:'Cintura|Cintura cm|Circunferência da cintura',abdomen:'Abdômen|Abdômen cm',hip:'Quadril|Quadril cm',arm:'Braço|Braço cm',thigh:'Coxa|Coxa cm',notes:'Observações|Obs|Notas'},['name','date','weight','height']],
 transactions:['Financeiro','Valores em reais. Informe Receita ou Despesa. Para lançamentos pagos, inclua a data de pagamento.',{description:'Descrição|Histórico|Serviço',kind:'Tipo|Natureza',amount:'Valor (R$)|Valor|Valor total',due:'Vencimento|Data|Data de vencimento',status:'Situação|Status',paidAt:'Pagamento|Data de pagamento|Data do pagamento',category:'Categoria',method:'Forma|Forma de pagamento',...person},['description','kind','amount','due','status']]
 ,
 follow:['Acompanhamentos','Um registro de acompanhamento por linha (relato, adesão, água, sono). Importe primeiro os pacientes.',{...person,date:'Data|Data do registro|Data do acompanhamento',note:'Relato|Observações|Anotações|Acompanhamento|Obs|Relato do paciente',adherence:'Adesão|Adesão %|Adesão ao plano',water:'Água|Água ml|Água (ml)',sleep:'Sono|Sono horas|Horas de sono'},['name','date','note']],
 appointments:['Consultas e agenda','Uma consulta por linha, com data e horário. Importe primeiro os pacientes.',{...person,date:'Data|Dia|Data da consulta',time:'Horário|Hora',type:'Atendimento|Tipo|Tipo de consulta',status:'Situação|Status',duration:'Duração|Duração (min)|Minutos',location:'Local|Local da consulta',value:'Valor|Valor da consulta|Valor (R$)',notes:'Observações|Obs|Notas'},['name','date','time']],
 goals:['Metas dos pacientes','Uma meta por linha, com título e prazo. Importe primeiro os pacientes.',{...person,title:'Meta|Título|Objetivo da meta|Descrição da meta',date:'Prazo|Data|Data limite',note:'Observações|Obs|Detalhes'},['name','title','date']],
 foods:['Alimentos','Um alimento por linha. Informe Unidade (g, mL ou un) e Quantidade de referência; sem essas colunas, a base será 100 g.',{name:'Alimento|Nome|Nome do alimento',category:'Categoria|Grupo',kcal:'Calorias|Kcal|Energia|Energia kcal',protein:'Proteína|Proteínas|Proteína g',carbs:'Carboidrato|Carboidratos|Carbo|Carboidrato g',fat:'Gordura|Gorduras|Lipídios|Gordura g',fiber:'Fibra|Fibras|Fibra g',source:'Fonte|Tabela',measureUnit:'Unidade|Tipo de medida|Unidade da referência',referenceAmount:'Quantidade de referência|Referência|Base quantitativa',densityGPerMl:'Densidade|Densidade g/ml'},['name','kcal']]
 };
 const coll=k=>k==='follow'?'checkins':k;
 const EXAMPLE={name:'Maria Silva',birth:'15/03/1990',email:'maria@email.com',phone:'11999998888',sex:'Feminino',goal:'Reeducação alimentar',status:'Ativo',date:'10/11/2026',text:'Consulta de retorno, boa adesão.',weight:'68,5',height:'1,65',waist:'80',description:'Consulta nutricional',kind:'Receita',amount:'280,00',due:'10/11/2026',paidAt:'10/11/2026',note:'Dormiu melhor e bebeu mais água.',adherence:'85',water:'2000',sleep:'7',time:'09:00',type:'Retorno',duration:'50',location:'Consultório',value:'280,00',title:'Beber 2 litros de água por dia',category:'Cereais',kcal:'124',protein:'2,6',carbs:'25,8',fat:'1',fiber:'2,7',source:'TACO',measureUnit:'g',referenceAmount:'100',densityGPerMl:''};
 const label=k=>types[kind][2][k].split('|')[0];
 let wb,rows,kind,map,header,tab,preview,source,session=0,page,filter;
 function date(s){
  if(!s)return '';
  let a=s.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})$/);
  if(a)s=a[3]+'-'+pad(a[2])+'-'+pad(a[1]);
  else if(/^\d{1,6}(\.\d+)?$/.test(s))s=new Date(Date.UTC(1899,11,30)+(Math.floor(+s)+(wb.old?1462:0))*86400000).toISOString().slice(0,10);
  else s=s.replace(/T00:00:00(?:\.000)?Z?$/,'');
  if(!/^\d{4}-\d\d-\d\d$/.test(s)||isNaN(Date.parse(s))||new Date(s).toISOString().slice(0,10)!==s||s<'1900-01-01')fail('Confira a data '+s+' (dia/mês/ano).');
  return s
 }
 function num(s,k){
  if(k==='amount')s=s.replace(/^R\$\s*/,'');
  if(/^\d{1,3}(\.\d{3})+,\d+$/.test(s))s=s.replaceAll('.','');
  s=s.replace(',','.');
  if(!/^\d+([.]\d+)?$/.test(s)||+s<=0||+s>1000000||(k==='amount'&&!/^\d+([.]\d{1,2})?$/.test(s)))fail('Confira '+label(k)+'.');
  return +s
 }
 function check(){
  const index=new Map(),seen=new Set(),add=p=>{let key=norm(p.name);if(!index.has(key))index.set(key,[]);index.get(key).push(p)};
  state.patients.forEach(add);
  const key=v=>JSON.stringify(kind==='follow'?[v.patientId,v.date,v.note]:kind==='appointments'?[v.patientId,v.date,v.time]:kind==='goals'?[v.patientId,norm(v.title)]:kind==='foods'?[norm(v.name)]:kind==='notes'?[v.patientId,v.date,v.text]:kind==='evaluations'?[v.patientId,v.date]:[v.patientId||'',v.due,v.kind,v.amount,trim(v.description).toLowerCase()]);
  if(kind!=='patients')(state[coll(kind)]||[]).forEach(v=>seen.add(key(v)));
  const out=[];
  rows.forEach((row,i)=>{
   if(i<=header||!row.some(Boolean))return;
   const v=Object.fromEntries(Object.entries(map).map(([k,j])=>[k,trim(row[j])]));
   const item={i:i+1,summary:Object.entries(v).filter(([,x])=>x).map(([k,x])=>label(k)+' • '+x).join(' · ')};out.push(item);
   try{
    for(const k of types[kind][3])if(!v[k])fail('Preencha '+label(k)+'.');
    if(Object.values(v).includes('⚠ erro na célula'))fail('Confira a fórmula e salve como valores.');
    if(v.name&&(norm(v.name).length<2||v.name.length>120))fail('Confira o nome completo.');
    v.birth=date(v.birth);if(v.birth>T)fail('Nascimento no futuro.');
    if(v.email&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email))fail('Confira o e-mail.');
    const list=index.get(norm(v.name))||[];
    v.id=U();v.createdAt=new Date().toISOString();
    if(kind==='foods'){
     const n0=(x,k)=>{x=String(x||'').trim();if(!x||/^0([.,]0+)?$/.test(x))return 0;return num(x,k)};
     for(const k of ['kcal','protein','carbs','fat','fiber'])v[k]=n0(v[k],k);
     const rawUnit=String(v.measureUnit||'g').trim().toLowerCase(),parsed=rawUnit.match(/^(?:(\d+(?:[.,]\d+)?)\s*)?(g|gramas?|ml|mililitros?|un|unidades?|por[cç][aã]o)$/);
     if(!parsed)fail('Unidade inválida: use g, mL ou un.');
     v.measureUnit=N.measureUnit(parsed[2]);v.referenceAmount=v.referenceAmount?num(v.referenceAmount,'referenceAmount'):parsed[1]?Number(parsed[1].replace(',','.')):v.measureUnit==='un'?1:100;
     if(v.referenceAmount>10000)fail('Quantidade de referência deve ser até 10000.');
     v.densityGPerMl=v.densityGPerMl?num(v.densityGPerMl,'densityGPerMl'):null;
     if(v.densityGPerMl!==null&&v.densityGPerMl>25)fail('Confira a densidade em g/mL.');
     const mass=v.measureUnit==='g'?v.referenceAmount:v.measureUnit==='ml'&&v.densityGPerMl?v.referenceAmount*v.densityGPerMl:null;
     if(v.kcal>100000||(mass!==null&&v.protein+v.carbs+v.fat>mass+.5))fail('Confira calorias, nutrientes e a quantidade de referência.');
     v.category||='Meus alimentos';v.source||='Importado da planilha';v.unit=N.foodBasis(v).label;delete v.birth;delete v.email;
     if(seen.has(key(v)))fail('Alimento já cadastrado.');seen.add(key(v));
    }else if(kind==='patients'){
     if(list.some(p=>!v.birth||!p.birth||p.birth===v.birth))fail('Possível duplicidade de nome e nascimento.');
     v.status={ativo:'Ativo',ativa:'Ativo',pausado:'Pausado',inativo:'Pausado',alta:'Alta','':'Ativo'}[norm(v.status)]||fail('Situação inválida.');
     v.sex={f:'F',feminino:'F',m:'M',masculino:'M',naoinformado:'Não informado','':'Não informado'}[norm(v.sex)]||fail('Confira o sexo.');
     add(v)
    }else{
     if(!v.name&&(v.email||v.birth))fail('Informe o nome do paciente.');
     const matches=list.filter(p=>(!v.birth||p.birth===v.birth)&&(!v.email||p.email?.toLowerCase()===v.email.toLowerCase()));
     if(v.name&&matches.length!==1)fail(matches.length?'Homônimos. Inclua nascimento ou e-mail.':'Paciente não identificado. Confira o cadastro.');
     const patient=matches[0];v.patientId=patient?.id||'';
     if(patient)item.link=patient.name+' · '+(patient.birth?D(patient.birth):'Sem nascimento')+' · '+(patient.email||'');
     delete v.name;delete v.birth;delete v.email;
     if(kind==='transactions'){
      v.amount=Math.round(num(v.amount,'amount')*100);v.due=date(v.due);v.paidAt=date(v.paidAt);
      v.kind={receita:'Receita',entrada:'Receita',despesa:'Despesa',saida:'Despesa'}[norm(v.kind)]||fail('Use Receita ou Despesa.');
      v.status={pago:'Pago',paga:'Pago',recebido:'Pago',pendente:'Pendente',aberto:'Pendente',cancelado:'Cancelado'}[norm(v.status)]||fail('Use Pago, Pendente ou Cancelado.');
      if(v.status==='Pago'?!v.paidAt||v.paidAt>T:!!v.paidAt)fail('Confira a data de pagamento e a situação.');
      v.category||='Outros';v.method||='Não informado';
     }else{
      v.date=date(v.date);
      if(kind==='goals'){if(!v.date)fail('Informe o prazo.');v.done=false;v.createdAt=T;v.history=[]}
      else if(kind==='appointments'){
       if(!/^([01]?\d|2[0-3]):[0-5]\d$/.test(v.time||''))fail('Confira o horário (hh:mm).');v.time=v.time.padStart(5,'0');
       v.type={consultainicial:'Consulta inicial',inicial:'Consulta inicial',retorno:'Retorno',avaliacao:'Avaliação',teleconsulta:'Teleconsulta','':'Consulta inicial'}[norm(v.type)]||'Consulta inicial';
       v.status={agendada:'Agendada',confirmada:'Confirmada',concluida:'Concluída',realizada:'Concluída',cancelada:'Cancelada',faltou:'Faltou','':'Agendada'}[norm(v.status)]||fail('Situação inválida.');
       v.duration=v.duration?Math.round(num(v.duration,'duration')):50;if(v.duration<10||v.duration>240)fail('Duração entre 10 e 240 minutos.');
       v.value=v.value&&!/^0([.,]0+)?$/.test(v.value)?Math.round(num(v.value,'value')*100):0;v.location||='Consultório';v.notes||='';
      }else{
      if(v.date>T||patient.birth&&v.date<patient.birth)fail('Data fora do período válido.');
      if(kind==='follow'){
       if(v.adherence){v.adherence=num(v.adherence,'adherence');if(v.adherence>100)fail('Adesão entre 0 e 100.')}else delete v.adherence;
       if(v.water){v.water=num(v.water,'water');if(v.water>20000)fail('Confira a água (ml).')}else delete v.water;
       if(v.sleep){v.sleep=num(v.sleep,'sleep');if(v.sleep>24)fail('Confira o sono (horas).')}else delete v.sleep;
       v.meal='Acompanhamento';
      }else if(kind==='notes'){
       v.type='Relatório importado';for(const k of ['part','extra']){if(v[k])v.text+='\n\n'+rows[header][map[k]]+': '+v[k];delete v[k]}
      }else{
       for(const k of ['weight','height','waist','abdomen','hip','arm','thigh'])if(v[k])v[k]=num(v[k],k);
       if(v.height>=30)v.height/=100;
       if(v.weight>=600||v.height<=.3||v.height>=2.7)fail('Confira peso e altura.');
      }}
     }
     if(seen.has(key(v)))fail('Possível duplicidade. Confira o histórico.');seen.add(key(v))
    }
    item.summary=Object.keys(map).filter(k=>v[k]!==undefined&&v[k]!=='').map(k=>{
     const val=['birth','date','due','paidAt'].includes(k)?D(v[k]):k==='amount'||(kind==='appointments'&&k==='value')?M(v[k]):k==='height'?v[k]+' m':v[k];
     return label(k)+' • '+val
    }).join(' · ');
    item.data=v;item.use=true
   }catch(e){item.error=e.message}
  });return out
 }
 const action=(s,f,alt=true)=>btn(s,'Migration.'+f,'',alt?'secondary small':'small');
 function show(step,body,foot){
  dialog('Importar planilha','<div class="mig"><div class="miSteps">'+['Arquivo','Colunas','Conferência'].map((l,i)=>'<b class="'+(step===i?'on':'')+'">'+(i+1)+' · '+l+'</b>').join('')+'</div>'+body+'<p role="alert" id="miError"></p></div>',foot,true);
  document.querySelector('.dialog').classList.add('miDialog')
 }
 function error(e){const el=document.getElementById('miError');if(el){el.textContent=e.message;el.scrollIntoView({block:'nearest'})}}
 function clear(){session++;wb=rows=preview=source=null}
 function start(k){
  clear();kind=k||({reports:'notes',finance:'transactions'}[view]||'patients');
  show(0,`<h3>Traga seu histórico para o NutriFlow</h3><p>Use sua própria planilha. Vamos sugerir as colunas e você confere antes de salvar.</p>
  <p class="imp-q"><b>1. O que você quer importar?</b></p><div class="imp-grid" role="radiogroup" aria-label="Tipo de dados">${Object.keys(types).map(k=>`<button type="button" role="radio" aria-checked="${k===kind}" class="imp-opt${k===kind?' on':''}" onclick="Migration.start('${k}')"><b>${types[k][0]}</b><span>${types[k][1].split('. ')[0].replace(/\.$/,'')}.</span></button>`).join('')}</div>
  <p class="imp-q"><b>2. Escolha o arquivo</b></p><label class="miFile imp-file">Escolher arquivo Excel (.xlsx) ou CSV para <b>${types[kind][0]}</b><input type="file" accept=".xlsx,.csv" onchange="Migration.load(this.files[0])"><small>Até 16 MB · 10 mil registros por aba · Uma aba por vez</small></label>
  <p>${mode==='demo'?'<strong class="red-demo">Demonstração ativa. Use apenas dados fictícios.</strong>':'Ambiente local. Faça um backup antes de começar.'} A leitura ocorre neste navegador. Nenhum cadastro será substituído.</p>`,action('Baixar modelo CSV','model()')+action('Fechar','exit()'))
 }
 async function load(f){
  if(!f)return;const id=++session;
  try{const data=await book(f);if(id!==session)return;wb=data;if(!wb.names.length)fail('Nenhuma aba visível.');await sheet(0)}catch(e){if(id===session)error(e)}
 }
 async function sheet(n){
  const id=++session;
  try{const data=await wb.read(n);if(id!==session)return;rows=data;tab=n;
   header=rows.findIndex(r=>r?.some(Boolean));
   let max=0;rows.slice(0,50).forEach((r,i)=>{let score=Object.values(types[kind][2]).filter(s=>s.split('|').some(x=>r.some(y=>norm(y)===norm(x)))).length;if(score>max){max=score;header=i}});
   columns(Math.max(0,header))
  }catch(e){if(id===session){if(document.querySelector('#miTab'))document.querySelector('#miTab').value=tab;error(e)}}
 }
 function columns(h=header,keep=false){
  header=h;const names=rows[h]||[],[title,hint,fields,required]=types[kind];
  const sample=rows.slice(h+1).find(r=>r?.some(Boolean))||[];
  if(!keep)map={};
  const options=Array.from({length:Math.max(names.length,sample.length)},(_,j)=>'<option value="'+j+'">'+(j+1)+' · '+E((names[j]||'Sem título').slice(0,65))+' — '+E((sample[j]||'').slice(0,40))+'</option>').join('');
  show(1,`<h3>${title}</h3><p>${hint}</p><div class="miGrid"><label>Aba<select id="miTab" onchange="Migration.sheet(+this.value)">${wb.names.map((x,i)=>'<option value="'+i+'" '+(i===tab?'selected':'')+'>'+E(x)+'</option>').join('')}</select></label>
  <label>Linha dos títulos<input type="number" min="1" max="${rows.length||1}" value="${h+1}" onchange="if(this.value&&this.checkValidity())Migration.columns(+this.value-1)"></label></div><p>* Campo obrigatório. Cada opção mostra o título e um exemplo. Colunas sem vínculo serão ignoradas.</p>
  <div class="miGrid">${Object.entries(fields).map(([k,s])=>{
   if(!keep)map[k]=names.findIndex(y=>s.split('|').some(x=>norm(x)===norm(y)));
   return '<label>'+label(k)+(required.includes(k)?' *':'')+'<select data-field="'+k+'"><option value="-1">Não importar</option>'+options+'</select></label>'
  }).join('')}</div>`,action('Trocar arquivo','again()')+action('Conferir dados','review()',false));
  document.querySelectorAll('[data-field]').forEach(el=>el.value=map[el.dataset.field])
 }
 function review(){
  try{
   if(+document.getElementById('miTab').value!==tab)fail('Aguarde a leitura da aba.');const used=new Set();
   for(const el of document.querySelectorAll('[data-field]')){
    const k=el.dataset.field,j=map[k]=+el.value;
    if(j<0&&types[kind][3].includes(k))fail('Escolha a coluna de '+label(k)+'.');
    if(j>=0&&used.has(j))fail('Uma coluna foi utilizada duas vezes. Confira '+label(k)+'.');
    if(j>=0)used.add(j)
   }
   source=state;preview=check();if(!preview.length)fail('Não há registros após os títulos.');
   filter=false;list(0)
  }catch(e){error(e)}
 }
 function list(n){
  page=n;const errors=preview.filter(x=>x.error),items=filter?errors:preview;
  const count=preview.filter(x=>x.use).length;
  show(2,`<h3>${types[kind][0]} · ${mode==='demo'?'<span class="red-demo">Demonstração</span>':'Dados locais' }</h3>
  <p>${preview.length} linhas · ${errors.length} com pendências. Apenas as linhas marcadas serão gravadas.</p>
  <div class="row wrap">${action(filter?'Ver todas':'Pendências ('+errors.length+')','toggle()')}${errors.length?action('Baixar pendências','issues()'):''}${!filter?action(count?'Desmarcar todas':'Marcar válidas','all()'):''}</div>
  ${items.slice(n*20,n*20+20).map(x=>`<label class="miRow ${x.error?'miBad':''}"><input type="checkbox" ${x.error?'disabled':x.use?'checked':''} onchange="Migration.select(${x.i},this.checked)"><span><b>Linha ${x.i} · ${E(x.error||'Pronta')}</b>${x.link?'<strong>Ficha de destino · '+E(x.link)+'</strong>':''}${E(x.summary)}</span></label>`).join('')||'<p>Nenhuma pendência.</p>'}
  <div class="row wrap">${n?action('Anterior','list('+(n-1)+')'):''}Página ${n+1} de ${Math.ceil(items.length/20)||1}${items.length>(n+1)*20?action('Próxima','list('+(n+1)+')'):''}</div>`,action('Voltar','back()')+'<button class="btn small" id="miSave" onclick="Migration.save()"></button>');
  update()
 }
 function update(){const n=preview.filter(x=>x.use).length,b=document.getElementById('miSave');b.disabled=!n;b.textContent='Importar '+n+' registro'+(n===1?'':'s')}
 async function save(){
  const b=document.getElementById('miSave');if(!b||b.disabled)return;
  b.disabled=true;
  const subset=preview.filter(x=>x.use).map(x=>x.data),dest=kind,env=mode,origin=source;
  try{
   if(state!==origin)fail('Os dados mudaram. Refaça a conferência.');
   const copy=structuredClone(state);
   copy[coll(dest)].push(...subset);
   copy.audit.unshift({id:U(),action:'Importação de planilha',entity:types[dest][0]+' · '+subset.length,at:new Date().toISOString()});
   N.validate(copy);
   const pending=saveQueue=saveQueue.catch(()=>{}).then(()=>N.write(env,copy));await pending;
   if(state!==origin||mode!==env)return;
   state=copy;const skipped=preview?preview.length-subset.length:0;
   render();if(!b.isConnected)return;
   dialog('Importação concluída','<p>'+subset.length+' registro(s) em '+types[dest][0]+'. '+skipped+' linha(s) ficaram de fora.</p><p>'+({patients:'Confira as fichas em Pacientes.',notes:'Abra a ficha do paciente e acesse Prontuário.',evaluations:'Abra a ficha do paciente e acesse Avaliações e evolução.',transactions:'Abra Financeiro e selecione o mês do lançamento.',follow:'Abra a ficha do paciente e acesse Acompanhamento.',appointments:'Abra a Agenda no dia da consulta.',goals:'Abra a ficha do paciente e acesse Acompanhamento.',foods:'Procure na Biblioteca pelo nome ou pela categoria.'}[dest])+'</p>',(preview.some(x=>x.error)?action('Baixar pendências','issues()'):'')+action('Outra planilha','start()')+action('Concluir','exit()',false))
  }catch(e){b.disabled=false;error(e)}
 }
 return {book,start,load,sheet,columns,review,list,save,clear,exit:()=>closeModal(),again:()=>start(kind),back:()=>columns(header,true),toggle:()=>{filter=!filter;list(0)},all:()=>{let mark=!preview.some(x=>x.use);preview.forEach(x=>x.use=mark&&!x.error);list(page)},select:(i,x)=>{preview.find(r=>r.i===i).use=x;update()},model:()=>{const ks=Object.keys(types[kind][2]);const ex=ks.map(k=>kind==='transactions'&&k==='status'?'Pago':kind==='appointments'&&k==='status'?'Agendada':kind==='appointments'&&k==='date'?'24/11/2026':kind==='goals'&&k==='date'?'31/12/2026':(EXAMPLE[k]||''));exportCSV('Modelo-'+types[kind][0]+'.csv',[ks.map(label),ex])},issues:()=>exportCSV('Pendencias.csv',[['Linha original','Motivo',...rows[header]],...preview.filter(x=>x.error).map(x=>[x.i,x.error,...rows[x.i-1]])])}
})();
