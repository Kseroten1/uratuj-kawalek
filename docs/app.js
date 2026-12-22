'use strict';
// PIOSENKI (data.js): { rok: [{id,t,a,u,c,l,s,d}] }
// s = sekunda startu (refren), d = numer utworu w Deezerze, gdy tamtejszy fragment jest lepszy; id nigdy nie zmieniamy, bo siedzi w zapisach graczy
const LATA = Object.keys(PIOSENKI).map(Number).sort((a, b) => a - b);
const PO_ID = {}; for (const r of LATA) for (const p of PIOSENKI[r]) PO_ID[p.id] = { ...p, rok: r };
const KLUCZ = 'uratuj-kawalek-pl';
const FRAGMENT = 7; // sekundy na utwór podczas odsłaniania
let stan = { typy: {}, rok: LATA[0], szybki: false, glos: 70, instrukcja: false, zaczete: false };
try { Object.assign(stan, JSON.parse(localStorage.getItem(KLUCZ)) || {}); } catch {}
if (!PIOSENKI[stan.rok]) stan.rok = LATA[0];
for (const r in stan.typy) if (!PO_ID[stan.typy[r]]) delete stan.typy[r];
const zapisz = () => { try { localStorage.setItem(KLUCZ, JSON.stringify(stan)); } catch {} };

const app = document.getElementById('app');
function el(tag, props = {}, ...dzieci) {
  const e = document.createElement(tag);
  for (const k in props) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), props[k]);
    else if (k === 'class') e.className = props[k];
    else if (props[k] === true) e.setAttribute(k, '');
    else if (props[k] !== false && props[k] != null) e.setAttribute(k, props[k]);
  }
  e.append(...dzieci.filter(x => x != null)); return e;
}
const btn = (txt, fn, cls = 'btn', p = {}) => el('button', { type: 'button', class: cls, onclick: fn, ...p }, txt);
let infoT; function info(t) { const i = document.getElementById('info'); i.textContent = t; i.classList.add('on'); clearTimeout(infoT); infoT = setTimeout(() => i.classList.remove('on'), 2600); }

/* ---------- dźwięk ---------- */
const audio = new Audio(); audio.preload = 'auto';
let naStart = 0, grana = null, wycisz = false, poFragmencie = null;
const IK = { play: 'M6 3l15 9-15 9z', pauza: 'M5 3h5v18H5zM14 3h5v18h-5z' };
function ikona(b, gra) { const p = b?.querySelector('path'); if (p) p.setAttribute('d', gra ? IK.pauza : IK.play); }
function odswiez() {
  const gra = !audio.paused;
  document.querySelectorAll('[data-id]').forEach(k => {
    const ta = grana && k.dataset.id === String(grana);
    k.classList.toggle('gra-teraz', !!ta); ikona(k.querySelector('.okl'), ta && gra);
    if (!ta) { const p = k.querySelector('.pasek'); if (p) p.style.width = 0; }
  });
}
// Utwory z Deezera mają adresy ważne kilkanaście minut, więc pobieramy je na bieżąco (JSONP).
const swieze = {}; let nrJ = 0;
function adres(id) {
  const p = PO_ID[id]; if (p.u && !p.d) return Promise.resolve(p.u);
  const z = swieze[id]; if (z && Date.now() - z.kiedy < 6e5) return z.adres;
  const obietnica = new Promise((ok, zle) => {
    const n = '_dz' + nrJ++, s = document.createElement('script');
    const koniec = () => { clearTimeout(t); s.remove(); window[n] = () => {}; };
    const t = setTimeout(() => { koniec(); zle(new Error('brak odpowiedzi')); }, 8000);
    window[n] = d => { koniec(); d && d.preview ? ok(d.preview) : zle(new Error('brak fragmentu')); };
    s.onerror = () => { koniec(); zle(new Error('sieć')); };
    s.src = `https://api.deezer.com/track/${p.d || String(id).slice(1)}?output=jsonp&callback=${n}`; document.head.append(s);
  });
  swieze[id] = { kiedy: Date.now(), adres: obietnica }; obietnica.catch(() => delete swieze[id]);
  return obietnica;
}

