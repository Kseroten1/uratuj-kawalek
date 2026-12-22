import fs from 'fs';
export const n=s=>s.toLowerCase().replace(/ł/g,'l').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
export const tight=s=>n(s).replace(/&|\bplus\b/g,'i').replace(/[^\p{L}\p{N}]+/gu,'');
const bad=/karaoke|tribute|w stylu|originally|cover|instrumental|ringtone|remix|sped|slowed|workout|minus|podklad/, meh=/\blive|koncert|akusty|acoustic|unplugged|na zywo|demo|mix\b|symf|przystanek|opole|2\.0|version|wersja|edit|mtv/;
export function kandydaci(){const o=[],s=new Set;for(const l of fs.readFileSync('tools/lista.txt','utf8').trim().split('\n')){const[y,...x]=l.trim().split(';');for(const k of x){const[a,t]=k.split('|');if(!s.has(y+k)){s.add(y+k);o.push({y:+y,a,t})}}}return o}
// indeks: 4 pierwsze znaki tytułu -> utwory z gotową normalizacją
export function wczytaj(plik='tools/surowe.json'){const m=new Map,ids=new Set;for(const s of Object.values(JSON.parse(fs.readFileSync(plik))).flat()){if(ids.has(s.id))continue;ids.add(s.id);
 s.sa=tight(s.a);s.cz=czesci(s.a);s.sf=tight(s.t);s.st=tight(s.t.replace(/[([].*$/,'').replace(/ - .*/,''))||s.sf;const all=n(s.t+' '+s.al);s.kara=(bad.test(all)?90:0)+(meh.test(all)?25:0);s.rr=+s.r.slice(0,4);
 const k=s.sf.slice(0,4);m.has(k)?m.get(k).push(s):m.set(k,[s])}return m}
export const czesci=s=>s.split(/\s*(?:,|&|\/|\bfeat\.?|\bft\.?|\bx\b)\s*/i).map(tight).filter(Boolean);
const art=(s,A)=>s.sa===A||s.cz.some(c=>c===A||A.length>4&&c.startsWith(A)||c.length>4&&A.includes(c))||A.length>5&&s.sf.includes(A);
export function pasuj(a,t,idx){const A=tight(a),T=tight(t);let b=null,min=9999;for(const s of idx.get(T.slice(0,4))||[]){
 if(!art(s,A))continue;
 let p=s.st===T||s.sf===T?100:s.sf.startsWith(T)?80:T.startsWith(s.st)&&s.st.length>5?60:0;if(!p)continue;
 if(p===100)min=Math.min(min,s.rr);p-=s.kara;if(s.sa===A)p+=20;else if(s.sa.startsWith(A))p+=12;else if(!s.sa.includes(A))p-=15;
 p-=(s.rr-1960)/10;if(!b||p>b.p)b={...s,p}}return b&&b.p>30?{...b,d:Math.min(min,b.rr)}:null}
