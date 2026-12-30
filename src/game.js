(function(R,D,U) {
  'use strict';
  const $=selector=>document.querySelector(selector);
  const ui=$('#ui'), modal=$('#overlay'), canvas=$('#cv');
  const saveKey='fogbound.dispatch.4', optionsKey='fogbound.settings';
  const sound=new RailwaySound();
  const settings={volume:55,quality:1,still:matchMedia('(prefers-reduced-motion: reduce)').matches,layout:'auto',weather:'auto'};
  let pad;
  const keys=new Set();
  const tunnel=R.measure([R.sites.exit,{x:0,z:R.sites.exit.z-D.tunnelLength}]);
  const playerStart={x:-15.2,z:7.26,yaw:-1.094,pitch:.018,bob:0};
  let w,chart,s,path,view='title',camera='cab',speed=1,dirty=true,modalName='',previous='';
  let stored=null, storage=true, lastSave=0, soundLevel=55;
  let drag=null,stick=null,tap=null,nearby='',toastTimer, undo=[], lastFrame=0;
  try {
    const prefs=JSON.parse(localStorage.getItem(optionsKey));
    if(prefs) {
      if(Number.isFinite(prefs.volume))settings.volume=clamp(prefs.volume,0,100);
      if([.55,.8,1].includes(prefs.quality))settings.quality=prefs.quality;
      if(Object.hasOwn(Controller.layouts,prefs.layout))settings.layout=prefs.layout;
      if(['auto','clear','rain','storm'].includes(prefs.weather))settings.weather=prefs.weather;
      if(typeof prefs.still==='boolean')settings.still=prefs.still;
    }
    stored=D.restore(localStorage.getItem(saveKey));
  }catch {storage=false;}

  function toast(text) {
    const el=$('#toast');el.textContent=text;el.classList.add('show');
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3000);
  }
  function write(key,data) {
    try {localStorage.setItem(key,JSON.stringify(data));}
    catch {if(storage)toast('无法写入存档，本次进度只能保留到关闭窗口。');storage=false;}
  }
  function save(){
    if(!s)return;
    stored=s;
    write(saveKey,s);
    lastSave=performance.now();
  }
  function options() {
    write(optionsKey,settings);
    w.still=settings.still;w.air.mode=settings.weather;
    document.body.classList.toggle('still',settings.still);
    if(w.quality!==settings.quality) {w.quality=settings.quality;w.resize();dirty=true;}
    volume();
  }
  function volume(){
    if(settings.volume)soundLevel=settings.volume;
    sound.volume(document.hidden?0:settings.volume/(modal.open?240:100));
    const b=$('[data-a="sound"]');
    if(b){b.innerHTML=U.icon(settings.volume?'sound':'mute');b.title=settings.volume?'静音':'开启声音';b.setAttribute('aria-label',b.title);}
  }
  function release() {
    keys.clear();drag=stick=tap=null;
    $('#joystick')?.classList.remove('held');
  }
  function open(kind) {
    release();
    previous=modalName==='pause' && kind!=='pause'?'pause':'';
    modalName=kind;
    modal.innerHTML=U.panel(kind,s,settings)+'<div class="padStrip" id="dialogHints"></div>';
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;volume();pad.refresh();
  }
  function close(all=false) {
    if(!all&&previous){open(previous);return;}
    if(modal.open)modal.close();
    modalName=previous='';lastFrame=0;dirty=true;volume();if(!all)pad.refresh();
  }
  function home() {
    save();s=path=null;close(true);
    $('#toast').classList.remove('show');
    w.track(null);w.pose(null,0,false);
    w.dark=false;w.gate.position.y=0;w.open.visible=false;
    w.gate.visible=w.locked.visible=true;Object.values(w.crates).forEach(box=>box.visible=true);
    render('title');
  }
  function start(resume) {
    close(true);
    $('#toast').classList.remove('show');
    s=resume?stored:R.fresh();
    path=D.route(s);
    camera='cab';speed=1;undo=[];chart.reset();
    Object.assign(w.player,playerStart);
    w.lookYaw=w.lookPitch=0;
    w.night=s.phase==='day'?0:1;
    w.track(s.phase==='day'?null:path);
    save();
    phase();
    if(!storage)toast('本窗口无法保存进度，请保持窗口开启。');
  }
  function pose() {
    if(s.phase==='escape'){
      if(s.gate>=1 && w.view!=='cab')w.setView('cab');
      if(s.gate<1 && w.view!=='site')w.setView('site');
      if(s.distance>46)w.night=clamp(1-(s.distance-46)/37,0,1);
      if(s.distance>78)w.dark=false;
    }
    w.gate.position.y=9.6*s.gate;
    w.gate.visible=s.gate<1;
    w.locked.visible=s.phase!=='escape'&&s.phase!=='won';
    w.open.visible=!w.locked.visible;
    if(s.phase==='day')w.pose(null,0,false);
    else if(s.phase==='escape'||s.phase==='won')w.pose(tunnel,s.distance,false);
    else if(path)w.pose(path,s.distance,s.phase==='back');
  }
  function crates() {
    for(const id in w.crates)w.crates[id].visible=!s.taken[id];
  }
  function phase() {
    dirty=true;save();crates();
    w.dark=s.phase!=='day';w.air.day=s.day;
    w.lookPitch=w.lookYaw=0;
    w.site=s.target;
    if(s.phase==='day'){
      w.track(null);path=D.route(s);
      undo=[];chart.reset();camera='cab';speed=1;
      pose();render('platform');
    }else if(['lost','won'].includes(s.phase)){
      if(s.phase==='won'){w.track(null);pose();w.night=0;w.dark=false;}
      else {w.pose(null,0,false);w.night=1;}
      render('ending');
    }else{
      pose();
      if(s.phase==='camp')render('camp');
      else if(s.phase==='inspect'||s.phase==='report')render('site');
      else render(s.phase==='escape'?'cab':camera);
    }
  }
  function render(mode) {
    release();dirty=true;
    view=mode;nearby='';
    document.body.dataset.view=mode;
    w.setView(view==='ending'?s.phase:mode);
    if(mode==='title')ui.innerHTML=U.menu(stored,settings);
    else if(mode==='ending')ui.innerHTML=U.ending(s);
    else if(mode==='platform')ui.innerHTML=U.platform(s,settings);
    else if(mode==='camp')ui.innerHTML=U.camp(s,settings);
    else if(mode==='site'){
      ui.innerHTML=U.inspect(s,settings);
      if(s.phase==='inspect')instrument();
    }else if(s.phase==='day'){
      ui.innerHTML=U.planner(s,settings);
      plan();
    }else{
      ui.innerHTML=U.travel(s,settings,mode,speed);
      progress();
      if(mode==='map')chart.draw(s,path);
    }
    pad.refresh();
  }
  function plan() {
    path=D.route(s);
    $('#controls').innerHTML=U.planControls(s,path);
    chart.draw(s,path);dirty=true;
  }
  function edit(target,points) {
    undo.push({target:s.target,points:s.points});
    if(undo.length>32)undo.shift();
    s.target=target;s.points=points;
    plan();save();pad.refresh();
  }
  function point(p) {
    if(!p || !R.free(p))return toast('这里无法铺轨，请在边界内选择空地。');
    if(R.zones.some(z=>R.distance(p,z)<=z.r+1))return toast('干扰太强，请在红圈外布置途经点。');
    if(s.points.length>=8)return toast('已达八个途经点，请先撤销一个。');
    edit(s.target,[...s.points,{x:p.x,z:p.z}]);
  }
  function launch() {
    if(!D.launch(s))return toast(path?.error||'请先选定目的地。');
    $('#toast').classList.remove('show');
    w.track(path);w.r.shadowMap.needsUpdate=true;
    chart.reset();speed=1;
    phase();sound.horn();
  }
  function progress(){
    const remaining=$('#remaining');
    if(!remaining)return;
    const incident=$('#incident');
    const kind=s.camp==='braking'?'braking':D.encounter(s,path);
    if(incident.dataset.kind!==kind){
      incident.dataset.kind=kind;
      incident.innerHTML=U.encounter(kind);
      pad.prompts();
    }
    const len=s.phase==='escape'?D.tunnelLength:path.length;
    const dist=s.phase==='back'?s.distance:len-s.distance;
    $('#velocity').textContent=Math.round(D.velocity(s,path)*3.6)+' km/h';
    remaining.textContent=s.phase==='escape'&&s.gate<1?'闸门开启中':'剩余 '+Math.ceil(dist)+' m';
    $('.progress div').style.transform='scaleX('+(1-dist/len)+')';
  }
  function move(dt) {
    const before=s.phase,threat=s.threat;
    const items=D.advance(s,path,dt*speed);
    if(items.length){
      crates();sound.click();toast(items.map(item=>'回收成功 · '+item.desc).join('　'));
      render(view);save();
    }
    if(s.threat!==threat&&s.threat==='hit'){
      sound.impact();toast('黑影撞上了车头，列车短暂减速。');save();
    }
    if(s.phase!==before){
      sound.brake();
      if(s.phase==='day')toast('D-07 已返站，钢轨已回收。滤芯 −1 天。');
      phase();
    }else{
      pose();progress();chart.train();
      if(performance.now()-lastSave>900)save();
    }
  }
  function instrument() {
    if(s.target==='radio'){
      $('#dial').value=s.dial;
      $('#wave').setAttribute('d',U.wave(s.dial));
      $('#mhz').textContent=U.frequency(s.dial)+' MHz';
      const level=100-Math.abs(s.freq-s.dial)*11;
      $('#signal').textContent='信号 '+level+'%';
      $('#signal').classList.toggle('good',level===100);
    }
    if(s.target==='power'){
      const n=D.amps(s);
      $('#amps').textContent=n+' A';
      $('#amps').className=n>s.amps?'warn':n===s.amps?'good':'';
      document.querySelectorAll('.meter i').forEach((el,i)=>el.className=i<n?(n>s.amps?'over':'on'):'');
    }
    if(s.target==='shop'){
      $('#seal').textContent=s.latches===15?'已密封':'漏气';
      $('#seal').className=s.latches===15?'good':'warn';
    }
    if(s.target==='exit'){
      document.querySelectorAll('.pin b').forEach((b,i)=>b.textContent=s.pin[i]||'·');
      $('[data-a="confirm"]').disabled=s.pin.length!==3;
    }
    document.querySelectorAll('.breaker').forEach((el,i)=>{
      const on=((s.target==='power'?s.fuses:s.latches)&(1<<i))!==0;
      el.setAttribute('aria-pressed',String(on));
    });
    save();pad.prompts();
  }
  function hint() {
    const el=$('#hint');
    for(let mask=0;mask<16;mask++){
      let state=s.latches;
      const presses=[];
      D.latchMasks.forEach((x,i)=>{if(mask&(1<<i)){state^=x;presses.push(U.pad(i+1));}});
      if(state===15) {
        el.hidden=false;
        el.textContent=presses.length?'从当前状态依次按 '+presses.join('、')+'。':'密封完好，可以检测。';
        break;
      }
    }
  }
  function submit() {
    if(s.target==='exit'&&s.pin.length!==3)return;
    const success=D.confirm(s);
    if(success){
      sound.click();
      if(s.phase==='escape'){speed=1;sound.horn();}
    }else sound.error();
    phase();
    if(s.phase==='inspect'){
      $('#risk').classList.add('warn');
      $('#risk').textContent='连接失败，滤芯 −1 天。剩余 '+s.air+' 天，请重新调试。';
    }
  }
  function action(a,index) {
    const i=Number(index);
    switch(a){
      case 'resume': return start(true);
      case 'new': return stored&&!['won','lost'].includes(stored.phase)?open('new'):start(false);
      case 'restart': return start(false);
      case 'close': return close();
      case 'home': return home();
      case 'pause': case 'help': case 'settings': case 'log': case 'recall': case 'note': return open(a);
      case 'sound': settings.volume=settings.volume?0:soundLevel;return options();
      case 'layout':
        if(index==='auto'||Object.hasOwn(Controller.layouts,index)){
          settings.layout=index;options();pad.refresh();
        }
        return;
      case 'weather':
        if(['auto','clear','rain','storm'].includes(index)){
          settings.weather=index;options();
          document.querySelectorAll('[data-a="weather"]').forEach(b=>{
            const chosen=b.dataset.index===index;
            b.className=chosen?'selected':'soft';b.setAttribute('aria-pressed',String(chosen));
          });
        }
        return;
      case 'quality':
        settings.quality=i;options();
        document.querySelectorAll('[data-a="quality"]').forEach(b=>b.className=Number(b.dataset.index)===i?'selected':'soft');
        return;
      case 'full': {
        const toggle=document.fullscreenElement?document.exitFullscreen?.():document.documentElement.requestFullscreen?.();
        toggle?.catch(()=>toast('当前窗口不支持全屏。'));
        return;
      }
      case 'platform': return render('platform');
      case 'cab': case 'chase': case 'map':
        if(s.phase==='day') {render('map');return;}
        camera=a;w.lookYaw=w.lookPitch=0;chart.reset();return render(a);
      case 'center':chart.reset();break;
      case 'in':case 'out':chart.zoom(a==='in'?1.3:1/1.3);break;
      case 'site':
        if(s.found[index])return toast('该地已经调查，可在日志中查看记录。');
        if(index==='exit'&&!R.complete(s))return toast('闸门已锁，还需 '+(3-R.count(s))+' 条线索。');
        return edit(s.target===index?'':index,s.points);
      case 'supply': {
        const item=R.supply.find(t=>t.id===index);
        if(s.points.some(p=>R.distance(item,p)<1))return edit(s.target,s.points.filter(p=>R.distance(item,p)>=1));
        return point(item);
      }
      case 'drop': return edit(s.target,s.points.filter((p,j)=>j!==i));
      case 'undo':
        if(undo.length)Object.assign(s,undo.pop());
        else if(s.points.length)s.points=s.points.slice(0,-1);
        else s.target='';
        plan();save();pad.refresh();return;
      case 'clear': return edit('',[]);
      case 'launch': return launch();
      case 'interact': {
        const event=D.interact(s,path);
        if(event==='horn'){sound.horn();toast('汽笛响起，黑影逃回了林子。');}
        if(event==='camp'){camera='cab';w.lookYaw=w.lookPitch=0;render(camera);}
        if(event){progress();save();}
        return;
      }
      case 'search':
        if(D.search(s)){sound.click();phase();}
        return;
      case 'depart':
        D.leaveCamp(s);camera='cab';phase();return;
      case 'speed':
        speed=speed===1?3:1;
        $('[data-a="speed"]').innerHTML=U.icon('speed')+'×'+speed;
        $('[data-a="speed"]').className=speed===1?'soft':'selected';pad.prompts();return;
      case 'down': case 'up':s.dial=clamp(s.dial+(a==='up'?1:-1),0,10);return instrument();
      case 'fuse': s.fuses^=(1<<i);return instrument();
      case 'latch': s.latches^=D.latchMasks[i];$('#hint').hidden=true;return instrument();
      case 'hint': return hint();
      case 'digit': if(s.pin.length<3)s.pin+=index;return instrument();
      case 'erase':s.pin=s.pin.slice(0,-1);return instrument();
      case 'confirm':return submit();
      case 'return':
        close(true);D.recall(s);camera='cab';phase();sound.horn();return;
      default:return;
    }
    chart.draw(s,path);dirty=true;pad.showCursor();
  }
  function nearbyAction(){
    if(nearby==='note')open('note');
    else render('map');
  }
  function free(x,z) {
    if(Math.abs(x)>22.62||z<2.75||z>11.17)return false;
    if(Math.abs(z-8.8)<.52 && [-23,-14,-5,4,13,22].some(a=>Math.abs(x-a)<.5))return false;
    if(x>-2.93&&x<.35&&z>7.94&&z<9.86)return false;
    if(z>9.35&&z<10.93&&[-10.7,7.45,16.2].some(a=>Math.abs(x-a)<2))return false;
    return !(x<-17.1&&x>-21.2&&z>7.7&&z<9.9) && !(Math.abs(x-13.9)<.6&&Math.abs(z-8.77)<.65);
  }
  function walk(dt){
    const p=w.player;
    const input=pad.reader.input;
    const fb=(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0)-(stick?.dy||0)-input.y;
    const lr=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0)+(stick?.dx||0)+input.x;
    const scale=(keys.has('ShiftLeft')||input.mask&(1<<7)?6.2:3.6)*dt/Math.max(1,Math.hypot(fb,lr));
    const a=Math.cos(p.yaw),b=Math.sin(p.yaw);
    const x=p.x+(lr*a-fb*b)*scale,z=p.z-(fb*a+lr*b)*scale;
    if(free(x,p.z))p.x=x;
    if(free(p.x,z))p.z=z;
    if(!w.still && (fb||lr))p.bob+=dt*9;
    if(keys.has('ArrowLeft'))p.yaw+=dt*1.6;
    if(keys.has('ArrowRight'))p.yaw-=dt*1.6;
    const next=R.distance(p,{x:-10.7,z:10})<3.45?'note':R.distance(p,{x:-1.3,z:8.6})<3.25?'map':'';
    if(next!==nearby){
      nearby=next;
      pad.prompts();
      $('#nearby').innerHTML=nearby?U.btn(next,next==='note'?'阅读纸条 <kbd>E</kbd>':'操作调度台 <kbd>E</kbd>',next==='note'?'book':'map','soft'):'';
    }
  }

  function unlock(){sound.start();volume();}
  function keyboard(e) {
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    const k=e.code;
    if(k==='Escape'){
      e.preventDefault();
      if(e.repeat)return;
      if(modal.open)close();
      else if(s?.phase==='day'&&view==='map')render('platform');
      else if(s&&view!=='ending')open('pause');
      return;
    }
    if(e.repeat&&k!=='Backspace')return;
    if(k==='KeyF'){action('full');return;}
    if(modal.open)return;
    if(e.target.matches('button,input') && ['Enter','Space'].includes(k))return;
    if(!s||view==='ending'){
      if(k==='Enter')action($('nav button')?.dataset.a||'new');
      return;
    }
    if(k==='KeyJ')return open('log');
    if(k==='KeyH')return open('help');
    if(s.phase==='day') {
      if(k==='KeyM')action(view==='platform'?'map':'platform');
      else if(view==='platform') {
        if(k==='KeyE')nearbyAction();
        else keys.add(k);
      }else if(k==='KeyZ')action('undo');
      else if(k==='Enter')launch();
    }else if(s.phase==='camp'){
      if(k==='KeyE'||k==='Enter')action(s.camps[s.target]?'depart':'search');
    }else if(D.moving.includes(s.phase)){
      if(k==='KeyE')action('interact');
      if(k==='Space'){e.preventDefault();action('speed');}
      if(s.phase==='escape')return;
      if(k==='KeyC')action(({cab:'chase',chase:'map',map:'cab'})[view]);
      if(k==='KeyM')action(view==='map'?'cab':'map');
    }else if(s.phase==='report'&&k==='Enter')action('return');
    else if(s.phase==='inspect'){
      if(k==='Enter')submit();
      else if(s.target==='exit'){
        if(/^[0-9]$/.test(e.key))action('digit',e.key);
        if(k==='Backspace')action('erase');
      }
    }
  }
  function pointerDown(e) {
    tap=null;
    if(modal.open||!s||e.button!==0||!['platform','chase','cab','map','camp'].includes(view))return;
    if(view==='map'&&s.phase!=='day')return;
    canvas.setPointerCapture(e.pointerId);
    const pos={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};
    if(view==='platform'&&e.pointerType==='touch'&&pos.x<innerWidth*.43) {
      stick=pos;
      const el=$('#joystick');el.style.left=pos.x+'px';el.style.top=pos.y+'px';el.classList.add('held');
    }else if(!drag)drag={...pos,moved:false};
  }
  function pointerMove(e) {
    if(e.pointerId===stick?.id){
      stick.dx=clamp((e.clientX-stick.x)/48,-1,1);
      stick.dy=clamp((e.clientY-stick.y)/48,-1,1);return;
    }
    if(drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved && Math.hypot(dx,dy)<5)return;
    drag.x=e.clientX;drag.y=e.clientY;drag.moved=true;
    if(view==='map'){
      chart.pan(dx,dy);chart.draw(s,path);dirty=true;
    }else if(view==='platform'){
      w.player.yaw-=dx*.004;w.player.pitch=clamp(w.player.pitch-dy*.004,-1.28,1.25);
    }else{
      w.lookYaw=clamp(w.lookYaw-dx*.004,-1.25,1.25);
      w.lookPitch=clamp(w.lookPitch-dy*.003,-.57,.65);
    }
  }
  function pointerUp(e) {
    if(e.pointerId===stick?.id){stick=null;$('#joystick')?.classList.remove('held');return;}
    if(e.pointerId!==drag?.id)return;
    if(view==='map'&&!drag.moved&&e.type==='pointerup')tap=w.cast(e.clientX,e.clientY);
    if(['cab','chase','camp'].includes(view))w.lookYaw=w.lookPitch=0;
    drag=null;
  }

  function bind() {
    document.addEventListener('pointerdown',unlock,{capture:true});
    document.addEventListener('keydown',e=>{pad.reader.off();if(!e.repeat)unlock();keyboard(e);});
    document.addEventListener('pointermove',e=>{
      if(e.pointerType==='mouse'&&(e.movementX||e.movementY))pad.reader.off();
    });
    document.addEventListener('click',e=>{if(e.isTrusted)pad.reader.off();});
    document.addEventListener('wheel',()=>pad.reader.off(),{passive:true});
    document.addEventListener('keyup',e=>keys.delete(e.code));
    document.addEventListener('input',e=>{
      if(e.target.id==='dial'){s.dial=Number(e.target.value);instrument();}
      if(e.target.id==='volume'){settings.volume=Number(e.target.value);$('#vol').textContent=settings.volume+'%';options();}
      if(e.target.id==='still'){settings.still=e.target.checked;options();}
    });
    document.addEventListener('click',e=>{
      const target=e.target.closest('[data-a]');
      if(!target||target.disabled)return;
      if(e.detail>0)target.blur();
      sound.click();action(target.dataset.a,target.dataset.index);
    });
    modal.addEventListener('cancel',e=>{e.preventDefault();close();});
    modal.addEventListener('click',e=>{if(e.target===modal)close();});
    canvas.addEventListener('pointerdown',pointerDown);
    canvas.addEventListener('pointermove',pointerMove);
    canvas.addEventListener('pointerup',pointerUp);
    canvas.addEventListener('pointercancel',pointerUp);
    // A touch click is hit-tested again after pointerup. Creating a waypoint
    // in pointerup would put its remove button under that same click.
    canvas.addEventListener('click',()=>{
      if(tap&&view==='map'&&s.phase==='day'){point(tap);sound.click();}
      tap=null;
    });
    canvas.addEventListener('contextmenu',e=>{
      e.preventDefault();if(view==='map'&&s.phase==='day')action('undo');
    });
    canvas.addEventListener('wheel',e=>{
      if(view==='map'&&s.phase==='day'){e.preventDefault();action(e.deltaY<0?'in':'out');}
    },{passive:false});
    window.addEventListener('blur',release);
    window.addEventListener('resize',()=>{
      w.resize();dirty=true;
      if(view==='map'){chart.draw(s,path);pad.showCursor();}
    });
    window.addEventListener('pagehide',save);
    document.addEventListener('visibilitychange',()=>{
      save();release();lastFrame=0;volume();
      if(document.hidden&&s&&D.moving.includes(s.phase)&&!modal.open)open('pause');
    });
    canvas.addEventListener('webglcontextlost',()=>{save();toast('图形设备暂时断开，进度已保存。');});
    canvas.addEventListener('webglcontextrestored',()=>{dirty=true;});
  }
  function frame(now) {
    requestAnimationFrame(frame);
    pad.reader.poll(now);
    if(document.hidden||modal.open)return;
    const elapsed=lastFrame?(now-lastFrame)/1000:0;
    const hz=view==='map'&&s.phase==='day'?12:view==='title'||view==='ending'||view==='camp'||view==='site'?30:60;
    if(!dirty&&elapsed<1/hz-.001)return;
    lastFrame=now;
    const dt=Math.min(elapsed,.25);
    if(view==='platform')walk(Math.min(dt,.095));
    if(s&&D.moving.includes(s.phase))move(dt);
    w.velocity=s?D.velocity(s,path):0;w.threat=s?.threat;
    sound.step(dt,w.velocity,s?.phase==='inspect'&&s.target==='radio'?Math.abs(s.dial-s.freq)/8:0,
      w.dark,w.air.rain,view==='camp',w.air.shelter);
    // A stationary orthographic view has no visible particles or moving shadows.
    if(!dirty&&view==='map'&&s.phase==='day'&&!w.night)return;
    w.step(dt);dirty=false;
    const label=$('#weather');
    if(label&&label.textContent!==w.air.label)label.textContent=w.air.label;
  }
  window.addEventListener('load',()=>{
    try {
      if([...document.images].some(i=>!i.naturalWidth))throw Error('缺少场景材质');
      w=new Valley(canvas);
      chart=new RouteChart(w);
      pad=new PadUI({
        world:w,settings,release,action,point,unlock,toast,click:()=>sound.click(),
        state:()=>({s,view,modal:modalName,nearby,path,speed}),
        redraw:()=>{chart.draw(s,path);dirty=true;},
        pan:(dx,dy)=>{chart.pan(dx,dy);chart.draw(s,path);dirty=true;}
      });
      options();render('title');w.step(0);
      bind();requestAnimationFrame(frame);
    } catch(e) {
      console.error(e);
      ui.innerHTML='<div id="loading"><b>无法载入站台</b><p>请启用 WebGL 或打开 build 目录中的离线版。</p><p id="reason"></p></div>';
      $('#reason').textContent=e.message;
    }
  });
})(Rail,Dispatch,UI);
