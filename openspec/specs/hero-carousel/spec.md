## Purpose

Crossfade carousel at the top of the home page, showing the portfolio photos the site owner has chosen, in the owner's order, each shown whole over a blurred, darkened backdrop of itself, auto-advancing with no user controls, with a gradient scrim for nav legibility. The hero stops just short of the bottom of the screen so the top of the gallery shows below it.

## Requirements

### Requirement: Hero shows the owner's chosen photos at the top of the home page
The home page SHALL display a hero section at the top of the page, above the portfolio grid, containing a crossfade carousel of the portfolio photos the site owner has chosen for the hero, shown in the order the owner chose them. The hero SHALL span the full width and nearly the full visible height, leaving the top of the portfolio grid visible below it on load.

#### Scenario: Hero fills most of the screen on load
- **WHEN** a user loads the home page
- **THEN** the hero section SHALL span the full width of the screen
- **THEN** the hero section SHALL fill the visible height of the screen except for a narrow strip at the bottom

#### Scenario: The top of the gallery shows below the hero
- **WHEN** a user loads the home page on any screen size, including a phone whose browser toolbars are showing
- **THEN** the tops of the first gallery photos SHALL be visible below the hero without scrolling

#### Scenario: Hero shows the owner's chosen photos in order
- **WHEN** a user loads the home page
- **THEN** the hero SHALL show exactly the photos the site owner chose, no more and no fewer
- **THEN** the first photo shown SHALL be the first one the owner chose, and the slides SHALL follow the owner's order

#### Scenario: Hero photos stay the same until the owner changes them
- **WHEN** a user visits the home page again later, and the site owner has not changed the hero selection
- **THEN** the hero SHALL show the same photos in the same order as before, for every visitor

### Requirement: Hero shows each photo whole, inset from the edges
Each hero photo SHALL be shown in full, without cropping, whatever the shape of the photo or the screen. The photo SHALL be inset from every edge of the hero, and the top margin SHALL keep the photo clear of the navigation bar.

#### Scenario: A tall photo on a wide screen is not cropped
- **WHEN** a user on a widescreen display views a hero slide whose photo is taller than it is wide
- **THEN** the whole photo SHALL be visible, from its top edge to its bottom edge

#### Scenario: A wide photo on a narrow screen is not cropped
- **WHEN** a user on a phone held upright views a hero slide whose photo is wider than it is tall
- **THEN** the whole photo SHALL be visible, from its left edge to its right edge

#### Scenario: The photo has a margin on every side
- **WHEN** a user views any hero slide on any screen size
- **THEN** there SHALL be visible space between each edge of the photo and the matching edge of the hero

#### Scenario: The navigation does not cover the photo
- **WHEN** a user views the hero at the top of the home page
- **THEN** the navigation bar and its gradient SHALL sit entirely above the photo, with no part of the photo behind them

#### Scenario: Side margins shrink on narrow screens
- **WHEN** a user views the hero on a phone held upright
- **THEN** the space to the left and right of the photo SHALL be narrower than it is on a widescreen display, so the photo uses most of the screen width

### Requirement: Hero photo sits over a blurred, darkened backdrop of itself
Behind each hero photo, a blurred and darkened copy of the same photo SHALL fill the whole hero. The backdrop SHALL change with its photo, and assistive technology SHALL describe each slide only once.

#### Scenario: The backdrop fills the space around the photo
- **WHEN** a user views a hero slide
- **THEN** the space around the photo SHALL be filled edge to edge with a blurred copy of that same photo, darker than the photo itself, with no blank or solid-colour areas

#### Scenario: Photo and backdrop change together
- **WHEN** the carousel moves from one slide to the next
- **THEN** the photo and its backdrop SHALL fade out together and the next photo and its backdrop SHALL fade in together, so a photo is never shown over another photo's backdrop once the fade is over

#### Scenario: The navigation stays readable over a bright photo's backdrop
- **WHEN** a user views a hero slide whose photo is mostly bright
- **THEN** the white navigation text SHALL remain clearly readable against the backdrop

#### Scenario: Screen readers describe each slide once
- **WHEN** a screen reader user moves through the hero
- **THEN** each slide's photo description SHALL be announced once, and the backdrop SHALL not be announced

### Requirement: Carousel initialises with the first image active
On initialisation, the first image in the carousel SHALL have the `active` class applied immediately. No other image SHALL have `active` at this point.

#### Scenario: First image is active on load
- **WHEN** the hero carousel is initialised
- **THEN** the first image element SHALL have class `active`
- **THEN** no other image element SHALL have class `active`

### Requirement: Carousel auto-advances via crossfade
The carousel SHALL automatically advance through all of its slides in sequence using a crossfade opacity transition every 5000ms, with no user-facing controls. When the hero has only one photo, that photo SHALL stay on screen without fading.

#### Scenario: Slides advance automatically
- **WHEN** a slide has been displayed for 5000ms
- **THEN** the carousel SHALL fade to the next slide in sequence, wrapping from the last slide back to the first

#### Scenario: No user controls are shown
- **WHEN** the hero carousel is displayed
- **THEN** no navigation dots, arrows, or pause controls SHALL be visible

#### Scenario: A single hero photo stays on screen
- **WHEN** the site owner has chosen only one photo for the hero and a user views the home page for longer than 5000ms
- **THEN** that photo SHALL remain fully visible the whole time, with no fade out or flicker

### Requirement: Gradient scrim ensures nav readability
The hero SHALL display a dark gradient overlay across the top portion of each image so that white navigation text is legible regardless of image brightness.

#### Scenario: Scrim is present over bright images
- **WHEN** a bright image is displayed in the hero
- **THEN** a dark-to-transparent gradient SHALL be visible at the top of the hero, ensuring sufficient contrast for white nav text

### Requirement: Hero images are served as optimized WebP at 1400px
Hero images SHALL be generated at build time as WebP files at 1400px width, separate from the 400px thumbnail pass used by the portfolio grid.

#### Scenario: Hero images are optimized at build
- **WHEN** the site is built
- **THEN** each hero candidate image SHALL have a corresponding 1400px WebP file in `/_astro/`
