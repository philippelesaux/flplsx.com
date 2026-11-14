# Proposal

## Why

The hero crops every photo to fill the screen, so a visitor rarely sees the photo as it was taken. The current hero photos range from tall portraits (2:3) to wide landscapes (3:2). On a widescreen display, a portrait like `fruit-vendor` loses more than half its height, and on a phone a landscape loses most of its width. This is a photography portfolio, and the opening photos should appear uncropped.

The hero also fills the whole screen, so nothing suggests there's a gallery below it. A visitor who doesn't think to scroll never sees the rest of the portfolio.

## What Changes

- Each hero photo is shown whole. Nothing is cropped, whatever the shape of the photo or the screen.
- The photo is inset like a print on a lightbox: there is a margin on every side. The top margin is at least as tall as the navigation bar, so the navigation never covers the photo. Margins are smaller on narrow screens so landscape photos don't shrink to a thin strip.
- Behind the photo, a blurred and darkened copy of the same photo fills the rest of the hero. Every slide has its own backdrop, and the photo and its backdrop crossfade together.
- The darkened backdrop also keeps the white navigation text readable.
- The hero is slightly shorter than the screen, so the tops of the first gallery photos show below it on load, without scrolling. The same strip shows on every screen, including phones whose browser toolbars are visible on first load.
- Unchanged: the hero still spans the full width, keeps the owner's chosen photos and order, crossfades every 5 seconds, has no controls, and keeps the gradient behind the navigation. Removing the gradient can be considered once the darkened backdrop is in place, but that is out of scope here.
- Visitors see a visual change. Nothing else breaks.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `hero-carousel`:
  - New requirements: each photo is shown whole, inset with margins that keep it clear of the navigation, over a blurred, darkened backdrop of the same photo. The photo and its backdrop change together with each slide.
  - Replaced: the "full-viewport" requirement is removed, and a new requirement takes its place. The hero no longer fills the whole screen; it leaves the top of the gallery visible below it. The owner's-photos-in-order scenarios carry over unchanged.

## Impact

- **`src/components/Hero.astro`**: each slide becomes the photo plus its backdrop. The layout changes from a full-bleed crop to an inset, uncropped photo. The hero's height drops from the full screen to leave a strip for the gallery. The backdrop is hidden from assistive technology, so each photo's description is read once.
- **`src/scripts/hero.ts`** and **`hero.test.ts`**: the carousel may need to switch whole slides (photo plus backdrop) instead of single images. Tests come first, as with any script behaviour change.
- **`src/pages/index.astro`**: may generate a small extra image per hero photo for the backdrop, depending on the design.
- **`src/styles/tokens.css`**: may gain a token for the hero margins, including the top margin that has to clear the navigation.
- **Performance**: the blur effect costs drawing time on phones during crossfades. The design should keep it cheap.
- **Main `hero-carousel` spec, at archive time**: its Purpose ("Full-viewport crossfade carousel") needs a hand edit, because a spec change can't update it.
- No new dependencies.
