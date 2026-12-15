# resolveApiRoute

Finds an API route for a site. The site's own route wins over the shared one.

With `config.apiSiteFallback` (`{ [requestSite]: fallbackSite }`), a request site with no route of its own falls back to `fallbackSite`'s `api/routes` route, but only when that route's `_info.publishDocs` is an array that includes `fallbackSite`. Order: the request site's route, then the fallback site's published route, then the shared route.

Returns `{ site, index, indexPath, info, specific, siteSpecificRoute, genericRoute }`.

- `site`: the site whose route was found (the fallback site when the fallback won, otherwise the requested site).
- `index`: the imported `index.js` module, or `null` when neither the site route nor the shared route exists, and also `null` when `infoOnly` is true.
- `indexPath`: path to the winning `index.js`, or `null` if none exists. Still set when `infoOnly` is true.
- `info`: the default export of the winning `_info.js`, or `null`.
- `specific`: `true` when a site route (including a fallback site route) won, `false` when the shared route won or nothing was found.
- `siteSpecificRoute` / `genericRoute`: the candidate `index.js` paths (site first, then shared).

`infoOnly: true` reads `_info.js` without importing `index.js`.