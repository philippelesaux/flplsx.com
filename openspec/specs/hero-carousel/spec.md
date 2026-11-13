## Purpose

Full-viewport crossfade carousel on the home page, showing the portfolio photos the site owner has chosen, in the owner's order, auto-advancing with no user controls, with a gradient scrim for nav legibility.

## Requirements

### Requirement: Hero shows the owner's chosen photos full-viewport on the home page
The home page SHALL display a full-viewport (100vh) hero section above the portfolio grid, containing a crossfade carousel of the portfolio photos the site owner has chosen for the hero, shown in the order the owner chose them.

#### Scenario: Hero fills the viewport on load
- **WHEN** a user loads the home page
- **THEN** the hero section SHALL occupy the full viewport height (100vh) and full width

#### Scenario: Hero shows the owner's chosen photos in order
- **WHEN** a user loads the home page
- **THEN** the hero SHALL show exactly the photos the site owner chose, no more and no fewer
- **THEN** the first photo shown SHALL be the first one the owner chose, and the slides SHALL follow the owner's order

#### Scenario: Hero photos stay the same until the owner changes them
- **WHEN** a user visits the home page again later, and the site owner has not changed the hero selection
- **THEN** the hero SHALL show the same photos in the same order as before, for every visitor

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
