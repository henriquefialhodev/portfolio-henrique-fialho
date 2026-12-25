const TYPE_TIME = 70;
const DELETE_TIME = 35;
const HOLD_TIME = 1800;
const NEXT_WORD_TIME = 300;

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function wait(time: number) {
  return new Promise((resolve) => window.setTimeout(resolve, time));
}

async function typeWords(output: Element, words: string[]) {
  let index = 0;

  while (true) {
    await wait(HOLD_TIME);
    // Checked on every word, so a change in the system settings works at once.
    if (reducedMotion.matches) continue;

    for (let length = words[index].length - 1; length >= 0; length--) {
      output.textContent = words[index].slice(0, length);
      await wait(DELETE_TIME);
    }

    index = (index + 1) % words.length;
    await wait(NEXT_WORD_TIME);

    for (let length = 1; length <= words[index].length; length++) {
      output.textContent = words[index].slice(0, length);
      await wait(TYPE_TIME);
    }
  }
}

const line = document.querySelector<HTMLElement>("[data-typed-line]");
const output = line?.querySelector("[data-typed-text]");

if (line?.dataset.typedLine && output) {
  void typeWords(output, JSON.parse(line.dataset.typedLine) as string[]);
}
