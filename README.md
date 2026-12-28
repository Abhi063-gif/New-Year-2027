# Best Property Agent: New Year 2027

A short New Year wish in three screens: a lit Australian street with rockets, music and a golden 2027; a card that opens; and one short form to make your own. Names, front door, fireworks and email are all it needs; the words, sky and music can be changed too. The result is sent as a link. Finished wishes go to a Google Sheet. There is no server.

## Run it

```
npm install
npm run dev
```

Open http://localhost:5227.

| Command | What it does |
| --- | --- |
| `npm run build` | Creates the finished site in `dist` |
| `npm run preview` | Serves the finished site on this computer |
| `npm test` | Tests the Google script and the wish links |
| `npm run check-sheet -- <url>` | Sends a test row to your live Google Sheet |

## Before you publish

1. Follow [docs/GOOGLE-SHEETS-SETUP.md](docs/GOOGLE-SHEETS-SETUP.md) to connect the sheet and the emailed link.
2. Copy `.env.example` to `.env` and set `VITE_SITE_URL` to the site's public address, with no slash at the end. On Netlify, skip this: `netlify.toml` holds the sheet address and the site's own address is picked up automatically. On another host, add both `.env` values in its settings, because `.env` is not in the repository.
3. Host the `dist` folder anywhere that serves files. `netlify.toml` is ready for Netlify. The site expects to sit at the top of its domain, for example `newyear.example.com.au`, not in a subfolder.

## How a wish travels

Everything a visitor changes (names, words, front door, sky, fireworks, music) is packed into the link after `#w=`. Browsers never send that part to a server, and the sender's email is never in it. The site and the script both check a link before using it.

## Where things are

| What | File |
| --- | --- |
| Page text, appraisal and contact links | `index.html` |
| The original wish, message ideas, colours and music choices | `src/js/config.js` |
| The link format | `src/js/wish.js` |
| The "make your own" form, sharing and download | `src/js/editor.js` |
| Card illustration | `src/js/art.js` |
| Downloadable card | `src/js/card.js` |
| Music files, and the notes they are made from | `public/audio/`, `tools/music.js` |
| Playing the music, and the sound effects | `src/js/sound.js` |
| Field rules | `src/js/validate.js` and `google-apps-script/Code.gs` (keep them the same) |
| Street, rockets and fireworks | `src/js/scene/` |
| Colours and type | `src/css/base.css` |

## Music

The tune is "Auld Lang Syne" (traditional), made for this site from the notes in `tools/music.js`, so there is no recording to license. It plays as an MP3, which works on every phone and computer and is not muted by an iPhone's silent switch. To change it, edit the notes, run `npm run dev`, open http://localhost:5227/tools/render-music.html and put the two downloads in `public/audio`.

Music is on by default. Browsers block sound on a first visit until the visitor taps, clicks or presses a key, so there it starts on that first touch.

## Try the form without Google

`node tools/apps-script-emulator.mjs` runs the real `Code.gs` on this computer with a pretend sheet. Put `VITE_SHEETS_ENDPOINT=http://localhost:5299/exec` in `.env.development.local`, run `npm run dev`, and see the rows at http://localhost:5299/rows. No email is really sent.

## Devices and accessibility

- Phones get fewer particles and a lower resolution. A device that still struggles steps down by itself.
- Without 3D graphics, an illustrated street takes the place of the 3D one.
- With reduced motion switched on, the page shows a still scene.

## Pictures and fonts

The street and card are drawn in code. The brand logos in `assets-source` are the originals. Fonts: Playfair Display, Manrope and Cormorant Garamond, all under the SIL Open Font License and served from this site.
