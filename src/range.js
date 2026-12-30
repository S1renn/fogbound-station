// A reproducible height field. Cut only the active railway and the fire clearing
// into the ridge so a manually routed train never disappears under a hillside.
function buildRange(world){
  const {scene,m}=world,rand=randomStream(44529);
  const segments=304,rows=244,step=5,width=segments*step,depth=rows*step;
  const g=new T.PlaneGeometry(width,depth,segments,rows);g.rotateX(-PI/2);
  const {position,uv}=g.attributes,colors=[],height=new Float32Array(position.count);
  const fixed=[...Object.values(Rail.sites),...Rail.supply,...Rail.zones,
    Rail.metres({x:-79,z:13}),Rail.metres({x:46,z:-74})];
  const fade=(a,b,v)=>T.MathUtils.smoothstep(v,a,b);
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i),r=Math.hypot(x,z);
    uv.setXY(i,x/7,z/7);
    const ridge=36+Math.sin(.046*x+.011*z)*13+Math.cos(.038*z-.02*x)*10
      +Math.sin(x*.103+z*.094)*5+Math.sin(.25*z+.02*x)*2.3+rand()*5;
    const outskirts=fade(0,92,Math.max(Math.abs(x)-490,Math.abs(z)-306));
    let h=ridge*(fade(55,146,r)*(1-.72*fade(298,423,r))+outskirts*1.35);
    for(const p of fixed){
      const radius=p.r?p.r+6:p.id?10:36;
      h*=fade(radius,radius+44,Math.hypot(x-p.x,z-p.z));
    }
    if(z<Rail.sites.exit.z)h*=fade(44,84,Math.abs(x));
    height[i]=h;
    const noise=Math.sin(x*.36+Math.cos(z*.094))*Math.sin(z*.227)+Math.sin(x*.07+z*.132)*.74+rand()*.66;
    const a=clamp(.68+noise*.29,.32,1.28);
    colors.push(a*(.98+Math.cos(z*.075+x*.03)*.11),a*(1.01+Math.sin(.4*x)*.082),a*.91);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const soil=m.earth.clone();soil.vertexColors=true;
  const ground=new T.Mesh(g,soil);ground.receiveShadow=true;scene.add(ground);
  // Sample the two triangles of the actual mesh, including steep slopes.
  function elevation(x,z){
    const u=(x+width*.5)/step,v=(z+depth*.5)/step;
    const x0=Math.floor(u),z0=Math.floor(v),a=u-x0,b=v-z0;
    const i=z0*(segments+1)+x0,j=i+segments+1;
    return a+b<1 ? position.getY(i)*(1-a-b)+position.getY(i+1)*a+position.getY(j)*b :
      position.getY(j+1)*(a+b-1)+position.getY(i+1)*(1-b)+position.getY(j)*(1-a);
  }
  const trees=[],grass=[];
  for(let i=0;i<1020;i++){
    const x=rand()*1200-600,z=rand()*880-440;
    for(let n=0;n<9;n++){
      const p={x:x+rand()*34-17,z:z+rand()*34-17};
      if((Math.abs(p.x)<36&&Math.abs(p.z)<25) || (Math.abs(p.x)<30&&p.z<Rail.sites.exit.z+30) ||
        fixed.some(q=>Rail.distance(p,q)<(q.r||32)+3))continue;
      trees.push({...p,h:8+rand()*16,a:rand()*PI});
    }
  }
  for(let i=0;i<3900;i++){
    const x=rand()*254-127,z=rand()*180-90;
    if(Math.abs(x)<25&&z<16&&z>-3.66)continue;
    grass.push({x,z,h:rand()*.75+.31,a:rand()*PI});
  }
  for(let i=0;i<145;i++)grass.push({x:rand()*46-23,z:-3.3-rand()*8,h:rand()*.67+.4,a:rand()*PI});
  let previous;
  world.scatter=path=>{
    if(path===previous)return;
    previous=path;
    const segments=[];
    if(path)for(let i=1;i<path.line.length;i++){
      const a=path.line[i-1],b=path.line[i],u=b.x-a.x,v=b.z-a.z;
      segments.push({x:a.x,z:a.z,u,v,inv:1/(u*u+v*v||1),
        left:Math.min(a.x,b.x)-52,right:Math.max(a.x,b.x)+52,
        front:Math.min(a.z,b.z)-52,back:Math.max(a.z,b.z)+52});
    }
    const gap=(x,z)=>{
      let d=2704;
      for(const s of segments){
        if(x<s.left||x>s.right||z<s.front||z>s.back)continue;
        const a=x-s.x,b=z-s.z,t=clamp((a*s.u+b*s.v)*s.inv,0,1);
        d=Math.min(d,(a-t*s.u)**2+(b-t*s.v)**2);
      }
      return Math.sqrt(d);
    };
    const fire=path?.fire;
    for(let i=0;i<height.length;i++){
      let h=height[i];
      if(path&&h){
        const x=position.getX(i),z=position.getZ(i);
        h*=fade(10,34+10*Math.sin(x*.044+z*.025),gap(x,z));
        if(fire)h*=fade(11,23,Math.hypot(x-fire.x,z-fire.z));
      }
      position.setY(i,h);
    }
    position.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
    disposeGeometry(world.smallTrees);
    const forest=new Batch(m);
    for(const {x,z,h,a} of trees){
      if(gap(x,z)<9||fire&&Math.hypot(x-fire.x,z-fire.z)<10)continue;
      const y=elevation(x,z);
      forest.plane(x,y+h*.455,z,h*.66,h,'pine',a);
      forest.plane(x,y+h*.455,z,h*.66,h,'pine',a+PI/2);
      if(y<.2&&Math.abs(x)<150&&Math.abs(z)<120)forest.shade(x,z,.89*h,.72*h,.023,'shade');
    }
    for(const {x,z,h,a} of grass){
      if(gap(x,z)<2.5)continue;
      forest.plane(x,elevation(x,z)+h*.48,z,h*2.4,h,'grass',a);
    }
    world.smallTrees=forest.build(scene,false);
    disposeGeometry(world.cuttings);
    world.cover=null;
    if(path)world.cuttings=rockCut(world,path,gap,elevation);
  };
  world.scatter(null);
}

