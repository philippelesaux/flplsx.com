# Design

## Context

See proposal.md for the motivation and `specs/hero-carousel/spec.md` for the required behaviour.

Current state:
- `Hero.astro` renders one `<img class="image">` per hero photo inside a `height: 100vh` hero. Each image is absolutely positioned to fill the hero with `object-fit: cover`, and they crossfade through a 1000ms opacity transition on `.active`. A `.gradient` element (z-index 10) sits on top.
- `hero.ts` queries `.image` inside the hero root and moves `.active` between them every 5000ms. It starts no timer when there's a single photo.
- `index.astro` passes `heroImages: { src, alt }[]`, where `src` is a 1400px WebP from `getImage()`.
- The nav is `position: fixed` and sits over the hero. While the hero is on screen, its height is `2 × var(--space-4)` of padding plus one line of the name at `var(--text-3xl)`, at the body line-height of 1.5. That's about 4.8rem, the same on every screen width. Below 768px the nav swaps its links for a hamburger, but its height stays the same.
- The site's mobile breakpoint is 767px/768px, used by the nav, the gallery and the About page.
- The gallery grid below the hero starts with `margin-top: var(--space-8)` plus `padding: var(--space-2)`, so the first ~2.5rem below the hero is blank before any thumbnail.
- On phones, `100vh` measures the screen as if the browser toolbars were hidden. On first load the toolbar covers the bottom of a `100vh` element.

Constraints:
- `openspec/config.yaml` requires writing tests first for behaviour changes in `src/scripts/*.ts`. CSS and template changes don't need them.
- CLAUDE.md doesn't allow hardcoded values that already exist as tokens, and allows inline styles only for values that can only be worked out at runtime.

## Goals / Non-Goals

**Goals:**
- The photo and its backdrop crossfade as one unit, using the existing 1000ms opacity transition.
- The whole layout is pure CSS. No JavaScript measures the nav, the photo or the screen.
- The backdrop costs almost nothing to download, and its blur stays affordable to draw during crossfades.

**Non-Goals:**
- Removing or restyling the gradient.
- Changing the gallery's own spacing to enlarge the peek.
- Load-priority hints, lazy loading, or a placeholder while the 1400px photo loads.
- Per-photo tuning of the margins or the darkness.

## Decisions

### 1. Each slide is a wrapper, and the carousel moves `.active` between slides

```
[data-hero]                      (100svh - peek, overflow: hidden)
  +-- div.slide  (.active)       absolute, inset 0, opacity transition
  |     +-- img.backdrop         alt="", cover, blurred + darkened
  |     +-- img.photo            real alt, contain, inset by margins
  +-- div.slide
  |     ...
  +-- div.gradient               unchanged, z-index above slides
```

`hero.ts` changes its selector from `.image` to `.slide`, and the opacity transition moves from the image to the slide. Since the photo and its backdrop share one element that fades, the spec scenario "Photo and backdrop change together" holds by construction.

*Alternatives considered:*
- **Keep the `.image` class but put it on the wrapper.** No script change, but the class name would no longer describe what it's on, and every reader would trip over it.
- **Have `hero.ts` toggle both images on each slide.** That doubles the class juggling and lets the two images get out of step. The wrapper is simpler.

This is a script behaviour change: the carousel now cycles `.slide` elements. Following the TDD rule, `hero.test.ts`'s `buildRoot` builds `.slide` elements, and the existing tests fail against the old selector until `hero.ts` changes. The single-photo guard and the 5000ms timing don't change.

### 2. The photo is a `contain` image that fills an inset box

`img.photo` is absolutely positioned at `top: var(--hero-inset-top)` and `left: var(--hero-inset-x)`, with `width` and `height` set by `calc()` to the hero size minus the margins, and `object-fit: contain` (centred by default). An absolutely positioned `<img>` keeps its natural size instead of stretching between `left` and `right` the way a `div` would, so the box size has to be explicit. The browser shrinks the photo to fit the box and leaves the unused part of the box transparent, so the backdrop shows through. No JavaScript reads the photo's proportions.

