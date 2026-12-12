# Catalog previews

`previews.html` holds one scene per plugin; `render.cjs` turns them into `plugins/<id>/preview.png` (English),
1600×1000.

```sh
npx electron previews/render.cjs            # all plugins
npx electron previews/render.cjs telegram   # one
```

Rules: neutral dark base (the images must fit every app style), the accent is the service's own color, few and
large elements (the card shows the image at about 320 px wide), radius 6 px.

Font: Inter (SIL Open Font License, see `fonts/LICENSE-Inter.txt`).
