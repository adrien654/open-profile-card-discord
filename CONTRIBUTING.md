# Contributing

Run the project locally with `npm run dev` (see the README). There is nothing to build.
Run `npm test` before sending a change: it needs no dependency and uses its own temporary database.

## Fix or add a translation

The code is written in English. `public/i18n/<language>.json` maps each English text to its translation:

```json
"Your links ({0} / 30)": "Vos liens ({0} / 30)"
```

- Keep the English key and the `{0}`, `{1}` markers. Their order can change.
- `public/i18n/card-<language>.json` holds the few texts visitors see on the card.
- To add a language, copy the two `fr` files, translate them, and add the language to `LANGS` in `public/js/i18n.js`.
- Run `npm run i18n`: it lists missing texts and broken markers.

## Add an option

1. Add its choices, default value and validation in `public/js/schema.js`.
2. Use it in `render.js` (or `extras.js`, `frames.js`, `particles.js`) and `public/css/profile.css`.
3. Show it in the right panel of `dashboard.js`, in English, and add the text to the language files.

Animate only `transform` and `opacity` where possible, and respect `prefers-reduced-motion`.
