# Tasks

## 1. Carousel cycles whole slides (test first)

- [x] 1.1 In `src/scripts/hero.test.ts`, change `buildRoot` to create `div.slide` elements instead of `img.image`, and update each test's queries from `.image` to `.slide`. Keep the existing `describe`/`it` names, which still match the spec. Run `npm test` and confirm the carousel tests now fail, because `hero.ts` still looks for `.image`.
- [x] 1.2 In `src/scripts/hero.ts`, change the selector from `.image` to `.slide` (`HTMLElement`, not `HTMLImageElement`). In the same task, change `src/components/Hero.astro` so each photo is wrapped in `<div class="slide">`, and move the opacity transition and `.active` rule from `.image` to `.slide`, so the live carousel never breaks between tasks. Run `npm test` and confirm all tests pass. In `npm run dev`, confirm the hero still crossfades every 5 seconds.

## 2. Blurred, darkened backdrop

- [x] 2.1 In `src/pages/index.astro`, generate a second image per hero photo with `getImage({ width: 64, format: "webp" })` and pass it as `backdropSrc` alongside `src` and `alt`. Add `backdropSrc` to `Hero.astro`'s `HeroImage` interface and render `<img class="backdrop" alt="">` as the first child of each `.slide`, before the photo. Run `npm run build` and confirm it passes and that `dist/index.html` has one `alt=""` backdrop per hero slide, with each slide's photo keeping its real alt text.
- [x] 2.2 Style `.backdrop` in `Hero.astro`: absolutely positioned to fill the slide, `object-fit: cover`, `filter: blur(24px) brightness(0.55)`, `transform: scale(1.15)`. In `npm run dev`, confirm that on every slide the space around the photo is filled edge to edge with a blurred, darker copy of that photo, with no light or see-through edges, and that the photo and backdrop fade together.
- [x] 2.3 Update the `CLAUDE.md` content-collections paragraph to add the 64px WebP backdrop to the list of images `index.astro` generates with `getImage()`. Confirm the paragraph matches the code.

## 3. Whole, inset photo and shorter hero

- [x] 3.1 In `Hero.astro`'s scoped styles, define `--hero-inset-top` (`calc(2 * var(--space-4) + 1.5 * var(--text-3xl) + var(--space-4))`), `--hero-inset-x` and `--hero-inset-bottom` (`var(--space-16)` from 768px, `var(--space-4)` below) on `[data-hero]`. Position the photo (renamed from `.image` to `.photo`) absolutely, inset by those properties, with `object-fit: contain`. In `npm run dev` at desktop width, confirm the portrait photo `fruit-vendor` and the landscape photo `sea-philly` show whole, with a margin on every side, and the nav and gradient sit entirely over the backdrop.
- [x] 3.2 Define `--hero-peek` as `calc(2 * var(--space-16))` (first tried as `calc(var(--space-16) + var(--space-8))`; see design.md Decision 7) and set the hero height to `calc(100vh - var(--hero-peek))` followed by `calc(100svh - var(--hero-peek))`. In `npm run dev`, confirm the tops of the first gallery thumbnails show below the hero on load at desktop and at a 375px-wide phone size in the browser's device toolbar.
- [x] 3.3 Check phone widths in the device toolbar at 375px and 320px. Confirm that landscape photos show whole and use most of the width, the side margins are narrower than on desktop, and the nav name stays on one line, so the nav doesn't cover the photo. Tune the blur, darkness, margins and peek by eye if needed, keeping them built from tokens, and record any final values that differ from design.md by updating its Decisions 3, 4 and 7.

## 4. Integration check

- [x] 4.1 Run `npm run test` and `npm run build` and confirm both pass. On a real phone, load the home page and confirm that the gallery peek shows on first load with the browser toolbars visible and that crossfades don't stutter. If they stutter, add `will-change: opacity` to `.slide` and check again. With VoiceOver, confirm each slide's description is read once and the backdrop is not announced.

## Workflow follow-up

- Run `/opsx:verify`, then `/opsx:archive`.
- At archive time, edit the Purpose of `openspec/specs/hero-carousel/spec.md` by hand, because a spec change can't update it. It currently starts "Full-viewport crossfade carousel".
