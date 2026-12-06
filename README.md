# Plover website

Static site (HTML/CSS/JS, no build step). Fonts are self-hosted (Fraunces + DM Sans).

## Deploy on GitHub Pages
1. Put the contents of this folder at the root of a repo (or in /docs of it).
2. Settings -> Pages -> Deploy from branch -> main / (root).
All paths are relative, so it works at `user.github.io/repo/` and on a custom domain.

## Edit content without touching HTML
Everything configurable is in `assets/js/config.js`: GitHub / issues / discussions /
privacy / contact links, release info (turns the Download button on once `apkUrl` is set)
and the changelog entries. `null` means "not available yet" and shows a placeholder.

## Structure
- `index.html` home, `docs/index.html`, `changelog/index.html`
- New page: copy `docs/index.html`, keep the header/footer, add it to the nav in each page.
- Status chips: `data-status="in-development | planned | available | unknown"`.
- Before launch: add absolute `og:image` + canonical tags (see comment in each `<head>`).
- Logo files in `assets/img` were cut from the supplied logo (transparent background, colors unchanged).
