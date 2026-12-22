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
| `static/_headers` | Security and cache headers for Cloudflare Pages |
| `static/fonts` | Copied from the build by `sync-fonts.sh` |

To add a language, add it to `zola.toml` and write `content/<code>/_index.md`.

After a font change, build the fonts and run `./sync-fonts.sh`.

## Covers

`/cover/` makes covers in any size, with `dot` as the pitch of the dots in pixels. It is a draft, so it is never deployed.

```bash
./cover.sh cover.png "lang=en&theme=dark&w=1920&h=1080"
./cover.sh --social   # static/og/*.png, the images for shared links
```

## Cloudflare Pages

| Setting | Value |
| --- | --- |
| Root directory | `site` |
| Build command | see below |
| Output directory | `public` |
| Environment variable | `ZOLA_VERSION` = `0.23.6` |
| Custom domain | `jeommatrix.lovebycoma.com` |

The build command gives previews their own address, or the browser would block their files:

```bash
if [ "$CF_PAGES_BRANCH" = main ]; then zola build; else zola build --base-url "$CF_PAGES_URL"; fi
```
