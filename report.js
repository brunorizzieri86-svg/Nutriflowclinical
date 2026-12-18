'use strict';
async function makePDF(d){
 const {PDFDocument,StandardFonts,rgb,PDFName,decodePDFRawStream}=PDFLib,pdf=await PDFDocument.create();
 const [normal,bold,serif]=await Promise.all([StandardFonts.Helvetica,StandardFonts.HelveticaBold,StandardFonts.TimesRomanBold].map(n=>pdf.embedFont(n)));
 const color=h=>rgb(...h.match(/../g).map(v=>parseInt(v,16)/255));
 const ink=color('102e4d'),navy=color('0a284b'),blue=color('145cd0'),teal=color('087f7b'),slate=color('47607a'),light=color('f1f6fc'),rule=color('d9e5ef'),white=rgb(1,1,1),black=rgb(0,0,0);
 const W=595.28,H=841.89,L=38,R=W-L,A=R-L,p=d.profile,clean=v=>String(v??'').normalize('NFC').replace(/−/g,'-').replace(/→/g,' a ').replace(/[^\x20-\x7e\xa0-\xff\u20ac\u2013\u2014\u2018-\u201d\u2022]/g,' ');
 let page,y,logo,signature,mark,product;
 // Read the approved monochrome lockup from the original identity sheet.
 try{
  const src=await PDFDocument.create(),img=await src.embedPng(await (await fetch('nutriflow.png')).arrayBuffer());
  await img.embed();
  const pixels=decodePDFRawStream(src.context.lookup(img.ref)).decode(),w=824,h=216,gray=new Uint8Array(w*h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)gray[j*w+i]=pixels[((710+j)*img.width+621+i)*3];
  product=pdf.context.register(pdf.context.flateStream(gray,{Type:'XObject',Subtype:'Image',BitsPerComponent:8,ColorSpace:PDFName.of('DeviceGray'),Width:w,Height:h}));
 }catch{product=null}
 if(safeImage(p.logo))try{logo=await pdf.embedPng(p.logo)}catch{}
 if(safeImage(p.signature))try{signature=await pdf.embedPng(p.signature)}catch{}
 try{
  mark=await pdf.embedPng(await (await fetch('bruno-rizzieri.png')).arrayBuffer());await mark.embed();
  const raw=pdf.context.lookup(mark.ref),bytes=decodePDFRawStream(raw).decode(),gray=new Uint8Array(bytes.length/3);
  for(let i=0;i<gray.length;i++)gray[i]=Math.max(0,Math.min(255,2*(bytes[3*i]*.3+bytes[3*i+1]*.6+bytes[3*i+2]*.1)-245));
  pdf.context.assign(mark.ref,pdf.context.flateStream(gray,{Type:'XObject',Subtype:'Image',BitsPerComponent:8,ColorSpace:PDFName.of('DeviceGray'),Width:mark.width,Height:mark.height}))
 }catch{mark=null}
 function width(s,size,f){return f.widthOfTextAtSize(clean(s),size)}
 function text(s,x,t,size=10,f=normal,c=ink,align='left',max=Infinity){
  const v=clean(s);if(!v)return;size=Math.min(size,size*max/Math.max(width(v,size,f),1));
  const left=x-width(v,size,f)*(align==='right'?1:align==='center'?.5:0);
  page.drawText(v,{x:left,y:H-t,size,font:f,color:c})
 }
 function line(x,t,x2,t2,c=rule,w=.65){page.drawLine({start:{x,y:H-t},end:{x:x2,y:H-t2},color:c,thickness:w})}
 function box(x,t,w,h,c){page.drawRectangle({x,y:H-t-h,width:w,height:h,color:c})}
 function dot(x,t,r,c){page.drawCircle({x,y:H-t,size:r,color:c})}
 function wrap(s,w,size,f=normal){
  const lines=[];for(const part of String(s||'').split('\n')){let l='';for(const word of part.trim().split(/\s+/)){if(!word)continue;const next=l?l+' '+word:word;
   if(width(next,size,f)<=w){l=next;continue}if(l)lines.push(l);l='';for(const ch of word){if(width(l+ch,size,f)>w){lines.push(l);l=''}l+=ch}
  }lines.push(l)}return lines
 }
 const footer=wrap(p.footer,A,10,bold),address=wrap(p.address,A,9),contacts=wrap([p.phone,p.email].filter(Boolean).join('    /    '),A,9.5,bold);
 const bottom=H-61-footer.length*12-address.length*11-contacts.length*11;
 function start(title,sub=''){
  page=pdf.addPage([W,H]);box(0,0,W,5,navy);box(0,0,W*.27,5,teal);
  let x=L;if(logo){const sc=Math.min(81/logo.width,48/logo.height);page.drawImage(logo,{x,y:H-69,width:logo.width*sc,height:logo.height*sc});x+=logo.width*sc+14}
  if(p.clinic)text(p.clinic.toUpperCase(),x,29,8.7,bold,teal,'left',R-x-137);
  text(p.name||'Identificação profissional pendente',x,49,18,bold,navy,'left',R-x-137);
  text('Nutricionista    /    '+docCRN(p),x,65,10,bold,slate,'left',R-x-137);
  text('EMISSÃO',R,32,8,bold,slate,'right');text(D(d.date),R,49,12,bold,navy,'right');
  if(d.demo)text('SIMULAÇÃO · DADOS FICTÍCIOS',R,65,7.3,bold,color('aa213b'),'right');
  line(L,80,R,80);text(title,L,113,26,serif,navy,'left',A);y=128;
  if(d.patientName||sub){box(L,y,A,31,light);box(L,y,3,31,teal);
   text(d.patientName||sub,L+12,y+20,11,bold,ink,'left',A*.55);
   text(d.patientName?(sub||(d.patientBirth?'Nascimento · '+D(d.patientBirth):'')):'',R-12,y+20,9,bold,slate,'right',A*.39);y+=48}
 }
 function ensure(h){if(y+h>bottom)start(d.title,'Continuação')}
 function heading(s){ensure(57);box(L,y+1,3,14,teal);text(s,L+10,y+13,13,bold,ink,'left',A-12);y+=26}
 function para(s,size=10.5,c=ink){for(const l of wrap(s,A,size)){ensure(size+6);text(l,L,y+size,size,normal,c);y+=size+5}y+=9}
 function plot(list,m,x,t,w,h,c){
  const [prev,last]=Metrics.pair(list),points=Metrics.points(list,m,w-42,h-90);
  box(x,t,w,h,light);text((m[0]==='biaLean'?'Massa livre de gordura · BIA':m[0]==='foldLean'?'Massa livre de gordura · dobras':m[1])+' ('+m[2]+')',x+12,t+17,9.2,bold,ink,'left',w*.65);
  text(Metrics.delta(prev,last,m),x+w-12,t+17,9,bold,color(Metrics.trend(prev,last,m,d.goals).color.slice(1)),'right',w*.25);
  const px=x+21,py=t+51;
  const status=i=>Metrics.trend(list[i-1],list[i],m,d.goals),tint=i=>color(status(i).color.slice(1)),goal=Metrics.target(m,d.goals);
  text(status(list.length-1).label+(goal?'   ·   '+goal:''),x+12,t+30,8,bold,tint(list.length-1),'left',w-24);
  for(const v of [0,.5,1])line(px,py+v*(h-90),x+w-21,py+v*(h-90),rule,.65);
  for(const [i,v]of points.entries()){
   if(!v)continue;
   if(v.link){const a=points[i-1];let ox=a.x,oy=a.y;for(let j=1;j<=18;j++){const z=j/18,nx=a.x+(v.x-a.x)*z,ny=a.y+(v.y-a.y)*z*z*(3-2*z);line(px+ox,py+oy,px+nx,py+ny,tint(i),1.9);ox=nx;oy=ny}}
  }
  for(const [i,v]of points.entries()){if(!v)continue;const a=px+v.x,b=py+v.y;
   dot(a,b,i===points.length-1?5:3.6,white);dot(a,b,i===points.length-1?3.7:2.3,tint(i));
   if(points.length<=7&&(!i||!points[i-1]||v.x-points[i-1].x>29))text(Metrics.fmt(list[i],m),a,b-7,7.3,bold,ink,'center')
  }
  text(D(list[0].date),x+12,t+h-10,8,normal,slate);text(D(last.date),x+w-12,t+h-10,8,normal,slate,'right')
 }
 function overview(list){
  const [prev,last]=Metrics.pair(list),first=list[0];
  start('Evolução corporal',D(first.date)+'   –   '+D(last.date));
  const cards=['weight','bmi','waist','fatBia','fatFold','hip','height'].map(k=>Metrics.all.find(m=>m[0]===k)).filter(m=>Metrics.value(last,m[0])!==null).slice(0,4);
  box(L,y,A,76,navy);
  cards.forEach((m,i)=>{const w=A/cards.length,x=L+w*i;if(i)line(x,y+14,x,y+62,color('325476'));
   text(m[0]==='fatBia'?'Gordura · BIA':m[0]==='fatFold'?'Gordura · dobras':m[1],x+12,y+17,9,bold,color('b6d4f6'));
   const value=Metrics.fmt(last,m);text(value,x+12,y+43,21,bold,white);text(m[2],x+16+width(value,21,bold),y+43,9,normal,white);
   text(prev?Metrics.delta(prev,last,m):'Primeira consulta',x+12,y+62,9,bold,color(Metrics.trend(prev,last,m,d.goals).color==='#C12339'?'ffb4ba':Metrics.trend(prev,last,m,d.goals).color==='#057552'?'77e5d4':'c3dcff'))
  });
  y+=94;
  if(prev)para('Variações em relação a '+D(prev.date)+'.  BIA = bioimpedância.  p.p. = pontos percentuais.',9,slate);
  const series=Metrics.top(list);
  if(series.length){heading('Curvas de evolução');for(let i=0;i<series.length;i+=2){ensure(147);series.slice(i,i+2).forEach((m,j)=>plot(list,m,L+j*(A+12)/2,y,(A-12)/2,132,j?teal:blue));y+=144}}
  const current=Metrics.makeGroups([prev,last]);
  if(!series.length)para('As curvas aparecem quando há pelo menos duas medidas registradas para o mesmo indicador.');
  if(current.length){
   heading('Leitura da última avaliação');
   const notes=[];
   if(prev){for(const key of ['weight','waist','fatBia','fatFold']){
    const m=Metrics.all.find(r=>r[0]===key),change=Metrics.delta(prev,last,m);
    if(change==='—'||change==='N/C')continue;
    notes.push(m[1]+'   ·   '+Metrics.fmt(prev,m)+' '+m[2]+' para '+Metrics.fmt(last,m)+' '+m[2]+'   ('+change+')')
   }}
   if(notes.length)para(notes.join('\n'),10);
   else para('Medidas registradas em '+D(last.date)+'. Consulte os detalhes na página seguinte.');
   para('Verde indica aproximação da meta atual ou meta atingida. Vermelho indica afastamento. Azul é neutro. Lacunas indicam dados ausentes ou não comparáveis. A interpretação cabe à nutricionista.',9,slate)
  }
 }
 function history(list){
  const end=list.at(-1),groups=Metrics.makeGroups(list);
  for(let offset=0;offset<list.length;offset+=6){
   const batch=list.slice(offset,offset+6),last=batch.at(-1),prev=list[offset+batch.length-2];
   const available=groups.map(([name,ms])=>[name,ms.filter(m=>batch.some(e=>Metrics.value(e,m[0])!==null))]).filter(g=>g[1].length);
   const w=(A-154-60)/batch.length;
   function header(){
    start('Histórico de medidas',D(batch[0].date)+'   –   '+D(last.date));
    box(L,y,A,24,navy);text('Indicador',L+8,y+16,9,bold,white);
    batch.forEach((e,i)=>text(D(e.date).slice(0,6)+e.date.slice(2,4),L+154+w*(i+.5),y+16,8.2,bold,white,'center'));
    text('Variação',R-30,y+16,8.5,bold,white,'center');y+=24
   }
   header();
   for(const [name,ms] of available){
    const rowH=13.6;if(y+23+ms.length*rowH>bottom-37)header();
    box(L,y,A,19,color('deeff1'));text(name.toUpperCase(),L+8,y+13,8.4,bold,teal);y+=19;
    ms.forEach((m,j)=>{
     if(j%2===1)box(L,y,A,rowH,light);
     text(m[1]+' ('+m[2]+')',L+8,y+10,8.4,normal,ink,'left',142);
     batch.forEach((e,i)=>text(Metrics.fmt(e,m),L+154+w*(i+.5),y+10,8.5,i===batch.length-1?bold:normal,ink,'center'));
     text(Metrics.delta(prev,last,m,false),R-30,y+10,8.6,bold,color(Metrics.trend(prev,last,m,d.goals).color.slice(1)),'center');y+=rowH
    })
   }
   y+=10;para('Variação entre as duas últimas avaliações até '+D(last.date)+', na unidade da linha. Percentuais variam em pontos percentuais. Traço indica ausência de medida. N/C indica método ou aparelho não comparável.',8.4,slate);
  }
 }
 function regularTable(tab){
  const cols=tab.headers.length,w=A/cols;
  function lines(r,f){return r.map(v=>wrap(v,w-12,9,f))}
  function row(cells,head,alt){
   const h=Math.max(...cells.map(l=>l.length))*12+10;box(L,y,A,h,head?navy:alt?light:white);
   cells.forEach((ls,i)=>ls.forEach((l,j)=>text(l,L+w*i+6,y+13+j*12,9,head?bold:normal,head?white:ink)));
   y+=h;line(L,y,R,y)
  }
  const headers=lines(tab.headers,bold),hh=Math.max(...headers.map(x=>x.length))*12+10;
  ensure(hh+24);row(headers,true);
  tab.rows.forEach((r,i)=>{const ls=lines(r,normal);let n=Math.max(...ls.map(l=>l.length)),j=0;
   while(n>0){if(y+22>bottom||(j===0&&y+n*12+10>bottom&&n*12+10<bottom-185-hh)){start(d.title,'Continuação');row(headers,true)}
    const take=Math.min(n,Math.max(1,Math.floor((bottom-y-10)/12)));row(ls.map(l=>l.slice(j,j+take)),false,i%2);n-=take;j+=take}
  });y+=15
 }
 if(d.assessments?.length){
  const list=d.assessments.length===1&&d.previous?[d.previous,...d.assessments]:d.assessments;
  overview(list);history(list);
  start('Detalhes da avaliação','Avaliação de '+D(list.at(-1).date));
  const last=list.at(-1),prev=list.at(-2);
  heading('Composição corporal por método');
  const metrics=['fatBia','biaFat','biaLean','fatFold','foldFat','foldLean'].map(k=>Metrics.all.find(x=>x[0]===k)).filter(m=>Metrics.value(last,m[0])!==null);
  if(metrics.length){
   regularTable({headers:['Método','Indicador','Anterior','Atual','Variação'],rows:metrics.map((m,i)=>[m[0]==='fatBia'||m[0].startsWith('bia')?'Bioimpedância':'Dobras',m[0].startsWith('fat')?'Gordura (%)':m[1]+' (kg)',Metrics.fmt(prev,m),Metrics.fmt(last,m),Metrics.delta(prev,last,m)])});
   para('Massa gorda estimada = peso × percentual de gordura / 100. Massa livre de gordura = peso menos massa gorda. O relatório mantém os resultados de cada método separados.',9,slate)
  }else para('Nenhum percentual de gordura informado nesta avaliação.');
  const sections=d.sections.filter(s=>!s.heading.startsWith('Avaliação de ')),records=d.sections.filter(s=>s.heading.startsWith('Avaliação de '));
  sections.forEach(s=>{heading(s.heading);para(s.text,11)});
  let lastInfo='';for(const s of records.reverse()){if(lastInfo===s.text)continue;heading(s.heading);para(s.text);lastInfo=s.text}
 }else{
  start(d.title);
  for(const s of d.sections){heading(s.heading);if(s.text)para(s.text);if(s.table)regularTable(s.table)}
 }
 ensure(signature?107:57);y+=10;
 if(signature){const sc=Math.min(155/signature.width,40/signature.height);page.drawImage(signature,{x:L,y:H-y-40,width:signature.width*sc,height:signature.height*sc});y+=45}
 line(L,y,L+210,y,teal,1);y+=16;text(p.name||'Identificação profissional pendente',L,y,11,bold,navy,'left',A);text('Nutricionista    /    '+docCRN(p),L,y+14,9,bold,teal);
 if(signature)text('Assinatura visual sem certificação digital.',R,y+14,8,normal,slate,'right');
 const pages=pdf.getPages();
 pages.forEach((pg,i)=>{
  page=pg;line(L,bottom+4,R,bottom+4,rule);line(L,bottom+4,L+54,bottom+4,teal,2);
  let t=bottom+19;for(const l of footer){text(l,L,t,10,bold,navy);t+=12}for(const l of contacts){text(l,L,t,9.5,bold,teal);t+=11}for(const l of address){text(l,L,t,9,normal,slate);t+=11}
  line(L,H-31,R,H-31);
  if(mark){const {pushGraphicsState,popGraphicsState,rectangle,clip,endPath}=PDFLib;
   page.pushOperators(pushGraphicsState(),rectangle(L,11.5,13,11.5),clip(),endPath());
   page.drawImage(mark,{x:L-22.3,y:-5.9,width:56,height:37.33});page.pushOperators(popGraphicsState())}
  text('Desenvolvido por BRUNO RIZZIERI',L+(mark?17:0),H-14,6.4,normal,black);
  if(product){
   const {pushGraphicsState,popGraphicsState,concatTransformationMatrix,drawObject}=PDFLib;
   const key=page.node.newXObject('NutriFlow',product);
   page.pushOperators(pushGraphicsState(),concatTransformationMatrix(49,0,0,12.84,W/2-24.5,10),drawObject(key),popGraphicsState())
  }
  text('Página '+(i+1)+' de '+pages.length,R,H-14,8,bold,slate,'right')
 });
 pdf.setTitle(d.title);pdf.setAuthor(p.name||'NutriFlow Clinical');return pdf.save()
}
