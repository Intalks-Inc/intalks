# intalks.com

The website of Intalks Inc.: PartSmith, NightLoom, Version and HQ10. A static page for GitHub Pages
(`CNAME` points it at intalks.com). No build step.

- `index.html`, `styles.css`, `site.js`: the page. `site.js` draws the moving background
  (a loom of threads that changes with each section) and runs the contact form.
- `assets/intalks.svg`: the Intalks signature as SVG symbols (`sig`, `url`, `logo`).
  `assets/intalks-logo.svg` (brand blue) and `assets/intalks-logo-white.svg` are the logo on its own.
- `assets/*-devices.*`: the product pictures, with transparent backgrounds.
- `fonts/bricolage.woff2`: Bricolage Grotesque, under the SIL Open Font License (`fonts/OFL.txt`).

To look at it locally: `python3 -m http.server` in this folder, then open http://localhost:8000.

© 2026 Intalks Inc. All rights reserved.
