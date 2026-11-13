# Spec Delta

## REMOVED Requirements

### Requirement: Hero carousel renders full-viewport on the home page
**Reason**: The hero no longer shows 5 photos picked at random on each build. The site owner now chooses which photos appear, how many, and in what order.
**Migration**: Replaced by "Hero shows the owner's chosen photos full-viewport on the home page", which keeps the full-viewport scenario unchanged and replaces the random-selection scenario with owner-chosen, ordered photos.

## ADDED Requirements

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

## MODIFIED Requirements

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
