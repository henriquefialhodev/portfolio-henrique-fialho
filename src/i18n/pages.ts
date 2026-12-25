import type { Locale } from "./content";

export const PAGE_PATHS = {
  home: { en: "/", pt: "/pt/" },
} satisfies Record<string, Record<Locale, string>>;

export type PageId = keyof typeof PAGE_PATHS;
