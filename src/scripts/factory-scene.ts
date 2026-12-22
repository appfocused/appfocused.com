// The AI factory picture: loose sheets fly in from the left, line up inside a
// glass machine, and turn mint as they pass the approval gate.
// Plain 2D canvas with a hand-written projection, no library.

type Point = [x: number, y: number, depth: number];

const THEMES = {
  dark: {
    sheet: '#8f5bff',
    approved: '#5ef7ce',
    frame: '#cbb8ff',
    glass: '#7b4dff',
    ink: '#0c0519',
    ground: '#0c0519'
  },
  light: {
    sheet: '#7a45f0',
    approved: '#006b55',
    frame: '#6a45c8',
    glass: '#a98bff',
    ink: '#ffffff',
    ground: '#fbf9ff'
  }
};

// World units. The scene is centred on x = 0 and sheets travel left to right.
const TRACK = 10.4;
const GAP = 0.52;
const SPEED = 0.32;
const MACHINE = { left: -1.35, right: 0.55, height: 0.98, depth: 1.02 };
const GATE_X = 2.05;

// The frame shown to visitors who ask for less motion
const STILL_TIME = 4;

// Camera: turned to one side and tilted down slightly
const COS_TURN = Math.cos(0.5);
const SIN_TURN = Math.sin(0.5);
const COS_TILT = Math.cos(0.2);
const SIN_TILT = Math.sin(0.2);

// Repeatable "random" number from -1 to 1, so every visit looks the same
const noise = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

// Nine lanes of sheets, three high and three deep
const sheets = Array.from({ length: 9 }, (_, lane) =>
  Array.from({ length: Math.round(TRACK / GAP) }, (_, i) => ({
    y: ((lane % 3) - 1) * 0.5,
    z: (Math.floor(lane / 3) - 1) * 0.62,
    offset: i * GAP
  }))
)
  .flat()
  .map((sheet, i) => ({ ...sheet, seed: i + 1 }));

