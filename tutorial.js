'use strict';
/* Tutorial guiado por módulos. Cada etapa destaca um controle real da tela.
   Etapa: {t:'alvo CSS', h:'título', b:'texto', v:'tela', tab:'aba da ficha', cfg:n (configurações), go:fn opcional} */
let tourActive=false,tourIndex=0,tourKey='',tourRange=null;
const tutorialModules=[
 {id:'inicio',icon:'home',name:'Visão geral',about:'O painel do dia e o menu.',steps:[
  {v:'home',t:'.sidebar',h:'O menu lateral',b:'Cada item do menu é um módulo: Agenda, Pacientes, Planos, Financeiro e assim por diante. No celular, ele aparece pelo botão de menu no topo.'},
  {v:'home',t:'.daily-banner',h:'O dia em destaque',b:'O número grande mostra quantos atendimentos estão na agenda de hoje, com a contagem de confirmados, em atendimento e concluídos.'},
  {v:'home',t:'.dash-grid',h:'Prepare o atendimento',b:'Abra a ficha de quem vem hoje direto por aqui e compare a evolução antes de a consulta começar.'},
  {v:'home',t:'.demo-ribbon',h:'Faixa de demonstração',b:'Enquanto você vê os exemplos fictícios, esta faixa fica visível. Clique em Desativar para voltar ao seu ambiente real, sem apagar nada.'}]},
 {id:'busca',icon:'search',name:'Busca e avisos',about:'Lupa inteligente e sino de lembretes.',steps:[
  {v:'home',t:'.topbar .searchbox',h:'A lupa busca em tudo',b:'Digite pagamento, orçamento, consulta, o nome de um paciente ou de um alimento. A lista abaixo mostra as opções prováveis, agrupadas. Use as setas e Enter, ou toque no resultado.'},
  {v:'home',t:'.topbar .icon-btn',h:'O sino avisa o que precisa de atenção',b:'Pagamento que vence amanhã (com botão para lembrar por WhatsApp), conta de luz ou água, consulta a confirmar, orçamento que expira. Adie um aviso ou resolva na hora.'},
  {v:'home',t:'.topbar .icon-btn',h:'Cadastre contas fixas',b:'No sino, escolha Água, Luz, Aluguel… e repita todo mês. O aviso aparece sozinho perto do vencimento.'}]},
 {id:'pacientes',icon:'people',name:'Pacientes e ficha',about:'Cadastro, anamnese, prontuário e avaliações.',steps:[
  {v:'patients',t:'#patients-table',h:'Encontre cada paciente',b:'Busque por nome, objetivo ou telefone. Abrir ficha reúne todo o histórico em um só lugar.'},
  {v:'patients',t:'.pagehead-actions',h:'Traga suas planilhas e PDFs',b:'Em Importar planilha ou PDF, envie a ficha de evolução da paciente (datas nas colunas, medidas nas linhas): cada data vira uma avaliação e vários arquivos podem ir de uma vez. Também há o caminho para listas de pacientes, consultas, metas, alimentos e financeiro, com modelo para baixar. Você confere tudo antes de salvar e nada é substituído.'},
  {v:'patients',t:'.pagehead-actions',h:'Cadastre um paciente novo',b:'Use o botão de novo paciente. Nome é o único campo obrigatório; o restante pode ser preenchido na consulta.'},
  {v:'patient',tab:'overview',t:'.px-nav',h:'Abas agrupadas por etapa',b:'Conhecer, Atender, Planejar e Guardar e cobrar. O número ao lado da aba mostra quantos itens ela tem; em amarelo, pagamentos em aberto. Abaixo de cada aba há uma frase que explica para que ela serve.'},
  {v:'patient',tab:'overview',t:'.journey',h:'Jornada do paciente',b:'Seis etapas do cuidado: cadastro, anamnese, avaliação, plano, metas e retorno. As concluídas ficam verdes; nas pendentes, o botão leva direto à tela certa.'},
  {v:'patient',tab:'anamnese',t:'#main .card',h:'Anamnese',b:'Registre histórico, hábitos, rotina e queixas. Esses dados alimentam plano e relatórios.'},
  {v:'patient',tab:'notes',t:'#main .card',h:'Prontuário',b:'Novo registro: escolha a data e o tipo, escreva e salve. Para corrigir algo antigo, acrescente um adendo; o histórico original é preservado.'},
  {v:'patient',tab:'evaluations',t:'#px-prog',h:'Evolução fácil de mostrar ao paciente',b:'Cartões com o que mudou, medidores com a faixa de referência (verde é o ideal) e curvas que podem ser juntadas: escolha peso, cintura, gordura ou outras medidas e compare no mesmo gráfico. Use Mostrar ao paciente na consulta, Enviar resumo (verde, WhatsApp) ou Gerar PDF da evolução (vermelho).'},
  {v:'patient',tab:'evaluations',t:'#main .table-wrap',h:'Avaliações e comparação',b:'Nova avaliação guarda as medidas do dia. IMC e massa livre de gordura são calculados com os valores informados.'}]},
 {id:'importar',icon:'folder',name:'Importar planilhas e PDFs',about:'Traga as fichas e planilhas que a nutricionista já tem.',steps:[
  {v:'patients',t:'.pagehead-actions',h:'1. Abra o importador',b:'Toque em Importar planilha ou PDF. Há dois caminhos: Ficha de evolução do paciente (PDF ou Excel com as datas nas colunas e as medidas nas linhas, como as avaliações corporais que você já faz) e Lista de pacientes, consultas, metas, alimentos ou financeiro (uma linha por registro).'},
  {v:'patients',t:'.pagehead-actions',h:'2. Envie vários arquivos de uma vez',b:'Na ficha de evolução, selecione todos os PDFs ou planilhas de uma vez, um por paciente. O nome do paciente é lido do nome do arquivo (por exemplo, Avaliação corporal Maria Souza) e pode ser corrigido na conferência. Nada é gravado ainda.'},
  {v:'patients',t:'.pagehead-actions',h:'3. Confira antes de importar',b:'Cada arquivo mostra o paciente (cadastrado ou novo), uma linha por data com peso, cintura e % de gordura, e quais medidas foram reconhecidas. Datas que já existem ficam desmarcadas para não duplicar. Quando estiver certo, toque em Importar avaliações.'},
  {v:'patients',t:'#patients-table',h:'4. Complete o cadastro',b:'O PDF não traz sexo, nascimento, telefone nem objetivo. Abra a ficha de cada paciente importado e preencha: sexo e nascimento liberam as faixas de referência nos medidores da evolução.'},
  {v:'patient',tab:'evaluations',t:'#px-prog',h:'5. Veja a evolução pronta',b:'Todas as avaliações importadas viram cartões, medidores e curvas automaticamente na aba Avaliações. Para listas (pacientes, consultas, metas, alimentos, financeiro), use o outro caminho do importador e baixe o modelo de planilha dentro do assistente.'},
  {v:'settings',cfg:-1,t:'#config-body',h:'Importar também pelas Configurações',b:'O atalho Importar planilha ou PDF fica em Configurações e também pode ser achado digitando importar na lupa. Dica: o PDF é lido na versão instalada ou hospedada do sistema; no arquivo único (index.html) use Excel ou CSV.'}]},
 {id:'evolucao',icon:'chart',name:'Evolução do paciente',about:'Gráficos simples para mostrar resultados ao paciente.',steps:[
  {v:'patient',tab:'evaluations',t:'.pg-head',h:'Minha evolução: três botões',b:'Mostrar ao paciente abre a tela grande para a consulta. Enviar resumo (verde, WhatsApp) prepara a mensagem com o antes e o depois. Gerar PDF da evolução (vermelho) cria o relatório com gráficos para entregar.'},
  {v:'patient',tab:'evaluations',t:'.pg-head',h:'Resultado da avaliação: compare o que quiser',b:'Em Resultado da avaliação (ou no botão Resultado PDF de cada linha da lista), escolha qual avaliação mostrar e com o que comparar: a última, há 1 mês, 3 meses, 6 meses, 1 ano, desde o início ou uma data específica. Escolha o foco (Emagrecimento, Ganho de massa, Saúde ou Completo), o que incluir e escreva orientações. A prévia muda na hora; depois é só gerar o PDF (vermelho) ou enviar por WhatsApp (verde).'},
  {v:'patient',tab:'evaluations',t:'.pg-cards',h:'Cartões: o que mudou',b:'Cada cartão mostra a medida de hoje, quanto variou desde a primeira avaliação e o ponto de partida. Verde significa que mudou na direção boa para a saúde; laranja pede atenção na consulta. A etiqueta indica a faixa (ideal, atenção...).'},
  {v:'patient',tab:'evaluations',t:'.pg-gauges, .pg-hint',h:'Medidores com a faixa de referência',b:'A barra colorida mostra as faixas: verde é o ideal, amarelo atenção, laranja alto e azul abaixo. O triângulo escuro é a medida atual e o claro é onde começou. Abaixo, uma frase em linguagem simples explica o resultado. Exige sexo e nascimento na ficha.'},
  {v:'patient',tab:'evaluations',t:'.pg-chart',h:'Curvas juntas',b:'Escolha as medidas nos botões coloridos ou use os atalhos (Emagrecimento, Massa magra, Medidas, Dobras, Saúde). Em Juntar curvas (%), tudo parte do mesmo ponto: linhas abaixo do tracejado diminuíram. Em Valores reais, uma medida mostra a faixa ideal em verde. Toque numa data para ver os valores do dia.'},
  {v:'patient',tab:'evaluations',t:'.pg-compare, .pg-chart',h:'Antes e depois',b:'Escolha duas datas e veja cada medida lado a lado com a mudança em verde ou laranja. Dobras e bioimpedância só são comparadas entre medições do mesmo método.'}]},
 {id:'agenda',icon:'calendar',name:'Agenda',about:'Horários, conflitos e cobrança.',steps:[
  {v:'agenda',t:'.calendar-hours',h:'Organize os horários',b:'Selecione o dia e use Agendar consulta. A duração é definida por consulta e o sistema avisa conflitos.'},
  {v:'agenda',t:'.pagehead-actions',h:'Agendar e mudar a situação',b:'Atualize a situação para Confirmada, Em atendimento, Concluída ou Faltou. Ao concluir, o sistema oferece cobrar a consulta.'}]},
 {id:'planos',icon:'plate',name:'Planos alimentares',about:'Refeições, alimentos e metas.',steps:[
  {v:'plans',t:'.pagehead-actions',h:'Monte um plano individualizado',b:'Novo plano vincula o paciente e recebe as metas de energia e macronutrientes que você definir.'},
  {v:'plan',t:'.plan-summary',h:'Compare prescrito e meta',b:'O círculo mostra a energia dos alimentos incluídos. Abaixo, a meta e o percentual atingido.'},
  {v:'plan',t:'#main .card',h:'Refeições e alimentos',b:'Em cada refeição, Adicionar alimento abre o seletor com busca, categorias e prévia de calorias e macros na quantidade escolhida.'}]},
 {id:'biblioteca',icon:'leaf',name:'Biblioteca de alimentos',about:'Mais de 500 alimentos com filtros.',steps:[
  {v:'library',t:'.lib-search',h:'Busque qualquer alimento',b:'Digite parte do nome. A lista filtra enquanto você escreve.'},
  {v:'library',t:'.lib-chips',h:'Categorias',b:'Frutas, cereais, carnes, laticínios, bebidas, leguminosas e mais. Toque numa categoria para limitar a lista.'},
  {v:'library',t:'.lib-filters',h:'Seletores por calorias e foco',b:'Escolha a faixa de calorias, um foco (rico em proteína, baixo carboidrato, rico em fibra) e a ordenação. Respeite a base de medida de cada alimento.'},
  {v:'library',t:'.food-grid',h:'Calculadora de porção',b:'Abra um alimento para ver calorias e macros na porção que você digitar. Cadastre também os seus próprios alimentos, com categoria.'}]},
 {id:'metas',icon:'heart',name:'Acompanhamento e metas',about:'Metas por paciente e adesão.',steps:[
  {v:'follow',t:'.stats',h:'Acompanhe entre as consultas',b:'Registre o relato do paciente e as dificuldades. Adesão, água e sono são informados por quem acompanha.'},
  {v:'follow',t:'.goals-overview, #main .card',h:'Metas por paciente',b:'Cada meta tem tipo (peso, cintura, água, sono, hábito…), valor inicial, alvo e prazo. As de medidas puxam sozinhas a última avaliação.'},
  {v:'patient',tab:'follow',t:'#main .card',h:'Atualize o progresso',b:'Em Atualizar, informe o valor de hoje. A barra mostra quanto falta, e o histórico fica guardado.'}]},
 {id:'tarefas',icon:'task',name:'Tarefas e retornos',about:'O que fazer depois da consulta.',steps:[
  {v:'tasks',t:'.care-list, .care-banner',h:'Dê um próximo passo ao cuidado',b:'As tarefas ficam em A fazer, Em andamento e Concluída. Use o seletor Etapa para mover o cartão.'}]},
 {id:'financeiro',icon:'wallet',name:'Financeiro e recebimento',about:'Como se paga uma consulta.',steps:[
  {v:'finance',t:'.money-legend',h:'Leia pelas cores',b:'Verde é dinheiro que já entrou. Amarelo/laranja é a receber. Vermelho são saídas e despesas.'},
  {v:'finance',t:'.how-pay',h:'Como funciona, passo a passo',b:'Atendimento → Cobrança → Recebimento → Conferência. Esta caixa explica cada etapa e o que significa Pendente, Pago, Vencido e Cancelado.'},
  {v:'finance',t:'.fin-tabs',h:'Quatro seções',b:'Visão geral, A receber, Orçamentos e Catálogo e pacotes. Alterne por aqui.'},
  {v:'finance',t:'.stats',h:'Indicadores',b:'Recebido e despesas pagas usam a data do pagamento; pendências usam o vencimento. Escolha o mês para comparar.'},
  {v:'finance',t:'#ledger',h:'Lançamentos',b:'Cada linha tem as ações certas: Receber (dar baixa), WhatsApp (lembrar o paciente) e Recibo PDF (quando já foi pago).'},
  {v:'receipts',t:'.care-list',h:'A receber',b:'Aqui ficam os recebimentos a conferir. Cobrar uma consulta concluída cria o lançamento com o valor e a forma combinados.'}]},
 {id:'orcamentos',icon:'doc',name:'Orçamentos e propostas',about:'Propor, enviar e aprovar.',steps:[
  {v:'quotes',t:'.stats',h:'Visão dos orçamentos',b:'Rascunho, Enviado, Aprovado, Recusado e Expirado. Os totais mostram quanto está em negociação.'},
  {v:'quotes',t:'.pagehead-actions',h:'Crie uma proposta',b:'Novo orçamento aceita paciente cadastrado ou só nome e contato de quem ainda é interessado.'},
  {v:'quote',t:'.quote-layout, .pagehead-actions',h:'Monte os itens',b:'Escolha itens do catálogo ou linhas livres, ajuste quantidade e preço, aplique desconto em % ou R$ e defina as parcelas.'},
  {v:'quote',t:'.doc-actions, .pagehead-actions',h:'PDF, WhatsApp e aprovação',b:'Gere o PDF vermelho, envie pelo botão verde de WhatsApp e, ao aprovar, o sistema cria entrada e parcelas no financeiro.'}]},
 {id:'catalogo',icon:'plate',name:'Catálogo e pacotes',about:'Seus serviços, planos e combos.',steps:[
  {v:'settings',cfg:5,t:'.cat-intro',h:'Catálogo de serviços e planos',b:'Cadastre consultas, avaliações, planos mensais e extras. Use os modelos prontos como ponto de partida e ajuste preços.'},
  {v:'settings',cfg:5,t:'.cat-grid, .cat-intro',h:'Pacotes combinados',b:'Um combo reúne vários itens com desconto e preço automático. Ideal para planos trimestrais ou pacote gestante.'},
  {v:'settings',cfg:5,t:'.cat-intro .row, .cat-intro',h:'Portfólio para apresentar',b:'Portfólio gera um PDF com tudo que está ativo, pronto para mostrar ao paciente.'}]},
 {id:'relatorios',icon:'chart',name:'Relatórios',about:'Evolução e indicadores.',steps:[
  {v:'reports',t:'#main .card',h:'Relatórios que contam a evolução',b:'Escolha o período e o que incluir. A prévia abre antes do PDF, que usa o botão vermelho.'}]},
 {id:'documentos',icon:'doc',name:'Documentos e PDFs',about:'Modelos, prévia, arquivo e envio.',steps:[
  {v:'patient',tab:'documents',t:'.rp',h:'Relatórios e PDFs na ficha do paciente',b:'Todos os PDFs de um paciente nascem na ficha dele: aba Relatórios ou o botão vermelho Relatórios e PDFs no topo. Os cartões se organizam por cor: evolução e resultados (verde), análises (azul), plano e orientações (amarelo), documentos do consultório (roxo) e cobrança. Em cada um, o botão vermelho gera o PDF e o verde envia por WhatsApp. Embaixo, o histórico mostra o que já foi gerado, com a data.'},
  {v:'docs',t:'.template-grid',h:'Escolha um modelo',b:'Selecione o modelo e o paciente. O sistema abre a prévia antes do PDF.'},
  {v:'docs',t:'#main .card',h:'Cores que ajudam a lembrar',b:'Botão vermelho é PDF. Botão verde é WhatsApp. Assim você reconhece cada ação sem ler.'}]},
 {id:'assistente',icon:'mic',name:'Assistente de consulta',about:'Ditado e rascunho do prontuário.',steps:[
  {v:'assistant',t:'#main .card',h:'Apoio durante a consulta',b:'Dite ou escreva a conversa e transforme em um rascunho de prontuário. Sempre revise antes de salvar.'}]},
 {id:'seguranca',icon:'shield',name:'Configurações e segurança',about:'Perfil, senha, backup e demonstração.',steps:[
  {v:'settings',cfg:0,t:'#profile-form',h:'Perfil e CRN',b:'Preencha nome, CRN, contatos e rodapé. Esses dados saem nos PDFs.'},
  {v:'settings',cfg:1,t:'#main .card',h:'Logo e assinatura',b:'Envie sua logo e desenhe ou envie a assinatura visual. Ela não substitui assinatura digital.'},
  {v:'settings',cfg:3,t:'#main .card',h:'Senha e bloqueio',b:'Proteja os registros com senha. Eles ficam criptografados neste aparelho e a tela bloqueia sozinha.'},
  {v:'settings',cfg:2,t:'#backup-section',h:'Backup e restauração',b:'O backup completo inclui anexos e é protegido por senha. Guarde o arquivo fora do navegador.'},
  {v:'settings',cfg:4,t:'#main .card',h:'Registro de atividades',b:'Veja quem fez o quê e quando. Útil para conferir mudanças.'},
  {v:'settings',cfg:-1,t:'.cfg-demo',h:'Modo demonstração',b:'No menu de Configurações há o cartão para ligar ou desligar a demonstração. Ela usa só exemplos fictícios.'}]}
];
const tutorialSteps=tutorialModules.flatMap((m,mi)=>m.steps.map(s=>({...s,m:mi})));
const moduleRange=mi=>{const a=tutorialSteps.findIndex(s=>s.m===mi),b=tutorialSteps.map(s=>s.m).lastIndexOf(mi);return[a,b]};
async function tutorialSaved(){return(await N.read('tutorial-'+mode))||{index:0,complete:false,done:{}}}
async function tutorialOpen(){
 const saved=await tutorialSaved(),done=saved.done||{},n=Object.keys(done).length,unfinished=!saved.complete&&saved.index>0;
 dialog('Tutorial guiado do NutriFlow',`<div class="help-intro">${sceneArt('task')}<div><span class="feature-tag">APRENDA NO PRÓPRIO SISTEMA</span><h2>Escolha como aprender.</h2><p>Faça o tour completo ou entre só no módulo que você quer dominar. O tutorial não cria nem altera nenhum dado.</p></div></div>
 <div class="tour-progress-line"><div class="tour-progress"><i style="width:${n/tutorialModules.length*100}%"></i></div><small>${n} de ${tutorialModules.length} módulos concluídos</small></div>
 <div class="tour-modules">${tutorialModules.map((m,i)=>`<button type="button" class="tour-module ${done[m.id]?'done':''}" onclick="tutorialStart(${moduleRange(i)[0]},${i})"><span class="tm-ic">${I(m.icon,20)}</span><span><b>${m.name}</b><small>${m.about} · ${m.steps.length} ${m.steps.length===1?'etapa':'etapas'}</small></span><em>${done[m.id]?'✓':''}</em></button>`).join('')}</div>`,
 btn('Tour completo','tutorialStart(0)','help','secondary')+(unfinished?btn('Retomar etapa '+(saved.index+1),`tutorialStart(${saved.index})`,'check'):''),true)}
