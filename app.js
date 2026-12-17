'use strict';
const $=q=>document.querySelector(q);
const $$=q=>Array.from(document.querySelectorAll(q));
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const format=x=>x.toLocaleString('ru-RU',{maximumFractionDigits:3});
const palette=[
 ['9016','Транспортный белый','#fafbfc'],['1015','Светлая слоновая кость','#eadac2'],
 ['7035','Светло-серый','#cdd0cf'],['7005','Мышино-серый','#757875'],
 ['6019','Пастельно-зелёный','#bed5bb'],['5015','Небесно-синий','#3384b8'],
 ['5010','Горечавково-синий','#064886'],['9005','Глубокий чёрный','#17191d']
];
const paths={
 right:'M3 12h18m-7-7 7 7-7 7',play:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M10 8l6 4-6 4Z',
 pause:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 8v8m6-8v8',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',menu:'M2 5h20M2 12h20M2 19h20',
 rotate:'M9 18C-2 17 0 7 14 7m-3-3 3 3-3 3m5-3c11 2 7 11-5 11m3-3-3 3 3 3',
 zoom:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6M7 10h6m-3-3v6',
 minus:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6M7 10h6',
 reset:'M4 10a8 8 0 1 1 2 8 M4 4v6h6',
 eye:'M1 12Q12 -3 23 12Q12 27 1 12ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 folder:'M2 6V4h8l2 3h10v13H2ZM2 10h20',camera:'M2 7h5l2-3h6l2 3h5v13H2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 close:'M4 4l16 16M20 4 4 20',sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2'
};
function icon(name){
  return '<i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg></i>';
}
for(const [id,name] of Object.entries({brand:null,project:'folder',full:'full',burger:'menu',close:'close'}))if(name)$('#'+id).innerHTML=icon(name);
for(const el of $$('[data-icon]'))el.outerHTML=icon(el.dataset.icon);
function tools(list){
  return list.map(([name,title])=>'<button class="icon" title="'+title+'" aria-label="'+title+'" data-tool="'+name+'">'+icon(name)+'</button>').join('');
}
const basicTools=[['zoom','Приблизить'],['minus','Отдалить'],['reset','Сбросить ракурс']];
$('#tools').innerHTML=tools([['rotate','Автовращение'],...basicTools]);
$('#viewTools').innerHTML=tools(basicTools);
const poses={
  home:{yaw:-.69,pitch:.407,zoom:1},config:{yaw:-.49,pitch:.32,zoom:1},
  tunnel:{yaw:.45,pitch:.08,zoom:1,travel:0},metro:{yaw:.62,pitch:-.12,zoom:1},facade:{yaw:.63,pitch:-.12,zoom:1}
};
const finish=(i,matte=false)=>({color:palette[i][2],matte});
function newSite(type){
  return {type,zone:0,scope:'zone',vertical:false,layout:[false,type==='facade',false],brightness:79,paint:{},zones:[finish(0),finish(6),finish(3,true)]};
}
function initial(){
  const sites={tunnel:newSite('tunnel'),metro:newSite('metro'),facade:newSite('facade')};
  return {page:'home',panel:{length:3100,width:1200,face:1,mm:8,core:'ХЦП',back:.35,...finish(0),gap:70,engineer:false,real:false,visible:Array(7).fill(true)},
    sites,site:sites.tunnel,views:structuredClone(poses)};
}
let state=initial(),tab=2,auto=false,selected=null,renderPending=false,last=0;
const model=$('#model');
const viewer=makeViewer(model,dirty);
const production=startProduction();
const poseKey=()=>state.page==='site'?state.site.type:state.page;
const pose=()=>state.views[poseKey()];
const isTunnel=()=>state.page==='site'&&state.site.type==='tunnel';
function dirty(){
  if(!renderPending){renderPending=true;requestAnimationFrame(frame)}
}
function frame(t){
  renderPending=false;
  if(state.page==='process')return;
  if(auto){
    const dt=Math.min(.09,(t-last)/1000);
    if(isTunnel())pose().travel=(pose().travel+dt*5.2)%58;
    else pose().yaw+=dt*(state.page==='site'?.19:.25);
    dirty();
  }
  last=t;
  viewer.draw(state,selected,auto||pointers.size>0);
}
function setAuto(value){
  if(value&&state.page==='site'&&!isTunnel()&&(pose().preset==='face'||pose().preset==='entry')){
    state.views[poseKey()]={...poses[poseKey()]};controls();
  }
  auto=value;
  $('#spin').style.color=auto?'var(--amber)':'';
  $('[data-tool=rotate]').style.color=auto?'var(--amber)':'';
  $('#tour').innerHTML=icon(auto?'pause':'play')+(auto?'Остановить':isTunnel()?'Проехать по тоннелю':'Облететь здание');
  $('#tour').setAttribute('aria-label',$('#tour').textContent);
  dirty();
}
new ResizeObserver(dirty).observe($('#view'));
let timer;
function notify(msg){
  $('#notice').textContent=msg;clearTimeout(timer);
  timer=setTimeout(()=>$('#notice').textContent='',3500);
}
function fillRange(input){
  input.style.setProperty('--amount',100*(input.value-input.min)/(input.max-input.min)+'%');
}
function spec(){
  const p=state.panel;
  $('#specs').innerHTML=[[p.length+' × '+p.width+' мм','Размер панели'],['Стеклоэмаль','Поверхность'],[p.core+' '+p.mm+' мм','Сердечник']].map(([v,k])=>'<div><strong>'+v+'</strong><span>'+k+'</span></div>').join('');
}
function go(page){
  if(!['home','config','site','process'].includes(page))page='home';
  $('#nav').classList.remove('open');
  $('#modal').close();
  $('#notice').textContent='';
  $('#machine').pause();
  selected=null;
  state.page=page;
  document.body.className=page;
  history.replaceState(null,'','#'+page);
  $('#controls').classList.remove('folded');
  $('#settings .options')?.scrollTo(0,0);
  $('#process').hidden=page!=='process';
  for(const btn of $$('nav button'))btn.classList.toggle('active',btn.dataset.page===page);
  setAuto(false);
  if(page==='home')spec();
  else if(page==='process')production();
  else controls();
  dirty();
}
function segments(key,values,current,labels,cls='seg'){
  return '<div class="'+cls+'">'+values.map((v,i)=>'<button data-key="'+key+'" data-value="'+v+'" aria-pressed="'+(v===current)+'" class="'+(v===current?'active':'')+'">'+(labels?labels[i]:v)+'</button>').join('')+'</div>';
}
const paletteEntry=c=>palette.find(x=>x[2]===c);
function colors(value){
  const [code,name]=paletteEntry(value.color);
  return '<div class="between"><b>Цвет эмали</b><span class="colorName">'+code+' · '+name+'</span></div><div class="swatches">'+palette.map(([id,label,color])=>{
    const checked=color===value.color;
    return '<button title="'+id+' · '+label+'" aria-label="'+id+' '+label+'" aria-pressed="'+checked+'" class="'+(checked?'active':'')+'" style="--color:'+color+'" data-key="color" data-value="'+color+'"></button>';
  }).join('')+'</div>'+segments('matte',[false,true],value.matte,['Глянцевая','Матовая']);
}
const field=(s,i)=>'<div class="field '+(i===tab?'current':'')+'">'+s+'</div>';
function controls(){
  const {panel:p,site:s}=state;
  $('#gap').value=p.gap;fillRange($('#gap'));
  const root=$('#settings');
  const top=root.querySelector('.options')?.scrollTop||0;
  if(state.page==='config'){
    root.innerHTML='<h2>Параметры</h2>'+segments('tab',[0,1,2],tab,['Размеры','Материалы','Эмаль'],'tabs')+
      field('<div class="between"><b>Размер, мм</b><div class="row"><input aria-label="Длина, мм" type="number" id="length" min="1200" max="3100" value="'+p.length+'"> × <input aria-label="Ширина, мм" type="number" id="width" min="600" max="1200" value="'+p.width+'"></div></div><small>1200–3100 × 600–1200 мм</small>',0)+
      field('<b>Лицевая сталь, мм</b>'+segments('face',[.5,1,1.5],p.face,['0,5','1,0','1,5']),1)+
      field('<b>Сердечник</b>'+segments('core',['ХЦП','СМЛ'],p.core)+segments('mm',[6,8,10],p.mm,['6 мм','8 мм','10 мм']),1)+
      field('<b>Тыльный лист, мм</b>'+segments('back',[.35,.5,.7],p.back,['0,35','0,5','0,7']),1)+
      field(colors(p),2)+'<button class="primary" data-page="site">На объекте '+icon('right')+'</button>';
  }else if(state.page==='site'){
    const tunnel=s.type==='tunnel';
    $('#locations').innerHTML=segments('type',['tunnel','metro','facade'],s.type,['Тоннель','Метро','Комплекс']);
    $('#angles').innerHTML=segments('camera',['general','entry','face'],pose().preset||'general',tunnel?['Общий','Проезд','Стена']:['Общий','Вход','Облицовка']);
    $('#locations').className='';
    $('#locations').firstChild.style.backgroundColor='#141519e0';
    const zones=s.type==='facade'?['Галерея','Зрительный зал','Цоколь']:['Основное поле',tunnel?'Акцентная полоса':'Портал и полоса','Цоколь'];
    const zoneButtons=zones.map((name,i)=>'<button class="zone '+(s.zone===i?'active':'')+'" data-key="zone" data-value="'+i+'"><i style="--color:'+s.zones[i].color+'"></i>'+name+'</button>').join('');
    const value=s.scope!=='zone'&&selected&&s.paint[selected.id]||s.zones[selected?.zone??s.zone];
    root.innerHTML='<h2>'+({tunnel:'Тоннель',metro:'Вестибюль метро',facade:'Общественный комплекс'})[s.type]+'</h2>'+segments('scope',['zone','row','one'],s.scope,['Зона','Ряд','Панель'])+
      field(s.scope==='zone'?zoneButtons:'<b>'+(selected?zones[selected.zone]:'Выберите '+(s.scope==='row'?'ряд':'панель')+' на модели')+'</b><small>Коснитесь облицовки, затем выберите отделку.</small>')+
      field(colors(value))+
      field('<div class="between"><label for="light">Освещение</label>'+icon('sun')+'</div><input id="light" type="range" min="5" max="100" value="'+s.brightness+'">'+'<small>Ориентация · '+zones[s.zone].toLowerCase()+'</small>'+segments('vertical',[false,true],s.layout[s.zone],['Горизонтально','Вертикально']))+
      '<button class="primary" data-tool="save">'+icon('camera')+'Сохранить вид</button>';
    fillRange($('#light'));
    $('#pick').textContent=selected?[format(Math.round(selected.w*1000)),format(Math.round(selected.h*1000))].join(' × ')+' мм'+(selected.cut?' · добор':''):'';
  }
  if(state.page==='site'||state.page==='config'){
    const options=document.createElement('div');
    options.className='options';
    while(root.children.length>1)options.append(root.firstElementChild);
    root.prepend(options);options.scrollTop=top;
  }
  dirty();
}
const zoneOf=id=>id.startsWith('base')?2:/^(accent|band|hall|portal|return)/.test(id)?1:0;
function applyFinish(key,value){
  const s=state.site;
  if(state.page==='config'){
    state.panel[key]=value;
    for(const site of Object.values(state.sites)){
      site.zones[0][key]=value;
      for(const [id,item] of Object.entries(site.paint))if(zoneOf(id)===0)item[key]=value;
    }
  }else if(s.scope==='zone'){
    s.zones[s.zone][key]=value;
    for(const id of Object.keys(s.paint)){
      const zone=zoneOf(id);
      if(zone===s.zone)delete s.paint[id];
    }
  }else if(selected){
    const {id,zone}=selected;
    const change=(k,z=zone)=>s.paint[k]={...(s.paint[k]||s.zones[z]),[key]:value};
    if(s.scope==='one')change(id);
    else {
      for(const obj of viewer.tiles){
        const t=obj.userData;
        const matching=t.key===selected.key&&t.id.split('_')[3]===id.split('_')[3];
        if(matching)change(t.id,t.zone);
      }
    }
  }else notify('Сначала выберите участок облицовки на модели');
}
function choice(key,v){
  const p=state.panel,s=state.site;
  if(key==='camera'){
    reset();
    pose().preset=v;
    if(v!=='general'){
      const entry=v==='entry';
      if(isTunnel())Object.assign(pose(),entry?{yaw:0,pitch:.055,travel:4}:{yaw:1.28,pitch:.092,zoom:1.27});
      else Object.assign(pose(),{yaw:entry?.19:.54,zoom:entry?(s.type==='metro'?1.87:2.55):2.35});
    }
  }else if(key==='tab')tab=+v;
  else if(key==='type'){state.site=state.sites[v];selected=null;setAuto(false)}
  else if(key==='zone'){s.zone=+v;selected=null}
  else if(key==='scope'){s.scope=v;selected=null}
  else if(key==='vertical'){
    if(s.layout[s.zone]!==(v==='true')){
      const changes=Object.keys(s.paint).filter(id=>zoneOf(id)===s.zone);
      if(changes.length)notify('Перестроена сетка выбранной зоны. Сохранён цвет зоны.');
      for(const id of changes)delete s.paint[id];
      s.layout[s.zone]=v==='true';selected=null;
    }
  }
  else if(key==='color'||key==='matte')applyFinish(key,key==='matte'?v==='true':v);
  else if(['face','mm','back'].includes(key))p[key]=+v;
  else if(key==='core')p.core=v;
  controls();
}
$('#settings').addEventListener('change',e=>{
  const field=e.target;
  if(!['length','width'].includes(field.id))return;
  const p=state.panel;
  const v=clamp(Math.round(field.valueAsNumber||p[field.id]),+field.min,+field.max);
  if(p[field.id]!==v){
    p[field.id]=v;
    if(Object.values(state.sites).some(site=>Object.keys(site.paint).length))notify('Сетка изменилась. Сохранены цвета зон.');
    for(const site of Object.values(state.sites))site.paint={};
  }
  field.value=v;dirty();
});
$('#settings').onkeydown=e=>{if(e.key==='Enter'&&e.target.type==='number')e.target.blur()};
document.addEventListener('input',e=>{
  const el=e.target;
  if(el.type!=='range')return;
  fillRange(el);
  if(el.id==='light')state.site.brightness=+el.value;
  if(el.id==='gap')state.panel.gap=+el.value;
  dirty();
});
function reset(){
  setAuto(false);state.views[poseKey()]={...poses[poseKey()]};
  if(state.page==='site')controls();dirty()
}
function zoom(f){
  const view=pose();
  if(state.page==='site'&&view.zoom*f<1.12&&view.preset&&view.preset!=='general'&&!isTunnel()){reset();return}
  view.zoom=clamp(view.zoom*f,.55,isTunnel()?1.85:state.page==='site'?3.2:4);
  dirty();
}
function rotate(dx,dy){
  const view=pose();
  if(state.page==='site'&&!isTunnel()&&(view.preset==='face'||view.preset==='entry')){
    view.x=clamp((view.x||0)-dx/model.clientWidth,-1,1);
    view.y=clamp((view.y||0)+dy/model.clientHeight,-1,1);dirty();return;
  }
  view.yaw+=dx*.008;
  const lim=state.page==='site'?.55:1.55;
  view.pitch=clamp(view.pitch+dy*.006,-lim,lim);
  dirty();
}
const pointers=new Map();
let down,prevDist;
model.onpointerdown=e=>{
  model.setPointerCapture(e.pointerId);setAuto(false);
  const a={x:e.clientX,y:e.clientY};
  pointers.set(e.pointerId,a);
  down=pointers.size===1?a:null;prevDist=null;
};
model.onpointermove=e=>{
  const prev=pointers.get(e.pointerId);
  if(!prev)return;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size>=2){
    const [a,b]=pointers.values();
    const d=Math.hypot(a.x-b.x,a.y-b.y);
    if(prevDist&&d)zoom(d/prevDist);
    prevDist=d;return;
  }
  const dx=e.clientX-prev.x,dy=e.clientY-prev.y;
  if((e.shiftKey||e.buttons===2)&&!isTunnel()){
    pose().x=(pose().x||0)+dx/model.clientWidth;pose().y=(pose().y||0)+dy/model.clientHeight;dirty();
  }else rotate(-dx,dy);
};
model.onpointerup=e=>{
  pointers.delete(e.pointerId);dirty();
  if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<6){
    const info=viewer.hit(e.clientX,e.clientY);
    if(state.page==='site'&&info?.id){
      selected=info;state.site.zone=info.zone;controls();dirty();
    }else if(state.page==='config'&&info?.index!==undefined)layerDialog(info.index);
  }
  down=null;
};
model.onpointercancel=e=>{pointers.delete(e.pointerId);down=null;dirty()};
model.oncontextmenu=e=>e.preventDefault();
model.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0012))};
model.onkeydown=e=>{
  if(e.key==='Home')reset();
  if(e.key==='+'||e.key==='=')zoom(1.15);
  if(e.key==='-')zoom(1/1.15);
  if(e.key.startsWith('Arrow')){
    e.preventDefault();
    rotate(({ArrowRight:10,ArrowLeft:-10})[e.key]||0,({ArrowUp:10,ArrowDown:-10})[e.key]||0);
  }
};

