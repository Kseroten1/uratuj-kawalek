// Zbiera wycinki do analizy (iTunes + do 2 wersji z Deezera) jako mono 16 kHz w folderze tymczasowym. node tools/wycinki.mjs <folder>
import fs from 'fs';import path from 'path';import{spawn}from'child_process';import{tight,czesci,n}from'./dopasuj.mjs';
const W=process.argv[2],D=new Function(fs.readFileSync('docs/data.js','utf8')+';return PIOSENKI')();
const zle=/live|koncert|akusty|acoustic|unplugged|demo|remix|mix\b|symf|karaoke|instrumental|cover|sped|slowed|radio edit rmx/,sleep=ms=>new Promise(r=>setTimeout(r,ms));
const plik=path.join(W,'spis.json'),spis=fs.existsSync(plik)?JSON.parse(fs.readFileSync(plik)):{};
const L=Object.entries(D).flatMap(([y,x])=>x.map(p=>({y,...p}))).filter(p=>!spis[p.id]);const N=L.length;let bl=0;
const dz=async u=>{for(let i=0;i<6;i++){try{const j=await(await fetch('https://api.deezer.com/'+u)).json();if(!j.error)return j}catch{}await sleep(2500)}return{}};
const wav=(u,f)=>new Promise(async(ok,nie)=>{try{const b=Buffer.from(await(await fetch(u)).arrayBuffer());const p=spawn('ffmpeg',['-v','error','-y','-i','pipe:0','-ac','2','-ar','16000',f]);p.on('error',nie);p.on('close',c=>c?nie(Error('ffmpeg '+c)):ok());p.stdin.on('error',()=>{});p.stdin.end(b)}catch(e){nie(e)}});
await Promise.all(Array.from({length:4},async()=>{for(let p;p=L.shift();){const k=[];if(p.u)k.push({id:p.id,u:p.u,t:p.t});
 const q=await dz('search?limit=12&q='+encodeURIComponent(p.a.split(/ & |, /)[0]+' '+p.t));if(!p.u){const t=await dz('track/'+p.id.slice(1));k.push({id:p.id,u:t.preview,t:t.title,c:p.c,l:p.l})}
 const T=tight(p.t),A=czesci(p.a);let ile=0;for(const s of q.data||[]){if(ile>=2)break;const id='d'+s.id;if(!s.preview||id===p.id||zle.test(n(s.title+' '+s.album.title))||tight(s.title.replace(/[([].*$/,'').replace(/ - .*/,''))!==T)continue;
  const a=tight(s.artist.name);if(!A.some(x=>x===a||a.length>4&&(x.startsWith(a)||a.startsWith(x))))continue;k.push({id,u:s.preview,t:s.title,c:s.album.cover_big,l:s.link});ile++}
 const gotowe=[];for(const x of k){const f=x.id+'.wav';try{if(!fs.existsSync(path.join(W,f)))await wav(x.u,path.join(W,f));gotowe.push({id:x.id,f,t:x.t,c:x.c,l:x.l})}catch(e){bl++}}
 spis[p.id]={y:+p.y,a:p.a,t:p.t,k:gotowe};if(Object.keys(spis).length%25===0){fs.writeFileSync(plik,JSON.stringify(spis));console.log(Object.keys(spis).length)}await sleep(150)}}));
fs.writeFileSync(plik,JSON.stringify(spis));const v=Object.values(spis);console.log('KONIEC',v.length,'plikow',v.reduce((a,x)=>a+x.k.length,0),'tylko jeden wycinek',v.filter(x=>x.k.length<2).length,'bledy',bl);
