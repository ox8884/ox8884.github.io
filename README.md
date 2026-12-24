# ox8884.github.io

Developer site for FREEKICK: Unreadable (Android). Also serves `app-ads.txt`.

- `index.html` is the English page and the source of the others. `game.js` holds the words in every language, `kick.js` the playable free kick.
- After changing either, run `node tools/build.js`: it writes `ko/`, `es/`, `pt/` and `sitemap.xml`. `node tools/build.js --check` says whether they are up to date.