// Fragmenty z wyprzedzeniem trzymamy w pamięci: gotowy startuje od razu, a połączenie jest już zamknięte.
const pamiec = new Map(), wToku = new Map(); let plan = [];
const LIMIT = 16, NARAZ = 2;
function wPamieci(id) { const u = pamiec.get(id); if (u) { pamiec.delete(id); pamiec.set(id, u); } return u; }
function zaplanuj(ids) { // lista w kolejności ważności; reszta trwających pobrań jest przerywana
  plan = ids.filter(Boolean);
  for (const [id, k] of wToku) if (!plan.includes(id)) { k.abort(); wToku.delete(id); }
  pobieraj();
}
function pobieraj() {
  // najpierw piosenka, która ma grać teraz; dopiero potem następne
  if (grana && !pamiec.has(grana) && !audio.paused && audio.readyState < 3) return;
  for (const id of plan) {
    if (wToku.size >= NARAZ) return;
    if (pamiec.has(id) || wToku.has(id)) continue;
    const k = new AbortController(); wToku.set(id, k);
    adres(id).then(u => fetch(u, { signal: k.signal })).then(o => { if (!o.ok) throw 0; return o.blob(); }).then(b => {
      pamiec.set(id, URL.createObjectURL(b));
      for (const [stary, u] of pamiec) { if (pamiec.size <= LIMIT) break; if (stary !== grana && !plan.includes(stary)) { URL.revokeObjectURL(u); pamiec.delete(stary); } }
    }).catch(() => { if (!k.signal.aborted) plan = plan.filter(x => x !== id); }).finally(() => { if (wToku.get(id) === k) wToku.delete(id); pobieraj(); });
  }
}
const okladkaUrl = p => p.c.replace('500x500bb', '300x300bb');
const okladkiWczesniej = lista => lista.forEach(p => { new Image().src = okladkaUrl(p); });
function nieGra() {
  if (!grana) return; info('Nie udało się wczytać: ' + PO_ID[grana].t);
  const f = poFragmencie; poFragmencie = null; if (f) setTimeout(f, 1200);
}
let proba = 0;
async function graj(id, fragment = null) {
  const ja = ++proba; audio.pause(); poFragmencie = null; grana = id; odswiez();
  let u = wPamieci(id); if (!u) try { u = await adres(id); } catch { if (ja === proba) { poFragmencie = fragment; nieGra(); } return; }
  if (ja !== proba) return;
  audio.src = u; naStart = PO_ID[id].s || 0; audio.currentTime = naStart; poFragmencie = fragment;
  audio.play().catch(e => { if (e.name === 'NotAllowedError') info('Kliknij okładkę, żeby włączyć dźwięk'); });
  odswiez();
}
function stop() { proba++; poFragmencie = null; audio.pause(); grana = null; odswiez(); }
function przelacz(id) { if (String(grana) === String(id)) { if (audio.ended) graj(id); else audio.paused ? audio.play().catch(() => {}) : audio.pause(); } else graj(id); }
['play', 'pause', 'ended'].forEach(z => audio.addEventListener(z, odswiez));
['canplay', 'playing', 'error', 'pause'].forEach(z => audio.addEventListener(z, () => pobieraj()));
audio.addEventListener('timeupdate', () => {
  const max = poFragmencie ? FRAGMENT : (audio.duration || 30) - naStart, minelo = Math.max(0, audio.currentTime - naStart);
  const p = document.querySelector('.gra-teraz .pasek'); if (p) p.style.width = Math.min(100, minelo / max * 100) + '%';
  if (poFragmencie && minelo >= FRAGMENT) { const f = poFragmencie; poFragmencie = null; f(); }
});
audio.addEventListener('error', nieGra);
// Safari potrafi zgubić pozycję ustawioną przed wczytaniem
audio.addEventListener('loadedmetadata', () => { if (audio.currentTime < naStart - 0.5) audio.currentTime = naStart; });
const suw = document.getElementById('glosnosc'), bw = document.getElementById('wycisz');
function glos() { audio.volume = stan.glos / 100; audio.muted = wycisz; suw.value = stan.glos; bw.setAttribute('aria-pressed', wycisz); bw.textContent = wycisz ? 'Włącz dźwięk' : 'Wycisz'; }
suw.addEventListener('input', () => { stan.glos = +suw.value; wycisz = false; glos(); zapisz(); });
bw.addEventListener('click', () => { wycisz = !wycisz; glos(); }); glos();

