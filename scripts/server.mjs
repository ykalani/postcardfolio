import forge from '../api/forge.js';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
const root = resolve(import.meta.dirname, '..');
const types = {'.json':'application/json','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.pdf':'application/pdf','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server = createServer(async (req,res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if (pathname === '/about' || pathname === '/about.html') {res.writeHead(302, {Location:'/?about=1'}).end();return;}
    if (pathname === '/experience' || pathname === '/experience.html') {res.writeHead(308, {Location:'/experiences'}).end();return;}
    if (pathname === '/api/forge') return await forge(req,res);
    const route = /^\/yashOS\/?$/.test(pathname) ? '/yashOS/index.html' : pathname === '/' ? '/index.html' : /^\/(projects|experiences|writing|tech-blog|bookshelf)$/.test(pathname) ? pathname + '.html' : pathname;
    const file = resolve(root, '.' + route);
    if (!file.startsWith(root + sep) || file.slice(root.length + 1).split(sep).some(part => part.startsWith("."))) {res.writeHead(403).end();return;}
    const content = await readFile(file);
    res.writeHead(200, {'Content-Type':types[extname(file)] || 'application/octet-stream'}).end(content);
  } catch {res.writeHead(404).end('Not found');}
});
const port = Number(process.env.PORT || 5173);
server.listen(port,'127.0.0.1',()=>console.log(`Local: http://localhost:${port}`));
