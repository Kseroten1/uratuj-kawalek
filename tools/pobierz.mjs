// Pobiera surowe wyniki iTunes (najpierw po wykonawcy, potem brakujące pojedynczo) -> tools/surowe.json
import fs from 'fs';import{pasuj,kandydaci,wczytaj,tight}from './dopasuj.mjs';
const C='tools/surowe.json',q=fs.existsSync(C)?JSON.parse(fs.readFileSync(C)):{};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let gap=1100;
async function get(term,extra=''){const k=term+extra;if(k in q)return;
 for(;;){try{const r=await fetch('https://itunes.apple.com/search?country=PL&media=music&entity=song&limit=200&term='+encodeURIComponent(term)+extra);
  if(r.ok){q[k]=(await r.json()).results.filter(s=>s.previewUrl).map(s=>({id:s.trackId,a:s.artistName,t:s.trackName,al:s.collectionName||'',r:s.releaseDate.slice(0,10),u:s.previewUrl,c:s.artworkUrl100,l:s.trackViewUrl}));fs.writeFileSync(C,JSON.stringify(q));break}
  console.log('HTTP',r.status)}catch(e){console.log(e.message)}gap=Math.min(gap+400,3100);await sleep(15000)}
 await sleep(gap)}
const k=kandydaci();const art=[...new Set(k.map(x=>x.a))];
for(const a of art)await get(a,'&attribute=artistTerm');console.log('wykonawcy ok',art.length);
let idx=wczytaj();const miss=k.filter(x=>{const s=pasuj(x.a,x.t,idx);return !s||!s.sa.startsWith(tight(x.a))||x.y>=2005&&s.d>x.y&&!k.some(z=>z.a===x.a&&z.t===x.t&&z.y===s.d)}).sort((a,b)=>b.y-a.y);console.log('brakuje',miss.length);
let nr=0;for(const m of miss){if(++nr%25===0)console.log(nr);await get(m.a+' '+m.t.replace(/[^\p{L}\p{N}' ]/gu,' '))}
idx=wczytaj();console.log('KONIEC, nadal brak',k.filter(x=>!pasuj(x.a,x.t,idx)).length);
