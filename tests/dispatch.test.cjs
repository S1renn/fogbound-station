const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../src/rules.js');
const D=require('../src/dispatch.js');
const reload=s=>D.restore(JSON.stringify(s));
const bypass=R.metres({x:67,z:-55});

function leave(s,target,points=[]) {
  s.target=target;
  s.points=points;
  const path=D.route(s);
  assert.equal(path.error,'');
  assert.ok(D.launch(s));
  assert.ok(!D.launch(s));
  return path;
}
function finishTrip(s) {
  const path=D.route(s);
  assert.equal(path.error,'');
  for(let i=0;D.moving.includes(s.phase)&&i<1000;i++)D.advance(s,path,.2);
  assert.ok(!D.moving.includes(s.phase));
}
function tune(s) {
  if(s.target==='power') {
    for(s.fuses=0;s.fuses<16&&!D.solved(s);s.fuses++){}
  }
  if(s.target==='shop'){
    const start=s.latches;
    for(let n=1;n<16&&!D.solved(s);n++){
      s.latches=start;
      D.latchMasks.forEach((mask,i)=>{if(n&(1<<i))s.latches^=mask;});
    }
  }
  if(s.target==='radio')s.dial=s.freq;
  if(s.target==='exit')s.pin=D.code(s);
  assert.ok(D.solved(s));
}
test('route rejects locked, unsafe, out-of-bounds and over-budget journeys',()=>{
  const s=R.fresh();
  assert.equal(D.launch(s),false);
  for(const [id,points] of [['exit',[]],['power',[]],['radio',[{x:1,z:2}]],['radio',[{x:175,z:3}]],['shop',[{x:95,z:-80}]]]){
    s.target=id;s.points=points.map(R.metres);
    assert.ok(D.route(s).error);
    assert.equal(D.launch(s),false);
  }
  s.target='power';s.points=[bypass];
  assert.equal(D.route(s).error,'');
  s.capacity=D.route(s).cost-1;
  assert.match(D.route(s).error,/还差 1 米/);
});
test('curved rails follow free ground and line up with tunnel',()=>{
  const s=R.fresh();
  for(const target of ['radio','shop','clinic','power','exit']){
    if(target==='exit')R.parts.forEach(k=>R.arrive(s,k));
    const path=R.plan(s,target==='power'?[bypass]:[],target);
    assert.equal(path.error,'');
    for(let d=32*R.scale;d<path.length;d+=.2)assert.ok(R.free(path.at(d)));
    assert.deepEqual(path.at(path.length),R.sites[target]);
    if(target==='exit')assert.equal(path.at(path.length-9).x,0);
  }
});
test('pickup is swept across large frames, survives save and cannot be collected twice',()=>{
  let s=R.fresh();
  const path=leave(s,'radio',[R.supply[0]]);
  assert.equal(D.advance(s,path,1).length,0);
  s=reload(s);assert.equal(s.capacity,550);
  assert.equal(D.advance(s,D.route(s),1000).length,1);
  assert.equal(s.capacity,670);
  R.collect(s,'track');assert.equal(s.capacity,670);
  s=reload(s);assert.equal(s.phase,'inspect');
  D.recall(s);finishTrip(s);
  assert.equal(s.day,2);assert.equal(s.air,4);assert.equal(R.count(s),0);
  assert.equal(leave(s,'radio',[R.supply[0]]).grabs.length,0);
});
test('all possible relay, fuse and latch puzzles have a solution',()=>{
  for(const target of R.parts)for(let n=0;n<36;n++){
    const s=R.fresh();
    s.freq=3+n%6;s.codes.shop=1+n%9;s.amps=[7,9,10,11][n%4];
    leave(s,target,target==='power'?[bypass]:[]);finishTrip(s);
    assert.equal(D.solved(s),false);
    tune(s);assert.ok(D.confirm(s));assert.equal(s.phase,'report');
    assert.equal(D.confirm(s),false);
    assert.equal(R.count(s),1);
  }
});
test('wrong submission or returning on the last filter causes loss',()=>{
  for(const cause of ['wrong','recall']){
    const s=R.fresh();s.air=1;leave(s,'radio');finishTrip(s);
    if(cause==='wrong')assert.equal(D.confirm(s),false);
    else {D.recall(s);finishTrip(s);}
    assert.equal(s.phase,'lost');assert.equal(s.air,0);
    assert.equal(reload(s).phase,'lost');
  }
});
for(const clinic of [false,true])test('complete trip with reload at each transition, clinic='+clinic,()=>{
  let s=R.fresh();
  for(const id of ['power','shop',...(clinic?['clinic']:[]),'radio']){
    const path=leave(s,id,id==='power'?[bypass]:id==='shop'?[R.supply[1]]:[]);
    D.advance(s,path,1);s=reload(s);finishTrip(s);
    s=reload(s);tune(s);assert.ok(D.confirm(s));
    s=reload(s);assert.equal(s.phase,'report');
    D.recall(s);s=reload(s);finishTrip(s);s=reload(s);
    assert.ok(R.plan(s,[],id).error);
  }
  assert.equal(s.air,clinic?4:3);
  assert.equal(new Set(D.code(s)).size,3);
  assert.equal(R.count(s),3);
  leave(s,'exit');finishTrip(s);
  s.pin='00';D.confirm(s);s.pin='000';D.confirm(s);
  assert.equal(s.pin,'');assert.equal(s.air,clinic?3:2);
  tune(s);D.confirm(s);assert.equal(s.phase,'escape');
  D.advance(s,D.route(s),1);s=reload(s);assert.equal(s.distance,0);
  assert.ok(s.gate>0 && s.gate<1);
  finishTrip(s);assert.equal(reload(s).phase,'won');
  assert.ok(s.run>900);
});
test('ignore corrupt saves',()=>{
  for(const raw of [null,'','{','[]',JSON.stringify({...R.fresh(),phase:'out'}),JSON.stringify({...R.fresh(),points:[null]})])
    assert.equal(D.restore(raw),null);
});

