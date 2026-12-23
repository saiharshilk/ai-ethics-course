# Library website source

Edit the text in `site/src/content/site.ts`, then run this from `site/`:

```bash
npm ci && npm run build && npm run check:links && rm -rf ../../library && cp -r dist ../../library
```

`make-script-page.cjs` turns `teaching-script.md` into `site/public/teaching-script.html`.