// Po wyborze zwycięzca gra od razu, a klik lub strzałka pomija czekanie.
function zagrajWybrana(id) {
  poFragmencie = null;
  if (String(grana) === String(id) && audio.src) { if (audio.paused) audio.play().catch(() => {}); } else graj(id);
}
function poWyborze(plansza, ms, dalej) {
  const ja = licznik, idz = () => { if (ja === licznik) { clearTimeout(t); dalej(); } }, t = setTimeout(idz, ms);
  setTimeout(() => { if (ja !== licznik) return; plansza.addEventListener('click', e => { if (!e.target.closest('.pill')) { e.stopPropagation(); idz(); } }, true); klawisz = e => { if (e.key === 'ArrowRight') idz(); }; }, 150);
}

/* ---------- wspólne ---------- */
let klawisz = null, licznik = 0; // licznik unieważnia stare timery po zmianie ekranu
function ekran(...x) { licznik++; stop(); document.body.classList.toggle('w-grze', !!x[0].classList.contains('gra')); klawisz = null; app.replaceChildren(...x); scrollTo(0, 0); }
function karta(p, { ratuj, klik, etykieta = 'Ratuj', rok } = {}) {
  const o = btn('', e => { e.stopPropagation(); klik ? klik() : przelacz(p.id); }, 'okl', { 'aria-label': `Odtwórz: ${p.t} – ${p.a}` });
  const svgNS = 'http://www.w3.org/2000/svg', s = document.createElementNS(svgNS, 'svg'), d = document.createElementNS(svgNS, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); d.setAttribute('d', IK.play); s.append(d);
  o.append(el('img', { src: okladkaUrl(p), alt: '', loading: 'eager' }), el('span', { class: 'ik' }, s), el('span', { class: 'pasek' }));
  return el('article', { class: 'karta jest', 'data-id': p.id }, o, el('div', { class: 'opis' },
    el('div', { class: 'tyt', title: p.t }, p.t), el('div', { class: 'wyk', title: p.a }, p.a + (rok ? ` · ${rok}` : '')),
    ratuj && btn(etykieta, e => { e.stopPropagation(); ratuj(); }, 'ratuj', { 'aria-label': `${etykieta}: ${p.t} – ${p.a}` })));
}
const gora = (tytul, lewo) => el('header', { class: 'gora' }, lewo || el('span'), el('h2', {}, tytul), btn('Menu', menu, 'pill'));
const ileTypow = () => Object.keys(stan.typy).length;

