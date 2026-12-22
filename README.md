# Uratuj jeden kawałek

Polska wersja gry „save one”: 57 lat (1970–2026), po 10 polskich piosenek, ratujesz jedną.

- Strona: `docs/` (statyczna; na GitHub Pages wybierz gałąź + folder `/docs`). Lokalnie można też otworzyć `docs/index.html`.
- Serwer lokalny: `node serwer.mjs` → http://localhost:5170
- Zmiana piosenek: `tools/lista.txt` i `tools/poprawki.json`, potem `node tools/pobierz.mjs`, `node tools/deezer.mjs`, `node tools/zbuduj.mjs`, `node tools/sprawdz.mjs`.

Muzyka nie leży w repo. Odtwarzane są 30-sekundowe zapowiedzi z Apple Music i Deezera.

## Od którego momentu gra piosenka

`tools/starty.json` mówi, od której sekundy (`s`) zaczyna się fragment i czy bierzemy go z innego utworu w Deezerze (`d`). Klucz to `id` piosenki z `docs/data.js`. Po ręcznej zmianie uruchom `node tools/zbuduj.mjs`. Nie zmieniaj `id`, bo są zapisane w typach graczy.
