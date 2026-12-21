'use strict';
window.N=(()=>{
 const VERSION='0.13.1',FORMAT='nutriflow-clinical-backup',TODAY=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(new Date());
 const uid=()=>crypto.randomUUID(),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const date=(s,opts={})=>s?new Date(s+'T12:00:00').toLocaleDateString('pt-BR',opts):'—',br=(n,d=1)=>Number(n).toLocaleString('pt-BR',{maximumFractionDigits:d,minimumFractionDigits:d}),money=c=>(Number(c)/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
 const addDays=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
 const age=b=>{if(!b)return null;const a=new Date(b+'T12:00:00'),t=new Date(TODAY+'T12:00:00');let n=t.getFullYear()-a.getFullYear();if(t.getMonth()<a.getMonth()||t.getMonth()===a.getMonth()&&t.getDate()<a.getDate())n--;return n};
 function empty(){return {schema:1,profile:{name:'',clinic:'',region:'3',registration:'',registrationType:'Definitiva',email:'',phone:'',address:'',footer:'Cuidado individualizado, acompanhamento próximo.',logo:'',signature:''},patients:[],appointments:[],evaluations:[],notes:[],plans:[],foods:[],goals:[],checkins:[],transactions:[],tasks:[],documents:[],audit:[],catalog:[],quotes:[]}}
 const collections=['patients','appointments','evaluations','notes','plans','foods','goals','checkins','transactions','tasks','documents','audit','catalog','quotes'];
 function demo(){const d=empty();d.profile.clinic='Consultório demonstração';
 const names=['Marina Oliveira','Lucas Almeida','Camila Ribeiro','Rafael Santos','Beatriz Costa','Pedro Martins','Helena Duarte','André Ferreira'];
 names.forEach((name,i)=>d.patients.push({id:'p'+i,name,birth:`${1990+i}-0${i%8+1}-12`,sex:i%2?'M':'F',phone:'',email:'',goal:['Reeducação alimentar','Performance esportiva','Saúde e bem-estar'][i%3],status:'Ativo',allergies:i===2?'Castanhas (exemplo fictício)':'',conditions:'',medications:'',habits:'',preferences:'',history:'',notes:'Dados fictícios para explorar o sistema.',createdAt:new Date().toISOString()}));
 const rich=(p,i)=>{const F=p.sex==='F',n=i===0?10:8,step=i===0?45:i%3===0?38:30,h=F?1.58+i*.012:1.72+i*.01,w0=F?66+i*1.6:76+i*1.2,goal=['loss','gain','keep'][i%3],eff={loss:-.011,gain:.006,keep:-.001}[goal];
 const out=[];for(let k=0;k<n;k++){const t=n-1-k,w=+(w0*(1+eff*k*1.3)+Math.sin(k*1.7+i)*.35).toFixed(1),fat=+(((F?33:22)-(goal==='loss'?k*.9:goal==='gain'?k*.25:k*.1))+Math.cos(k+i)*.2).toFixed(1),mus=+(((F?27:38)+(goal==='gain'?k*.55:goal==='loss'?k*.12:k*.05))).toFixed(1);
 out.push({id:i===0?'ev'+k:'ex'+i+'_'+k,patientId:p.id,date:addDays(TODAY,-(t*step+(i===0?0:i*2))),weight:w,height:+h.toFixed(2),waist:+((F?84:92)-(goal==='loss'?k*1.1:goal==='gain'?-k*.2:0)+i).toFixed(0),abdomen:+((F?93:99)-(goal==='loss'?k*1.2:0)+i).toFixed(0),chest:+((F?92:102)+(goal==='gain'?k*.5:0)).toFixed(0),arm:+((F?29:34)+(goal==='gain'?k*.45:-k*.1)).toFixed(1),hip:+((F?106:104)-(goal==='loss'?k*.8:0)).toFixed(0),thigh:+((F?58:60)+(goal==='gain'?k*.4:-k*.2)).toFixed(1),calf:+((F?37:38)+(goal==='gain'?k*.15:0)).toFixed(1),foldTri:+((F?24:12)-(goal==='loss'?k*.9:0)).toFixed(1),foldAb:+((F?30:20)-(goal==='loss'?k*1.1:k*.1)).toFixed(1),foldLeg:+((F?32:15)-(goal==='loss'?k*.8:0)).toFixed(1),fatFold:fat,fatBia:+(fat+1.2).toFixed(1),muscle:mus,visceral:Math.max(3,Math.round((goal==='loss'?9-k*.4:goal==='gain'?6:7))),bodyAge:Math.round(age(p.birth)+(goal==='loss'?4-k*.5:2)),basal:Math.round((F?1380:1750)+w*2),method:'Dobras — percentual informado pelo avaliador',device:'Exemplo ilustrativo',notes:k===n-1?'Avaliação mais recente (demonstração).':'Valores demonstrativos; não representam paciente real.'})}return out};
 d.patients.forEach((p,i)=>rich(p,i).forEach(e=>d.evaluations.push(e)));
 ['08:30','09:30','11:00','14:00','15:30'].forEach((time,i)=>d.appointments.push({id:'a'+i,patientId:'p'+i,date:TODAY,time,duration:50,type:i%2?'Retorno':'Consulta inicial',status:i===0?'Concluída':i===1?'Em atendimento':i<4?'Confirmada':'Agendada',location:'Consultório',value:i%2?18000:28000,notes:''}));
 for(let i=1;i<7;i++)d.appointments.push({id:'future'+i,patientId:'p'+(i%8),date:addDays(TODAY,i),time:'10:00',duration:50,type:'Retorno',status:'Agendada',location:'Consultório',value:18000});
 d.patients.forEach((p,i)=>{for(let k=0;k<3;k++)d.notes.push({id:'nx'+i+'_'+k,patientId:p.id,date:addDays(TODAY,-(k+1)*30-i),type:['Evolução','Orientação','Retorno'][k],text:['Boa adesão ao plano; ajustar porções do jantar.','Reforçada a hidratação e a organização das compras da semana.','Retorno com melhora de energia e sono. Registro fictício para demonstração.'][k],createdAt:new Date().toISOString()})});
 d.notes.push({id:'n0',patientId:'p0',date:addDays(TODAY,-21),type:'Evolução',text:'Paciente relata melhor organização das refeições e maior regularidade no acompanhamento. Revisar preferências e dificuldades no próximo retorno. Registro fictício para demonstração.',createdAt:new Date().toISOString()});
 const foods=[['Arroz cozido',128,2.5,28,0.2],['Feijão cozido',76,4.8,13.6,0.5],['Frango grelhado',159,32,0,2.5],['Banana',89,1.1,23,0.3],['Aveia em flocos',389,16.9,66.3,6.9],['Iogurte natural',61,3.5,4.7,3.3],['Ovo cozido',155,13,1.1,11],['Maçã',52,0.3,14,0.2]];
 foods.forEach((f,i)=>d.foods.push({id:'f'+i,name:f[0],kcal:f[1],protein:f[2],carbs:f[3],fat:f[4],source:'Exemplo demonstrativo — validar composição antes de uso',unit:'100 g'}));
 d.plans.push({id:'plan0',patientId:'p0',date:TODAY,title:'Organização alimentar • exemplo',target:1900,proteinTarget:110,carbsTarget:230,fatTarget:60,status:'Rascunho',instructions:'Exemplo de edição. Ajustar escolhas, quantidades e composição com a nutricionista.',meals:[{id:'m0',name:'Café da manhã',time:'07:30',items:[{id:'i0',foodId:'f5',grams:170,household:'1 pote',substitution:'Definir opções com a nutricionista'},{id:'i1',foodId:'f3',grams:90,household:'1 unidade',substitution:''},{id:'i2',foodId:'f4',grams:30,household:'Porção a conferir',substitution:''}]},{id:'m1',name:'Almoço',time:'12:30',items:[{id:'i3',foodId:'f0',grams:120,household:'Porção a conferir',substitution:''},{id:'i4',foodId:'f1',grams:100,household:'Porção a conferir',substitution:''},{id:'i5',foodId:'f2',grams:120,household:'Porção a conferir',substitution:''}]}]});
 for(let i=0;i<5;i++){d.goals.push({id:'g'+i,patientId:'p'+i,title:['Organizar horários das refeições','Registrar dificuldades no diário','Revisar lista de compras','Preparar o lanche com antecedência','Conversar sobre rotina de sono'][i],date:addDays(TODAY,7),done:i===1});d.checkins.push({id:'c'+i,patientId:'p'+i,date:addDays(TODAY,-i),adherence:80-i*5,water:1500+i*100,sleep:7,note:'Registro fictício de acompanhamento.',meal:'Almoço',mood:'Bem',hunger:5})}
 for(let i=0;i<10;i++)d.transactions.push({id:'t'+i,patientId:'p'+(i%8),description:i<8?'Consulta nutricional':'Despesa do consultório',kind:i<8?'Receita':'Despesa',category:i<8?'Consultas':'Estrutura',amount:i<8?28000:35000,due:addDays(TODAY,i-6),status:i<6?'Pago':'Pendente',paidAt:i<6?addDays(TODAY,i-6):'',method:i%2?'Pix':'Cartão de crédito'});
 d.tasks=[{id:'tk0',patientId:'p2',title:'Revisar questionário pré-consulta',description:'Conferir preferências e alergias registradas.',due:TODAY,status:'A fazer'},{id:'tk1',patientId:'p0',title:'Preparar relatório de evolução',description:'Comparar avaliações e revisar orientações.',due:addDays(TODAY,1),status:'Em andamento'},{id:'tk2',patientId:'p3',title:'Confirmar próximo retorno',description:'Conferir disponibilidade do paciente.',due:addDays(TODAY,2),status:'A fazer'}];
 d.tasks.push({id:'tk3',patientId:'p1',title:'Conferir orientações do último retorno',description:'Exemplo de tarefa finalizada para visualizar o quadro completo.',due:addDays(TODAY,-1),status:'Concluída'});
 const extraMeals=[{id:'m2',name:'Lanche da tarde',time:'16:00',items:[{id:'i6',foodId:'f5',grams:170,household:'1 pote',substitution:'Conferir opções individualizadas'},{id:'i7',foodId:'f7',grams:150,household:'Porção a conferir',substitution:''}]},{id:'m3',name:'Jantar',time:'19:30',items:[{id:'i8',foodId:'f0',grams:150,household:'Porção a conferir',substitution:''},{id:'i9',foodId:'f1',grams:150,household:'Porção a conferir',substitution:''},{id:'i10',foodId:'f2',grams:150,household:'Porção a conferir',substitution:''}]},{id:'m4',name:'Ceia',time:'21:30',items:[{id:'i11',foodId:'f4',grams:40,household:'Porção a conferir',substitution:''},{id:'i12',foodId:'f5',grams:170,household:'1 pote',substitution:''}]}];d.plans[0].meals.push(...extraMeals);
 d.patients.forEach((p,i)=>{p.habits='Rotina fictícia: refeições organizadas de acordo com os horários de trabalho. Informações para demonstrar o preenchimento da ficha.';p.preferences='Exemplo: preferências e aversões devem ser confirmadas na consulta.';p.conditions='Sem informação clínica real. Cadastro exclusivo de demonstração.';p.history='Exemplo de recordatório: registrar alimentos, horários, porções e contexto relatado.'});
 const profile={...d.profile,name:'Profissional de demonstração'};
 d.documents.push({id:'docdemo1',kind:'report',patientId:'p0',patientName:d.patients[0].name,patientBirth:d.patients[0].birth,title:'Orientações do acompanhamento',type:'Orientações',date:TODAY,createdAt:new Date().toISOString(),profile:structuredClone(profile),demo:true,sections:[{heading:'Sobre este exemplo',text:'Documento fictício para demonstrar o histórico, a prévia e a geração do PDF. Não é uma prescrição clínica.'},{heading:'Próximos passos',text:'Registrar as dificuldades da rotina, conferir preferências e combinar as ações no próximo retorno.'}]},{id:'docdemo2',kind:'report',patientId:'p2',patientName:d.patients[2].name,patientBirth:d.patients[2].birth,title:'Registro de acompanhamento',type:'Acompanhamento',date:addDays(TODAY,-2),createdAt:new Date(Date.now()-86400000).toISOString(),profile:structuredClone(profile),demo:true,sections:[{heading:'Registro demonstrativo',text:'Relatos, datas e metas apresentados apenas para explorar a organização dos documentos.'}]});
 for(let i=5;i<24;i++)d.checkins.push({id:'cx'+i,patientId:'p'+(i%8),date:addDays(TODAY,-i),adherence:70+(i*7)%25,water:1400+(i*90)%900,sleep:6+(i%3),note:'Registro fictício de acompanhamento.',meal:'Jantar',mood:['Bem','Ótimo','Regular'][i%3],hunger:4+i%4});
 d.demoExperienceVersion=3;return d}
 function validate(d){if(!d||d.schema!==1||typeof d.profile!=='object'||!d.profile)throw Error('Estrutura de backup incompatível.');for(const c of ['catalog','quotes'])if(d[c]===undefined)d[c]=[];for(const c of collections){if(!Array.isArray(d[c])||d[c].length>50000)throw Error('Coleção inválida: '+c);const ids=new Set;for(const r of d[c]){if(!r||typeof r.id!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(r.id)||ids.has(r.id))throw Error('Registro inválido ou duplicado em '+c);ids.add(r.id)}}const p=new Set(d.patients.map(x=>x.id));for(const c of ['appointments','evaluations','notes','plans','goals','checkins'])for(const r of d[c])if(!p.has(r.patientId))throw Error('Vínculo de paciente inválido.');for(const f of d.foods){if(f.measureUnit&&!['g','ml','un'].includes(f.measureUnit))throw Error('Unidade do alimento inválida.');if(f.densityGPerMl!=null&&(!Number.isFinite(Number(f.densityGPerMl))||Number(f.densityGPerMl)<=0||Number(f.densityGPerMl)>25))throw Error('Densidade do alimento inválida.');if(f.referenceAmount!==undefined&&(!Number.isFinite(Number(f.referenceAmount))||Number(f.referenceAmount)<=0||Number(f.referenceAmount)>10000))throw Error('Quantidade de referência inválida.')}for(const plan of d.plans)for(const m of Array.isArray(plan.meals)?plan.meals:[])for(const i of Array.isArray(m.items)?m.items:[])if(i.quantityUnit&&!['g','ml','un'].includes(i.quantityUnit))throw Error('Unidade da porção inválida.');for(const e of d.evaluations){if(!(e.weight>0&&e.weight<600&&e.height>.3&&e.height<2.7)||!/^\d{4}-\d{2}-\d{2}$/.test(e.date))throw Error('Medidas inválidas no backup.')}for(const t of d.transactions)if(!Number.isSafeInteger(t.amount)||t.amount<=0)throw Error('Valor financeiro inválido.');for(const plan of d.plans){if(!Array.isArray(plan.meals)||plan.meals.some(m=>!Array.isArray(m.items)||m.items.some(i=>!(i.grams>0))))throw Error('Plano alimentar inválido.')}return d}
 let db;
 /* ===== Cofre local (v0.9.0): cifra AES-GCM 256 dos registros e anexos neste aparelho =====
    A chave deriva da senha (PBKDF2-SHA256) e só existe em memória. Sem a senha não há como abrir os dados. */
 const VAULT_PLAIN=new Set(['nf-security','preference']),VITER=310000,enc={encode:t=>new TextEncoder().encode(t)},dec={decode:b=>new TextDecoder().decode(b)};
 let vk=null,vmeta=null,gate=Promise.resolve();
 const serial=fn=>{const r=gate.then(fn);gate=r.then(()=>{},()=>{});return r};
 const tag=o=>Object.prototype.toString.call(o);
 const isBuf=o=>tag(o)==='[object ArrayBuffer]',isSealed=o=>!!o&&typeof o==='object'&&o.__nf===1&&!!o.iv&&!!o.ct;
 const u32=n=>new Uint8Array([n>>>24&255,n>>>16&255,n>>>8&255,n&255]),rd32=(a,i)=>((a[i]<<24)|(a[i+1]<<16)|(a[i+2]<<8)|a[i+3])>>>0;
 function pack(value){
  const bufs=[],body=enc.encode(JSON.stringify(value,(k,v)=>{
   if(isBuf(v)){bufs.push(new Uint8Array(v));return {__ab:bufs.length-1}}
   if(ArrayBuffer.isView(v)){bufs.push(new Uint8Array(v.buffer,v.byteOffset,v.byteLength));return {__ab:bufs.length-1}}
   return v})),head=enc.encode(JSON.stringify({l:bufs.map(b=>b.length)}));
  const out=new Uint8Array(8+head.length+body.length+bufs.reduce((a,b)=>a+b.length,0));let o=0;
  out.set(u32(head.length),o);o+=4;out.set(head,o);o+=head.length;out.set(u32(body.length),o);o+=4;out.set(body,o);o+=body.length;
  for(const b of bufs){out.set(b,o);o+=b.length}return out
 }
 function unpack(a){
  let o=0;const hl=rd32(a,o);o+=4;const head=JSON.parse(dec.decode(a.subarray(o,o+hl)));o+=hl;const bl=rd32(a,o);o+=4;
  const body=dec.decode(a.subarray(o,o+bl));o+=bl;const bufs=head.l.map(n=>{const b=a.slice(o,o+n).buffer;o+=n;return b});
  return JSON.parse(body,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===1&&typeof v.__ab==='number'?bufs[v.__ab]:v)
 }
 async function derive(password,salt,iter=VITER){
  const base=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 }
 async function seal(value,key,aad){
  const iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(aad)},key,pack(value));
  return {__nf:1,iv,ct}
 }
 async function unseal(rec,key,aad){
  try{return unpack(new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:rec.iv,additionalData:enc.encode(aad)},key,rec.ct)))}
  catch{throw Error('Não foi possível abrir o registro. Senha incorreta ou dado corrompido.')}
 }
 function open(){if(db)return Promise.resolve();return new Promise((resolve,reject)=>{const q=indexedDB.open('nutriflow-clinical-v1',1);q.onupgradeneeded=()=>{q.result.createObjectStore('state');q.result.createObjectStore('assets')};q.onsuccess=()=>{db=q.result;rawRead('nf-security').then(m=>{vmeta=m||null;vk=null;resolve()},reject)};q.onerror=()=>reject(q.error)})}
 function rawRead(key,store='state'){return new Promise((res,rej)=>{const q=db.transaction(store).objectStore(store).get(key);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})}
 function rawWrite(key,value,store='state'){return new Promise((res,rej)=>{const t=db.transaction(store,'readwrite');t.objectStore(store).put(value,key);t.oncomplete=()=>res();t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error||Error('Gravação cancelada'))})}
 async function read(key,store='state'){
  const raw=await rawRead(key,store);
  if(isSealed(raw)){if(!vk)throw Error('Aplicativo bloqueado.');return unseal(raw,vk,store+':'+key)}
  return raw
 }
 function write(key,value,store='state'){
  return serial(async()=>{
   if(vmeta&&!(store==='state'&&VAULT_PLAIN.has(key))){if(!vk)throw Error('Aplicativo bloqueado.');value=await seal(value,vk,store+':'+key)}
   return rawWrite(key,value,store)
  })
 }
 function rawDelete(key,store='state'){return new Promise((res,rej)=>{const t=db.transaction(store,'readwrite');t.objectStore(store).delete(key);t.oncomplete=()=>res();t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error||Error('Exclusão cancelada'))})}
 const del=(key,store='state')=>serial(()=>rawDelete(key,store));
 const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))),unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 async function rewrap(from,to,metaPut){
  const rows=await new Promise((res,rej)=>{const tx=db.transaction(['state','assets']),out=[];let n=2;for(const st of ['state','assets']){const q=tx.objectStore(st).openCursor();q.onsuccess=()=>{const c=q.result;if(c){out.push({st,k:c.key,v:c.value});c.continue()}else if(--n===0)res(out)};q.onerror=()=>rej(q.error)}});
  const next=[];
  for(const r of rows){
   if(r.st==='state'&&VAULT_PLAIN.has(r.k))continue;
   let val=r.v;if(isSealed(val)){if(!from)throw Error('Registro cifrado sem chave.');val=await unseal(val,from,r.st+':'+r.k)}
   next.push({st:r.st,k:r.k,v:to?await seal(val,to,r.st+':'+r.k):val})
  }
  await new Promise((res,rej)=>{const tx=db.transaction(['state','assets'],'readwrite');tx.oncomplete=()=>res();tx.onabort=()=>rej(tx.error||Error('Troca de senha interrompida. Nada foi alterado.'));
   const sx=tx.objectStore('state'),ax=tx.objectStore('assets');for(const r of next)(r.st==='state'?sx:ax).put(r.v,r.k);metaPut?sx.put(metaPut,'nf-security'):sx.delete('nf-security')})
 }
 async function checkPass(password,meta=vmeta){
  const key=await derive(password,unb64(meta.salt),meta.iter||VITER);
  try{await unseal({__nf:1,iv:unb64(meta.check.iv),ct:unb64(meta.check.ct)},key,'nf-security')}catch{throw Error('Senha incorreta.')}
  return key
 }
 async function newMeta(password,extra={}){
  const salt=crypto.getRandomValues(new Uint8Array(16)),key=await derive(password,salt),c=await seal('nutriflow-vault-ok',key,'nf-security');
  return {key,meta:{v:1,salt:b64(salt),iter:VITER,check:{iv:b64(c.iv),ct:b64(c.ct)},hint:'',autoLock:10,createdAt:new Date().toISOString(),...extra}}
 }
 const vault={
  enabled:()=>!!vmeta,unlocked:()=>!!vk,meta:()=>vmeta?{hint:vmeta.hint||'',autoLock:vmeta.autoLock,createdAt:vmeta.createdAt}:null,
  async unlock(password){if(!vmeta)return true;vk=await checkPass(password);return true},
  lock(){vk=null},
  enable(password,opts={}){return serial(async()=>{if(vmeta)throw Error('A senha já está ativa.');if(String(password).length<8)throw Error('Use ao menos 8 caracteres.');const {key,meta}=await newMeta(password,{hint:String(opts.hint||'').slice(0,80),autoLock:opts.autoLock??10});await rewrap(null,key,meta);vmeta=meta;vk=key})},
  change(oldPass,newPass,opts={}){return serial(async()=>{if(!vmeta)throw Error('A senha não está ativa.');if(String(newPass).length<8)throw Error('Use ao menos 8 caracteres.');const old=await checkPass(oldPass),{key,meta}=await newMeta(newPass,{hint:String(opts.hint??vmeta.hint??'').slice(0,80),autoLock:vmeta.autoLock,createdAt:vmeta.createdAt});await rewrap(old,key,meta);vmeta=meta;vk=key})},
  disable(password){return serial(async()=>{if(!vmeta)return;const old=await checkPass(password);await rewrap(old,null,null);vmeta=null;vk=null})},
  settings(patch){return serial(async()=>{if(!vmeta||!vk)throw Error('Aplicativo bloqueado.');const m={...vmeta};if('hint' in patch)m.hint=String(patch.hint||'').slice(0,80);if('autoLock' in patch)m.autoLock=Math.max(0,Math.min(240,Number(patch.autoLock)||0));await rawWrite('nf-security',m);vmeta=m})},
  wipe(){return serial(async()=>{await new Promise((res,rej)=>{const tx=db.transaction(['state','assets'],'readwrite');tx.objectStore('state').clear();tx.objectStore('assets').clear();tx.oncomplete=()=>res();tx.onabort=()=>rej(tx.error)});vmeta=null;vk=null})},
  _t:{pack,unpack,seal,unseal,derive}
 };
 const bmi=e=>e&&e.height>0?e.weight/(e.height*e.height):null;
 function body(e,method='fatFold'){if(!e||e[method]===''||e[method]==null)return null;const fat=Number(e[method]);if(!Number.isFinite(fat)||fat<0||fat>=100)return null;return {fat:e.weight*fat/100,lean:e.weight*(1-fat/100)}}
 const latest=(d,pid)=>d.evaluations.filter(e=>e.patientId===pid).sort((a,b)=>b.date.localeCompare(a.date))[0];
 // Composition and serving units are explicit. Legacy records retain their original 100 g basis.
 const measureUnit=u=>{const v=String(u||'').trim().toLowerCase();return /^(ml|mililitros?|mililiters?)$/.test(v)?'ml':/^(un|unidade|unidades|por[cç][aã]o|por[cç][oõ]es)$/.test(v)?'un':'g'};
 const measureLabel=u=>measureUnit(u)==='ml'?'mL':measureUnit(u)==='un'?'un':'g';
 function foodBasis(f){
  const unit=f?.measureUnit?measureUnit(f.measureUnit):/ml/i.test(f?.unit||'')?'ml':/un|porç/i.test(f?.unit||'')?'un':'g';
  const parsed=Number(String(f?.unit||'').replace(',','.').match(/^([0-9]+(?:\.[0-9]+)?)/)?.[1]);
  const quantity=Number(f?.referenceAmount)>0?Number(f.referenceAmount):parsed>0?parsed:unit==='un'?1:100;
  return {unit,quantity,label:br(quantity,Number.isInteger(quantity)?0:1)+' '+measureLabel(unit)}
 }
 function foodFactor(f,amount,unit){
  if(!f||!Number.isFinite(Number(amount))||Number(amount)<0)return null;
  const basis=foodBasis(f),u=unit?measureUnit(unit):basis.unit;let q=Number(amount);
  if(u!==basis.unit){
   const rho=Number(f.densityGPerMl);
   if(!['g','ml'].includes(u)||!['g','ml'].includes(basis.unit)||!(rho>0&&Number.isFinite(rho)))return null;
   q=u==='g'?q/rho:q*rho
  }
  return q/basis.quantity
 }
 const foodNormalized=(f,key)=>Number(f?.[key]||0)*(foodBasis(f).unit==='un'?1:100)/foodBasis(f).quantity;
 const itemUnit=i=>measureUnit(i?.quantityUnit||'g');
 const itemLabel=i=>br(Number(i.grams),Number.isInteger(Number(i.grams))?0:1)+' '+measureLabel(itemUnit(i));
 function shoppingRows(plan,d){
  const groups=new Map(),foods=plan.foodSnapshot||d.foods;
  for(const m of plan.meals||[])for(const i of m.items||[]){const u=itemUnit(i),key=i.foodId+'|'+u;let row=groups.get(key);if(!row){row={foodId:i.foodId,name:foods.find(f=>f.id===i.foodId)?.name||'Não localizado',unit:u,amount:0};groups.set(key,row)}row.amount+=Number(i.grams)}
  return [...groups.values()].map(r=>({...r,label:br(r.amount,Number.isInteger(r.amount)?0:1)+' '+measureLabel(r.unit)}))
 }
 function nutrients(plan,d){let out={kcal:0,protein:0,carbs:0,fat:0,missing:false};for(const m of plan?.meals||[])for(const i of m.items){const f=(plan.foodSnapshot||d.foods).find(f=>f.id===i.foodId),factor=foodFactor(f,i.grams,itemUnit(i));if(factor===null){out.missing=true;continue}for(const k of ['kcal','protein','carbs','fat'])out[k]+=Number(f[k]||0)*factor}return out}

 function flow(d,month){const ts=d.transactions.filter(t=>(t.status==='Pago'?t.paidAt:t.due)?.startsWith(month));const sum=(kind,status)=>ts.filter(t=>t.kind===kind&&t.status===status).reduce((a,t)=>a+t.amount,0);return {income:sum('Receita','Pago'),expense:sum('Despesa','Pago'),pending:sum('Receita','Pendente'),payable:sum('Despesa','Pendente')}}
 function conflict(d,a){const start=a.time.split(':').reduce((h,m,i)=>h+Number(m)*(i?1:60),0),end=start+Number(a.duration);return d.appointments.find(x=>{if(x.id===a.id||x.date!==a.date||x.status==='Cancelada')return false;const s=x.time.split(':').reduce((h,m,i)=>h+Number(m)*(i?1:60),0);return start<s+Number(x.duration)&&s<end})}
 async function encrypt(d,password){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),base=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:310000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt']);const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(d)));let binary='';new Uint8Array(ct).forEach(b=>binary+=String.fromCharCode(b));return {format:FORMAT,encrypted:true,version:1,iterations:310000,salt:b64(salt),iv:b64(iv),data:btoa(binary)}}
 async function decrypt(d,password){if(d.format!==FORMAT||d.version!==1||d.iterations!==310000)throw Error('Backup incompatível');const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:unb64(d.salt),iterations:d.iterations,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt']);try{return validate(JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(d.iv)},key,unb64(d.data)))))}catch{throw Error('Senha incorreta ou backup inválido.')}}
 function restore(env,data,items,previous){
 return serial(async()=>{
  let recs=[['state',env+'-nf-previous',previous],['state',env+'-nf-previous-info',{at:previous.at}],...items.map(a=>['assets',env+':'+a.id,{name:a.name,type:a.type,data:a.data}]),['state',env,data]];
  if(vmeta){if(!vk)throw Error('Aplicativo bloqueado.');recs=await Promise.all(recs.map(async([st,k,v])=>[st,k,await seal(v,vk,st+':'+k)]))}
  return new Promise((resolve,reject)=>{
   const tx=db.transaction(['state','assets'],'readwrite');tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error||Error('Restauração interrompida'));
   try{for(const [st,k,v] of recs)tx.objectStore(st).put(v,k)}catch(e){tx.abort();reject(e)}
  })
 })
 }
 return {vault,del,restore,VERSION,FORMAT,TODAY,uid,esc,date,br,money,addDays,age,empty,demo,validate,collections,open,read,write,bmi,body,latest,measureUnit,measureLabel,foodBasis,foodFactor,foodNormalized,itemUnit,itemLabel,shoppingRows,nutrients,flow,conflict,encrypt,decrypt};
})();
