// The AI factory picture: loose sheets fly in from the left, line up inside a
// glass machine, and turn mint as they pass the approval gate.
// Plain 2D canvas with a hand-written projection, no library.

type Point = [x: number, y: number, depth: number];

const COLOURS = {
  sheet: '#8f5bff',
  approved: '#5ef7ce',
  frame: '#cbb8ff',
  glass: '#7b4dff',
  ink: '#0c0519',
  ground: '#0c0519'
};

// World units. The scene is centred on x = 0 and sheets travel left to right.
const TRACK = 10.4;
const GAP = 0.52;
const SPEED = 0.32;
const MACHINE = { left: -1.35, right: 0.55, height: 0.98, depth: 1.02 };
const GATE_X = 2.05;

// How far loose sheets keep away from the mouse, and how hard they are pushed
const PUSH_REACH = 1.5;
const PUSH = 0.55;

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
  let width = 0;
  let height = 0;
  let unit = 0;

  // The mouse on the canvas. The scene follows it with a delay, and `strength`
  // eases from 0 to 1 and back as it comes and goes.
  const mouse = { x: 0, y: 0, over: false };
  const push = { x: 0, y: 0, strength: 0 };

  const followMouse = (seconds: number) => {
    const ease = 1 - Math.exp(-seconds * 7);
    push.x += (mouse.x - push.x) * ease;
    push.y += (mouse.y - push.y) * ease;
    push.strength += (Number(mouse.over) - push.strength) * ease * 0.6;
  };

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
  const drawMachine = (front: boolean, time: number) => {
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
      COLOURS.glass
    );
    g.globalAlpha = front ? 0.34 : 0.3;
    fill(
      [
        project(left, level, -d),
        project(right, level, -d),
        project(right, level, d),
        project(left, level, d)
      ],
      COLOURS.glass
    );

    g.globalAlpha = front ? 1 : 0.45;
    const thin = Math.max(1.5, unit * 0.016);
    for (let i = 0; i < 5; i++) {
      const x = left + ((right - left) * i) / 4;
      const lineWidth = i % 4 ? thin * 0.6 : thin * 1.5;
      stroke([project(x, -h, z), project(x, h, z)], COLOURS.frame, lineWidth);
      stroke(
        [project(x, level, -d), project(x, level, d)],
        COLOURS.frame,
        lineWidth
      );
    }
    for (const y of [-h, h]) {
      stroke(
        [project(left, y, z), project(right, y, z)],
        COLOURS.frame,
        thin * 1.5
      );
    }

    const gate = Math.max(3, unit * 0.05);
    g.lineCap = 'round';

    // The gate lights up as each row of sheets goes through, then fades
    const travelled = time * SPEED - TRACK / 2 - GATE_X;
    const sinceRow = (((travelled % GAP) + GAP) % GAP) / GAP;
    const glow = Math.exp(-sinceRow * 4) * Math.min(1, sinceRow * 12);
    g.shadowColor = COLOURS.approved;
    g.shadowBlur = glow * unit * 0.4;

    g.globalAlpha = 1;
    stroke(
      [project(GATE_X, -h, z), project(GATE_X, h, z)],
      COLOURS.approved,
      gate
    );
    stroke(
      [project(GATE_X, level, -d), project(GATE_X, level, d)],
      COLOURS.approved,
      gate
    );
    g.lineCap = 'butt';
    g.shadowBlur = 0;
  };

  const placeSheet = (sheet: (typeof sheets)[number], time: number) => {
    const { seed } = sheet;
    const x = ((sheet.offset + time * SPEED) % TRACK) - TRACK / 2;

    // 1 on the far left, easing to 0 as the sheet reaches the machine
    const t = clamp((-0.7 - x) / 2.9, 0, 1);
    const mess = t * t * (3 - 2 * t);

    const drift = time * 0.35 + seed;
    let cx = x + mess * noise(seed + 90) * 0.5;
    let cy = sheet.y + mess * (noise(seed) + Math.sin(drift) * 0.14);
    let cz = sheet.z + mess * noise(seed + 50) * 1.3;
    let roll = mess * (noise(seed + 7) * 2.2 + Math.sin(drift * 0.7) * 0.5);

    // Loose sheets make way for the mouse. Sorted ones hold their place.
    if (mess * push.strength > 0.001) {
      const [sx, sy] = project(cx, cy, cz);
      const dx = (sx - push.x) / unit;
      const dy = (sy - push.y) / unit;
      const distance = Math.hypot(dx, dy) || 1;
      const near = clamp(1 - distance / PUSH_REACH, 0, 1);
      const force = near * near * (3 - 2 * near) * mess * push.strength * PUSH;
      const across = (dx / distance) * force;
      cx += across * COS_TURN;
      cz += across * SIN_TURN;
      cy += (dy / distance) * force;
      roll += across * 1.2;
    }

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
    fill(corners, COLOURS.ground);
    g.globalAlpha = fade * shade;
    fill(corners, approved ? COLOURS.approved : COLOURS.sheet);

    g.globalAlpha = fade * Math.min(1, shade + 0.15);
    const pen = Math.max(1, unit * 0.02);
    if (approved) {
      const tick = [at(-0.07, 0.005), at(-0.015, 0.06), at(0.085, -0.055)];
      stroke(tick, COLOURS.ink, pen * 1.3);
    } else {
      stroke([at(-0.13, -0.05), at(0.09, -0.05)], COLOURS.ink, pen);
      stroke([at(-0.13, 0.03), at(0.02, 0.03)], COLOURS.ink, pen);
    }
  };

  const draw = (time: number) => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width) return;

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

    drawMachine(false, time);
    sheets
      .map((sheet) => placeSheet(sheet, time))
      .sort((a, b) => b.depth - a.depth)
      .forEach(drawSheet);
    drawMachine(true, time);
    g.globalAlpha = 1;
  };

  let frame = 0;
  let onScreen = true;
  let playing = true;
  let clock = 0;
  let last = 0;

  const drawNow = () => draw(lessMotion.matches ? STILL_TIME : clock);
  const tick = (ms: number) => {
    if (last) {
      const seconds = Math.min(0.1, (ms - last) / 1000);
      clock += seconds;
      followMouse(seconds);
    }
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
  lessMotion.addEventListener('change', update);

  canvas.addEventListener('pointermove', (event) => {
    // A finger on the canvas is scrolling the page
    if (event.pointerType === 'touch') return;
    mouse.x = event.offsetX;
    mouse.y = event.offsetY;
    if (!mouse.over && push.strength < 0.05) {
      push.x = mouse.x;
      push.y = mouse.y;
    }
    mouse.over = true;
  });
  canvas.addEventListener('pointerleave', () => (mouse.over = false));
  update();

  return {
    setPlaying(value: boolean) {
      playing = value;
      update();
    }
  };
}
