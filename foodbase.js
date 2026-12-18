'use strict';
/* Base de referência de alimentos — valores por 100 g (kcal, proteína, carboidrato, gordura, fibra).
   Valores aproximados e arredondados, a partir de tabelas de composição de uso corrente (TACO / USDA).
   Servem para montar planos e comparar alimentos; a profissional deve conferir rótulos e a tabela oficial adotada. */
const FOOD_SOURCE='Referência aproximada (TACO/USDA, arredondada) — conferir rótulo ou tabela adotada';
const FOOD_CATEGORIES=['Cereais e grãos','Pães, massas e farinhas','Tubérculos e raízes','Leguminosas','Verduras e legumes','Frutas','Carnes bovinas','Aves','Carnes suínas e outras','Peixes e frutos do mar','Ovos','Leites e iogurtes','Queijos','Oleaginosas e sementes','Óleos, gorduras e molhos','Açúcares e doces','Bebidas','Bebidas vegetais e substitutos','Suplementos e fitness','Preparações e pratos prontos','Lanches e industrializados','Temperos e condimentos'];
const FOOD_RAW={
'Cereais e grãos':`Arroz branco cozido,128,2.5,28.1,0.2,1.6
Arroz integral cozido,124,2.6,25.8,1,2.7
Arroz parboilizado cozido,123,2.6,26.7,0.3,1.2
Arroz cru branco,358,7.2,78.8,0.3,1.6
Aveia em flocos,394,13.9,66.6,8.5,9.1
Aveia em flocos finos,394,13.9,66.6,8.5,9.1
Farelo de aveia,246,17.3,66.2,7,15.4
Quinoa cozida,120,4.4,21.3,1.9,2.8
Quinoa em grãos crua,368,14.1,64.2,6.1,7
Milho verde cozido,98,3.2,20.7,1.5,4.6
Milho verde enlatado,81,2.6,16.8,1,2.9
Pipoca sem óleo,387,13,78,4.5,14.5
Granola tradicional,430,9,66,14,6
Granola sem açúcar,410,11,58,15,9
Cuscuz de milho cozido,113,2.2,25.3,0.7,2.1
Flocão de milho cozido,80,1.7,17.5,0.5,1.3
Trigo para quibe cozido,130,3.1,29,0.3,3.8
Cevada cozida,123,2.3,28.2,0.4,3.8
Painço cozido,119,3.5,23.7,1,1.3
Centeio em flocos,338,10,75,1.6,15
Trigo sarraceno cozido,92,3.4,19.9,0.6,2.7
Flocos de arroz,360,6.5,80,1,1.5
Cereal matinal de milho,370,7,84,1,3
Barra de cereal,390,5,70,10,4`,
'Pães, massas e farinhas':`Pão francês,300,8,58.6,3.1,2.3
Pão de forma branco,253,8.5,50,2.5,2.3
Pão de forma integral,253,9.4,49.9,3.7,6.9
Pão integral 100%,250,10,44,3.5,7.5
Pão sírio,275,9.1,55.7,1.2,2.2
Pão de queijo,363,5.1,34.2,24,0.6
Pão de centeio,259,8.5,48.3,3.3,5.8
Pão de aveia,260,9,47,4,5
Pão sem glúten,265,3,48,6,3
Torrada integral,380,11,70,6,9
Biscoito cream cracker,432,10.1,68.7,14.4,2.5
Biscoito de arroz,380,8,82,2.8,1.5
Biscoito maisena,443,8,75,12,1.5
Biscoito recheado,480,6,70,19,2
Macarrão cozido,102,3.4,19.9,0.5,1.4
Macarrão integral cozido,124,5.3,25.9,0.9,3.9
Macarrão de arroz cozido,109,0.9,25,0.2,1
Macarrão cru,371,10,77.9,1.3,2.9
Lasanha à bolonhesa,152,8.7,17,5.1,1.2
Nhoque de batata cozido,135,3.5,28,1,1.5
Farinha de trigo,360,9.8,75.1,1.4,2.3
Farinha de trigo integral,339,13.2,72,2.5,10.7
Farinha de mandioca,361,1.6,87.9,0.3,6.5
Farinha de aveia,390,14,66,8,10
Farinha de arroz,361,6,80,1.4,2
Farinha de amêndoa,590,21,20,50,11
Farinha de coco,380,19,60,15,40
Farinha de grão-de-bico,387,22,58,7,11
Fécula de mandioca (polvilho),330,0.5,81,0.3,0.9
Amido de milho,361,0.3,87.1,0.9,0.5
Tapioca (goma hidratada),240,0.2,60,0,0.3
Massa de pastel crua,330,8,60,6,2.5
Wrap integral,290,9,50,5,5
Panqueca simples,215,6.4,28,8.5,1`,
'Tubérculos e raízes':`Batata inglesa cozida,52,1.2,11.9,0,1.3
Batata inglesa assada,93,2.5,21,0.1,2.2
Batata frita,267,4.5,35,12,3.2
Batata-doce cozida,77,0.6,18.4,0.1,2.2
Batata-doce roxa cozida,82,1.1,19,0.1,2.5
Mandioca cozida,125,0.6,30.1,0.3,1.6
Mandioca frita,300,1.4,50,11,2
Inhame cozido,97,2,23.2,0.1,1.7
Cará cozido,78,1.7,18.9,0.1,1.9
Mandioquinha cozida,80,0.9,18.9,0.2,1.8
Beterraba cozida,32,1.3,7.2,0.1,1.9
Beterraba crua,49,1.9,11.1,0.1,3.4
Cenoura crua,34,1.3,7.7,0.2,3.2
Cenoura cozida,30,0.8,6.7,0.2,2.6
Nabo cozido,22,0.8,5,0.1,1.8
Rabanete cru,16,0.7,3.4,0.1,1.6
Gengibre cru,80,1.8,17.8,0.8,2
Purê de batata,90,2,15,2.6,1.4
Purê de mandioquinha,95,1.2,17,2.5,1.5`,
'Leguminosas':`Feijão carioca cozido,76,4.8,13.6,0.5,8.5
Feijão preto cozido,77,4.5,14,0.5,8.4
Feijão branco cozido,100,6.5,18,0.4,6.3
Feijão fradinho cozido,116,7.7,20.9,0.5,6.5
Feijão vermelho cozido,127,8.7,22.8,0.5,7.4
Lentilha cozida,93,6.3,16.3,0.5,7.9
Grão-de-bico cozido,164,8.9,27.4,2.6,7.6
Ervilha cozida,88,6.4,14.4,0.7,4.6
Ervilha seca cozida,118,8.3,21,0.4,8.3
Ervilha em vagem,42,2.8,7.6,0.2,2.7
Soja cozida,141,12.5,9,6.4,5.6
Edamame cozido,121,11.9,8.9,5.2,5.2
Fava cozida,110,7.6,19.7,0.4,5.4
Tremoço cozido,119,15.6,9.9,2.9,2.8
Proteína texturizada de soja (seca),310,52,30,1,17
Tofu,76,8.1,1.9,4.8,0.3
Tempeh,193,20.3,7.6,10.8,0
Homus,177,4.9,14.3,10.6,6
Pasta de grão-de-bico,177,4.9,14.3,10.6,6
Hambúrguer de soja,195,17,10,9,5
Hambúrguer de grão-de-bico,185,9,22,6,6
Feijoada completa,155,9.5,10.5,8.5,3.5
Tutu de feijão,110,5,12,4.5,4`,
'Verduras e legumes':`Alface crespa,11,1.3,1.7,0.2,1.8
Alface americana,14,0.9,3,0.1,1.2
Alface roxa,13,1.3,2.3,0.2,1.7
Rúcula,25,2.6,3.7,0.7,1.6
Agrião,17,2.7,2.3,0.2,2.1
Espinafre cozido,23,3,3.8,0.3,2.1
Espinafre cru,23,2.9,3.6,0.4,2.2
Couve manteiga refogada,90,1.7,8.7,6.6,5.7
Couve manteiga crua,27,2.9,4.3,0.5,3.1
Couve-flor cozida,19,1.2,3.9,0.3,2.1
Brócolis cozido,25,2.1,4.4,0.5,3.4
Brócolis cru,34,2.8,6.6,0.4,2.6
Repolho cru,17,0.9,3.9,0.1,1.9
Repolho roxo cru,31,1.4,7.4,0.2,2.1
Repolho cozido,22,1,5,0.2,2
Acelga cozida,18,1.8,3.2,0.2,2.1
Almeirão cru,18,1.8,3.3,0.2,2.2
Chicória crua,14,1.1,2.9,0.2,2
Escarola crua,17,1.7,3.3,0.2,3.1
Tomate cru,15,1.1,3.1,0.2,1.2
Tomate cereja,18,0.9,3.9,0.2,1.2
Tomate seco,258,14,56,3,12
Pepino cru,10,0.9,2,0.1,1.1
Abobrinha cozida,15,1.1,3,0.2,1.4
Abobrinha crua,17,1.2,3.1,0.3,1
Abóbora cabotiá cozida,48,1.4,10.8,0.7,2.5
Abóbora moranga cozida,29,0.4,6.6,0.4,1.4
Berinjela cozida,19,0.7,4.5,0.1,2.5
Berinjela crua,25,1,5.9,0.2,3
Pimentão verde cru,21,1.1,4.9,0.2,2.6
Pimentão vermelho cru,31,1,6,0.3,2.1
Pimentão amarelo cru,27,1,6.3,0.2,0.9
Chuchu cozido,19,0.4,4.8,0,1.4
Quiabo cozido,25,1.9,5.2,0.2,4
Vagem cozida,25,1.4,5.3,0.2,2.4
Cebola crua,39,1.7,8.9,0.1,2.2
Cebola refogada,70,1.6,9,3.2,2
Alho cru,113,7,23.9,0.2,4.3
Alho-poró cru,61,1.5,14,0.3,1.8
Aspargo cozido,22,2.4,4.1,0.2,2
Palmito em conserva,28,2.5,4.6,0.4,1.8
Cogumelo champignon cru,22,3.1,3.3,0.3,1
Cogumelo shiitake cozido,56,1.6,14.4,0.2,2.1
Pepino em conserva,12,0.4,2.3,0.2,0.5
Milho baby,26,2.5,5,0.4,2.5
Salsa fresca,33,3,6.3,0.8,3.3
Cebolinha fresca,32,1.8,7.3,0.2,2.6
Coentro fresco,23,2.1,3.7,0.5,2.8
Manjericão fresco,23,3.2,2.7,0.6,1.6
Hortelã fresca,44,3.3,8.4,0.7,6.8
Salada mista (folhas),15,1.3,2.5,0.2,1.7
Salada de legumes cozidos,45,1.5,8.8,0.5,3
Chips de couve assada,120,5,12,6,4`,
'Frutas':`Banana prata,98,1.3,26,0.1,2
Banana nanica,92,1.4,23.8,0.1,1.9
Banana da terra cozida,130,1.1,32,0.2,2.3
Maçã com casca,56,0.3,15.2,0,1.3
Pera,53,0.6,14,0.1,3
Laranja pera,37,1,8.9,0.1,0.8
Tangerina,38,0.8,9.6,0.1,1.9
Limão (suco),22,0.4,6.9,0,0.4
Mamão papaia,40,0.5,10.4,0.1,1
Mamão formosa,45,0.8,11.6,0.1,1.8
Manga palmer,72,0.4,19.4,0.2,1.6
Abacaxi,48,0.9,12.3,0.1,1
Melancia,33,0.9,8.1,0,0.1
Melão,29,0.7,7.5,0,0.3
Morango,30,0.9,6.8,0.3,1.7
Uva itália,53,0.7,13.6,0.2,0.9
Uva passa,299,3.1,79.2,0.5,3.7
Kiwi,51,1.3,11.5,0.6,2.7
Abacate,96,1.2,6,8.4,6.3
Goiaba vermelha,54,1.1,13,0.4,6.2
Maracujá (polpa),68,2,12.3,2.1,1.1
Pêssego,36,1,9,0.1,1.4
Ameixa fresca,53,0.8,13.9,0,1.5
Ameixa seca,240,2.2,63.9,0.4,7.1
Caqui,71,0.4,19.3,0.1,6.5
Figo,41,0.8,10.9,0.2,1.8
Cereja,63,1.1,16,0.2,2.1
Framboesa,52,1.2,11.9,0.7,6.5
Mirtilo,57,0.7,14.5,0.3,2.4
Amora,43,1.4,9.6,0.5,5.3
Romã,83,1.7,18.7,1.2,4
Lichia,66,0.8,16.5,0.4,1.3
Pitaya,50,1.1,11,0.4,3
Jabuticaba,58,0.6,15.3,0.1,2.3
Acerola,33,0.9,8,0.2,1.5
Tâmara,282,2.5,75,0.4,8
Damasco seco,241,3.4,63,0.5,7.3
Coco fresco (polpa),406,3.7,10.4,42,5.4
Coco ralado seco sem açúcar,660,6.9,24,64,16
Açaí polpa congelada (sem açúcar),58,0.8,6.2,3.9,2.6
Açaí na tigela com granola,170,2.5,28,5.5,3.5
Jaca,88,1.4,22,0.3,1.5
Cupuaçu polpa,49,1.2,10.4,0.8,3.2
Graviola polpa,62,0.8,15.8,0.4,1.9
Suco de laranja natural,45,0.7,10.4,0.2,0.2`,
'Carnes bovinas':`Patinho grelhado,219,35.9,0,7.3,0
Patinho cru,133,21.7,0,4.5,0
Coxão mole grelhado,219,32.4,0,8.9,0
Coxão duro cozido,217,31.9,0,8.7,0
Alcatra grelhada,241,31.9,0,11.5,0
Contrafilé grelhado,278,32.4,0,15.5,0
Filé mignon grelhado,220,32.8,0,9.4,0
Fraldinha grelhada,250,28,0,15,0
Maminha grelhada,230,30,0,12,0
Picanha grelhada,285,27,0,19,0
Costela bovina assada,373,26,0,30,0
Acém moído cozido,212,26.7,0,10.9,0
Carne moída patinho refogada,190,28,0,8,0
Carne moída refogada (comum),230,26,0,14,0
Carne seca cozida,262,31,0,15,0
Charque cozido,238,31,0,12,0
Fígado bovino grelhado,153,22.3,2.1,5.7,0
Língua bovina cozida,247,19,0,18,0
Rabada cozida,230,25,0,14,0
Bife à role,190,23,3,9,0
Hambúrguer bovino grelhado,250,24,2,16,0
Almôndega de carne,195,15,7,12,0
Strogonoff de carne,150,12,5,9,0
Carne de panela,170,22,3,7,0`,
'Aves':`Peito de frango grelhado,159,32,0,2.5,0
Peito de frango cozido,163,31.5,0,3.2,0
Peito de frango cru,120,22.5,0,2.6,0
Coxa de frango sem pele assada,172,26.9,0,6.8,0
Coxa de frango com pele assada,215,24,0,13,0
Sobrecoxa sem pele assada,210,26,0,11,0
Asa de frango frita,290,27,0,20,0
Frango desfiado,165,28,0,5,0
Frango empanado frito,290,19,18,16,1
Frango à milanesa assado,230,24,12,9,0.8
Fígado de frango cozido,167,26.5,0.9,6.5,0
Coração de frango grelhado,207,28,0.5,9.7,0
Peru peito fatiado,104,17,3,2.5,0
Peru assado sem pele,153,29,0,3.2,0
Pato assado,337,19,0,28,0
Chester assado,210,25,0,12,0
Salsicha de frango,245,12,5,19,0
Linguiça de frango grelhada,210,17,2,15,0
Nuggets de frango assado,260,16,17,14,1`,
'Carnes suínas e outras':`Lombo suíno assado,210,28,0,10,0
Pernil suíno assado,262,32,0,14,0
Bisteca suína grelhada,280,28,0,18,0
Costela suína assada,330,24,0,26,0
Bacon frito,541,37,1.4,42,0
Presunto magro,94,14,1.5,3,0
Presunto cozido,128,16,1,6.5,0
Mortadela,269,12,3,23,0
Salame,425,22,1.2,37,0
Linguiça toscana grelhada,296,22,0,22,0
Salsicha cozida,258,12,3,22,0
Peito de peru defumado,104,17,3,2.5,0
Carne de coelho assada,173,29,0,5.5,0
Carne de cordeiro assada,251,27,0,16,0
Cabrito assado,143,27,0,3,0
Carne de sol cozida,250,32,0,13,0
Paio fatiado,350,20,2,29,0
Patê de fígado,240,12,3,20,0`,
'Peixes e frutos do mar':`Tilápia grelhada,128,26,0,2.7,0
Salmão grelhado,243,26,0,15,0
Salmão cru,208,20,0,13,0
Atum em água (enlatado),116,25.5,0,1,0
Atum em óleo (drenado),198,27,0,9,0
Sardinha em óleo (enlatada),208,24.6,0,11.5,0
Sardinha grelhada,195,25,0,10,0
Merluza cozida,89,18.5,0,1.3,0
Pescada cozida,110,22,0,2,0
Bacalhau cozido,105,23,0,1,0
Bacalhau salgado cru,290,62,0,2.8,0
Truta assada,168,24,0,7.5,0
Pintado grelhado,162,24,0,7,0
Tambaqui assado,190,22,0,11,0
Linguado grelhado,117,24,0,2,0
Camarão cozido,90,19,0.2,1.2,0
Camarão frito,230,22,9,12,0.4
Lula cozida,110,21,2,1.5,0
Polvo cozido,164,30,4.4,2.1,0
Mexilhão cozido,172,24,7,4.5,0
Ostra crua,70,8,4.5,2.3,0
Caranguejo cozido,97,19,0,1.5,0
Siri cozido,96,18,1,2,0
Peixe empanado frito,260,15,18,14,1
Sushi (salmão, 1 un ~30 g),150,6,25,2.5,0.5
Sashimi de salmão,190,22,0,11,0
Atum fresco grelhado,184,29,0,7,0
Moqueca de peixe,120,14,4,5.5,0.8`,
'Ovos':`Ovo de galinha cozido,146,13.3,0.6,9.5,0
Ovo de galinha frito,240,15.6,1.2,18.6,0
Ovo mexido,190,12,1.5,14.5,0
Ovo de galinha cru inteiro,143,12.6,0.7,9.5,0
Clara de ovo cozida,59,13.4,0,0.1,0
Clara de ovo crua,48,10.8,0.7,0.2,0
Gema de ovo cozida,355,16,0.6,31,0
Ovo de codorna cozido,158,13,0.4,11.1,0
Omelete simples,155,10.5,1,12,0
Omelete de claras,60,11,1.2,1,0
Ovo poché,140,12.5,0.7,9.5,0`,
'Leites e iogurtes':`Leite integral,61,3.2,4.6,3.3,0
Leite semidesnatado,47,3.3,4.9,1.6,0
Leite desnatado,34,3.4,5,0.1,0
Leite sem lactose integral,61,3.1,4.6,3.3,0
Leite em pó integral,497,26,38,27,0
Leite em pó desnatado,362,36,52,0.8,0
Leite condensado,313,7.7,57,6.7,0
Creme de leite,221,2.2,3.5,22.5,0
Creme de leite light,140,3,6,11,0
Requeijão cremoso,257,9.6,2.4,23,0
Requeijão light,150,10,4,10,0
Iogurte natural integral,51,4.1,4.4,1.7,0
Iogurte natural desnatado,41,3.8,5.8,0.2,0
Iogurte grego natural,97,9,4,5,0
Iogurte grego zero gordura,57,10,4,0.2,0
Iogurte com frutas,80,3,14,1.5,0
Iogurte proteico,65,10,5,0.8,0
Kefir de leite,60,3.3,4.7,3.3,0
Coalhada,70,4,5,4,0
Leite fermentado,70,1.5,14,0.8,0
Bebida láctea sabor morango,80,2.2,14,1.8,0
Chantilly,300,1.5,12,28,0
Manteiga,726,0.4,0.1,82,0
Ghee,880,0,0,99.5,0
Cottage,98,11,3.4,4.3,0`,
'Queijos':`Queijo minas frescal,264,17.4,3.2,20.2,0
Queijo minas frescal light,180,16,3,11,0
Queijo minas padrão,320,21.2,3.1,24.6,0
Queijo mussarela,330,22.6,3,25.2,0
Queijo prato,360,22.7,2.9,29.1,0
Queijo cheddar,403,24.9,1.3,33.1,0
Queijo parmesão ralado,453,35.6,1.7,33.5,0
Queijo gorgonzola,353,21.4,2.3,28.7,0
Queijo provolone,351,26,2.1,26.6,0
Queijo coalho grelhado,311,22,2.5,23,0
Queijo ricota,140,12.6,3.8,8.1,0
Queijo cottage,98,11,3.4,4.3,0
Queijo cream cheese,342,6,4,34,0
Queijo brie,334,20.8,0.5,27.7,0
Queijo de cabra,364,21.6,0.1,29.8,0
Queijo suíço,380,27,5,28,0
Queijo muçarela de búfala,280,18,1.5,22,0
Queijo processado,300,16,8,22,0
Queijo tofu de soja,76,8.1,1.9,4.8,0`,
'Oleaginosas e sementes':`Castanha-do-pará,643,14.5,15.1,63.5,7.9
Castanha de caju torrada,570,18.5,29,46,3.3
Amêndoa,579,21.2,21.6,49.9,12.5
Amendoim torrado,606,27.2,20.1,51.5,8
Amendoim cru,544,27,19,43,8
Noz,654,15.2,13.7,65.2,6.7
Nozes pecã,691,9,13.9,72,9.6
Avelã,628,15,16.7,60.8,9.7
Pistache,560,20.2,27.2,45.3,10.6
Macadâmia,718,7.9,13.8,75.8,8.6
Pasta de amendoim integral,588,25,20,50,6
Pasta de amêndoa,614,21,19,56,10
Pasta de castanha de caju,600,18,28,49,3
Chia,486,16.5,42.1,30.7,34.4
Linhaça marrom,495,14.1,43.3,32.3,33.5
Linhaça dourada,534,18.3,28.9,42.2,27.3
Gergelim,573,17.7,23.5,49.7,11.8
Semente de girassol,584,20.8,20,51.5,8.6
Semente de abóbora,559,30.2,10.7,49,6
Semente de cânhamo,553,31.6,8.7,48.8,4
Coco seco ralado,650,6.5,24,62,16
Mix de castanhas,620,17,20,54,7
Granola de castanhas,480,12,50,25,8
Leite de coco (lata),197,2,2.8,21.3,0
Tahine (pasta de gergelim),595,17,21,53,9`,
'Óleos, gorduras e molhos':`Azeite de oliva extravirgem,884,0,0,100,0
Óleo de soja,884,0,0,100,0
Óleo de girassol,884,0,0,100,0
Óleo de coco,862,0,0,100,0
Óleo de canola,884,0,0,100,0
Óleo de abacate,884,0,0,100,0
Óleo de linhaça,884,0,0,100,0
Margarina com sal,596,0.2,0.7,66,0
Banha de porco,900,0,0,100,0
Maionese tradicional,350,1,3,38,0
Maionese light,150,0.5,10,12,0
Maionese vegana,300,0.5,4,32,0
Molho de tomate,38,1.4,7.8,0.4,1.3
Molho shoyu,60,10.5,5.6,0.1,0.8
Molho branco,115,3.2,8.5,7.7,0.2
Molho pesto,420,5,5,42,2
Molho barbecue,170,0.8,40,0.5,0.7
Ketchup,100,1.2,25,0.3,0.3
Mostarda,66,4,5.8,3.3,3.3
Molho de pimenta,12,0.9,1.8,0.2,0.5
Vinagre de maçã,21,0,0.9,0,0
Molho de iogurte,90,3,6,6,0
Guacamole,160,2,9,14.7,6.7
Azeitona verde,145,1,3.8,15.3,3.3
Azeitona preta,115,0.8,6,10.7,3.2`,
'Açúcares e doces':`Açúcar refinado,387,0,99.9,0,0
Açúcar mascavo,369,0.8,94,0.1,0
Açúcar de coco,375,1,93,0,2
Açúcar demerara,380,0.3,98,0,0
Mel,309,0.4,84,0,0.2
Melado de cana,290,0,75,0,0
Geleia de frutas,278,0.4,69,0.1,0.5
Geleia diet,100,0.3,25,0,1
Doce de leite,306,5.5,59,6.8,0
Chocolate ao leite,540,7.4,59.4,30.3,2.8
Chocolate meio amargo,500,5.5,62,28,7
Chocolate 70% cacau,579,7.8,46,42,11
Cacau em pó 100%,360,22,11,14,30
Achocolatado em pó,400,4.5,89,2,5
Brigadeiro,380,4,50,18,1
Beijinho,420,3,52,22,2
Sorvete de creme,207,3.5,23.6,11,0.6
Picolé de fruta,80,0.3,20,0.1,0.3
Gelatina pronta,62,1.5,14.3,0,0
Gelatina diet,10,1.5,0.3,0,0
Pudim de leite,171,4.5,28,4.5,0
Mousse de maracujá,210,3,30,9,0.4
Paçoca,510,16,56,26,4.5
Pé de moleque,500,12,52,28,4
Bolo simples,320,6,56,8,1
Bolo de cenoura com cobertura,350,5,52,14,1.2
Bolo integral,290,6,48,8,3
Cuca / bolo de fubá,310,5,50,9,1
Doce de banana,280,1,70,0.3,2
Goiabada,270,0.6,69,0.1,3.5
Marmelada,260,0.3,67,0,1.2
Rapadura,350,0.5,90,0.1,0
Adoçante líquido,0,0,0,0,0
Xilitol,240,0,100,0,0
Eritritol,0,0,100,0,0
Stevia pó,0,0,0,0,0
Cookie de aveia,430,6,65,16,4
Brownie,420,5,55,20,2.5`,
'Bebidas':`Água,0,0,0,0,0
Água de coco,22,0,5.3,0,0
Café sem açúcar,2,0.1,0.3,0,0
Café com leite e açúcar,45,1.5,7,1.2,0
Cappuccino instantâneo,380,12,70,6,0
Chá preto sem açúcar,1,0,0.3,0,0
Chá verde sem açúcar,1,0,0.2,0,0
Chá mate,2,0,0.4,0,0
Chá de hibisco,2,0,0.5,0,0
Suco de laranja natural,45,0.7,10.4,0.2,0.2
Suco de limão com água,8,0.1,2.4,0,0
Suco de uva integral,66,0.3,16.5,0,0
Suco de abacaxi,50,0.4,12.4,0.1,0.2
Suco de caju,45,0.6,10.8,0.1,0.2
Suco de maracujá adoçado,50,0.5,12,0.1,0.2
Suco de melancia,30,0.6,7.5,0.1,0.1
Suco verde (couve, limão, maçã),30,0.8,6.8,0.2,1
Suco de açaí,60,0.8,7,3.5,1.5
Vitamina de banana com leite,85,3.2,14,1.8,0.8
Smoothie de frutas vermelhas,60,1.6,12,0.8,2
Refrigerante cola,42,0,10.6,0,0
Refrigerante cola zero,0.4,0,0,0,0
Refrigerante guaraná,40,0,10,0,0
Isotônico,25,0,6,0,0
Energético,45,0,11,0,0
Água com gás,0,0,0,0,0
Água saborizada zero,1,0,0.2,0,0
Kombucha,18,0,4,0,0
Cerveja pilsen,43,0.4,3.6,0,0
Cerveja sem álcool,22,0.3,4.5,0,0
Vinho tinto seco,85,0.1,2.6,0,0
Vinho branco seco,82,0.1,2.6,0,0
Espumante brut,76,0.2,1.5,0,0
Caipirinha,160,0.1,12,0,0
Cachaça,231,0,0,0,0
Whisky,250,0,0,0,0
Vodka,231,0,0,0,0
Chocolate quente,95,3.4,13,3.5,0.5
Caldo de legumes,8,0.3,1.5,0.1,0.2
Caldo de carne caseiro,12,1.5,0.5,0.5,0
Caldo de galinha caseiro,15,2,0.5,0.6,0`,
'Bebidas vegetais e substitutos':`Bebida de soja natural,41,3.2,3.3,1.8,0.6
Bebida de amêndoas sem açúcar,15,0.5,0.4,1.2,0.2
Bebida de aveia,45,1,7,1.5,0.8
Bebida de arroz,47,0.3,9.4,1,0.1
Bebida de coco,20,0.2,2,1.3,0
Bebida de castanha de caju,25,0.7,2,1.5,0.2
Leite de coco caseiro,150,1.5,3,15,0.8
Iogurte de soja natural,55,3.5,5,2,0.3
Iogurte de coco,100,1,10,6,0.2
Queijo vegano de castanha,280,6,15,22,2
Manteiga vegetal,650,0.2,0.5,72,0
Carne vegetal (hambúrguer de ervilha),230,17,6,15,3
Ovo vegano (pó),370,5,60,10,4
Requeijão vegano,190,3,10,15,1`,
'Suplementos e fitness':`Whey protein concentrado,400,76,7,7,0
Whey protein isolado,370,90,1,1.5,0
Caseína,360,80,6,2,0
Proteína vegetal (ervilha),380,80,5,6,3
Albumina em pó,385,80,6,1,0
Colágeno hidrolisado,360,90,0,0,0
Creatina monohidratada,0,0,0,0,0
Maltodextrina,380,0,95,0,0
Dextrose,380,0,95,0,0
Hipercalórico,390,15,74,3,1
BCAA em pó,0,0,0,0,0
Pasta de amendoim proteica,600,35,15,45,6
Barra de proteína,360,30,35,12,6
Barra de proteína zero açúcar,330,35,20,12,10
Pré-treino em pó,10,0,2,0,0
Ômega 3 (cápsula de óleo de peixe),900,0,0,100,0
Spirulina em pó,290,57,24,8,4
Farelo de trigo,216,15.6,64.5,4.3,42.8
Psyllium,200,2,80,0,70
Shake pronto proteico,60,10,3,1,0.5
Gel de carboidrato,260,0,65,0,0
Glutamina,0,0,0,0,0
Pó de beterraba,300,12,66,1,15
Matcha,324,30,39,5,38
Cacau nibs,570,14,34,49,13`,
'Preparações e pratos prontos':`Arroz com feijão,100,3.6,18,1,4.5
Baião de dois,160,7,24,4.5,4
Arroz com brócolis,115,3,20,2.5,2
Risoto de frango,150,8,20,4,1
Risoto de cogumelos,145,4,22,4.5,1
Strogonoff de frango,140,13,5,7.5,0.5
Frango com legumes,115,15,6,3.5,2
Bife acebolado,185,25,3,8,0.5
Omelete de legumes,130,9,3,9,1
Escondidinho de carne,150,9,15,6,1.5
Escondidinho de frango,140,10,14,5,1.2
Torta de frango,220,9,24,10,1
Panqueca de frango,180,10,20,6,1
Lasanha de frango,165,10,16,6,1
Quiche de legumes,210,7,15,14,1
Salpicão de frango,180,10,10,11,1
Salada de atum,120,12,4,6,1
Salada Caesar com frango,160,12,7,10,1.5
Sopa de legumes,45,2,8,0.6,2
Sopa de feijão,70,4,11,1.2,3.5
Caldo verde,65,2.5,7,3,2
Canja de galinha,60,5,8,1,0.5
Purê de abóbora,60,1,12,1,1.5
Feijão tropeiro,190,9,18,9,5
Farofa pronta,420,2,70,15,6
Farofa de ovos,250,6,30,11,2.5
Vinagrete,40,0.8,5,2,1
Moqueca de camarão,130,12,5,7,0.8
Yakisoba,130,5,18,4,1.5
Pizza de mussarela (fatia),270,11,33,10,2
Hambúrguer completo (lanchonete),250,13,22,12,1.5
Cachorro-quente,250,9,22,14,1
Coxinha frita,270,8,30,13,1
Pastel de queijo frito,330,8,32,19,1.5
Esfiha de carne,240,9,30,9,1.5
Tapioca com queijo,205,6,30,6,0.5
Crepioca,190,11,18,8,0.5
Cuscuz com ovo,170,7,24,5,2
Overnight oats,130,5,20,3.5,3
Panqueca de banana e aveia,170,6,25,5,3
Pão com ovo,230,10,28,8,2
Sanduíche natural de frango,190,12,22,6,2
Acarajé,310,10,26,19,5`,
'Lanches e industrializados':`Batata chips,536,6.6,52,34,4.8
Salgadinho de milho,520,6,58,29,2
Pipoca de micro-ondas,430,9,52,21,9
Amendoim japonês,490,16,45,28,5
Biscoito wafer,500,5,67,24,1.5
Bolacha de água e sal,430,10,70,12,2.5
Barra de cereal com frutas,380,4,72,8,5
Bolinho de pacote,400,5,55,18,1
Achocolatado pronto,70,2.5,12,1.5,0
Cereal açucarado,380,5,86,1.5,2
Salgado assado de forno,270,8,32,12,1.5
Sorvete de massa,215,3.5,25,11,0
Pão doce,320,7,55,8,1.8
Panetone,370,8,56,12,3
Macarrão instantâneo,450,9,63,18,2
Sopa instantânea,380,10,60,10,3
Empanado de peixe,240,12,20,12,1
Pizza congelada,260,10,32,10,2
Lasanha congelada,170,8,18,7,1
Hambúrguer congelado,260,17,5,19,0.5
Biscoito integral,420,9,66,13,7
Chocolate branco,540,6,59,32,0`,
'Temperos e condimentos':`Sal,0,0,0,0,0
Orégano seco,306,11,64,10,43
Colorau,282,14,54,13,35
Cúrcuma em pó,312,9.7,67,3.3,22.7
Canela em pó,247,4,81,1.2,53
Pimenta-do-reino,251,10,64,3.3,25
Cominho,375,18,44,22,10
Páprica doce,282,14,54,13,35
Gengibre em pó,335,9,72,4,14
Noz-moscada,525,5.8,49,36,21
Louro,313,8,75,8,26
Alecrim seco,331,4.9,64,15,43
Tomilho seco,276,9,64,7,37
Cravo-da-índia,274,6,66,13,34
Mostarda em pó,508,26,28,36,12
Fermento biológico,105,8.4,13,1.9,7.7
Fermento químico em pó,53,0,28,0,0
Levedura nutricional,350,50,36,5,20
Missô,199,12,26,6,5.4
Vinagre balsâmico,88,0.5,17,0,0
Lemon pepper,230,8,52,3,20
Chimichurri,90,1,5,8,1.5`
};
const FOOD_BASE=(()=>{const out=[],seen=new Set();let n=0;for(const cat of FOOD_CATEGORIES){for(const line of (FOOD_RAW[cat]||'').split('\n')){const p=line.split(',');if(p.length<6)continue;if(seen.has(p.slice(0,-5).join(',').trim().toLowerCase()))continue;seen.add(p.slice(0,-5).join(',').trim().toLowerCase());const fiber=Number(p.pop()),fat=Number(p.pop()),carbs=Number(p.pop()),protein=Number(p.pop()),kcal=Number(p.pop());out.push({id:'b'+String(++n).padStart(3,'0'),name:p.join(',').trim(),category:cat,kcal,protein,carbs,fat,fiber,source:FOOD_SOURCE,unit:'100 g',base:true})}}return out})();