/* ---------- menu ---------- */
function menu() {
  const n = ileTypow(), pelne = n === LATA.length;
  ekran(el('main', { class: 'menu' },
    el('h1', {}, 'Uratuj jeden kawałek'),
    el('p', {}, `Polska muzyka od ${LATA[0]} do ${LATA.at(-1)}. Dziesięć piosenek na rok, zostaje tylko jedna.`),
    stan.zaczete && !pelne ? btn(`Graj dalej: ${stan.rok}`, () => start(stan.rok), 'btn glowny') : null,
    btn('Nowa gra', nowa, stan.zaczete && !pelne ? 'btn' : 'btn glowny'),
    btn(stan.turniej ? `Dokończ pojedynek (starcie ${stan.turniej.nr})` : 'Pojedynek', pojedynekStart, 'btn', { disabled: n < 2, title: n < 2 ? 'Najpierw uratuj co najmniej dwa kawałki' : null }),
    btn('Skocz do roku', wyborRoku),
    btn(`Twoje typy (${n}/${LATA.length})`, typy, 'btn', { disabled: !n }),
    el('div', { class: 'stopka' }, 'Fragmenty i okładki pochodzą z Apple Music i Deezera. Pomysł na grę: ', el('a', { href: 'https://saveonegame.com/music', target: '_blank', rel: 'noopener' }, 'saveonegame.com'), '.')));
}
function nowa() {
  if (ileTypow() && !confirm('Zacząć od nowa? Twoje dotychczasowe typy znikną.')) return;
  stan.typy = {}; delete stan.turniej; stan.rok = LATA[0]; stan.zaczete = true; zapisz(); start(stan.rok);
}
function start(rok) {
  if (stan.instrukcja) return runda(rok);
  ekran(el('main', { class: 'menu' }, el('section', { class: 'pomoc' }, el('h2', {}, 'Jak grać?'),
    el('p', {}, 'Kawałki odsłaniają się po kolei. Kliknij okładkę, żeby zatrzymać, albo tło, żeby przejść dalej.'),
    el('p', {}, 'Przytrzymaj, żeby odsłonić resztę po cichu.'),
    el('p', {}, 'Potem klikaj okładki i słuchaj, ile chcesz. ', el('b', {}, 'Ratuj'), ' zostawia jeden kawałek z roku. Spacja to pauza.'),
    btn('Gramy', () => { stan.instrukcja = true; zapisz(); runda(rok); }, 'btn glowny maly'))));
}

