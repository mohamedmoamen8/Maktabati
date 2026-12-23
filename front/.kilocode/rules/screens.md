# Screens — Maktabati Frontend Design Reference

No mockup images exist. This file is the visual reference for every screen. Follow it exactly.

## General

- Use a warm paper look on `--bg`.
- Give cards radius 16-20px and a soft shadow: `0 6px 24px rgba(43,33,24,.08)`.
- Style primary buttons with `--primary` background, white text, radius 12px, height 48px.
- Use page padding 48px on desktop, 16px on mobile.
- Wrap rows of books into a grid on small screens.

## Navbar (76px)

- Show the logo mark + brand name, then links: Home, Categories, My Library, My Monthly Report.
- Make the search field 300px wide, radius 12px, with the icon inside it.
- Show the language switcher, then a round 44px avatar with `--primary` background and the first letter of the user's name.

## Home (top to bottom)

1. Continue reading card: white, radius 20px, cover 132x188, gold label "Continue reading", title 32px bold, author, progress bar 8px (gold on `#EFE6D6`), "Page X of Y", button "Continue from page X". Show only if the user has progress.
2. Category chips: height 40px, radius 20px, active chip uses the `--primary` background.
3. "Most read" row: 6 book cards, each with a gold rank badge (1-6) on the cover.
4. "Recommended for you" row: 6 book cards, subtitle "Close to your reading taste".
5. Monthly report banner: `--primary` background, white text, "Your monthly report is ready", "Your reading taste this month is closest to: <author>", gold button "See your report".

## Book Card

- Size the cover 160x230 with radius 10px.
- Render the title 16px bold and the author 14px in `--muted`.
- If there is no cover image, draw a gradient cover with the title in the book font.

## Reader (main screen)

- Use the book's `backgroundUrl` or `themeColor` as the full-screen background, darkened.
- Top bar 72px with white text: back button, centered title + author, font −, font +, theme picker (3 round buttons: white, sepia, dark), page-turn sound toggle, gold "Read to me" button.
- Center a paper card 660x600, background `#FFFDF8`, radius 6px, strong shadow, a soft spine gradient on the binding side (right side in RTL, left side in LTR).
- Put a small chapter-name label, then the page text (Amiri 24px / line-height 2 for Arabic, Lora 21px / 1.9 for English), and the page number at the bottom center.
- Place round 56px previous/next buttons on both sides of the card. In RTL, "next" is on the left.
- Bottom: 6px gold progress bar under the card, "Page X of Y" at the start side, "Bookmark saved automatically" with a check icon at the end side.
- Reader themes: white (`#FFFDF8`), sepia (`#F0E0C0`), dark (`#2B2118` card, light text).
- On mobile: make the card fill the width, move the buttons below the card, collapse the controls into a single menu.

## Book Details

- Show the large cover on the start side with the cover color blurred behind it.
- Show title, author, categories as chips, description, and a big primary button: "Start reading" or "Continue from page X".

## Report

- Author card: name, photo or initial avatar, similarity %.
- Stats row: pages, minutes, books started/finished.
- Top categories as bars.
- Recommended books row.
