# Chrome Web Store Listing Draft

Last updated: March 15, 2026

## Title

Rate My CUNY Professor

## Summary

See Rate My Professors ratings directly on CUNY Schedule Builder while reviewing classes and instructors.

## Description

Rate My CUNY Professor adds Rate My Professors data directly into CUNY Schedule Builder so you can evaluate classes without leaving your schedule.

What it does:

- Detects instructor names on `sb.cunyfirst.cuny.edu`
- Looks up matching professors for the selected school
- Shows rating, difficulty, review count, take-again percentage, and top tags inline
- Links directly to the matching Rate My Professors profile
- Caches results locally to reduce repeat lookups

What it does not do:

- It does not modify enrollment, registration, or official CUNY records
- It does not require an account
- It does not collect analytics or sell user data

Notes:

- Works on CUNY Schedule Builder pages at `https://sb.cunyfirst.cuny.edu/*`
- Uses publicly available Rate My Professors data
- Not affiliated with, endorsed by, or sponsored by CUNY or Rate My Professors

## Category

Productivity

## Privacy Tab Answers

### Single Purpose

Show Rate My Professors ratings inline on CUNY Schedule Builder pages so users can evaluate instructors while building a schedule.

### Permissions Justification

- `storage`: Saves cached lookup results and the extension's school setting locally on the user's device.
- `https://www.ratemyprofessors.com/*`: Fetches school and professor rating data from Rate My Professors.
- `https://sb.cunyfirst.cuny.edu/*`: Reads instructor names on the Schedule Builder page and renders the rating overlay in place.

### Remote Code

No. The extension fetches remote data from Rate My Professors but does not download or execute remote code.

### Data Usage Disclosure

The extension handles instructor names shown on Schedule Builder pages, school context needed for lookups, and locally cached rating results/settings. Data is used only to fetch and display professor ratings inside the page and is stored locally in Chrome extension storage. The extension does not sell user data.

## Submission Notes

- Use at least 1 screenshot and preferably 3 to 5.
- Chrome Web Store screenshots must be `1280x800` or `640x400`.
- Provide a hosted URL for `docs/PRIVACY_POLICY.md` or equivalent HTML page before submitting.
- Include support contact information in the listing and privacy policy before publishing.


