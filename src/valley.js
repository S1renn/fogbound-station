function buildValley(world) {
  const {scene,m}=world,b=new Batch(m),rand=randomStream(7047);
  const box=(...args)=>b.box(...args),cyl=(...args)=>b.cyl(...args),plane=(...args)=>b.plane(...args),rod=(...args)=>b.rod(...args);
  const shine=(x,y,z,size=1.8,color=0xffa041)=>world.flares.push(sprite(scene,m.haze,color,x,y,z,size,.62));
  function wire(a,d,dip,r=.028){
    let prev=a;
    for(let i=1;i<=12;i++){const t=i/12,p=a.clone().lerp(d,t);p.y-=4*dip*t*(1-t);rod(prev,p,r,'black',5);prev=p;}
  }
  function crate(x,y,z,size=1) {
    box(x,y+size*.5,z,size,size,size,'wood');
    for(let a of [-.43,.43]) {
      box(x+size*a,y+size*.5,z,size*.105,size*1.02,size*1.05,'sleep');
      box(x,y+size*.5,z+a*size,size*1.016,size*1.025,size*.102,'sleep');
    }
    box(x,y+.5*size,z-.503*size,size*1.25,.12*size,.058,'wood',0,.78);
    b.shade(x,z,2*size,1.8*size,y+.014);
  }
  function barrel(x,y,z) {
    cyl(x,y+.525,z,.365,1.05,'rust',16);for(let h of [.06,.36,.7,1])cyl(x,y+h,z,.38,.06,'iron',16);
    cyl(x,y+.74,z,.371,.205,'wine',16);b.shade(x,z,1.7,1.7,y+.011);
  }
  function pole(x,z,h=9.6){
    cyl(x,h/2,z,.134,h,'wood',8);
    for(let y of [h-.32,h-1.14]) {
      box(x,y,z,.14,.135,3.7,'wood');
      for(let a of [-1.59,-.9,.9,1.59])cyl(x,y+.16,z+a,.091,.31,'ivory',6);
    }
    for(let a of [-1,1])rod(V(x,h-2.3,z),V(x,h-1.14,z+a*1.43),.054,'iron');
    b.shade(x,z,2,2);
  }
  function flood(x,z,h,s=1){
    cyl(x,h*.5,z,.15,h,'concrete');cyl(x,.72,z,.33,1.46,'iron');
    rod(V(x,h-.84,z),V(x+1.14*s,h+.54,z),.088,'iron');
    box(x+1.83*s,h+.5,z,1.43,.13,.16,'iron');
    box(x+2.36*s,h+.38,z,1.04,.26,.6,'dark');box(x+2.36*s,h+.218,z,.87,.07,.47,'whiteLamp');
    shine(x+2.36*s,h+.1,z,3.3);
  }
  function signal(x,z,reverse){
    cyl(x,2.86,z,.119,5.68,'ivory');cyl(x,.86,z,.165,1.8,'coal');
    box(x,5.31,z,.46,2.55,.84,'black');
    for(let j=0;j<3;j++){
      const h=6.08-j*.75;
      cyl(x+reverse*.26,h,z,.29,.2,'coal',12,0,PI/2);
      cyl(x+reverse*.37,h,z,.216,.05,j===0?'warning':'glass',14,0,PI/2);
      box(x+reverse*.43,h+.29,z,.49,.084,.64,'black',0,-reverse*.1);
    }
    shine(x+reverse*.47,6.08,z,2.45,0xff2609);
    box(x,3.04,z,.39,.46,.56,'ivory');b.shade(x,z,2.3,2.3);
  }
  // Raised concrete platform, drainage kerb and weather canopy.
  box(0,.49,7.42,48,1,10.6,'concrete');box(0,.993,7.42,48.27,.158,10.79,'slab');
  box(0,1.08,2.8,48.1,.014,.153,'yellow');box(0,1.082,2.22,48.1,.02,.325,'stripe');
  for(let x=-21;x<24;x+=3)box(x,1.079,3.18,1.56,.009,.056,'ivory');
  for(const x of [-23,-14,-5,4,13,22]){
    box(x,3.74,8.8,.3,5.35,.32,'pillar');box(x,1.61,8.8,.54,1.05,.56,'concrete');
    box(x,2.28,8.8,.32,.36,.34,'yellow');box(x,2.6,8.8,.32,.265,.34,'coal');
    for(let u of [-1,1])rod(V(x,4.41,8.8),V(x+u*1.88,6.1,8.8),.102,'pillar');
    rod(V(x,4.18,8.8),V(x,6.05,4.75),.123,'pillar');
    box(x,6.12,7.7,.24,.33,10.16,'pillar');
    box(x,5.89,4.55,.26,.23,2.11,'iron');box(x,5.756,4.55,.19,.06,1.98,'whiteLamp');
    shine(x,5.57,4.8,2.65);
    b.shade(x,8.8,2.32,2.11,1.084);
  }
  for(let z of [3.04,5.1,8.8,11.82])box(0,6.31,z,48.11,.23,.19,'pillar');
  box(0,6.53,7.59,48.62,.21,10.21,'soot');box(0,6.42,2.49,48.6,.44,.18,'iron');
  box(0,6.54,2.39,48.6,.09,.03,'rust');
  for(const x of [-6.5,10.5]){
    for(let z of [4.48,7.81])cyl(x,5.76,z,.052,1.21,'iron');
    box(x,5.01,6.17,.17,1.015,4.61,'dark');
    plane(x-.09,5.01,6.17,4.49,.936,'stn',-PI/2);plane(x+.09,5.01,6.17,4.49,.936,'stn',PI/2);
    box(x,5.59,6.17,.34,.13,4.87,'green');box(x-.16,5.53,6.17,.13,.04,4.51,'whiteLamp');
  }
  for(let x of [-19,1.4,20]){
    cyl(x,5.76,4,.043,1.1,'iron');box(x,4.91,4,.15,1.21,1.21,'coal');
    for(let s of [-1,1])plane(x+s*.082,4.91,4,1.15,1.15,'bay',s*PI/2);
  }
  box(0,5,17.4,47.93,10,10.5,'brick');box(0,2.84,12.03,47.92,4.75,.39,'wall');
  box(0,5.28,12.06,48,.25,.57,'green');box(0,10.18,17.4,48.41,.36,10.99,'concrete');
  for(let x=-21;x<=21;x+=6) {
    box(x,7.85,12.14,3.18,3.18,.17,'dark');plane(x,7.85,12.02,3.08,3.07,'panes',PI);
    if(x===3||x===-15){plane(x,2.69,11.795,3.221,3.26,'door',PI);plane(x,4.68,11.76,2.1,.54,'arrow',PI);}
    else{
      box(x,3.51,11.77,3.96,2.26,.17,'iron');plane(x,3.51,11.67,3.83,2.13,'panes',PI);
      box(x,2.33,11.73,4.17,.16,.47,'concrete');
    }
    cyl(x+2.86,5.05,11.71,.11,9.98,'rust');
  }
  for(let x of [-10.7,7.45,16.2]){
    for(let z=0;z<4;z++)box(x,1.58,9.77+.17*z,3.37,.147,.15,'wood');
    for(let h=0;h<3;h++)box(x,1.86+.164*h,10.42,3.37,.14,.14,'wood');
    for(let s of [-1,1]){
      box(x+s*1.26,1.34,10.04,.13,.55,.61,'iron');box(x+s*1.26,1.84,10.49,.11,.99,.12,'iron');
    }
    b.shade(x,10.1,5,1.78,1.079);
  }
  // The folded note on the first bench is readable from the aisle.
  box(-10.67,1.67,10.03,.31,.016,.23,'cream',.18);
  box(-10.64,1.682,10.02,.012,.006,.22,'iron',.18);
  // Dispatch terminal and small readable objects.
  box(-1.3,1.67,8.88,2.43,1.16,1.1,'green');box(-1.3,2.26,8.88,2.52,.106,1.17,'iron');
  box(-1.3,2.7,8.97,1.11,.88,.81,'coal');plane(-1.3,2.71,8.55,.91,.61,'screen',PI);
  plane(-1.3,1.85,8.32,1.77,.39,'board',PI);
  for(let x=-2.2;x<-.4;x+=.182)box(x,2.33,8.41,.109,.056,.128,x<-1.5?'lit':'ivory');
  shine(-1.32,2.78,8.41,1.5,0x42ffc8);
  for(let s of [-1,1]){
    for(let j=0;j<10;j++) {
      box(s*23.15,1.95,2.95+j*.88,.18,1.77,.16,'iron');
    }
    box(s*23.15,2.68,7.26,.2,.23,9.53,'stripe');box(s*23.15,1.85,7.26,.15,.21,9.53,'wine');
    plane(s*23.02,2.18,6.17,2.01,.64,'danger',-s*PI/2);
  }
  crate(-19,1.08,8.6,1.16);crate(-20.27,1.08,8.71);crate(-19.42,2.24,8.69,.82);
  barrel(-17.85,1.08,9.04);barrel(13.9,1.08,8.77);
  for(let j=0;j<46;j++)b.glowPlane(rand()*44-22,1.09,3.14+rand()*8,rand()*.24+.08,rand()*.27+.068,j%2?'wood':'wall',rand()*PI);
  for(let i=0;i<6;i++) {
    const x=-7.5+i*3.15;
    b.shade(x,8.45,7.6,10.4,1.075,'shade');
  }
  const base=Rail.measure([{x:-24,z:0},{x:24,z:0}]);drawRail(scene,m,base);
  signal(21.6,-3.14,-1);signal(-21.8,-3.17,1);
  // Catenary poles and overhead steel trusses.
  for(let x of [-19.9,17.9]){
    for(let i of [-1,1]) {
      const a=x+i*.43;
      box(a,5.42,-4.81,.16,10.7,.17,'iron');
      for(let j=0;j<8;j++)rod(V(a,1+j*1.16,-4.81),V(x-i*.43,2.16+j*1.16,-4.81),.042,'rust');
    }
    box(x,.69,-4.81,1.56,1.37,1.52,'concrete');
    box(x,9.04,-1.69,.26,.25,6.83,'iron');rod(V(x,6.18,-4.8),V(x,9.04,.62),.094,'iron');
    cyl(x,8.54,.04,.068,1.07,'rust');cyl(x,8.95,-2.02,.17,.72,'ivory');
  }
  for(let z of [-1.93,.04]){
    const a=V(-19.9,8.07,z),d=V(17.9,8.07,z);
    wire(a,d,1.07);wire(a.clone().add(V(0,1.47,0)),d.clone().add(V(0,1.47,0)),1.86);
    for(let i=1;i<8;i++){const t=i/8,x=lerp(a.x,d.x,t);rod(V(x,8.07-4.28*t*(1-t),z),V(x,9.54-7.44*t*(1-t),z),.011,'black');}
  }
  for(let x=-23;x<25;x+=15) {
    pole(x,-10.25,10.75);
    if(x<21)for(let z of [-1.59,-.9,.9,1.59])wire(V(x,10.69,z-10.25),V(x+15,10.69,z-10.25),.54,.018);
  }
  function fence(x,z,len) {
    for(let a=0;a<=len;a+=2) {
      cyl(x+a,1.48,z,.073,2.96,'rust',6);
      rod(V(x+a,2.72,z),V(x+a,3.27,z+.37),.046,'iron');
    }
    for(const h of [.34,2.63,2.97,3.25])rod(V(x,h,z+(h>2.9?.29:0)),V(x+len,h,z+(h>2.9?.29:0)),h>2.9?.012:.039,'iron');
    for(let i=0;i<len-.7;i+=.4){
      rod(V(x+i,.35,z),V(x+i+.76,2.61,z),.013,'iron',4);
      rod(V(x+i+.76,.35,z),V(x+i,2.61,z),.013,'iron',4);
    }
  }
  fence(-23,-7.5,46);plane(-13.5,1.83,-7.39,2.12,.65,'danger');plane(14,1.83,-7.39,2.12,.65,'danger');
  for(let x of [-18,-6,9,19]){barrel(x,0,-5.89);crate(x+1.39,0,-6.02,1.3);}
  flood(-22,-6,8.7);flood(12,-6,8.7,-1);
  // A second layer of sidings behind the wire fence.
  for(let j=0;j<4;j++){
    let x=-14+j*8.57;box(x,1.33,-14,8.12,2.61,3.15,j%2?'roof':'soot');
    for(let k=-4;k<=4;k++)box(x+k,.04+1.33,-12.36,.078,2.73,.085,'rust');
    box(x,2.66,-14,8.17,.148,3.33,'rust');b.shade(x,-14,13,6);
  }
  function stack(x,z,h,r){
    cyl(x,h*.31,z,r,h*.62,'brick',14);
    for(let j=0;j<5;j++)cyl(x,h*(.62+.076*(j+.5)),z,r*.92,h*.076,j%2?'cream':'wine',14);
    for(let j=1;j<=7;j++)cyl(x,h*j/7,z,r*1.048,.27,'iron',14);
    cyl(x,h+.35,z,.22,.57,'warning');shine(x,h+.77,z,5.41,0xff3213);
    world.stacks.push({x,y:h,z});
  }
  function hangar(x,z,w,h,d,wall){
    box(x,h*.5,z,w,h,d,wall);box(x,h,z,w+.65,.48,d+.59,'soot');
    box(x,h*.13,z,w+.1,h*.25,d+.12,'concrete');b.shade(x,z,w*1.9,d*1.9);
    for(let s of [-1,1]) {
      const front=z+s*(d/2+.06),a=s<0?PI:0;
      for(let j=-1;j<=1;j++) {
        const xx=x+w*.313*j;
        box(xx,h*.684,front,w*.251,h*.379,.215,'coal');
        plane(xx,h*.684,front+.12*s,w*.236,h*.35,'panes',a);
      }
      plane(x,h*.226,front+.047*s,w*.305,h*.46,'door',a);
      box(x,h*.48,front,.99,.23,.81,'lit');shine(x,h*.479,front+.47*s,4.8);
    }
  }
  function tower(x,z,h,r=4){
    for(let i=0;i<6;i++) {
      const a=i*PI/3,d=(i+1)*PI/3;
      const p=(angle,y)=>V(x+r*Math.cos(angle)*(.88-y*.26),y*h,z+r*Math.sin(angle)*(.88-y*.26));
      rod(p(a,0),p(a,.78),.23,'iron');
      for(let j=0;j<3;j++){
        rod(p(a,j*.25),p(d,j*.25+.25),.117,'rust');
        rod(p(a,j*.25+.25),p(d,j*.25+.25),.124,'iron');
      }
    }
    cyl(x,h*.81,z,r,h*.27,'rust',20);cyl(x,h*.82,z,r+.04,h*.099,'metal',20);
    for(let k of [.685,.947])cyl(x,h*k,z,r+.28,.39,'iron',20);
    b.add(new T.ConeGeometry(r+.43,h*.1,20),'soot',x,h*.987,z,1,1,1);
  }

  tower(-73,13.8,25,4.6);hangar(-83,13.2,9,7,9,'brick');tower(46,-74,19,4);
  // Radio relay, power plant, medical post and repair shop.
  hangar(-134,-69,16,9,11,'wall');
  for(let i=0;i<4;i++){
    const p=(n,t)=>V(-150+Math.cos(n*PI/2+PI/4)*(5-t*4),t*42,-74+Math.sin(n*PI/2+PI/4)*(5-t*4));
    for(let j=0;j<8;j++) {
      const l=j/8,r=l+.125;
      rod(p(i,l),p(i,r),.35,j%2?'cream':'wine');
      rod(p(i,l),p(i+1,r),.16,'iron');rod(p(i,r),p(i+1,r),.18,'iron');
    }
  }
  cyl(-150,45,-74,.15,8.57,'iron');cyl(-150,49.4,-74,.43,.73,'warning');
  shine(-150,49.85,-74,7.4,0xff3213);cyl(-148,31,-71,2.09,.78,'ivory',14,PI/2);
  hangar(135,-76,26,15,18,'brick');stack(150,-86,48,2.49);stack(156,-83,34,2.34);
  for(let x of [124,130,136,142,148]){
    pole(x,-88,22);if(x<148)wire(V(x,21.76,-88),V(x+6,21.76,-88),.78,.082);
  }
  hangar(140,81,29,10.3,21,'tin');
  plane(140,7.2,70.21,9.03,2.14,'cargo',PI);
  hangar(-132,81.69,25,10,20,'facade');plane(-132,7.56,71.38,3.86,3.86,'med',PI);
  flood(-142,71,9);flood(127,70,9);flood(152,-68,12);flood(-145,-67,9);
  for(let i=0;i<7;i++){crate(146+rand()*8,0,68+rand()*2,1.67);barrel(-142+rand()*6,0,70);}
  // Northern cut through the mountainside, with a separate movable blast gate.
  for(let i=-5;i<=5;i++){
    if(!i)continue;
    b.add(UNIT.sphere,'rock',i*11+Math.sign(i)*12,4,-127-rand()*8,14+rand()*5,17+rand()*17,16+rand()*5,rot(0,rand(),rand()*.4));
  }
  for(const s of [-1,1]) {
    box(s*8,6.45,-119,7.28,13,18,'slab');box(s*8,6.4,-109.82,8.13,13.16,.52,'concrete');
    box(s*4.94,4,-109.45,.935,8.1,.29,'stripe');
    box(s*4.93,8.72,-109.19,1.1,.67,.45,'warning');shine(s*4.93,8.74,-108.89,4.5,0xff2912);
    for(let i=0;i<10;i++)box(s*5.2,4,-124-i*6,1,10,6,'concrete');
  }
  box(0,11.18,-119,24.84,5.6,19.32,'concrete');box(0,10,-148,13,3,62,'coal');
  plane(0,12.03,-109.26,8,1.68,'tunnel');box(0,14.31,-119,25.2,.58,19.84,'iron');
  const gate=new Batch(m);gate.plane(0,4.35,-110.29,9.5,8.7,'door');world.gate=gate.build(scene);
  const locked=new Batch(m);locked.plane(0,9.57,-109.22,4.38,.94,'exitLamp');world.locked=locked.build(scene);
  const op=new Batch(m);op.plane(0,9.57,-109.22,4.38,.94,'openLamp');
  for(const s of [-1,1])op.box(s*4.93,8.72,-108.95,1.1,.67,.06,'go');
  for(let n=0;n<10;n++)op.box(0,8.25,-114-n*6,2.44,.31,.96,'lit');
  drawRail(scene,m,Rail.measure([{x:0,z:Rail.sites.exit.z},{x:0,z:-268}]));
  world.open=op.build(scene);world.open.visible=false;
  // Receiving platform beyond the blast door. The train stops here at daybreak.
  box(6.9,.47,-200,9.4,.94,36,'concrete');
  box(6.9,.995,-200,9.54,.14,36,'slab');
  box(2.57,1.08,-200,.19,.02,36,'yellow');
  for(let j=0;j<12;j++)box(3.02,1.08,-216+j*3,.07,.02,1.65,'ivory');
  for(const x of [5.9,10.7])box(x,3.37,-187,.15,4.7,.15,'green');
  box(8.3,5,-187,5.45,1.32,.25,'dark');
  plane(8.3,5,-187.14,5.31,1.18,'north',PI);
  hangar(20,-196,12,7,17,'wall');
  flood(10,-201,8,-1);
  for(const z of [-189,-191,-193])crate(9.3,1.08,z,1.5);
  for(let z=-183;z>-251;z-=16)pole(-7,z);
  box(-4.3,2.7,-207,.21,5.4,.22,'iron');
  box(-4.3,5.2,-207,.94,1.65,.29,'black');
  cyl(-4.3,5.03,-207.18,.28,.15,'go',16,PI/2);
  shine(-4.3,5.03,-207.32,3.8,0x79ffae);
  // Industrial silhouettes behind the fog.
  for(let s of [-1,1]) {
    for(let i=-2;i<=2;i++){
      const xx=35+i*68;
      if(Math.abs(xx)>52){
        hangar(xx,s*148,43,19+rand()*14,27,'facade');stack(xx+9,s*157,47+rand()*22,2.83);
      }
      hangar(s*210,i*52,38,18+rand()*15,31,'facade');
    }
    stack(s*186,-61,53,3.18);stack(s*197,-71,62,3.2);
  }
  b.build(scene);
  const groundGeo=new T.PlaneGeometry(720,580,198,168);groundGeo.rotateX(-PI/2);
  const {uv,position}=groundGeo.attributes,colors=[];
  for(let i=0;i<position.count;i++) {
    const x=position.getX(i),z=position.getZ(i);
    uv.setXY(i,x/6.8,z/6.8);
    const outside=Math.max(Math.abs(x)-176,Math.abs(z)-110,0);
    const hills=clamp(outside*.012,0,1)*(33+rand()*7+Math.sin(x*.1+z*.07)*9+Math.cos(z*.097)*7);
    if(outside>1) {
      const width=8+clamp((-z-163)/26,0,1)*34;
      const cut=z<-110?clamp((Math.abs(x)-width)/16,0,1):1;
      position.setY(i,hills*cut);
    }
    const noise=Math.sin(x*.36+Math.cos(z*.094))*Math.sin(z*.227)+Math.sin(x*.07+z*.132)*.74+rand()*.66;
    const a=clamp(.68+noise*.29,.32,1.28);
    colors.push(a*(.98+Math.cos(z*.075+x*.03)*.11),a*(1.01+Math.sin(.4*x)*.082),a*.91);
  }
  groundGeo.computeVertexNormals();groundGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const soil=m.earth.clone();soil.vertexColors=true;
  const ground=new T.Mesh(groundGeo,soil);ground.receiveShadow=true;scene.add(ground);
  // Forest uses crossed cutouts. Scattered trees in the work area yield to laid track.
  const forest=new Batch(m),trees=[];
  function pine(x,z,h,y=0) {
    const angle=rand()*PI,w=h*(.57+rand()*.16);
    forest.plane(x,y+h*.493,z,w,h,'pine',angle);forest.plane(x,y+h*.493,z,w,h,'pine',angle+PI/2);
    forest.shade(x,z,.83*h,.79*h,y+.024,'shade');
  }
  for(let i=0;i<1850;i++) {
    const x=(rand()-.5)*490,z=(rand()-.5)*340,outer=Math.max(Math.abs(x)-170,Math.abs(z)-101);
    if(outer<-1||Math.abs(x)<16&&z<-70)continue;
    pine(x,z,10+rand()*18,Math.max(0,outer*.18-2));
  }
  const clearForTree=(p)=>Rail.free(p)&&!(Math.abs(p.x)<32&&Math.abs(p.z)<25) &&
    ![...Object.values(Rail.sites),...Rail.supply].some(q=>Rail.distance(p,q)<11)&&!Rail.zones.some(q=>Rail.distance(q,p)<q.r);
  for(let i=0;i<82;i++){
    let x=rand()*334-167,z=rand()*194-97;
    for(let k=0;k<4+rand()*6;k++){
      let p={x:x+rand()*19-9,z:z+rand()*19-9};
      if(clearForTree(p))trees.push({...p,h:6+rand()*11,a:rand()*PI});
    }
  }
  world.scatter=path=>{
    disposeGeometry(world.smallTrees);const green=new Batch(m);
    trees.forEach(({x,z,h,a})=>{
      if(path&&Rail.near(path.line,{x,z},8.5))return;
      green.plane(x,h*.493,z,h*.67,h,'pine',a);green.plane(x,h*.493,z,h*.67,h,'pine',a+PI/2);
      green.shade(x,z,h*.9,h*.85,.024,'shadow');
    });
    world.smallTrees=green.build(scene);
  };
  world.scatter(null);
  for(let i=0;i<145;i++){
    const x=(i%2?1:-1)*(14+rand()*24);
    if(x<0||x>28)pine(x,-186-rand()*83,9+rand()*15);
  }
  for(let i=0;i<3500;i++) {
    const x=rand()*360-180,z=rand()*215-107,h=rand()*.83+.35;
    if(Math.abs(x)<25&&z<16&&z>-3.66)continue;
    forest.plane(x,h*.48,z,h*2.4,h,'grass',rand()*tau);
  }
  for(let i=0;i<185;i++) {
    const x=rand()*46-23,z=-3.3-rand()*8,h=rand()*.67+.4;
    forest.plane(x,h*.48,z,h*1.9,h,'grass',rand()*PI);
  }
  forest.build(scene,false);
  for(const {x,z,id} of Rail.supply) {
    const chest=new Batch(m);chest.box(x,.97,z,2.6,1.97,1.95,'yellow');chest.box(x,1.1,z,2.65,.4,2,'stripe');chest.box(x,2,z,2.73,.16,2.06,'iron');
    world.crates[id]=chest.build(scene);
  }
  for(const zone of Rail.zones){
    const {x,z,r}=zone;
    const hazard=new Batch(m);
    hazard.cyl(x,.042,z,r,.063,'water',28);
    for(let j=0;j<16;j++){
      const a=tau*j/16,tx=x+r*.88*Math.cos(a),tz=z+r*.88*Math.sin(a);
      hazard.box(tx,1.24,tz,.246,2.5,.29,'iron');hazard.box(tx,2.4,tz,.46,.55,.5,'warning');
      hazard.shade(tx,tz,3.6,3.6);if(j%4===0)shine(tx,2.74,tz,5.4,0xff4614);
    }
    for(let j=0;j<55;j++){
      const a=rand()*tau,d=rand()*.76*r;
      hazard.add(UNIT.sphere,'iron',x+d*Math.cos(a),.1,z+d*Math.sin(a),rand()*3,rand()*4,rand()*3,rot(rand(),rand(),0));
    }
    for(let s of [-1,1])hazard.box(x+s*3,3.49,z,1.2,15,1.2,'rust',0,s*.57);
    hazard.build(scene);
  }
}
