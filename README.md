# Little mysteries

A small website made from pages of a drawn journal. Each page opens into a mystery, in English and Korean.

| Path | What it is |
|---|---|
| `/` | The front page. A note appears once all three are solved |
| `/kite/` | The thumb-sized kite |
| `/acorn/` | The acorn house |
| `/ring/` | The grass ring |

Add `?lang=en` or `?lang=ko` to any address to choose the language.

It is plain HTML with no build step. On Netlify, leave the build command empty and publish the root folder.

- `shared.css` and `shared.js`: layout, language, sounds and music used by every page
- `images/`: the journal pages and scenes the site shows
- `art/`: the drawings' source, used to make `images/`
- `music/`: public domain recordings, see `music/CREDITS.md`
