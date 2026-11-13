# Proposal

## Why

The home page hero is the first thing every visitor sees, but its photos are picked at random on each build: five photos from a shuffle of the whole portfolio. The site owner has no say over which photos open the site or in what order, and a photo that crops badly at full screen can end up as the first slide. The owner wants to choose the hero photos deliberately.

## What Changes

- The hero shows photos the site owner picks, instead of 5 chosen at random on each build.
- The selection is an ordered list of portfolio photos. The list order is the slide order, so the first entry is the first photo visitors see.
- The number of slides is however many photos the list names. There is no fixed count of 5.
- With a single photo, the hero shows it statically, with no crossfade.
- The build fails with a clear error if the list is empty, names a photo that isn't in the portfolio, or names the same photo twice.
- Unchanged: the hero is still full-viewport with the same crossfade timing, gradient scrim, no controls, and optimized 1400px images. The portfolio gallery below stays shuffled per build and still includes the hero photos.
- **BREAKING** (for the site owner, not visitors): the hero no longer changes between builds on its own. If the owner wants a different hero, they edit the list.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `hero-carousel`: hero photos are chosen by the site owner instead of selected at random; the slide count follows the selection instead of being fixed at 5; a single photo shows statically; an invalid selection fails the build.

## Impact

- **New data file**: `src/data/hero.json`, a plain ordered list of portfolio ids, edited by hand.
- **`src/pages/index.astro`**: reads the hero list instead of slicing the shuffled portfolio, and checks it at build time (non-empty, every id exists, no duplicates). The gallery shuffle stays as-is.
- **`src/components/Hero.astro`**: no prop changes expected. It already renders whatever list it receives.
- **`src/scripts/hero.ts`**: no behaviour change expected. It already cycles through any number of slides and handles a single one. Tests may gain a single-photo case to cover the new spec scenario.
- **`CLAUDE.md`**: the content-collections section describing "shuffles the portfolio, takes the first 5 for the hero" needs updating.
- **Performance note**: every hero photo loads when the page loads, so a long list means more full-size images downloaded up front. No cap is enforced.
- No new dependencies.
