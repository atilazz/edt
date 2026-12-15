/**
 * AzmoonNegar Zero-Dependency Node.js Server v0.2.5
 * بدون نیاز به npm install! فقط کافیست Node.js روی سیستم نصب باشد.
 * اجرا: node server.js  (یا دابل‌کلیک روی start-windows.bat)
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 4000;
const ROOT = path.resolve(__dirname, '..');
const DB_FILE = path.join(__dirname, 'questions-db.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

function readDb() {
  if (!fs.existsSync(DB_FILE)) return [];
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);

  if (urlPath === '/api/questions' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, version: '0.2.5', questions: readDb() }));
    return;
  }

  if (urlPath === '/api/questions' && req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const list = readDb();
        const item = {
          id: Date.now(),
          version: '0.2.5',
          ...data,
          savedAt: new Date().toISOString(),
        };
        list.push(item);
        fs.writeFileSync(DB_FILE, JSON.stringify(list, null, 2), 'utf8');
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: true, item }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
    });
    return;
  }

  const safePath = path
    .normalize(urlPath === '/' ? '/index.html' : urlPath)
    .replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(ROOT, safePath);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  }
});

server.listen(PORT, () => {
  console.log('');
  console.log('====================================================');
  console.log('  AzmoonNegar Editor v0.2.5 آماده اجرا شد!');
  console.log('  آدرس مرورگر: http://localhost:' + PORT);
  console.log('====================================================');
});
