# Talent Atlas

[**Open the live demo**](https://hyx21539.github.io/talent-atlas/)

A small organization asked me to build a directory to introduce local talent. This portfolio edition recreates the discovery workflow with 12 fictional people, their skills and examples of their work.

![A directory showing a cartographer’s project, a list of people and a breakdown by town](docs/preview.png)

## Try it

Open `index.html` directly, or run `python3 -m http.server 8000 --bind 127.0.0.1` and visit [localhost](http://127.0.0.1:8000).

1. Search for **GIS**. Two people in Westhaven match. Searching for **GIS urban** narrows the list to Ava Stone.
2. Save her profile, clear the filters and select **Saved**. Refresh the page and select **Saved** again.
3. Choose a different town. The count, profile and chart all switch to the empty state together.

## Design decisions

- **One filtered list.** The list, selected profile and chart all use the same result set. If a filter removes the selected person, the first remaining profile takes its place.
- **Search by word prefix.** A substring search for GIS also returned a marine biologist. Matching the beginning of each word avoids that false positive and keeps terms like C++ searchable.
- **Write before updating the UI.** The browser stores only the IDs of saved profiles. If a write fails, the previous selection stays visible and the page reports the error. A malformed saved list does not block browsing.

The original project used Capacitor and SQLite for Android, spreadsheet imports and geographic charts. This independent browser demo uses plain JavaScript and CSS. It includes no client records, private source files, map assets, external services or analytics.

## Tests

Run `node --test` with Node.js 22 or later. The tests cover search, combined filters, counts, bookmark persistence and storage failures. No package installation is required.
