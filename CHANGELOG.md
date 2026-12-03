# Changelog

All notable changes to Simmer are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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

[Unreleased]: https://github.com/lance6x5/meal-planner/compare/v1.0.1...HEAD
[1.0.1]: https://github.com/lance6x5/meal-planner/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/lance6x5/meal-planner/releases/tag/v1.0.0
