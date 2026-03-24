# Rate My CUNY Professor

Rate My CUNY Professor is a Chrome extension that injects Rate My Professors data directly into a college schedule page so students can evaluate instructors without leaving the registration flow.

The current implementation targets CUNY Schedule Builder, but the codebase is intentionally small and easy to fork for other schools with similar pages.

## Features

- Detects instructor names from the schedule page DOM
- Resolves the configured school against Rate My Professors
- Fetches professor ratings, difficulty, review count, take-again percentage, and top tags
- Renders results inline next to instructor listings
- Caches school and professor lookups in `chrome.storage.local`
- Avoids duplicate lookups during a session with in-flight request deduplication

## Current Target

- Schedule site: `https://sb.cunyfirst.cuny.edu/*`
- Default school: `City College of New York`
- Data source: public Rate My Professors GraphQL endpoint

If your college uses a different schedule site or formats instructor names differently, plan on customizing the selectors and parsing rules described below.

## Repository Layout

- `manifest.json`: Chrome extension manifest and permissions
- `background/service-worker.js`: receives page requests, resolves schools, performs caching, and fetches rating data
- `content/content-script.js`: scans the page for instructor fields and requests rating data
- `content/ui.js`: renders inline rating cards into the page
- `api/rmp-api.js`: Rate My Professors GraphQL queries and match scoring
- `storage/cache.js`: local storage settings and cache helpers
- `utils/name-parser.js`: professor name extraction and normalization
- `styles/rating.css`: injected UI styles
- `docs/STORE_LISTING.md`: Chrome Web Store listing draft
- `docs/PRIVACY_POLICY.md`: privacy policy draft

## Local Install

No build step or environment variables are required.

1. Clone or download this repository.
2. Open `chrome://extensions`.
3. Enable `Developer mode`.
4. Click `Load unpacked`.
5. Select the project root folder.

Chrome will load the extension from source.

## How It Works

1. The content script watches the schedule page for DOM changes.
2. Matching instructor elements are collected using the selectors in [`content/content-script.js`](content/content-script.js).
3. Names are cleaned and normalized by [`utils/name-parser.js`](utils/name-parser.js).
4. The background service worker resolves the school and checks cached professor results.
5. Missing records are fetched from Rate My Professors through [`api/rmp-api.js`](api/rmp-api.js).
6. The UI layer renders the returned data inline on the page.

## Customizing For Another College

This project is easiest to adapt when your target system has:

- predictable instructor labels in the DOM
- instructor names rendered as text on the page
- a school that exists on Rate My Professors

Most forks will need changes in these places:

### 1. Update the matched site

Edit `content_scripts[].matches` in [`manifest.json`](manifest.json) so the extension runs on your registration or schedule pages.

### 2. Update DOM selectors

Edit `PROFESSOR_SELECTORS` in [`content/content-script.js`](content/content-script.js) so the content script finds the instructor elements on your site.

If your page uses a different structure, this is usually the first file to change.

### 3. Update school detection

The content script tries to infer the school name from page metadata and falls back to a saved default school.

If your site exposes school context differently, update `detectSchoolName()` in [`content/content-script.js`](content/content-script.js).

### 4. Update the default school

Change `DEFAULT_SETTINGS.defaultSchoolName` in [`storage/cache.js`](storage/cache.js) to your institution.

### 5. Adjust name parsing rules

If instructor names appear with titles, emails, department codes, or multiple instructors in a custom format, update the cleanup and splitting logic in [`utils/name-parser.js`](utils/name-parser.js).

### 6. Restyle the injected UI

If your target site needs a different look or spacing, edit [`styles/rating.css`](styles/rating.css).

## Development Notes

- Source of truth lives in the root folders such as `content/`, `background/`, `storage/`, and `utils/`.
- Generated packaging folders like `dist/` and `zip/` should not be treated as editable source.
- The extension uses Manifest V3 and a module-based background service worker.
- Cached professor lookups currently expire after 7 days.

## Privacy And Data Handling

- The extension reads instructor names already visible on the page.
- It sends school and professor lookup requests to Rate My Professors over HTTPS.
- It stores cache data and settings locally with `chrome.storage.local`.
- It does not include a backend, analytics pipeline, or required secrets.

See [`docs/PRIVACY_POLICY.md`](docs/PRIVACY_POLICY.md) for the current privacy policy draft.

## Open-Source Publishing Checklist

Before making the repository public, confirm the following:

- Remove generated artifacts you do not want versioned.
- Verify `.gitignore` covers local env files and packaging output.
- Add a license file that matches how you want others to use the code.
- Replace personal contact details in docs if you want a project-specific support address.
- Test the unpacked extension once more against the target site.

## Limitations

- This project currently assumes a schedule page structure similar to CUNY Schedule Builder.
- Rate My Professors matching is heuristic and may fail for uncommon names or missing profiles.
- The extension only works for schools that can be resolved on Rate My Professors.
- There is no options page yet for changing the default school in the UI.

## Related Docs

- [`docs/STORE_LISTING.md`](docs/STORE_LISTING.md)
- [`docs/PRIVACY_POLICY.md`](docs/PRIVACY_POLICY.md)
