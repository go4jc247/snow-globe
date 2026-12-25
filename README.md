# Snow globe

A gift box that opens to a 3D snow globe with a gingerbread house inside. Shake it, dim the lights, fly around the scene, or wind the gold key to hear the Dance of the Sugar Plum Fairy as a music box. It installs like an app and works without internet.

## Put it online with GitHub Pages

1. Open **Settings**, then **Pages**.
2. Under **Source**, choose **Deploy from a branch**.
3. Choose the branch **main** and the folder **/docs**, then save.

The address appears on the same page after a minute or two.

## Install it

- **iPhone or iPad:** open the address in Safari, tap **Share**, then **Add to Home Screen**.
- **Android or computer:** open the address in Chrome and tap **Install app**.

## Change it

- `app.config.json` holds the name and the icon (`globe`, `house` or `gift`).
- `src/` holds the page, the 3D scene code, the music notes and the offline worker.
- `docs/` is the finished app. Don't edit it by hand, except for the scene files (`scene.*`, `picture*.jpg`), which are the 3D model itself.

After a change, run `npm install` once and then `npm run build`, and push to `main`. Installed copies find the new version and reload by themselves.

## Credits

Music: Tchaikovsky, from the public domain score in the [MuseTrainer library](https://github.com/musetrainer/library). The sound is generated in the browser. The 3D scene is drawn with [three.js](https://threejs.org) (MIT). The lettering uses the Cinzel, Cormorant Garamond and Great Vibes fonts (SIL Open Font License).
