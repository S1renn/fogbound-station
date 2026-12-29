// Resolve local assets at build time so file:// play never needs a web server.
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const mime={'.svg':'image/svg+xml','.webp':'image/webp'};
function embed(file){
  const data=fs.readFileSync(path.join(root,file)).toString('base64');
  return 'data:'+mime[path.extname(file)]+';base64,'+data;
}
const html=read('index.html')
  .replace('<link rel="stylesheet" href="src/game.css">',()=>'<style>'+read('src/game.css')+'</style>')
  .replace(/(src|href)="(assets\/[^"]+)"/g,(_,attr,file)=>attr+'="'+embed(file)+'"')
  .replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>'<script>\n'+read(file).replace(/<\/script/gi,'<\\/script')+'\n</script>')
  .replace('</html>',()=>'<!--\n'+read('lib/THREE-LICENSE.txt')+'\n-->\n</html>');
const out=path.join(root,'build','Fogbound-Station.html');
fs.mkdirSync(path.dirname(out),{recursive:true});
fs.writeFileSync(out,html);
console.log('Built',out);
