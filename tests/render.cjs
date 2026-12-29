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
page.on('pageerror',e=>console.log('JS ERR',e.stack)); page.on('console',msg=>{if(msg.type()!=='warning'||msg.text().length>300)console.log(msg.text())});


await page.route('http://localhost/**',route=>{const p=path.resolve('.'+new URL(route.request().url()).pathname);if(!p.startsWith(process.cwd())||!fs.existsSync(p))return route.abort();return route.fulfill({body:fs.readFileSync(p),contentType:p.endsWith('.html')?'text/html':p.endsWith('.js')?'application/javascript':'image/webp'})});await page.goto('http://localhost/tests/scene.html');
await page.evaluate(()=>{if(!window.w)throw Error('no world');w.step(.016);const c=w.r.getContext();console.log(c.getParameter(c.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL))});
console.log((await page.screenshot()).toString('base64'));
await page.evaluate(()=>{w.setView('map');w.step(.1)});console.log((await page.screenshot()).toString('base64'));
await page.evaluate(()=>{const route=Rail.plan(Rail.fresh(),[],'radio');w.track(route);w.setView('cab');w.dark=true;w.pose(route,72,false);w.step(1.5);});console.log((await page.screenshot()).toString('base64'));
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
