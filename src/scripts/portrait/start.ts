import type { Box } from "./scene";

// The same conditions as the passage in passage.css, on the desktop only.
const allowed = window.matchMedia(
  "(width >= 68.75rem) and (height >= 32rem) and (prefers-reduced-motion: no-preference)",
);

function savesData() {
  const { connection } = navigator as Navigator & {
    connection?: { saveData?: boolean };
  };
  return connection?.saveData ?? false;
}

function getBoxInside(element: Element, parent: Element): Box {
  const box = element.getBoundingClientRect();
  const parentBox = parent.getBoundingClientRect();
  return {
    left: box.left - parentBox.left,
    top: box.top - parentBox.top,
    width: box.width,
    height: box.height,
  };
}

async function startPortrait(passage: HTMLElement, canvas: HTMLCanvasElement) {
  const hero = passage.querySelector<HTMLElement>(".passage-hero")!;
  const about = passage.querySelector(".passage-pin")!;
  const photo = passage.querySelector(".passage-front .photo")!;
  const profile = passage.querySelector(".passage-side .photo")!;

  // The photo grows when the page opens. The portrait takes its final place.
  const [{ createPortrait }] = await Promise.all([
    import("./scene"),
    ...photo.getAnimations().map((animation) => animation.finished),
  ]);

  const portrait = await createPortrait(canvas, () => ({
    photo: getBoxInside(photo, hero),
    profile: getBoxInside(profile, about),
  }));
  if (!portrait) return;

  const getProgress = () =>
    window.scrollY / (passage.offsetHeight - hero.offsetHeight);

  portrait.setProgress(getProgress(), true);
  new ResizeObserver(() => portrait.draw()).observe(canvas);

  window.addEventListener("scroll", () => portrait.setProgress(getProgress()), {
    passive: true,
  });

  document.addEventListener("pointermove", (event) => {
    const isOverMenu =
      event.target instanceof Element && event.target.closest("dialog");
    if (event.pointerType === "touch" || isOverMenu) return;

    portrait.setPointer(
      (event.clientX / window.innerWidth) * 2 - 1,
      (event.clientY / window.innerHeight) * 2 - 1,
    );
  });
  document.documentElement.addEventListener("pointerleave", () =>
    portrait.setPointer(0, 0),
  );

  // When the graphics card stops, the photos come back.
  canvas.addEventListener("webglcontextlost", () => {
    delete passage.dataset.portrait;
  });

  passage.dataset.portrait = "ready";
}

function startWhenAllowed() {
  const passage = document.querySelector<HTMLElement>(".passage");
  const canvas = passage?.querySelector("canvas");
  if (!passage || !canvas || savesData()) return;
  if (!CSS.supports("animation-timeline: scroll()")) return;

  if (allowed.matches) {
    startPortrait(passage, canvas).catch((error: unknown) => {
      console.warn("The portrait stays as a photo.", error);
    });
  } else {
    allowed.addEventListener("change", startWhenAllowed, { once: true });
  }
}

// The photo and the text come first.
if (document.readyState === "complete") startWhenAllowed();
else window.addEventListener("load", startWhenAllowed, { once: true });
