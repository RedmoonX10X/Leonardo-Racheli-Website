# Leonardo-Racheli-Website

My personal website. Plain HTML, CSS and JavaScript, no build step.

- The site root is the repository root (`index.html`).
- Hosted on Cloudflare, which redeploys automatically on every push to `main`.
- Source of truth while editing: the `website-upgraded/` folder on Leonardo's Mac.

## Italian version

- The pages in `it/` are generated. Do not edit them by hand: edit the English page, then run `python3 i18n/build.py`.
- Translations live in `i18n/it.json` (English text → Italian text; `null` means the text stays the same). The script lists any English text that has no translation yet.
- Texts created by JavaScript (tool descriptions, buttons in pop-ups) are in `js/it.js`.
