# flplsx.com

[![Netlify Status](https://api.netlify.com/api/v1/badges/26ed3870-38a1-42de-aaec-0f081330828b/deploy-status)](https://app.netlify.com/projects/flplsx/deploys)

Philippe LeSaux's photography portfolio, built with Astro 7.

## Stack

- **[Astro 7](https://astro.build)**: `.astro` components only, with no UI framework
- **Vanilla CSS**: design tokens in `src/styles/tokens.css`
- **TypeScript**: extends Astro's `strictest` config
- **Vitest + jsdom**: tests for the client-side scripts
- **Playwright**: browser checks and screenshots at desktop and phone size
- **Fonts**: Plus Jakarta Sans and Fraunces, loaded through the Astro Fonts API

## Getting started

The portfolio JPEGs in `src/data/portfolio/` are stored in Git LFS, so pull them after cloning:

```sh
git lfs install
git lfs pull
npm install          # .npmrc sets legacy-peer-deps=true
npx playwright install chromium webkit   # browsers for the checks, once per machine
npm run dev          # http://localhost:4321
```

## Commands

| Command           | Action                                                     |
| :---------------- | :--------------------------------------------------------- |
| `npm run dev`     | Start the dev server at `localhost:4321` (alias: `npm start`) |
| `npm run build`   | Type-check with `astro check`, then build to `./dist/`     |
| `npm run preview` | Preview the production build locally                       |
| `npm test`        | Run the Vitest suite once                                  |
| `npm run test:ui` | Run Vitest with its browser UI                             |
| `npm run test:e2e` | Build, then run the Playwright checks and screenshots     |
| `npm run shots`   | Build, then save screenshots to `screenshots/`             |
| `npm run verify`  | Run everything: Vitest, build, Playwright, screenshots     |

## Project structure

```text
src/
├── pages/
│   ├── index.astro         # Home: hero carousel + photo gallery
│   └── about.astro         # Headshot, bio, contact, publications
├── layouts/
│   └── BaseLayout.astro    # HTML shell, fonts, nav, footer
├── components/             # Hero, PhotoGallery, NavigationBar, Footer, Publications
├── scripts/                # One initX() factory per component, plus *.test.ts
├── styles/
│   ├── tokens.css          # Colours, spacing, type scale
│   └── global.css          # Reset and site-wide base styles
├── data/
│   ├── portfolio.json      # Portfolio photos (images in portfolio/)
│   ├── press.json          # Press features (images in press/)
│   ├── hero.json           # Which portfolio photos the hero shows, in order
│   └── headshot.jpg
└── content.config.ts       # Content collection schemas
e2e/
├── site.spec.ts            # Layout and behaviour checks
└── shots.spec.ts           # Screenshots to look at; nothing is compared
openspec/                   # Paused, kept for reference
```

## Editing content

### Add a portfolio photo

1. Put the JPEG in `src/data/portfolio/`.
2. Add an entry to `src/data/portfolio.json`:

   ```json
   {
     "id": "sea-philly",
     "title": "Drinks Aboard SEA Philly",
     "location": "Philadelphia, PA",
     "image": "./portfolio/sea-philly.jpg",
     "alt": "Drinks are prepared aboard a small ship"
   }
   ```

The gallery is shuffled on every build.

### Choose the hero photos

`src/data/hero.json` is a list of portfolio ids. The hero shows those photos in the listed order.

```json
["fruit-vendor", "hosers", "sea-philly"]
```

The build fails, naming `hero.json`, if:

- the list is empty
- an id isn't in `portfolio.json`
- an id appears twice

When you remove a photo from the portfolio, remove its id from `hero.json` too.

### Add a press feature

1. Put the image in `src/data/press/`.
2. Add an entry to `src/data/press.json` with these fields:
   - `id`
   - `publication`
   - `articleTitle`
   - `author`
   - `authorUrl` (optional)
   - `url`
   - `image`
   - `alt`

The press features appear on the About page.

## Development workflow

Specs and tickets are tracked in [GitHub Issues](https://github.com/philippelesaux/flplsx.com/issues). Make the change, run `npm run verify`, and look at the results in `screenshots/`.

[OpenSpec](https://github.com/Fission-AI/OpenSpec) is paused during a trial of this workflow. `openspec/` is kept as it was when the trial began.

[`CLAUDE.md`](./CLAUDE.md) covers the code conventions, including the script factory pattern, test-first changes to `src/scripts/`, and token-only styling.

## Deployment

The site is hosted on Netlify. Every push to `main` triggers a deploy.

Changes reach `main` only through pull requests. CI (GitHub Actions) runs the same checks as `npm run verify` on every PR, and a PR can't merge until they pass. Direct pushes to `main` are refused. The admin can merge a PR around a failing or stuck check, but only from the PR. So Netlify only deploys code that passed CI, unless a merge deliberately skipped it.

CI uses the Node version in `.nvmrc`. Netlify reads it too, unless a Node version is set in Netlify's settings. A type error, or a bad id in `hero.json`, fails the build, and a failed build means no deploy.
