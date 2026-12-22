# appfocused.com

The Appfocused website, built with [Astro](https://astro.build).

## Working on it

You need Node 22.23.4 or later.

```sh
npm ci
npm run dev      # local server with live reload
npm run build    # type check, then build into dist/
npm run preview  # serve the build
npm run format   # format the source
```

## Where things are

- `src/site.ts`: company details and the main menu
- `src/styles/tokens.css`: colours, spacing and corners from the design system
- `src/styles/global.css`: type, layout, box and button styles
- `src/layouts/Layout.astro`: the frame around every page
- `src/data/blog`: blog articles, one folder each. The folder name is the address

## Deployment

Nothing on `master` deploys automatically. The previous Travis setup, which
emptied the live bucket before each upload, has been removed from it.

The old `develop` branch still has that setup. Do not push to `develop` until
Travis is confirmed to have no access to this repository or the bucket.
