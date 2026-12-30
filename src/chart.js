// All markers, pointer picks and the rails use the world's orthographic camera.
class RouteChart {
  constructor(world) {
    this.world=world;
    this.reset();
  }
  reset() {
    Object.assign(this.world.chart,{zoom:1,x:0,z:0});
  }
  zoom(delta) {
    const c=this.world.chart;
    c.zoom=clamp(c.zoom*delta,1,3);
    if(c.zoom===1)this.reset();
  }
  pan(dx,dy) {
    const w=this.world, c=w.chart;
    const units=2*w.ortho.top/w.h, factor=(1-1/c.zoom)*Rail.scale;
    c.x=clamp(c.x-dx*units,-184*factor,184*factor);
    c.z=clamp(c.z-dy*units*1.098,-105*factor,105*factor);
  }
  train() {
    const dot=document.querySelector('#tracker');
    if(!dot)return;
    const p=this.world.project(this.world.pos,0);
    dot.style.transform=`translate(${p.x}px,${p.y}px)`;
  }
  draw(s,path) {
    const w=this.world, edit=s.phase==='day', c=w.chart;
    const lines=document.querySelector('#lines');
    if(!lines)return;
    c.top=document.querySelector('header').getBoundingClientRect().bottom+26;
    c.bottom=innerHeight-document.querySelector('.dock').getBoundingClientRect().top+18;
    w.setCamera();
    const xy=p=>w.project(p,0);
    const pts=list=>list.map(v=>{const {x,y}=xy(v);return x.toFixed(1)+','+y.toFixed(1);}).join(' ');
    const rect=(l,r,t,b)=>pts([{x:l,z:t},{x:r,z:t},{x:r,z:b},{x:l,z:b}]);
    const scale=xy({x:1,z:0}).x-xy({x:0,z:0}).x;
    let html=`<defs><pattern id="grid" patternUnits="userSpaceOnUse" width="${scale*60}" height="${scale*54.66}" x="${w.w/2-c.x*scale}" y="${xy({x:0,z:0}).y}">
        <path d="M0 0H${scale*60}M0 0V${scale*54.66}"/></pattern>
        <pattern id="stripe" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(35)">
        <rect width="2" height="8" fill="#f8684c" opacity=".34"/></pattern></defs>
        <rect width="100%" height="100%" fill="url(#grid)"/>
        <polygon points="${rect(...Rail.bounds)}" class="bounds"/>`;
    let markers='';
    const pin=(p,cls,content)=> {
      const {x,y}=xy(p);
      markers+=`<div class="node ${cls}" style="left:${x}px;top:${y}px">${content}</div>`;
    };
    for (const wall of Rail.walls) html+=`<polygon class="wall" points="${rect(...wall)}"/>`;
    for (const zone of Rail.zones) {
      const {x,y}=xy(zone),radius=scale*(zone.r+1);
      const shape=`cx="${x}" cy="${y}" rx="${radius}" ry="${radius*.911}"`;
      html+=`<ellipse ${shape} fill="#c43218" opacity=".25"/><ellipse ${shape} fill="url(#stripe)" stroke="#ff8669" stroke-dasharray="6 4" stroke-width="1.5"/>`;
      pin(zone,'danger',UI.icon('warning'));
    }
    if(path) {
      const line=pts(path.line);
      html+=`<polyline class="bed" points="${line}"/><polyline class="route ${path.error?'bad':''}" points="${line}"/>`;
    }
    pin({x:0,z:0},'start',`<div class="marker">${UI.icon('train')}</div><b>雾谷站</b>`);
    for (const [id,site] of Object.entries(Rail.sites)) {
      const done=s.found[id], active=s.target===id, locked=id==='exit'&&!Rail.complete(s);
      const symbol=done?'check':id==='exit'&&!locked?'exit':site.icon;
      const title=done?'已调查':locked?'还需 '+(3-Rail.count(s))+' 条线索':site.hint;
      const cls=`site ${done?'done':locked?'locked':active?'active':''} ${id==='exit'?'tunnel':''}`;
      pin(site,cls,UI.btn('site',`<span class="marker">${UI.icon(symbol)}</span><b>${site.name}</b>`,'','spot',
        `data-index="${id}" title="${title}" aria-label="${site.name}" ${edit?'':'disabled'}`));
    }
    for(const supply of Rail.supply) {
      if(s.taken[supply.id])continue;
      const selected=path?.grabs.some(item=>item.id===supply.id);
      pin(supply,'supply'+(selected?' active':''),UI.btn('supply',
        `<span class="marker">${UI.icon(supply.icon)}</span><b>${supply.id==='air'?'滤芯 +1':'钢轨 +120'}</b>`,'','spot',
        `data-index="${supply.id}" title="${supply.desc}" aria-label="${supply.name}" ${edit?'':'disabled'}`));
    }
    if(edit)s.points.forEach((point,i)=>{
      if(!Rail.supply.some(v=>Rail.distance(point,v)<1))pin(point,'waypoint',UI.btn('drop',i+1,'','',`title="移除途经点" data-index="${i}"`));
    });
    lines.innerHTML=html;
    document.querySelector('#markers').innerHTML=markers+(edit?'':'<div id="tracker"></div>');
    this.train();
  }
}
