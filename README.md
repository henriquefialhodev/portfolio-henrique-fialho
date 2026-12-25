# Portfolio

Website of Henrique Fialho, web designer and developer. It is made for business owners to see the work and get in touch, in English at `/` and in Portuguese at `/pt/`.

The site is being built one part at a time.

## Stack

- [Astro](https://astro.build/), with static output
- React, only for the parts with state
- Tailwind CSS 4
- TypeScript in strict mode
- Netlify for hosting

## Run it

Astro needs Node 22.23.4 or later, in an even version. The version used for the builds is in `.nvmrc`.

```sh
npm install
npm run dev
```

| Command                | What it does                                 |
| ---------------------- | -------------------------------------------- |
| `npm run dev`          | Starts the local server                      |
| `npm run build`        | Builds the site into `dist/`                 |
| `npm run preview`      | Serves the built site                        |
| `npm run check`        | Checks the types, including `.astro` files   |
| `npm run lint`         | Looks for code and accessibility errors      |
| `npm run format`       | Formats the code                             |
| `npm run format:check` | Checks the format without changing the files |

## Structure

| Path                  | What it has                                             |
| --------------------- | ------------------------------------------------------- |
| `public/`             | The icons of the site, served as they are               |
| `src/pages/`          | One file per address. Portuguese is in `pt/`            |
| `src/layouts/`        | The part every page shares, with the head and the fonts |
| `src/components/`     | The parts of the pages                                  |
| `src/i18n/`           | Reads the texts of each language                        |
| `src/data/`           | Email and social links                                  |
| `src/scripts/`        | Small scripts that run in the browser                   |
| `src/styles/`         | Tokens, base styles and the entrance of the content     |
| `src/assets/`         | Icons and images that go through the build              |
| `docs/design-system/` | Brand, tokens, components and page addresses            |
| `docs/content/`       | Every text of the site, one file per language           |

## Decisions

- **Static output, without a Netlify adapter.** Every page is ready at build time, so no server is needed.
- **TypeScript stays on version 6.** `@astrojs/check` and `typescript-eslint` do not accept version 7 yet.
- **`eslint-plugin-jsx-a11y-x` instead of `eslint-plugin-jsx-a11y`.** The original does not declare support for ESLint 10.
- **Tailwind reads only `src/`.** Words in the documentation cannot create unused styles.
- **The texts are read from `docs/content/`.** There is one copy only, and a missing key fails the type check.
- **The fonts come from the site itself.** They are downloaded during the build, so no visitor contacts another server.
