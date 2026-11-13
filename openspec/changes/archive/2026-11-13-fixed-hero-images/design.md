# Design

## Context

See proposal.md for the motivation. For the required behaviour, see `specs/hero-carousel/spec.md`.

Today `src/pages/index.astro` shuffles the whole `portfolio` collection in place, slices the first 5 entries for the hero, and builds 1400px WebP versions of them. The same shuffled array then feeds `PhotoGallery`. `Hero.astro` takes a `{ src, alt }[]` and renders one `<img class="image">` per entry. `src/scripts/hero.ts` marks the first image `active` and then swaps the class every 5000ms.

Constraints:
- Astro's `file()` loader only accepts an array of objects with `id` fields, or an object keyed by id. A plain JSON array of strings can't be a content collection.
- Vitest only covers `src/scripts/**/*.test.ts`. Page frontmatter isn't unit-tested.
- `openspec/config.yaml` requires writing tests first for behaviour changes in `src/scripts/*.ts`.

## Goals / Non-Goals

**Goals:**
- One hand-edited file sets which portfolio photos are in the hero and in what order.
- A mistake in that file fails the build with a message that says exactly what's wrong.
- A single-photo hero runs no timer at all.

**Non-Goals:**
- Per-photo crop or focal point control for the fullscreen crop.
- Load-priority hints for the first slide (`fetchpriority`, preload).
- Any change to the gallery: it stays shuffled and still includes the hero photos.
- A cap on the number of hero photos.

## Decisions

### 1. `src/data/hero.json` is a plain JSON array of portfolio ids

```json
["miami-sunset", "calle-ocho", "sea-philly"]
```

This keeps the file that will actually be edited as simple as possible: just ids, in slide order. It's imported directly in `index.astro` (`import heroIds from '../data/hero.json'`). It is not a content collection.

*Alternatives considered:*
- **A content collection with `reference('portfolio')`.** Astro would check the ids for us, but `file()` forces a wrapped shape like `{ "home": { "slides": [...] } }`. That's worse to hand-edit than a few lines of checking code.
- **A `hero: true` flag on each `portfolio.json` entry.** No second file, but the slide order becomes implicit (file order) or needs a separate order field, and the selection is scattered across 44 entries.

### 2. The checks live in `index.astro`'s frontmatter, before any image work

`index.astro` builds a `Map` from id to entry from the existing `getCollection('portfolio')` result. It then works through `heroIds` in order and throws an `Error` at the first problem. The error always names `src/data/hero.json`:

| Problem | Message (roughly) |
|---|---|
| Not an array of strings, or empty | `src/data/hero.json must be a non-empty array of portfolio ids` |
| Unknown id | `src/data/hero.json: "miami-sunst" is not an id in src/data/portfolio.json` |
| Duplicate id | `src/data/hero.json: "calle-ocho" is listed more than once` |

A thrown error in page frontmatter stops `astro build` and shows the message in the dev server, so the mistake surfaces wherever the owner previews it. The lookup doesn't depend on the gallery shuffle, so the hero order is the list order no matter how the gallery comes out.

*Alternative considered:* extract the checks into a pure helper (e.g. `src/lib/hero-selection.ts`) with Vitest tests. That's more testable, but it adds a new directory, widens the Vitest `include`, and creates a pattern for build-time code that this repo doesn't have yet, all for about ten lines whose failures are loud and immediate on the next build. If more build-time data checks appear later, that's when the helper becomes worth it.

### 3. `hero.ts` starts no timer when there are fewer than two images

The current code already looks right with one image: it removes `active` and re-adds it in the same task, so the browser never paints the gap. But it still wakes up every 5 seconds to do nothing. The guard `images.length < 2` makes the single-photo case explicit, avoids the pointless work, and gives the new "A single hero photo stays on screen" scenario a test that fails before the change: the first image is `active` and no timers are pending (`vi.getTimerCount() === 0`).

*Alternative considered:* leave `hero.ts` alone and only add a test. That test would pass immediately, which the TDD rule treats as a broken test, and it wouldn't capture the intent.

### 4. Image processing is unchanged

The hero still gets 1400px WebP versions through `getImage()`. The gallery also generates a 1400px WebP for the same photos, so Astro produces the same transform for both and only writes one file. `Hero.astro`'s props don't change.

## Risks / Trade-offs

- **[A long hero list slows the first load]** Every hero `<img>` loads eagerly. → Documented in the proposal. No cap is enforced. The owner controls the list.
- **[A photo deleted from the portfolio stays in `hero.json`]** For example, the recently removed Kearse photo. → The unknown-id check fails the build and names the id, so it can't silently disappear from the hero.
- **[The check code has no unit tests]** → It's small and fails loudly. Verify it once by hand during implementation: build with an empty list, a misspelled id, and a duplicate, and confirm each message.
- **[`astro check` types the JSON import from its contents]** If the owner puts a non-string in the list, the type error may appear before the runtime check. → Either way the build stops with a pointer to `hero.json`.

## Migration Plan

1. Create `src/data/hero.json` with the owner's chosen ids.
2. Switch `index.astro` from `portfolio.slice(0, 5)` to the checked lookup.
3. Add the single-image guard to `hero.ts`, test first.
4. Update the `CLAUDE.md` content-collections paragraph. At archive time, also edit the main `hero-carousel` spec's Purpose by hand, because a spec change can't update it.

To roll back, revert the commit. Nothing outside the repo depends on this.

## Open Questions

- **Which photos go in the first `hero.json`, and in what order?** That's the owner's choice and doesn't affect the approach. It needs an answer during implementation, before the file is written.
