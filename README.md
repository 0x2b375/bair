# bair

A 3D studio for flats, for property developers and their buyers: walk through a flat, refurnish it, repaint it, compare layouts and share the result. A static site with no build step; it also runs from disk.

`index.html?flat=a` opens Buyant-Od flat type A (57.38 m², Mongolian and English) and `?flat=c` unit C (40.52 m², English). Add `&lang=mn` or `&lang=en`, and `&look=minimalist` or another look's key to open that look.

## What it does

- **Views**: first person, third person, a floor plan flat or in 3D, and a guided tour with music. Tap the floor to walk; doors, taps, lights, screens, curtains and seats work.
- **Redesign**: add, move, turn, resize, repaint, swap or remove furniture and art, hang your own pictures, restyle one room, or change the palette and the wall paint. Undo, redo, saved versions and a side-by-side comparison.
- **Share**: a link that carries the design in its address, a layout file, a photo, a 3D model (glTF), or the whole tour as one HTML file for a buyer. Nothing is uploaded: designs and pictures stay in the visitor's browser.

## Files

| File | What it holds |
| --- | --- |
| `flats/<flat>.js` | One flat: walls, windows, fixtures, rooms, tour, words |
| `flats/<flat>-looks.js` | Its layouts: which pieces stand where, and the palette of each |
| `flats/thumbs/` | Small pictures of the layouts, for the buttons |
| `pieces/` | The furniture and art, made in code. `kit.js` has the materials and shapes, the other files the pieces |
| `palettes.js` | Colour palettes, wall paints and piece colours |
| `viewer.js` | The engine: drawing, walking, views, tour, sound |
| `design.js` | What stands in the flat: changing it, undoing, saving, sharing |
| `studio.js`, `studio.css` | Every button, card and drawer |
| `daylight.js` | Light that comes in at the windows and bounces round the rooms |
| `photo.js` | Soft shading, glow, colour grade, and a sharper picture once the view stops |
| `outlook.js`, `person.js`, `lofi.js` | The view from the windows, the figure in third person, the tour's music |
| `i18n.js` | The shared words in other languages; each flat keeps its own under `i18n` in its file |

There are no model, texture or audio files: all of it is made in code when the page opens. three.js r128 comes from a CDN.

## Adding to it

**A piece**: in a file under `pieces/`, call `piece('key',{name,cat,w,d,h,build(k,g){…}})` with sizes in metres. It faces +z, stands on y=0 and is centred; `cat` is a key of `PIECE_CATS`. `solid`, `seat`, `screen`, `light` and `on` are described at the top of `pieces/kit.js`.

**A look**: add `{key,name,palette,paint,items}` to the flat's looks file. Each item is `[type,x,z,ry,{s,color,y,opt}]`: the middle of the piece in metres, its turn in degrees (0 faces south, 90 east), and anything special about it.

**A flat**: copy a file in `flats/`, give it `places` (its rooms), `bounds` and a tour, add its looks file, and list both in `index.html`. Furniture that belongs to the flat itself can stay in its file and be made movable with `native()`, as in unit C.

The tour's beat is described in `lofi.js`; its level is `MUSIC` in `viewer.js`. Phones and slow devices get a lighter picture by themselves (see `adapt()` in `viewer.js`).
