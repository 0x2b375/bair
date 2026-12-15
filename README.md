# bair

3D walk-throughs of flats, for property developers and their buyers. A static site with no build step.

- `index.html` is the 3D viewer. `?flat=a` opens Buyant-Od flat type A (57.38 m², Mongolian and English) and `?flat=c` unit C (40.52 m², English). Add `&lang=mn` or `&lang=en`.

The viewer's shared words are translated in `i18n.js`; each flat keeps its own words, tour and panel under `i18n` in its file. A flat without a translation stays in English.

The tour's music is a lofi beat made in code, in `lofi.js`: an electric piano, bass, swung drums, vinyl crackle and tape wobble, with no audio files. Its tempo, chords, drum pattern and mix are constants at the top and in `Lofi()`; its level under the tour is `MUSIC` in `viewer.js`.

"Realistic lighting" adds a photo look from `photo.js` on WebGL 2: soft shading where surfaces meet, a glow round bright windows and lamps when inside, a gentle colour grade, and a sharper picture once the view stops. Phones get a lighter version, and slow devices step it down by themselves (see `adapt()` in `viewer.js`).
