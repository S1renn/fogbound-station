// Contextual bindings power both the prompt strip and the actions it advertises.
class PadUI {
  constructor(game) {
    this.g=game;
    this.cursor=null;
    this.focus=null;
    this.reader=new Controller.Reader({
      layout:()=>this.layout(),
      axisMode:()=>this.mode(),
      change:active=>{
        game.release();
        game.world.lookYaw=game.world.lookPitch=0;
        document.body.classList.toggle('using-pad',active);
        if(active)document.activeElement?.blur();
        this.refresh();
        this.redraw();
      },
      detect:()=>{
        document.querySelector('#padDisconnected')?.remove();
        this.refresh();
      },
      disconnect:active=>{
        if(active){
          const {s,modal,view}=game.state();
          if(s&&!modal&&view!=='ending')game.action('pause');
          const top=document.querySelector('dialog[open] .panelTop');
          const message='手柄已断开，可使用键盘或重新连接。';
          if(top)top.insertAdjacentHTML('afterend','<p id="padDisconnected" class="warn">'+message+'</p>');
          else game.toast(message);
        }
        this.refresh();
      },
      command:key=>this.press(key),
      analog:(stick,dt)=>this.analog(stick,dt)
    });
  }
  layout(){
    return Controller.layouts[this.g.settings.layout]||Controller.layouts[this.reader.auto];
  }
  mode(){
    const {s,modal,view}=this.g.state();
    if(modal||view==='title'||view==='ending'||view==='camp'||view==='site')return 'menu';
    if(view==='map'&&s.phase==='day')return 'chart';
    return view;
  }
  redraw(){
    if(this.g.state().view==='map')this.g.redraw();
    this.showCursor();
  }
  preview(){
    const preview=document.querySelector('#layoutSample');
    if(!preview)return;
    const layout=this.layout();
    preview.innerHTML=Controller.sample(layout);
    document.querySelector('#layoutStatus').textContent=this.reader.device===null?'未连接 · '+layout.name+' 预览':'已连接 · '+layout.name;
    document.querySelectorAll('[data-a="layout"]').forEach(el=>{
      const chosen=this.g.settings.layout===el.dataset.index;
      el.className=chosen?'selected':'soft';
      el.setAttribute('aria-pressed',String(chosen));
    });
  }
  focusOn(el){
    if(this.focus!==el){
      this.focus?.removeAttribute('data-pad-focus');
      this.focus=el;
      if(el){
        el.setAttribute('data-pad-focus','');
        const scroll=el.closest('dialog,.terminal');
        if(scroll){
          const b=el.getBoundingClientRect(),box=scroll.getBoundingClientRect();
          const edge=box.bottom-(scroll.querySelector('#dialogHints')?.offsetHeight||0);
          if(b.bottom>edge-12)scroll.scrollTop+=b.bottom-edge+18;
          if(b.top<box.top+10)scroll.scrollTop+=b.top-box.top-18;
        }
      }
    }
  }
  rows(){
    const {s,view,modal}=this.g.state();
    const all=selector=>Array.from(document.querySelectorAll(selector));
    if(modal){
      if(modal==='settings')return [
        all('#volume'),all('[data-a="quality"]'),all('[data-a="layout"]'),all('[data-a="weather"]'),all('#still'),
        all('dialog [data-a="full"]'),all('dialog .primary')
      ];
      if(modal==='new'||modal==='recall')return [all('dialog .choices button')];
      if(modal==='pause')return all('dialog .stack button').map(b=>[b]);
      return [];
    }
    if(view==='title')return all('nav button').map(b=>[b]);
    if(view==='ending')return [all('.ending button')];
    if(view==='site'&&s.phase==='inspect'){
      if(s.target==='exit'){
        const keys=all('.pad button');
        return [0,3,6,9].map(i=>keys.slice(i,i+3));
      }
      if(s.target==='shop'||s.target==='power')return [all('.breaker')];
      if(s.target==='radio')return all('#dial').map(el=>[el]);
    }
    return [];
  }
  refresh(){
    const {s,modal,view}=this.g.state();
    const enabled=this.reader.enabled;
    this.preview();
    if(!enabled){
      this.focusOn(null);
      return;
    }
    if(this.mode()==='chart'){
      if(!this.cursor){
        const dest=Rail.sites[s.target||UI.next(s)];
        this.cursor={x:dest.x,z:dest.z};
      }
      this.showCursor();
    }else if(view!=='map')this.cursor=null;
    const rows=this.rows();
    if(!rows.some(row=>row.includes(this.focus)))this.focusOn(rows[0]?.[0]||null);
    if(modal==='help')document.querySelector('#padManual').innerHTML=this.manual();
    this.prompts();
  }
  manual(){
    const l=this.layout();
    return `左摇杆移动或控制光标，右摇杆环视、平移或滚动。方向键切换站点和选项。${l.shoulders} 切换标记，${l.triggers} 缩放。按下右摇杆重置地图。${l.select} 查看日志，${l.start} 暂停。`;
  }
  bindings(){
    const {s,modal,view,nearby,path,speed}=this.g.state();
    const pick=['确认','pick'], close=['返回','close'], log=['日志','log'], pause=['暂停','pause'];
    if(modal){
      const menu=['选择'], scroll=['滚动'];
      if(['help','log','note'].includes(modal))return {rs:scroll,back:close,ok:['关闭','close']};
      const result={dpad:menu,back:close,ok:pick};
      if(modal==='settings'&&this.focus?.id==='volume')return {dpad:['调节音量'],back:close,ok:['完成','close']};
      return result;
    }
    if(view==='title')return {dpad:['选择'],west:['设置','settings'],north:['手册','help'],ok:pick};
    if(view==='ending')return {dpad:['选择'],back:['主菜单','home'],ok:pick};
    if(view==='platform')return {ls:['移动'],rs:['环视'],start:pause,west:log,north:['调度图','map'],ok:nearby==='note'?['读纸条','note']:['操作调度台','map']};
    if(this.mode()==='chart'){
      const target=this.hover();
      const name=target?.kind==='site'?(target.key===s.target?'取消选站':'选择站点'):
        target?.kind==='supply'?'切换补给':target?'移除途经点':'添加途经点';
      return {ls:['光标'],dpad:['换站'],triggers:['缩放'],west:['撤销','undo',!path],north:[s.target==='exit'?'撤离':'发车','launch',!s.target||!!path?.error],back:['站台','platform'],ok:[name,'plot']};
    }
    if(view==='camp'){
      const depart=['继续行车','depart'];
      const rs=['环视'];
      return s.camps[s.target]?{rs,west:log,ok:depart}:{rs,west:log,back:depart,ok:['搜查木箱','search']};
    }
    if(view==='site'){
      if(s.phase==='report')return {west:log,ok:['返回雾谷站','return']};
      const abort=['放弃调查','recall'];
      const confirm=['提交','confirm',s.target==='exit'&&s.pin.length!==3];
      if(s.target==='radio')return {dpad:['调频'],west:log,back:abort,ok:['接收信号','confirm']};
      if(s.target==='clinic')return {back:abort,ok:['装车回收','confirm']};
      if(s.target==='exit')return {dpad:['选择'],select:log,west:['退格','erase'],north:confirm,back:abort,ok:['按键','pick']};
      return {dpad:['选择'],west:s.target==='shop'?['提示','hint']:log,north:confirm,back:abort,ok:['切换','pick']};
    }
    const changeSpeed=[speed===1?'三倍速':'常速','speed'];
    if(s.phase==='escape')return {start:pause,ok:changeSpeed};
    const event=Dispatch.encounter(s,path);
    return {rs:['环视'],start:pause,west:log,north:['切换视角','camera'],
      ...(event?{back:[event==='camp'?'停车调查':'鸣笛驱赶','interact']}:{}),ok:changeSpeed};
  }
  prompts(){
    if(!this.reader.enabled)return;
    const {modal}=this.g.state();
    const host=document.querySelector(modal?'#dialogHints':'#padHints');
    if(!host)return;
    const layout=this.layout(), bindings=this.bindings();
    const markup=Object.entries(bindings).map(([key,[text,,dim]])=>Controller.hint(layout,key,text,dim)).join('');
    if(host._last!==markup){
      host.innerHTML=markup;host._last=markup;
    }
  }
  navigate(key){
    const {modal}=this.g.state();
    const dx=key==='right'?1:key==='left'?-1:0, dy=key==='down'?1:key==='up'?-1:0;
    if(this.mode()==='chart'){
      this.cycle(dx||dy);return;
    }
    if(modal==='log'||modal==='help'){
      const box=document.querySelector(modal==='log'?'.records':'#overlay');
      box.scrollTop+=(dy||dx)*68;return;
    }
    if(this.focus?.id==='dial'){
      this.g.action((dx||-dy)>0?'up':'down');return;
    }
    if(this.focus?.id==='volume'&&dx){
      this.focus.value=Number(this.focus.value)+dx*5;
      this.focus.dispatchEvent(new Event('input',{bubbles:true}));
      return;
    }
    const rows=this.rows();
    const i=rows.findIndex(row=>row.includes(this.focus));
    if(i<0)return;
    const j=rows[i].indexOf(this.focus);
    if(rows.length===1 || dx){
      const row=rows[i];
      this.focusOn(row[(j+(dx||dy)+row.length)%row.length]);
    }else{
      const row=rows[(i+dy+rows.length)%rows.length];
      this.focusOn(row.find(el=>el.classList.contains('selected'))||row[Math.min(j,row.length-1)]);
    }
    this.prompts();
  }
  press(key){
    const {s,view,modal}=this.g.state();
    this.g.unlock();
    if(['up','down','left','right'].includes(key))return this.navigate(key);
    if(key==='start'&&modal)return this.g.action('close');
    if(!modal&&s&&view!=='ending'){
      if(key==='start')return this.g.action('pause');
      if(key==='select')return this.g.action('log');
    }
    if(this.mode()==='chart'){
      if(key==='lb'||key==='rb')return this.cycle(key==='lb'?-1:1,true);
      if(['lt','rt','r3'].includes(key)){
        this.g.action({lt:'out',rt:'in',r3:'center'}[key]);
        return this.showCursor();
      }
      if(key==='l3')return this.g.action('clear');
    }
    const binding=this.bindings()[key];
    if(!binding||!binding[1]||binding[2])return;
    const a=binding[1];
    if(a==='pick'){
      if(this.focus?.id==='volume')this.g.action('close');
      else this.focus?.click();
      return;
    }
    this.g.click();
    if(a==='plot'){
      const item=this.hover();
      if(item)this.g.action(item.kind,item.key);
      else this.g.point(this.cursor);
    }else if(a==='camera'){
      this.g.action(({cab:'chase',chase:'map',map:'cab'})[view]);
    }else this.g.action(a);
  }
  items(){
    const s=this.g.state().s;
    return [
      ...Object.entries(Rail.sites).map(([key,p])=>({kind:'site',key,p})),
      ...Rail.supply.filter(t=>!s.taken[t.id]).map(p=>({kind:'supply',key:p.id,p})),
      ...s.points.map((p,key)=>({kind:'drop',key,p}))
    ];
  }
  hover(){
    if(!this.cursor)return null;
    return this.items().find(t=>Rail.distance(t.p,this.cursor)<Rail.scale*(t.kind==='site'?10:7));
  }
  cycle(step,all=false){
    const items=this.items().filter(t=>all?t.kind!=='drop':t.kind==='site');
    const i=items.findIndex(t=>Rail.distance(t.p,this.cursor)<10*Rail.scale);
    const p=items[i<0?0:(i+step+items.length)%items.length].p;
    this.cursor={x:p.x,z:p.z};this.showCursor();this.prompts();
  }
  showCursor(){
    const el=document.querySelector('#padCursor');
    if(!el||!this.cursor||!this.reader.enabled||this.mode()!=='chart')return;
    const target=this.hover();
    const w=this.g.world;
    let p=w.project(target?.p||this.cursor,0);
    if(w.chart.zoom>1){
      const dx=clamp(p.x,40,w.w-40)-p.x,dy=clamp(p.y,w.chart.top,w.h-w.chart.bottom)-p.y;
      if(Math.abs(dx)+Math.abs(dy)>.25){
        this.g.pan(dx,dy);p=w.project(target?.p||this.cursor,0);
      }
    }
    el.classList.toggle('snapped',!!target);
    el.style.transform=`translate3d(${p.x}px,${p.y}px,0)`;
  }
  analog(input,dt){
    const {modal,view,s}=this.g.state();
    const {x,y,rx,ry}=input,w=this.g.world;
    if(modal){
      if(ry)document.querySelector(modal==='log'?'.records':'#overlay').scrollTop+=ry*dt*440;
    }else if(view==='platform'){
      w.player.yaw-=rx*2.6*dt;
      w.player.pitch=clamp(w.player.pitch-ry*1.85*dt,-1.28,1.25);
    }else if(this.mode()==='chart'){
      if(x||y||rx||ry){
        const step=dt*124*Rail.scale/w.chart.zoom,[left,right,top,bottom]=Rail.bounds;
        this.cursor.x=clamp(this.cursor.x+x*step,left,right);
        this.cursor.z=clamp(this.cursor.z+y*step,top,bottom);
        if((rx||ry)&&w.chart.zoom>1)this.g.pan(-rx*dt*480,-ry*dt*480);
        this.showCursor();this.prompts();
      }
    }else if(view==='camp'){
      w.lookYaw=rx*.65;w.lookPitch=-ry*.4;
      if(ry)document.querySelector('.terminal').scrollTop+=ry*dt*370;
    }else if(view==='site'){
      if(ry)document.querySelector('.terminal').scrollTop+=ry*dt*370;
    }else if(s&&['cab','chase'].includes(view)){
      w.lookYaw=-rx*1.2;w.lookPitch=-ry*.54;
    }
  }
}
