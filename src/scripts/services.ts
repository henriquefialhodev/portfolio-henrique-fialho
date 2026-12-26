// Makes this file a module, so its names do not mix with the ones of the other scripts.
export {};

// How far down the screen a service has to be to become the active one.
const MIDDLE = 0.55;

// The picture moves like a spring: it speeds up, goes a little past the place and settles.
const STIFFNESS = 150;
const DAMPING = 21;

const LEAN_X = 20;
const LEAN_Y = 14;
const LEAN_RATE = 8;

const TILT_PER_SPEED = 0.006;
const MAX_TILT = 7;
const TILT_RATE = 14;

const LONGEST_FRAME = 0.032;
const NONE = -1;

const list = document.querySelector<HTMLElement>("[data-services]");
const rows = [...document.querySelectorAll<HTMLElement>("[data-service]")];
const pictures = [
  ...document.querySelectorAll<HTMLElement>("[data-service-picture]"),
];

// The width is the desktop breakpoint of tokens.css.
const canFollow = window.matchMedia(
  "(width >= 68.75rem) and (prefers-reduced-motion: no-preference)",
);

interface Place {
  x: number;
  y: number;
}

let pointer: Place | null = null;
let focused = NONE;
let active = NONE;
let frame = 0;
let lastTime = 0;
let listeners: AbortController | null = null;

const picture = { x: 0, y: 0, speed: 0, tilt: 0 };

function findHovered(boxes: DOMRect[]) {
  if (!pointer) return NONE;
  const { x, y } = pointer;
  return boxes.findIndex(
    ({ left, right, top, bottom }) =>
      x >= left && x <= right && y >= top && y < bottom,
  );
}

function findClosestToMiddle(boxes: DOMRect[]) {
  const middle = window.innerHeight * MIDDLE;
  const distances = boxes.map(({ top, bottom }) =>
    Math.abs((top + bottom) / 2 - middle),
  );
  const shortest = Math.min(...distances);
  return shortest < window.innerHeight / 2 ? distances.indexOf(shortest) : NONE;
}

function setActive(next: number) {
  if (next === active) return;
  active = next;
  rows.forEach((row, index) => {
    row.dataset.active = index === active ? "yes" : "no";
  });
}

function approach(value: number, goal: number, rate: number, seconds: number) {
  return value + (goal - value) * (1 - Math.exp(-seconds * rate));
}

function chooseActive(boxes: DOMRect[]) {
  const hovered = findHovered(boxes);
  list?.toggleAttribute("data-hovering", hovered !== NONE);

  if (hovered !== NONE) setActive(hovered);
  else if (focused !== NONE) setActive(focused);
  else setActive(findClosestToMiddle(boxes));
}

// Measured from the first service. With the mouse, the picture leans a little to its side.
function findGoal(boxes: DOMRect[]): Place {
  const box = boxes[active];
  const goal = { x: 0, y: box.top - boxes[0].top };
  if (!pointer || findHovered(boxes) !== active) return goal;

  const { x, y } = pointer;
  goal.x += Math.round(((x - box.left) / box.width - 0.5) * LEAN_X);
  goal.y += Math.round(((y - box.top) / box.height - 0.5) * LEAN_Y);
  return goal;
}

function moveTo(goal: Place, seconds: number) {
  const pull = (goal.y - picture.y) * STIFFNESS - picture.speed * DAMPING;
  picture.speed += pull * seconds;
  picture.y += picture.speed * seconds;
  picture.x = approach(picture.x, goal.x, LEAN_RATE, seconds);

  const tilt = picture.speed * TILT_PER_SPEED;
  const limitedTilt = Math.max(-MAX_TILT, Math.min(MAX_TILT, tilt));
  picture.tilt = approach(picture.tilt, limitedTilt, TILT_RATE, seconds);
}

function isSettled(goal: Place) {
  const remaining =
    Math.abs(goal.x - picture.x) +
    Math.abs(goal.y - picture.y) +
    Math.abs(picture.speed) * 0.05 +
    Math.abs(picture.tilt);
  return remaining < 0.08;
}

// Each service has its own picture, so the four go to the same place and only one is visible.
function drawPictures(boxes: DOMRect[]) {
  pictures.forEach(({ style }, index) => {
    const y = picture.y - (boxes[index].top - boxes[0].top);
    style.translate = `${picture.x.toFixed(2)}px ${y.toFixed(2)}px`;
    style.rotate = `${picture.tilt.toFixed(3)}deg`;
  });
}

function update(time: number) {
  const seconds =
    lastTime === 0 ? 0 : Math.min((time - lastTime) / 1000, LONGEST_FRAME);
  lastTime = time;
  frame = 0;

  const wasHidden = active === NONE;
  const boxes = rows.map((row) => row.getBoundingClientRect());
  chooseActive(boxes);
  if (active === NONE) return;

  const goal = findGoal(boxes);
  if (!wasHidden) moveTo(goal, seconds);

  // Exactly in the place and with no turn, or the text of the drawing looks blurred.
  if (wasHidden || isSettled(goal)) {
    Object.assign(picture, { ...goal, speed: 0, tilt: 0 });
  } else {
    frame = requestAnimationFrame(update);
  }
  drawPictures(boxes);
}

function wake() {
  if (frame !== 0) return;
  lastTime = 0;
  frame = requestAnimationFrame(update);
}

function follow(list: HTMLElement) {
  listeners = new AbortController();
  const options = { passive: true, signal: listeners.signal };

  list.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch") return;
      pointer = { x: event.clientX, y: event.clientY };
      wake();
    },
    options,
  );
  list.addEventListener(
    "pointerleave",
    () => {
      pointer = null;
      wake();
    },
    options,
  );
  list.addEventListener(
    "focusin",
    ({ target }) => {
      if (!(target instanceof Element) || !target.matches(":focus-visible"))
        return;
      focused = rows.findIndex((row) => row.contains(target));
      // The last one used wins, the keyboard or the mouse.
      pointer = null;
      wake();
    },
    options,
  );
  list.addEventListener(
    "focusout",
    () => {
      focused = NONE;
      wake();
    },
    options,
  );
  window.addEventListener("scroll", wake, options);
  window.addEventListener("resize", wake, options);

  list.toggleAttribute("data-following", true);
  rows.forEach((row) => (row.dataset.active = "no"));
  wake();
}

function stopFollowing(list: HTMLElement) {
  listeners?.abort();
  cancelAnimationFrame(frame);
  frame = 0;
  active = NONE;
  focused = NONE;
  pointer = null;

  list.removeAttribute("data-following");
  list.removeAttribute("data-hovering");
  rows.forEach((row) => delete row.dataset.active);
  for (const { style } of pictures) {
    style.removeProperty("translate");
    style.removeProperty("rotate");
  }
}

if (list) {
  if (canFollow.matches) follow(list);
  canFollow.addEventListener("change", ({ matches }) => {
    if (matches) follow(list);
    else stopFollowing(list);
  });
}
