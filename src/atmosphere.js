// The same moving lamp, fire position and weather drive precipitation, fog and audio.
class Atmosphere {
  constructor(world) {
    const v=value=>({value}),rand=randomStream(78344);
    this.level=0;this.rain=0;this.mode='auto';this.day=1;
    this.world=world;
    const data=new Uint8Array(128*128*4);
    for(let i=0;i<data.length;i++)data[i]=rand()*255;
    const noise=new T.DataTexture(data,128,128);
    noise.wrapS=noise.wrapT=T.RepeatWrapping;
    noise.minFilter=noise.magFilter=T.LinearFilter;noise.needsUpdate=true;
    const u=this.u={
      uNoise:v(noise),uTime:v(0),uRain:v(0),uNight:v(0),uOrigin:v(V()),uWind:v(V()),
      uLamp:v(world.spot.position),uAxis:v(V()),uFire:v(V()),uHeat:v(0),uSpeed:v(V()),
      uInvProjection:v(world.cam.projectionMatrixInverse),uWorld:v(world.cam.matrixWorld),
      uShelter:v(new T.Vector4()),uLength:v(0),uPixels:v(1)
    };
    this.makeRain(world.scene,rand);
    // Reconstruct each ray from the depth buffer. Samples stop on the first
    // visible surface so the glow never covers the roof or leaks through rock.
    if(!world.r.capabilities.isWebGL2&&!world.r.extensions.has('WEBGL_depth_texture'))return;
    const target=this.target=new T.WebGLRenderTarget(1,1,{colorSpace:T.SRGBColorSpace});
    target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
    u.uColor=v(target.texture);u.uDepth=v(target.depthTexture);
    this.pass=new T.Scene();
    this.camera=new T.OrthographicCamera(-1,1,1,-1,0,2);
    const mat=new T.ShaderMaterial({
      uniforms:u,depthWrite:false,depthTest:false,
      vertexShader:`varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:`
        varying vec2 coord;
        uniform mat4 uInvProjection,uWorld;
        uniform sampler2D uColor,uDepth,uNoise;
        uniform vec3 uOrigin,uLamp,uAxis,uFire;
        uniform float uHeat,uTime,uRain,uNight;
        float cone(vec3 p){
          vec3 delta=p-uLamp;
          float t=dot(delta,uAxis),r=1.35+max(0.,t)*.33;
          vec3 off=delta-t*uAxis;
          return smoothstep(-.2,1.,t)*(1.-smoothstep(21.,72.,t))
             *exp(-2.75*dot(off,off)/(r*r));
        }
        void main(){
          vec3 color=texture2D(uColor,coord).rgb;
          float z=texture2D(uDepth,coord).x;
          vec4 view=uInvProjection*vec4(coord*2.-1.,z*2.-1.,1.);
          vec3 delta=mat3(uWorld)*view.xyz/view.w;
          vec3 hit=uOrigin+delta;
          float dist=length(delta),stride=min(dist,80.)/14.;
          vec3 ray=normalize(delta);
          float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
          float haze=0.,light=0.,fire=0.;
          for(int i=0;i<14;i++){
            float t=(float(i)+.15+.7*jitter)*stride;
            vec3 p=uOrigin+t*ray;
            vec2 q=(p.xz+vec2(.53,-.64)*p.y+vec2(.95,.24)*uTime)*.0017;
            float cloud=texture2D(uNoise,q).r*.68+texture2D(uNoise,q*3.2).g*.32;
            float mist=(.11+cloud*cloud*2.45)*exp(-.095*max(0.,p.y-1.));
            float sampleWeight=mist*stride*exp(-t*(.018+uRain*.018));
            haze+=sampleWeight;
            light+=sampleWeight*cone(p);
            vec3 f=p-uFire;
            fire+=sampleWeight/(1.+.25*dot(f,f));
          }
          float fog=1.-exp(-haze*uRain*.018);
          color=mix(color,mix(vec3(.26,.3,.34),vec3(.037,.065,.094),uNight),fog);
          color+=vec3(1.,.73,.39)*light*(.0016+.0078*uRain)*uNight;
          color+=vec3(1.,.24,.035)*fire*uHeat*(.012+.009*uRain);
          // Broken wet highlights in the ballast, brightest at grazing angles.
          if(hit.y<.4 && dist<60. && uRain>.0){
            vec2 q=hit.xz*.036;
            float wet=texture2D(uNoise,q*.26).r;
            float ripple=texture2D(uNoise,q+uTime*.015).g;
            float glint=smoothstep(.34,.81,wet+.22*ripple)*cone(hit+vec3(0.,1.,0.));
            float shine=(1.-smoothstep(19.,53.,dist))*uRain;
            color*=1.-shine*.32;
            color+=vec3(.21,.19,.16)*glint*shine*uNight;
            vec2 cell=hit.xz*2.4;
            vec2 offset=texture2D(uNoise,(floor(cell)+.5)/128.).rb;
            float phase=fract(3.6*uTime+17.*offset.x);
            float ring=abs(length(fract(cell)-.64*offset-.18)-phase*.31);
            float splash=(1.-smoothstep(.004,.038,ring))*pow(1.-phase,2.);
            color+=vec3(.47,.51,.56)*shine*splash*(.08+glint);
          }
          gl_FragColor=vec4(color,1.);
          #include <colorspace_fragment>
        }`
    });
    const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat);
    quad.frustumCulled=false;this.pass.add(quad);
  }
  makeRain(scene,rand){
    // A camera-relative volume of world-anchored drops. Trails are projected
    // along the relative wind, so approaching rain fans out in the cab.
    const count=this.count=23500;
    const g=new T.InstancedBufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0],3));
    g.setIndex([0,1,2,2,1,3]);
    const seeds=new Float32Array(count*4);
    for(let i=0;i<seeds.length;i++)seeds[i]=rand();
    g.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4));
    const mat=new T.ShaderMaterial({
      uniforms:this.u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
      vertexShader:`
        attribute vec4 seed;
        uniform vec3 uOrigin,uLamp,uAxis,uFire,uWind,uSpeed;
        uniform vec4 uShelter;
        uniform float uLength,uTime,uRain,uNight,uHeat,uPixels;
        varying vec3 tint;varying vec2 strip;varying float alpha;
        void main(){
          vec3 span=vec3(46.,26.,46.);
          vec3 wind=uWind+vec3(0.,-17.-9.*seed.w,0.);
          vec3 p=mod(seed.xyz*span+wind*uTime-uOrigin+.5*span,span)-.5*span+uOrigin;
          vec2 roof=p.xz-uShelter.xy;
          float along=dot(roof,uShelter.zw),side=dot(roof,vec2(-uShelter.w,uShelter.z));
          float d=length(p-uOrigin);
          bool station=abs(p.x)<24.3&&p.z>2.5&&p.z<13.&&p.y<6.62;
          if((along>=0.&&along<uLength&&abs(side)<5.9)||station||p.y<.11||d<.8||d>23.){
            gl_Position=vec4(0.,0.,2.,1.);return;
          }
          vec3 v=p-uLamp;
          float t=dot(v,uAxis),r=1.6+.4*max(0.,t);
          float lit=smoothstep(0.,1.7,t)*exp(-2.*dot(v-t*uAxis,v-t*uAxis)/(r*r));
          vec3 f=p-uFire;
          float warmth=uHeat/(1.+.23*dot(f,f));
          strip=position.xy;
          tint=mix(vec3(.52,.63,.73),vec3(.26,.43,.61),uNight)
            +vec3(.9,.68,.41)*lit*uNight+vec3(1.,.35,.08)*warmth;
          alpha=(.115+.185*seed.w+.27*lit)*smoothstep(.8,3.,d)*(1.-smoothstep(12.,23.,d))*uRain;
          vec3 local=(viewMatrix*vec4(p,1.)).xyz;
          vec3 trail=mat3(viewMatrix)*(uSpeed-wind)*(.014+.02*seed.x);
          vec2 tangent=trail.xy*local.z-local.xy*trail.z;
          vec2 across=normalize(vec2(tangent.y,-tangent.x)+vec2(.0001));
          local+=trail*position.y;
          float width=.004+.00075*d;
          float thickness=max(width,-local.z*uPixels);
          alpha*=width/thickness;
          local.xy+=across*position.x*thickness;
          gl_Position=projectionMatrix*vec4(local,1.);
        }`,
      fragmentShader:`
        varying vec3 tint;varying vec2 strip;varying float alpha;
        void main(){
          float falloff=(1.-abs(strip.x))*(1.-strip.y*strip.y);
          gl_FragColor=vec4(tint,alpha*falloff);
          #include <colorspace_fragment>
        }`
    });
    this.drops=new T.Mesh(g,mat);this.drops.frustumCulled=false;this.drops.renderOrder=4;
    scene.add(this.drops);
  }
  update(dt){
    const w=this.world,u=this.u,map=w.active===w.ortho;
    const mode=this.mode==='auto'?['storm','clear','rain','storm','clear'][(this.day-1)%5]:this.mode;
    const active=!['title','lost','won'].includes(w.view)&&(this.mode!=='auto'||w.dark);
    const goal=!active||mode==='clear'?0:mode==='rain'?.52:1;
    this.level=lerp(this.level,goal,1-Math.exp(-dt*1.85));
    if(Math.abs(goal-this.level)<.005)this.level=goal;
    const gust=.91+.07*Math.sin(w.t*.81)+.02*Math.cos(w.t*2.38);
    const intensity=this.level*gust;
    u.uTime.value=w.t;u.uOrigin.value.copy(w.cam.position);
    u.uPixels.value=1.9/(w.r.domElement.height*w.cam.projectionMatrix.elements[5]);
    u.uWind.value.set(6.4,0,-2.7);
    u.uSpeed.value.copy(w.dir).multiplyScalar(['cab','chase'].includes(w.view)?w.velocity||0:0);
    u.uAxis.value.subVectors(w.spot.target.position,w.spot.position).normalize();
    u.uNight.value=w.night;
    u.uLength.value=0;
    const cover=w.path===w.route?w.cover:w.path?{start:10,end:80}:null;
    let shelter=0;
    if(cover){
      const p=w.path.at(cover.start),q=w.path.at(cover.end),n=Rail.distance(p,q);
      const x=(q.x-p.x)/n,z=(q.z-p.z)/n;
      u.uShelter.value.set(p.x,p.z,x,z);u.uLength.value=n;
      const observer=map?w.pos:w.cam.position;
      const d=(observer.x-p.x)*x+(observer.z-p.z)*z;
      shelter=T.MathUtils.smoothstep(Math.min(d,n-d),-1,6);
    }
    this.rain=intensity*(1-shelter*.96);this.shelter=shelter;
    u.uRain.value=this.rain;
    this.drops.visible=!map&&this.rain>.025;
    this.drops.geometry.instanceCount=Math.floor(this.count*(.28+this.level*.72)*(.57+w.quality*.43));
    w.sky.material.uniforms.uRain.value=intensity;
    this.label=goal===0?'无雨':mode==='rain'?'降雨':'暴雨';
  }
  draw(){
    const w=this.world,r=w.r;
    if(!this.target||w.active===w.ortho||w.view==='title'||(w.night<.01&&this.rain<.01)){
      r.render(w.scene,w.active);return;
    }
    this.target.setSize(r.domElement.width,r.domElement.height);
    r.setRenderTarget(this.target);r.render(w.scene,w.cam);
    r.setRenderTarget(null);r.render(this.pass,this.camera);
  }
}

class Wayside {
  constructor(world){
    const {scene,m}=world,rand=randomStream(1738);
    this.world=world;
    const camp=this.camp=new T.Group();scene.add(camp);
    const b=new Batch(m);
    for(let i=0;i<13;i++){
      const a=tau*i/13;
      b.add(UNIT.sphere,'rock',Math.cos(a)*1.03,.16,Math.sin(a)*1.03,.35,.2+rand()*.23,.32,rot(.2,a,rand()));
      if(i%2)b.rod(V(.79*Math.cos(a),.15,.79*Math.sin(a)),V(-.14*Math.sin(a),1.1,.14*Math.cos(a)),.139,'sleep',8);
    }
    b.shade(0,0,4,4);
    for(let i=0;i<5;i++)b.box(1.78,.12+i*.22,.8,1.16,.2,.76,'wood',.12);
    b.box(1.78,1.21,.8,1.22,.15,.8,'iron',.12);
    b.box(1.78,.84,.8,1.2,.18,.8,'stripe',.12);
    b.build(camp,false);
    // Integrate turbulent flames inside a small volume above the log pile.
    const flame=new T.Mesh(new T.BoxGeometry(2.8,3.2,2.8),new T.ShaderMaterial({
      uniforms:world.air.u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`varying vec3 pos;
        void main(){
          pos=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
        }`,
      fragmentShader:`varying vec3 pos;
        uniform sampler2D uNoise;
        uniform float uTime,uRain;
        uniform vec3 uFire;
        void main(){
          vec3 ray=normalize(pos-cameraPosition);
          vec3 p=pos-uFire+vec3(0.,1.4,0.);
          float heat=0.;
          for(int i=0;i<24;i++){
            float h=max(p.y-.12,0.);
            vec2 q=p.xz-vec2(.10+.09*uRain,.035)*h;
            vec2 drift=vec2(.8,-.64)*(h-uTime*2.24);
            vec2 curl=texture2D(uNoise,q*.009+drift*.009).rg-.5;
            q+=curl*(.16+.22*h);
            float n=texture2D(uNoise,q*.034+drift*.015).b
              +.48*texture2D(uNoise,q*.069+drift*.029).g;
            float a=.77-length(q)-.30*h+(.09+.34*h)*(n-.7);
            heat+=smoothstep(.0,.32,a)*smoothstep(0.,.34,p.y)*(1.-smoothstep(1.2,2.75,h));
            p+=ray*.128;
          }
          heat*=.21;
          vec3 rgb=vec3(1.85*heat,.46*heat*heat,.038*heat*heat*heat);
          gl_FragColor=vec4(rgb,1.-smoothstep(43.,128.,distance(pos,cameraPosition)));
          #include <colorspace_fragment>
        }`
    }));
    flame.position.y=1.6;camp.add(flame);
    this.smoke=Array.from({length:7},()=>sprite(camp,m.smoke,0x6a615c,0,0,0,1,0,false));
    this.fireLight=new T.PointLight(0xff8a39,0,19,1.55);this.fireLight.position.y=1.68;camp.add(this.fireLight);
    this.aura=sprite(camp,m.haze,0xff7219,0,1.34,0,10,1);
    this.coals=sprite(camp,m.haze,0xffc757,0,.66,0,4,1);
    const embers=[];
    for(let j=0;j<45;j++)embers.push(rand()-.5,rand()*4,rand()-.5);
    const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(embers,3));
    this.embers=new T.Points(geom,new T.PointsMaterial({map:m.smoke,color:0xffab54,size:.065,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
    camp.add(this.embers);
    this.creature=new T.Mesh(UNIT.sphere,new T.MeshLambertMaterial({color:0x802b1d,flatShading:true}));
    this.creature.scale.set(1.36,1.74,1.36);
    scene.add(this.creature);
    this.creature.visible=camp.visible=false;
  }
  update(dt){
    const w=this.world,t=w.t,u=w.air.u,p=w.route;
    const show=!!p&&w.path===p&&w.active!==w.ortho&&w.dark;
    const fire=p?.fire;
    this.camp.visible=show&&!!fire&&Rail.distance(w.pos,fire)<132;
    u.uHeat.value=this.fireLight.intensity=0;
    if(this.camp.visible){
      this.camp.position.set(fire.x,0,fire.z);
      const a=p.at(fire.stop);
      this.camp.rotation.y=Math.atan2(a.x-fire.x,a.z-fire.z);
      const strength=(.91+.09*Math.sin(12*t)+.056*Math.sin(27*t))*(1-T.MathUtils.smoothstep(Rail.distance(w.pos,fire),96,132));
      this.fireLight.intensity=75*strength;
      u.uFire.value.set(fire.x,1.4,fire.z);u.uHeat.value=strength;
      this.aura.material.opacity=.89*strength;
      this.coals.material.opacity=.91*strength;
      const d=Rail.distance(w.pos,fire);
      this.aura.scale.setScalar(10+d*.116);
      this.smoke.forEach((p,i)=>{
        const age=(t*.38+i/this.smoke.length)%1;
        p.position.set(age*age*(2+w.air.level),1.5+age*4.1,.25*Math.sin(age*5+i));
        p.scale.setScalar(1.1+2.4*age);
        p.material.opacity=.15*Math.sin(age*PI);
      });
      const points=this.embers.geometry.attributes.position;
      for(let i=0;i<points.count;i++){
        const y=(points.getY(i)+dt*(1.2+.4*Math.cos(i)))%4;
        points.setY(i,y);points.setX(i,Math.sin(i*15+t*3)*(.28+y*.13)+y*y*.07);
      }
      points.needsUpdate=true;
    }
    const delta=show?p.ambush-w.travel:0;
    const enemy=this.creature;
    enemy.visible=show&&!w.reversing&&delta>2&&delta<113;
    if(enemy.visible){
      // One unlit-by-default solid per creature. It rushes into the beam, or
      // scrambles uphill when the driver uses the horn.
      const at=p.ambush+clamp((delta-8)*.19,0,14),a=p.at(at),c=p.at(at-2);
      const side=V(a.z-c.z,0,c.x-a.x).normalize();
      const retreat=w.threat==='fled';
      this.escape=retreat?Math.min(1,(this.escape||0)+dt*2.2):0;
      const lateral=retreat?11*this.escape:clamp((delta-35)*.128,0,6.2);
      enemy.position.set(a.x,1.86+.18*Math.sin(t*14),a.z).addScaledVector(side,lateral);
      enemy.rotation.set(.17*Math.cos(t*9),t*2.65,.34*Math.sin(t*8));
      if(this.escape===1)enemy.visible=false;
    }else this.escape=0;
  }
}
