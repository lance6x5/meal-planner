<p align="center"><img src="public/logo.svg" alt="Simmer logo" width="360"></p>

# Simmer

**Plan the week. Shop once.**

![Visits](https://abacus.jasoncameron.dev/get/lance6x5.github.io/meal-planner/shield)

A **Silverlight DevTech** project · © 2026 Silverlight DevTech. Source-available under the [PolyForm Noncommercial License 1.0.0](LICENSE.md).

More apps: https://lance6x5.github.io/

Simmer (repo: `meal-planner`) is a meal planner, recipe box and grocery list in one. Plan the week's breakfasts, lunches, dinners and snacks, keep your family recipes, and get one merged grocery list, grouped by aisle, that works offline in the store.
It runs entirely in your browser (React + Vite), is hosted on GitHub Pages, and needs no account. Nothing is uploaded.

**Live app:** https://lance6x5.github.io/meal-planner/

## Features

- **Recipe box.** Title, servings, prep and cook time, ingredients (quantity, unit, item and note), steps with optional sections, tags, notes, source and an optional photo (resized on your device and stored locally). Search by name, ingredient or tag, filter by tag, sort, favourites, duplicate, delete.
- **Three ways to add a recipe:**
  - type it, one ingredient per line (`1 ½ cups flour, sifted`; `# For the sauce` starts a section), with a live view of how each line was understood;
  - **paste recipe text** from anywhere: Simmer finds the title, servings, times, the ingredient list and the steps, with or without “Ingredients” / “Method” headings;
  - **paste a page's HTML source or JSON-LD** (or open a saved page): Simmer reads the page's schema.org `Recipe` data, including `@graph` arrays, `@type` arrays, nested `mainEntity`, `HowToStep` / `HowToSection` / `ItemList` instructions, HTML instruction strings, any `recipeYield` shape and ISO 8601 durations like `PT1H30M`.
  - Why no "paste a link"? A static site has no server, and browsers don't let one website read another's pages, so Simmer explains this in the app and offers the paste route instead.
- **Scale and convert.** Change servings and every quantity scales (shown as friendly fractions: 1 ⅓ cups). Switch a recipe between as-written, metric and US units; oven temperatures in the steps convert too. Tick off ingredients while you cook, and turn on **Keep screen on** so the screen doesn't dim (in browsers that support it). Print a clean recipe card.
- **Weekly plan, laid out like a kitchen calendar.** Breakfast, lunch, dinner and snacks for 7 days, each meal a magnet. On a computer the whole week is one wall calendar; on a phone a strip of the seven days (with a dot for each planned meal) opens one day at a time. Drag recipes in from the recipe tray (mouse), or tap a recipe and then a meal's **+** (touch and keyboard). Drag meals between days, or tap a meal to set its servings, mark it as **leftovers** (not shopped for), "Plan leftovers tomorrow", **Move to** another day and meal, or take it off the plan. Add free-text meals ("Eat out"), **Repeat last week**, clear a week, print the plan. Removing a meal, clearing or replacing a week can be undone for a few seconds. Week starts on Monday, Sunday or Saturday.
- **Grocery list** generated from the week's plan:
  - each recipe is scaled to its planned servings, and duplicates are **merged across recipes with unit normalisation** (volumes add up in ml, masses in g, and counts like cloves or cans by name), then shown in friendly units (3 tsp → 1 tbsp, 600 ml + 0.9 l → 1.5 l) in your preferred US or metric units;
  - **grouped by aisle** in your store's order. Aisles are editable (reorder, add, remove), and any item can be moved to another aisle, which Simmer remembers;
  - **pantry staples** you always have are left off (with a "Left off" list and "Need it" to bring one back);
  - add your own items (comma-separated works), **big tap targets** to tick items off, a running **basket count** ("18 of 61 in the basket") with an "All done" stamp at the end, "Hide ticked", "Clear ticked" (with Undo);
  - built for **one hand in a store**: full-width rows, and the add box, Hide ticked and Share buttons in a bar at the bottom of the screen, above the phone tab bar;
  - **works fully offline** (installable PWA; ticks are saved on the device as you go);
  - **share** the items still to get as plain text (system share sheet or clipboard) or as a link whose list is compressed into the URL hash with lz-string. The hash is never sent to a server; the recipient opens it in Simmer (even offline, once cached), can tick items off or add them to their own list. Print the list too.
- **Your data:** IndexedDB storage (localStorage fallback), JSON export (optionally with photos) and import (add the backup's recipes to yours, or replace everything), "Reset all data" with a confirmation step, and 10 original sample recipes plus a "Try a sample week" button.
- **Installable PWA** with an **Install app** button in the header (only when the browser can install it; iPhone and iPad get Add to Home Screen steps). Mobile-first (works at 375 px) with a bottom tab bar on phones, light and dark mode, keyboard navigation, visible focus, 44 px touch targets, AA contrast and reduced motion.
- **Look:** a 1950s two-colour cookbook (turquoise and cherry on cream, halftone shading, gingham bands, small spot drawings), with a night-kitchen dark theme. The fonts (Yeseva One and Mukta, SIL Open Font License) are bundled in `public/fonts/` and cached for offline use; nothing is loaded from other sites.

## Privacy & analytics

Your recipes, photos, meal plans, grocery lists and pantry never leave your device. There's no backend and no uploads, and Simmer never fetches other websites: recipes come in only when you paste them.

The only outside request is an anonymous visit counter, shown in the app footer:

- One anonymous page-load count per browser session, via the open-source [Abacus](https://github.com/JasonLovesDoggo/abacus) counter. Later loads in the same session only read the total.
- The request is always the same fixed URL (`/hit/lance6x5.github.io/meal-planner`). It **never** includes recipes, plans, lists, pantry items or photos. It is sent without cookies or credentials and with `referrerPolicy: no-referrer`. No cookies are set and no personal data is stored.
- [Do Not Track](https://developer.mozilla.org/docs/Web/HTTP/Headers/DNT) and [Global Privacy Control](https://globalprivacycontrol.org/) are respected (nothing is counted), and local development is never counted.
- Like any web request, the call reveals your IP address to the counter service.
- The count is approximate (it includes bots and is not unique visitors) and public (see the badge above).
- The production Content Security Policy allows network connections only to the site itself and `https://abacus.jasoncameron.dev`, and the service worker never caches the counter.

Shared list links contain the list itself (compressed into the part after `#`, which browsers don't send to servers). Anyone with the link can read the list, so share it like you'd share a text message.

## Feedback & issues

Found a bug or have an idea? Use the **Feedback** menu in the app footer, or go to the [Issues page](https://github.com/lance6x5/meal-planner/issues):

- [Report a bug](https://github.com/lance6x5/meal-planner/issues/new?template=bug_report.yml)
- [Request a feature](https://github.com/lance6x5/meal-planner/issues/new?template=feature_request.yml)

The in-app links open a pre-filled GitHub issue form. They include only the app version and your browser, never your recipes or lists. A free GitHub account is required. See [CONTRIBUTING.md](CONTRIBUTING.md) for how issues are triaged.

## Versioning

Simmer follows [Semantic Versioning](https://semver.org/):

- **MAJOR**: a breaking data or schema change (e.g. saved data or backup files need migration).
- **MINOR**: new features.
- **PATCH**: bug fixes.

The current version is shown in the app footer. All changes are listed in [CHANGELOG.md](CHANGELOG.md).

## Local development

```bash
npm install
npm run dev       # http://localhost:5173/meal-planner/
npm test          # Vitest unit tests
npm run build     # production build into dist/
npm run preview   # serve the production build locally
```

## Deployment (GitHub Pages)

`.github/workflows/deploy.yml` runs on every push to `main` (and by hand via workflow_dispatch): `npm ci`, `npm test`, `npm run build`, then `actions/configure-pages`, `actions/upload-pages-artifact` and `actions/deploy-pages`.

**One-time setup:** Repo Settings → Pages → Source: **"GitHub Actions"**.

If you fork under a different name, change `base` in `vite.config.js` and `start_url` / `scope` in the PWA manifest to `/<your-repo-name>/`.

## Project structure

```
src/lib/        pure logic: units (conversion, fractions), ingredients (parsing, scaling, item keys), duration (ISO 8601),
                html, jsonld (schema.org Recipe), recipeText (pasted text), recipe, plan (weeks, leftovers, repeat),
                grocery (merge, aisles, pantry), aisles, share (lz-string links), seed (10 sample recipes),
                state, db (IndexedDB), backup, photo, feedback, visits, wakeLock (keep screen on)
public/fonts/   bundled WOFF2 fonts (see THIRD-PARTY-NOTICES.md)
src/components/ React views: PlanPage (calendar, day strip, meal sheets), RecipesPage, RecipeView, RecipeEditor, ImportPage,
                GroceryPage (list, pantry, aisles), SharedList, DataPage, Header, Footer, FeedbackMenu, VisitCounter,
                StudioCredit, icons (interface icons and two-colour spot drawings)
tests/          Vitest unit tests + fixtures/ (original JSON-LD and HTML recipe pages)
```

Tests cover ingredient parsing, recipe text parsing, JSON-LD parsing (with fixtures for `@graph`, top-level arrays, `@type` arrays, HTML instructions, `ItemList`/`ListItem`, `HowToSection` and a page without JSON-LD), ISO 8601 durations, scaling, unit conversion, grocery list merging, aisles and pantry, plan edits, "repeat last week" and the day strip, basket progress, keep screen on, share links, state, backups, feedback URLs and the visit counter.

## License

Simmer is **source-available**, not open source in the OSI sense. It is licensed under the [PolyForm Noncommercial License 1.0.0](LICENSE.md) (SPDX: `PolyForm-Noncommercial-1.0.0`).

- **Free for noncommercial use:** personal, educational, research, nonprofit and other noncommercial use is allowed under the license terms.
- **Commercial use needs a separate license:** this includes selling it, hosting it as a paid service, or using it inside a business product. Commercial licenses are available from Silverlight DevTech; to ask, open a [GitHub issue on this repo](https://github.com/lance6x5/meal-planner/issues).
- **Redistribution:** anyone who shares a copy must keep [LICENSE.md](LICENSE.md) and its `Required Notice:` line.

Third-party dependencies keep their own licenses (see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)). The 10 sample recipes, the logo and the test fixtures are original works of Silverlight DevTech.

## Trademarks

Simmer and its logo are trademarks of Silverlight DevTech. The license covers the code only, not the names or logos, so forks must use a different name and logo.
