/* Tiny static batching layer and material library. No runtime network requests. */
const T=THREE, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), PI=Math.PI, tau=2*PI;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)), lerp=(a,b,t)=>a+(b-a)*t;
function randomStream(seed) {return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;}
function canvasTexture(width,height,draw) {
  const c=document.createElement('canvas');c.width=width;c.height=height;
  const g=c.getContext('2d');draw(g,width,height);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
}
function materialKit() {
  const m={},rnd=randomStream(3883);
  function mat(name,color,map=null,dims=0,options={}) {
    const b=new T.MeshLambertMaterial({color,map,...options});b.userData.repeat=dims;m[name]=b;return b;
  }
  function basic(name,color,map=null,options={}) {
    const b=new T.MeshBasicMaterial({color,map,...options});m[name]=b;return b;
  }
  function tile(id,n,k) {
    const a=document.getElementById(id),w=a.naturalWidth/n,h=a.naturalHeight/n;
    return canvasTexture(512,512,g=>g.drawImage(a,w*(k%n)+3,h*Math.floor(k/n)+3,w-6,h-6,0,0,512,512));
  }
  const tiles=Array.from({length:9},(_,i)=>tile('surface',3,i));
  const panels=Array.from({length:4},(_,i)=>tile('facade',2,i));
  const names=['brick','slab','metal','rust','wood','wall','tin','gravel','earth'];
  names.forEach((name,i)=>mat(name,[0xffdcc4,0xd2d0c4,0xd2cbc3,0xdfc8b1,0xe5d9c0,0xf7efdd,0xbebbb4,0x9e9186,0xd2c6ad][i],tiles[i],[3.4,4,0,2.5,2.8,5,4,3,7][i]));
  ['panes','door','facade','vent'].forEach((name,i)=>mat(name,0xffffff,panels[i],i===2?9:0));
  const plate=(name,c,t=2,r=0)=>mat(name,c,tiles[t],r);
  plate('iron',0x595659);plate('coal',0x38393a);plate('dark',0x27272a);
  plate('green',0x537068);plate('pillar',0x405054,2,2.5);
  plate('red',0xff4a24);plate('orange',0xff8b31);plate('wine',0xae351e);
  plate('ivory',0xffecb8);plate('cream',0xfffae2);plate('yellow',0xffb638);
  plate('concrete',0x857f77,1,3);plate('sleep',0x665140,4,1.6);
  plate('soot',0x696458,6,3);plate('roof',0x815248,6,4);plate('rock',0x998f75,1,7);
  mat('glass',0x182b2f);mat('black',0x101415);mat('tyre',0x1d1d20);
  mat('silver',0x918e85);mat('lead',0x594841);mat('water',0x5c6152);
  m.red.color.multiplyScalar(1.48);m.ivory.color.multiplyScalar(1.6);m.yellow.color.multiplyScalar(1.5);
  basic('whiteLamp',0xfff3c9);basic('lit',0xffbb56);basic('warning',0xff3311);basic('go',0x88ffdb);
  basic('neon',0xffbc50);basic('redLine',0xff6240);
  const stripe=canvasTexture(256,128,(c,w,h)=>{
    c.fillStyle='#252121';c.fillRect(0,0,w,h);c.fillStyle='#efac38';
    for(let i=-1;i<3;i++) {c.beginPath();const x=i*128;c.moveTo(x,0);c.lineTo(x+64,0);c.lineTo(x+144,h);c.lineTo(x+80,h);c.fill();}
    for(let i=0;i<2100;i++) {c.fillStyle='rgba(54,42,37,'+rnd()*.45+')';c.fillRect(rnd()*w,rnd()*h,rnd()*4,1+rnd()*3);}
  });
  mat('stripe',0xffffff,stripe,.9);
  function sign(name,txt,bg,fg,w=512,h=128,size=76,border=true,lit=false) {
    const t=canvasTexture(w,h,c=>{
      c.fillStyle=bg;c.fillRect(0,0,w,h);c.lineWidth=3;c.strokeStyle=fg;
      if(border)c.strokeRect(6,6,w-12,h-12);
      c.fillStyle=fg;c.textBaseline='middle';c.textAlign='center';c.font='bold '+size+'px "Bahnschrift","Microsoft YaHei",sans-serif';
      c.fillText(txt,w/2,h*.53,w*.92);
      for(let j=0;j<w*h/70;j++){c.fillStyle='rgba(22,12,4,'+rnd()*.4+')';c.fillRect(rnd()*w,rnd()*h,rnd()*3,1+rnd()*3);}
    });
    const b=mat(name,0xffffff,t);
    if(lit){b.emissiveMap=t;b.emissive.setRGB(.34,.34,.32);}
  }
  sign('id','D - 07','#231e1c','#fff0cb',512,128,104,true,true);
  sign('fleet','D-07','#a12e19','#fff2d5',384,146,112,false,true);
  sign('stn','雾  谷  站   |   07','#163233','#f7eed7',768,162,100,true,true);
  sign('bay','1','#183232','#f5e8c1',180,180,143,true,true);
  sign('danger','⚠   毒 雾 封 锁 区','#cf952a','#241c16',512,150,64);
  sign('board','列 车 调 度   /   07','#20231f','#edc77f',640,128,62,true,true);
  sign('arrow','←   北 线','#153339','#fff1d1',384,128,73,true,true);
  sign('med','+','#dad4bf','#a10800',128,128,155,false);
  sign('tunnel','北 线    0 1','#1a262b','#eedbb4',512,128,78,true,true);
  sign('north','北  线   |   接 应 站','#1e4037','#fff4d2',768,162,96,true,true);
  sign('exitLamp','闸 门 已 锁','#100e0d','#ff5223',512,112,74,true,true);
  sign('openLamp','允 许 通 行','#0d1717','#89ffd3',512,112,74,true,true);
  sign('cargo','检  修  库','#40231c','#f9e1b4',512,128,79,true,true);
  sign('screen','07  ▸  ONLINE','#071d1a','#68fdcb',512,244,62,true,true);
  const pine=new T.Texture(document.getElementById('pine'));pine.needsUpdate=true;pine.colorSpace=T.SRGBColorSpace;
  mat('pine',0xe3e5df,pine,0,{side:T.DoubleSide,alphaTest:.55});
  m.pine.color.multiplyScalar(1.35);
  const clump=canvasTexture(256,128,c=>{
    for(let i=0;i<320;i++) {
      const x=rnd()*248,y=123-rnd()*(116-Math.abs(125-x)*.28),d=(rnd()-.5)*50;
      c.strokeStyle=['#6f653d','#89794e','#b99961','#565232','#b7a976','#514b2d'][Math.floor(rnd()*6)];
      c.lineWidth=rnd()*3+1;c.beginPath();c.moveTo(x,128);c.quadraticCurveTo(x+d*.7,lerp(y,128,.4),x+d,y);c.stroke();
      if(i%4===1)c.fillRect(x+d,y,3,8);
    }
  });
  mat('grass',0xd0bb9d,clump,0,{side:T.DoubleSide,alphaTest:.49});
  function radial(stops) {
    return canvasTexture(128,128,g=>{
      const r=g.createRadialGradient(64,64,0,64,64,64);
      stops.forEach(([p,a])=>r.addColorStop(p,'rgba(255,255,255,'+a+')'));
      g.fillStyle=r;g.fillRect(0,0,128,128);
    });
  }
  basic('shadow',0x100f0c,radial([[0,.76],[.45,.58],[.76,.25],[1,0]]),{transparent:true,depthWrite:false});
  basic('shade',0x11100b,radial([[0,.48],[.6,.22],[1,0]]),{transparent:true,depthWrite:false});
  m.haze=radial([[0,1],[.04,.9],[.14,.47],[.33,.2],[.63,.065],[1,0]]);
  m.smoke=radial([[0,.95],[.28,.8],[.62,.41],[1,0]]);
  return m;
}
const UNIT={
  cube:new T.BoxGeometry(),flat:new T.PlaneGeometry(),sphere:new T.IcosahedronGeometry(1,0)
};
function cylinder(k=10) {return UNIT[k]||(UNIT[k]=new T.CylinderGeometry(1,1,1,k));}
const qUp=V(0,1,0),vTmp=V(),mTmp=new T.Matrix4(),nTmp=new T.Matrix3();
function rot(a=0,b=0,c=0){return new T.Quaternion().setFromEuler(new T.Euler(a,b,c,'YXZ'));}
class Batch {
  constructor(materials){this.m=materials;this.dx=0;this.dz=0;this.buckets=new Map();}
  add(geo,mat,x,y,z,sx,sy,sz,quat) {
    const material=this.m[mat];
    if(!material)throw Error('Missing material '+mat);
    let bucket=this.buckets.get(material);
    if(!bucket){bucket={p:[],n:[],u:[],i:[]};this.buckets.set(material,bucket);}
    const {p,n,u,i}=bucket,offset=p.length/3;
    const {position,normal,uv}=geo.attributes,idx=geo.index;
    mTmp.compose(V(x+this.dx,y,z+this.dz),quat||new T.Quaternion(),V(sx,sy,sz));nTmp.getNormalMatrix(mTmp);
    const period=material.userData.repeat;
    for(let j=0;j<position.count;j++) {
      vTmp.fromBufferAttribute(position,j).applyMatrix4(mTmp);p.push(vTmp.x,vTmp.y,vTmp.z);
      vTmp.fromBufferAttribute(normal,j).applyNormalMatrix(nTmp);n.push(vTmp.x,vTmp.y,vTmp.z);
      let a=1,b=1;
      if(period) {
        a=(Math.abs(normal.getX(j))>.7?sz:sx)/period;b=(Math.abs(normal.getY(j))>.7?sz:sy)/period;
        if(geo!==UNIT.cube){a=sx/period;b=sy/period;}
      }
      u.push(uv.getX(j)*a,uv.getY(j)*b);
    }
    if(idx){for(let j=0;j<idx.count;j++)i.push(idx.getX(j)+offset);}
    else {for(let j=0;j<position.count;j++)i.push(j+offset);}
  }
  box(x,y,z,w,h,d,mat,ry=0,rz=0,rx=0){this.add(UNIT.cube,mat,x,y,z,w,h,d,rot(rx,ry,rz));}
  plane(x,y,z,w,h,mat,ry=0,rx=0,rz=0){this.add(UNIT.flat,mat,x,y,z,w,h,1,rot(rx,ry,rz));}
  cyl(x,y,z,r,h,mat,n=12,rx=0,rz=0){this.add(cylinder(n),mat,x,y,z,r,h,r,rot(rx,0,rz));}
  rod(a,b,r,mat,k=6){
    const delta=b.clone().sub(a),h=delta.length();if(h<.0001)return;
    const p=a.clone().lerp(b,.5);
    this.add(cylinder(k),mat,p.x,p.y,p.z,r,h,r,new T.Quaternion().setFromUnitVectors(qUp,delta.normalize()));
  }
  shade(x,z,w,d,y=.017,mat='shadow',ry=0){this.plane(x,y,z,w,d,mat,ry,-PI/2);}
  glowPlane(x,y,z,w,d,mat,ry=0){this.plane(x,y,z,w,d,mat,ry,-PI/2);}
  build(parent,shadows=true){
    const group=new T.Group();parent.add(group);
    for(const [mat,a] of this.buckets) {
      const g=new T.BufferGeometry();g.setIndex(a.i);
      g.setAttribute('position',new T.Float32BufferAttribute(a.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(a.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(a.u,2));
      const mesh=new T.Mesh(g,mat);
      mesh.castShadow=shadows&&!mat.isMeshBasicMaterial&&mat!==this.m.grass;mesh.receiveShadow=!mat.isMeshBasicMaterial;
      group.add(mesh);
    }
    this.buckets.clear();return group;
  }
}
function disposeGeometry(group){ if(!group)return;group.traverse(o=>{if(o.geometry)o.geometry.dispose();});group.removeFromParent(); }
function sprite(parent,map,color,x,y,z,dimension,opacity=.8,add=true) {
  const s=new T.Sprite(new T.SpriteMaterial({map,color,opacity,transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending}));
  s.position.set(x,y,z);s.scale.setScalar(dimension);parent.add(s);return s;
}
function seededSky(){
  const shader=new T.ShaderMaterial({
    side:T.BackSide,fog:false,depthWrite:false,
    uniforms:{uNight:{value:0},uRain:{value:0},uTime:{value:0}},
    vertexShader:'varying vec3 dir; void main(){ dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:[
      'varying vec3 dir; uniform float uNight;uniform float uRain;uniform float uTime;',
      'float rnd(vec2 i){ vec3 p=fract(vec3(i.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}',
      'float noise(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rnd(a),rnd(a+vec2(1.,0.)),f.x),mix(rnd(a+vec2(0.,1.)),rnd(a+1.),f.x),f.y);}',
      'void main(){vec3 p=normalize(dir);float h=max(.0,p.y);vec2 v=p.xz/(h+.07)*2.+vec2(.004*uTime,0.);',
      'float n=.51*noise(v)+.25*noise(v*2.3)+.14*noise(v*5.)+.065*noise(v*12.7)+.035*noise(v*29.);',
      'float cloud=smoothstep(.27,.78,n);float sun=max(dot(p,normalize(vec3(.24,.256,-.94))),0.);',
      'vec3 day=mix(vec3(.77,.745,.63),vec3(.24,.36,.45),smoothstep(.0,.58,h));',
      'day+=vec3(.48,.43,.39)*cloud-vec3(.24,.21,.17)*smoothstep(.41,.72,n);',
      'day+=vec3(1.,.69,.3)*(.44*pow(sun,10.)+1.5*pow(sun,490.)+smoothstep(.9993,.9996,sun));',
      'day=mix(day,mix(vec3(.32,.39,.44),vec3(.07,.11,.17),smoothstep(.0,.6,h))+cloud*.11,uRain);',
      'float moon=max(dot(p,normalize(vec3(-.89,.24,-.46))),0.);',
      'vec3 ng=mix(vec3(.024,.047,.082),vec3(.001,.003,.012),smoothstep(.0,.58,h))+cloud*vec3(.007,.013,.020);',
      'float stars=smoothstep(.997,1.,rnd(floor(p.xz/(.09+h)*420.)))*smoothstep(.04,.48,h);',
      'ng+=(vec3(.51,.68,.87)*(.08*pow(moon,32.)+.18*pow(moon,380.)+smoothstep(.99942,.9996,moon))+stars*.38)*(1.-cloud*.75);',
      'ng=mix(ng,vec3(.016,.029,.046)*(.43+.85*cloud+max(0.,1.-h*4.)*.6),uRain);',
      'gl_FragColor=vec4(mix(day,ng,uNight),1.);',
      '#include <colorspace_fragment>',
      '}'].join('\n')
  });
  const sky=new T.Mesh(new T.SphereGeometry(540,40,22),shader);sky.frustumCulled=false;sky.renderOrder=-100;return sky;
}
