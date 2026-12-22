// surowe.json + lista.txt -> docs/data.js (10 na rok, maks. 2 na wykonawcę)
import fs from 'fs';import{pasuj,kandydaci,tight,wczytaj}from './dopasuj.mjs';
const idx=wczytaj(),dz=wczytaj('tools/deezer.json');const ok=(s,x)=>s&&!s.kara&&s.sa.startsWith(tight(x.a))&&(s.st===tight(x.t)||s.sf===tight(x.t));
const REC=fs.existsSync('tools/poprawki.json')?JSON.parse(fs.readFileSync('tools/poprawki.json')):{rok:{},pomin:[]};
const ST=fs.existsSync('tools/starty.json')?JSON.parse(fs.readFileSync('tools/starty.json')):{};
const m=new Map;kandydaci().forEach((x,i)=>{const k=x.a+'|'+x.t;if(!m.has(k))m.set(k,{...x,k,i,Y:[]});m.get(k).Y.push(x.y)});
const by={},brak=[],uzyte=new Set,ruch=[];
for(const x of m.values()){if(REC.pomin.includes(x.k))continue;const it=pasuj(x.a,x.t,idx),de=pasuj(x.a,x.t,dz);let s=ok(it,x)||!de?it:ok(de,x)||!it||de.kara<it.kara?{...de,d:it&&it.sa.startsWith(tight(x.a))?it.d:Math.min(...x.Y)}:it;if(!s){brak.push(x.k+' '+x.Y);continue}
 const d=s.d;
 const mn=Math.min(...x.Y);let y=REC.rok[x.k]??(x.Y.includes(d)||mn>=2012&&d>mn?d:d<mn&&d>=1970?d:mn);if(y!==mn||d!==y)ruch.push(`${x.k} lista:${x.Y} itunes:${d} => ${y}`);
 const u=tight(x.t)+y;if(uzyte.has(s.id)||uzyte.has(u))continue;uzyte.add(s.id);uzyte.add(u);(by[y]??=[]).push({...s,x,pr:REC.hit.includes(x.k)?-1:x.Y.includes(y)?0:1})}
const out={};for(let y=1970;y<=2026;y++){const L=(by[y]||[]).sort((a,b)=>a.pr-b.pr||a.x.i-b.x.i),w=[],n={};for(const lim of[1,2,3,4])for(const s of L){if(w.length>=10)break;const a=s.x.a.split(' ').at(-1);if(w.includes(s)||(n[a]||0)>=lim)continue;n[a]=(n[a]||0)+1;w.push(s)}
 out[y]=w.map(s=>({id:s.id,t:s.x.t,a:tight(s.a)===tight(s.x.a)||!tight(s.a).includes(tight(s.x.a))&&!tight(s.x.a).includes(tight(s.a))?s.x.a:s.a,...(s.u&&{u:s.u}),...(ST[s.id]||{}),c:s.c.replace('100x100bb','500x500bb'),l:s.l}));
 console.log(y,w.length,w.map(s=>`${s.a}: ${s.x.t} [${s.t===s.x.t?'':s.t+'; '}${s.al.slice(0,30)} ${s.d}]`).join(' | '))}
fs.writeFileSync('docs/data.js','const PIOSENKI = '+JSON.stringify(out,null,0).replace(/\},\{/g,'},\n{')+';\n');
if(process.argv[2]){console.log('\nBRAK\n'+brak.join('\n'));console.log('\nROK\n'+ruch.join('\n'))}
