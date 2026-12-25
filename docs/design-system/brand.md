# Brand

## What the site is for

Business owners see my work and contact me. Most arrive on a phone and stay less than a minute.

- Two languages with the same structure: English (default) and European Portuguese.
- One main action on every page: **Start a project**.
- The person who talks to the client is the person who designs and builds the site. Texts are in the first person.

## Content rules

- No prices, monthly fees or delivery times.
- No testimonials, client counts or results that are not real.
- Client work is shown only with permission. Concept projects say so next to their name.
- English uses British spelling. Portuguese follows the current spelling agreement and treats the visitor formally ("o seu site").
- No long dashes and no semicolons in the texts.
- Every text of the site is in `docs/content/en.json` and `docs/content/pt.json`. Do not write new texts without asking.

## Name and symbol

There is no logo in the header. The name `HENRIQUE FIALHO:` in Geist Mono plays that part.

The symbol is the favicon: an H in `#FAFAFA` on the blue ball. It is drawn on a grid of 32 with even measures, so the letter falls on whole pixels at 16px.

| File in `public/` | Where it is seen |
|---|---|
| `favicon.svg` | Browser tabs |
| `favicon.ico` (16, 32, 48) | Browsers without SVG icons |
| `apple-touch-icon.png` (180) | iPhone home screen. A full square with a smaller symbol, because the system rounds the corners |

```html
<link rel="icon" href="/favicon.ico" sizes="32x32" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
```

## Shapes and light

- Everything is dark. Sections are separated by space and light, never by white backgrounds. The open menu is the only light surface.
- One shape repeats: the blue ball. It is behind the portrait, it is the round buttons, it lights up in How I work, it sits behind the form, it closes the page in the footer and it is the zero of the 404 page.
- Glows are radial gradients in `#155EEF` with eased steps and the `grain.png` texture on top. An edge or a band must never be visible.
- The text always sits on solid black or on a surface where the contrast is at least 4.5:1.
