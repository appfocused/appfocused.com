// Lights the edges of the boxes near the mouse. One light is shared by the whole
// page, so it runs from one box to the next. The look is in global.css.

const REACH = 300;

const boxes = [...document.querySelectorAll<HTMLElement>('.box')];
const allowed = matchMedia(
  '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'
);
let mouse: { x: number; y: number } | null = null;
let queued = false;

const update = () => {
  queued = false;
  const at = allowed.matches ? mouse : null;
  // Measure every box before changing any, so the browser does layout once
  const places = boxes.map((box) => box.getBoundingClientRect());
  boxes.forEach((box, i) => {
    const { left, right, top, bottom } = places[i];
    const near =
      at !== null &&
      at.x > left - REACH &&
      at.x < right + REACH &&
      at.y > top - REACH &&
      at.y < bottom + REACH;
    box.toggleAttribute('data-lit', near);
    if (near) {
      box.style.setProperty('--light-x', `${at.x - left}px`);
      box.style.setProperty('--light-y', `${at.y - top}px`);
    }
  });
};
const queue = () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(update);
};

if (boxes.length > 0) {
  document.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    mouse = { x: event.clientX, y: event.clientY };
    queue();
  });
  document.documentElement.addEventListener('pointerleave', () => {
    mouse = null;
    queue();
  });
  // Scrolling moves the boxes under a still mouse
  document.addEventListener('scroll', () => mouse && queue(), {
    passive: true
  });
}
