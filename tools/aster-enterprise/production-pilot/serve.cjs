const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const { join } = require('node:path');

const files = { '/': ['index.html', 'text/html'], '/pilot.css': ['pilot.css', 'text/css'],
  '/pilot.mjs': ['pilot.mjs', 'text/javascript'], '/model.mjs': ['model.mjs', 'text/javascript'] };

function listen(port = 0) {
  const server = createServer(async (req, res) => {
    if (req.method !== 'GET' || !Object.hasOwn(files, req.url)) {
      res.writeHead(404).end();
      return;
    }
    const [filename, type] = files[req.url];
    try {
      const body = await readFile(join(__dirname, filename));
      res.writeHead(200, { 'Content-Type': type + '; charset=utf-8',
        'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' }).end(body);
    } catch {
      res.writeHead(500).end();
    }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

if (require.main === module) listen(4175)
  .then(() => console.log('Local pilot: http://127.0.0.1:4175/'))
  .catch(error => { console.error(error.message); process.exitCode = 1; });

module.exports = { listen };
