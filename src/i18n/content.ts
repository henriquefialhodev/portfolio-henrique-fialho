import en from "../../docs/content/en.json";
import pt from "../../docs/content/pt.json";

export type Locale = "en" | "pt";
export type Content = typeof en;

export const HTML_LANG: Record<Locale, string> = { en: "en", pt: "pt-PT" };

const contentByLocale: Record<Locale, Content> = { en, pt };

export function getContent(locale: Locale): Content {
  return contentByLocale[locale];
}

// In the texts, " / " breaks the line and *word* is the accent.
export function splitTitle(title: string) {
  return title.split(" / ").map((line) =>
    line
      .split("*")
      .map((text, index) => ({ text, isAccent: index % 2 === 1 }))
      .filter((part) => part.text !== ""),
  );
}
