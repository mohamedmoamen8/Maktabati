# Design — Maktabati Frontend

- Define CSS variables in `src/styles.css`: `--bg #FAF6EF`, `--surface #FFFFFF`, `--primary #7A4B2A`, `--accent #C9973F`, `--text #2B2118`, `--muted #6B5A4A`, `--border #E3D8C6`, `--dark-bg #1B1612`.
- Load Google Fonts: Cairo (UI), Amiri (Arabic book text), Lora (English book text), Aref Ruqaa (Arabic brand name only).
- Show the brand as logo mark (`src/assets/logo/logo-mark.svg`, `logo-mark-light.svg` on dark backgrounds, `app-icon.svg` for the squircle icon) next to real text: "مكتبتي" in Aref Ruqaa bold (Arabic), "MAKTABATI" in Lora bold with wide letter-spacing (English). Never render the brand name as an image.
- Copy the logo files into `src/assets/logo/` and favicon files (`favicon.svg`, `favicon.ico`, `apple-touch-icon.png`) into `public/`, linked in `index.html`.
- Reader themes: white, sepia, dark. Save the choice in localStorage.
- Build mobile-first. Keep touch targets at least 44px. Use skeleton loaders instead of spinners.
- Use real `<button>` and `<a>` elements. Give icon-only buttons an `aria-label`.
- Keep visual reference mockups in `.design-assets/` only. Never use the zip or `.design-assets/` at runtime.