async function tutorialStart(index=0,moduleIndex=null){closeModal();tourRange=moduleIndex===null?null:moduleRange(moduleIndex);tourIndex=Math.max(0,Math.min(index,tutorialSteps.length-1));tourActive=true;tourKey=mode;await tutorialNavigate()}
async function tutorialNavigate(){
 const step=tutorialSteps[tourIndex];if(!step)return tutorialFinish();
 const saved=await tutorialSaved();await N.write('tutorial-'+tourKey,{...saved,index:tourIndex,complete:false});
 if(step.v==='settings'){configTab=step.cfg??-1;nav('settings','guide')}
 else if(step.v==='patient'){const p=patient(patientId)||state.patients[0];if(p)openPatient(p.id,step.tab||'overview');else nav('patients')}
 else if(step.v==='plan'){const p=state.plans.find(p=>p.id===planId)||state.plans[0];if(p)openPlan(p.id);else nav('plans')}
 else if(step.v==='quote'){if(!state.quotes.length){nav('quotes')}else Quotes.open(state.quotes[0].id)}
 else nav(step.v,'');
 requestAnimationFrame(()=>requestAnimationFrame(()=>{const target=tutorialTarget(step);target?.scrollIntoView({behavior:'instant',block:'center'});tutorialPaint(true)}));
}
function tutorialTarget(s){return document.querySelector(s.t)||document.querySelector('.pagehead')||document.getElementById('main')}
function tutorialPaint(focus=false){
 document.getElementById('tutorial-layer')?.remove();if(!tourActive)return;
 const s=tutorialSteps[tourIndex],[a,b]=tourRange||[0,tutorialSteps.length-1],target=tutorialTarget(s),r=target.getBoundingClientRect(),
  x=Math.max(8,r.left-6),y=Math.max(8,r.top-6),w=Math.min(innerWidth-x-8,r.width+12),h=Math.min(innerHeight-y-8,r.height+12),
  pos=tourIndex-a+1,tot=b-a+1,mod=tutorialModules[s.m];
 const root=document.createElement('div');root.id='tutorial-layer';
 root.innerHTML=`<div class="tour-spotlight" style="left:${x}px;top:${y}px;width:${Math.max(0,w)}px;height:${Math.max(0,h)}px"></div><section class="tour-panel" role="dialog" aria-label="Tutorial guiado" aria-modal="true"><div class="row between"><span class="tour-kicker">${I(mod.icon,16)} ${mod.name.toUpperCase()}</span><button class="tour-close" onclick="tutorialPause()" aria-label="Pausar tutorial">${I('close',17)}</button></div><div class="tour-progress"><i style="width:${pos/tot*100}%"></i></div><small>Etapa ${pos} de ${tot}${tourRange?'':' · tour completo'}</small><h2>${s.h}</h2><p>${s.b}${s.v==='quote'&&!state.quotes.length?' <i>(Crie o primeiro orçamento para ver esta tela com os seus itens.)</i>':''}</p><div class="tour-actions"><button class="btn secondary small" onclick="tutorialPrevious()" ${tourIndex<=a?'disabled':''}>Voltar</button><button class="tour-pause" onclick="tutorialPause()">Pausar</button><button class="btn small" onclick="tutorialNext()">${tourIndex>=b?'Concluir':'Próximo'}</button></div></section>`;
 document.body.append(root);if(focus)root.querySelector('.tour-actions .btn:not([disabled])')?.focus();
}
async function tutorialMarkDone(mi){const sv=await tutorialSaved();sv.done={...(sv.done||{}),[tutorialModules[mi].id]:true};await N.write('tutorial-'+tourKey,{...sv,complete:Object.keys(sv.done).length===tutorialModules.length});}
async function tutorialNext(){
 const[a,b]=tourRange||[0,tutorialSteps.length-1],s=tutorialSteps[tourIndex];
 if(tourIndex===moduleRange(s.m)[1])await tutorialMarkDone(s.m);
 if(tourIndex>=b)return tutorialFinish();tourIndex++;await tutorialNavigate()}
