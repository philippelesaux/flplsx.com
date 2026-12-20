# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Start dev server at localhost:4321 (alias: npm start)
npm run build     # Type-check (astro check) then build to ./dist/
npm run preview   # Preview production build locally
npm run test      # Run Vitest (src/scripts/**/*.test.ts)
npm run test:ui   # Run Vitest with browser UI
```

Portfolio JPEGs (`src/data/portfolio/*.jpg`) are stored in **Git LFS** — run `git lfs pull` after cloning if images are missing.

## Architecture

Personal portfolio site for Philippe LeSaux built with **Astro 7**.

### Component model

- **Astro components** (`.astro`) handle all layout and interactivity — no React or other UI framework is used
- Interactivity logic lives in `src/scripts/<component>.ts` as a named factory function; the `.astro` `<script>` block imports and calls it — nothing else
- See **Conventions → Client-side scripts** for the full pattern

### Pages and layout

- `src/layouts/BaseLayout.astro` — HTML shell, fonts, `NavigationBar`, `Footer`, and the scroll-aware nav script
- `src/pages/index.astro` — home: `Hero` carousel + `PhotoGallery`
- `src/pages/about.astro` — headshot, bio, contact (Instagram + copy-email button), and `Publications`

### Content collections

Defined in `src/content.config.ts` using the `file()` loader:

| Collection  | Source                   | Images in            | Rendered by                          |
|-------------|--------------------------|----------------------|--------------------------------------|
| `portfolio` | `src/data/portfolio.json` | `src/data/portfolio/` | `index.astro` → `Hero`, `PhotoGallery` |
| `press`     | `src/data/press.json`     | `src/data/press/`     | `Publications.astro` (on About page) |

**Hero selection:** `src/data/hero.json` is a plain JSON array of portfolio ids, edited by hand (it is not a content collection). Its order is the slide order, and its length is the slide count. `index.astro` looks up each id in the portfolio and throws an error naming `hero.json`, which stops the build, if the list is empty or not all strings, if an id isn't in `portfolio.json`, or if an id appears twice. When you remove a photo from the portfolio, remove its id from `hero.json` too.

`index.astro` shuffles the portfolio for the gallery on each build; the hero order doesn't depend on that shuffle. It pre-processes images with `getImage()` (1400px webp for hero/dialog display, 64px webp for each hero slide's blurred backdrop, 400px webp thumbnails) before passing them to `Hero.astro` (`heroImages`) and `PhotoGallery.astro` (`allImages`) as props.

### Styling

Vanilla CSS with no framework dependencies. Fonts (Plus Jakarta Sans → `--font-body`, Fraunces → `--font-display`) are loaded via the Astro Fonts API in `astro.config.mjs` and injected with `<Font>` in `BaseLayout.astro`. Three CSS layers:

- **`src/styles/tokens.css`** — CSS custom properties defining the full design token set (colors, spacing, type scale, letter-spacing). Single source of truth for all design values.
- **`src/styles/global.css`** — Site-wide base styles: CSS reset, body, nav scroll states (`[data-nav].scrolled`, `[data-nav].hero-visible`), and nav name sizing. Imported in `BaseLayout.astro`.
- **Scoped `<style>` blocks** in each `.astro` component — component-level styles using token variables, placed after the template.

Never hardcode a color, spacing, or typography value that exists in `tokens.css` — always reference the token variable (e.g. `var(--color-text)`, `var(--space-4)`).

JS expresses state by toggling semantic class names (`.active`, `.visible`, `.open`, `.scrolled`) or data/ARIA attributes (`data-copied`, `aria-expanded`) — CSS does the styling. Inline styles are allowed only for values that must be computed at runtime and can't live in CSS (e.g. the mobile menu's `top` offset from nav height, per-element `view-transition-name` in the gallery).

### TypeScript

`tsconfig.json` extends `astro/tsconfigs/strictest` — strict mode is on throughout.

## OpenSpec

This repo uses **OpenSpec** (`/opsx:*` slash commands) for structured change management. All significant work goes through a proposal → design → specs → tasks → implementation → archive workflow.

### Directory layout

```
openspec/
  specs/
    <capability>/   ← one flat directory per capability
      spec.md
  changes/          ← active changes in progress
    archive/        ← completed and archived changes
```

Specs are **flat** — one level deep only. OpenSpec cannot traverse subdirectories.

Specs describe **user-observable behaviour** only — what the site does, not how it is built. Implementation conventions, module contracts, and tooling setup belong in this file (CLAUDE.md), not in specs.

### Key conventions

- **Before starting new work**: run `/opsx:new` to create a change and step through artifacts one at a time. Use `/opsx:propose` only when the user explicitly asks for a quick or all-in-one proposal (e.g. "propose only", "quick proposal"). Default to `new`.
- **Specs are the source of truth**: `openspec/specs/` holds what the system currently does; changes accumulate delta specs that sync to main on archive
- **Active changes** are in `openspec/changes/<name>/` with `proposal.md`, `design.md`, `specs/`, and `tasks.md`
- **Implementation**: `/opsx:apply` works through `tasks.md` checkboxes; mark each task complete as you go
- **Archive**: run `/opsx:verify` before `/opsx:archive` — verify syncs delta specs to `openspec/specs/`

### When to skip the workflow

Trivial changes (typos, copy edits, single-line fixes) don't need a change. Use judgment — if a change affects architecture, introduces a pattern, or touches multiple files, use OpenSpec.

## Conventions

### Client-side scripts

All client-side script logic lives in `src/scripts/<component>.ts`, not inline in `.astro` files. The `.astro` `<script>` block imports and calls the factory — nothing else.

**Factory pattern** — every script module exports a named `initX` function:

```ts
// src/scripts/contact.ts
export function initContact(root: HTMLElement): () => void {
  const ac = new AbortController();
  const { signal } = ac;

  const copyBtn = root.querySelector<HTMLButtonElement>('[data-copy-email]');
  if (!copyBtn) return () => ac.abort();

  copyBtn.addEventListener('click', handler, { signal });

  return () => ac.abort();
}
```

```astro
<!-- about.astro -->
<script>
  import { initContact } from '../scripts/contact';
  initContact(document.querySelector('[data-contact]')!);
</script>
```

Factories with no listeners (e.g. `initHero`, which runs a `setInterval`) return a teardown that clears whatever they started.

Factories may take more than one root when they coordinate elements (e.g. `initGallery(gridEl, dialog)`, `initNavigation(navEl, menuEl, heroEl)`). Optional elements are typed `Element | null` and queried without `!`.

**Why**: Injecting `root` instead of calling `document.querySelector` at module load time makes the script testable with Vitest + jsdom — tests pass in a controlled DOM tree.

**File layout:**

```
src/scripts/
  contact.ts          ← copy-email button (About page)
  gallery.ts          ← photo grid + expand dialog
  hero.ts             ← hero carousel
  navigation.ts       ← mobile menu (hamburger)
  scroll-nav.ts       ← nav scrolled/hero-visible state (BaseLayout)
  test-setup.ts       ← shared Vitest setup (global stubs)
  <name>.test.ts      ← Vitest tests, one per module
```

### TDD for scripts

`openspec/config.yaml` requires TDD for any task that changes behaviour in `src/scripts/*.ts`: write the test first (spec Requirement → `describe`, Scenario → `it`), confirm it fails, then implement. CSS, template, JSON, and config changes skip TDD.

### SOLID principles

Apply **Single Responsibility** and **Dependency Inversion** consistently. The other three (Open/Closed, Liskov, Interface Segregation) apply only when abstractions naturally emerge — do not impose them proactively.

- **S**: Each script module handles one concern. If a script does two distinct things, split it into two functions or files.
- **D**: Scripts receive DOM root elements as parameters. Never query `document` directly in module logic — only at the call site in the `.astro` `<script>` block.

### TypeScript idioms

- `import type` for type-only imports
- `const` by default; `let` only when reassignment is required; never `var`
- Explicit return types on all exported functions
- Non-null assertions (`!`) are permitted **only** at DOM query call sites (component init) — never inside logic
- `interface` over `type` alias for object shapes; `type` for unions and primitives

### Async/await

Use `async/await` for all async operations. Never use `.then()/.catch()` chaining.

**View Transitions exception**: `startViewTransition(callback)` takes a synchronous callback — only `.finished` is awaited:

```ts
// correct
await document.startViewTransition(() => {
  // synchronous state update
}).finished;

// incorrect
document.startViewTransition(() => { ... }).finished.then(() => { ... });
```

### AbortController teardown

Use `AbortController` for all event listeners inside factory functions. Pass `{ signal: ac.signal }` to every `addEventListener` call. The returned teardown function calls `ac.abort()`.

This eliminates the need to store handler references for `removeEventListener` and ensures clean teardown in tests.

### Testing — jsdom limitations

Vitest runs in jsdom (`vitest.config.ts`) with `src/scripts/test-setup.ts` as a shared setup file. It already:

- stubs **`IntersectionObserver`** globally (no-op `observe`/`unobserve`/`disconnect`)
- resets `window.scrollY` to `0` before each test

Other APIs must be mocked per test:

**`HTMLDialogElement.showModal()` / `.close()`** — stub on the element instance:

```ts
const dialog = document.createElement('dialog');
dialog.showModal = vi.fn();
dialog.close = vi.fn();
```

**`navigator.clipboard`** — stub with `vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn() } })`.

**`document.startViewTransition`** — absent in jsdom; `gallery.ts` falls back to a direct update when it's missing.

## Agent skills

### Issue tracker

Issues and specs are tracked in GitHub Issues on `philippelesaux/flplsx.com`, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default triage roles, each label named after its role. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
