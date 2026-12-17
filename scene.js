'use strict';
function makeViewer(canvas, update) {
  const T=THREE;
  const camera=new T.PerspectiveCamera(35,1,.012,230);
  const scene=new T.Scene();
  const ray=new T.Raycaster();
  const unit=new T.BoxGeometry();
  const objects=[];
  let renderer,ctx,stamp='',state;
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,preserveDrawingBuffer:true});
  if(gl) {
    renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true,preserveDrawingBuffer:true});
    renderer.setClearColor(0,0);
  } else {
    ctx=canvas.getContext('2d');
    document.querySelector('#fallback').hidden=false;
  }
  const maps=window.maps.map(url=>{
    const tex=new T.TextureLoader().load(url,update);
    tex.wrapS=T.RepeatWrapping;
    return tex;
  });
  const treeMap=new T.TextureLoader().load(window.garden,update);
  treeMap.colorSpace=T.SRGBColorSpace;
  const foliage=new T.SpriteMaterial({map:treeMap,transparent:true,alphaTest:.29});
  const cursor=new T.LineSegments(new T.EdgesGeometry(unit),new T.LineBasicMaterial({color:0xffae35}));
  const seed=new Uint8Array(512*512*4);
  let hash=63;
  for(let i=0;i<seed.length;i++){
    hash=(1664525*hash+1013904223)>>>0;
    seed[i]=hash>>>24;
  }
  const noise=new T.DataTexture(seed,512,512);
  noise.magFilter=T.LinearFilter;
  noise.minFilter=T.LinearMipmapLinearFilter;
  noise.wrapS=noise.wrapT=T.RepeatWrapping;
  noise.generateMipmaps=true;
  noise.needsUpdate=true;
  const common={
    grain:{value:noise},city:{value:maps[0]},hall:{value:maps[1]},
    light:{value:1},mode:{value:0},space:{value:0},edge:{value:0}
  };
  const vertex=`
    varying vec3 world,norm,point;
    void main(){
      point=position;
      world=(modelMatrix*vec4(position,1.)).xyz;
      norm=(vec4(normalMatrix*normal,0.)*viewMatrix).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`;
  const fragment=`
    varying vec3 world,norm,point;
    uniform sampler2D grain,city,hall;
    uniform vec3 tint;
    uniform float finish,light,space,edge;
    uniform int kind,mode;
    float band(float a,float w){return 1.-smoothstep(w,w+fwidth(a)+.002,abs(a));}
    float repeatAt(float a,float period){return abs(fract(a/period+.5)-.5)*period;}
    vec2 sphere(vec3 d){return vec2(.5+atan(d.z,d.x)*.15915494,.5+asin(clamp(d.y,-1.,1.))*.31830989);}
    float gauss(float x){return exp(-x*x);}
    void main(){
      vec3 n=normalize(norm),v=normalize(cameraPosition-world);
      vec3 r=reflect(-v,n);
      vec2 uv=world.xz+world.y*vec2(.31,.89);
      vec3 dust=texture2D(grain,uv*.37).rgb-.5;
      float pits=texture2D(grain,uv*.098).g-.5;
      float lines=texture2D(grain,uv*vec2(.022,1.9)).r-.5;
      float d=distance(world,cameraPosition);
      vec3 c=tint;
      float diffuse=.57+.38*max(0.,dot(n,normalize(vec3(-.4,1.,.51))))+.075*n.y;
      float rim=pow(1.-clamp(dot(n,v),0.,1.),4.);
      if(kind==15){
        float shade=(1.-smoothstep(.17,.5,abs(point.x)))*(1.-smoothstep(.08,.5,abs(point.z)));
        gl_FragColor=vec4(.008,.01,.015,shade*.82);
        return;
      }
      vec2 env=sphere(r);
      if(mode==0){
        vec3 reflection=textureLod(hall,env,1.9+finish*3.).rgb;
        float soft=gauss((r.x+.43*r.z+.46)/.51);
        float strip=r.y+mix(.56,.29,space)*r.z+.0015*lines;
        float highlight=gauss(strip/(.015+.092*finish))+.61*gauss((strip-.046)/(.008+.07*finish));
        highlight*=.46+.54*smoothstep(-.4,.15,cos(world.x*3.1));
        if(kind==1){
          c=tint*(diffuse*.77+.084*soft)+(.089+.055*rim)*reflection;
          c+=vec3(.93,.97,1.)*((.059+rim*.11)*soft+(.36-.31*finish)*highlight);
          c+=vec3(.05,.074,.11)*gauss(strip/.1);
          c+=dust.r*.012+lines*.006;
        }else if(kind==2||kind==3){
          float pore=smoothstep(.22,.46,dust.g);
          c=tint*(diffuse+.23*pits+.28*dust.r+.18*lines-.17*pore);
          if(kind==3)c+=.018*cos(uv.x*620.)*cos(uv.y*660.)*(1.-smoothstep(.6,2.,d));
          c*=.81+.19*smoothstep(-.8,.85,world.x);
        }else if(kind==4){
          c=tint*(.23+.46*soft+.3*reflection.r)+vec3(.28,.22,.11)*highlight;
          if(n.y>.9)c*=.58+.42*smoothstep(-.32,.56,world.z);
          if(n.y<.85)c=tint*1.14;
        }else if(kind==5){
          float zinc=texture2D(grain,floor(uv*58.+dust.xy*.75)/512.).r;
          c=tint*(.31+.37*zinc+.32*highlight+.09*lines)+.46*reflection;
        }else if(kind==6){
          c=vec3(.065,.07,.08)+.085*gauss(length(world.xz)*.46)+dust.r*.014;
          c*=1.-.77*gauss(length(world.xz/vec2(1.38,.55)));
        }else c*=diffuse;
        if(kind!=6 && kind!=1 && n.y>.8)c*=.82+.18*space;
      }else if(mode==1){
        float z=world.z,y=world.y,x=abs(world.x);
        float pool=.5+.5*cos(z*2.027);
        if(kind==1){
          float spec=gauss((y-2.28-.29*(cameraPosition.y-1.6)+.012*lines)/(.042+.28*finish));
          float reflection=1.-smoothstep(1.27,1.44,repeatAt(z-.26*d,3.1));
          c*=.83+.08*pool-.26*smoothstep(3.,4.1,y)-.17*exp(-abs(y-.4)*6.);
          c+=vec3(.86,.91,1.)*(.041+.072*rim+spec*(.075+.49*(1.-finish))*reflection);
          c+=dust.r*.017;
          c*=1.-.28*smoothstep(.49,.499,abs(point.z));
          c+=vec3(.055,.058,.06)*smoothstep(.488,.494,abs(point.z));
        }else if(kind==7){
          c+=dust.r*.094+pits*.08+.022*pool;
          c+=vec3(.34,.38,.45)*gauss((x-2.4+.22*dust.g)/.84)*(.37+.32*pool);
          float marking=max(band(x-3.54,.06),band(x,.065)*(1.-smoothstep(1.49,1.52,repeatAt(z,7.))));
          c=mix(c,vec3(.9)+.12*dust.g,marking);
        }else if(kind==8){
          c+=dust.g*.095+pits*.04+.048*pool+.27*exp(-abs(x-3.12)*2.);
          c-=.094*band(repeatAt(z,3.1),.012);
        }else if(kind!=9)c*=diffuse+.12*pool;
        c*=light;
        c=mix(c,vec3(.78,.83,.88)*light,smoothstep(9.,92.,d));
      }else{
        float side=.76+.26*max(0.,dot(n,normalize(vec3(-.58,.5,.75))));
        if(kind==10){
          c=texture2D(city,sphere(-v)).rgb;
        }else if(kind==11){
          float pane=floor((world.x+world.z)/1.5);
          vec3 sky=textureLod(city,vec2(env.x+pane*.004,.46+(env.y-.5)*.8),.16).rgb;
          float wy=mod(world.y-.6,4.);
          float wx=fract((world.x+world.z)/1.5);
          float room=sin(floor(pane*.5)*91.+floor((world.y-.6)*.25)*21.);
          c=sky*vec3(.31,.38,.43)+vec3(.041,.062,.083);
          c*=.71+.28*smoothstep(.0,.32,wy)-.28*smoothstep(1.59,2.24,wy);
          c+=.12*rim+.025*sin(pane*73.)+.045*room;
          c+=.042*band(wx-.055,.012);
          c+=.063*step(.5,room)*smoothstep(1.,1.32,wy)*(.84+.16*cos(wy*146.));
          if(mod(world.y-.6,4.)>1.91 && mod(world.y-.6,4.)<2.01 && fract((world.x+world.z)*.48)>.37)c+=vec3(.56,.39,.2);
        }else if(kind==1){
          vec3 sky=textureLod(city,env,1.+finish*4.).rgb;
          c=tint*side*vec3(.94,.913,.88)+sky*(.122-.097*finish)+.032*rim;
          float leaves=texture2D(grain,uv*.006).g;
          c*=1.-.18*smoothstep(.56,.74,leaves)*(1.-smoothstep(.0,9.,world.y))*(1.-smoothstep(-12.,-2.,world.x));
          c*=1.-.12*smoothstep(.38,.47,abs(point.y));
          c+=.012*dust.r;
          c*=.84+.16*smoothstep(.0,.17,mod(world.y-.6,4.));
        }else if(kind==12){
          c+=.04*pits+.068*dust.r;
          c-=.085*max(band(repeatAt(world.x,1.5),.008),band(repeatAt(world.z,.75),.008));
          c*=.63+.37*smoothstep(0.,4.,max(abs(world.z)-9.,abs(world.x)-15.));
        }else c*=side;
        c*=light;
      }
      gl_FragColor=vec4(clamp(c,0.,1.),1.);
    }`;
  const materials=new Map();
  function material(color,kind=0,matte=false){
    const key=[color,kind,matte].join();
    if(!materials.has(key)){
      const tint=new T.Color(color).convertLinearToSRGB();
      const m=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,
        uniforms:{...common,tint:{value:tint},kind:{value:kind},finish:{value:matte?1:0}}});
      m.userData={color,kind,matte};
      materials.set(key,m);
    }
    return materials.get(key);
  }
  function add(mat,x,y,z,w,h,d,geometry=unit){
    const o=new T.Mesh(geometry,mat);
    o.position.set(x,y,z);
    o.scale.set(w,h,d);
    scene.add(o);objects.push(o);return o;
  }
  const steel=material('#b5bdc6'),dark=material('#313741'),black=material('#151a20');
  const fan=new T.CylinderGeometry(1,1,1,36);
  const sky=new T.SphereGeometry(102,48,28);
  const layers=[];
  function panel(p){
    const L=p.length/1000,W=p.width/1000;
    const mats=[material(p.color,1,p.matte),material('#343941'),steel,material('#eea62e',4),
      p.core==='ХЦП'?material('#a19e99',2):material('#e2deca',3),material('#eea62e',4),material('#acb9c5',5)];
    const sizes=p.real?[.00018,.0001,p.face/1000,.00013,p.mm/1000,.00013,p.back/1000]:
      [.006,.003,p.face*.009,.004,p.mm*.010,.004,p.back*.018];
    const total=sizes.reduce((a,b)=>a+b,0);
    const shadow=material('#0c0d0e',15);
    shadow.transparent=true;
    shadow.depthWrite=false;
    add(shadow,0,-total/2-.046-(state.page==='home'?0:.62*p.gap/100),0,L*1.65,.002,W*2.35);
    let offset=total/2;
    layers.length=0;
    for(let i=0;i<7;i++){
      const h=sizes[i];
      const geo=new T.RoundedBoxGeometry(L,h,W,2,Math.min(.0018,h*.27));
      const o=add(mats[i],0,0,0,1,1,1,geo);
      o.userData={index:i,offset:offset-h/2,dimensions:[L,h,W],owned:true};
      layers.push(o);
      offset-=h;
    }
  }
  const tiles=[];
  function section(side,depth,span,base,height,zone,key){
    const s=state.site, p=state.panel;
    const stepX=(s.vertical?p.width:p.length)/1000;
    const stepY=(s.vertical?p.length:p.width)/1000;
    const seam=s.type==='tunnel'?.022:.032;
    const horizontal=side%2===0;
    const sign=side<2?1:-1;
    for(let col=0;col*stepX<span-.001;col++){
      const w=Math.min(stepX,span-col*stepX);
      for(let row=0;row*stepY<height-.001;row++){
        const h=Math.min(stepY,height-row*stepY);
        const id=[key,side,col,row].join('_');
        const mid=-span/2+col*stepX+w/2;
        const center=s.type==='tunnel'?mid-29:mid;
        const x=horizontal?center:depth*sign, z=horizontal?depth*sign:center;
        const value=s.paint[id]||s.zones[zone];
        const tile=add(material(value.color,1,value.matte),x,base+row*stepY+h/2,z,
          horizontal?Math.max(.001,w-seam):.036,Math.max(.001,h-seam),horizontal?.036:Math.max(.001,w-seam));
        tile.userData={id,zone,key,w,h,cut:w<stepX-.0001||h<stepY-.0001,side};
        tiles.push(tile);
      }
    }
  }
  function tunnel(){
    const roof=material('#45464a',8),lights=material('#ffffff',9);
    add(material('#212631',7),0,-.08,-29,9.3,.16,110);
    add(roof,0,5.75,-29,9.6,.24,110);
    for(const side of [1,3]){
      const k=side===1?1:-1;
      add(dark,k*4.63,2.4,-29,.08,4.8,110).userData.underlay=true;
      add(material('#555961',8),k*4.23,.145,-29,.84,.29,110);
      section(side,4.555,110,.295,.46,2,'base');
      section(side,4.555,110,.755,1.2,0,'low');
      section(side,4.555,110,1.955,1.2,1,'accent');
      section(side,4.555,110,3.155,1.2,0,'high');
      add(roof,k*4.11,4.99,-29,.12,1.67,110).rotation.z=k*.59;
      for(const x of [1.73,2.07,2.26,3.51])add(dark,k*x,5.53,-29,.075,.075,110);
      add(black,k*3.13,5.41,-29,.44,.17,110);
      for(let j=-8;j<28;j++){
        const z=-3.1*j;
        add(lights,k*3.13,5.3,z,.25,.058,2.78);
        add(dark,k*3.05,5.54,z,1.56,.085,.097);
        add(lights,k*3.83,.24,z,.062,.032,.17);
        if(j%5===3){
          add(black,k*4.49,2.59,z,.084,.44,.68);
          add(material('#279576'),k*4.44,2.59,z,.025,.398,.64);
          add(lights,k*4.423,2.59,z,.01,.04,.32);
          for(const j of [-1,1]) add(lights,k*4.422,2.59+j*.045,z-.115,.01,.039,.14).rotation.x=-j*.74;
        }
      }
      for(const z of [-4,-24,-44,-64]){
        add(steel,k*.76,4.96,z,.45,2.75,.45,fan).rotation.x=Math.PI/2;
        add(black,k*.76,4.96,z+1.39,.414,.03,.414,fan).rotation.x=Math.PI/2;
        add(steel,k*.76,4.96,z+1.42,.09,.07,.09,fan).rotation.x=Math.PI/2;
        for(let i=0;i<6;i++)add(dark,k*.76,4.96,z+1.413,.054,.775,.043).rotation.z=i*Math.PI/6;
        add(dark,k*.76,5.49,z,.13,.43,1.62);
      }
    }
  }
  function building(){
    const glass=material('#476982',11);
    const air=material('#a0c6ee',10);
    air.side=T.BackSide;
    add(air,0,0,0,1,1,1,sky);
    add(material('#bdbbb4',12),0,-.052,0,130,.1,130);
    add(black,0,8.3,0,29.89,16.58,17.89);
    for(let side=0;side<4;side++){
      const depth=side%2?15:9;
      const span=side%2?18:30;
      const sign=side>=2?-1:1;
      function bar(mat,x,y,z,w,h,d){
        const o=side%2?add(mat,sign*z,y,x,d,h,w):add(mat,x,y,z*sign,w,h,d);
        o.userData.side=side;
        return o;
      }
      section(side,depth,span,0,.6,2,'base');
      for(let f=0;f<4;f++){
        const y=.6+4*f;
        bar(glass,0,y+1.13,depth-.037,span-.1,2.24,.028);
        for(let x=-span/2;x<=span/2+.1;x+=1.5)bar(dark,x,y+1.12,depth,.067,2.24,.16);
        bar(black,0,y+2.23,depth,span,.09,.19);
        section(side,depth,span,y+2.28,.27,1,'band'+f);
        section(side,depth,span,y+2.55,1.45,0,'floor'+f);
        bar(dark,0,y+3.99,depth,span,.042,.125);
      }
    }
    add(dark,0,16.66,0,30.22,.14,18.22);
    for(const sign of [-1,1]){
      add(dark,sign*1.52,1.53,9.1,.09,3,.18);
      add(steel,sign*.15,1.42,9.13,.027,.79,.06);
    }
    add(glass,0,1.54,9.062,3,3,.05);
    add(dark,0,1.54,9.097,.048,3,.03);
    add(dark,0,3.11,10.06,5.1,.12,2.35);
    add(material('#989694'),0,.05,10.21,5.22,.1,2.59);
    if(renderer){
      const shade=material('#0c0d0e',15);
      shade.transparent=true;
      shade.depthWrite=false;
      for(const [x,z,height] of [[-11,13,6.2],[-15,15,4],[12,14,5.6],[18,4,4.1],[20,-6,6.2],
        [-19,1,6],[-20,7,5],[-10,-14,5.5],[11,-15,6.9],[-18,-9,4.6]]){
        const tree=new T.Sprite(foliage);
        tree.scale.set(height,height,1);
        tree.position.set(x,height*.475,z);
        scene.add(tree);
        add(shade,x+.28,.008,z+.15,height*.99,.003,height*.43);
      }
    }
  }

  function rebuild(model){
    for(const obj of objects){
      if(obj.userData.owned)obj.geometry.dispose();
    }
    objects.length=tiles.length=layers.length=0;
    scene.clear();
    if(model)panel(state.panel);
    else if(state.site.type==='tunnel')tunnel();
    else building();
  }
  function draw(s,selected){
    state=s;
    const {page,panel:p,site}=s;
    const model=page!=='site', home=page==='home', indoor=site.type==='tunnel';
    const pose=s.views[model?page:site.type];
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const ratio=Math.min(window.devicePixelRatio||1.25,1.8,Math.sqrt(2950000/(w*h)));
    const width=Math.round(w*ratio),height=Math.round(h*ratio);
    if(canvas.width!==width||canvas.height!==height){
      if(renderer)renderer.setSize(width,height,false);
      else {canvas.width=width;canvas.height=height}
    }
    const key=JSON.stringify(model?[p.length,p.width,p.face,p.mm,p.core,p.back,p.real,p.color,p.matte,home]:[p.width,p.length,site.type,site.zones,site.paint,site.vertical]);
    if(key!==stamp){rebuild(model);stamp=key}
    common.mode.value=model?0:indoor?1:2;
    common.light.value=model?1:.4+.008*site.brightness;
    common.space.value=home?0:Math.min(1,p.gap/70);
    cursor.removeFromParent();
    if(!model && selected && site.scope!=='zone'){
      const tile=tiles.find(t=>t.userData.id===selected.id);
      if(tile){
        cursor.position.copy(tile.position);
        cursor.scale.copy(tile.scale).addScalar(.004);
        scene.add(cursor);
      }
    }
    foliage.color.setScalar(common.light.value);
    camera.aspect=w/h;
    camera.clearViewOffset();
    let shiftX=0,shiftY=0;
    const {yaw,pitch,zoom}=pose;
    if(model){
      const exploded=home?0:p.gap/100;
      const L=p.length/1000,W=p.width/1000;
      const vertical=matchMedia('(max-width:1100px) and (orientation:portrait)').matches;
      camera.fov=34;
      // Fit the projected corners at the default viewing angle and retain the framing on rotation.
      const baseYaw=home?-.69:-.49,basePitch=home?.407:.32;
      const halfHeight=home?.067:Math.max(.44,exploded*.62)+.062;
      const targetX=home&&!vertical?.785:.5;
      const targetY=home?(vertical?.57:.404):vertical?.426:.47;
      const tangent=Math.tan(camera.fov*Math.PI/360);
      let fit=0;
      for(const x of [-L/2,L/2])for(const z of [-W/2,W/2])for(const y of [-halfHeight,halfHeight]){
        const depth=x*Math.sin(baseYaw)+z*Math.cos(baseYaw);
        const horizontal=x*Math.cos(baseYaw)-z*Math.sin(baseYaw);
        const up=y*Math.cos(basePitch)-depth*Math.sin(basePitch);
        const near=depth*Math.cos(basePitch)+y*Math.sin(basePitch);
        const maxX=home&&!vertical?(horizontal<0?.455:.62):.465;
        const maxY=home?(vertical?.217:.404):vertical?.298:.377;
        fit=Math.max(fit,near+Math.max(Math.abs(up)/maxY,Math.abs(horizontal)/camera.aspect/maxX)/(2*tangent));
      }
      const distance=Math.max(Math.hypot(L,W)*.54,fit/zoom);
      camera.position.set(distance*Math.sin(yaw)*Math.cos(pitch),distance*Math.sin(pitch),distance*Math.cos(yaw)*Math.cos(pitch));
      camera.lookAt(0,0,0);
      shiftX=targetX-.5+(pose.x||0);
      shiftY=targetY-.5+(pose.y||0);
      objects[0].visible=pitch>.07;
      objects[0].position.y=-layers[0].userData.offset-.05-.64*exploded;
      const offsets=p.engineer?[3,2,1,0,-1,-2,-3]:[2,2,2,1,0,-1,-2];
      for(const o of layers){
        const {index,offset}=o.userData;
        o.visible=home||p.visible[index];
        o.position.y=offset+offsets[index]*exploded*(p.engineer?.207:.31);
      }
    }else if(indoor){
      camera.fov=66/zoom;
      camera.position.set(.56,1.57,10-pose.travel);
      camera.lookAt(.56+Math.sin(yaw)*9,1.57+pitch*9,10-pose.travel-9*Math.cos(yaw));
    }else{
      camera.fov=39;
      const radius=47*Math.max(1,1.28/camera.aspect)/zoom;
      camera.position.set(radius*Math.sin(yaw),Math.max(1.25,8+radius*Math.sin(pitch)),radius*Math.cos(yaw));
      objects[0].position.copy(camera.position);
      camera.lookAt(0,7.8,0);
    }
    camera.setViewOffset(w,h,-shiftX*w,-shiftY*h,w,h);
    scene.background=model?null:new T.Color(indoor?'#c2d0db':'#85b9e5');
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    scene.updateMatrixWorld();
    if(renderer)renderer.render(scene,camera);
    else paintLite(model,indoor);
  }
  function hit(x,y){
    const b=canvas.getBoundingClientRect();
    ray.setFromCamera({x:2*(x-b.left)/b.width-1,y:1-2*(y-b.top)/b.height},camera);
    const hits=ray.intersectObjects(objects,false);
    return hits.find(h=>h.object.visible&&h.object.material.userData.kind!==15)?.object.userData;
  }

  // CPU fallback uses the same camera and geometry. Clip polygons at the eye plane.
  function paintLite(model,indoor){
    const w=canvas.width,h=canvas.height;
    const sky=ctx.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,model?'#151619':indoor?'#45454b':'#6097ca');
    sky.addColorStop(.54,model?'#42464a':indoor?'#b3c5da':'#deecf9');
    sky.addColorStop(1,model?'#131416':'#3e4246');
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    const faces=[];
    const visibleWalls=[camera.position.z>9,camera.position.x>15,camera.position.z< -9,camera.position.x< -15];
    const sides=[[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]];
    for(const obj of objects){
      const {kind,color,matte}=obj.material.userData;
      if(!obj.visible||kind===10||kind===15)continue;
      if(!model&&!indoor&&obj.userData.side!==undefined&&!visibleWalls[obj.userData.side])continue;
      if(!model&&!indoor&&obj.position.z>9.02&&obj.userData.side===undefined&&camera.position.z<9)continue;
      const base=kind===12?-700:!model&&!indoor&&obj===objects[2]?-550:
        obj.userData.underlay||kind===7?-440:kind===11&&obj.userData.side!==undefined?-330:0;
      const size=obj.userData.dimensions||[1,1,1];
      const corners=Array.from({length:8},(_,i)=>new T.Vector3((i&1?.5:-.5)*size[0],(i&2?.5:-.5)*size[1],(i&4?.5:-.5)*size[2]).applyMatrix4(obj.matrixWorld).applyMatrix4(camera.matrixWorldInverse));
      for(const [index,side] of sides.entries()){
        const pts=[];
        for(let i=0;i<4;i++){
          const a=corners[side[i]],b=corners[side[(i+1)%4]];
          if(a.z<-.07)pts.push(a);
          if((a.z<-.07)!==(b.z<-.07))pts.push(a.clone().lerp(b,(-.07-a.z)/(b.z-a.z)));
        }
        if(pts.length<3)continue;
        const z=pts.reduce((sum,p)=>sum+p.z,0)/pts.length;
        const projected=pts.map(p=>p.clone().applyMatrix4(camera.projectionMatrix));
        if(projected.every(p=>p.x<-1)||projected.every(p=>p.x>1)||projected.every(p=>p.y<-1)||projected.every(p=>p.y>1))continue;
        const [a,b,c]=projected;
        if((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)<=0)continue;
        faces.push({z:z+base,kind,color,matte,index,pts:projected.map(p=>[(p.x+1)*w/2,(1-p.y)*h/2])});
      }
    }
    ctx.save();
    const grad=ctx.createLinearGradient(0,0,w,h*.4);
    grad.addColorStop(0,'#0005');grad.addColorStop(.45,'#fff1');grad.addColorStop(.57,'#ffffff70');grad.addColorStop(.68,'#0001');grad.addColorStop(1,'#0004');
    for(const {pts,index,color,kind,matte} of faces.sort((a,b)=>a.z-b.z)){
      ctx.beginPath();
      for(const [x,y] of pts)ctx.lineTo(x,y);
      ctx.closePath();
      ctx.fillStyle=color;ctx.fill();
      ctx.fillStyle=model&&index!==3?'#0004':kind===1&&!matte?grad:'#0001';ctx.fill();
      ctx.strokeStyle='#14171c70';ctx.stroke();
    }
    if(!model){
      ctx.fillStyle=common.light.value<1?'#000':'#fff';
      ctx.globalAlpha=Math.abs(1-common.light.value);
      ctx.fillRect(0,0,w,h);
    }
    ctx.restore();
  }
  return {draw,hit,tiles};
}
