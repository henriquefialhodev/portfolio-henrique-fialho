# Tokens

## Colours

| Token | Value | Use |
|---|---|---|
| `black` | `#0A0A0A` | Page background |
| `surface` | `#141619` | Cards, questions block |
| `line` | `#262A31` | Dividers, progress track |
| `line-strong` | `#5B6470` | Borders of tags and fields |
| `dim` | `#6B7582` | Inactive titles, 3:1 or more over the blue light |
| `muted` | `#949DAA` | Secondary text on dark |
| `soft` | `#E2E5E9` | Body text on dark |
| `white` | `#FAFAFA` | Titles, main text on dark, open menu background |
| `blue` | `#155EEF` | Main button, ball, accents on light |
| `blue-light` | `#5B9DFF` | Accent word, labels and links, on dark only |
| `blue-deep` | `#0A3BA8` | Dark end of gradients |
| `blue-mid` | `#0C46BE` | Middle of gradients |
| `blue-bright` | `#3B82F7` | Light end of gradients |

| Gradient | Value |
|---|---|
| Round button | `linear-gradient(180deg, #0A3BA8 0%, #155EEF 52%, #3B82F7 100%)` |
| Ball | `linear-gradient(120deg, #155EEF 10%, #5B9DFF 95%)` |
| Page change | `linear-gradient(160deg, #0C46BE, #155EEF 45%, #5B9DFF)` |
| Glow | `radial-gradient` of `21,94,239` with alpha multiplied by 1, .86, .6, .33, .15, .045, 0 at 0, 18, 36, 54, 70, 85, 100% |

`#5B9DFF` is not readable on light. `#E2E5E9` is not readable on the blue ball, use `#FAFAFA` there.

## Type

| Font | Weights | Use |
|---|---|---|
| Host Grotesk | 600, 700 | 700 for section titles, 600 for the hero title and names |
| DM Serif Display Italic | 400 | Only the accent word of a title, in `blue-light`, or in white on the blue ribbon, at 1.08em |
| Manrope | 400 to 700 | Body text and buttons |
| Geist Mono | 400 to 600 | Name in the header, labels, numbers |

The fonts are served by the site itself, in WOFF2, with only the weights in the table.

| Style | Phone | Tablet | Desktop | Letter spacing | Line height |
|---|---|---|---|---|---|
| Hero title | 42 | 86 | 72 | -0.035em | 0.98 |
| Section title | 52 to 60 | 96 to 112 | 112 | -0.035em | 0.88 |
| Greeting in About me | 26 | 34 | 38 | -0.03em | 1.15 |
| Service page title | 44 to 68 | 92 to 124 | 88 to 148 | -0.035em | 0.9 |
| Service name in the list | 38 | 60 | 72 | -0.035em | 1 |
| Step name | 34 | 50 | 56 to 60 | -0.035em | 1 |
| Service name in the ribbon | 36 | 46 | 52 | -0.035em | 1 |
| Quality in the ribbon | 20 | 25 | 28 | -0.025em | 1 |
| Lead | 18 | 20 to 21 | 20 to 22 | 0 | 1.55 |
| Body | 17 | 18 to 20 | 18 to 20 | 0 | 1.55 |
| Label | 13 to 14 | 15 | 15 | 0 to 0.06em | 1.4 |
| Tag | 14 | 14 | 14 | 0 | 1.43 |

Sizes are in px at the design widths. Use `rem` and `clamp()` between them. Nothing is smaller than 13px.

## Space and widths

| | Phone | Tablet | Desktop |
|---|---|---|---|
| Design width | 390 | 820 | 1440 |
| Side margin | 20 | 40 | 64 |
| Top of a section | 80 to 88 | 96 | 120 to 144 |

- Phone up to 699px, tablet from 700px, desktop from 1100px.
- The content stops growing at 1312px and stays centred. Backgrounds and ribbons fill the whole width.
- Nothing scrolls sideways from 320px up.

## Radius

| Element | Radius |
|---|---|
| Buttons, tags | 999px |
| Drawing of a service | 16px |
| Project card | 28px desktop, 20px phone |
| Questions block | 40px, 28px on phone |

## Motion

| Token | Value |
|---|---|
| Ease out | `cubic-bezier(.16, .8, .2, 1)` |
| Ease in out | `cubic-bezier(.4, 0, .2, 1)` |
| Ease pop | `cubic-bezier(.3, 1.5, .5, 1)`, for small elements that go a little past their size |
| Page change | `cubic-bezier(.6, 0, .2, 1)` in 0.62s, then `cubic-bezier(.7, 0, .2, 1)` out 0.7s |
| Entrance | 1s, each element 85ms after the previous one |
| Hover | 0.25 to 0.45s |
| Way from the hero to About me | 780px of scroll on phone, 960px on tablet, 1400px on desktop |
