'use strict';
const CAT_GROUPS=[['Carboidratos',['Cereais e grãos','Pães, massas e farinhas','Tubérculos e raízes']],['Proteínas',['Carnes bovinas','Aves','Carnes suínas e outras','Peixes e frutos do mar','Ovos','Leguminosas']],['Frutas e vegetais',['Verduras e legumes','Frutas']],['Laticínios e gorduras',['Leites e iogurtes','Queijos','Oleaginosas e sementes','Óleos, gorduras e molhos']],['Bebidas e outros',['Açúcares e doces','Bebidas','Bebidas vegetais e substitutos','Suplementos e fitness','Preparações e pratos prontos','Lanches e industrializados','Temperos e condimentos','Meus alimentos']]];
const OPEN_GRP=new Set();
function toggleGrp(t){OPEN_GRP.has(t)?OPEN_GRP.delete(t):OPEN_GRP.add(t);const g=[...document.querySelectorAll('.lib-grp[data-g]')].find(x=>x.dataset.g===t);if(g){g.classList.toggle('open',OPEN_GRP.has(t));fitGroups()}}
function fitGroups(){document.querySelectorAll('.lib-grp[data-g]').forEach(g=>{const ch=g.querySelector('.lib-chips'),bt=g.querySelector('.lib-more');if(!ch||!bt)return;const open=g.classList.contains('open');const kids=[...ch.children];const top=kids[0]?.offsetTop??0;const extra=kids.filter(k=>k.offsetTop>top+4).length;bt.hidden=!extra&&!open;bt.textContent=open?'Ver menos':'Ver mais'+(extra?' (+'+extra+')':'')})}
let _fgT=0;new MutationObserver(()=>{clearTimeout(_fgT);_fgT=setTimeout(fitGroups,30)}).observe(document.documentElement,{childList:true,subtree:true});addEventListener('resize',()=>{clearTimeout(_fgT);_fgT=setTimeout(fitGroups,60)});
function catGroups(c,cat){const b=x=>`<button type="button" class="${x===cat?'on':''}" aria-pressed="${x===cat}" onclick="Library.set('cat',this.dataset.c)" data-c="${E(x)}">${E(x)}</button>`;
 const used=new Set();let h=`<div class="lib-grp lib-grp-all"><div class="lib-chips">${b('Todas')}</div></div>`;
 CAT_GROUPS.forEach(([t,l])=>{const m=l.filter(x=>c.includes(x));m.forEach(x=>used.add(x));if(m.length)h+=`<div class="lib-grp${OPEN_GRP.has(t)?' open':''}" data-g="${t}"><h4>${t}</h4><div class="lib-chips">${m.map(b).join('')}</div><button type="button" class="lib-more" hidden onclick="Library.grp(this.closest('.lib-grp').dataset.g)">Ver mais</button></div>`});
 const rest=c.filter(x=>!used.has(x));if(rest.length)h+=`<div class="lib-grp${OPEN_GRP.has('Outras')?' open':''}" data-g="Outras"><h4>Outras</h4><div class="lib-chips">${rest.map(b).join('')}</div><button type="button" class="lib-more" hidden onclick="Library.grp('Outras')">Ver mais</button></div>`;return h}
/* Biblioteca de alimentos: base ampliada, filtros por categoria, calorias e foco nutricional,
   calculadora de porção e seletor de alimentos para o plano alimentar. */
