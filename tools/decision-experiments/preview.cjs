const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const { join, extname } = require('node:path');
const assets = new Set(['capital.html', 'capital.mjs', 'capital-model.mjs', 'experiment.css',
  'facility.html', 'facility.mjs', 'facility-model.mjs', 'facility.css', 'facility-webgl.mjs']);
const vendor = new Set(['three.module.js', 'three.core.js']);

async function serve(req, res) {
  const path = req.url.slice(1);
  let file;
  if (assets.has(path)) file = join(__dirname, path);
  if (path.startsWith('vendor/') && vendor.has(path.slice(7))) {
    file = join(__dirname, '../../tmp/three-0.187.0/package/build', path.slice(7));
  }
  try {
    if (!file) throw new Error('Unknown lab resource');
    const body = await readFile(file);
    const mime = { '.css': 'text/css', '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript' };
    res.writeHead(200, { 'Content-Type': mime[extname(file)] + '; charset=utf-8', 'X-Content-Type-Options': 'nosniff' });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
}

function start(port = 0) {
  const server = createServer(serve);
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

module.exports = { start };
if (require.main === module) {
  start(Number(process.env.LAB_PORT || 4181)).then(server => {
    console.log('Decision experiment preview: http://127.0.0.1:' + server.address().port + '/facility.html');
  }).catch(error => { console.error(error); process.exitCode = 1; });
}
