// In pixels per second.
const SPEED = 34;
const MAX_PUSH = 220;

const PUSH_PER_SCROLLED_PIXEL = 0.4;
const PUSH_LOSS = 1.8;
const LONGEST_FRAME = 0.05;

const ribbons = document.querySelector("[data-ribbons]");
const tracks = document.querySelectorAll<HTMLElement>("[data-ribbon-track]");

let push = 0;
let lastScroll = window.scrollY;
let lastTime = 0;
let frame = 0;
let isVisible = false;

// The CSS moves one copy per loop. The copies change size with the language and the screen, so the rate does too.
function setSpeed(speed: number) {
  for (const track of tracks) {
    // With less motion there is no animation.
    const [animation] = track.getAnimations();
    const copy = track.firstElementChild;
    if (!animation?.effect || !(copy instanceof HTMLElement)) continue;

    const loopTime = Number(animation.effect.getComputedTiming().duration);
    animation.playbackRate = (speed * (loopTime / 1000)) / copy.offsetWidth;

    // Going backwards, the animation would end at the start of its first loop.
    const time = Number(animation.currentTime);
    if (time < loopTime) animation.currentTime = time + loopTime;
  }
}

function losePush(time: number) {
  const seconds = Math.min((time - lastTime) / 1000, LONGEST_FRAME);
  lastTime = time;

  push *= Math.exp(-seconds * PUSH_LOSS);
  if (Math.abs(push) < 1) push = 0;
  setSpeed(SPEED + push);

  frame = push !== 0 && isVisible ? requestAnimationFrame(losePush) : 0;
}

function wake() {
  if (frame !== 0 || push === 0 || !isVisible) return;
  lastTime = performance.now();
  frame = requestAnimationFrame(losePush);
}

if (ribbons) {
  new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting;
    wake();
  }).observe(ribbons);

  const sizeWatcher = new ResizeObserver(() => setSpeed(SPEED + push));
  tracks.forEach((track) => sizeWatcher.observe(track));

  window.addEventListener(
    "scroll",
    () => {
      const scrolled = window.scrollY - lastScroll;
      lastScroll = window.scrollY;
      if (!isVisible) return;

      push += scrolled * PUSH_PER_SCROLLED_PIXEL;
      push = Math.max(-MAX_PUSH, Math.min(MAX_PUSH, push));
      wake();
    },
    { passive: true },
  );
}