/* ---------- runda ---------- */
function runda(rok) {
  stan.rok = rok; stan.zaczete = true; zapisz();
  const lista = PIOSENKI[rok], i = LATA.indexOf(rok); let odsl = 0, wybrano = false, trzyma = null, bylPrzytrzymany = false;
  const siatka = el('div', { class: 'siatka' }), licz = el('span');
  const karty = lista.map(p => {
    const k = karta(p, { klik: () => { if (wybrano) return; if (gotowe || String(grana) === String(p.id)) przelacz(p.id); else graj(p.id, () => { if (ja === licznik) dalej(); }); }, ratuj: () => wybierz(p, k) });
    k.classList.remove('jest'); k.querySelector('.ratuj').disabled = true; siatka.append(k); return k;
  });
  let gotowe = false;
  const szybki = btn('Tryb szybki', e => { e.stopPropagation(); stan.szybki = !stan.szybki; zapisz(); szybki.setAttribute('aria-checked', stan.szybki); if (stan.szybki && !gotowe) wszystkie(); }, 'pill', { role: 'switch', 'aria-checked': String(stan.szybki) });
  const plansza = el('main', { class: 'gra' }, gora(String(rok), szybki), siatka,
    el('footer', { class: 'dol' }, btn('← Poprzedni rok', e => { e.stopPropagation(); runda(LATA[i - 1]); }, 'pill', { disabled: i === 0 }), licz));
  ekran(plansza); const ja = licznik;

  function pokaz(cicho) {
    const k = karty[odsl], p = lista[odsl]; k.classList.add('jest'); odsl++;
    licz.textContent = `${odsl} z ${lista.length}`;
    k.querySelector('.ratuj').disabled = false;
    if (!cicho) { k.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); graj(p.id, () => { if (ja === licznik) dalej(); }); przygotuj(); }
  }
  const nastepne = PIOSENKI[LATA[i + 1]] || [];
  function przygotuj() { zaplanuj([...(gotowe ? lista : lista.slice(odsl, odsl + 3)), ...(odsl >= lista.length - 3 || gotowe ? nastepne.slice(0, 2) : [])].map(p => p.id)); if (odsl === 3 || gotowe) okladkiWczesniej(nastepne); }
  function dalej() { if (gotowe || wybrano) return; if (odsl < lista.length) pokaz(false); else koniec(); }
  function koniec() { gotowe = true; stop(); licz.textContent = 'Który ratujesz?'; przygotuj(); }
  function wszystkie() { poFragmencie = null; while (odsl < lista.length) pokaz(true); koniec(); }
  function wybierz(p, k) {
    if (wybrano) return; wybrano = true; stan.typy[rok] = p.id; delete stan.turniej; const nast = LATA[i + 1]; if (nast) stan.rok = nast; zapisz();
    k.classList.add('wybrana'); siatka.classList.add('koniec-roku'); karty.forEach(x => x.querySelector('.ratuj').disabled = true); k.querySelector('.ratuj').textContent = 'Uratowany';
    zagrajWybrana(p.id); licz.textContent = 'Kliknij, żeby iść dalej';
    zaplanuj(nastepne.slice(0, 3).map(x => x.id)); okladkiWczesniej(nastepne);
    poWyborze(plansza, stan.szybki ? 1000 : 2500, () => nast ? runda(nast) : final());
  }
  plansza.addEventListener('pointerdown', e => { bylPrzytrzymany = false; if (gotowe || wybrano || e.target.closest('.pill')) return; trzyma = setTimeout(() => { bylPrzytrzymany = true; if (ja === licznik) wszystkie(); }, 550); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(z => plansza.addEventListener(z, () => clearTimeout(trzyma)));
  plansza.addEventListener('click', e => { if (bylPrzytrzymany) { e.stopPropagation(); e.preventDefault(); bylPrzytrzymany = false; } }, true);
  plansza.addEventListener('contextmenu', e => { if (bylPrzytrzymany) e.preventDefault(); });
  plansza.addEventListener('click', e => { if (!e.target.closest('button')) dalej(); });
  klawisz = e => { if (e.key === 'ArrowRight') dalej(); };
  if (stan.szybki) wszystkie(); else pokaz(false);
}

/* ---------- lata i typy ---------- */
function wyborRoku() {
  const s = el('main', { class: 'strona' }, gora('Skocz do roku'));
  let dek, box; for (const r of LATA) {
    const d = Math.floor(r / 10) * 10; if (d !== dek) { dek = d; box = el('div', { class: 'lata' }); s.append(el('div', { class: 'dek' }, `Lata ${d}.`), box); }
    const p = PO_ID[stan.typy[r]]; box.append(btn(String(r), () => start(r), p ? 'ma' : '', { title: p ? `Uratowane: ${p.t} – ${p.a}` : null }));
  } ekran(s);
}
function listaTypow() {
  return el('ul', { class: 'typy' }, ...LATA.filter(r => stan.typy[r]).map(r => {
    const p = PO_ID[stan.typy[r]], o = karta(p).querySelector('.okl');
    return el('li', { 'data-id': p.id }, el('span', { class: 'rok' }, String(r)), o, el('div', {}, el('div', { class: 'tyt' }, p.t), el('div', { class: 'wyk' }, p.a), el('a', { class: 'stopka', href: p.l, target: '_blank', rel: 'noopener' }, p.u ? 'Cały utwór w Apple Music' : 'Cały utwór w Deezerze')));
  }));
}
async function kopiuj() {
  const t = 'Moje polskie kawałki 1970–2026\n' + LATA.filter(r => stan.typy[r]).map(r => { const p = PO_ID[stan.typy[r]]; return `${r}: ${p.a} – ${p.t}`; }).join('\n');
  try { await navigator.clipboard.writeText(t); info('Lista skopiowana'); }
  catch { const x = el('textarea'); x.value = t; document.body.append(x); x.select(); const ok = document.execCommand('copy'); x.remove(); info(ok ? 'Lista skopiowana' : 'Przeglądarka zablokowała kopiowanie'); }
}
function typy() {
  ekran(el('main', { class: 'strona' }, gora('Twoje typy'), el('div', { class: 'akcje' }, btn('Kopiuj listę', kopiuj, 'btn maly'), btn('Pojedynek', pojedynekStart, 'btn maly', { disabled: ileTypow() < 2 })), listaTypow()));
}
function final() {
  const brak = LATA.find(r => !stan.typy[r]);
  ekran(el('main', { class: 'menu' }, el('h1', {}, 'Mamy to!'),
    el('p', {}, `Uratowane kawałki: ${ileTypow()} z ${LATA.length}. Teraz niech zostanie tylko jeden.`),
    btn('Pojedynek', pojedynekStart, 'btn glowny', { disabled: ileTypow() < 2 }), btn('Twoje typy', typy),
    brak ? btn(`Uzupełnij rok ${brak}`, () => runda(brak)) : null, btn('Menu', menu)));
}

/* ---------- pojedynek ---------- */
function pojedynekStart() {
  const z = stan.turniej;
  if (!z || ![...z.pula, ...z.nast].every(id => PO_ID[id])) {
    const pula = Object.values(stan.typy);
    for (let i = pula.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pula[i], pula[j]] = [pula[j], pula[i]]; }
    stan.turniej = { pula, nast: [], nr: 1, razem: pula.length - 1 }; zapisz();
  }
  para();
}
function para() {
  const T = stan.turniej;
  if (T.pula.length === 1) T.nast.push(T.pula.pop());
  if (!T.pula.length) { if (T.nast.length === 1) return mistrz(PO_ID[T.nast[0]]); T.pula = T.nast; T.nast = []; return para(); }
  const [a, b] = T.pula.slice(0, 2).map(id => PO_ID[id]); let klik = false;
  const wez = (p, k) => {
    if (klik) return; klik = true;
    T.pula.splice(0, 2); T.nast.push(p.id); T.nr++; zapisz();
    k().classList.add('wybrana'); box.classList.add('koniec-roku'); zagrajWybrana(p.id); poWyborze(plansza, 1500, para);
  };
  const ka = karta(a, { ratuj: () => wez(a, () => ka), rok: a.rok }), kb = karta(b, { ratuj: () => wez(b, () => kb), rok: b.rok });
  const box = el('div', { class: 'duel' }, ka, el('div', { class: 'vs' }, 'VS'), kb);
  const plansza = el('main', { class: 'gra' }, gora('Pojedynek'), box, el('footer', { class: 'dol' }, el('b', { style: 'font-weight:400' }, `Starcie ${T.nr} z ${T.razem}`)));
  ekran(plansza); graj(a.id);
  const dalsze = [...T.pula.slice(2), ...T.nast].slice(0, 4); zaplanuj([b.id, ...dalsze]); okladkiWczesniej(dalsze.map(id => PO_ID[id]));
  klawisz = e => { if (e.key === 'ArrowLeft') graj(a.id); if (e.key === 'ArrowRight') graj(b.id); };
}
function mistrz(p) {
  delete stan.turniej; zapisz();
  const k = karta(p, { rok: p.rok }); k.classList.add('mistrz', 'wybrana');
  ekran(el('main', { class: 'menu' }, el('h1', {}, 'Ostatni na placu boju'), k, btn('Jeszcze raz', pojedynekStart), btn('Menu', menu, 'btn')));
  graj(p.id);
}

addEventListener('keydown', e => {
  if (e.target.matches('input')) return;
  if (e.code === 'Space' && grana && !e.target.closest('.ratuj,.pill,.btn')) { e.preventDefault(); audio.paused ? audio.play().catch(() => {}) : audio.pause(); }
  else klawisz?.(e);
});
menu();
