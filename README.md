# zeysezhal

A dress-up game with hand-drawn fashion dolls, made for phones and played in the browser: **[mozgurokuyucu.github.io/zeysezhal](https://mozgurokuyucu.github.io/zeysezhal/)**

- **Up to 30 dolls**, each with her own outfit, hair and face, in nine skin tones.
- **More than 300 pieces:** tops, bottoms, dresses, jackets, shoes, socks, bags, jewellery, glasses and crowns, wings, tails and ears, plus mermaid tails and tops.
- **Colours:** clothes, shoes, socks, bags, wings, tails and ears come in eight colours, those with hardly any colour of their own in seven. Hair comes in ten, mermaid tails in twelve and with four patterns. Jewellery, headwear and basics keep the colour they are drawn in.
- **Finding a piece:** buttons for each kind (skirts, shorts, long sleeves ...), hearts for favourites, and a drawer that can be pulled up.
- **Surprise** picks a random outfit, **Looks** keeps outfits so any doll can wear them again, **Photo** makes a picture, and **Show** hides the wardrobe for a runway moment. Undo and redo work for every change.
- **14 backdrops** to put her in.
- **English and Turkish (Türkçe).** Phones set to Turkish start in Turkish. Switch with the globe button at the top or in the *Doll* tab; the choice is remembered.

The first version of the game, with dolls drawn in code, is still playable at `classic.html`, in English only. It has its own wardrobe, with pyjamas and pets, in 34 colours and 18 prints.

## Play

Use the address above, or open `index.html` from this folder in a browser. Any static web server works too:

```
python3 -m http.server 8000
```

then visit http://localhost:8000. On a phone, use the browser's "Add to Home Screen" to keep the game like an app.

**On iPhone and iPad** the browser may delete the dolls after seven days without a visit. A game on the Home Screen keeps them. It starts out empty there, so *Save & load* explains how to take the dolls along.

**Without a connection** the game opens from a copy in the browser (`sw.js`). A first visit keeps what it has shown. From the second visit on, and on the Home Screen, the game fetches every picture (about 5 MB), unless the phone is set to save data. Pages and scripts still come from the network whenever it answers, so a new version is there at the next visit; pictures are looked up again once a day.

## Saving

Dolls and looks save themselves in the browser after every change. The **Save** button (left of the doll) shows a green tick each time, or a warning when the browser does not let the game save. Tapping it opens *Save & load*:

- **Save to a file:** one button. On phones it opens the share sheet (Files, Google Drive, a message to yourself); on computers it downloads a small `.txt` file.
- **Open a file:** pick a file, drop it on the game, or paste a code anywhere. The dolls are shown first, then **added** to the ones already there (exact copies are skipped; past 30 dolls, the rest go to Saved looks). *Replace my dolls* is there too. Every open can be undone.
- **Go back in time:** the last 15 versions, with the dolls' faces, plus one before every update, open, restore or removal.
- **Use a code instead:** the same as a file, as text to send in a message.
- **Classic dolls:** dolls from the classic version are offered once on first opening, and can be brought back any time from *Save & load*.
- **Two copies:** the save is written to localStorage and IndexedDB; the newer copy is used when the game opens.
- **Two tabs:** a tab takes over what another one has saved before it changes anything itself. A tab that still runs the game from before an update cannot put its older dolls back; whatever was changed there is added.

Rules for future changes (in `js/hand/dolls.js`):

- Item ids (like `c5` or `f19`) are permanent. If a picture is replaced or renamed, keep its id, or add the old id to `ALIASES`.
- Saved choices are never overwritten when loading. An id that no longer exists stays in the save, and the drawing just skips it or uses a stand-in.
- If the save format changes, raise `SAVE_VERSION` and add an upgrade step to `UPGRADES`; never change `SAVE_KEY`.

## How it is built

Plain HTML, CSS and JavaScript with no build step. The main game stacks pictures of 600 × 900 on top of each other; the classic one, the mermaid tails and the backdrops are drawn as SVG in code.

| File | What it holds |
| --- | --- |
| `index.html`, `hand.css` | the main game's page |
| `js/hand/` | the main game: `dolls` (what a doll is), `save`, `draw` (a look as layers of pictures), `colours`, `mermaid`, `wardrobe`, `dialogs`, `photo`, `lang`, `fromclassic`, `offline`, and `game`, which starts it all |
| `js/i18n.js` | Turkish text for the main game, keyed by the English wording |
| `assets/manifest.js` | the catalogue: every piece, hairstyle and skin; its first lines explain the fields |
| `assets/face.js` | the parts of the face |
| `assets/` | the pictures; `arms/` holds the forearms and hands for each skin tone, drawn again over wide skirts and bags |
| `classic.html`, `js/app.js`, `js/render.js`, `js/hair.js`, `js/clothes.js`, `js/accessories.js` | the classic game |
| `style.css`, `js/util.js`, `js/body.js`, `js/scenes.js` | used by both games: basic styles, helpers, the drawn body and face, backdrops |
| `sw.js` | the copy of the game for playing without a connection |
| `fonts/`, `icons/`, `icon.svg`, `manifest.webmanifest` | fonts, app icons, and the picture chats show next to the link |
| `tools/` | `hale1.py` (with its settings in `hale1.json`) cleans and outlines the hale1 pieces, `skins.py` makes the four deeper skin tones, `icons.js` makes the icons |
| `tests/` | the tests |

**After a change** to a script or a style, raise the number behind it (`?v=10`) in `index.html` and `classic.html`, so that every phone loads the new one. Pictures need no number.

**A new piece** needs a picture of 600 × 900 that fits the doll, a line in `assets/manifest.js` with a new id, and a Turkish name in `js/i18n.js`. The tests notice a missing picture or name.

**Tests** need [Node.js](https://nodejs.org) 22. Once: `npm install` and `npx playwright install chromium`. Then:

```
npm test
```

GitHub also runs them after every push. On `localhost` the game keeps no copy of itself, so a changed picture shows at once; add `?offline` to the address to try it with the copy.

## Drawings and fonts

| What | Where it comes from |
| --- | --- |
| The doll, her face, hair and most of the clothes | the DOLL packs by **Maelle Marylloup** ([maellemarylloup.itch.io](https://maellemarylloup.itch.io/)): the [base doll](https://maellemarylloup.itch.io/doll-dressup-assets), the feminine casual outfits, the [fantasy outfits](https://maellemarylloup.itch.io/outfits-fantasy-250-items) and the [face elements](https://maellemarylloup.itch.io/face-elements-doll-assets) |
| Bottoms `h1`–`h80`, tops `h1`–`h47` and all bags | the *hale1* picture sheets, cut out and fitted to the doll. **Not written down yet:** who drew them, where they were published and what may be done with them |
| The skin tones Wheat, Bronze, Deep brown and Ebony | made from the base doll by `tools/skins.py` |
| Mermaid tails and tops, backdrops, the "game face", the classic game, the icon | drawn by this project |
| Nunito and Shrikhand | the [SIL Open Font License](https://openfontlicense.org); the licence texts are in `fonts/` |

According to search results (December 2026), the pages of the base doll, the fantasy outfits and the face elements allow personal and commercial use, but not selling the drawings on their own. Still to be checked on the pages themselves, and for the casual outfits, whose terms did not turn up.

There is no licence for the code yet.
