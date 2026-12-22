# Uratuj jeden kawałek

Polska wersja gry „save one”: 57 lat (1970–2026), po 10 polskich piosenek, ratujesz jedną.

- Strona: `docs/` (statyczna; na GitHub Pages wybierz gałąź + folder `/docs`). Lokalnie można też otworzyć `docs/index.html`.
- Serwer lokalny: `node serwer.mjs` → http://localhost:5170
- Zmiana piosenek: `tools/lista.txt` i `tools/poprawki.json`, potem `node tools/pobierz.mjs`, `node tools/deezer.mjs`, `node tools/zbuduj.mjs`, `node tools/sprawdz.mjs`.

Muzyka nie leży w repo. Odtwarzane są 30-sekundowe zapowiedzi z Apple Music i Deezera.