const modal=$('#modal');
function openDialog(html,cls=''){
  setAuto(false);
  modal.className=cls;
  $('#content').innerHTML=html;
  if(!modal.open)modal.showModal();
}
modal.onclose=()=>{$('#content').replaceChildren()};
$('#close').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal&&e.clientX<modal.getBoundingClientRect().left)modal.close()};
$('#film').onclick=()=>openDialog('<video autoplay controls playsinline src="media/film.mp4"></video>','movie');
function layerDialog(highlight=-1){
  const p=state.panel;
  const names=['Стеклоэмаль','Грунтовая эмаль','Сталь '+format(p.face)+' мм','PUR · лицевой',p.core+' '+p.mm+' мм','PUR · тыльный','Оцинковка '+format(p.back)+' мм'];
  const groups=p.engineer?[[0],[1],[2],[3],[4],[5],[6]]:[[0,1,2],[3],[4],[5],[6]];
  const rows=groups.map(ids=>{
    const i=ids[0], title=ids.length===3?'Эмалированная сталь':names[i];
    return '<div class="layer" '+(ids.includes(highlight)?'style="color:var(--amber)"':'')+'><label><input type="checkbox" data-show="'+i+'" '+(ids.every(k=>p.visible[k])?'checked':'')+'>'+title+'</label><button data-solo="'+i+'">Только</button><button data-info="'+i+'" title="Как производится">Процесс →</button></div>';
  }).join('');
  openDialog('<h2>Слои панели</h2>'+segments('engineer',[false,true],p.engineer,['Основные','Подробно'])+
    '<div>'+rows+'</div><small>Показаны '+p.visible.filter(Boolean).length+' из 7 слоёв. Скрытие влияет только на просмотр.</small>'+
    '<div class="row"><button id="all" class="outline">Вернуть все</button><button class="outline" id="assemble">Собрать панель</button></div>'+
    '<div class="seg"><button id="scale" class="'+(p.real?'active':'')+'">Тонкий торец</button><button id="big" class="'+(!p.real?'active':'')+'">Увеличенный</button></div><small>Тыльный лист покрыт полиэстером. К клею обращена серая сторона, наружу — белая RAL 9003. Толщина покрытий и клея условная.</small>'+
    '<div class="row">'+['Лицо','Торец','Тыл','Изометрия'].map((name,i)=>'<button data-angle="'+i+'" class="outline">'+name+'</button>').join('')+'</div><button id="done" class="primary">К модели</button>','layerPanel');
  const getIds=i=>groups.find(ids=>ids[0]===+i);
  for(const btn of $$('[data-key=engineer]'))btn.onclick=e=>{
    e.stopPropagation();
    p.engineer=btn.dataset.value==='true';
    if(!p.engineer)p.visible.fill(true,0,3);
    layerDialog();dirty();
  };
  for(const el of $$('[data-show]'))el.onchange=()=>{
    for(const i of getIds(el.dataset.show))p.visible[i]=el.checked;
    if(!p.visible.some(Boolean))p.visible.fill(true);
    layerDialog();dirty();
  };
  for(const b of $$('[data-solo]'))b.onclick=()=>{
    const ids=getIds(b.dataset.solo);
    p.visible=p.visible.map((_,i)=>ids.includes(i));
    modal.close();dirty();
  };
  for(const b of $$('[data-info]'))b.onclick=()=>{
    const [g,i]=[[0,4],[0,2],[0,0],[1,3],[1,0],[1,3],[1,2]][+b.dataset.info];
    go('process');production(g,i);
  };
  for(const b of $$('[data-angle]'))b.onclick=()=>{
    const i=+b.dataset.angle;
    state.views.config={yaw:i===3?-.49:0,pitch:[1.57,.025,-1.57,.32][i],zoom:1};
    modal.close();dirty();
  };
  $('#all').onclick=()=>{p.visible.fill(true);layerDialog();dirty()};
  $('#assemble').onclick=()=>{p.visible.fill(true);p.gap=0;controls();modal.close()};
  for(const k of ['scale','big'])$('#'+k).onclick=()=>{p.real=k==='scale';dirty();layerDialog()};
  $('#done').onclick=()=>modal.close();
}
$('#layers').onclick=()=>layerDialog();
function download(url,name){
  const a=document.createElement('a');a.href=url;a.download='Hardwall-'+name;a.click();
}
function snapshot(){
  viewer.draw(state);
  dirty();
  if(state.page==='site')return model.toDataURL('image/png');
  const picture=document.createElement('canvas');
  const w=picture.width=model.width,h=picture.height=model.height;
  const ctx=picture.getContext('2d');
  const bg=ctx.createRadialGradient(w*.53,h*.42,0,w*.53,h*.42,Math.max(w,h)*.63);
  bg.addColorStop(0,'#44474d');bg.addColorStop(1,'#101114');
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  ctx.drawImage(model,0,0);
  return picture.toDataURL('image/png');
}
function report(p){
  const color=paletteEntry(p.color);
  const rows=[
    ['Формат',p.length+' × '+p.width+' мм'],['Площадь',format(p.width*p.length/1e6)+' м²'],
    ['Сталь',format(p.face)+' мм + грунт и эмаль'],['Сердечник',p.core+' '+p.mm+' мм'],
    ['Обратная сторона','Оцинковка '+format(p.back)+' мм'],['Полиэстер','Серый к клею · белый RAL 9003 снаружи'],['Связующее','Два слоя PUR'],
    ['Эмаль',color[0]+' · '+color[1]],['Поверхность',p.matte?'Матовая':'Глянцевая'],
    ['Плита и два листа',format(p.face+p.back+p.mm)+' мм']
  ];
  return '<table>'+rows.map(([a,b])=>'<tr><td>'+a+'</td><td>'+b+'</td></tr>').join('')+'</table>'+
    '<small>Сумма толщин указана без клея и покрытий. Палитра демонстрационная. Цвет и возможность поставки уточняются по образцу.</small>';
}
function project(){
  const p=state.panel;
  const html=report(p);
  openDialog('<h2>Мой проект</h2>'+html+
    '<div class="row"><button class="outline" id="save">Сохранить JSON</button><button class="outline" id="load">Открыть JSON</button></div>'+
    '<div class="row"><button class="outline" id="png">Снимок PNG</button><button class="outline" id="pdf">Печать / PDF</button></div>'+
    '<button id="restore">Сбросить проект</button>');
  $('#png').disabled=state.page==='process';
  $('#save').onclick=()=>{
    const blob=new Blob([JSON.stringify({panel:p,sites:state.sites,location:state.site.type},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);download(url,'project.json');setTimeout(()=>URL.revokeObjectURL(url),2000);
  };
  $('#load').onclick=()=>$('#upload').click();
  $('#png').onclick=()=>download(snapshot(),poseKey()+'.png');
  $('#pdf').onclick=()=>{
    $('#print').innerHTML='<h2>BAUTRADE · Хардволл</h2>'+html+(state.page!=='process'?'<img src="'+snapshot()+'">':'');
    modal.close();setTimeout(()=>window.print(),230);
  };
  $('#restore').onclick=()=>{
    if(!confirm('Сбросить настройки панели и облицовки?'))return;
    state=initial();go('config');
  };
}
function readProject(raw){
  const value=JSON.parse(raw), fresh=initial(), p=value.panel;
  const validFinish=x=>paletteEntry(x.color)&&typeof x.matte==='boolean';
  const dim=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
  if(!validFinish(p)||!dim(p.length,1200,3100)||!dim(p.width,600,1200)||
    ![.5,1,1.5].includes(p.face)||![.35,.5,.7].includes(p.back)||!['СМЛ','ХЦП'].includes(p.core)||
    ![6,8,10].includes(p.mm)||!dim(p.gap,0,100)||!Array.isArray(p.visible)||p.visible.length!==7||
    !p.visible.every(x=>typeof x==='boolean')||!p.visible.some(Boolean)||
    typeof p.real!=='boolean'||typeof p.engineer!=='boolean')throw Error();
  fresh.panel=p;
  for(const name of ['tunnel','metro','facade']){
    if(name==='metro'&&!value.sites.metro){fresh.sites.metro.zones[0]={color:p.color,matte:p.matte};continue}
    const s=value.sites[name];
    if(s.type!==name||!dim(s.zone,0,2)||!['one','zone','row'].includes(s.scope)||
      !dim(s.brightness,5,100)||typeof s.vertical!=='boolean'||
      !Array.isArray(s.zones)||s.zones.length!==3||!s.zones.every(validFinish)||
      !Object.entries(s.paint).every(([k,v])=>/^[a-z0-9]+_[0-3]_\d+_\d+$/.test(k)&&validFinish(v)))throw Error();
    if(!s.layout){
      s.layout=[s.vertical,s.vertical,s.vertical];
      if(name==='facade')s.paint={};
    }
    if(!Array.isArray(s.layout)||s.layout.length!==3||!s.layout.every(b=>typeof b==='boolean'))throw Error();
    fresh.sites[name]=s;
  }
  fresh.site=fresh.sites[['facade','metro'].includes(value.location)?value.location:'tunnel'];
  return fresh;
}
$('#upload').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
    if(file.size>3000000)throw Error();
    state=readProject(await file.text());go('config');notify('Проект открыт');
  }catch{alert('Проверьте файл проекта Хардволл. Параметры не распознаны.')}
  e.target.value='';
};
$('#project').onclick=project;
$('#full').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{notify('Для полного экрана откройте страницу в отдельном окне браузера')}
};
$('#burger').onclick=()=>$('#nav').classList.toggle('open');
$('#fold').onclick=()=>{$('#settings .options')?.scrollTo(0,0);$('#controls').classList.toggle('folded')};
$('#spin').onclick=$('#tour').onclick=()=>setAuto(!auto);
document.onclick=e=>{
  const btn=e.target.closest('button');
  if(!btn)return;
  const {key,value,tool,page}=btn.dataset;
  if(page)go(page);
  if(key)choice(key,value);
  if(tool==='rotate')setAuto(!auto);
  if(tool==='zoom'||tool==='minus')zoom(tool==='zoom'?1.16:1/1.16);
  if(tool==='reset')reset();
  if(tool==='save')download(snapshot(),poseKey()+'.png');
};
document.onkeydown=e=>{
  if(e.key==='Escape'){$('#nav').classList.remove('open');setAuto(false)}
};
go(location.hash.slice(1));