async function tutorialPrevious(){const a=(tourRange||[0])[0];if(tourIndex<=a)return;tourIndex--;await tutorialNavigate()}
async function tutorialPause(){if(!tourActive)return;tourActive=false;document.getElementById('tutorial-layer')?.remove();const sv=await tutorialSaved();await N.write('tutorial-'+tourKey,{...sv,index:tourIndex,complete:false});toast('Tutorial pausado. Retome pelo botão Tutorial guiado no menu.')}
async function tutorialFinish(){
 tourActive=false;document.getElementById('tutorial-layer')?.remove();const sv=await tutorialSaved();await N.write('tutorial-'+tourKey,{...sv,index:0});
 const whole=!tourRange;
 dialog(whole?'Você concluiu o tour completo':'Módulo concluído',`<div class="help-intro">${sceneArt('heart')}<div><span class="feature-tag">UM PASSO DE CADA VEZ</span><h2>${whole?'Seu consultório, com mais clareza.':'Muito bem!'}</h2><p>${whole?'Você conheceu do atendimento à entrega dos documentos.':'Escolha outro módulo quando quiser.'} Repita quando precisar e use Como usar em cada tela.</p></div></div><div class="about-card plain">${developerMark()}</div>`,btn('Escolher outro módulo','tutorialOpen()','help','secondary')+btn('Voltar ao painel',"nav('home')",'home'));
}
window.addEventListener('nf-render',()=>{if(tourActive)requestAnimationFrame(()=>tutorialPaint())});window.addEventListener('resize',()=>{if(tourActive)tutorialPaint()});document.addEventListener('scroll',()=>{if(tourActive)tutorialPaint()},{passive:true});document.addEventListener('keydown',e=>{if(!tourActive)return;if(e.key==='Escape'){e.preventDefault();tutorialPause();return}if(e.key==='Tab'){const es=[...document.querySelectorAll('.tour-panel button:not([disabled])')];if(!es.length)return;if(e.shiftKey&&document.activeElement===es[0]){e.preventDefault();es.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===es.at(-1)){e.preventDefault();es[0].focus()}}});
