// Wybiera najlepszy wycinek i sekundę startu -> tools/starty.json. node tools/starty.mjs <folder roboczy>
// Punkty: tytuł w śpiewie, powtarzający się wers (refren), ile słychać wokalu, głośność.
import fs from 'fs';import{n}from'./dopasuj.mjs';
const S=process.argv[2],J=f=>JSON.parse(fs.readFileSync(f)),sp=J(S+'/wycinki/spis.json'),tx=J(S+'/w/tekst.json'),ly=J(S+'/w/slowa.json');
const cz=s=>n(s||'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const tri=s=>{const m=new Map,t=' '+s+' ';for(let i=0;i<t.length-2;i++){const k=t.slice(i,i+3);m.set(k,(m.get(k)||0)+1)}return m};
const zawiera=(igla,stog)=>{const a=tri(igla),b=tri(stog);let h=0,s=0;for(const[k,v]of a){s+=v;h+=Math.min(v,b.get(k)||0)}return s?h/s:0};
const smiec=/napisy|dziekuj.* za|subskryb|amara|zapraszam|ogladani|muzyka$|^muzyka|do zobaczenia|wszystkie prawa/;
const OKNO=8,MAXS=19;
function rms(f){const b=fs.readFileSync(f);const d=b.indexOf('data')+8,o=[];const k=16000*2*2/2;for(let i=d;i+k<=b.length;i+=k){let s=0;for(let j=0;j<k;j+=8){const v=b.readInt16LE(i+j);s+=v*v}o.push(Math.sqrt(s/(k/8)))}return o}
function refren(tekst,T){const c={};for(const l of (tekst||'').split('\n').map(cz))if(l.length>7)c[l]=(c[l]||0)+1;const tyt=Object.keys(c).filter(l=>T.length>3&&l.includes(T));for(const l of tyt)c[l]+=1;return Object.entries(c).filter(([,v])=>v>1).sort((a,b)=>b[1]-a[1]).slice(0,8)}
const out={},rap=[];
for(const[id,p]of Object.entries(sp)){const T=cz(p.t.replace(/\(.*\)/,''))||cz(p.t),R=refren(ly[id],T);const mx=R[0]?.[1]||1;const kand=[];
 for(const[ki,k]of p.k.entries()){if(!(k.f in tx))continue;if(ki&&/version|piano|prod\.|enej|autentycznie|netflix/i.test(k.t))continue;const g=rms(S+'/wycinki/'+k.f),dl=g.length/2,sr=[...g].sort((a,b)=>b-a)[Math.floor(g.length*.15)]||1;if(dl<12)continue;
  const seg=(tx[k.f]||[]).filter(s=>!smiec.test(cz(s.t))&&!(s.n>.75&&s.l<-.9)&&s.l>-1.6);const w=seg.flatMap(s=>s.w).filter(x=>cz(x[1]));
  const st=new Set([0]);w.forEach((x,i)=>{if(!i||x[0]-w[i-1][0]>1.1||seg.some(s=>Math.abs(s.w[0]?.[0]-x[0])<.01))st.add(x[0])});if(!w.length)for(let i=1;i<=MAXS;i++)st.add(i);
  let b=null;for(const s0 of st){const s=Math.max(0,s0-.35);if(s>Math.min(MAXS,dl-10))continue;const ww=w.filter(x=>x[0]>=s&&x[0]<s+OKNO),tekst=cz(ww.map(x=>x[1]).join(' '));
   const slw=tekst.split(' '),petla=slw.length>7&&new Set(slw).size/slw.length<.4;let sek=new Set(ww.map(x=>Math.floor(x[0]-s))).size/OKNO;let ty=T.length>2?zawiera(T,tekst):0;ty=ty>=.62?ty:0;const wcz=ty?zawiera(T,cz(w.filter(x=>x[0]>=s&&x[0]<s+5).map(x=>x[1]).join(' '))):0;
   let rf=0;for(const[l,c]of R){const z=zawiera(l,tekst);if(z>.55)rf=Math.max(rf,z*(.6+.4*c/mx))}
   if(petla&&!ty&&rf<.7)sek*=.3;const i=Math.floor(s*2),e=g.slice(i,i+OKNO*2),gl=Math.min(1.1,e.reduce((a,x)=>a+x,0)/e.length/sr),start=(g[i+1]||0)/sr;
   const pkt=2.4*ty+.6*wcz+2*rf+1.6*sek+1.2*gl+.3*Math.min(1,start)-(ki?.7:0)-s*.01;if(!b||pkt>b.pkt)b={pkt,s:+s.toFixed(1),ty,rf,sek,gl,tekst,ki,k}}
  if(b)kand.push(b)}
 const b=kand.sort((a,b)=>b.pkt-a.pkt)[0];if(!b)continue;const o={};if(b.s>=.6)o.s=b.s;if(b.ki)o.d=+b.k.id.replace('d','');if(Object.keys(o).length)out[id]=o;
 rap.push({id,y:p.y,a:p.a,t:p.t,...o,ty:+b.ty.toFixed(2),rf:+b.rf.toFixed(2),wokal:+b.sek.toFixed(2),pkt:+b.pkt.toFixed(1),tekst:b.tekst.slice(0,90),inne:kand.length})}
fs.writeFileSync('tools/starty.json',JSON.stringify(out));fs.writeFileSync(S+'/w/raport.json',JSON.stringify(rap));
const c=f=>rap.filter(f).length;console.log({piosenek:rap.length,przesuniety_start:c(x=>x.s),inny_wycinek:c(x=>x.d),tytul_slychac:c(x=>x.ty),refren:c(x=>x.rf),tytul_lub_refren:c(x=>x.ty||x.rf),wokal:c(x=>x.wokal>=.3),bez_wokalu:c(x=>x.wokal<.15)});
