// Unfolds an element like a letter: a sheet folded in three, opened first at
// the top and then at the bottom.
//
// The sheet is cut into thin strips across its width, each a copy that shows its
// own part. The strips are laid end to end along a curve, so the sheet stays in
// one piece, keeps its length and bends between the folds, as paper does.

/** Number of folds, and so the value at which the sheet is flat */
export const FOLDS = 2;

const STRIPS_PER_FLAP = 11;
// The curl at each fold, in pixels. The top flap lies over the bottom one, so
// its curl is wider.
const CURL = { top: 7, bottom: 3.5 };
// How far the free edge, where a hand would hold it, is ahead of the fold
const LEAD = 0.55;
// Folds stay slightly raised until the sheet is smoothed out, in degrees
const SPRING = 9;
// The packet comes up before the first fold opens
const LIFT = 0.24;

interface Strip {
  element: HTMLElement;
  length: number;
  /** Distance from the fold to the middle of the strip, from 0 to 1 */
  along: number;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};
const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** `sheet` is the flat element, and `stage` the empty one that covers it and
    shows it while it is folded */
export function paperSheet(sheet: HTMLElement, stage: HTMLElement) {
  let current = 0;
  let height = 0;
  let width = 0;
  let middle: HTMLElement;
  let top: Strip[] = [];
  let bottom: Strip[] = [];
  let shadow: HTMLElement;

  const cut = (from: number, length: number) => {
    const element = document.createElement('div');
    const front = document.createElement('div');
    const back = document.createElement('div');
    const copy = sheet.cloneNode(true) as HTMLElement;
    element.className = 'strip';
    front.className = 'strip-front';
    back.className = 'strip-back';
    // A little longer than its share, so that no gaps show between strips
    element.style.height = `${length + 0.7}px`;
    copy.removeAttribute('id');
    copy.style.cssText = `width: ${width}px; height: ${height}px; top: ${-from}px`;
    front.append(copy);
    element.append(front, back);
    stage.append(element);
    return element;
  };

  // From the fold to the free edge. `edge` is where the fold is on the sheet.
  const cutFlap = (edge: number, direction: 1 | -1, curl: number) => {
    const flap = height / 3;
    const lengths = [
      curl,
      ...Array<number>(STRIPS_PER_FLAP).fill((flap - curl) / STRIPS_PER_FLAP)
    ];
    let done = 0;
    return lengths.map((length): Strip => {
      const near = edge + direction * done;
      const from = direction === 1 ? near : near - length;
      const along = (done + length / 2) / flap;
      done += length;
      return { element: cut(from, length), length, along };
    });
  };

  const build = () => {
    width = sheet.offsetWidth;
    height = sheet.offsetHeight;
    stage.replaceChildren();
    shadow = document.createElement('div');
    shadow.className = 'sheet-shadow';
    stage.append(shadow);
    middle = cut(height / 3, height / 3);
    middle.style.transform = `translateY(${height / 3}px)`;
    top = cutFlap(height / 3, -1, CURL.top);
    bottom = cutFlap((height * 2) / 3, 1, CURL.bottom);
  };

  // Light comes from above and in front. Turned away from it, paper darkens.
  const shadeAt = (angle: number) => {
    const facing =
      Math.cos(radians(angle)) * 0.87 + Math.sin(radians(angle)) * 0.5;
    return clamp((0.87 - Math.abs(facing)) * 0.75);
  };

  // Lays a flap's strips end to end. 180 degrees is folded flat, 0 is open.
  // Returns how far down or up the sheet it reaches.
  const lay = (
    strips: Strip[],
    edge: number,
    direction: 1 | -1,
    open: number,
    spring: number
  ) => {
    let y = edge;
    let z = 0;
    let reach = edge;
    const shades: number[] = [];
    strips.forEach(({ element, length, along }, i) => {
      const local = smooth(open * (1 + LEAD) - LEAD * (1 - along));
      const rest = spring * (1 - along) * local;
      // The first strip is the curl of the fold, halfway between both sides
      const angle = (180 * (1 - local) + rest) * (i === 0 ? 0.5 : 1);
      const dy = Math.cos(radians(angle)) * length * direction;
      const dz = Math.sin(radians(angle)) * length;
      // A strip hangs from its upper edge, which on the top flap is its far end
      const [startY, startZ] = direction === 1 ? [y, z] : [y + dy, z + dz];
      const turn = angle * direction;
      element.style.transform = `translate3d(0, ${startY}px, ${startZ}px) rotateX(${turn}deg)`;
      shades.push(shadeAt(turn));
      y += dy;
      z += dz;
      reach = direction === 1 ? Math.max(reach, y) : Math.min(reach, y);
    });
    // Each strip's shade runs into the next one's, so the bend looks smooth
    strips.forEach(({ element }, i) => {
      const near = (shades[i] + (shades[i - 1] ?? shades[i])) / 2;
      const far = (shades[i] + (shades[i + 1] ?? shades[i])) / 2;
      const [upper, lower] = direction === 1 ? [near, far] : [far, near];
      element.style.setProperty('--shade-upper', upper.toFixed(3));
      element.style.setProperty('--shade-lower', lower.toFixed(3));
    });
    return reach;
  };

  /** 0 is put away, 1 has the top open, and 2 is flat */
  const unfold = (amount: number) => {
    current = amount;
    const flat = amount >= FOLDS;
    const away = amount <= 0;
    sheet.style.opacity = flat ? '1' : '0';
    stage.hidden = flat || away;
    if (stage.hidden) return;
    if (sheet.offsetWidth !== width || sheet.offsetHeight !== height) build();

    const lift = smooth(amount / LIFT);
    const first = clamp((amount - LIFT * 0.8) / (1 - LIFT * 0.8));
    const second = clamp(amount - 1);
    const spring = SPRING * (1 - smooth(second * 1.6 - 0.6));
    const from = lay(top, height / 3, -1, first, spring);
    const to = lay(bottom, (height * 2) / 3, 1, second, spring);
    shadow.style.top = `${from}px`;
    shadow.style.height = `${to - from}px`;

    // Held at an angle at first, and straight once it is smoothed out
    const turned = 1 - smooth(amount / FOLDS);
    stage.style.opacity = String(clamp(lift * 3));
    stage.style.transform = [
      `translateZ(${turned * 40 * lift}px)`,
      `rotateZ(${turned * -5}deg)`,
      `rotateY(${turned * -9}deg)`,
      `scale(${0.8 + 0.2 * lift})`
    ].join(' ');
  };

  // The strips are cut to size, so a sheet left half open is cut again
  new ResizeObserver(() => unfold(current)).observe(sheet);
  return { unfold };
}
