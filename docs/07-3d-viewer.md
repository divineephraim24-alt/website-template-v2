# 3D product viewer

Some clients sell or use a product that's worth turning round in 3D (a bottle, a shoe, a piece
of jewellery, a tool). The toolkit can show one on an **optional extra page**, never on the home
page. It uses Three.js 0.187.0 (MIT licence), stored inside the toolkit, so a site never loads
anything from another server.

## Only on request
Add a 3D viewer **only when the toolkit owner explicitly asks for 3D** for a site. Claude never adds,
suggests or offers it otherwise.

## How it behaves
- The page shows an ordinary **photo** with a **View in 3D** button. Nothing 3D downloads yet,
  so the page is as fast as any other.
- Tapping the button downloads the viewer (about 160 KB compressed) and the model. The visitor
  drags to turn it and pinches or scrolls to zoom.
- There is no constant animation: it only redraws when the visitor moves it (easy on batteries).
- Phones that can't show 3D, and the one-file preview sent to clients, simply keep the photo,
  with a short plain message.

## Adding one
1. Get the client's own 3D model as a **.glb** file (under 5 MB if possible, 15 MB at most).
   It must be theirs, or licensed to them, like any photo. Put it in `client/media/models/`.
2. Add a photo of the same product under `photos` in `content.js` (shown until the 3D loads).
3. Add an extra page with a `model3d` block:

```js
extraPages: [{ on: true, slug: 'our-products', navLabel: 'Products', title: 'Our products', intro: '', description: '', photo: '',
  blocks: [
    { type: 'model3d', heading: 'Name of the product', model: 'models/product.glb', poster: 'productPhoto', label: 'Name of the product in 3D' },
    { type: 'text', heading: 'About it', text: 'Only facts the client gave you.' },
  ] }],
```

The build checks the file is a .glb in `client/media/models`, warns over 5 MB, refuses over
15 MB, and refuses a block without a poster photo. Only sites that use it get the viewer files.

## Rules
- **Extra pages only.** The home page stays fast and plain.
- **No other 3D effects** (particles, shaders, 3D backgrounds, spinning heroes) on client sites,
  even though the Three.js skill can make them. They slow phones down.
- Facts about the product only from the client, as always.
- Test on a real phone before launch: tap View in 3D, turn it, zoom it.

## For the toolkit owner
- The viewer's source is `engine/3d/viewer-source.js`. After changing it, or to move to a newer
  Three.js (pick a release at least two weeks old), run `node tools/build_3d_viewer.js`, which
  rebuilds `engine/assets/viewer3d.js` with pinned versions, then test on a phone and a desktop.
- The Three.js skill (`.claude/skills/threejs`) helps with that work. Its own advice to load
  Three.js from a CDN doesn't apply here: the toolkit stores its own copy.
