'use strict';
const chapters=[
  ['Эмалирование',[
    ['Подвес','Подача стали',274,402,'Стальные листы закрепляют вертикально на крюках цепного конвейера. Подвес удерживает лист за верхнюю кромку и оставляет открытой поверхность для обработки.','Стальной лист','Подвесной конвейер','hang'],
    ['Подготовка','Химическая подготовка',402,570,'С поверхности удаляют масло и загрязнения. Затем сталь проходит травление, никелирование, пассивацию и сушку. Подготовка поверхности влияет на сцепление грунтовой эмали со сталью.','Сталь','Подготовленная поверхность','spray'],
    ['Грунт','Грунтовая эмаль',570,666,'Форсунки распыляют шликер — водную суспензию тонко измельчённой эмалевой фритты и добавок. Слой сушат перед обжигом.','Шликер','Высушенный грунт','spray'],
    ['Обжиг I','Первый обжиг',666,879,'При температуре около 850 °C грунтовая эмаль оплавляется и образует прочную связь с поверхностью стали. Перед нанесением покровной эмали лист охлаждают.','Грунт и сталь','Связующий слой','heat'],
    ['Эмаль','Покровная эмаль',879,970,'На охлаждённый грунт наносят цветной покровный шликер. В ролике показана белая эмаль. Равномерность нанесения определяет однородность лицевой поверхности.','Грунт','Покровный шликер','spray'],
    ['Обжиг II','Второй обжиг',970,1065,'После повторной сушки лист проходит обжиг при 800–830 °C. Покровный слой оплавляется, формируя стекловидную поверхность.','Покровный слой','Стеклоэмаль','heat'],
    ['Контроль','Поверхность листа',1065,1250,'После охлаждения контролируют цвет, сплошность и толщину покрытия. Между сталью и наружной стеклоэмалью расположен слой грунтовой эмали. В разрезе толщины увеличены.','Эмалированная сталь','Готовый лицевой лист','stack']
  ]],
  ['Ламинация',[
    ['Очистка','Щёточная очистка',1330,1430,'Перед склейкой щётка снимает свободные частицы с плиты. Система аспирации отводит пыль из зоны обработки. В фильме показана хризотилцементная плита толщиной 8 мм.','Плита','Очищенная поверхность','roller'],
    ['Подогрев','Подготовка плиты',1430,1510,'Инфракрасные излучатели прогревают очищенную поверхность перед нанесением клея. Температуру подбирают с учётом плиты, рецептуры клея и скорости подачи.','Очищенная плита','Прогретая плита','heat'],
    ['Подача','Двухполочная каретка',1510,1696,'К месту сборки подают два листа. Лицевой лист покрыт стеклоэмалью. На тыльном оцинкованном листе два покрытия. Со стороны клея полиэстер серый, снаружи — белый RAL 9003.','Два листа','Готовность к сборке','stack'],
    ['Нанесение PUR','Нанесение PUR-расплава',1696,1858,'Вальцы наносят равномерный слой клея на подготовленную плиту. Зазор между дозирующим и наносящим вальцами регулирует количество расплава. Янтарным цветом показана зона нанесения.','Подготовленная плита','Плёнка PUR','roller'],
    ['Сборка','Соединение слоёв',1858,1953,'Лицевой и тыльный стальные листы соединяют с сердечником через два слоя реактивного полиуретанового клея-расплава. В этом плане толщина слоёв увеличена для наглядности.','Сталь, PUR и плита','Собранная панель','stack'],
    ['Прессование','Прессовочные вальцы',1953,2004,'Собранную панель пропускают между вальцами. Прижим по ширине панели обеспечивает контакт облицовки с клеевым слоем.','Собранная панель','Равномерный прижим','roller'],
    ['Выдержка','Выдержка под нагрузкой',2004,2318,'Стопку на поддоне накрывают распределительным листом ЦСП. Четыре груза по 250 кг создают общую нагрузку в одну тонну. По мере отверждения PUR в клеевом шве образуются поперечные связи.','Прижим','Отверждение PUR','stack']
  ]],
  ['Применение',[
    ['Уход','Уход за облицовкой',2318,2587,'В ролике показаны воздействие пламени на эмалированную поверхность, удаление граффити и мойка щётками. Режим очистки подбирают по регламенту эксплуатации конкретного изделия.','Стеклоэмаль','Очистка поверхности','spray'],
    ['Монтаж','Монтаж встык',2587,2741,'Панели устанавливают на подсистему. Стык соседних панелей закрывает планка из нержавеющей стали. На схеме условно показано расположение деталей. Точный узел зависит от проекта.','Стык панелей','Планка из нержавеющей стали','mount']
  ]]
];
// Schematic motion uses normalised clip time, so seeking or pausing also moves the illustration.
function diagram(group,index){
  const step=10*group+index;
  const steel='#aab9ca',paper='#e6eef7',resin='#ffb750',grey='#797d84',dark='#303944',blue='#89c6e8';
  const line=(d,c=steel,w=1.5)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'"/>';
  const box=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="1" fill="'+c+'"/>';
  const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
  const label=(x,y,str,c=steel)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+c+'" font-size="12">'+str+'</text>';
  const motion=(what,inner)=>'<g data-motion="'+what+'">'+inner+'</g>';
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const arrow=(x,y)=>line('M'+x+' '+y+'h23m-6 -5 6 5-6 5',resin,2);
  const roll=(x,y,r,sign)=>dot(x,y,r,steel)+dot(x,y,r-2,dark)+dot(x,y,5,steel)+
    motion('spin '+x+' '+y+' '+sign,repeat(6,i=>'<g transform="rotate('+60*i+' '+x+' '+y+')">'+line('M'+x+' '+(y+9)+'v'+(r-13),'#748495',2)+'</g>'));
  const conveyor=box(17,68,266,16,grey)+motion('pass',repeat(5,i=>arrow(18+50*i,76)));
  const panel=(x,y,w)=>box(x,y,w,4,paper)+box(x,y+4,w,3,resin)+box(x,y+7,w,14,grey)+box(x,y+21,w,3,resin)+box(x,y+24,w,3,steel);
  const drops=(x,y,spread,c)=>repeat(15,i=>motion('mist '+i+' '+spread,dot(x,y,1.8,c)));
  let art='';
  if(step===0){
    art=line('M12 16H288M12 21H288')+motion('ride',box(46,45,144,82,'#425166')+
      line('M46 45H190V127H46ZM72 21V56H81V45M153 21V56H162V45',paper)+
      dot(72,20,4,resin)+dot(153,20,4,resin)+arrow(105,86));
  }else if([1,2,4,20].includes(step)){
    const wash=step===20,colour=step===2?steel:step===4?paper:blue;
    art=box(205,13,12,119,steel)+box(199,13,6,119,step===4?grey:wash?paper:dark)+
      motion('coat',box(193,13,6,119,colour))+
      motion('nozzle',box(27,65,56,15,grey)+box(77,61,14,23,steel)+box(91,68,10,9,resin)+drops(100,72,30,colour))+
      label(246,76,wash?'Вода':step===1?'Мойка':step===2?'Грунт':'Эмаль',colour);
  }else if([3,5,11].includes(step)){
    art=box(30,18,240,12,steel)+box(43,30,214,5,'#ff8153')+
      motion('glow',repeat(7,i=>line('M'+(56+i*31)+' 44q-10 10 0 20t0 20l-5 -2m5 2 3 -6',resin,2)))+
      box(14,94,272,13,step===11?grey:steel)+box(14,90,272,4,step===5?paper:resin)+
      label(150,129,step===11?'ИК-подогрев':step===3?'≈ 850 °C':'800–830 °C',resin);
  }else if(step===6){
    art=box(32,34,236,16,paper)+box(32,50,236,12,grey)+box(32,62,236,36,steel)+
      motion('scan',line('M38 21V110',resin,2)+dot(38,21,4,resin))+label(150,127,'Эмаль  /  грунт  /  сталь');
  }else if(step===10){
    art=conveyor+roll(142,39,28,-1)+motion('spin 142 39 -1',repeat(24,i=>'<g transform="rotate('+15*i+' 142 39)">'+line('M142 62v7',paper)+'</g>'))+
      repeat(6,i=>motion('dust '+i,dot(105,62,2,steel)))+label(151,115,'Очистка поверхности');
  }else if(step===12){
    art=line('M30 20V122H137M30 59H137M30 110H137M38 122V129M124 122V129',steel,3)+
      motion('supply',box(35,51,110,6,paper)+box(35,101,110,7,steel))+arrow(214,55)+arrow(214,104);
  }else if(step===13||step===15){
    art=conveyor+roll(150,111,26,1);
    if(step===13)art+=box(148,64,135,4,resin)+dot(150,37,29,resin)+roll(150,37,27,-1)+roll(102,37,18,1)+label(60,22,'PUR',resin)+line('M78 20H119V29',resin);
    else art+=box(17,62,266,4,paper)+box(17,66,266,2,resin)+box(17,84,266,3,steel)+roll(150,35,27,-1)+line('M94 21V53l-5 -6m5 6 5 -6M206 21V53l-5 -6m5 6 5 -6',resin,2);
  }else if(step===14){
    art=box(40,64,220,18,grey)+box(40,60,220,4,resin)+box(40,82,220,4,resin)+
      motion('lower',box(40,54,220,6,paper))+motion('lift',box(40,86,220,6,steel));
  }else if(step===16){
    art=box(26,121,248,8,'#aa8459')+repeat(4,i=>box(32,78+10*i,236,8,steel))+
      box(25,70,250,6,grey)+motion('lower',repeat(4,i=>box(40+56*i,42,50,27,dark)+label(65+56*i,60,'250 кг',resin)));
  }else if(step===21){
    art=panel(17,72,129)+panel(154,72,129)+motion('lower',line('M130 68H170M150 68V98',paper,4))+
      label(150,124,'Нержавеющая сталь');
  }
  return '<button class="drawing" title="Увеличить схему" aria-label="Увеличить схему"><svg class="diagram" viewBox="0 0 300 145" fill="none" stroke-linecap="round">'+art+'</svg>'+icon('full')+'</button>';
}
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
function syncDiagram(time){
  const t=reducedMotion.matches?.63:time;
  const phase=Math.min(1,t*1.6), ease=phase*phase*(3-2*phase);
  for(const node of document.querySelectorAll('[data-motion]')){
    const [key,a,b,c]=node.dataset.motion.split(' ');
    const move=(x,y)=>node.setAttribute('transform','translate('+x+' '+y+')');
    switch(key){
      case 'spin':node.setAttribute('transform','rotate('+t*720*c+' '+a+' '+b+')');break;
      case 'pass':move(50*t,0);break;
      case 'ride':move(61*t,0);break;
      case 'scan':move(226*t,0);break;
      case 'dust':move(-22*((t*4+a/6)%1),-26*((t*4+a/6)%1));break;
      case 'glow':node.setAttribute('opacity',.65+.35*Math.cos(t*25.13));break;
      case 'supply':move(56*ease,0);break;
      case 'lower':move(0,-38*(1-ease));break;
      case 'lift':move(0,38*(1-ease));break;
      case 'mist':{
        const f=(t*7+a*.17)%1;move(f*92,Math.sin(a*7)*b*f);break;
      }
      case 'nozzle':move(0,100*t-50);break;
      case 'coat':node.setAttribute('transform','translate(0 13) scale(1 '+t+') translate(0 -13)');break;
    }
  }
}
function startProduction(){
  const video=$('#machine'), play=$('#play'), repeat=$('#repeat'), seek=$('#scrub');
  let group=1,index=3,start=0,end=0,loop=true;
  function show(g=group,i=index){
    group=g;index=i;
    const [label,steps]=chapters[g];
    const [,title,a,b,copy,input,output,kind]=steps[i];
    start=0;end=(b-a)/30;
    video.loop=loop;
    video.src='media/steps/'+g+'-'+i+'.mp4';
    seek.value=0;fillRange(seek);
    loading();
    $('#explain').innerHTML='<div class="seg">'+chapters.map(([name],j)=>'<button class="'+(j===g?'active':'')+'" data-group="'+j+'">'+name+'</button>').join('')+'</div>'+
      '<em>'+(g<2?'Цех 0'+(g+1)+' &nbsp; / &nbsp; ':'')+label+'</em><h2>'+title+'</h2><p>'+copy+'</p>'+diagram(g,i)+
      '<small>'+input+' → '+output+'</small>'+(g===1&&state.panel.core==='СМЛ'?'<small>В видео показан вариант с ХЦП. Режимы обработки СМЛ уточняются отдельно.</small>':'')+
      '<button class="link" id="next">'+(i+1<steps.length?'Далее · '+steps[i+1][0]:g<2?chapters[g+1][0]:'К панели')+icon('right')+'</button>';
    syncDiagram(0);
    $('#explain .drawing').onclick=()=>{
      openDialog('<h2>'+title+'</h2>'+diagram(g,i)+'<small>'+input+' → '+output+' · Схема условная</small><button class="outline" id="motion"></button>','drawingDialog');
      const toggle=$('#motion');
      const name=()=>toggle.textContent=video.paused?'Воспроизвести':'Пауза';
      name();syncDiagram(video.currentTime/end);
      $('#modal .drawing').onclick=toggle.onclick=()=>{play.click();name()};
      video.addEventListener('ended',name,{once:true});
      modal.addEventListener('close',()=>video.removeEventListener('ended',name),{once:true});
    };
    $('#timeline').innerHTML=steps.map(([name],j)=>'<button class="'+(j===i?'active':'')+'" data-step="'+j+'">'+name+'</button>').join('');
    $('#timeline .active').scrollIntoView({block:'nearest',inline:'center'});
    $('#explain').scrollTop=0;
    $('#next').onclick=()=>i+1<steps.length?show(g,i+1):g<2?show(g+1,0):go('config');
    const src=video.src;
    video.play().catch(e=>{if(src===video.src && e.name!=='AbortError')play.innerHTML=icon('play')});
  }
  video.onplay=()=>play.innerHTML=icon('pause');
  video.onpause=()=>play.innerHTML=icon('play');
  play.onclick=()=>{
    if(!video.paused)return video.pause();
    if(video.currentTime>=end-.045)video.currentTime=start;
    video.play();
  };
  repeat.innerHTML=icon('rotate');repeat.style.color='var(--amber)';
  repeat.onclick=()=>{loop=!loop;video.loop=loop;repeat.style.color=loop?'var(--amber)':''};
  seek.oninput=()=>{video.currentTime=start+Number(seek.value)/1000*(end-start-.034)};
  let timer,frame;
  const buffer=$('#buffer');
  function loaded(){clearTimeout(timer);buffer.hidden=true}
  function loading(){loaded();timer=setTimeout(()=>{buffer.hidden=false},300)}
  video.onwaiting=loading;
  video.onplaying=loaded;
  video.onerror=()=>{loaded();buffer.textContent='Видео недоступно. Выберите этап ещё раз.';buffer.hidden=false};
  video.onloadstart=()=>{buffer.textContent='Загрузка видео…'};
  function watch(){
    cancelAnimationFrame(frame);
    if(video.readyState){syncDiagram(video.currentTime/end);seek.value=1000*video.currentTime/end;fillRange(seek)}
    if(!video.paused)frame=requestAnimationFrame(watch);
  }
  video.addEventListener('play',watch);
  video.addEventListener('seeked',watch);
  video.addEventListener('pause',()=>{loaded();watch()});
  $('#process').onclick=e=>{
    const b=e.target.closest('button');
    if(b?.dataset.group!==undefined)show(+b.dataset.group,0);
    if(b?.dataset.step!==undefined)show(group,+b.dataset.step);
  };
  return show;
}
