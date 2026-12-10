# Christopher Ramessar — portfolio

A static GitHub Pages portfolio covering application support, technical operations leadership, software projects, and practical AI.

## Run locally

```sh
python3 -m http.server 8080
```

Open `http://localhost:8080`. There is no package install or build step. `index.html` contains the page, styles, and progressive enhancements. The font is loaded from Google Fonts, with system fallbacks.

## Update the content

- **Experience and scope:** edit the hero, experience cards, and capability sections in `index.html`. Keep employment titles and dates aligned with the resume.
- **Projects:** each `article.project` has a stable `id` and space-separated `data-category` values (`support`, `ai`, or `tools`). The filter count is calculated from the cards.
- **Project status:** label prototypes and forks accurately. Car Pay Clear's Vercel deployment was paused when checked on December 10, 2026; restore a live link only after verifying it works.
- **Resume:** replace the files in `assets/`, then update the displayed revision date. The public resume uses email and professional profile links as contact details.
- **Case study:** the account-linking investigation describes a diagnostic workflow. The Linkline comparison is a labeled fictional demo scenario, not a production screenshot or customer data.

## Before publishing

Check desktop and mobile layouts, project filters, the mobile menu (including Escape and keyboard focus), section links, and both resume downloads. Verify content remains available with JavaScript disabled. Respect reduced-motion settings. Check public repository links and project availability before changing their labels.

The page has no analytics, contact form backend, or runtime application dependencies. GitHub Pages serves the repository root.
