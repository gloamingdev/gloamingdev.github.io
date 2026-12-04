# Gloaming site

Astro source for the Gloaming landing page and product pages. Use Node.js 22.23.4 or later.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

The static build is written to `dist/`. Product and install information lives in `src/data/products.ts`.

Pushes to `main` build and publish the site at [gloamingdev.github.io](https://gloamingdev.github.io/) through GitHub Pages.

The site builds from its checked-in palette snapshot. With the site and palette checkouts next to each other, run `npm run sync:palette` to refresh it from `../palette/palette.json`, or `npm run sync:palette -- --check` to check for drift.

The agent preview replays a local, scripted sequence. The bridge art was supplied with the design brief. The Rust file icon comes from the [Rust project](https://github.com/rust-lang/www.rust-lang.org/blob/main/static/images/rust-logo-blk.svg) under CC BY 4.0. Gloaming's syntax palettes are based on [Dekirisu's Rust Themes](https://github.com/dekirisu/vscode-rust-themes).

The app and GitHub marks come from [Simple Icons](https://github.com/simple-icons/simple-icons). The T3 mark comes from [T3 Code's artwork](https://github.com/pingdotgg/t3code/blob/main/assets/prod/logo.svg).
