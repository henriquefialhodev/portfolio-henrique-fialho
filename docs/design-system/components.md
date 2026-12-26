# Components

The names in brackets are the design files each part was built from. They are kept outside this repository.

## Buttons

| Button | Look | Behaviour |
|---|---|---|
| Main | Blue pill, 60px high (56px on phone, full width), white circle with an arrow at the end | Leads to Start your project |
| Glass | Neutral glass pill over the photo: blur, darker than what is behind, thin white outline, brighter at the top | Slightly lighter on hover |
| Round | Blue gradient circle, 52 to 56px, white icon | Menu, services, arrows, close |
| Text link | White text with a thin `blue-light` line under it | The line redraws on hover |

Every target is at least 44px high. The focus is a 2px `blue-light` outline, 6px away.

The main and the glass buttons are in `src/components/Button.astro`, the text link in `src/components/TextLink.astro`.

## Header (`hero`)

- Name on the left, language and menu on the right. On phone the language is inside the open menu.
- After the name, the four services are typed one after the other in `blue-light`: type fast, hold about 2 seconds, delete faster.
- On an inner page the name of that page is written there and nothing is typed.
- The typed words are hidden from screen readers. The name links to the home page.
- It floats over the top of the page. The first section leaves room for it with `--header-height`.
- The first stop of the keyboard is a link that skips the header. It is visible only with the focus.

The header is in `src/components/Header.astro`, the languages in `LanguageSwitch.astro` and the typing in `src/scripts/typed-line.ts`.

## Menu button and open menu (`menu`)

- Three lines of different lengths become an X while a white ring draws around the circle. Closing plays the same movement backwards.
- The menu opens as a circle that grows from the button, then the links rise one by one. It closes back into the button in 0.8s.
- Desktop: a picture on the left changes with the link under the pointer or with the focus. The pictures are not downloaded on phone or tablet.
- It is a modal dialog: focus stays inside, Escape closes it, focus returns to the button, the page behind does not scroll.
- On low laptop screens the links get smaller, so the menu fits without scrolling.
- It opens without JavaScript in browsers that support `command` and `commandfor`. The script covers the others and waits for the closing movement.

The menu is in `src/components/Menu.astro`, the icon in `MenuIcon.astro` and the behaviour in `src/scripts/menu.ts`. The email and the social links come from `src/data/contacts.ts`.

## Hero (`hero`)

- The photo is different on phone, tablet and desktop, because the framing changes and not only the size. The browser downloads only one.
- On phone and tablet the photo takes the room between the header and the title. On a low screen it gets smaller, so the title never covers the face. With no room left, as on a phone on its side, it is not shown.
- On desktop the photo follows the height of the screen. On low laptop screens the buttons go down, away from the face.
- The four sides of the photo fade out into the background. The blue light is part of the photo.
- The four services are listed at the bottom on desktop only.

The hero is in `src/components/Hero.astro` and the box of the photo in `src/components/Portrait.astro`. The measures of the photo are the `--photo-*` variables in `src/styles/tokens.css`.

## Portrait and About me (`hero`, `about-me`, screens `hero-to-about-1` to `5`)

- The hero stays in place while the page scrolls 1400px (desktop), 960px (tablet) or 780px (phone). The portrait goes dark and out of focus and comes back in profile. The hero text leaves and the About text enters.
- Desktop: a 3D portrait in WebGL, in `src/scripts/portrait/`. It follows the scroll, and before the scroll starts it also turns a few degrees towards the pointer. The eyes never move on their own.
- Phone and tablet: no WebGL. Three layers over the photo change opacity with the scroll: `front-soft` from .06 to .42, `side-soft` from .46 to .58, `side` from .58 to .74 of the way.
- The photo is in the HTML and shows first. The 3D portrait loads after the page, only on desktop, and takes the place of the photo when it is ready.
- The 3D portrait is not loaded with less motion, with the data saver on or on a screen lower than 512px. It draws only while something moves, and with fewer pixels when the graphics card is slow.
- Without the 3D portrait, desktop uses layers too: the photo goes dark, the blue light comes in and the profile comes out of it.
- The About text enters from .62 of the way, one line after the other. It follows the scroll, so it also goes back with it.
- The layers and the texts are CSS only. Without support for scroll-linked animations, with less motion or on a screen lower than 512px, the hero and About me are two still sections, one after the other.
- The texts stay in the page for screen readers. The focus of the keyboard takes the page to the text it is in.
- `#about` stops at the end of the way, with the text visible.
- On low screens the profile gets smaller, so the text never covers the face. With almost no room, it is not shown.

About me is in `src/components/About.astro` and the passage in `src/styles/passage.css`. Its length is `--passage` and the measures of the profile are the `--profile-*` variables, in `src/styles/tokens.css`.

In `src/scripts/portrait/`, `start.ts` decides when the 3D portrait loads and listens to the pointer and the scroll, `scene.ts` places the parts and draws them, `shaders.ts` has the light, the blur and the edges, and `webgl.ts` has the small tools to talk to the graphics card. The model and its images are in `src/assets/images/portrait/`.

## Ribbons (`ribbons`)

