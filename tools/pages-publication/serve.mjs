// Serve only a built artifact, on loopback, without directory listings.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';

const [target, portArg='0'] = process.argv.slice(2);
const port=Number(portArg);
assert.ok(target&&Number.isInteger(port)&&port>=0&&port<=65535);
const root=resolve(target,'site'), mount='/operations-automation-portfolio';
const manifest=JSON.parse(await readFile(resolve(target,'manifest.json'),'utf8'));
assert.ok((await stat(root)).isDirectory());
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8',
 '.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8',
 '.mp4':'video/mp4','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg',
 '.txt':'text/plain; charset=utf-8','.md':'text/plain; charset=utf-8',
 '.xml':'application/xml','.json':'application/json','.csv':'text/csv'};
const served=new Set(manifest.files.map(f=>f.path));
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const notFound=await readFile(resolve(root,'404.html'));
createServer(async(req,res)=>{
 try {
  if(req.method!=='GET'&&req.method!=='HEAD')throw Error('method');
  const uri=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
  if(!uri.startsWith(mount+'/'))throw Error('project path');
  let name=uri.slice(mount.length+1);
  if(!name||name.endsWith('/')) name+='index.html';
  else if(served.has(name+'/index.html')) {
   const search=new URL(req.url,'http://127.0.0.1').search;
   res.writeHead(308,{...headers,Location:uri+'/'+search});res.end();return;
  }
  const file=resolve(root,name);
  if(!served.has(name)||!file.startsWith(root+sep))throw Error('absent');
  const data=await readFile(file);
  res.writeHead(200,{...headers,'Content-Type':types[extname(file)]||'application/octet-stream'});
  res.end(req.method==='HEAD'?undefined:data);
 } catch {
  res.writeHead(404,{...headers,'Content-Type':types['.html']});
  res.end(req.method==='HEAD'?undefined:notFound);
 }
}).listen(port,'127.0.0.1',function(){console.log('http://127.0.0.1:'+this.address().port+mount+'/');});