test('long crossings have a reachable, unblocked lay-by and a bounded travel time',()=>{
  for(const [id,points] of [['radio',[]],['radio',[R.supply[0]]],['shop',[R.supply[1]]],
     ['power',[bypass]],['clinic',[]],['exit',[]]]){
    const s=R.fresh();
    if(id==='exit')R.parts.forEach(k=>R.arrive(s,k));
    const p=leave(s,id,points);
    assert.ok(p.length>=400);
    assert.ok(p.fire && R.free(p.fire));
    assert.ok(!R.near(p.line,p.fire,5.5));
    assert.ok(!R.zones.some(z=>R.distance(z,p.fire)<z.r));
    const dt=1/60;
    let frames=0;
    while(s.phase==='out'&&++frames<1500)D.advance(s,p,dt);
    assert.equal(s.phase,'inspect');
    assert.ok(frames*dt<20);
    assert.equal(s.threat,'hit');
  }
});
test('stop, search and leave are resumable, with a single bonus across all trips',()=>{
  let s=R.fresh();
  for(const id of ['radio','clinic']){
    const p=leave(s,id);
    assert.equal(D.interact(s,p),'');
    s.distance=p.fire.stop-55;
    assert.equal(D.interact(s,p),'camp');
    s=reload(s);D.advance(s,D.route(s),120);
    assert.equal(s.phase,'camp');
    assert.equal(s.distance,p.fire.stop);
    assert.ok(!D.velocity(s,p));
    s=reload(s);assert.ok(D.search(s));
    s=reload(s);assert.ok(!D.search(s));assert.equal(s.air,id==='radio'?6:5);
    D.leaveCamp(s);assert.equal(s.phase,'out');
    s=reload(s);assert.equal(D.interact(s,p),'');
    s.distance=p.ambush-55;
    assert.equal(D.interact(s,p),'horn');
    assert.equal(D.interact(s,p),'');
    s=reload(s);finishTrip(s);assert.equal(s.threat,'fled');
    D.recall(s);finishTrip(s);
  }
});
test('the horn prevents impact, and impact only slows one outbound section',()=>{
  for(const horn of [false,true]){
    const s=R.fresh(),p=leave(s,'shop');
    s.distance=p.ambush-12;
    if(horn)D.interact(s,p);
    D.advance(s,p,.2);
    assert.equal(s.threat,horn?'fled':'hit');
    assert.equal(D.velocity(s,p),horn?34:13);
    s.distance=p.ambush+23;
    assert.equal(D.velocity(s,p),34);assert.equal(s.air,5);
    finishTrip(s);D.recall(s);s.distance=p.ambush;
    assert.equal(D.encounter(s,p),'');assert.equal(D.velocity(s,p),34);
  }
});
test('1.1 trip saves preserve position, supplies, and the final tunnel travel distance',()=>{
  const old={...R.fresh(),version:4,target:'radio',capacity:205,points:[{x:-72,z:-53}],taken:{track:true},phase:'out',distance:61};
  delete old.camp;delete old.camps;delete old.threat;
  const s=reload(old);
  assert.equal(s.version,5);assert.equal(s.distance,183);assert.equal(s.capacity,670);
  assert.equal(s.points[0].x,R.supply[0].x);assert.equal(D.route(s).grabs.length,0);
  assert.deepEqual(reload(s),s);
  const last={...old,phase:'escape',target:'exit',points:[],gate:1};
  R.parts.forEach(k=>R.arrive(last,k));last.pin=D.code(last);
  assert.equal(reload(last).distance,61);
  assert.equal(reload({...s,phase:'camp'}),null);
  assert.equal(reload({...old,points:[null]}),null);
});

test('camp, clinic and box filters can extend a save to day nine',()=>{
  let s=R.fresh();
  const p=leave(s,'clinic');
  s.distance=p.fire.stop-30;D.interact(s,p);D.advance(s,p,10);
  assert.equal(D.search(s),true);
  D.leaveCamp(s);finishTrip(s);D.confirm(s);D.recall(s);finishTrip(s);
  leave(s,'shop',[R.supply[1]]);finishTrip(s);D.recall(s);finishTrip(s);
  assert.equal(s.air,7);
  for(let day=3;day<=8;day++){
    leave(s,'radio');finishTrip(s);D.recall(s);finishTrip(s);s=reload(s);
    assert.equal(s.day,day+1);
  }
  assert.equal(s.air,1);
  leave(s,'radio');finishTrip(s);D.recall(s);finishTrip(s);
  assert.equal(reload(s).phase,'lost');
});
