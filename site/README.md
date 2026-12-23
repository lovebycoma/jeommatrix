# JeomMatrix website

A static page built with [Zola](https://www.getzola.org/) 0.23.6 or later.

```bash
cd site
zola serve            # http://127.0.0.1:1111
zola serve --drafts   # adds the cover maker at /cover/
```

## Files

| Path | What it is |
| --- | --- |
| `content/ko`, `content/en` | The texts, one page per language |
| `templates` | HTML; `partials/filters.html` holds the SVG filter for the ink |
| `static/style.css` | Styles, light (ink) and dark (glow) |
| `static/*.js` | Theme, type tester, language redirect |
| `static/language.js` | Changes the language without loading a page |
| `static/scene.js` | The 3D view of the page |
| `static/renderer.js`, `static/shaders.js` | Its WebGL: paper (light), CRT (dark) and the camera |
| `static/_headers` | Security and cache headers for Cloudflare |
| `static/fonts` | Copied from the build by `sync-fonts.sh` |

To add a language, add it to `zola.toml` and write `content/<code>/_index.md`.

After a font change, build the fonts and run `./sync-fonts.sh`.

## The 3D view

The page is painted with WebGL 2 as a sheet of paper taped to the wall of an old Korean office, or as a CRT monitor, seen through a camera: soft and dark at the edges, with split colors, and noise in the light theme. It turns with the mouse: straight from the front in the middle, and at an angle toward the sides. On a touch screen it stays straight from the front, and with reduced motion at an angle from the left. When it opens and when the language changes, the texts are printed dot by dot; a click, a key or scrolling finishes that at once. It is drawn only when something changes. The HTML stays on top, transparent and tilted the same way, so links, selection, typing and screen readers work as usual. The `WebGL` button turns it off, and the choice is remembered.

| When | What happens |
| --- | --- |
| No JavaScript, WebGL 2 or graphics card; high contrast; print | The flat page |
| Below 22 frames a second for about a second | The flat page, from then on, unless the reader turns `WebGL` on again |

New styles that draw something other than text, such as borders or images, must also be drawn in `scene.js`.

## Covers

`/cover/` makes covers in any size, with `dot` as the pitch of the dots in pixels. It has the same 3D view as the page, but the paper or the CRT fills the picture. Sliders set the angle, zoom, blur, focus, RGB split, vignette, noise and more; `Save WebP` and `Save AVIF` save the picture with all its values and its text as XMP metadata, and `Open picture` brings them back. AVIF needs a browser with an AV1 encoder, such as Chromium. It is a draft, so it is never deployed.

The pictures of the main README, in `../images`, are made this way. To change one, open it, edit it and save it again.

The address of the page keeps the options, and `cover.sh` takes the same ones, or a saved picture. It saves a PNG, without the values:

```bash
./cover.sh cover.png "lang=en&theme=dark&w=1920&h=1080"
./cover.sh cover.png "turn=-20&tilt=10&blur=150&split=200"
./cover.sh cover.png "webgl=0" # flat
./cover.sh cover.png ../images/code.avif # the values in a saved picture
./cover.sh --social   # static/og/*.png, the images for shared links
```

## Cloudflare Workers

The site is deployed as static assets of a Worker, set up in `wrangler.jsonc`. In the dashboard, connect the repository with:

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Root directory | `site` |
| Build command | `./build.sh` |
| Deploy command | `npx wrangler deploy` |
| Builds for non-production branches | off |

The domain, `jeommatrix.lovebycoma.com`, comes from `wrangler.jsonc`. Other addresses would not work, because the pages name their files in full.

`build.sh` downloads Zola, and takes the fonts from the latest release on GitHub, because they are not in the repository. So there must be a release first, and after a new one the site has to be deployed again.
