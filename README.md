# bair

A 3D studio for flats, for property developers and their buyers: walk through a flat, refurnish it, repaint it, compare layouts and share the result. A static site with no build step; it also runs from disk.

`index.html` is the front page, with a card for every flat. `buyant-od-a.html` opens Buyant-Od flat type A (57.38 m², Mongolian and English) and `buyant-od-c.html` unit C (40.52 m², Mongolian and English). Add `?lang=mn` or `?lang=en`, `?look=minimalist` or another look's key to open that look, and `?room=kitchen` to start in that room. Links from before the front page (`index.html?flat=a`) still open their flat. A first visit is in Mongolian in Mongolia or in a browser set to Mongolian, and in English anywhere else.

## What it does

- **Views**: first person, third person, a floor plan flat or in 3D, and a guided tour with music. Click the view and move the mouse to look round (Esc frees it), or drag with a finger. Tap the floor to walk; doors, taps, lights, screens, curtains and seats work.
- **Redesign**: add, move, turn, resize, repaint, swap or remove furniture and art, hang your own pictures, restyle one room, or change the palette and the wall paint. Undo, redo, saved versions and a side-by-side comparison.
- **Measure**: click two points, inside or on the plan, for the distance between them. Points hold on to edges and corners. Sizes come from the developer's drawing, so they are estimates.
- **Share**: a link that carries the design in its address, a layout file, a photo, a 3D model (glTF), or the whole tour as one HTML file for a buyer. Nothing is uploaded: designs and pictures stay in the visitor's browser. A link shared on Facebook or Messenger shows the flat's picture, size and a line about it.
- **Front page**: a photo of every room and the furnished plan of each flat, all plans to one scale. Press a room to see it, and start the tour there.

## Files

| File | What it holds |
| --- | --- |
| `index.html`, `home.js`, `home.css` | The front page |
| `studio.html` | The page of the tour and the studio, the same for every flat |
| `buyant-od-a.html`, `buyant-od-c.html` | A flat's own address: the words and picture of a shared link. Visitors go straight on to `studio.html` |
| `flats/<flat>.js` | One flat: walls, windows, fixtures, rooms, tour, words |
| `flats/<flat>-looks.js` | Its layouts: which pieces stand where, and the palette of each |
| `flats/thumbs/` | Small pictures of the layouts, for the buttons |
| `flats/photos/`, `flats/photos.js` | The pictures on the front page and in shared links, and the script that takes them; `share.jpg`, with both flats, is put together by hand |
| `pieces/` | The furniture and art, made in code. `kit.js` has the materials and shapes, the other files the pieces |
| `palettes.js` | Colour palettes, wall paints and piece colours |
| `viewer.js` | The engine: drawing, walking, views, tour, sound |
| `design.js` | What stands in the flat: changing it, undoing, saving, sharing |
| `studio.js`, `studio.css` | Every button, card and drawer |
| `measure.js` | The tape measure |
| `daylight.js` | Light that comes in at the windows and bounces round the rooms |
| `photo.js` | Soft shading, glow, colour grade, and a sharper picture once the view stops |
| `outlook.js`, `person.js`, `lofi.js` | The view from the windows, the figure in third person, the tour's music |
| `i18n.js` | The shared words in other languages; each flat keeps its own under `i18n` in its file |

There are no model, texture or audio files: everything in the 3D view is made in code when the page opens. three.js r128 comes from a CDN. `prepare()` in `viewer.js` has the graphics card make its programs side by side while the flat is built; it relies on the insides of r128, so check it before moving to another version.

## Adding to it

**A piece**: in a file under `pieces/`, call `piece('key',{name,cat,w,d,h,build(k,g){…}})` with sizes in metres. It faces +z, stands on y=0 and is centred; `cat` is a key of `PIECE_CATS`. `solid`, `seat`, `screen`, `light` and `on` are described at the top of `pieces/kit.js`.

**A look**: add `{key,name,palette,paint,items}` to the flat's looks file. Each item is `[type,x,z,ry,{s,color,y,opt}]`: the middle of the piece in metres, its turn in degrees (0 faces south, 90 east), and anything special about it.

**A flat**: copy a file in `flats/`, give it its own key in `window.FLATS`, `places` (its rooms), `bounds`, a `card` and a tour, add its looks file, and list both in `studio.html` and the flat's own file in `index.html`. Copy `buyant-od-a.html` for its address, change the flat's key, words and picture in it, and name it in the flat's `page`. Then take its pictures as described in `flats/photos.js`. Furniture that belongs to the flat itself can stay in its file and be made movable with `native()`, as in unit C.

**Another address**: previews need whole addresses, so if the site moves, change `https://0x2b375.github.io/bair/` in `index.html`, `studio.html` and the flats' own pages.

The tour's beat is described in `lofi.js`; its level is `MUSIC` in `viewer.js`. Phones and slow devices get a lighter picture by themselves (see `adapt()` in `viewer.js`).
