# zeysezhal

A dress-up game with fashion dolls, made for phones and played in the browser.

Pick a doll, then dress her from a big wardrobe: tops, bottoms, dresses, jackets, shoes, socks and tights, hats, glasses, jewellery, bags, wings and pets. Every item comes in 32 colours and 18 prints. You can also change hairstyles, hair colour, skin tone, eyes, expression and makeup, and choose a backdrop.

- **Surprise** picks a random outfit.
- **Looks** saves outfits so any doll can wear them again.
- **Photo** makes a picture of your doll.
- **Show** hides the wardrobe for a runway moment.
- Undo and redo work for every change. Dolls and looks are saved in the browser.

## Play

Open `index.html` in a browser, or serve the folder with any static web server:

```
python -m http.server 8000
```

then visit http://localhost:8000. On a phone, use the browser's "Add to Home Screen" to keep it like an app.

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
| `js/app.js` | game state and the wardrobe screen |
