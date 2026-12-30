// An offline run driven exclusively through the Gamepad API, not DOM clicks.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const fs=require('node:fs');
const D=require('../src/dispatch.js');
const {layouts,detect,index,diamond}=require('../src/controller.js');
const inputNames={switch:'Nintendo Switch Pro Controller (057e)',xbox:'Xbox 360 Controller',ps:'DualSense Edge Wireless Controller (054c:0df2)'};
for(const [id,name] of Object.entries(inputNames)){
  assert.equal(detect(name),id);
  for(const key of ['ok','back','west','north']){
    const mark=diamond(layouts[id],key);
    assert.equal(mark.match(/data-slot=/g).length,4);
    assert.equal(mark.match(/cap lit/g).length,1);
    assert.ok(index(layouts[id],key)>=0);
  }
}
(async()=>{
  const browser=await chromium.launch({
    executablePath:process.env.CHROME||undefined,
    args:process.env.GPU?['--enable-gpu','--use-angle=gl']:['--enable-unsafe-swiftshader']
  });
  try{
    const page=await browser.newPage({viewport:{width:1366,height:768}});
    page.setDefaultTimeout(25000);
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
    await page.addInitScript(id=>{
      const joystick=window.joystick={id,index:0,connected:true,mapping:'standard',axes:[0,0,0,0],
        buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
      Object.defineProperty(navigator,'getGamepads',{value:()=>[joystick.connected?joystick:null,null,null,null]});
      window.stepPad=async (changes,frames=2)=>{
        Object.assign(joystick,changes);
        for(let i=0;i<frames;i++)await new Promise(requestAnimationFrame);
      };
    },inputNames.ps);
    const shot=async name=>{
      if(!process.env.SHOTS)return;
      fs.mkdirSync(process.env.SHOTS,{recursive:true});
      await page.waitForTimeout(300);
      await page.screenshot({path:path.join(process.env.SHOTS,'controller-'+name+'.jpg'),quality:95,animations:'disabled'});
    };
    const key=async (index,frames=1)=>page.evaluate(async ([i,n])=>{
      joystick.buttons[i].pressed=true;
      await stepPad({},n);
      joystick.buttons[i].pressed=false;
      await stepPad({},2);
    },[index,frames]);
    const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('fogbound.dispatch.4')));
    const update=changes=>page.evaluate(val=>window.stepPad(val),changes);
    const glyph=async (key,slot)=>{
      const active=page.locator((await page.locator('dialog[open]').count()?'#dialogHints':'#padHints')+' [data-key="'+key+'"]');
      assert.equal(await active.locator('.cap').count(),4);
      assert.equal(await active.locator('.lit').getAttribute('data-slot'),String(slot));
    };
    const wait=async selector=>page.waitForSelector(selector);
    const focus=()=>page.locator('[data-pad-focus]').getAttribute('data-a');
    const view=()=>page.locator('body').getAttribute('data-view');
    await page.goto(pathToFileURL(path.resolve(__dirname,'../build/Fogbound-Station.html')).href);
    await wait('.using-pad');await glyph('ok',0);
    for(const id of ['switch','xbox','ps']){
      await update({id:inputNames[id]});
      const ok=id==='switch'?1:0;
      await glyph('ok',ok);
      await key(2);
      await glyph('back',1-ok);
      assert.ok((await page.locator('#layoutStatus').textContent()).includes(layouts[id].name));
      assert.equal(await page.locator('#layoutSample .cap').count(),16);
      await shot(id);
      await key(1-ok);
      assert.equal(await page.locator('dialog[open]').count(),0);
    }
    // Pick Switch by hand while connected to a PS pad. Verify remap and persistence.
    await key(2);await key(13);await key(13);await key(15);await key(0);
    await glyph('ok',1);await key(0);
    await page.reload();await wait('.using-pad');await glyph('ok',1);
    await key(2);await key(13);await key(13);await key(14);await key(1);
    await glyph('ok',0);await key(1);
    await key(13);assert.equal(await focus(),'help');await key(0);
    await wait('#padManual');await key(1);
    await key(0,6);assert.equal(await view(),'platform');
    await update({axes:[.09,-.08,.08,.07]});
    await update({axes:[.5,-.4,.75,.2]});await update({axes:[0,0,0,0]});
    await key(9);await wait('dialog[open]');await key(0);
    await update({connected:false});await wait('dialog[open]');
    assert.equal(await page.locator('.using-pad').count(),0);
    await update({connected:true});await key(1);
    await key(3);await wait('#padCursor i');
    await key(7);await key(11);await key(15);await key(14);await key(0);
    assert.equal((await state()).target,'radio');await key(2);
    assert.equal((await state()).target,'');await key(0);
    await key(4);await key(4);await key(0); // Track supply, two previous markers from radio.
    assert.equal((await state()).points.length,1);await shot('map');
    console.log('Three layouts, overrides, modal navigation, held buttons, reconnect and map OK');
    for(const id of ['radio','power','shop','clinic','exit']){
      if(id!=='radio'){
        await key(3);
        if(id==='clinic')await key(14);
        await key(0);assert.equal((await state()).target,id);
      }
      if(id==='power'){
        await key(3);assert.equal((await state()).phase,'day');
        // Move the cursor west with the stick, between the lake and the water tower.
        await page.evaluate(async()=>{
          joystick.axes[0]=-.62;
          const marker=document.querySelector('#padCursor');
          const bounds=document.querySelector('.bounds').getBoundingClientRect();
          for(let i=0;i<240 && marker.getBoundingClientRect().left>bounds.x+bounds.width*243/348;i++)
            await new Promise(requestAnimationFrame);
          joystick.axes[0]=0;
          await stepPad({});
        });
        await key(0);assert.equal((await state()).points.length,1);
        await shot('detour');
      }
      await key(3);await wait('.journey');await key(0);
      if(id==='radio'){
        await key(3);assert.equal(await view(),'chase');await key(3);assert.equal(await view(),'map');
        await key(3);assert.equal(await view(),'cab');await key(9);await key(1);
      }
      if(id==='shop'){
        await wait('#incident[data-kind="camp"] button');await glyph('back',1);await key(1);
        await wait('[data-a="search"]');await glyph('ok',0);await shot('camp');await key(0);
        assert.ok((await state()).camps.shop);await key(0);
        await wait('#incident[data-kind="horn"] button');await glyph('back',1);await key(1);
        assert.equal((await state()).threat,'fled');
      }
      await wait('[data-a="confirm"]');
      const s=await state();
      assert.equal(s.target,id);
      if(id==='radio'){
        assert.equal(s.capacity,670);await key(1);await key(1); // Recall, then cancel.
        for(let i=0;i<s.freq;i++)await key(15);
        await key(0);
      }else if(id==='power'||id==='shop'){
        const switches=[];
        if(id==='power'){
          for(let mask=1;mask<16;mask++)if(D.amps({fuses:mask})===s.amps){
            for(let i=0;i<4;i++)if(mask&(1<<i))switches.push(i);break;
          }
        }else{
          await key(2);await wait('#hint');
          switches.push(...(await page.locator('#hint').textContent()).match(/0[1-4]/g).map(x=>Number(x)-1));
        }
        for(let i=0;i<4;i++){if(switches.includes(i))await key(0);if(i<3)await key(15);}
        await key(3);
      }else if(id==='clinic')await key(0);
      else{
        await key(8);await wait('.clues');
        const pin=(await page.locator('.clues b').allTextContents()).join('');
        await key(1);
        await key(0);await key(2);assert.equal((await state()).pin,'');
        let row=0,col=0;
        for(const n of pin){
          const r=Math.floor((n-1)/3),c=(n-1)%3;
          while(row<r){await key(13);row++;}
          while(row>r){await key(12);row--;}
          while(col<c){await key(15);col++;}
          while(col>c){await key(14);col--;}
          await key(0);
        }
        assert.equal((await state()).pin,pin);await shot('exit');
        await key(3);await key(0);await wait('.ending');await key(1);
        assert.equal(await view(),'title');console.log('Gate, ending and menu OK');break;
      }
      await wait('.result');await key(0);await key(0);await wait('.platform');
      console.log(id+' via gamepad OK');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