const Library=(()=>{
 const MINE='Meus alimentos',PAGE=48;
 let q='',cat='Todas',kcal='all',focus='all',sort='name',mine=false,shown=PAGE;
 const KCAL=[['all','Todas as faixas',0,1e9],['zero','Zero ou quase zero (até 5 kcal)',0,5],['vlow','Muito baixa (até 30 kcal)',0,30],['low','Baixa (31 a 80 kcal)',31,80],['mid','Média (81 a 200 kcal)',81,200],['high','Alta (201 a 400 kcal)',201,400],['vhigh','Muito alta (acima de 400 kcal)',401,1e9]];
 const FOCUS=[['all','Todos os perfis'],['protein','Rico em proteína (15 g ou mais)'],['lowcarb','Baixo carboidrato (até 5 g)'],['lowfat','Baixa gordura (até 3 g)'],['fiber','Rico em fibras (5 g ou mais)'],['lowkcal','Baixa densidade calórica (até 60 kcal)']];
 const SORT=[['name','Nome (A–Z)'],['kcal-asc','Calorias: menor para maior'],['kcal-desc','Calorias: maior para menor'],['protein-desc','Proteína: maior para menor'],['carbs-asc','Carboidrato: menor para maior'],['fat-asc','Gordura: menor para maior'],['fiber-desc','Fibra: maior para menor']];
 const num=v=>Number(v)||0;
 function ensure(){
  if(!state||state.baseFoodsV===1)return;
  const have=new Set(state.foods.map(f=>f.id)),names=new Set(state.foods.map(f=>f.name.toLowerCase()));
  for(const f of state.foods)if(!f.category)f.category=MINE;
  for(const b of FOOD_BASE){if(have.has(b.id)||names.has(b.name.toLowerCase()))continue;state.foods.push({...b});names.add(b.name.toLowerCase())}
  state.baseFoodsV=1;
 }
 const cats=()=>{const used=new Set(state.foods.map(f=>f.category||MINE));return [...FOOD_CATEGORIES,MINE].filter(c=>used.has(c))};
 function filtered(){
  const [,,lo,hi]=KCAL.find(k=>k[0]===kcal)||KCAL[0],term=q.trim().toLowerCase();
  let list=state.foods.filter(f=>(cat==='Todas'||(f.category||MINE)===cat)&&(!mine||!f.base)&&num(f.kcal)>=lo&&num(f.kcal)<=hi&&(!term||f.name.toLowerCase().includes(term)||(f.category||'').toLowerCase().includes(term)));
  const test={protein:f=>num(f.protein)>=15,lowcarb:f=>num(f.carbs)<=5,lowfat:f=>num(f.fat)<=3,fiber:f=>num(f.fiber)>=5,lowkcal:f=>num(f.kcal)<=60}[focus];
  if(test)list=list.filter(test);
  const [k,dir]=sort.split('-');
  list.sort((a,b)=>k==='name'?a.name.localeCompare(b.name,'pt-BR'):((num(a[k])-num(b[k]))*(dir==='desc'?-1:1))||a.name.localeCompare(b.name,'pt-BR'));
  return list;
 }
 const bar=(f)=>{const t=Math.max(1,num(f.protein)+num(f.carbs)+num(f.fat));return `<div class="macro-bar" role="img" aria-label="Proporção de macronutrientes"><i class="mp" style="width:${num(f.protein)/t*100}%"></i><i class="mc" style="width:${num(f.carbs)/t*100}%"></i><i class="mf" style="width:${num(f.fat)/t*100}%"></i></div>`};
 function card(f){
  return `<article class="card food-card lib-card"><div class="row between"><span class="pill ${f.base?'':'green'}">${E(f.category||MINE)}</span><span class="lib-kcal"><b>${B(f.kcal,0)}</b> kcal</span></div><h2>${E(f.name)}</h2>${bar(f)}<p class="lib-macros"><span class="mp-t">P ${B(f.protein)} g</span><span class="mc-t">C ${B(f.carbs)} g</span><span class="mf-t">G ${B(f.fat)} g</span>${has(f.fiber)&&num(f.fiber)>0?`<span>Fibra ${B(f.fiber)} g</span>`:''}</p><p class="small">por 100 g</p><div class="row wrap" style="margin-top:12px">${btn('Calcular porção',`Library.portion('${f.id}')`,'chart','secondary small')}${btn('Editar',`foodForm('${f.id}')`,'edit','secondary small')}</div></article>`;
 }
 function results(){
  const list=filtered(),part=list.slice(0,shown);
  return `<p class="lib-count" role="status" aria-live="polite"><b>${list.length}</b> de ${state.foods.length} alimentos</p><div class="food-grid">${part.map(card).join('')}</div>${list.length>shown?`<div style="text-align:center;margin:22px 0">${btn(`Mostrar mais (${list.length-shown})`,'Library.more()','plus','secondary')}</div>`:''}${!list.length?empty('Nenhum alimento com estes filtros','Tente outra faixa de calorias, outro perfil ou limpe a busca.',"Library.clear()",'Limpar filtros','search'):''}`;
 }
 function paint(){const el=document.getElementById('lib-results');if(el)el.innerHTML=results()}
 const set=(k,v)=>{({q:()=>q=v,cat:()=>cat=v,kcal:()=>kcal=v,focus:()=>focus=v,sort:()=>sort=v,mine:()=>mine=!!v})[k]();shown=PAGE;if(k==='cat'){libPage()}else paint()};
 function libPage(){render()}
 function clear(){q='';cat='Todas';kcal='all';focus='all';sort='name';mine=false;shown=PAGE;render()}
 const sel=(id,label,opts,val,key)=>`<label>${label}<select onchange="Library.set('${key}',this.value)">${opts.map(o=>`<option value="${o[0]}" ${o[0]===val?'selected':''}>${E(o[1])}</option>`).join('')}</select></label>`;
 function page(){
  ensure();
  const c=cats();
  return head('Sua biblioteca de cuidado.','Alimentos, bebidas e preparações por categoria, com filtros por calorias e perfil nutricional.',btn('Cadastrar alimento',"foodForm()",'plus'))+
  `<div class="notice" style="margin-bottom:18px">${mode==='demo'?'Base de referência com valores aproximados, arredondados de tabelas de uso corrente, para demonstrar os cálculos.':'Os valores da base são aproximados. Confira rótulos e a tabela de composição adotada por você antes de prescrever, e edite qualquer alimento para ajustar a composição.'}</div>
  <section class="card card-pad lib-filters"><div class="searchbox lib-search">${I('search',18)}<input aria-label="Buscar alimento" placeholder="Buscar alimento, bebida ou categoria…" value="${E(q)}" oninput="Library.set('q',this.value)"></div>
  <div class="lib-groups" role="group" aria-label="Categorias">${catGroups(c,cat)}</div>
  <div class="lib-selects">${sel('k','Calorias por 100 g',KCAL,kcal,'kcal')}${sel('f','Perfil nutricional',FOCUS,focus,'focus')}${sel('s','Ordenar por',SORT,sort,'sort')}<label class="lib-check"><input type="checkbox" ${mine?'checked':''} onchange="Library.set('mine',this.checked)"> Só os cadastrados por mim</label></div></section>
  <div id="lib-results">${results()}</div>`;
 }
 function portion(id){
  const f=state.foods.find(x=>x.id===id);if(!f)return;
  dialog('Calcular porção',`<h3>${E(f.name)}</h3><p class="small">${E(f.category||MINE)} · composição por 100 g</p><label class="full">Quantidade (g ou ml)<input id="lib-grams" type="number" min="1" max="5000" step="1" value="100" oninput="Library.calc('${id}')"></label><div id="lib-calc" class="lib-calc"></div><div class="notice">Cálculo proporcional à composição cadastrada. Medidas caseiras variam; confira a gramatura real.</div>`);
  calc(id);
 }
 function calc(id){const f=state.foods.find(x=>x.id===id),g=num(document.getElementById('lib-grams')?.value),k=g/100,el=document.getElementById('lib-calc');if(!el||!f)return;el.innerHTML=[['Energia',B(f.kcal*k,0)+' kcal'],['Proteínas',B(f.protein*k)+' g'],['Carboidratos',B(f.carbs*k)+' g'],['Gorduras',B(f.fat*k)+' g'],['Fibras',B(num(f.fiber)*k)+' g']].map(x=>`<div><span>${x[0]}</span><b>${x[1]}</b></div>`).join('')}
 /* seletor de alimento para o plano */
 let pq='',pc='Todas';
 function pickList(){
  const term=pq.trim().toLowerCase(),list=state.foods.filter(f=>(pc==='Todas'||(f.category||MINE)===pc)&&(!term||f.name.toLowerCase().includes(term))).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR')).slice(0,200);
  return list.map(f=>`<option value="${f.id}">${E(f.name)} · ${B(f.kcal,0)} kcal/100 g</option>`).join('')||'<option value="" disabled>Nenhum alimento encontrado</option>';
 }
 function pickPaint(){const s=document.getElementById('pick-food');if(s){s.innerHTML=pickList();if(s.options.length&&!s.options[0].disabled)s.selectedIndex=0;pickPreview()}}
 function pickPreview(){const s=document.getElementById('pick-food'),g=num(document.querySelector('#active-form [name=grams]')?.value),f=state.foods.find(x=>x.id===s?.value),el=document.getElementById('pick-preview');if(!el)return;el.textContent=f?`${E(f.name)}: ${B(f.kcal*g/100,0)} kcal · P ${B(f.protein*g/100)} g · C ${B(f.carbs*g/100)} g · G ${B(f.fat*g/100)} g`:''}
 function mealItem(pid,mid){
  ensure();pq='';pc='Todas';
  if(!state.foods.length)return foodForm();
  formDialog('Adicionar alimento',`<div class="full pick-tools"><input aria-label="Buscar alimento" placeholder="Buscar alimento…" oninput="Library.pq(this.value)"><select aria-label="Categoria" onchange="Library.pc(this.value)">${['Todas',...cats()].map(c=>`<option>${E(c)}</option>`).join('')}</select></div><label class="full">Alimento<select id="pick-food" name="foodId" required onchange="Library.preview()" size="6">${pickList()}</select></label>`+field('grams','Quantidade (g)',100,'number','required min="0.1" max="10000" step="0.1" oninput="Library.preview()"')+`<p id="pick-preview" class="full small" aria-live="polite"></p>`+field('household','Medida caseira / descrição','','text','placeholder="Ex.: 1 unidade — conferir gramatura"')+area('substitution','Substituição autorizada e quantidade'),`saveMealItem(this,'${pid}','${mid}')`);
  const s=document.getElementById('pick-food');if(s&&s.options.length)s.selectedIndex=0;pickPreview();
 }
 return {ensure,page,set,grp:toggleGrp,more:()=>{shown+=PAGE;paint()},clear,portion,calc,mealItem,pq:v=>{pq=v;pickPaint()},pc:v=>{pc=v;pickPaint()},preview:pickPreview,categories:()=>[...FOOD_CATEGORIES,MINE],_filtered:filtered,_state:()=>({q,cat,kcal,focus,sort,mine})};
})();
/* integração com o app */
const _renderBase=render;render=function(){Library.ensure();return _renderBase.apply(this,arguments)};
libraryPage=function(){return Library.page()};
mealItemForm=function(pid,mid){return Library.mealItem(pid,mid)};
foodForm=function(id=''){
 const f=state.foods.find(x=>x.id===id)||{};
 formDialog('Composição do alimento',field('name','Nome do alimento',f.name,'text','required')+selectField('category','Categoria',Library.categories(),f.category||'Meus alimentos')+field('source','Fonte, edição e referência',f.source,'text','required placeholder="Rótulo / tabela e referência consultada"')+field('kcal','Energia por 100 g (kcal)',f.kcal,'number','required min="0" max="1000" step="0.1"')+field('protein','Proteínas por 100 g (g)',f.protein,'number','required min="0" max="100" step="0.01"')+field('carbs','Carboidratos por 100 g (g)',f.carbs,'number','required min="0" max="100" step="0.01"')+field('fat','Gorduras por 100 g (g)',f.fat,'number','required min="0" max="100" step="0.01"')+field('fiber','Fibras por 100 g (g)',f.fiber??'','number','min="0" max="100" step="0.01"'),`saveFood(this,'${id}')`,false,id?btn('Excluir',`Manage.remove('foods','${id}')`,'trash','secondary danger-text'):'');
};
saveFood=async function(f,id){
 const v=formValues(f);for(const k of ['kcal','protein','carbs','fat'])v[k]=Number(v[k]);v.fiber=v.fiber===''||v.fiber==null?0:Number(v.fiber);
 if(v.protein+v.carbs+v.fat>100.5)return formError('A soma de proteínas, carboidratos e gorduras ultrapassa 100 g. Confira a composição.');
 const old=state.foods.find(x=>x.id===id);
 if(old){Object.assign(old,v);if(old.base&&(old.source!==FOOD_SOURCE))old.base=false}else state.foods.push({...v,id:U(),unit:'100 g'});
 await persist('Composição alimentar salva',v.name);closeModal();render();toast('Alimento salvo. Planos revisados preservam a composição anterior.');
};
