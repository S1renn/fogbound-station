// Both the browser and SDL feed physical positions in Standard Gamepad order.
const Controller = (function(){
  'use strict';
  const layouts={
    switch:{name:'Switch',face:['B','A','Y','X'],ok:1,start:'+',select:'−',shoulders:'L / R',triggers:'ZL / ZR'},
    xbox:{name:'Xbox',face:['A','B','X','Y'],ok:0,start:'☰',select:'View',shoulders:'LB / RB',triggers:'LT / RT'},
    ps:{name:'PlayStation',face:['×','○','□','△'],ok:0,start:'OPTIONS',select:'Create',shoulders:'L1 / R1',triggers:'L2 / R2'}
  };
  function detect(id) {
    if(/nintendo|joy[- ]?con|switch|057e|^pro controller$/i.test(id))return 'switch';
    if(/dualshock|dualsense|playstation|sony|054c|\bps[345]\b/i.test(id))return 'ps';
    if(/xbox|xinput|045e/i.test(id))return 'xbox';
    return /wireless controller/i.test(id)?'ps':'xbox';
  }
  function index(layout,key){
    return {ok:layout.ok,back:1-layout.ok,west:2,north:3}[key];
  }
  const symbols=[
    '<path d="M-5-5 5 5M-5 5 5-5"/>','<circle r="6.1"/>',
    '<rect x="-5.3" y="-5.3" width="10.6" height="10.6"/>','<path d="M0-6.7 6.8 5.2H-6.8Z"/>'
  ];
  function diamond(layout,key) {
    const pos=index(layout,key);
    const label=['下','右','左','上'][pos]+'键 '+layout.face[pos];
    const caps=[[32,51],[51,32],[13,32],[32,13]].map(([x,y],i)=>{
      const mark=layout===layouts.ps?`<g class="shape">${symbols[i]}</g>`:`<text y=".5" dy=".34em">${layout.face[i]}</text>`;
      return `<g class="cap ${i===pos?'lit':''}" transform="translate(${x} ${y})" data-slot="${i}"><circle r="12"/>${mark}</g>`;
    });
    return `<svg class="diamond" role="img" aria-label="${label}" data-key="${key}" viewBox="0 0 64 64">${caps.join('')}</svg>`;
  }
  function glyph(layout,key) {
    if(index(layout,key)!==undefined)return diamond(layout,key);
    if(key==='dpad')return '<svg class="crossKey" viewBox="0 0 28 28" aria-label="方向键"><path d="M10 2H18V10H26V18H18V26H10V18H2V10H10Z"/><path d="M14 4l-2 3h4zm0 20-2-3h4zM4 14l3-2v4zm20 0-3-2v4z"/></svg>';
    if(key==='ls'||key==='rs')return `<b class="stickKey">${key[0].toUpperCase()}</b>`;
    return `<b class="padKey">${layout[key]}</b>`;
  }
  function hint(layout,key,text,disabled=false) {
    return `<span class="padHint${disabled?' inactive':''}">${glyph(layout,key)}<span>${text}</span></span>`;
  }
  function sample(layout){
    return [['ok','确认'],['back','返回'],['west','撤销'],['north','发车']].map(([key,text])=>hint(layout,key,text)).join('');
  }
  function stick(x=0,y=0) {
    const length=Math.hypot(x,y);
    if(length<=.19)return [0,0];
    const scale=Math.min(1,(length-.19)/.81)/length;
    return [x*scale,y*scale];
  }
  function read(pad) {
    let mask=0;
    for(let i=0;i<16;i++){
      const b=pad.buttons[i];
      if(b?.pressed||b?.value>.6)mask|=1<<i;
    }
    return {id:pad.index+':'+pad.id,layout:detect(pad.id),axes:pad.axes,mask};
  }
  function sampleInput(pad) {
    const [x,y]=stick(pad.axes[0],pad.axes[1]), [rx,ry]=stick(pad.axes[2],pad.axes[3]);
    return {x,y,rx,ry,mask:pad.mask};
  }
  const none={x:0,y:0,rx:0,ry:0,mask:0};
  class Reader {
    constructor(callbacks){
      this.cb=callbacks;this.enabled=false;this.device=null;this.native=null;
      this.input=none;this.blocked=false;this.direction='';this.lastTime=0;
      this.auto='switch';
      // SDL updates are sent on change, including short press/release pairs
      // that can land between animation frames.
      window.addEventListener('rail-gamepad',e=>{
        this.fromNative=true;
        this.native=e.detail;
        if(this.native&&!document.hidden&&!this.suspended)this.process(this.native,performance.now(),0);
      });
      window.addEventListener('blur',()=>{this.suspended=true;this.reset();});
      window.addEventListener('focus',()=>{this.suspended=false;this.lastTime=0;});
      document.addEventListener('visibilitychange',()=>{if(document.hidden)this.reset();});
    }
    reset(){
      this.input=none;this.blocked=true;this.direction='';
    }
    off(){
      if(!this.enabled)return;
      this.enabled=false;this.reset();this.cb.change(false);
    }
    poll(now) {
      if(this.suspended||document.hidden)return;
      const dt=this.lastTime?Math.max(0,Math.min(.08,(now-this.lastTime)/1000)):0;
      this.lastTime=now;
      let pad=this.native;
      if(!pad&&!this.fromNative){
        try {
          const pads=Array.from(navigator.getGamepads?.()||[]).filter(p=>p?.connected!==false&&p?.buttons.length>=4).map(read);
          pad=pads.find(p=>p.id===this.device)||pads[0];
        }catch { /* An embedded browser may disallow Gamepad access. */ }
      }
      if(!pad){
        if(this.device!==null){
          this.device=null;
          const wasActive=this.enabled;
          this.off();this.blocked=false;this.cb.disconnect(wasActive);
        }
        return;
      }
      this.process(pad,now,dt);
    }
    process(pad,now,dt){
      const input=sampleInput(pad);
      const changed=this.device!==pad.id;
      if(changed){
        this.auto=pad.layout;this.device=pad.id;this.input=none;this.direction='';
        this.cb.detect();
      }
      const engaged=input.mask||input.x||input.y||input.rx||input.ry;
      if(this.blocked){
        if(!engaged)this.blocked=false;
        return;
      }
      if((changed||engaged)&&!this.enabled){
        this.enabled=true;this.cb.change(true);
      }
      if(!this.enabled)return;
      const pressed=input.mask&~this.input.mask;
      this.input=input;
      const axis=this.cb.axisMode();
      let dir='';
      if(input.mask&4096)dir='up';
      else if(input.mask&8192)dir='down';
      else if(input.mask&16384)dir='left';
      else if(input.mask&32768)dir='right';
      else if(axis==='menu'&&Math.max(Math.abs(input.x),Math.abs(input.y))>.45){
        dir=Math.abs(input.x)>Math.abs(input.y)?input.x<0?'left':'right':input.y<0?'up':'down';
      }
      const first=dir!==this.direction;
      this.direction=dir;
      if(pressed&4095){
        const layout=this.cb.layout();
        const commands=['ok','back','west','north','lb','rb','lt','rt','select','start','l3','r3'];
        if(layout.ok===1)[commands[0],commands[1]]=['back','ok'];
        const i=commands.findIndex((_,i)=>pressed&(1<<i));
        this.cb.command(commands[i]);
      }else if(dir&&(first||now>=this.repeatAt)){
        this.repeatAt=now+(first?360:128);this.cb.command(dir);
      }
      if(dt)this.cb.analog(input,dt);
    }
  }
  return {layouts,detect,index,diamond,hint,sample,Reader};
})();
if(typeof module!=='undefined')module.exports=Controller;
