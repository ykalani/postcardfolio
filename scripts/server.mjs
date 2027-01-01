import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
const root = resolve(import.meta.dirname, '..');
const config = JSON.parse(await readFile(resolve(root, 'vercel.json'), 'utf8'));
const unknownRoute = new RegExp('^' + config.redirects.find(rule => rule.destination === 'https://yash.kalani.name/').source + '$');
const types = {'.json':'application/json','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.pdf':'application/pdf','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server = createServer(async (req,res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if (pathname === '/about' || pathname === '/about.html' || pathname === '/links') {res.writeHead(302, {Location:'/?about=1'}).end();return;}
    if (pathname === '/experience' || pathname === '/experience.html') {res.writeHead(308, {Location:'/experiences'}).end();return;}
    if (pathname === '/bookshelf' || pathname === '/bookshelf.html') {res.writeHead(308, {Location:'/life'}).end();return;}
    if (['/research', '/research/', '/research.html', '/research/research-page.js'].includes(pathname)) {
      const target = new URL(pathname === '/research/research-page.js' ? pathname : '/', process.env.KTRIC_URL || 'https://ktric.vercel.app');
      target.search = new URL(req.url, 'http://localhost').search;
      res.writeHead(307, {Location:target.href}).end();return;
    }
    const route = pathname === '/' ? '/index.html' : /^\/(projects|experiences|writing|tech-blog|life|credits)$/.test(pathname) ? pathname + '.html' : pathname;
    const file = resolve(root, '.' + route);
    if (!file.startsWith(root + sep) || file.slice(root.length + 1).split(sep).some(part => part.startsWith("."))) {res.writeHead(403).end();return;}
    const content = await readFile(file);
    res.writeHead(200, {'Content-Type':types[extname(file)] || 'application/octet-stream'}).end(content);
  } catch {
    if (pathname && (req.method === 'GET' || req.method === 'HEAD') && unknownRoute.test(pathname)) {res.writeHead(307, {Location:'/'}).end();return;}
    res.writeHead(404).end('Not found');
  }
});
const port = Number(process.env.PORT || 5173);
server.listen(port,'127.0.0.1',()=>console.log(`Local: http://localhost:${port}`));
