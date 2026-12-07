# zeysezhal

A dress-up game with fashion dolls, made for phones and played in the browser.

The main game (`index.html`) uses hand-drawn art from the DOLL packs by **Maelle Marylloup** ([maellemarylloup.itch.io](https://maellemarylloup.itch.io/)): the base doll, the feminine casual outfits, the fantasy outfits and the face elements. The mermaid tails, backdrops and the alternative "game face" are drawn by this project. From the *hale1* picture sheets come 32 ruffled skirts, 32 shorts and 16 long skirts (ids `h1`–`h80` under Bottoms), 47 tops (ids `h1`–`h47` under Tops) and 16 bags (the Bags tab), each cut out and fitted to the doll: the tops are warped in three parts (body and both arms) so the sleeves follow her arms down to the wrist, and the long skirts are widened row by row to cover her legs. With the wide skirts and shorts and with a bag, her forearms and hands are drawn again on top so she holds the bag and the clothes do not hide her hands. One hale1 top (a white satin wrap) is left out because its fabric is the same colour as the drawn skin, and the hale1 shoes are left out because they are drawn from the side. The original version with code-drawn dolls is still playable at `classic.html`.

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

Dolls and looks save themselves in the browser after every change; the **Save** button (left of the doll) shows a green tick each time. Tapping it opens *Save & load*:

- **Save to a file:** one button. On phones it opens the share sheet (Files, Google Drive, a message to yourself); on computers it downloads a small `.txt` file.
- **Open a file:** pick a file, drop it on the game, or paste a code anywhere. The dolls are shown first, then **added** to the ones already there (exact copies are skipped; past 30 dolls, the rest go to Saved looks). *Replace my dolls* is there too. Every open can be undone.
- **Go back in time:** the last 15 versions, with the dolls' faces, plus one before every update, open, restore or removal.
- **Use a code instead:** the same as a file, as text to send in a message.
- **Classic dolls:** dolls from the classic version are offered once on first opening, and can be brought back any time from *Save & load*.
- **Saved looks:** tap a look to wear it, or **+** to make a new doll from it.
- **Two copies:** the save is written to localStorage and IndexedDB; the newer copy is used when the game opens.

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
| `assets/` | the hand-drawn pictures (resized from the DOLL packs, plus the hale1 tops, skirts, shorts and bags) and their lists; `assets/arms/` holds the forearms and hands for each skin tone |
