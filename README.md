# Found in Translation

A language card game for two people sharing one phone. Draw a challenge, answer in the language you’re learning and let your partner score it.

[Play on GitHub Pages](https://matteozanoni97.github.io/found-in-translation/)

Open the game online once. Install it through the browser menu, or via Safari’s Share → Add to Home Screen on iPhone. The installed game works offline. The current game is saved on the device.

## Develop

```sh
python -m http.server 8000 --bind 127.0.0.1
npm test
```

Open [localhost:8000](http://localhost:8000). The app runs directly in the browser with no build or runtime dependencies.

[PRD](PRD.md) defines the requirements. [Design](DESIGN.md) and [decisions](DECISIONS.md) document the adaptation. For a release, run the tests and increment `VERSION` in `sw.js`. GitHub Pages serves the root of `main`.

Card text and artwork are included with permission. The bundled fonts are available under the [Abril Fatface](assets/fonts/OFL-Abril-Fatface.txt) and [Poppins](assets/fonts/OFL-Poppins.txt) Open Font Licenses.
