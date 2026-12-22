// Drugie źródło: Deezer, gdy iTunes nie ma utworu albo ma tylko live/cover -> tools/deezer.json
import fs from 'fs';import{pasuj,kandydaci,wczytaj,tight}from'./dopasuj.mjs';
const C='tools/deezer.json',q=fs.existsSync(C)?JSON.parse(fs.readFileSync(C)):{},idx=wczytaj();const seen=new Set;
const L=kandydaci().filter(x=>{const k=x.a+'|'+x.t;if(seen.has(k)||k in q)return;seen.add(k);const s=pasuj(x.a,x.t,idx);return !s||s.kara||!s.sa.startsWith(tight(x.a))||s.st!==tight(x.t)&&s.sf!==tight(x.t)});
console.log('do sprawdzenia',L.length);const sleep=ms=>new Promise(r=>setTimeout(r,ms));
await Promise.all([0,1,2].map(async()=>{for(let x;x=L.shift();){const k=x.a+'|'+x.t;
 for(let p=0;p<5;p++){try{const r=await(await fetch('https://api.deezer.com/search?limit=25&q='+encodeURIComponent(x.a+' '+x.t))).json();if(r.error){await sleep(3000);continue}
  q[k]=r.data.filter(s=>s.preview).map(s=>({id:'d'+s.id,a:s.artist.name,t:s.title,al:s.album.title,r:'2000-01-01',u:'',c:s.album.cover_big,l:s.link}));break}catch(e){await sleep(1500)}}
 await sleep(350)}}));
fs.writeFileSync(C,JSON.stringify(q));console.log('mam',Object.keys(q).length);
