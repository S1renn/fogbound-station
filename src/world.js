class Valley {
  constructor(canvas) {
    this.canvas=canvas;this.m=materialKit();this.scene=new T.Scene();
    this.r=new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:true});
    this.r.shadowMap.enabled=true;this.r.shadowMap.type=T.PCFSoftShadowMap;this.r.shadowMap.autoUpdate=false;
    this.r.shadowMap.needsUpdate=true;
    this.cam=new T.PerspectiveCamera(62,1,.06,625);this.ortho=new T.OrthographicCamera(-200,200,135,-135,1,780*Rail.scale);
    this.active=this.cam;this.scene.fog=new T.FogExp2(0xc3bda7,.009);
    this.hemi=new T.HemisphereLight(0xfffaff,0xbbada2,1.85);
    this.sun=new T.DirectionalLight(0xffdfab,2.25);
    this.sun.position.set(-23,44,-32);this.sun.castShadow=true;
    const shadow=this.sun.shadow;
    Object.assign(shadow.camera,{left:-36,right:36,bottom:-32,top:32,near:.25,far:125});
    shadow.camera.updateProjectionMatrix();shadow.mapSize.set(2048,2048);shadow.bias=-.00036;shadow.normalBias=.025;shadow.radius=2;
    this.sky=seededSky();
    this.scene.add(this.sun,this.sun.target,this.hemi,this.sky);
    this.flares=[];this.stacks=[];this.crates={};this.puffs=[];this.sparks=[];
    this.spot=new T.SpotLight(0xffe1b2,0,93,.59,.73,1.31);
    this.fill=new T.PointLight(0xffd291,0,12,1.38);
    this.scene.add(this.spot,this.spot.target,this.fill);
    this.player={x:-15.2,z:7.26,yaw:-1.094,pitch:.018,bob:0};
    this.view='platform';this.chart={angle:0,zoom:1,x:0,z:0,top:0,bottom:0};
    this.night=0;this.dark=false;this.far=false;this.lit=false;this.t=0;this.quality=1;
    this.ray=new T.Raycaster();this.ground=new T.Plane(V(0,1,0),0);
    buildValley(this);
    const trainMaterials={...this.m};
    this.bulbs=['whiteLamp','lit','warning','go','neon','redLine'].map(key=>{
      const m=this.m[key];trainMaterials[key]=m.clone();
      return {m,color:m.color.clone()};
    });
    this.signs=Object.values(this.m).filter(m=>m.emissiveMap);
    this.train=locomotive(this.scene,trainMaterials);
    this.air=new Atmosphere(this);
    this.wayside=new Wayside(this);
    this.createWeather();this.resize();
    this.pose(null,0,false);
  }
  resize(){
    const w=innerWidth,h=innerHeight;
    this.w=w;this.h=h;
    this.r.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(2200000/(w*h)))*this.quality);
    this.r.setSize(w,h,false);this.cam.aspect=w/h;this.cam.updateProjectionMatrix();
    this.r.shadowMap.needsUpdate=true;
  }
  createWeather(){
    const rand=randomStream(140);
    const puff=(x,y,z,s,life,kind)=>{
      const obj=sprite(this.scene,this.m.smoke,kind==='fog'?0xc1c1ad:0x635e58,x,y,z,s,.35,false);
      this.puffs.push({obj,x,y,z,s,life,kind,q:rand(),phase:rand()});
    };
    for(let j=0;j<20;j++)puff(0,0,0,1.45,4.4,'steam');
    for(let j=0;j<30;j++)puff(rand()*242-121,rand()*7,rand()*172-86,rand()*21+23,27,'fog');
    for(const p of this.stacks.slice(0,4))for(let j=0;j<7;j++)puff(p.x,p.y,p.z,9,12,'ash');
    const pts=[];
    for(let j=0;j<900;j++)pts.push(rand()*60-30,rand()*22,rand()*60-30);
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    this.dust=new T.Points(geo,new T.PointsMaterial({size:.037,color:0xffffd7,transparent:true,opacity:.49,depthWrite:false}));
    this.scene.add(this.dust);
  }
  weather(dt){
    const map=this.active===this.ortho;
    for(const p of this.puffs){
      let t=p.phase=(p.phase+dt/p.life)%1;
      const obj=p.obj;obj.visible=!map;
      if(map)continue;
      const v=Math.sin(PI*t);
      if(p.kind==='steam'){
        if(t<.043||p.root===undefined)p.root=this.train.localToWorld(V(-1.17,4.86,0));
        obj.position.copy(p.root);obj.position.y+=t*(4.28+p.q);obj.position.x+=t*t*4+p.q*.25;
        obj.position.z+=t*(.45+p.q);obj.scale.setScalar(.82+p.s*t*2.49);obj.material.opacity=v*(1-t)*.36*(1-this.night*.72);
      } else if(p.kind==='fog'){
        obj.position.set(p.x+32*t,p.y+1.24*t,p.z+7*t);obj.scale.set(p.s*1.63,p.s*.43,1);obj.material.opacity=v*.19*(1-this.night);
      } else {
        obj.position.set(p.x+12*t*t,p.y+23*t,p.z+p.q*3);obj.scale.setScalar(p.s*t+6);obj.material.opacity=v*.35*(1-this.night);
      }
    }
    this.dust.visible=!map&&this.night<.5&&this.air.level<.1;this.dust.position.set(this.train.position.x+6*Math.sin(this.t*.17),Math.cos(this.t*.43)-3,this.train.position.z);
  }
  track(route){
    disposeGeometry(this.rails);
    this.route=route;
    this.rails=route&&!route.error?drawRail(this.scene,this.m,route,24):null;
    this.scatter(route&&!route.error?route:null);this.r.shadowMap.needsUpdate=true;
  }
  pose(path,travel,reversing) {
    this.travel=travel;this.reversing=reversing;this.path=path;
    const a=path?path.at(travel):{x:0,z:0},p=path?path.at(travel-3.5):a,q=path?path.at(travel+3.5):{x:-1,z:0};
    this.train.position.set(a.x,0,a.z);
    const dir=V(q.x-p.x,0,q.z-p.z).normalize();
    if(!dir.lengthSq())dir.set(0,0,-1);
    this.train.rotation.y=Math.atan2(dir.z,-dir.x);
    this.dir=dir.multiplyScalar(reversing?-1:1);this.pos=this.train.position;
    this.spot.position.copy(this.pos).addScaledVector(this.dir,7.15);this.spot.position.y=2.7;
    this.spot.target.position.copy(this.pos).addScaledVector(this.dir,30);this.spot.target.position.y=.2;
    if(path){
      const ahead=path.at(travel+(reversing?-30:30));
      if(Rail.distance(a,ahead)>23){
        this.spot.target.position.x=lerp(this.spot.target.position.x,ahead.x,.73);
        this.spot.target.position.z=lerp(this.spot.target.position.z,ahead.z,.73);
      }
    }
    this.fill.position.copy(this.pos).addScaledVector(this.dir,8);this.fill.position.y=2.9;
  }
  updateLight(){
    const t=this.night,map=this.active===this.ortho;
    const rain=this.air.rain,moon=1-this.air.shelter*.935;
    this.scene.fog.density=map?0:lerp(.0096,.012,t)+rain*.0095;
    this.scene.fog.color.set(0xd3cbb5).lerp(new T.Color(0x9cadaf),rain).lerp(new T.Color(0x24364a).multiplyScalar(moon),t);
    this.hemi.color.set(0xe1ebff).lerp(new T.Color(0x81b2e4),t);
    this.hemi.groundColor.set(0xc6b394).lerp(new T.Color(0x303f5d),t);
    this.hemi.intensity=lerp(map?2.34:2.11,map?1.45:.43*moon,t);
    this.sun.color.set(0xffe1a9).lerp(new T.Color(0x6291cd),t);
    this.sun.intensity=lerp(2.58*(map?1:1-rain*.75),map?.7:.37*moon*(1-rain*.53),t);
    this.sky.material.uniforms.uNight.value=t;this.sky.material.uniforms.uTime.value=this.t;
    this.sky.position.copy(this.active.position);
    this.sky.visible=!map;this.scene.background=map?new T.Color(0x313c35):null;
    this.m.grass.color.set(0xd0bb9d).multiplyScalar(lerp(1,.19,t));
    this.spot.intensity=map?0:640*t;this.fill.intensity=map?0:13*t;
    const remaining=1-T.MathUtils.smoothstep(t,.42,.83);
    for(const {m,color} of this.bulbs)m.color.copy(color).multiplyScalar(.001+.999*remaining);
    for(const m of this.signs)m.emissiveIntensity=remaining;
    this.flares.forEach((p,i)=>{
      p.visible=!map&&remaining>0;p.material.opacity=remaining*(.5+.46*t)*(i===2?.93+.07*Math.cos(this.t*25):1);
    });
    this.train.userData.lights.forEach(o=>o.material.opacity=.77+.23*t);
  }
  setView(view){
    this.approach=view==='camp'&&this.view==='cab'&&!this.still?
      {pos:this.cam.position.clone(),rot:this.cam.quaternion.clone(),start:this.t}:null;
    this.view=view;this.active=view==='map'?this.ortho:this.cam;this.setCamera();
  }
  siteCamera(){
    const {cam,site}=this, narrow=this.w<740;
    const angles={
      radio:[-123,8,-35,-145,10,-68],power:[112,9,-40,140,9,-71],
      clinic:[-115,6,44,-132,4,74],shop:[121,6,44,139,5,72],
      exit:[-9,6,-79,0,6,-110]
    };
    const [x,y,z,tx,ty,tz]=angles[site];
    const loc=Rail.sites[site],factor=1-1/Rail.scale;
    const dx=loc.x*factor,dz=loc.z*factor;
    cam.position.set(x+dx,y,z+dz);cam.lookAt(tx+dx,ty,tz+dz);
    this.spot.target.position.set(loc.x,4,loc.z+(loc.z<0?-13:10));
    if(narrow)cam.rotateX(-.25);
    else cam.rotateY(-Math.atan(Math.min(.44,220/this.h)));
  }
  setCamera(){
    const {cam,ortho,chart,player:p,dir,pos}=this;
    if(this.active===ortho){
      const a=chart.angle,aspect=this.w/this.h;
      const extent=Math.max(114*this.h/Math.max(100,this.h-chart.top-chart.bottom),195/aspect)*Rail.scale/chart.zoom;
      Object.assign(ortho,{top:extent,bottom:-extent,left:-extent*aspect,right:extent*aspect});
      const z=chart.z-9*Rail.scale+(chart.bottom-chart.top)*extent*1.098/this.h;
      ortho.position.set(chart.x+Math.sin(a)*154*Rail.scale,340*Rail.scale,z+Math.cos(a)*154*Rail.scale);
      ortho.lookAt(chart.x,0,z);ortho.updateProjectionMatrix();
    }else if(this.view==='title'||this.view==='lost'){
      const portrait=this.w/this.h<1.1;
      const sway=this.still?0:Math.sin(this.t*.17);
      cam.position.set(-14.45+.12*sway,2.38+.034*sway,7.26);
      cam.rotation.set(portrait?.14:.077,portrait?-1.015:-.785+.008*sway,0,'YXZ');
    }else if(this.view==='won'){
      cam.position.set(7.4,2.54,Rail.sites.exit.z-117);
      cam.lookAt(this.w/this.h<1.1?1:5.55,3.3,Rail.sites.exit.z-99);
    }else if(this.view==='camp'){
      const f=this.route.fire;
      const target=V(f.x,1.19,f.z);
      const offset=dir.clone().multiplyScalar(-5.55).addScaledVector(V(dir.z,0,-dir.x),-f.side*2.2);
      offset.applyAxisAngle(qUp,clamp(this.lookYaw||0,-.67,.67));
      cam.position.copy(target).add(offset);
      cam.position.y=2.24+clamp(this.lookPitch||0,-.44,.52)*2.4;
      cam.lookAt(target);
      if(this.w<740)cam.rotateX(-.25);
      else cam.rotateY(-Math.atan(Math.min(.44,220/this.h)));
      if(this.approach){
        const left=1-T.MathUtils.smoothstep(this.t-this.approach.start,0,.92);
        cam.position.lerp(this.approach.pos,left);
        cam.quaternion.slerp(this.approach.rot,left);
        if(left===0)this.approach=null;
      }
    }else if(this.view==='site'){
      this.siteCamera();
    }else if(this.view==='platform'){
      cam.position.set(p.x,2.77+Math.sin(p.bob)*.033,p.z);cam.rotation.set(p.pitch,p.yaw,0,'YXZ');
    }else {
      const cab=this.view==='cab',offset=V(dir.z,0,-dir.x);
      const a=this.lookYaw||0,look=dir.clone().applyAxisAngle(V(0,1,0),a);
      if(cab){
        cam.position.copy(pos).addScaledVector(dir,7.08);cam.position.y=3.87+(this.still?0:Math.sin(this.t*15)*.027);
        cam.lookAt(cam.position.clone().addScaledVector(look,14).add(V(0,-2.65+(this.lookPitch||0)*14,0)));
      }else{
        const side=this.path?.side||1;
        const behind=this.travel-(this.reversing?-1:1)*17;
        const p=this.path?.at(behind);
        if(p && behind>0 && behind<this.path.length){
          const tail=V(p.x,0,p.z).sub(pos).normalize().applyAxisAngle(V(0,1,0),a);
          cam.position.copy(pos).addScaledVector(tail,17);
        }else cam.position.copy(pos).addScaledVector(look,-17);
        const zone=this.cover;
        const inside=zone?T.MathUtils.smoothstep(Math.min(behind-zone.start,zone.end-behind),-31,-14):0;
        cam.position.addScaledVector(offset,side*(this.reversing?-1:1)*5.3*(1-inside));
        if(inside>0&&p)cam.position.lerp(V(p.x,0,p.z),inside);
        cam.position.y=lerp(11.8+(this.lookPitch||0)*8,5.81,inside);
        cam.lookAt(pos.clone().addScaledVector(dir,3.8).add(V(0,1.5,0)));
      }
    }
    const fov=['title','won','lost'].includes(this.view)?clamp(2*Math.atan(.865*this.h/this.w)*180/PI,47,82):62;
    if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix();}
    this.active.updateMatrixWorld();
  }
  project(p,y=.4){
    const q=V(p.x,y,p.z).project(this.active);return {x:(q.x*.5+.5)*this.w,y:(.5-.5*q.y)*this.h};
  }
  cast(x,y){
    this.ray.setFromCamera({x:x/this.w*2-1,y:1-y/this.h*2},this.active);
    const q=this.ray.ray.intersectPlane(this.ground,V());return q&&{x:q.x,z:q.z};
  }
  step(dt){
    this.t+=dt;this.night=this.view==='title'?.46:clamp(this.night+(this.dark?1:-1)*dt*.81,0,1);
    this.setCamera();this.air.update(dt);this.wayside.update(dt);this.weather(dt);this.updateLight();
    this.air.draw();
  }
}
