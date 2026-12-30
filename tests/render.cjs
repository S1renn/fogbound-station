const {chromium}=require('playwright');
const fs=require('fs'),path=require('path');
(async()=>{
const browser=await chromium.launch({
  executablePath:process.env.CHROME||undefined,
  channel:!process.env.CHROME&&process.platform==='win32'?'msedge':undefined,
  args:process.env.GPU?['--enable-gpu','--use-angle=gl']:['--enable-unsafe-swiftshader']
});
try{
const page=await browser.newPage({viewport:{width:1366,height:768}});
const errors=[];
page.on('pageerror',e=>errors.push(e.stack));
page.on('console',msg=>{
  if(msg.type()==='error')errors.push(msg.text());
  else if(msg.type()!=='warning'||msg.text().length>300)console.log(msg.text());
});


await page.route('http://localhost/**',route=>{const p=path.resolve('.'+new URL(route.request().url()).pathname);if(!p.startsWith(process.cwd())||!fs.existsSync(p))return route.abort();return route.fulfill({body:fs.readFileSync(p),contentType:p.endsWith('.html')?'text/html':p.endsWith('.js')?'application/javascript':'image/webp'})});await page.goto('http://localhost/tests/scene.html');
await page.evaluate(()=>{if(!window.w)throw Error('no world');w.step(.016);const c=w.r.getContext();console.log(c.getParameter(c.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL))});
console.log((await page.screenshot()).toString('base64'));
await page.evaluate(()=>{w.setView('map');w.step(.1)});console.log((await page.screenshot()).toString('base64'));
await page.evaluate(()=>{
  const check=(value,why)=>{if(!value)throw Error(why);};
  const route=Rail.plan(Rail.fresh(),[],'radio');
  w.track(route);w.setView('cab');w.dark=true;w.velocity=34;
  w.pose(route,72,false);w.step(2);
  check(w.air.label==='暴雨'&&w.air.drops.visible&&w.air.rain>.7,'First-night storm missing');
  check(w.spot.intensity>0&&!w.flares.some(f=>f.visible)&&w.signs.every(m=>!m.emissiveIntensity)
    &&w.bulbs.every(b=>b.m.color.r<.002),'Nighttime light sources');
  if(w.r.capabilities.isWebGL2)check(w.air.target?.depthTexture,'No depth buffer for volume rendering');
  check(w.cover,'Missing gallery on radio route');
  w.pose(route,w.cover.start+10,false);w.step(.15);
  check(w.air.shelter>.98&&w.air.rain<.05,'Rain in tunnel');
  w.pose(route,route.fire.stop-30,false);w.step(.15);
  check(w.wayside.camp.visible&&w.wayside.fireLight.intensity>0&&w.air.rain>.7,'Fire or rain missing');
});
console.log((await page.screenshot()).toString('base64'));
await page.evaluate(()=>{
  const route=w.route;
  w.pose(route,route.ambush-28,false);w.step(.02);
  if(!w.wayside.creature.visible)throw Error('No hostile body');
  w.threat='fled';w.step(.65);
  if(w.wayside.creature.visible)throw Error('Horn did not repel creature');
  w.air.mode='rain';w.step(4);
  if(w.air.rain<.35||w.air.rain>.55)throw Error('Regular rainfall intensity');
  w.air.mode='clear';w.step(4);
  if(w.air.drops.visible||w.air.rain>0)throw Error('Rain did not clear');
  w.air.mode='storm';w.setView('map');w.step(4);
  if(w.air.drops.visible||w.wayside.camp.visible)throw Error('Map contains foreground effects');
  if(w.r.getContext().getError())throw Error('WebGL rendering error');
});
if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