*Alternative considered:* a flex-centred `<img>` with `max-width`/`max-height`. Same visual result, but `max-height` in an absolutely positioned 100vh box needs `calc(100vh - top - bottom)`, which repeats the margins. The inset box states each margin once.

### 3. The margins are custom properties built from existing tokens

Defined once on `[data-hero]` in `Hero.astro`:

| Property | ≥ 768px | < 768px |
|---|---|---|
| `--hero-inset-top` | nav height + `var(--space-4)` | same |
| `--hero-inset-x` (left and right) | `var(--space-16)` | `var(--space-4)` |
| `--hero-inset-bottom` | `var(--space-16)` | `var(--space-4)` |

Nav height is `calc(2 * var(--space-4) + 1.5 * var(--text-3xl))`. That's the nav's padding plus one line of the name at the body line-height, built from the same tokens the nav uses, so a token change moves both together. The extra `var(--space-4)` keeps the photo from touching the nav's bottom edge.

These are local to the hero, so they live in its scoped `<style>` and not in `tokens.css`. `tokens.css` holds the base design values, and these are derived from them. The 768px breakpoint matches the nav's.

*Alternatives considered:*
- **A `--nav-height` token in `tokens.css`.** The nav doesn't use one, so the token could drift from the nav's real height. Building the value from the nav's own tokens can't drift.
- **Measure the nav in JavaScript and set an inline `top`.** The mobile menu already does this. But the hero layout would jump after the script runs, and it adds a script for a value CSS can work out.

### 4. The backdrop is a 64px WebP, stretched, blurred and darkened with one `filter`

`index.astro` adds a second `getImage()` call per hero photo (`width: 64`, `format: "webp"`, about 1–2 KB each) and passes it as a new `backdropSrc` prop. `img.backdrop` fills the slide with `object-fit: cover`, `filter: blur(…) brightness(…)`, and `transform: scale(1.15)`. The scale pushes the blur's see-through edges outside the hero, which already has `overflow: hidden`.

Starting values: `blur(24px)`, `brightness(0.55)`. They get adjusted by eye during implementation. Scaling up a 64px image already smooths it, so the blur only needs to hide blockiness and can be smaller than a blur on the full-size photo would need.

Darkening uses `brightness()` inside the same `filter`, not a semi-transparent black layer. That avoids an extra element per slide and a hardcoded overlay colour.

*Alternatives considered:*
- **Blur the 1400px photo that's already downloaded.** No extra request, but it needs a much larger blur radius to look smooth. Large-radius blurs at full-screen size are the most expensive kind to draw, especially on phones.
- **A CSS `background-image` on the slide.** That needs the URL in an inline style. CLAUDE.md allows inline styles only for runtime values, and this one is known at build time.

### 5. The backdrop has empty alt text

`img.backdrop` gets `alt=""`, which marks it as decorative. Screen readers skip it, so each slide is announced once, through the photo's real alt text. `aria-hidden` would add nothing.

### 6. The gradient stays above the slides, shortened to end where the photo begins

The `.gradient` element and its z-index don't change, but its height drops from 12rem to `var(--hero-inset-top)`. At 12rem it extended about 6rem onto the top of the photo, still at roughly half strength where the photo begins, which broke the spec scenario "The navigation does not cover the photo". Ending it at the photo's top edge keeps the same darkening behind the nav and leaves the photo untouched.

*Alternatives considered:* loosening the spec so the gradient may fade onto the photo, or removing the gradient. The site owner chose to keep it, shortened.

### 7. The hero is `100svh` minus a fixed 8rem peek

```css
[data-hero] {
    height: calc(100vh - var(--hero-peek));   /* fallback */
    height: calc(100svh - var(--hero-peek));
}
```

`--hero-peek` is `calc(2 * var(--space-16))` (8rem, 128px), defined alongside the margin properties in Decision 3.