export function factoryScene(canvas: HTMLCanvasElement) {
  const g = canvas.getContext('2d');
  if (!g) return null;

  const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  let colours = THEMES.dark;
  let width = 0;
  let height = 0;
  let unit = 0;

  const project = (x: number, y: number, z: number): Point => {
    const x1 = x * COS_TURN + z * SIN_TURN;
    const z1 = -x * SIN_TURN + z * COS_TURN;
    const y2 = y * COS_TILT - z1 * SIN_TILT;
    const depth = y * SIN_TILT + z1 * COS_TILT;
    const scale = (unit * 7) / (7 + depth);
    return [width / 2 + x1 * scale, height * 0.475 + y2 * scale, depth];
  };

  const trace = (points: Point[]) => {
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  };
  const fill = (points: Point[], colour: string) => {
    trace(points);
    g.closePath();
    g.fillStyle = colour;
    g.fill();
  };
  const stroke = (points: Point[], colour: string, lineWidth: number) => {
    trace(points);
    g.strokeStyle = colour;
    g.lineWidth = lineWidth;
    g.stroke();
  };

  // The machine and gate are drawn in two halves, with the sheets in between.
  // The back half includes the floor and the front half includes the roof.
  const drawMachine = (front: boolean) => {
    const { left, right, height: h, depth: d } = MACHINE;
    const z = front ? -d : d;
    const level = front ? -h : h;

    g.globalAlpha = front ? 0.2 : 0.42;
    fill(
      [
        project(left, -h, z),
        project(right, -h, z),
        project(right, h, z),
        project(left, h, z)
      ],
      colours.glass
    );
    g.globalAlpha = front ? 0.34 : 0.3;
    fill(
      [
        project(left, level, -d),
        project(right, level, -d),
        project(right, level, d),
        project(left, level, d)
      ],
      colours.glass
    );

    g.globalAlpha = front ? 1 : 0.45;
    const thin = Math.max(1.5, unit * 0.016);
    for (let i = 0; i < 5; i++) {
      const x = left + ((right - left) * i) / 4;
      const lineWidth = i % 4 ? thin * 0.6 : thin * 1.5;
      stroke([project(x, -h, z), project(x, h, z)], colours.frame, lineWidth);
      stroke(
        [project(x, level, -d), project(x, level, d)],
        colours.frame,
        lineWidth
      );
    }
    for (const y of [-h, h]) {
      stroke(
        [project(left, y, z), project(right, y, z)],
        colours.frame,
        thin * 1.5
      );
    }

    const gate = Math.max(3, unit * 0.05);
    g.globalAlpha = 1;
    g.lineCap = 'round';
    stroke(
      [project(GATE_X, -h, z), project(GATE_X, h, z)],
      colours.approved,
      gate
    );
    stroke(
      [project(GATE_X, level, -d), project(GATE_X, level, d)],
      colours.approved,
      gate
    );
    g.lineCap = 'butt';
  };

  const placeSheet = (sheet: (typeof sheets)[number], time: number) => {
    const { seed } = sheet;
    const x = ((sheet.offset + time * SPEED) % TRACK) - TRACK / 2;

    // 1 on the far left, easing to 0 as the sheet reaches the machine
    const t = clamp((-0.7 - x) / 2.9, 0, 1);
    const mess = t * t * (3 - 2 * t);

    const drift = time * 0.35 + seed;
    const cx = x + mess * noise(seed + 90) * 0.5;
    const cy = sheet.y + mess * (noise(seed) + Math.sin(drift) * 0.14);
    const cz = sheet.z + mess * noise(seed + 50) * 1.3;
    const roll = mess * (noise(seed + 7) * 2.2 + Math.sin(drift * 0.7) * 0.5);
    const yaw = mess * (noise(seed + 23) * 1.4 + Math.cos(drift * 0.6) * 0.4);

    // Turns a point on the sheet into a point on the canvas
    const at = (u: number, v: number) => {
      const p = u * Math.cos(roll) - v * Math.sin(roll);
      const q = u * Math.sin(roll) + v * Math.cos(roll);
      return project(cx + p * Math.cos(yaw), cy + q, cz + p * Math.sin(yaw));
    };

    return {
      at,
      approved: cx > GATE_X,
      depth: project(cx, cy, cz)[2],
      fade: clamp((TRACK / 2 - Math.abs(cx)) * 1.5, 0, 1)
    };
  };

  const drawSheet = ({
    at,
    approved,
    depth,
    fade
  }: ReturnType<typeof placeSheet>) => {
    const shade = clamp(0.72 - depth * 0.17, 0.32, 1);
    const corners = [
      at(-0.19, -0.14),
      at(0.19, -0.14),
      at(0.19, 0.14),
      at(-0.19, 0.14)
    ];
    // An opaque base first, so sheets further back do not show through
    g.globalAlpha = fade;
    fill(corners, colours.ground);
    g.globalAlpha = fade * shade;
    fill(corners, approved ? colours.approved : colours.sheet);

    g.globalAlpha = fade * Math.min(1, shade + 0.15);
    const pen = Math.max(1, unit * 0.02);
    if (approved) {
      const tick = [at(-0.07, 0.005), at(-0.015, 0.06), at(0.085, -0.055)];
      stroke(tick, colours.ink, pen * 1.3);
    } else {
      stroke([at(-0.13, -0.05), at(0.09, -0.05)], colours.ink, pen);
      stroke([at(-0.13, 0.03), at(0.02, 0.03)], colours.ink, pen);
    }
  };

  const draw = (time: number) => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width) return;
    colours = root.dataset.theme === 'light' ? THEMES.light : THEMES.dark;

    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    unit = Math.min(height * 0.295, width * 0.2);
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.clearRect(0, 0, width, height);

    drawMachine(false);
    sheets
      .map((sheet) => placeSheet(sheet, time))
      .sort((a, b) => b.depth - a.depth)
      .forEach(drawSheet);
    drawMachine(true);
    g.globalAlpha = 1;
  };

  let frame = 0;
  let onScreen = true;
  let playing = true;
  let clock = 0;
  let last = 0;

  const drawNow = () => draw(lessMotion.matches ? STILL_TIME : clock);
  const tick = (ms: number) => {
    if (last) clock += Math.min(0.1, (ms - last) / 1000);
    last = ms;
    draw(clock);
    frame = requestAnimationFrame(tick);
  };
  const update = () => {
    cancelAnimationFrame(frame);
    last = 0;
    if (onScreen && playing && !lessMotion.matches) {
      frame = requestAnimationFrame(tick);
    } else {
      drawNow();
    }
  };

  new IntersectionObserver((entries) => {
    onScreen = entries[entries.length - 1].isIntersecting;
    update();
  }).observe(canvas);
  new ResizeObserver(drawNow).observe(canvas);
  new MutationObserver(drawNow).observe(root, {
    attributeFilter: ['data-theme']
  });
  lessMotion.addEventListener('change', update);
  update();

  return {
    setPlaying(value: boolean) {
      playing = value;
      update();
    }
  };
}
