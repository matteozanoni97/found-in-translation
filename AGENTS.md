# Found in Translation

Start with [PRD.md](PRD.md) for product requirements and acceptance criteria. See [DESIGN.md](DESIGN.md) for the visual reference and [DECISIONS.md](DECISIONS.md) for implementation choices.

Serve the app over HTTP for development and HTTPS for GitHub Pages. Keep it static, dependency-free and usable offline. Run `npm test` before releasing. If an app asset is added or renamed, update the precache list in `sw.js`. Increment `VERSION` for each release.

The card PDFs and the physical score sheet live outside this repository. Only the approved card content and artwork belong here. Keep player names and game data on the local device.
