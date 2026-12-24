// Loopback-only preview. Private inputs, Git metadata, tools, and temporary files are never served.
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,sep,extname} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const port=Number(process.env.PORT || 4173);
if(!Number.isInteger(port)||port<1||port>65535)throw Error('PORT must be an integer from 1 to 65535');
const mount=process.env.BASE_PATH||'';
if(mount&&!/^\/[A-Za-z0-9_-]+$/.test(mount))throw Error('BASE_PATH must be empty or one absolute project-directory name');
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.pdf':'application/pdf','.xml':'application/xml','.txt':'text/plain','.csv':'text/csv; charset=utf-8'};
createServer(async(req,res)=>{
 try{
  let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  if(mount){if(path!==mount&&!path.startsWith(mount+'/'))throw Error('blocked');path=path.slice(mount.length)||'/';}
  if(path.includes('\\'))throw Error('blocked');
  if(path.split('/').some(s=>s.startsWith('.')||['references-private','tmp','tools'].includes(s)))throw Error('blocked');
  let target=resolve(root,'.'+path);
  if(!target.startsWith(resolve(root)+sep)&&target!==resolve(root))throw Error('blocked');
  if((await stat(target)).isDirectory())target=resolve(target,'index.html');
  const contentType=types[extname(target)]||
   (/^\/enterprise\/production-pilot\/(?:pilot|model|(?:disruption|delivery-risk|customer-delivery)\/(?:view|model))\.mjs$/.test(path)?'text/javascript; charset=utf-8':null)||
   (['/assets/showcase/living-plant-preview.mp4','/assets/showcase/portfolio-demo-reel.mp4','/assets/showcase/portfolio-film-home.mp4','/assets/showcase/portfolio-introduction.mp4'].includes(path)?'video/mp4':null)||
   (path==='/assets/showcase/aster-hall-r2.jpg'?'image/jpeg':null)||
   (['/demos/contractor-intake/dispatch-model.mjs','/demos/condition-to-action/condition-model.mjs'].includes(path)?'text/javascript; charset=utf-8':null)||
   (/^\/scripts\/(?:annex-(?:guide|workflows|mission)|environmental-(?:guide|controls)|learning-(?:guide|assurance)|ladder-(?:guide|assurance|mission|safety-walk)|device-shell|mission-outcome|kanban-(?:guide|assurance|mission|stockroom)|electrical-(?:guide|assurance)|fleet-(?:guide|assurance))\.mjs$/.test(path)?'text/javascript; charset=utf-8':null)||
   (/^\/work\/workplace-planning\/layout-(schema(?:-v2)?|example)\.json$/.test(path) || path==='/enterprise/catalog-v1.json'?'application/json; charset=utf-8':null);
  if(!contentType)throw Error('blocked');
  const body=await readFile(target);res.writeHead(200,{'Content-Type':contentType,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(body);
 }catch{res.writeHead(404,{'Content-Type':'text/plain'});res.end('Not found');}
}).listen(port,'127.0.0.1',()=>console.log(`Local preview: http://127.0.0.1:${port}${mount}/`));
