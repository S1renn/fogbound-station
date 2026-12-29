/* D-07. The two cabs face opposite directions so the train can return without a turntable. */
function locomotive(parent,m) {
  const r=new T.Group();parent.add(r);
  const b=new Batch(m),f=(...a)=>b.box(...a),rod=(...a)=>b.rod(...a),lights=[];
  b.shade(0,0,19,5.7,.14);b.shade(0,0,15.7,4.6,.15);
  f(0,1.15,0,13.1,.48,2.86,'coal');f(0,1.4,0,13.52,.13,3.12,'iron');
  f(0,1.63,0,13.1,.36,2.95,'wine');f(0,2.53,0,12.94,1.5,2.94,'red');
  f(0,3.24,0,12.85,1.12,2.9,'ivory');f(0,3.98,0,12.83,.43,2.98,'red');
  f(0,4.22,0,12.84,.17,3.09,'coal');f(0,4.36,0,12.6,.14,2.72,'iron');
  f(0,4.46,0,12.25,.11,2.09,'iron');
  for(const i of [-1,1]) {
    f(0,4.33,i*1.39,12.7,.22,.27,'iron',0,0,-i*.54);
    f(0,1.47,i*1.54,13.4,.055,.08,'ivory');
    f(0,2.52,i*1.481,13,.26,.04,'ivory');
    f(0,2.29,i*1.486,12.94,.054,.038,'ivory');
    f(0,2,i*1.485,5.28,1.1,.05,'red');
    for(let j=0;j<3;j++)f(0,1.65+j*.14,i*1.52,5.18,.045,.038,'wine');
    f(0,3.19,i*1.469,5.9,1.08,.09,'iron');
    for(let k=-2;k<=2;k++){
      f(k*1.15,3.2,i*1.528,1.12,1,.065,'coal');
      b.plane(k*1.15,3.2,i*1.564,1.06,.92,'vent',i===1?0:PI);
      f(k*1.15-.55,3.2,i*1.565,.036,1.04,.04,'metal');
    }
    b.plane(0,2.12,i*1.558,1.85,.61,'fleet',i===1?0:PI);
    for(let j=-5;j<=5;j++)f(j*1.16,4.32,0,.045,.17,2.79,'dark');
    for(let k=-11;k<=11;k++) b.cyl(k*.565,1.32,i*1.47,.034,.07,'metal',6,PI/2);
    for(const s of [-1,1]){
      const z=i*1.48;
      f(s*5.34,3.26,z,1.61,1.05,.068,'dark');
      f(s*5.34,3.26,i*1.527,1.49,.92,.039,'glass');
      f(s*5.04,3.26,i*1.561,.052,.94,.04,'iron');
      f(s*5.35,3.83,i*1.55,1.8,.08,.19,'wine');
      f(s*3.7,2.63,z,1.17,2.32,.069,'dark');
      f(s*3.7,2.63,i*1.527,1.09,2.26,.06,'red');
      f(s*3.7,3.2,i*1.571,.76,.9,.04,'dark');
      f(s*3.7,3.2,i*1.595,.64,.78,.03,'glass');
      f(s*3.7,2.52,i*1.57,1.09,.25,.03,'ivory');
      f(s*3.41,2.21,i*1.61,.25,.05,.08,'metal');
      f(s*3.66,1.24,i*1.53,1.23,.31,.25,'dark');
      for(let k=0;k<3;k++)f(s*3.66,.63+k*.29,i*1.59,1.04,.06,.24,'metal');
      for(const u of [3.14,4.25]){
        f(s*u,1.04,i*1.64,.074,.97,.083,'iron');
        rod(V(s*u,1.69,i*1.615),V(s*u,2.89,i*1.615),.034,'ivory');
        for(const y of [1.69,2.89])rod(V(s*u,y,i*1.615),V(s*u,y,i*1.49),.04,'ivory');
      }
      for(const k of [3.03,5.24]){
        const x=s*k;
        b.cyl(x,.736,i*.77,.426,.22,'tyre',18,PI/2);
        b.cyl(x,.736,i*.89,.359,.053,'iron',16,PI/2);
        b.cyl(x,.736,i*1.06,.13,.36,'coal',12,PI/2);
        f(x,.8,i*1.23,.48,.36,.27,'iron');
        b.cyl(x,.784,i*1.38,.132,.06,'dark',10,PI/2);
        for(let j=0;j<4;j++)b.cyl(x-s*.39,.7+j*.081,i*1.25,.107,.044,'metal',8);
      }
      f(s*4.1,.81,i*1.158,2.87,.17,.14,'coal');
      f(s*4.1,1.03,i*1.24,2.78,.12,.13,'iron');
      f(0,.81,i*.67,3.65,.75,.8,'iron');f(0,.81,i*1.09,3.48,.57,.07,'coal');
      for(let k=0;k<3;k++)f(s*(.37+k*.63),.81,i*1.145,.065,.73,.05,'iron');
    }
    // Cast windscreen frame and a projecting brow.
    const yaw=i*PI/2;
    f(i*6.44,3.215,0,.11,1.2,2.89,'wine');
    f(i*6.52,3.24,0,.08,1.12,2.79,'dark');
    f(i*6.6,3.88,0,.42,.11,3.05,'wine',0,i*.12);
    f(i*6.49,2.2,0,.15,1.03,2.91,'red');
    f(i*6.576,2.54,0,.03,.22,2.97,'ivory');
    f(i*6.581,2.32,0,.036,.052,2.96,'ivory');
    f(i*6.44,4,0,.21,.35,1.34,'black');
    b.plane(i*6.555,4,0,1.28,.322,'id',yaw);
    f(i*6.54,2.01,0,.09,.41,1.44,'wine');
    b.plane(i*6.598,2.005,0,1.38,.35,'id',yaw);
    f(i*6.73,1.24,0,.35,.47,3.05,'coal');
    f(i*6.84,.84,0,.3,.57,2.88,'iron',0,-i*.16);
    b.plane(i*7.01,.845,0,2.86,.5,'stripe',yaw,.16);
    for(const s of [-1,1]) {
      f(i*6.574,3.247,s*.678,.045,.92,1.237,'glass');
      rod(V(i*6.615,2.75,s*.24),V(i*6.616,3.46,s*.93),.022,'black');
      rod(V(i*6.62,2.84,s*.82),V(i*6.62,3.55,s*.97),.024,'black');
      f(i*6.67,1.99,s*1.093,.22,.53,.63,'dark');
      for(let j=0;j<3;j++) {
        const z=s*(j===2?1.1:1.057),y=j===2?4.025:2.055;
        const x=i*(j===2?6.58:6.814),rad=j===2?.123:.205;
        b.cyl(x,y,z,rad-j*.015,.21,j?'coal':'iron',16,0,PI/2);
        b.cyl(x+i*.119,y,z,rad*.71,.038,j===2?'warning':'whiteLamp',16,0,PI/2);
        if(j===0)lights.push(sprite(r,m.haze,0xffbd57,x+i*.195,y,z,2.58,.87));
      }
      b.cyl(i*6.92,1.31,s*1.027,.152,.49,'dark',12,0,PI/2);
      f(i*7.19,1.31,s*1.027,.103,.394,.52,'iron');
      rod(V(i*6.8,1.39,s*.48),V(i*7.12,.68,s*.57),.055,'black');
      f(i*6.29,2.86,s*1.59,.06,.83,.065,'ivory');
    }
    f(i*7.11,1.15,0,.83,.23,.26,'dark');f(i*7.53,1.15,0,.2,.33,.47,'iron');
    f(i*2.77,4.61,0,2.1,.31,1.83,'coal');b.glowPlane(i*2.77,4.772,0,1.93,1.7,'vent');
    b.cyl(i*1.17,4.7,0,.21,.48,'dark');b.cyl(i*1.17,4.94,0,.28,.1,'iron');
    b.cyl(i*5.1,4.76,0,.04,.54,'coal');
  }
  b.build(r);r.userData.lights=lights;return r;
}
function drawRail(parent,m,p,start=0,end=p.length) {
  const b=new Batch(m);
  const step=(n)=>p.at(clamp(n,0,p.length));
  for(let a=start;a<end-.001;a+=.69){
    const d=Math.min(end,a+.69),mid=(a+d)*.5,l=d-a,P=step(mid),A=step(a),B=step(d);
    const angle=-Math.atan2(B.z-A.z,B.x-A.x);
    b.box(P.x,.044,P.z,l+.15,.118,3.78,'gravel',angle);
    b.box(P.x,.14,P.z,.238,.146,2.68,'sleep',angle);
    for(const s of [-.765,.765]){
      const x=P.x+Math.sin(angle)*s,z=P.z+Math.cos(angle)*s;
      b.box(x,.244,z,l+.055,.118,.12,'rust',angle);
      b.box(x,.313,z,l+.056,.047,.103,'metal',angle);
      b.box(x,.217,z,.244,.046,.28,'iron',angle);
    }
  }
  return b.build(parent,false);
}