// Fit the cut and a short stone gallery to the actual curvature of the track.
function rockCut(world,path,gap,elevation){
  const b=new Batch(world.m),rand=randomStream(9468);
  function frame(d){
    const p=path.at(d),a=path.at(d-2),c=path.at(d+2);
    const f=V(c.x-a.x,0,c.z-a.z).normalize(),right=V(f.z,0,-f.x);
    return (x,y,z=0)=>V(p.x,y,p.z).addScaledVector(right,x).addScaledVector(f,z);
  }
  const start=path.length*.284,end=start+53;
  const covered=Rail.distance(path.at(start-10),path.at(end+10))>69&&(!path.fire||path.fire.d>end+21);
  for(let d=61;d<path.length-54;d+=3+rand()*3){
    const local=frame(d);
    for(const side of [-1,1]){
      const p=local(side*(12+rand()*7),0),radius=3+rand()*4;
      if(gap(p.x,p.z)<radius+6||path.fire&&Rail.distance(p,path.fire)<radius+7)continue;
      const h=elevation(p.x,p.z);
      b.add(UNIT.sphere,'rock',p.x,h-.8,p.z,radius,4+rand()*11,radius*.92,rot(rand()*.26,rand()*4,rand()*.28));
      if(covered&&d>start-5&&d<end+2)continue;
      for(let i=0;i<5;i++){
        const q=local(side*(3+rand()*4),0,rand()*4);
        if(gap(q.x,q.z)<2.8)continue;
        const k=rand()*.72;
        b.add(UNIT.sphere,'rock',q.x,0,q.z,k,k*.78,k,rot(.2,rand(),.13));
        const blade=.44+rand()*.84;
        b.plane(q.x,blade*.43,q.z,blade*2.2,blade,'grass',rand()*PI);
      }
    }
  }
  // A hairpin would let the roof block the adjacent branch. Leave it open.
  if(covered){
    world.cover={start,end};
    const arch=[[-5,-.5],[-5,4.7],[-4.25,6.6],[-2.54,7.84],[0,8.26],[2.54,7.84],[4.25,6.6],[5,4.7],[5,-.5]];
    const ribs=13;
    for(let i=0;i<=ribs;i++){
      const d=lerp(start,end,i/ribs),local=frame(d),portal=i===0||i===ribs;
      const point=(j)=>local(...arch[j]);
      for(let j=1;j<arch.length;j++){
        const a=point(j-1),c=point(j);
        b.rod(a,c,portal?.66:.25,portal?'slab':'iron',8);
        if(!i)continue;
        const back=frame(d-(end-start)/ribs),p=back(...arch[j-1]),q=back(...arch[j]);
        const edge=c.clone().sub(a),dir=a.clone().sub(p);
        const y=edge.clone().normalize(),z=dir.clone().normalize(),x=y.clone().cross(z).normalize();
        z.crossVectors(x,y);
        const rotation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
        const center=a.clone().add(c).add(p).add(q).multiplyScalar(.25).addScaledVector(x,-.48);
        b.add(UNIT.cube,'concrete',center.x,center.y,center.z,1.1,edge.length()+.93,Math.max(dir.length(),c.distanceTo(q))+.39,rotation);
      }
      for(const side of [-1,1]){
        if(portal){
          const foot=local(side*4.83,0),top=local(side*4.83,2.2);
          b.rod(foot,top,.74,'stripe',8);
        }
        const high=local(side*(14+rand()*4),11);
        b.add(UNIT.sphere,'rock',high.x,high.y,high.z,10,13+rand()*12,10,rot(.1,rand(),.1));
      }
      const cap=local(0,16.5);
      b.add(UNIT.sphere,'rock',cap.x,cap.y,cap.z,10,8.15,9,rot(0,rand(),0));
    }
  }
  return b.build(world.scene,false);
}
