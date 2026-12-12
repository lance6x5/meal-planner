# Third-party notices

Simmer's own code, logo, icons, the 10 sample recipes (`src/lib/seed.js`), the test fixtures and all text are
original works of Silverlight DevTech (see [LICENSE.md](LICENSE.md)).

Simmer is built with these open-source packages, which keep their own licenses:

- **React** and **React DOM**, MIT License, Copyright (c) Meta Platforms, Inc. and affiliates. <https://github.com/facebook/react>
- **lz-string** by Pieroxy, MIT License. <https://github.com/pieroxy/lz-string> (compresses shared grocery-list links)
- Build and test tools (not shipped in the app): Vite, @vitejs/plugin-react, vite-plugin-pwa / Workbox and Vitest, each
  under the MIT License.

## Fonts

Simmer bundles these typefaces in `public/fonts/` (Latin subset, WOFF2, from the `@fontsource` packages, version 5.3.1)
and serves them itself, so no font is ever fetched from another site. Both are licensed under the
[SIL Open Font License 1.1](https://openfontlicense.org/).

| File | Family and weight | SHA-256 |
| --- | --- | --- |
| `yeseva-one-latin-400-normal.woff2` | Yeseva One 400, Copyright 2012 The Yeseva One Project Authors | `593184b5936b6c88f68a1ac5d03e1e505478de7f61caaa2f8377a50a804c211b` |
| `mukta-latin-400-normal.woff2` | Mukta 400, Copyright 2014 Girish Dalvi, Ek Type | `510168c767781af2e91c8c62b29baef5673b3b00445e9ab97fc2d0cdc99fd8c3` |
| `mukta-latin-600-normal.woff2` | Mukta 600, Copyright 2014 Girish Dalvi, Ek Type | `1e86a6af02aed7cee7e326ba92128aa3f738f1e92f17cd3726757819a420b2fe` |
| `mukta-latin-700-normal.woff2` | Mukta 700, Copyright 2014 Girish Dalvi, Ek Type | `1907b5bc922c15f4eb0543ea00704cb366745b913656dd3264d5e6db03e1e276` |

## Visit counter

The anonymous visit counter is the hosted [Abacus](https://github.com/JasonLovesDoggo/abacus) service; no Abacus code
is bundled.