The size is set by the gallery's entrance animation, not just by looks. A thumbnail stays invisible until 10% of it is on screen, and while hidden it sits 1rem lower, where the browser measures it. Subtract the gallery's 40px top gap and that 16px shift, and a 2:3 portrait thumbnail (11 of the gallery's photos) needs about 100-111px of peek to fade in, depending on the column layout. The worst case is 2 columns just under 768px. The first estimate, 6rem (96px), often left a blank column. 8rem clears every layout with about 17px to spare, and screenshots at 600, 1000 and 1440px showed thumbnails at the top of every column.

*Alternative considered:* keeping 6rem and making the gallery reveal thumbnails sooner (threshold 0). The hero would be 2rem taller, but `gallery.ts` and its spec are outside this change.

`svh` measures the screen with the browser toolbars showing, which is what a phone shows on first load. That keeps the peek visible everywhere. Browsers without `svh` support ignore the second declaration and use the `vh` line.

The photo's margins (Decision 3) sit inside the shorter hero, so nothing else changes. The scroll-aware nav keys off `scrollY`, not the hero's size, so it doesn't change either.

*Alternatives considered:*
- **A percentage, such as `90svh`.** The peek grows and shrinks with the screen. On a ~700px phone that's ~70px, too little for any thumbnail to fade in. A fixed peek looks the same everywhere.
- **Keep `vh`.** On phones the toolbar can cover most or all of the peek on first load. That's the case where the hint matters most.
- **`dvh`.** It follows the toolbars as they show and hide, which resizes the hero while scrolling and makes the layout jump. `svh` stays fixed.
- **Shrink the gallery's top margin instead.** That changes a different component's spacing and doesn't fix the toolbar problem on phones.

## Risks / Trade-offs

- **[The blur is redrawn during crossfades and stutters on phones]** → Only `opacity` animates, on the slide. Browsers usually draw the filtered layer once and then just fade it. Add `will-change: opacity` to `.slide` only if the check on a real phone stutters.
- **[The nav name wraps on very narrow phones, so the nav grows taller than the top margin]** → Measured: it fits on one line at 375px but wraps to two lines at 320px, making the nav about 7.6rem tall. The current hero photos are width-limited at 320px and get centred below the nav, so none are covered. A very tall photo could be. The site owner accepted this as a known limitation.
- **[A wide photo in a tall phone viewport still ends up small]** → The narrow phone margins limit this, and the spec only promises the whole photo is shown and uses most of the width.
- **[For a moment, the backdrop shows before its photo has loaded]** → The tiny backdrop usually arrives first, so the first slide may show its blur briefly before the photo. That's arguably a nicer loading state than a blank hero. No mitigation planned.
- **[Some built-in browser support is assumed]** → `object-fit`, CSS `filter`, and `calc()` with custom properties work in every browser the site already relies on. `svh` is newer, so a `100vh` fallback is declared first (Decision 7). Older phone browsers get the `vh` behaviour, where the toolbar may hide some of the peek.
- **[On short, wide screens such as a landscape phone, the 8rem peek plus the nav margin leaves little room for the photo]** → The photo shrinks to fit but stays whole. Accepted. Tuning for landscape phones can come later if needed.

## Migration Plan

1. Write the tests first: switch `hero.test.ts` to `.slide` elements, see them fail, then update the `hero.ts` selector.
2. Add `backdropSrc` in `index.astro` and the `Hero.astro` props.
3. Rebuild the `Hero.astro` markup and styles (slide wrapper, backdrop, inset photo, margin properties, shorter hero height).
4. Check by eye at desktop and phone widths, with a portrait and a landscape slide, and with VoiceOver. On a real phone, check that the gallery peek shows on first load with the toolbars visible.

To roll back, revert the commit. Nothing outside the repo depends on this.

## Open Questions

- **Exact blur radius, darkness, margin sizes and peek height.** These get tuned by eye during implementation, starting from the values above. They don't affect the spec, the approach or the tasks.
