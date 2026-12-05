# zeysezhal

A dress-up game with fashion dolls, made for phones and played in the browser.

The main game (`index.html`) uses hand-drawn art from the DOLL packs by **Maelle Marylloup** ([maellemarylloup.itch.io](https://maellemarylloup.itch.io/)): the base doll, the feminine casual outfits, the fantasy outfits and the face elements. The mermaid tails, backdrops and the alternative "game face" are drawn by this project. The original version with code-drawn dolls is still playable at `classic.html`.

Pick a doll, then dress her from a big wardrobe: tops, bottoms, dresses, jackets, shoes, socks and tights, hats, glasses, jewellery, bags, wings and pets. Every item comes in 32 colours and 18 prints. You can also change hairstyles, hair colour, skin tone, eyes, expression and makeup, and choose a backdrop.

- **Surprise** picks a random outfit.
- **Looks** saves outfits so any doll can wear them again.
- **Photo** makes a picture of your doll.
- **Show** hides the wardrobe for a runway moment.
- Undo and redo work for every change. Dolls and looks are saved in the browser.
- Up to 30 dolls, each with her own outfit.
- **English and Turkish (Türkçe).** Phones set to Turkish start in Turkish. Switch with the globe button at the top or in the *Doll* tab; the choice is remembered.

## Play

Open `index.html` in a browser, or serve the folder with any static web server:

```
python -m http.server 8000
```

then visit http://localhost:8000. On a phone, use the browser's "Add to Home Screen" to keep it like an app.

## Saving

Dolls and looks save themselves in the browser after every change.

- **Two copies:** the save is written to localStorage and IndexedDB; the newer copy is used when the game opens.
- **Automatic backups:** the last 15 versions are kept, plus one before every update, restore or removal. Restore any of them from *Doll > Save & backups*.
- **Backup code or file:** *Save & backups* can copy a backup code or download a backup file, and restore from either. Use it to keep dolls safe for good, or to move them to another phone, browser or the claude.ai link.
- **Classic dolls:** dolls from the classic version are offered once on first opening, and can be brought back any time from *Save & backups*.

Rules for future changes (in `js/hand.js`):

- Item ids (like `c5` or `f19`) are permanent. If a picture is replaced or renamed, keep its id, or add the old id to `ALIASES`.
- Saved choices are never overwritten when loading. An id that no longer exists stays in the save, and the drawing just skips it or uses a stand-in.
- If the save format changes, raise `SAVE_VERSION` and add an upgrade step in `migrate`; never change `SAVE_KEY`.

## How it is built

Plain HTML, CSS and JavaScript with no build step. Everything is drawn as SVG in code.

| File | What it holds |
| --- | --- |
| `js/util.js` | colour helpers, smooth paths, palettes and prints |
| `js/body.js` | the doll's body, head and face |
| `js/hair.js` | hairstyles |
| `js/clothes.js` | garment shapes, tops, bottoms, dresses and jackets |
| `js/accessories.js` | shoes, legwear, hats, glasses, jewellery, bags and extras |
| `js/scenes.js` | backdrops |
| `js/render.js` | puts a doll and her outfit together |
| `js/app.js` | game state and the wardrobe screen (classic) |
| `js/hand.js` | the hand-drawn main game: layers, wardrobe, mermaid tails, saved looks, photos |
| `js/i18n.js` | Turkish text for the main game, keyed by the English wording (add an entry here when adding an item) |
| `assets/` | the hand-drawn pictures (resized from the DOLL packs) and their lists |
