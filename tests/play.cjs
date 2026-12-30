// Run "node scripts/build.cjs" first. CHROME can override Playwright's Chromium.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const fs=require('node:fs');
const D=require('../src/dispatch.js');

(async()=>{
  const browser=await chromium.launch({
    executablePath:process.env.CHROME||undefined,
    args:process.env.GPU?['--enable-gpu','--use-angle=gl']:['--enable-unsafe-swiftshader']
  });
  try {
    const page=await browser.newPage(process.env.NARROW ? {
      viewport:{width:390,height:844},hasTouch:true,isMobile:true
    } : {viewport:{width:1280,height:760}});
    const url=process.env.GAME_URL||pathToFileURL(path.resolve(__dirname,'../build/Fogbound-Station.html')).href;
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e);});
    page.on('console',msg=>{if(msg.type()==='error'){errors.push(msg.text());console.error(msg.text().slice(0,250));}});
    const el=(a,n)=>page.locator('[data-a="'+a+'"]'+(n==null?'':'[data-index="'+n+'"]'));
    const click=(a,n)=>{
      const button=el(a,n).filter({visible:true}).first();
      return process.env.NARROW?button.tap():button.click();
    };
    const inspect=()=>page.waitForSelector('[data-a="confirm"]');
    const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('fogbound.dispatch.4')));
    const shot=async name=>{
      if(!process.env.SHOTS)return;
      fs.mkdirSync(process.env.SHOTS,{recursive:true});
      await page.waitForTimeout(350);
      await page.screenshot({path:path.join(process.env.SHOTS,name+'.jpg'),quality:90});
    };
    page.setDefaultTimeout(20000);
    await page.goto(url);
    await shot('title');
    await click('help');await shot('manual');await click('close');
    await click('settings');await click('quality',.55);
    for(const mode of ['clear','rain','storm','auto']){
      await click('weather',mode);
      assert.equal(await el('weather',mode).getAttribute('aria-pressed'),'true');
    }
    await click('close');
    await click('new');await click('sound');
    await click('map');await click('site','exit');assert.ok(await el('launch').isDisabled());
    await click('site','radio');await click('supply','track');await click('undo');
    assert.equal((await state()).points.length,0);
    await click('supply','track');await click('launch');
    await click('chase');await page.waitForTimeout(1500);await shot('outside');
    await click('map');await shot('moving');
    await click('pause');const paused=(await state()).distance;
    await page.waitForTimeout(1100);assert.equal((await state()).distance,paused);
    await click('home');await page.reload();await click('resume');await click('speed');
    await inspect();let s=await state();assert.equal(s.capacity,670);
    assert.equal(s.threat,'hit');
    await click('confirm');assert.equal((await state()).air,4);
    for(let j=0;j<s.freq;j++)await click('up');
    await click('confirm');await shot('radio-report');
    assert.equal((await state()).found.radio,1);
    await page.reload();await click('resume');await click('return');await click('speed');
    await el('map').waitFor({state:'attached'});
    await page.waitForSelector('.platform');
    console.log('D1: pause, resume, resupply, radio, report restore, return OK');
    for(const id of ['power','shop','clinic','exit']){
      await click('map');await click('site',id);
      if(id==='power'){
        assert.ok(await el('launch').isDisabled());
        // Pick an open point between the northern water tower and the interference.
        const patch=await page.locator('.bounds').boundingBox();
        const p=[patch.x+patch.width*(174+66)/348,patch.y+patch.height*(105-54)/204];
        if(process.env.NARROW)await page.touchscreen.tap(...p);
        else await page.mouse.click(...p);
        assert.ok(await el('launch').isEnabled());await shot('detour');
      }
      if(id==='shop')await click('supply','air');
      await click('launch');await click('speed');
      await inspect();s=await state();assert.equal(s.target,id);
      await shot(id);
      if(id==='power'){
        for(let mask=1;mask<16;mask++)if(D.amps({fuses:mask})===s.amps){
          for(let i=0;i<4;i++)if(mask&(1<<i))await click('fuse',i);
          break;
        }
      }
      if(id==='shop'){
        assert.ok(s.taken.air);
        await click('hint');
        const nums=(await page.locator('#hint').textContent()).match(/0[1-4]/g);
        for(const num of nums)await click('latch',Number(num)-1);
      }
      if(id==='exit'){
        await click('log');await shot('journal');
        const pin=(await page.locator('.clues b').allTextContents()).join('');
        assert.equal(pin,D.code(s));
        await click('close');
        if(process.env.NARROW){
          for(const n of pin)await click('digit',n);
        }else await page.keyboard.type(pin);
        await click('confirm');await page.waitForTimeout(1800);await shot('gate');
        await click('speed');await page.waitForSelector('.ending');
        assert.equal((await state()).phase,'won');await shot('won');
        console.log('D'+s.day+': tunnel and ending OK');break;
      }
      await click('confirm');assert.ok((await state()).found[id]);
      await click('return');await page.waitForSelector('.platform');
      if(id==='clinic')assert.equal((await state()).air,s.air+1);
      console.log('D'+s.day+': '+id+' OK');
    }
    await click('new');await click('map');await click('site','radio');await click('launch');await click('speed');
    await inspect();
    for(let n=0;n<5;n++)await click('confirm');
    assert.equal((await state()).phase,'lost');await shot('lost');
    await click('home');await click('new');assert.equal((await state()).air,5);
    assert.deepEqual(errors,[]);
    console.log('Loss, restart and console OK');
    const interact=()=>process.env.NARROW?click('interact'):page.keyboard.press('e');
    await click('map');await click('site','radio');await click('launch');
    await page.waitForSelector('#incident[data-kind="camp"] button');
    assert.equal(await page.locator('#weather').textContent(),'暴雨');
    await shot('rain');await interact();
    await page.waitForSelector('[data-a="search"]');await shot('camp');
    await page.reload();await click('resume');await page.waitForSelector('[data-a="search"]');
    if(process.env.NARROW)await click('search');else await page.keyboard.press('e');
    assert.equal((await state()).air,6);
    await click('depart');
    await page.waitForSelector('#incident[data-kind="horn"] button');
    await interact();await inspect();
    assert.equal((await state()).threat,'fled');
    assert.deepEqual(errors,[]);console.log('Weather, camp reload, search and horn OK');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
