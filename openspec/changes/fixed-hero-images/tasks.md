# Tasks

## 1. Hero selection file and build-time checks

- [x] 1.1 Ask the site owner which portfolio photos go in the hero and in what order, then create `src/data/hero.json` as a plain JSON array of those ids. Verify the file parses as JSON and that every id appears in `src/data/portfolio.json`.
- [x] 1.2 In `src/pages/index.astro`, import `hero.json`, build an id → entry `Map` from the portfolio collection, and build `heroImages` by walking the list in order. Throw an error naming `src/data/hero.json` if the list isn't a non-empty array of strings, if an id isn't in the portfolio, or if an id is repeated. Remove `portfolio.slice(0, 5)` and leave the gallery shuffle alone. Verify that `npm run build` passes and that the hero `<img>` alt texts in `dist/index.html` appear in the same order as `hero.json`.
- [x] 1.3 Check each failure by hand: temporarily make `hero.json` an empty list, then use a misspelled id, then repeat an id, and run `npm run build` each time. Verify that each build fails with a message naming `hero.json` and the problem. Restore the file afterwards and confirm `git diff src/data/hero.json` shows only the task 1.1 content.
- [x] 1.4 Update the `CLAUDE.md` content-collections section: replace "shuffles the portfolio, takes the first 5 for the hero" with how `hero.json` selects and orders the hero photos and what fails the build. Verify the paragraph matches the code in `index.astro`.

## 2. Single-photo hero (test first)

- [x] 2.1 In `src/scripts/hero.test.ts`, add `it('Scenario: A single hero photo stays on screen')` under the existing `describe('Requirement: Carousel auto-advances via crossfade')`, with the spec's WHEN/THEN as inline comments. Build a root with one image, initialise it, assert the image is `active` and `vi.getTimerCount()` is 0, advance 5000ms, and assert it is still `active`. Run `npm test` and confirm the new test fails because one timer is pending.
- [x] 2.2 In `src/scripts/hero.ts`, after marking the first image `active`, return a no-op teardown without starting the interval when there are fewer than two images. Run `npm test` and confirm all tests pass, including the existing multi-image ones.

## 3. Integration check

- [ ] 3.1 Run `npm run test` and `npm run build`, and confirm both pass. Then in `npm run dev`, load the home page and confirm the first slide is the first `hero.json` photo and slides crossfade in list order every 5 seconds. Confirm the gallery is still shuffled and still includes the hero photos.

## Workflow follow-up

- Run `/opsx:verify`, then `/opsx:archive`.
- At archive time, edit the Purpose of `openspec/specs/hero-carousel/spec.md` by hand, because a spec change can't update it. It currently says "5 portfolio images selected randomly at build time".
