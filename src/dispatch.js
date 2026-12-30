/* Deterministic trip state. Metres along the outbound path are used on both legs. */
(function(root, R) {
  'use strict';
  const moving = ['out','back','escape'];
  const phases = [...moving,'day','camp','inspect','report','lost','won'];
  const fuseValues = [1,2,4,6];
  const latchMasks = [3,7,14,12];
  const tunnelLength = 100;

  function route(s) {
    // The train may have already recovered the clue when a return trip is loaded.
    const state = s.phase === 'day' ? s : {...s,found:{...s.found,[s.target]:false}};
    return R.plan(state,s.points,s.target);
  }
  function launch(s) {
    const path = route(s);
    if (s.phase !== 'day' || !s.target || !path || path.error) return false;
    s.phase = 'out';
    s.camp='idle';s.threat='waiting';
    s.distance = 0;
    s.dial = s.fuses = 0;
    s.pin = '';
    // Every initial combination is reachable by pressing at most four latches.
    s.latches = [5,10,0,1,8,4,2,9,6][s.codes.shop-1];
    return true;
  }
  function amps(s) {
    return fuseValues.reduce((sum,n,i) => sum + ((1<<i)&s.fuses ? n : 0),0);
  }
  function code(s) {
    return R.parts.map(k => s.found[k] ? s.codes[k] : '·').join('');
  }
  function solved(s) {
    switch (s.target) {
      case 'radio': return s.dial === s.freq;
      case 'power': return amps(s) === s.amps;
      case 'shop': return s.latches === 15;
      case 'clinic': return true;
      case 'exit': return R.complete(s) && s.pin === code(s);
      default: return false;
    }
  }
  function confirm(s) {
    if (s.phase !== 'inspect') return false;
    if (s.target === 'exit' && s.pin.length < 3) return false;
    if (!solved(s)) {
      s.stories.unshift({day:s.day,text:R.sites[s.target].name+' · 远程连接中断，滤芯 −1 天'});
      s.pin = '';
      if (--s.air <= 0) s.phase = 'lost';
      return false;
    }
    if (s.target === 'exit') {
      s.phase = 'escape';
      s.distance = 0;
      s.gate = 0;
    } else {
      R.arrive(s,s.target);
      s.phase = 'report';
    }
    return true;
  }
  function recall(s) {
    if (!['inspect','report'].includes(s.phase)) return;
    if (s.phase==='inspect') s.stories.unshift({day:s.day,text:'中止调查 · '+ R.sites[s.target].name});
    s.phase = 'back';
  }
  function encounter(s,path){
    if(s.phase!=='out')return '';
    const {fire,ambush}=path;
    if(fire && s.camp==='idle' && !s.camps[s.target] && s.distance>=fire.stop-95 && s.distance<fire.stop)return 'camp';
    if(s.threat==='waiting' && s.distance>=ambush-98 && s.distance<ambush-8)return 'horn';
    return '';
  }
  function interact(s,path){
    const event=encounter(s,path);
    if(event==='camp')s.camp='braking';
    if(event==='horn'){
      s.threat='fled';
      s.stories.unshift({day:s.day,text:'轨道上的黑影听见汽笛，退回了林子。'});
    }
    return event;
  }
  function search(s){
    if(s.phase!=='camp'||s.camps[s.target])return false;
    const first=!Object.keys(s.camps).length;
    const notes={
      radio:'湿透的呼叫单上写着「接收机刻度 '+s.freq+'」。',
      power:'工人的手套里夹着一张纸条。「备用电流 '+s.amps+' A」。',
      shop:'一张压在石头下的草图标明，左右两端的锁扣只会带动一个邻扣。',
      clinic:'急救箱被搬回了医务站。雪松下只剩消毒棉的气味。',
      exit:'最后一页路簿上依次写着「呼号、供电、舱室」。背面沾着炭灰。'
    };
    if(first)s.air++;
    const text=notes[s.target]+(first?' 找到一枚备用滤芯，滤芯 +1 天。':'');
    s.camps[s.target]=true;
    s.stories.unshift({day:s.day,text:'林间火堆 · '+text});
    return true;
  }
  function leaveCamp(s){
    if(s.phase!=='camp')return;
    s.phase='out';s.camp='passed';
  }
  function velocity(s,path) {
    if (!moving.includes(s.phase)) return 0;
    if (s.phase === 'escape') return s.gate < 1 ? 0 : Math.min(17, 3+Math.sqrt(12*s.distance));
    const stop=s.phase==='out'&&s.camp==='braking'?path.fire.stop:path.length;
    const start=s.phase==='out'&&s.camp==='passed'?path.fire.stop:0;
    const limit=s.phase==='out'&&s.threat==='hit'&&s.distance<path.ambush+20?13:34;
    return Math.min(limit,4+Math.sqrt(21*Math.max(0,Math.min(s.distance-start,stop-s.distance))));
  }
  // Sweep each traversed segment, including bends crossed during fast-forward.
  function gather(s,path,from,to) {
    const grabbed = [];
    let offset = 0;
    for (let i=1; i<path.line.length; i++) {
      const a=path.line[i-1], b=path.line[i], len=R.distance(a,b);
      if (len>0 && offset+len>=from && offset<=to) {
        const p=R.mix(a,b,Math.max(0,(from-offset)/len)), q=R.mix(a,b,Math.min(1,(to-offset)/len));
        for (const item of path.grabs) {
          if (!s.taken[item.id] && R.lineDistance(item,p,q)<7*R.scale) {
            R.collect(s,item.id);
            grabbed.push(item);
          }
        }
      }
      offset+=len;
      if (offset>=to) break;
    }
    return grabbed;
  }
  function advance(s,path,dt) {
    if (!moving.includes(s.phase) || !Number.isFinite(dt) || dt<=0) return [];
    const out=s.phase==='out', escape=s.phase==='escape';
    if (escape && s.gate<1) {
      s.gate=Math.min(1,s.gate+dt/2.4);
      return [];
    }
    const prev=s.distance, end=escape?tunnelLength:path.length;
    const next=prev+velocity(s,path)*dt*(s.phase==='back'?-1:1);
    const braking=out&&s.camp==='braking';
    s.distance=Math.max(0,Math.min(braking?path.fire.stop:end,next));
    s.run+=Math.abs(s.distance-prev);
    const items=out ? gather(s,path,prev,s.distance) : [];
    if(braking&&s.distance>=path.fire.stop)s.phase='camp';
    if(out&&s.threat==='waiting'&&s.distance>=path.ambush-8){
      s.threat='hit';
      s.stories.unshift({day:s.day,text:'黑影撞上车头，D-07 紧急减速。下次试试鸣笛。'});
    }
    if (out && s.distance>=end) s.phase='inspect';
    if (escape && s.distance>=end) s.phase='won';
    if (s.phase==='back' && s.distance<=0) R.dawn(s);
    return items;
  }

  function restore(raw) {
    let s;
    try { s=JSON.parse(raw); } catch { return null; }
    const int=(x,min,max)=>Number.isInteger(x) && x>=min && x<=max;
    if(s?.version===4 && Array.isArray(s.points) && s.points.every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z))
       && [165,205].includes(s.capacity) && Number.isFinite(s.distance)){
      s.version=5;s.camp='idle';s.camps={};s.threat='waiting';
      s.capacity=s.capacity===205?670:550;
      s.points=s.points.map(R.metres);
      if(!['escape','won'].includes(s.phase))s.distance*=R.scale;
    }
    if (!s || s.version!==5 || !phases.includes(s.phase) ||
        !['idle','braking','passed'].includes(s.camp) || !['waiting','hit','fled'].includes(s.threat) ||
        !s.camps || typeof s.camps!=='object' || Array.isArray(s.camps) ||
        !Object.keys(s.camps).every(k=>Object.hasOwn(R.sites,k)&&s.camps[k]===true) ||
        !int(s.day,1,9) || !int(s.air,s.phase==='lost'?0:1,9) ||
        !s.found || !s.taken || !s.codes || !R.parts.every(k=>int(s.codes[k],1,9)) ||
        ![7,9,10,11].includes(s.amps) || !int(s.freq,3,8) ||
        !int(s.dial,0,10) || !int(s.fuses,0,15) || !int(s.latches,0,15) ||
        ![550,670].includes(s.capacity) || !Number.isFinite(s.gate) || s.gate<0 || s.gate>1 ||
        !Number.isFinite(s.run) || !Number.isFinite(s.distance) || s.distance<0 ||
        typeof s.pin!=='string' || !/^[0-9]{0,3}$/.test(s.pin) ||
        !Array.isArray(s.stories) || !s.stories.every(e=>e && int(e.day,1,9) && typeof e.text==='string') ||
        !Array.isArray(s.points) || s.points.length>8 ||
        !s.points.every(p=>p && Number.isFinite(p.x) && Number.isFinite(p.z) && R.free(p)) ||
        (s.target!=='' && (typeof s.target!=='string' || !Object.hasOwn(R.sites,s.target)))) return null;
    if (s.phase!=='day' && s.phase!=='lost') {
      const path=route(s);
      if (!s.target || !path || path.error || s.distance>path.length+.001) return null;
      if((s.phase==='camp'||s.camp!=='idle')&&!path.fire)return null;
      if(s.phase==='camp'&&(s.camp!=='braking'||Math.abs(s.distance-path.fire.stop)>.001))return null;
      if (['escape','won'].includes(s.phase) && (s.target!=='exit' || !solved(s))) return null;
    }
    return s;
  }
  const api={moving,fuseValues,latchMasks,tunnelLength,route,launch,amps,code,solved,confirm,recall,encounter,interact,search,leaveCamp,velocity,advance,restore};
  root.Dispatch=api;
  if (typeof module!=='undefined') module.exports=api;
})(globalThis,typeof module!=='undefined' ? require('./rules.js') : globalThis.Rail);
