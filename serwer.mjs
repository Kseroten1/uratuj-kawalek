// Lokalny serwer: node serwer.mjs  ->  http://localhost:5170
import http from 'http';import fs from 'fs';import path from 'path';
const root=path.resolve(import.meta.dirname,'docs'),T={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
http.createServer((q,r)=>{let f=path.join(root,decodeURIComponent(new URL(q.url,'http://x').pathname));if(!f.startsWith(root))return r.writeHead(403).end();if(f.endsWith(path.sep))f+='index.html';
 fs.readFile(f,(e,d)=>e?r.writeHead(404).end():r.writeHead(200,{'Content-Type':(T[path.extname(f)]||'application/octet-stream')+'; charset=utf-8','Cache-Control':'no-store'}).end(d))}).listen(5170,'127.0.0.1',()=>console.log('http://localhost:5170'));
