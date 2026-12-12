# Changelog

All notable changes to Simmer are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.1.0] - 2026-12-11

### Changed

- **A new look: a 1950s cookbook printed in two colours.** Turquoise and cherry red on cream paper, with halftone-dot shading, gingham bands, small two-colour drawings (pots, whisks, carrots, loaves) in place of letters and symbols, and a night-kitchen dark theme in deep teal-black with cream and cherry. Headings are set in Yeseva One and everything else in Mukta; both fonts are bundled with the app, so nothing is downloaded from other sites and they work offline.
- **The meal plan is a kitchen calendar.** On a computer the whole week fits on one screen: days across, breakfast, lunch, dinner and snacks down the side, and each meal a magnet (cherry for recipes, turquoise for leftovers, an open ring for meals without a recipe). Today's column is shaded.
- **One day at a time on phones.** A strip of the seven days sits above the plan, with a dot for each meal already planned, so you can see the gaps at a glance and open a day instead of scrolling past 28 empty slots.
- **Tap a meal to change it.** Each magnet opens a small sheet with servings, leftovers, "Plan leftovers tomorrow", "Open recipe" and a new **Move to** day and meal, so meals can be moved without dragging (keyboard and touch too). The sheet closes with Esc or a tap outside.
- **The grocery list is a notepad sheet** torn from the pad, with ruled lines, a drawing for each aisle, how many items are left in each aisle, a cherry tick that draws itself in, and a crossed-out line through what's in the basket.
- **Undo instead of "Are you sure?"** Taking a meal off the plan, clearing the week, repeating last week over a planned week, clearing ticked items and marking an item as "I have this" now show an Undo button for a few seconds.
- Clearer wording: "Data" in the menu is now "Settings", "Edit aisles & pantry" is "Move aisles & pantry", and empty pages say what will appear there and offer the next step (for example "Try a sample week" or "Show all recipes" after a search finds nothing).
- The app icon, favicon and logo are redrawn in cherry and turquoise, with a gingham band on the home-screen icon.
- Recipes without a photo show a drawing that suits the dish (a bowl for soups and noodles, a fish for salmon, a muffin for baking) on a halftone plate.
- Larger touch targets throughout (44 px or more), visible focus rings in both themes, and every animation is switched off when your device asks for reduced motion.

### Added

- **Keep screen on** while a recipe is open, so the screen doesn't dim while you cook. Shown only in browsers that support it; the screen can sleep again as soon as you turn it off or leave the recipe.
- **Basket progress** on the grocery list: "18 of 61 in the basket · 43 to get" with a bar that fills as you tick, and an "All done" stamp when everything is in the basket.
- Unit tests for the day strip counts, basket progress and keep-screen-on.

### Tooling

- The service worker now also caches the bundled fonts. `THIRD-PARTY-NOTICES.md` lists each font file with its SHA-256 and licence (SIL Open Font License 1.1).

## [1.0.1] - 2026-12-02

### Security

- Closed GHSA-g3hv-75wg-m249 in the development-only `minimatch` dependency (vulnerable >=7.0.0 <11.0.1), which arrives through `vite-plugin-pwa` → `workbox-build` → `glob`. An npm `overrides` entry moves `workbox-build`'s `glob` from 11.1.0 to 14.0.7, which depends on the patched `minimatch` 11 line (11.0.10). This also clears the `glob` advisory GHSA-3g3m-2fjr-6pw4 (vulnerable 9.0.0–13.0.6). Forcing `minimatch` 11 under `glob` 11 was tried and rejected because it silently emptied the service worker precache. Build and test tooling only; nothing in the shipped app changes, and `npm audit` now reports 0 vulnerabilities.

## [1.0.0] - 2026-11-27

### Added

- Recipe box: title, servings, prep/cook time, ingredients (quantity, unit, item, note) with sections, steps with sections, tags, notes, source, favourites and an optional photo resized on the device and stored in IndexedDB. Search, tag filter, sort, duplicate and delete.
- Recipe entry by typing (one ingredient per line, parsed live), by pasting recipe text (heuristic parser for titles, servings, times, ingredients and steps, with or without headings), or by pasting a page's HTML source / JSON-LD or opening a saved page (schema.org `Recipe`: `@graph`, `@type` arrays, nested `mainEntity`, `HowToStep`, `HowToSection`, `ItemList`/`ListItem`, HTML instruction strings, any `recipeYield` shape, ISO 8601 durations). The app explains why links can't be fetched without a server.
- Servings scaling with friendly fractions, metric / US unit conversion (including oven temperatures in steps), ingredient tick-off while cooking and print-friendly recipe cards.
- Weekly meal plan (breakfast, lunch, dinner, snacks): drag recipes in from a recipe tray or tap-to-place, move meals by dragging, servings per meal, free-text meals, leftovers marker and "Plan leftovers tomorrow", "Repeat last week", clear week, print, and a choice of Monday, Sunday or Saturday week start.
- Grocery list generated from the week's plan: scaled per meal, duplicates merged across recipes with unit normalisation, friendly units in US or metric, grouped by editable aisles in store order with per-item aisle overrides, pantry staples excluded, manual items, big one-handed tap targets with a bottom action bar, check-off, "Hide ticked", "Clear ticked", print, and sharing as text or as a link (list compressed into the URL hash with lz-string) with a shared-list view.
- Ten original sample recipes and a "Try a sample week" button.
- JSON export (optionally with photos) and import (merge recipes or replace everything), "Add missing samples", and "Reset all data" with confirmation.
- Installable, offline-capable PWA with an "Install app" button in the header (shown only when the browser can install it; iPhone and iPad get Add to Home Screen steps); bottom tab bar on phones; light and dark mode.
- Branding: Simmer logo (a steaming pot with a herb leaf on the lid), favicon, PWA icons (192, 512, maskable, Apple touch) and a paprika, saffron and herb-green palette.
- In-app Feedback menu that opens pre-filled GitHub issue forms (bug report and feature request), plus CONTRIBUTING.md with the triage flow.
- Anonymous visit counter in the footer via [Abacus](https://github.com/JasonLovesDoggo/abacus): one hit per session, never sends recipes, plans or lists; skipped on localhost and when Do Not Track or Global Privacy Control is on; never cached by the service worker. The production Content Security Policy allows connections only to the site itself and the counter.
- Studio credit in the footer (Silverlight DevTech mark, copyright, license link, "More apps" link to https://lance6x5.github.io/), `LICENSE.md` (PolyForm Noncommercial 1.0.0), README License and Trademarks sections, and THIRD-PARTY-NOTICES.md.
- Unit tests for ingredient parsing, recipe text parsing, JSON-LD parsing (with original fixtures), durations, scaling, unit conversion, grocery list merging, aisles, plan edits, share links, state, backups, feedback URLs and the visit counter.

[Unreleased]: https://github.com/lance6x5/meal-planner/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/lance6x5/meal-planner/compare/v1.0.1...v1.1.0
[1.0.1]: https://github.com/lance6x5/meal-planner/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/lance6x5/meal-planner/releases/tag/v1.0.0
