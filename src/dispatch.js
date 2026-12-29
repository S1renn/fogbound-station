/* Deterministic trip state. Metres along the outbound path are used on both legs. */
(function(root, R) {
  'use strict';
  const moving = ['out','back','escape'];
  const phases = [...moving,'day','inspect','report','lost','won'];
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
  function velocity(s,path) {
    if (!moving.includes(s.phase)) return 0;
    if (s.phase === 'escape') return s.gate < 1 ? 0 : Math.min(17, 3+Math.sqrt(12*s.distance));
    return Math.min(16, 3+Math.sqrt(10*Math.max(0,Math.min(s.distance,path.length-s.distance))));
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
          if (!s.taken[item.id] && R.lineDistance(item,p,q)<7) {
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
    s.distance=Math.max(0,Math.min(end,next));
    s.run+=Math.abs(s.distance-prev);
    const items=out ? gather(s,path,prev,s.distance) : [];
    if (out && s.distance>=end) s.phase='inspect';
    if (escape && s.distance>=end) s.phase='won';
    if (s.phase==='back' && s.distance<=0) R.dawn(s);
    return items;
  }

  function restore(raw) {
    let s;
    try { s=JSON.parse(raw); } catch { return null; }
    const int=(x,min,max)=>Number.isInteger(x) && x>=min && x<=max;
    if (!s || s.version!==4 || !phases.includes(s.phase) ||
        !int(s.day,1,8) || !int(s.air,s.phase==='lost'?0:1,8) ||
        !s.found || !s.taken || !s.codes || !R.parts.every(k=>int(s.codes[k],1,9)) ||
        ![7,9,10,11].includes(s.amps) || !int(s.freq,3,8) ||
        !int(s.dial,0,10) || !int(s.fuses,0,15) || !int(s.latches,0,15) ||
        ![165,205].includes(s.capacity) || !Number.isFinite(s.gate) || s.gate<0 || s.gate>1 ||
        !Number.isFinite(s.run) || !Number.isFinite(s.distance) || s.distance<0 ||
        typeof s.pin!=='string' || !/^[0-9]{0,3}$/.test(s.pin) ||
        !Array.isArray(s.stories) || !s.stories.every(e=>e && int(e.day,1,8) && typeof e.text==='string') ||
        !Array.isArray(s.points) || s.points.length>8 ||
        !s.points.every(p=>p && Number.isFinite(p.x) && Number.isFinite(p.z) && R.free(p)) ||
        (s.target!=='' && (typeof s.target!=='string' || !Object.hasOwn(R.sites,s.target)))) return null;
    if (s.phase!=='day' && s.phase!=='lost') {
      const path=route(s);
      if (!s.target || !path || path.error || s.distance>path.length+.001) return null;
      if (['escape','won'].includes(s.phase) && (s.target!=='exit' || !solved(s))) return null;
    }
    return s;
  }
  const api={moving,fuseValues,latchMasks,tunnelLength,route,launch,amps,code,solved,confirm,recall,velocity,advance,restore};
  root.Dispatch=api;
  if (typeof module!=='undefined') module.exports=api;
})(globalThis,typeof module!=='undefined' ? require('./rules.js') : globalThis.Rail);
