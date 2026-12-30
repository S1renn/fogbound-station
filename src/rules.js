/* World coordinates are in metres. Y is up. The dispatcher works on the XZ plane. */
(function (root) {
  'use strict';
  // Keep the original survey grid for landmarks and old saves. All simulation
  // positions, distances and speeds use metres.
  const scale=3, bounds=[-174,174,-105,99].map(v=>v*scale);
  const metres=p=>({...p,x:p.x*scale,z:p.z*scale});
  const sites = {
    radio: {x:-139,z:-56,name:'广播塔', icon:'radio',tag:'频率',hint:'接收最后一班车的求救信号',part:'电台呼号'},
    power: {x:139,z:-60,name:'变电所',icon:'zap',tag:'电流',hint:'恢复隧道闸门的备用供电',part:'供电编号'},
    shop: {x:140,z:63,name:'检修库',icon:'wrench',tag:'车厢',hint:'寻找能隔绝毒雾的密封舱',part:'舱室编号'},
    clinic: {x:-132,z:64,name:'医务站',icon:'med',hint:'取回两枚备用滤芯，延长两天'},
    exit: {x:0,z:-99,name:'北线隧道',icon:'lock',hint:'登上密封舱，乘车穿越封锁线'}
  };
  for(const key of Object.keys(sites))sites[key]=metres(sites[key]);
  const supply = [
    {id:'track',x:-72,z:-53,name:'备用钢轨',desc:'轨道上限 +120 米',icon:'track'},
    {id:'air',x:69,z:54,name:'备用滤芯',desc:'滤芯 +1 天',icon:'filter'}
  ].map(metres);
  const parts = ['radio','power','shop'];
  // Physical structures padded to leave room for the width of a railcar.
  const walls = [
    [-28,28,-5,29],[-156,-123,-86,-60],[118,161,-94,-64],
    [121,160,67,94],[-149,-115,68,95],[-21,21,-130,-106],
    [-91,-68,4,22],[39,55,-83,-63]
  ].map(w=>w.map(v=>v*scale));
  const zones = [{x:85,z:-28,r:20},{x:-49,z:65,r:14}].map(p=>({...metres(p),r:p.r*scale}));
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
  function lineDistance(p,a,b) {
    const u=b.x-a.x,v=b.z-a.z;
    return distance(p,mix(a,b,Math.max(0,Math.min(1,((p.x-a.x)*u+(p.z-a.z)*v)/(u*u+v*v||1)))));
  }
  const near=(points,p,r)=>points.some((a,i)=>i && lineDistance(p,points[i-1],a)<r);
  function inBlock(a,w) {return a.x>w[0]&&a.x<w[1]&&a.z>w[2]&&a.z<w[3];}
  function free(a){return Math.abs(a.x)<=bounds[1] && a.z>=bounds[2] && a.z<=bounds[3] && !walls.some(w=>inBlock(a,w));}
  function clear(a,b) {
    // Liang–Barsky slab intersections, with open edges so a segment can follow a wall.
    for (const w of walls) {
      let lo=0,hi=1;
      for (let j=0;j<4;j+=2) {
        const k=j?'z':'x',d=b[k]-a[k];
        if (Math.abs(d)<1e-8) {if(a[k]<=w[j]||a[k]>=w[j+1]) {hi=-1;break;}}
        else {
          const e=(w[j]-a[k])/d,f=(w[j+1]-a[k])/d;
          lo=Math.max(lo,Math.min(e,f)); hi=Math.min(hi,Math.max(e,f));
        }
      }
      if (lo+1e-7<hi) return false;
    }
    return true;
  }
  const corners=walls.flatMap(([a,b,c,d])=>[[a-6,c-6],[b+6,c-6],[a-6,d+6],[b+6,d+6]])
    .map(([x,z])=>({x,z})).filter(free);
  // Find the shortest clear polyline; manual waypoints remain hard constraints.
  function connect(a,b) {
    if (clear(a,b)) return [b];
    const nodes=[a,b,...corners],d=nodes.map(()=>Infinity),prev=[],visited=[];
    d[0]=0;
    while(true) {
      let k=-1;
      for(let i=0;i<nodes.length;i++) if(!visited[i]&&isFinite(d[i])&&(k<0||d[i]<d[k])) k=i;
      if(k<0) return null;
      if(k===1) break;
      visited[k]=true;
      nodes.forEach((n,i)=>{
        const cost=d[k]+distance(nodes[k],n);
        if(!visited[i]&&cost<d[i]&&clear(nodes[k],n)) { d[i]=cost;prev[i]=k; }
      });
    }
    const result=[];
    for(let k=1;k;k=prev[k]) result.unshift(nodes[k]);
    return result;
  }
  function smooth(polyline) {
    const out=[polyline[0]];
    for(let i=1;i<polyline.length-1;i++) {
      const a=polyline[i-1],b=polyline[i],c=polyline[i+1];
      const d1=distance(a,b),d2=distance(b,c);
      if(Math.min(d1,d2)<.01) continue;
      let r=Math.min(i===1?21:42,d1*.46,d2*.46);
      // Round only within the clear area on the inside of this bend.
      while (r>.05 && !clear(mix(b,a,r/d1),mix(b,c,r/d2))) r/=2;
      const p=mix(b,a,r/d1),q=mix(b,c,r/d2);
      for(let k=0;k<=8;k++) {const t=k/8;out.push(mix(mix(p,b,t),mix(b,q,t),t));}
    }
    out.push(polyline[polyline.length-1]);
    return out;
  }
  function measure(line) {
    const cum=[0];
    for(let i=1;i<line.length;i++)cum.push(cum[i-1]+distance(line[i],line[i-1]));
    const length=cum[cum.length-1];
    function at(t) {
      if(t<=0||!length)return line[0];
      if(t>=length)return line[line.length-1];
      const j=cum.findIndex(l=>l>=t);
      return mix(line[j-1],line[j],(t-cum[j-1])/(cum[j]-cum[j-1]));
    }
    return {line,at,length};
  }
  // Place a clearing beside a straight stretch. The same survey is used when
  // resuming a trip and when carving the rock around the railway.
  function clearing(path) {
    for(const fraction of [.56,.6,.52,.63,.49,.46]) {
      const d=path.length*fraction, a=path.at(d-8),b=path.at(d+8),mid=path.at(d);
      const span=distance(a,b);
      if(span<15.25)continue;
      for(const side of [1,-1]){
        const x=mid.x+side*6.7*(b.z-a.z)/span, z=mid.z-side*6.7*(b.x-a.x)/span;
        const p={x,z};
        if(!free(p)||zones.some(q=>distance(p,q)<q.r+7)||supply.some(q=>distance(p,q)<9)||near(path.line,p,5.5))continue;
        return {x,z,d,stop:d-10,side};
      }
    }
    return null;
  }
  function plan(state,points,target) {
    const dest=sites[target], goals=dest?[...points,dest]:points.slice();
    // The final span must line up with the fixed track through the blast gate.
    if(target==='exit')goals.splice(-1,0,{x:0,z:-80*scale});
    if(!goals.length)return null;
    const side=goals[0].x<0?-1:1;
    const nodes=[{x:0,z:0},{x:side*32*scale,z:0}];
    let error='';
    for(const goal of goals) {
      const prev=nodes[nodes.length-1];
      if(!free(goal)){error='这里是禁入区，请改选空地';break;}
      if(distance(prev,goal)<.2)continue;
      const seg=connect(prev,goal);
      if(!seg){error='线路不通，请另选途经点';break;}
      nodes.push(...seg);
    }
    for(let i=2;i<nodes.length;i++){
      const a=nodes[i-2],b=nodes[i-1],c=nodes[i];
      const dot=(b.x-a.x)*(c.x-b.x)+(b.z-a.z)*(c.z-b.z);
      if(dot/Math.max(.01,distance(a,b)*distance(b,c))<-.82)error='弯道太急，请移动或撤销转折点';
    }
    const path=measure(smooth(nodes)), cost=Math.max(0,Math.ceil(path.length-24));
    const blocked=zones.find(z=>near(path.line,z,z.r+1));
    const grabs=supply.filter(p=>!state.taken[p.id]&&near(path.line,p,7*scale));
    if(!error && blocked)error='线路穿过干扰区，请在圈外空地加一个弯道';
    if(!error && cost>state.capacity)error='轨道不足，还差 '+(cost-state.capacity)+' 米';
    if(!error && target==='exit'&&!complete(state))error='还需 '+(3-count(state))+' 条线索才能进入隧道';
    if(!error && target && state.found[target])error='这里已调查，请选择其他目的地';
    const fire=target&&!error?clearing(path):null;
    return {...path,cost,target,error,blocked,grabs,side,fire,ambush:path.length*.85};
  }
  function count(state){return parts.filter(k=>state.found[k]).length;}
  function complete(state){return count(state)===3;}
  function fresh(){
    const digits=Array.from({length:9},(_,i)=>i+1);
    function digit(){return digits.splice(Math.floor(Math.random()*digits.length),1)[0];}
    return {version:5,day:1,air:5,capacity:550,camp:'idle',threat:'waiting',camps:{},found:{},taken:{},codes:{radio:digit(),power:digit(),shop:digit()},
      freq:3+Math.floor(Math.random()*6),amps:[7,9,10,11][Math.floor(Math.random()*4)],
      points:[],target:'',phase:'day',distance:0,stories:[],run:0,dial:0,fuses:0,latches:0,pin:'',gate:0};
  }
  function arrive(s,id) {
    if (s.found[id])return;
    s.found[id]=s.day;
    if(id==='clinic')s.air+=2;
    s.stories.unshift({day:s.day,text:sites[id].name+' · '+(sites[id].part?sites[id].part+' '+s.codes[id]:'回收两枚滤芯')});
  }
  function collect(s,id){
    if(s.taken[id])return;
    s.taken[id]=true;
    if(id==='air')s.air++;
    if(id==='track')s.capacity+=120;
    s.stories.unshift({day:s.day,text:'沿线回收 · '+supply.find(t=>t.id===id).desc});
  }
  function dawn(s) {
    s.air--;s.distance=0;s.target='';s.points=[];
    if(s.air<=0)s.phase='lost';
    else {s.day++;s.phase='day';}
  }
  const api={scale,bounds,metres,sites,parts,walls,zones,supply,distance,lineDistance,near,mix,measure,plan,free,complete,count,fresh,arrive,collect,dawn};
  root.Rail=api;
  if(typeof module!=='undefined')module.exports=api;
})(globalThis);