- Two crossed ribbons that never stop at the edges: the blue one with the services and small pictures, the white one with five qualities.
- 34px per second. The scroll pushes them a little faster, up to 220px per second more, and backwards when the page goes up. They stop under the pointer.
- The texts repeat until they fill a screen of 3840px, so a ribbon never has a gap.
- They are decoration and hidden from screen readers.
- The CSS moves them. JavaScript only adds the push of the scroll, so they also run without it.

The ribbons are in `src/components/Ribbons.astro` and the push in `src/scripts/ribbons.ts`. The pictures are in `src/assets/images/ribbons/`, one for each language when they have text.

## Glow

- The blue light behind a section. `strength` says how strong it is in the middle, and the class gives the place and the size.
- A fine grain over it breaks the bands that a soft light shows on black.

It is in `src/components/Glow.astro`.

## Service list (`what-i-do`)

- Four services, each with a number, the name, one sentence, tags and its own drawing.
- Phone: the drawing is above the text. Tablet and desktop: it is on the left, and on desktop the divider is only under the text.
- The whole row is one link to the page of the service. The name is the text of the link, so the number, the arrow and the drawing are hidden from screen readers.
- From 700px up the longest name fits in one line beside the arrow, in both languages. On a phone it can take two.
- The words inside the drawings are in the language of the page, in `drawings` of the content files.
- Desktop: one picture is visible at a time. It travels to the service under the pointer, with the focus or closest to the middle of the screen, tilts a little on the way and leans to the side of the pointer. Its two lines turn blue, and with the pointer on a service the others go grey.
- Phone and tablet: each drawing plays when its service comes on the screen.
- Every service keeps its own drawing in the HTML. On desktop the four move together and only one is visible, so nothing is repeated. Without JavaScript or with reduced motion, the four stay in their places, finished.

The section is in `src/components/Services.astro` and the drawings are SVG components in `src/components/drawings/`. `Drawing.astro` is the frame and `Ball.astro` the blue ball with its light, both shared by the four. The movement of the picture is in `src/scripts/services.ts` and the animations inside the drawings in `src/styles/drawings.css`.

## Project card and live preview (`my-work`, `live-preview`)

- Desktop: picture on the left, text on the right. Phone and tablet: picture on top.
- One card fills the row. With more projects the row slides, and the arrows and the count appear. The next projects are added in the data only.
- **Open live preview** makes the picture grow until it fills the screen, with the real site running inside. A bar on top has the name, the two sizes (desktop only) and the close button.
- The project runs in an `iframe` with a title. It loads only when the preview opens. If it is not available, the button is not shown.

## How I work (`how-i-work`, `scripts/how-i-work.js`)

- Desktop and tablet: the section stays in place for four steps, 560px of scroll each. The ball comes out of the shadow, the number rolls, the text changes, four lines fill up. The lines are buttons.
- Phone: a list, each step with its own ball.

## Form (`start-your-project`, screens `-error`, `-pages`, `-step-2`, `-step-3`, `-sent`, `scripts/start-form.js`)

- Three steps. The visitor can go back without losing anything. Each step is checked before the next, the error is written next to the field and the focus goes there.
- The first step takes one answer only. A new website and a redesign also ask how many pages, right below. The other answers do not, and that field is not sent.
- Required: the need, the number of pages when it is asked, the text about the business, the name and the email. The phone is required only to be answered by WhatsApp.
- Coming from the page of a service, that service is already chosen.
- Without JavaScript the three steps show one below the other and the form still works.

### Against automatic messages

- A hidden field that people never see. When it comes filled in, the message is rejected and no email is sent. It has no label for screen readers and cannot be reached with the keyboard.
- The spam filter of Netlify checks every message that is left.
- No puzzle to solve. It is added only if spam still gets through, because it makes real visitors give up and sends their data to one more company.
- The visitor sees the same thank you message in every case, so a rejected sender learns nothing.

### Data of the visitors

- The form asks only for what is needed to answer. No new field without a reason.
- The sentence about the use of the data and the link to Privacy stay next to the send button.
- The answers never go to the address of the page, the statistics or the logs.
- Nothing is used for advertising or newsletters.

## Footer (`footer`)

- Links, contacts and networks, then the name over the top of a very large blue ball. The ball and the name rise when the footer comes in.
- The phone number is not written here.

## Back to top

- Round button with a ring that follows how far the page is. On phone it shows only on the way up and at the end, so it does not cover the text.

## Pointer (`scripts/cursor.js`)

- A small wireframe sphere follows the mouse, next to the normal arrow. It opens into a ring around round buttons, leaves over text links and becomes a blue disc with an arrow over the projects and the services.
- Only with a mouse. Never over the form fields or inside the live preview.

## Entrance of the content (`scripts/reveal.js`)

- The content of every section comes in each time the section is reached, going down or up.
- `data-scene` marks the group, `data-move` the movement and `--n` the place in the order. A watched group must have a height of its own, or it disappears while it is still on the screen.
- The movements are `word`, a text that rises from behind a line, `up`, a block that slides in, `card`, a picture that opens from a smaller frame, and `tags`, a list where each item pops in the order of `--i`.
- Without JavaScript everything is visible.
- In the site it is `src/scripts/reveal.ts`, with its styles in `src/styles/reveal.css`.

## Reduced motion

When the visitor asks for less motion, nothing moves on its own or with the scroll. The hero and About me are two still states, the ribbons stand still, the pointer is the normal one.
