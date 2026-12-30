/* HTML for each station, instrument and overlay. Inputs are handled in game.js. */
const UI = (function(R,D){
  'use strict';
  const paths={
    play:'M7 4l12 8-12 8z',arrow:'M4 12h16m-7-7 7 7-7 7',
    close:'m6 6 12 12M18 6 6 18',pause:'M8 5v14m8-14v14',
    sound:'M3 9h4l5-5v16l-5-5H3zM16 9q3 3 0 6M18.5 5.5q6 6.5 0 13',
    mute:'M3 9h4l5-5v16l-5-5H3zM16 10l5 5m0-5-5 5',
    full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
    book:'M5 20V4q0-1 2-1h12v15H7q-4 0-1 3h13M9 3v15m3-10h4m-4 4h3',
    settings:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M7 4h4v4H7zm6 6h4v4h-4zm-6 6h4v4H7z',
    map:'m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
    train:'M5 17V6q0-3 3-3h8q3 0 3 3v11H5zm0-6h14M9 17l-4 4m10-4 4 4M7 20h10M8 14h1m6 0h1M12 3v8',
    radio:'M12 9v0m-2 12 2-11 2 11m-5-4h6M8 5q-4 4 0 8m8-8q4 4 0 8M5 2Q-2 9 5 16M19 2q7 7 0 14M11 9a1 1 0 1 0 2 0 1 1 0 1 0-2 0',
    zap:'m14 2-11 12h8l-1 8 11-13h-8z',
    wrench:'M20 4a6 6 0 0 0-8 7L3 19l2 2 9-8a6 6 0 0 0 7-8l-4 4-3-3 4-4',
    med:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
    lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
    exit:'M3 21V10a9 9 0 0 1 18 0v11m-14-8h10m-12 4h14M10 10 5 21m9-11 5 11',
    track:'M9 3 4 21M15 3l5 18M6 6h12M4 12h16M2 18h20',
    filter:'M5 5h14v14H5zm2-3h10M7 22h10M9 9v6m3-6v6m3-6v6',
    sun:'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
    fire:'M13 2c1 6-5 6-3 11 2-1 4-3 5-6 3 3 5 6 5 9a8 8 0 0 1-16 0c0-4 3-8 9-14z',
    moon:'M21 13a9 9 0 1 1-10-10 8 8 0 0 0 10 10z',
    check:'m4 12 5 5L20 6',undo:'M9 5l-6 6 6 6m-6-6h11q7 0 7 8',
    clear:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7',
    plus:'M4 12h16M12 4v16',minus:'M4 12h16',center:'M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M12 2v5m0 10v5M2 12h5m10 0h5',
    warning:'M12 3 2 20h20zM12 9v5m0 2v.5',speed:'M3 5l9 7-9 7zm10 0 9 7-9 7z',
    cam:'M2 6h13v12H2zM15 10l7-4v12l-7-4',back:'M20 12H4m7-7-7 7 7 7',
    cab:'M3 5h18v14H3zM3 15h18M12 5v10',retry:'M4 5v6h6M4 11a8 8 0 1 1 2 7',
    signal:'M4 19v-2m5 2v-6m5 6V9m5 10V5',home:'m2 12 10-9 10 9M5 10v11h5v-7h4v7h5V10',
    info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.5',
    pin:'M19 10c0 4-7 11-7 11S5 14 5 10a7 7 0 1 1 14 0m-5 0a2 2 0 1 0-4 0 2 2 0 1 0 4 0'
  };
  const emblem=`<svg class="emblem" viewBox="0 0 84 40" aria-hidden="true" fill="currentColor">
    <path d="M0 8h27l-1 5H5zm8 8h18v5H13zm9 8h9v5h-4zM84 8H57l1 5h21zm-8 8H58v5h13zm-9 8h-9v5h4z"/>
    <path fill-rule="evenodd" d="M29 8Q42-1 55 8v20H29zm4 2h18v9H33zm0 12v3h4v-3zm14 0v3h4v-3zM32 30h20l6 8h-6l-2-3H34l-2 3h-6z"/>
  </svg>`;
  const icon=name=>`<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
  const pad=n=>String(n).padStart(2,'0');
  const key=k=>`<kbd>${k}</kbd>`;
  const btn=(a,label,ic='',cls='soft',extra='')=>`<button type="button" class="${cls}" data-a="${a}" ${extra}>${ic?icon(ic):''}${label}</button>`;
  const tool=(a,label,ic=a,extra='')=>btn(a,'',ic,'tool',`title="${label}" aria-label="${label}" ${extra}`);
  const escape=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const audio=p=>tool('sound',p.volume?'静音':'开启声音',p.volume?'sound':'mute');
  const next=s=>R.parts.find(k=>!s.found[k])||'exit';
  function menu(saved,p) {
    const can=saved && !['won','lost'].includes(saved.phase);
    return `<div class="home">
      <div class="brand">${emblem}<div>北线铁路局<small>NORTHERN RAILWAY</small></div></div>
      <div class="utilities">${audio(p)}${tool('full','切换全屏 · F')}</div>
      <div class="menu">
        <h1>雾谷孤站</h1><div class="english">FOGBOUND STATION</div>
        <nav>
          ${btn(can?'resume':'new',`${can?'继续游戏':'开始游戏'} ${icon('arrow')}`,'play','primary')}
          ${can?btn('new','新的游戏','retry','textBtn'):''}
          ${btn('help','值班手册','book','textBtn')}
          ${btn('settings','游戏设置','settings','textBtn')}
        </nav>
      </div>
      <div class="menuFoot"><span><i class="pilot"></i>${can?`第 ${pad(saved.day)} 天 · 已自动保存`:'北线封锁中'}</span><span>V 1.2</span></div>
    </div>`;
  }
  function hud(s,p,label) {
    const day=s.phase==='day';
    return `<header id="hud">
      <div class="clock">${icon(day?'sun':'moon')}<strong>第 ${pad(s.day)} 天</strong><span>${label}</span></div>
      <div class="air ${s.air<3?'warn':''}">${icon('filter')}<span>滤芯</span><b>${s.air} 天</b><div class="pips">${Array.from({length:Math.max(5,s.air)},(_,i)=>`<i class="${i<s.air?'on':''}"></i>`).join('')}</div></div>
      ${btn('log',`<span>调查日志</span><b>${R.count(s)} / 3</b>`,'book','logButton','title="调查日志 · J"')}
      ${audio(p)}${tool('pause','暂停 · Esc')}
    </header>`;
  }
  function platform(s,p){
    const clue=R.count(s), ready=R.complete(s), dest=R.sites[next(s)];
    return hud(s,p,'白昼')+`<div class="aim"></div><div id="nearby"></div><div id="joystick"></div>
      <div class="dock platform">
        <div class="objective">
          <small><i></i>${ready?'撤离任务':'当前任务'}</small>
          <h2>${ready?'乘 D-07 穿过北线隧道':clue?'继续调查沿线设施':'找出北线闸门的三位密码'}</h2>
          <p>${s.air<3 && !ready && !s.found.clinic?'滤芯告急，派车前往医务站可补充两天。':ready?'密码已记入日志。登上列车，在隧道口解锁闸门。':`建议前往${dest.name}，${dest.hint}。`}</p>
        </div>
        <div class="interact">${btn('map','打开调度图 '+key('M'),'map','primary')}
          <div class="keys"><span>${key('W A S D')} 移动　 拖动环视</span><span>左侧滑动行走　右侧环视</span></div>
        </div>
      </div>`;
  }
  function chartTools() {
    return `<div class="chartTools">${tool('in','放大','plus')+tool('out','缩小','minus')+tool('center','全图','center')}</div>`;
  }
  function chart() {
    return `<div id="chart"><svg id="lines" aria-hidden="true"></svg><div id="markers"></div></div>`;
  }
  function planner(s,p) {
    return hud(s,p,'调度')+chart()+chartTools()+`<div id="padCursor"><i></i></div><div class="mapTop">
      ${btn('platform','返回站台','back','soft')}
      <p class="legend"><i></i> 干扰区　${icon('track')} 沿线补给</p>
    </div>
    <div class="dock planning" id="controls"></div>`;
  }
  function planControls(s,path) {
    const dest=R.sites[s.target], invalid=path?.error, count=s.points.length;
    const help=invalid || (dest ? dest.hint : count?'已添加途经点，选择目的地完成线路。':'选择站点规划线路，在空地或补给箱上添加途经点。');
    const grabs=invalid?'':path?.grabs.map(g=>g.desc).join(' · ');
    return `<div class="objective"><small><i></i>线路规划</small>
      <h2>雾谷站 ${icon('arrow')} ${dest?dest.name:'选择目的地'}</h2>
      <p class="${invalid?'warn':''}">${help}${grabs?`<span class="good">　${grabs}</span>`:''}</p></div>
      <div class="budget"><span>${icon('track')} 钢轨用量</span><b class="${path?.cost>s.capacity?'warn':''}">${path?.cost||0} <em>/ ${s.capacity} m</em></b></div>
      <div class="edits">${tool('undo','撤销上一步 · Z','undo',path?'':'disabled')+tool('clear','清空线路','clear',path?'':'disabled')}</div>
      ${btn('launch',s.target==='exit'?'登车撤离':'夜间发车','train','primary',invalid||!dest?'disabled':'')}`;
  }
  function travel(s,p,view,speed) {
    const home=s.phase==='back', escaping=s.phase==='escape', name=R.sites[s.target].name;
    return hud(s,p,home?'返程':escaping?'撤离':'夜行')+(view==='map'?chart():'')+`
      <div class="feed">${icon('signal')} D-07 <i></i>${view==='map'?'线路追踪':view==='cab'?'前方视野':'跟随视角'}<i></i><span id="weather"></span></div>
      <div class="dock travel">
        <div id="incident" aria-live="polite"></div>
        <div class="journey">
          <small>${home?name:escaping?'北线隧道':'雾谷站'} ${icon('arrow')} ${home?'雾谷站':escaping?'封锁线外':name}</small>
          <div class="progress"><div></div></div>
          <div class="numbers"><span id="velocity"></span><span id="remaining"></span></div>
        </div>
        ${escaping?'':`<div class="views">${[['cab','车头','cab'],['chase','跟随','cam'],['map','地图','map']].map(([v,n,ic])=>btn(v,`<span>${n}</span>`,ic,view===v?'selected':'soft',`aria-label="${n}视角"`)).join('')}</div>`}
        ${btn('speed','×'+speed,'speed',speed===1?'soft':'selected','aria-label="切换速度" title="切换速度 · 空格"')}
      </div>`;
  }
  function encounter(kind){
    if(kind==='braking')return '<span>'+icon('fire')+'  正在靠近火光…</span>';
    if(kind==='camp')return btn('interact','火光 · 停车调查 '+key('E'),'fire','soft');
    if(kind==='horn')return btn('interact','前方有生物 · 鸣笛驱赶 '+key('E'),'warning','soft');
    return '';
  }
  function camp(s,p){
    const found=s.camps[s.target];
    return hud(s,p,'临时停车')+`<div class="terminal panel">
      <small>${icon('fire')} 沿线调查 <i></i> ${R.sites[s.target].name}方向</small>
      <h2>${found?'箱子里的便笺':'林间的火堆'}</h2>
      ${found?`<p class="account">${escape(s.stories[0]?.text.replace('林间火堆 · ','')||'')}</p>
        <p>已记入调查日志。</p>${btn('depart','继续行车 '+key('E'),'train','primary')}`:`
        <p>木柴还在噼啪作响，四周却没有人影。火堆边有一只封着黄黑胶带的箱子。远处传来碎石滚动的声音。</p>
        ${btn('search','搜查木箱 '+key('E'),'track','primary')}
        ${btn('depart','直接离开','','link')}`}
    </div>`;
  }
  const accounts={
    radio:'「这里是北线末班车。雾已经漫过车窗。七号站，如果还能听见，记下我的呼号。隧道另一头，天是亮的。」',
    power:'断路器合上了。地下传来一阵低沉的嗡鸣，窗外的信号灯依然黑着。值班员在电箱盖内侧写着一行字：“别关电。站上还有人。”',
    shop:'库门后停着一节刚修好的密封舱。检修单的末行只有一句话：“留给最后下班的那个人。”',
    clinic:'药柜里还剩两枚滤芯。夹在下面的是一本疏散登记册，末页列着所有登上末班车的人。你把它收进了行囊。'
  };
  const frequency=n=>(87.5+n*.5).toFixed(1);
  function wave(n) {
    return Array.from({length:241},(_,i)=>
       (i?'L':'M')+i+','+(36+Math.sin(i*(n+3)*Math.PI/120)*24).toFixed(1)).join('');
  }
  function puzzle(s) {
    if(s.target==='radio')return `<div class="scope">
      <svg viewBox="0 0 240 72" preserveAspectRatio="none"><path d="${wave(s.freq)}"/><path id="wave" d="${wave(s.dial)}"/></svg></div>
      <div class="readout"><b id="mhz">${frequency(s.dial)} MHz</b><span id="signal"></span></div>
      <div class="tuner">${tool('down','降低频率','minus')}<input aria-label="接收频率" id="dial" type="range" min="0" max="10" value="${s.dial}">${tool('up','提高频率','plus')}</div>`;
    if(s.target==='power')return `<div class="readout"><span>目标电流　${s.amps} A</span><b id="amps"></b></div>
      <div class="meter">${Array.from({length:13},()=>'<i></i>').join('')}</div>
      <div class="switches">${D.fuseValues.map((n,i)=>btn('fuse',n+' A','','breaker',`data-index="${i}"`)).join('')}</div>`;
    if(s.target==='shop')return `<div class="readout"><span>气密联锁</span><b id="seal"></b></div>
      <div class="switches">${[1,2,3,4].map(n=>btn('latch',pad(n),'lock','breaker',`data-index="${n-1}"`)).join('')}</div>
      <button data-a="hint" class="link">检修提示</button><p id="hint" hidden></p>`;
    if(s.target==='clinic')return `<div class="medical">${icon('med')}<b>医用滤芯 × 2</b><span>疏散登记册 · 1 本</span></div>`;
    return `<div class="sequence">${R.parts.map(k=>`<span>${R.sites[k].part}</span>`).join('')}</div>
      <div class="pin">${Array.from({length:3},()=>'<b></b>').join('')}</div>
      <div class="pad">${[1,2,3,4,5,6,7,8,9].map(n=>btn('digit',n,'','soft',`data-index="${n}"`)).join('')}
      ${btn('log','日志')+btn('digit',0,'','soft','data-index="0"')+tool('erase','退格','undo')}</div>`;
  }
  const tasks={
    radio:['调谐接收机','调整频率，让橙色波形与绿色参考线重合。信号满格后接收电台呼号。','接收信号'],
    power:['接通备用电源','合上合适的断路器，使各支路电流之和恰好等于目标值。再次点击可断开。','恢复供电'],
    shop:['密封逃生舱','操作一枚锁扣会同时切换左右相邻的锁扣。让四盏灯全部变绿。','检测气密性'],
    clinic:['清点急救柜','D-07 的机械臂打开了药柜。将物资和登记册一并带回站台，可以多撑两天。','装车回收'],
    exit:['解除北线封锁','按下方顺序输入三位密码。可打开调查日志核对。','开启闸门']
  };
  function inspect(s,p) {
    const id=s.target, site=R.sites[id], report=s.phase==='report', [title,desc,action]=tasks[id];
    return hud(s,p,'夜间')+`<div class="terminal panel">
      <small>${icon(site.icon)} ${site.name} <i></i> D-07 远程终端</small>
      ${report?`<h2>${site.part?'已取得'+site.part:'物资已装车'}</h2>
        <p class="account">${accounts[id]}</p><div class="result">${icon('check')}${site.part||'备用滤芯'}<b>${site.part?s.codes[id]:'+2 天'}</b></div>
        <p>已记入调查日志。返程后进入次日，消耗一天滤芯。</p>
        ${btn('return','返回雾谷站','train','primary')}`:`
        <h2>${title}</h2><p>${desc}</p>
        <div class="instrument">${puzzle(s)}</div>
        <p class="risk" role="status" id="risk">${id==='clinic'?'':s.air===1?'仅剩最后一枚滤芯，提交错误将导致撤离失败。':'调试不消耗滤芯，提交错误会消耗一天滤芯。'}</p>
        ${btn('confirm',action,'check','primary')}
        ${btn('recall','放弃调查并返程','','link')}`}
    </div>`;
  }
  function ending(s) {
    const won=s.phase==='won', roll=s.found.clinic;
    return `<section class="ending">
      <small>${emblem} ${won?'北线通行 · 07':'北线失联 · 07'}</small>
      <h1>${won?roll?'归来的人':'驶出雾谷':'最后的呼吸'}</h1>
      <p>${won?roll?'隧道尽头，有人举着一盏灯。你把登记册交给接站员。他念出车上每个人的名字，最后又添上了你的。':'雾在隧道口散开了。远处响起一声汽笛，回应着 D-07。你摘下面罩，在行车日志上写下最后一行。“七号站，末班车已到。”':'最后一枚滤芯变黑了。调度台发出一声短响，随后只剩风声。下次可以绕经东南的补给箱，或前往医务站取回备用滤芯。'}</p>
      <div class="stats"><b>第 ${s.day} 天</b><b>行驶 ${Math.round(s.run)} m</b><b>线索 ${R.count(s)} / 3</b></div>
      ${btn('new','重新开始','retry','primary')+btn('home','主菜单','home')}
    </section>`;
  }
  function panel(kind,s,p) {
    const titles={pause:'已暂停',help:'值班手册',settings:'游戏设置',log:'调查日志',new:'开始新的值班？',recall:'确定返程？',note:'候车椅上的纸条'};
    const wrap=html=>`<section class="panel"><div class="panelTop"><h2 id="panelTitle">${titles[kind]}</h2>${tool('close','关闭','close')}</div>${html}</section>`;
    if(kind==='pause')return wrap(`<div class="stack">${btn('close','继续游戏','play','primary')+btn('help','值班手册','book')+btn('settings','游戏设置','settings')+btn('home','保存并返回主菜单','home')}</div>`);
    if(kind==='help')return wrap(`<p>毒雾封锁了雾谷站。你是最后一名调度员。白天铺轨，夜间派 D-07 出站，集齐三位密码后登车撤离。</p>
      <h3>01　规划线路</h3><p>打开调度图，选择广播塔、变电所或检修库。在空地加弯道，绕开红色干扰区。经过金色补给箱可自动回收。返程后钢轨可以重复使用。</p>
      <h3>02　夜行山谷</h3><p>路边有火光时，可停车搜查木箱。第一次搜查会额外找到一枚滤芯。遇到扑向车头的生物，鸣笛可以把它吓退，否则列车会短暂减速。游戏设置里可以调节雨势。</p>
      <h3>03　活到明天</h3><p>每次返程消耗一天滤芯，调查时提交错误也会消耗一天。医务站有两枚备用滤芯。不要等到最后一天才动身。</p>
      <h3>04　打开闸门</h3><p>前往北线隧道，依次输入电台呼号、供电编号、舱室编号。打开日志可以查看已找到的数字。</p>
      <div class="shortcuts">WASD　移动　·　拖动环视　·　M　地图<br>Z　撤销　·　J　日志　·　Esc　暂停 / 返回<br>E　停车 / 搜查 / 鸣笛<br>C　行车视角　·　空格　倍速　·　F　全屏</div>
      <div id="padManual"></div>
      ${btn('close','明白了','check','primary')}`);
    if(kind==='settings')return wrap(`<label>环境与音效 <output id="vol">${p.volume}%</output></label>
      <input id="volume" aria-label="音量" type="range" value="${p.volume}" min="0" max="100">
      <label>渲染精度</label><div class="choices">${[[.55,'流畅'],[.8,'均衡'],[1,'高清']].map(([q,name])=>btn('quality',name,'',p.quality===q?'selected':'soft',`data-index="${q}"`)).join('')}</div>
      <label>手柄布局 <span id="layoutStatus"></span></label>
      <div class="choices layouts">${[['auto','自动'],['switch','Switch'],['xbox','Xbox'],['ps','PlayStation']].map(([id,name])=>btn('layout',name,'','soft',`data-index="${id}"`)).join('')}</div>
      <div id="layoutSample"></div>
      <label>天气</label><div class="choices weather">${[['auto','自动'],['clear','无雨'],['rain','降雨'],['storm','暴雨']].map(([id,name])=>btn('weather',name,'',p.weather===id?'selected':'soft',`data-index="${id}" aria-pressed="${p.weather===id}"`)).join('')}</div>
      <label>减少镜头晃动 <input id="still" type="checkbox" ${p.still?'checked':''}></label>
      <div class="stack">${btn('full','切换全屏','full')+btn('close','完成','check','primary')}</div>`);
    if(kind==='log')return wrap(`<p>北线闸门密码　/　按从左至右的顺序输入</p>
      <div class="clues">${R.parts.map(id=>`<div>${icon(R.sites[id].icon)}${R.sites[id].name}<b>${s.found[id]?s.codes[id]:'?'}</b><small>${R.sites[id].part}</small></div>`).join('')}</div>
      <h3>值班记录</h3><div class="records">${s.stories.map(e=>`<p><b>DAY ${pad(e.day)}</b>${escape(e.text)}</p>`).join('')}<p><b>DAY 01</b>北线封锁，站内滤芯够用五天。</p></div>
      ${btn('close','返回','back','primary')}`);
    if(kind==='note')return wrap(`<p class="account">“走东线当心那片铁渣。沿变电所西边的水塔往南一点绕，能避开干扰。医务站那本登记册，拜托你带出来。”</p>${btn('close','收好纸条','check','primary')}`);
    const fresh=kind==='new';
    return wrap(`<p>${fresh?'当前的自动存档将被替换。':s.air===1?'返程会耗尽最后一枚滤芯。':'未完成的调查将被放弃。返程后消耗一天滤芯。'}</p>
      <div class="choices">${btn('close','取消')+btn(fresh?'restart':'return',fresh?'开始新的游戏':'确认返程','','primary')}</div>`);
  }
  return {emblem,icon,tool,btn,pad,next,menu,platform,planner,planControls,travel,encounter,camp,inspect,ending,panel,frequency,wave};
})(Rail,Dispatch);
