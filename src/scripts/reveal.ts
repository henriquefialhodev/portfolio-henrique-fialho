// After this time the hover effects of the scene work again.
const SETTLE_TIME = 2400;
const ENTER_MARGIN = "0px 0px -14% 0px";

const timers = new WeakMap<HTMLElement, number>();

function hideScene(scene: HTMLElement) {
  window.clearTimeout(timers.get(scene));
  scene.dataset.onStage = "no";
}

function showScene(scene: HTMLElement, cameFromAbove: boolean) {
  if (scene.dataset.onStage !== "no") return;

  scene.style.setProperty("--way", cameFromAbove ? "-1" : "1");
  scene.dataset.onStage = "yes";
  timers.set(
    scene,
    window.setTimeout(() => {
      scene.dataset.onStage = "done";
    }, SETTLE_TIME),
  );
}

function watchScenes(scenes: NodeListOf<HTMLElement>) {
  const enter = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const viewTop = entry.rootBounds?.top ?? 0;
        showScene(
          entry.target as HTMLElement,
          entry.boundingClientRect.top < viewTop,
        );
      }
    },
    { rootMargin: ENTER_MARGIN },
  );

  const leave = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) hideScene(entry.target as HTMLElement);
    }
  });

  for (const scene of scenes) {
    hideScene(scene);
    enter.observe(scene);
    leave.observe(scene);
  }
}

if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  watchScenes(document.querySelectorAll<HTMLElement>("[data-scene]"));
}
