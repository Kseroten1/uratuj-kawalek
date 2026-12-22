// Sprawdza, czy każdy fragment i okładka z docs/data.js faktycznie się pobiera
import fs from 'fs';const D=new Function(fs.readFileSync('docs/data.js','utf8')+';return PIOSENKI')();
const L=Object.entries(D).flatMap(([y,x])=>x.map(p=>({y,...p})));let zle=[],dz=0;const N=L.length,ids=new Set(L.map(x=>x.id)).size;const sleep=ms=>new Promise(r=>setTimeout(r,ms));
await Promise.all(Array.from({length:5},async()=>{for(let p;p=L.shift();){try{let u=p.d?null:p.u;if(!u){dz++;for(let i=0;i<4&&!u;i++){const j=await(await fetch('https://api.deezer.com/track/'+(p.d||String(p.id).slice(1)))).json();u=j.preview;if(!u)await sleep(2000)}}
 const r=await fetch(u,{headers:{Range:'bytes=0-1'}});await r.arrayBuffer();const c=await fetch(p.c,{method:'HEAD'});if(!r.ok||!c.ok)zle.push([p.y,p.a,p.t,r.status,c.status])}catch(e){zle.push([p.y,p.a,p.t,e.message])}}}));
console.log({utworow:N,unikalnych:ids,zDeezera:dz,zle});
