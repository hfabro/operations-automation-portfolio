import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const routes = new Map([
  ['/', ['./preview.html.in','text/html']],
  ['/preview.css', ['../disruption/preview.css','text/css']],
  ['/customer-delivery/view.mjs', ['./view.mjs','text/javascript']],
  ['/customer-delivery/model.mjs', ['./model.mjs','text/javascript']],
  ['/delivery-risk/model.mjs', ['../delivery-risk/model.mjs','text/javascript']],
  ['/disruption/model.mjs', ['../disruption/model.mjs','text/javascript']],
  ['/model.mjs', ['../model.mjs','text/javascript']],
]);
export function listen(port = 0) {
  const server = createServer(async (request,response) => {
    const route = request.method === 'GET' ? routes.get(request.url) : null;
    if (!route) { response.writeHead(404).end(); return; }
    try {
      const [file,type] = route;
      const body = await readFile(new URL(file,import.meta.url));
      response.writeHead(200,{'Content-Type':type + '; charset=utf-8','Cache-Control':'no-store',
        'Content-Security-Policy':"default-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
        'X-Content-Type-Options':'nosniff'}).end(body);
    } catch { response.writeHead(500).end(); }
  });
  return new Promise((resolve,reject) => {
    server.once('error',reject);
    server.listen(port,'127.0.0.1',() => resolve(server));
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = await listen(4178);
  console.log('Local customer-delivery exercise: http://127.0.0.1:' + server.address().port + '/');
}
