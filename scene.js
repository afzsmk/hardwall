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
    uniform sampler2D grain,city,hall,park,foyer;
    uniform float metro;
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
        float highlight=gauss(strip/(.006+.092*finish))+.61*gauss((strip-.046)/(.004+.07*finish));
        highlight*=.46+.54*smoothstep(-.4,.15,cos(world.x*3.1));
        if(kind==1){
          c=tint*(diffuse*.77+.084*soft)+(.036+.055*rim)*reflection;
          c+=vec3(.93,.97,1.)*((.059+rim*.11)*soft+(.36-.31*finish)*highlight);
          c+=vec3(.05,.074,.11)*gauss(strip/.054);
          c+=dust.r*.012+lines*.006;
        }else if(kind==2||kind==3){
          float pore=smoothstep(.22,.46,dust.g);
          c=tint*(diffuse+.085*pits+.21*dust.r+.08*lines-.17*pore);
          if(kind==3)c+=.018*cos(uv.x*620.)*cos(uv.y*660.)*(1.-smoothstep(.6,2.,d));
          c*=.81+.19*smoothstep(-.8,.85,world.x);
        }else if(kind==4){
          c=tint*(.23+.46*soft+.3*reflection.r)+vec3(.28,.22,.11)*highlight;
          if(n.y>.9)c*=.58+.42*smoothstep(-.32,.56,world.z);
          if(n.y<-.85)c=tint*(.48+.19*soft+.18*reflection.r)+vec3(.09,.08,.05)*highlight;
          else if(n.y<=.85)c=tint*.94;
        }else if(kind==5){
          vec3 polyester=n.y<0.?vec3(.957,.961,.949):vec3(.53,.545,.555);
          c=polyester*(.83+.1*soft)+.052*reflection+.018*dust.r+.053*gauss(strip/.075);
          if(abs(n.y)<.65)c=vec3(.52,.56,.59)+.14*reflection;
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
          c*=.79+.1*pool-.28*smoothstep(3.43,4.37,y)-.23*exp(-abs(y-.4)*6.);
          c+=.047*gauss((y-3.52)/.59)*pool;
          c-=.097*exp(-abs(4.31-y)*8.);
          c+=vec3(.11,.12,.15)*gauss((y-1.42-.008*pits)/(.042+.28*finish))*reflection*(1.-finish);
          c*=1.-.086*exp(-abs(.5-abs(point.y))*54.);
          c+=vec3(.86,.91,1.)*(.041+.072*rim+spec*(.075+.49*(1.-finish))*reflection);
          c+=dust.r*.017;
          c*=1.-.28*smoothstep(.49,.499,abs(point.z));
          c+=vec3(.055,.058,.06)*smoothstep(.488,.494,abs(point.z));
        }else if(kind==7){
          c+=dust.r*.18+pits*.117+.036*pool;
          c*=1.-.27*(gauss((x-1.29)/.22)+gauss((x-2.82)/.22));
          c+=.075*gauss((x-3.15)/.19)*(.6+.4*pool);
          c-=.04*band(repeatAt(z,8.75),.009);
          c+=vec3(.34,.38,.45)*gauss((x-2.4+.22*dust.g)/.84)*(.37+.32*pool);
          float marking=max(band(x-3.54,.06),band(x,.065)*(1.-smoothstep(1.49,1.52,repeatAt(z,7.))));
          c=mix(c,vec3(.9)+.12*dust.g,marking);
        }else if(kind==8){
          c+=dust.g*.095+pits*.04+.048*pool+.27*exp(-abs(x-3.12)*2.);
          c-=.094*band(repeatAt(z,3.1),.012);
        }else if(kind==22){
          c=vec3(.21,.24,.28)+vec3(.43,.44,.47)*gauss((r.x-.29)/.31)+.17*gauss((r.x+.52)/.26);
          c+=.045*pool+.026*dust.g;
          c*=1.-.4*band(repeatAt(z,.97),.009);
        }else if(kind!=9)c*=diffuse+.12*pool;
        c*=light;
        c=mix(c,vec3(.78,.83,.88)*light,smoothstep(9.,92.,d));
      }else{
        vec2 puv=vec2(env.x*1.98,.589+(env.y-.5)*2.12);
        float side=.613+.382*max(0.,dot(n,normalize(vec3(-.44,.22,.85))));
        vec3 refl=textureLod(park,puv,.22).rgb;
        if(kind==10){
          vec2 coords=sphere(-v);
          c=texture2D(park,vec2(coords.x*2.,.529+(coords.y-.5)*2.73)).rgb;
        }else if(kind==11){
          c=refl*vec3(.205,.246,.29)+vec3(.054,.058,.061)+.12*rim+vec3(.084,.053,.019)*smoothstep(.0,.56,sin(world.x*3.1));
          c+=vec3(.074,.05,.024)*smoothstep(.0,.8,sin(world.x*3.1));
        }else if(kind==16||kind==17){
          float u=abs(n.x)>.5?point.z:point.x;
          vec2 st=vec2(.5+u,kind==16?.529+.467*(point.y+.5):.013+.481*(point.y+.5));
          c=texture2D(foyer,st).rgb;
          c=c*vec3(.9,.91,.98)+refl*(.095+.28*rim);
          c*=1.-.39*pow(abs(2.*point.y),9.);
          if(kind==17)c*=.91;
        }else if(kind==1){
          // Tree reflections vary with the observer. Satin enamel scatters them.
          float lateral=abs(n.x)>.5?point.z:point.x;
          vec2 seam=vec2(lateral,point.y);
          vec2 distEdge=.5-abs(seam);
          vec2 pixels=distEdge/max(fwidth(seam),vec2(.0001));
          float edgePx=min(pixels.x,pixels.y);
          float angle=1.-abs(dot(v,n));
          float brightness=dot(tint,vec3(.24,.59,.17));
          vec3 diffuseCoat=tint*vec3(1.02,1.008,1.01)*side;
          vec3 forest=textureLod(park,puv+vec2(lateral,point.y)*.0015,.0+finish*4.8).rgb;
          float lum=dot(forest,vec3(.25,.60,.15));
          vec3 spec=mix(vec3(lum)*vec3(.92,.99,1.08),forest,.09);
          float gloss=(.27+.205*angle-.096*brightness)*(1.-finish*.86);
          c=mix(diffuseCoat,spec,gloss);
          c+=vec3(-.084,-.074,-.012)*(1.-brightness)*(1.-finish);
          c+=vec3(.021,.035,.057)*angle+.035*rim;
          c+=dust.r*.007;
          float ao=1.-.25*exp(-abs(world.y-.19)*3.);
          if(metro>.5){
            if(world.y<4.48)ao*=1.-.35*exp(-abs(4.44-world.y)*3.3);
            if(world.z>5.1&&world.x<.6&&world.x> -8.6&&world.y<4.44)ao*=.88;
          }else if(world.x>2.59&&world.x<7.59&&world.z<7.97)ao*=.72+.28*smoothstep(5.5,8.,world.z);
          float penumbra=textureLod(park,vec2(.73,.68)+world.xy*vec2(.012,.009),.58).g;
          float dapple=(1.-smoothstep(.20,.61,penumbra))*(1.-smoothstep(-.98,-.53,world.x/(metro>.5?9.3:16.)));
          c*=ao*(1.-.145*dapple);
          if(metro>.5&&world.z>5.99&&world.y>4.5){
            vec2 m=vec2(abs(world.x+5.23),world.y-6.055);
            float leg=max(abs(m.x-.68-.12*m.y)-.119,abs(m.y)-.745);
            float joint=max(abs(m.x*.805-(m.y-.28)*.597-.24)-.123,abs(m.y-.28)-.445);
            c*=.64+.36*smoothstep(-.04,.046,min(leg,joint));
          }
          c*=.77+.23*smoothstep(.15,.83,edgePx);
          c+=.042*(1.-smoothstep(.3,1.3,edgePx));
          if(abs(n.y)>.9)c*=.65;
        }else if(kind==12||kind==18){
          vec2 pave=world.xz/vec2(1.4,.74);
          pave.x+=.5*mod(floor(pave.y),2.);
          float slab=texture2D(grain,(floor(pave)+.5)/512.).r;
          vec2 cell=abs(fract(pave)-.5);
          vec2 lines=(.5-cell)/max(fwidth(pave),vec2(.0001));
          c+=.059*(slab-.5)+.058*dust.r+.061*pits;
          c-=.12*(1.-smoothstep(.0,.83,min(lines.x,lines.y)));
          if(kind==12){
            vec2 position=abs(world.xz)/(metro>.5?vec2(9.3,5.4):vec2(16.,8.));
            float dist=max(position.x,position.y);
            float contact=1.-smoothstep(.96,1.135,dist);
            float leaf=texture2D(park,vec2(.5,.66)+mat2(.008,-.012,.013,.006)*world.xz).g;
            float shade=smoothstep(.99,1.52,dist)*(1.-smoothstep(.17,.48,leaf));
            c*=1.-.39*contact;
            if(metro>.5){
              vec2 post=vec2(repeatAt(world.x+9.2,2.06),world.z-8.1);
              if(world.x<3.6 && world.x> -9.5)c*=1.-.48*gauss(length(post/vec2(.16,.14)));
            }
            c+=.038*texture2D(grain,world.xz*.08).r;
            c*=mix(vec3(1.07,1.05,1.03),vec3(.54,.59,.65),shade);
            c=mix(c,texture2D(park,vec2(sphere(-v).x*2.,.475)).rgb,smoothstep(48.,77.,d));
          }else c*=side*.94+.06;
        }else if(kind==19){
          c=.11+.51*vec3(dot(refl,vec3(.31,.5,.19)))+.27*vec3(.84,.91,.98)+.08*lines+.21*gauss((r.x-.3)/.19);
        }else if(kind==20){
          c*=.87+.16*pits+.19*lines;
          c*=1.-.58*band(repeatAt(world.x,.128),.014);
        }else if(kind==21){
          c*=side*1.12;c+=max(0.,n.y)*.13;
        }else if(kind!=9)c*=side;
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
    const mats=[material(p.color,1,p.matte),material('#343941'),steel,material('#d29a49',4),
      p.core==='ХЦП'?material('#a19e99',2):material('#e2deca',3),material('#d29a49',4),material('#878b8e',5)];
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
  function section(side,depth,span,base,height,zone,key,offset=0){
    const s=state.site, p=state.panel;
    const upright=s.layout?.[zone]??s.vertical;
    const stepX=(upright?p.width:p.length)/1000;
    const stepY=(upright?p.length:p.width)/1000;
    const seam=s.type==='tunnel'?.017:.012;
    const horizontal=side%2===0;
    const sign=side<2?1:-1;
    for(let col=0;col*stepX<span-.001;col++){
      const w=Math.min(stepX,span-col*stepX);
      for(let row=0;row*stepY<height-.001;row++){
        const h=Math.min(stepY,height-row*stepY);
        const id=[key,side,col,row].join('_');
        const mid=-span/2+col*stepX+w/2;
        const center=s.type==='tunnel'?mid-29:mid+offset;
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
      for(const z of [-1.4,-32.4,-63.4]){
        add(black,k*2.08,4.76,z,.81,.62,.152);
        add(dark,k*2.08,5.29,z,.077,.63,.084);
        const green=material('#74ffac',9);
        add(green,k*2.08,4.77,z+.08,.057,.345,.015);
        for(const a of [-1,1])add(green,k*2.08+a*.083,4.68,z+.082,.055,.246,.017).rotation.z=-a*.76;
      }
      const metalPipe=material('#a4a8ae',22);
      for(const x of [1.32,1.52,2.58]){
        add(metalPipe,k*x,5.52,-29,.054,110,.054,fan).rotation.x=Math.PI/2;
      }
      for(let j=-4;j<=13;j++){
        const z=-6.2*j;
        add(black,k*4.493,2.23,z,.027,.56,.076);
        add(lights,k*4.47,2.23,z,.023,.34,.038);
        add(dark,k*2.99,5.57,z,.065,.51,.06);
        add(dark,k*3.13,5.277,z,.313,.019,.067);
      }
      for(const z of [-4,-24,-44,-64]){
        for(const a of [-1,1])add(dark,k*.76,4.96,z+a*1.29,.462,.056,.462,fan).rotation.x=Math.PI/2;
        add(metalPipe,k*.76,4.96,z,.45,2.75,.45,fan).rotation.x=Math.PI/2;
        add(black,k*.76,4.96,z+1.39,.414,.03,.414,fan).rotation.x=Math.PI/2;
        add(steel,k*.76,4.96,z+1.42,.09,.07,.09,fan).rotation.x=Math.PI/2;
        for(let i=0;i<6;i++)add(dark,k*.76,4.96,z+1.413,.054,.775,.043).rotation.z=i*Math.PI/6;
        add(dark,k*.76,5.49,z,.13,.43,1.62);
      }
    }
  }
  // Positions and module pitches in metres. All walls share the picking grid.
  const park=new T.TextureLoader().load(window.plaza.park,update);
  park.wrapS=T.RepeatWrapping;
  const foyer=new T.TextureLoader().load(window.plaza.interior,update);
  common.park={value:park};common.foyer={value:foyer};
  common.metro={value:0};
  for(const mat of materials.values())Object.assign(mat.uniforms,common);
  const walkerMap=new T.TextureLoader().load(window.plaza.walkers,()=>{
    for(const person of people){person.map.image=walkerMap.image;person.map.needsUpdate=true}
    update();
  });
  const people=[[0,365],[415,740],[744,1225],[1230,1536]].map(([a,b])=>{
    const tex=walkerMap.clone();
    tex.colorSpace=T.SRGBColorSpace;
    tex.repeat.set((b-a)/1536,.923);tex.offset.set(a/1536,.048);
    return new T.SpriteMaterial({map:tex,transparent:true,alphaTest:.32});
  });
  const crowd=[],planting=[];
  function pedestrian(i,x,y,z,h){
    if(!renderer)return;
    const sprite=new T.Sprite(people[i]);
    sprite.scale.set(h*people[i].map.repeat.x*1.625,h,1);
    sprite.center.set(.5,0);
    sprite.position.set(x,y,z);
    crowd.push(sprite);scene.add(sprite);
    shade(x,y,z,.92,.6);
    shade(x+.32,y,z-.32,1.43,.57,.72);
  }
  function shade(x,y,z,w,d,angle=0){
    if(!renderer)return;
    const mat=material('#0c0d0e',15);
    mat.transparent=true;mat.depthWrite=false;
    const o=add(mat,x,y+.005,z,w,.002,d);
    o.rotation.y=angle;
  }
  function solid(mat,x1,x2,y1,y2,z1,z2){
    return add(mat,(x1+x2)/2,(y1+y2)/2,(z1+z2)/2,x2-x1,y2-y1,z2-z1);
  }
  // sides: front, right, back, left; positions are signed world coordinates
  function wall(side,pos,a,b,y,h,zone,key){
    const first=tiles.length;
    section(side,pos*(side<2?1:-1),b-a,y,h,zone,key,(a+b)/2);
    const surf=side%2?'x':'z';
    const offset=side<2?-.031:.031;
    const backing=add(black,side%2?pos+offset:(a+b)/2,y+h/2,side%2?(a+b)/2:pos+offset,
      side%2?.022:b-a,h,side%2?b-a:.022);
    backing.userData={side,underlay:true};
    for(let i=first;i<tiles.length;i++)tiles[i].userData.plane=surf;
  }
  function ring(x1,x2,z1,z2,y,h,zone,key){
    wall(0,z2,x1,x2,y,h,zone,key);wall(1,x2,z1,z2,y,h,zone,key);
    wall(2,z1,x1,x2,y,h,zone,key);wall(3,x1,z1,z2,y,h,zone,key);
  }
  function lamp(x,y,z,w=1){
    add(material('#fff2ce',9),x,y,z,w,.034,.054);
  }
  function lobby(x1,x2,y,h,z,kind,side=0){
    const center=(x1+x2)/2,span=x2-x1;
    const o=add(material('#406174',kind),side?z:center,y+h/2,side?center:z,side?.06:span,h,side?span:.06);
    o.userData={side};
    const count=kind===16?4:Math.max(3,Math.round(span/1.82));
    for(let i=0;i<=count;i++){
      const p=x1+i*span/count;
      add(black,side?z:p,y+h/2,side?p:z,side?.135:.05,h,side?.05:.135).userData.side=side;
    }
    for(const t of [y+.035,y+h-.035])add(dark,side?z:center,t,side?center:z,side?.11:span,.07,side?span:.11).userData.side=side;
  }
  const brushed=material('#afb5bc',19),stone=material('#aaa8a1',18),soffit=material('#b88a5f',20);
  function subway(){
    // Recessed entrance, tiled fascia, wraps and contrasting portal.
    const left=-9.3,right=9.3,front=5.4;
    solid(black,left+.05,right-.05,4.55,7.99,-5.35,5.96).userData.underlay=true;
    ring(left,right,-5.4,6,4.48,3.6,0,'fascia');
    solid(dark,left-.028,right+.028,8.08,8.124,-5.426,6.026);
    solid(material('#cbc9c3'),left,right,4.425,4.475,-5.4,6);
    for(let x=-8.55;x<8.9;x+=1.55)lamp(x,4.411,5.72,.47);
    for(const [y,h,zone,key] of [[0,.23,2,'base'],[.23,.67,0,'low'],[.9,.61,1,'accent'],[1.51,2.97,0,'high']]){
      wall(0,front,.6,right,y,h,zone,key);
      wall(0,front,left,-8.6,y,h,zone,key+'l');
      wall(1,right,-5.4,front,y,h,zone,key);
      wall(2,-5.4,left,right,y,h,zone,key);
      wall(3,left,-5.4,front,y,h,zone,key);
    }
    wall(0,front,-8.6,-7.55,0,3.42,1,'portalleft');
    wall(0,front,-.45,.6,0,3.42,1,'portalright');
    wall(0,front,-8.6,.6,3.42,1.06,1,'portal');
    wall(1,-7.55,4.67,front,0,3.42,1,'return');
    wall(3,-.45,4.67,front,0,3.42,1,'return');
    solid(dark,-7.55,-.45,3.37,3.43,4.66,5.41);
    lobby(-7.55,-.45,0,3.39,4.68,16);
    for(let x=-7.55;x<-.5;x+=1.775){
      lamp(x+.885,3.35,5.08,.94);
      for(const sign of [-1,1])add(brushed,x+.887+sign*.063,1.42,4.79,.029,1.26,.035);
    }
    const red=material('#db1f26',21);
    for(const k of [-1,1]){
      add(red,-5.35+k*.68,6.18,6.16,.22,1.48,.24).rotation.z=k*.12;
      add(red,-5.35+k*.31,6.46,6.16,.22,1.01,.24).rotation.z=-k*.64;
    }
    for(let i=0;i<5;i++){
      const x=-8.88+3.09*i;
      add(brushed,x,.473,8.1,.078,.946,.078,fan);
      add(dark,x,.063,8.1,.094,.126,.094,fan);shade(x,0,8.1,.6,.35);
    }
    for(let i=0;i<8;i++)add(stone,-4,.006,6.24+i*.068,8,.014,.038);
    pedestrian(0,-5.17,0,7.42,1.72);pedestrian(3,-3.76,0,6.47,1.8);
    pedestrian(1,-1.04,0,6.98,1.82);
    pedestrian(2,-7.76,0,7.65,1.71);
    shade(0,0,0,25.6,15.9);
  }
  function gallery(){
    // Cantilevered gallery to the left, glazed connector and tall blue auditorium.
    const foot=.72,blue=7.6,corner=16;
    solid(stone,-16,16,0,foot,-8,8);
    for(let i=0;i<5;i++){
      const edge=10.4-.45*i;
      solid(stone,-15.99,9.15,0,.144*(i+1),7.99,edge);
      add(dark,-3.42,.144*(i+1)-.047,edge+.004,25.12,.016,.018);
    }
    // Access ramp and paired handrails.
    add(stone,12.76,.29,9.08,7.23,.14,2.16).rotation.z=-.1;
    for(const z of [8.07,10.06]){
      for(let j=0;j<5;j++)add(brushed,9.16+j*1.79,1.22-j*.18,z,.035,1,.035);
      for(let j of [.55,.99])add(brushed,12.74,.36+j,z,7.23,.04,.04).rotation.z=-.1;
    }
    ring(-16,2.6,-8,8,5.08,7.2,0,'gallery');
    solid(dark,-16.03,2.63,12.28,12.34,-8.03,8.03);
    solid(soffit,-16,2.6,5.014,5.079,-8,8);
    for(let x=-15.3;x<3;x+=2.12)lamp(x,5.002,7.27,.23);
    lobby(-14,2.55,foot,4.3,6.43,17);
    lobby(-8,6.43,foot,4.3,-14,17,3);
    lobby(-8,6.43,foot,4.3,2.55,17,1);
    wall(2,-8,-14,2.6,foot,4.36,0,'rear');
    ring(blue,corner,-8,8,foot,12.4,1,'hall');
    solid(dark,blue-.03,corner+.03,13.12,13.19,-8.03,8.03);
    ring(blue,corner,-8,8,0,foot,2,'base');
    // An inset ribbon window at seating level.
    solid(black,blue+.69,corner-.69,1.01,2.05,8.02,8.118);
    lobby(blue+.76,corner-.76,1.09,.88,8.123,17);
    lobby(2.58,blue,foot,3.94,5.83,16);
    lobby(2.58,blue,4.66,7.14,5.83,11);
    for(const y of [6.65,9.06,11.77])add(black,5.09,y,5.88,5.04,.078,.1);
    lobby(2.58,blue,foot,11.08,-7.94,11,2);
    solid(dark,2.59,blue,11.8,11.92,-8,5.91);
    for(const x of [3.18,6.93])add(dark,x,2.68,5.96,.07,3.9,.08);
    for(let j=0;j<3;j++){
      const r=[.89,.61,.41][j],y=6.01+j*1.48;
      const ringObj=add(material('#ffedbd',9),5.16+j*.07,y,5.94,1,1,1,new T.TorusGeometry(r,.018,6,48));
      ringObj.userData.owned=true;
      ringObj.rotation.x=1.2+j*.24;
    }
    // Folded stainless steel plaza sculpture.
    solid(stone,-13,-10.9,0,.28,10.94,13);
    for(let j=0;j<3;j++){
      const shape=add(brushed,-12+.22*Math.sin(j*4),1.05+j*.77,11.9,.88,1.29,.87,new T.OctahedronGeometry(1));
      shape.userData.owned=true;shape.rotation.set(.12*j,j*.96,.5-j*.41);
    }
    shade(-11.99,0,12,4,3);
    pedestrian(2,-7.3,foot,7.25,1.72);
    pedestrian(0,2.75,foot,7.94,1.69);pedestrian(1,1.78,foot,7.86,1.82);
    pedestrian(3,5.3,foot,6.3,1.79);
    shade(0,0,0,42,23);
  }
  function building(){
    const metro=state.site.type==='metro';
    const air=material('#a0c6ee',10);
    air.side=T.BackSide;
    add(air,0,0,0,1,1,1,sky);
    add(material('#bdbbb4',12),0,-.052,0,120,.1,120);
    if(metro)subway();else gallery();
    if(renderer){
      const size=metro?1:1.55;
      for(const [x,z,height] of [[-14,6,5.4],[-16,10,4.1],[16,1,5],[12,-5,4.2],[15,-9,6.1],
        [-13,-5,6],[-10,-10,5],[-5,-12,6.1],[9,-11,5.9]]){
        const tree=new T.Sprite(foliage);
        tree.scale.set(height*size,height*size,1);
        tree.position.set(x*size,height*.48*size,z*size);
        scene.add(tree);planting.push(tree);
        shade(x*size,0,z*size,height*size,height*size*.48);tree.userData.shadow=objects.at(-1);
      }
    }
  }
  function rebuild(model){
    for(const obj of objects){
      if(obj.userData.owned)obj.geometry.dispose();
    }
    objects.length=tiles.length=layers.length=0;
    crowd.length=planting.length=0;scene.clear();
    if(model)panel(state.panel);
    else if(state.site.type==='tunnel')tunnel();
    else building();
  }
  function draw(s,selected,moving=false){
    state=s;
    const {page,panel:p,site}=s;
    const model=page!=='site', home=page==='home', indoor=site.type==='tunnel';
    const pose=s.views[model?page:site.type];
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const ratio=moving?Math.min(1,Math.sqrt(1000000/(w*h))):!renderer?Math.min(1,Math.sqrt(1000000/(w*h))):Math.min(Math.max(model?1.65:1.45,window.devicePixelRatio||1),2.25,Math.sqrt(4400000/(w*h)));
    const width=Math.round(w*ratio),height=Math.round(h*ratio);
    if(canvas.width!==width||canvas.height!==height){
      if(renderer)renderer.setSize(width,height,false);
      else {canvas.width=width;canvas.height=height}
    }
    const key=JSON.stringify(model?[p.length,p.width,p.face,p.mm,p.core,p.back,p.real,p.color,p.matte,home]:[p.width,p.length,site.type,site.zones,site.paint,site.vertical,site.layout]);
    if(key!==stamp){rebuild(model);stamp=key}
    common.metro.value=site.type==='metro'?1:0;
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
      let targetX=home&&!vertical?.668:.5;
      let targetY=home?(vertical?.57:.404):vertical?.426:.47;
      const tangent=Math.tan(camera.fov*Math.PI/360);
      let fit=0;
      if(!home)for(const x of [-L/2,L/2])for(const z of [-W/2,W/2])for(const y of [-halfHeight,halfHeight]){
        const depth=x*Math.sin(baseYaw)+z*Math.cos(baseYaw);
        const horizontal=x*Math.cos(baseYaw)-z*Math.sin(baseYaw);
        const up=y*Math.cos(basePitch)-depth*Math.sin(basePitch);
        const near=depth*Math.cos(basePitch)+y*Math.sin(basePitch);
        const maxX=home&&!vertical?(horizontal<0?.455:.62):.465;
        const maxY=home?(vertical?.217:.404):vertical?.298:.377;
        fit=Math.max(fit,near+Math.max(Math.abs(up)/maxY,Math.abs(horizontal)/camera.aspect/maxX)/(2*tangent));
      }
      // Fit the projected bounding box to the free area beside the title.
      // Centre its silhouette, including perspective, instead of the model origin.
      if(home){
        const halfW=vertical?.46:.293, halfH=vertical?.213:.338;
        const corners=[];
        for(const x of [-L/2,L/2])for(const z of [-W/2,W/2])for(const y of [-halfHeight,halfHeight]){
          const depth=x*Math.sin(yaw)+z*Math.cos(yaw);
          corners.push([(x*Math.cos(yaw)-z*Math.sin(yaw))/camera.aspect,
            y*Math.cos(pitch)-depth*Math.sin(pitch),
            depth*Math.cos(pitch)+y*Math.sin(pitch)]);
        }
        let lo=Math.hypot(L,W)*.54,hi=lo*80;
        function bounds(distance){
          let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity;
          for(const [x,y,z] of corners){
            const k=1/(2*tangent*(distance-z));
            left=Math.min(left,x*k);right=Math.max(right,x*k);
            top=Math.max(top,y*k);bottom=Math.min(bottom,y*k);
          }
          return {left,right,top,bottom};
        }
        for(let i=0;i<20;i++){
          const mid=(lo+hi)/2, box=bounds(mid);
          if(box.right-box.left>2*halfW||box.top-box.bottom>2*halfH)lo=mid;
          else hi=mid;
        }
        fit=hi;
        const box=bounds(hi);
        targetX-=(box.left+box.right)/2;
        targetY+=(box.top+box.bottom)/2;
      }
      else {
        const depth=Math.abs(L*Math.sin(yaw)/2)+Math.abs(W*Math.cos(yaw)/2);
        const up=halfHeight*Math.cos(pitch)+depth*Math.abs(Math.sin(pitch));
        fit=Math.max(fit,up/(.72*tangent)+depth*Math.cos(pitch)+halfHeight*Math.abs(Math.sin(pitch)));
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
      // Shift lens: keep verticals parallel. Fit front and side to safe margins.
      const metro=site.type==='metro';
      const halfX=metro?9.3:16,halfZ=metro?6:8,high=metro?8.13:13.2;
      camera.fov=metro?40:39;
      const sy=Math.sin(yaw),cy=Math.cos(yaw);
      const elev=(metro?1.87:2.55)+high*(pitch+.12)*1.24;
      const eye=Math.max(1.22,elev);
      const tangent=Math.tan(camera.fov*Math.PI/360);
      const marginY=.355;
      let radius=0;
      const corners=[];
      for(let x of [-halfX,halfX])for(let z of [-halfZ,halfZ]){
        const right=x*cy-z*sy,dep=x*sy+z*cy;
        corners.push([right,dep]);
        radius=Math.max(radius,dep+high/(4*tangent*marginY));
      }
      for(const [x1,d1] of corners)for(const [x2,d2] of corners){
        if(x1<=0||x2>=0)continue;
        const a=1.85*tangent*camera.aspect;
        const b=(x1-x2)/a+d1+d2;
        const c=d1*d2+(x1*d2-x2*d1)/a;
        radius=Math.max(radius,(b+Math.sqrt(Math.max(0,b*b-4*c)))*.5);
      }
      let lx=0,rx=0;
      for(const [x,dep] of corners){
        const off=x/((radius-dep)*2*tangent*camera.aspect);
        lx=Math.min(lx,off);rx=Math.max(rx,off);
      }
      const near=radius-Math.abs(halfX*sy)-Math.abs(halfZ*cy);
      const target=(high*.49-eye)/(2*tangent*near);
      shiftX=-(lx+rx)*.5;
      shiftY=target+.005;
      const distance=radius;
      camera.fov=2*Math.atan(tangent/zoom)*180/Math.PI;
      camera.position.set(distance*sy,eye,distance*cy);
      objects[0].position.copy(camera.position);
      camera.lookAt(0,eye,0);
      shiftX=shiftX*zoom+(pose.x||0);
      shiftY=shiftY*zoom+(pose.y||0);
      if(pose.preset==='entry'||pose.preset==='face'){
        const [fx,fy,fz]=pose.preset==='entry'?(metro?[-4,2.24,5.3]:[4.9,3.8,6]):(metro?[8,3.27,5.4]:[13.8,6.11,8]);
        const depth=radius-fx*sy-fz*cy;
        shiftX=-(fx*cy-fz*sy)*zoom/(depth*2*tangent*camera.aspect)+(pose.x||0);
        shiftY=(fy-eye)*zoom/(depth*2*tangent)+(pose.y||0);
      }
      for(const person of crowd)person.visible=eye<high*1.15&&cy>.05;
      for(const tree of planting){
        const {x,z}=tree.position;
        const visible=x*sy+z*cy<halfZ*.56 || Math.abs(x*cy-z*sy)>halfX*1.21;
        tree.visible=tree.userData.shadow.visible=visible;
      }
      for(const mat of people)mat.color.setScalar(common.light.value);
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
  // Depth buffer for intersecting walls and details in the lightweight renderer.
  let buffer;
  function paintWalls(faces,w,h){
    const pic=ctx.getImageData(0,0,w,h),data=pic.data;
    if(!buffer||buffer.length!==w*h)buffer=new Float64Array(w*h);
    buffer.fill(2);
    for(const {pts,index,color,kind,matte} of faces){
      const rgb=parseInt(color.slice(1),16);
      const brightness=[.79,.96,.53,1.05,.72,.81][index];
      const low=Math.max(0,Math.ceil(Math.min(...pts.map(p=>p[1]))-.5));
      const high=Math.min(h,Math.ceil(Math.max(...pts.map(p=>p[1]))-.5));
      for(let y=low;y<high;y++){
        let left=Infinity,right=-Infinity,z0,z1;
        const line=y+.5;
        for(let i=0;i<pts.length;i++){
          const a=pts[i],b=pts[(i+1)%pts.length];
          if((a[1]<=line)===(b[1]<=line))continue;
          const t=(line-a[1])/(b[1]-a[1]),x=a[0]+(b[0]-a[0])*t,z=a[2]+(b[2]-a[2])*t;
          if(x<left){left=x;z0=z}
          if(x>right){right=x;z1=z}
        }
        if(right<=left)continue;
        const dz=(z1-z0)/(right-left);
        const first=Math.max(0,Math.ceil(left-.5)),last=Math.min(w,Math.ceil(right-.5));
        for(let x=first;x<last;x++){
          const id=y*w+x,z=z0+dz*(x+.5-left);
          if(z>buffer[id])continue;
          buffer[id]=z;
          const joint=kind===1&&(x===first||x===last-1||y===low||y===high);
          const shade=joint?.7:brightness;
          const spec=(kind===1&&!matte?37:0)*Math.max(0,1-Math.abs(x/w+.42*y/h-.69)*5);
          data[4*id]=((rgb>>16)&255)*shade+spec;
          data[4*id+1]=((rgb>>8)&255)*shade+spec;
          data[4*id+2]=(rgb&255)*shade+spec;
        }
      }
    }
    ctx.putImageData(pic,0,0);
  }
  function paintLite(model,indoor){
    const w=canvas.width,h=canvas.height;
    const sky=ctx.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,model?'#151619':indoor?'#45454b':'#6097ca');
    sky.addColorStop(.54,model?'#42464a':indoor?'#b3c5da':'#deecf9');
    sky.addColorStop(1,model?'#131416':'#3e4246');
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    const faces=[];
    const sides=[[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]];
    for(const obj of objects){
      const {kind,color,matte}=obj.material.userData;
      if(!obj.visible||kind===10||kind===15)continue;
      if(obj.geometry.type==='TorusGeometry')continue;
      const base=kind===12?-700:!model&&!indoor&&obj.userData.underlay?-550:
        obj.userData.underlay||kind===7?-440:[11,16,17].includes(kind)&&obj.userData.side!==undefined?-330:0;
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
        faces.push({z:z+base,kind,color,matte,index,pts:projected.map(p=>[(p.x+1)*w/2,(1-p.y)*h/2,p.z])});
      }
    }
    ctx.save();
    const grad=ctx.createLinearGradient(0,0,w,h*.4);
    grad.addColorStop(0,'#0005');grad.addColorStop(.45,'#fff1');grad.addColorStop(.57,'#ffffff70');grad.addColorStop(.68,'#0001');grad.addColorStop(1,'#0004');
    if(!model&&!indoor)paintWalls(faces,w,h);
    else for(const {pts,index,color,kind,matte} of faces.sort((a,b)=>a.z-b.z)){
      ctx.beginPath();
      for(const [x,y] of pts)ctx.lineTo(x,y);
      ctx.closePath();
      ctx.fillStyle=kind===5&&index===2?'#f4f5f2':color;ctx.fill();
      ctx.fillStyle=model&&index!==3&&index!==2?'#0004':kind===1&&!matte?grad:'#0001';ctx.fill();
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
