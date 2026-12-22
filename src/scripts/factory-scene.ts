// The AI factory picture: loose sheets fly in from the left, line up inside a
// glass machine, and turn mint as they pass the approval gate.
// Plain 2D canvas with a hand-written projection, no library.

type Point = [x: number, y: number, depth: number];

const THEMES = {
  dark: {
    sheet: '#8f5bff',
    approved: '#5ef7ce',
    followed: '#f6f1ff',
    frame: '#cbb8ff',
    glass: '#7b4dff',
    ink: '#0c0519',
    ground: '#0c0519'
  },
  light: {
    sheet: '#7a45f0',
    approved: '#006b55',
    followed: '#1a0d33',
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

// Where a followed sheet stands at each stage of its job. The line stops at the
// last one until the sheet is approved.
const JOB_STOPS = [-2.4, -0.9, 0.25, GATE_X - 0.27];
const JOB_WAIT = JOB_STOPS.length - 1;
const JOB_DONE = JOB_STOPS.length;
const JOB_START_X = -TRACK / 2 + 0.1;
const JOB_END_X = 3.4;
// The line runs faster while a sheet is followed, to keep the wait short
const JOB_PACE = 1.7;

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

type Sheet = (typeof sheets)[number];

const laneX = (sheet: Sheet, time: number) =>
  ((sheet.offset + time * SPEED) % TRACK) - TRACK / 2;

/** Where the followed sheet is on the canvas, and how far its job has got:
    0 to 2 while agents work, 3 while it waits for approval, 4 once approved */
export interface JobPlace {
  /** Goes up by one with every sheet followed */
  job: number;
  x: number;
  y: number;
  stage: number;
}

/** `onJob` is called whenever the followed sheet moves, and with null when
    there is none any more */
export function factoryScene(
  canvas: HTMLCanvasElement,
  onJob: (place: JobPlace | null) => void
) {
  const g = canvas.getContext('2d');
  if (!g) return null;

  const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  let colours = THEMES.dark;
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

  // The sheet nearest to the mouse, which a click would follow
  let caughtSheet: Sheet | null = null;

  // The sheet being followed. `waitAt` is the time at which it reaches the gate.
  let job: { sheet: Sheet; waitAt: number; approved: boolean } | null = null;
  let jobs = 0;
  let waiting = false;
  let sinceWaiting = 0;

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
    g.lineCap = 'round';

    // The gate lights up as each row of sheets goes through, then fades
    const travelled = time * SPEED - TRACK / 2 - GATE_X;
    const sinceRow = (((travelled % GAP) + GAP) % GAP) / GAP;
    // While a sheet waits there, it glows steadily to ask for an answer
    const glow = waiting
      ? 0.8 + 0.3 * Math.sin(sinceWaiting * 3)
      : Math.exp(-sinceRow * 4) * Math.min(1, sinceRow * 12);
    g.shadowColor = colours.approved;
    g.shadowBlur = glow * unit * 0.4;

    g.globalAlpha = 1;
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
    g.shadowBlur = 0;
  };

  const placeSheet = (sheet: Sheet, time: number) => {
    const { seed } = sheet;
    const followed = sheet === job?.sheet;
    const caught = sheet === caughtSheet;
    const x = laneX(sheet, time);

    // 1 on the far left, easing to 0 as the sheet reaches the machine
    const t = clamp((-0.7 - x) / 2.9, 0, 1);
    const mess = t * t * (3 - 2 * t);

    const drift = time * 0.35 + seed;
    let cx = x + mess * noise(seed + 90) * 0.5;
    let cy = sheet.y + mess * (noise(seed) + Math.sin(drift) * 0.14);
    let cz = sheet.z + mess * noise(seed + 50) * 1.3;
    let roll = mess * (noise(seed + 7) * 2.2 + Math.sin(drift * 0.7) * 0.5);

    // Loose sheets make way for the mouse. Sorted ones hold their place, and so
    // does the one the mouse has caught, so that it can be clicked.
    const [sx, sy] = project(cx, cy, cz);
    if (!followed && !caught && mess * push.strength > 0.001) {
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
      sheet,
      followed,
      caught,
      x,
      home: [sx, sy],
      at,
      approved: cx > GATE_X,
      depth: project(cx, cy, cz)[2],
      fade: clamp((TRACK / 2 - Math.abs(cx)) * 1.5, 0, 1)
    };
  };

  const drawSheet = ({
    followed,
    caught,
    at,
    approved,
    depth,
    fade
  }: ReturnType<typeof placeSheet>) => {
    const shade = clamp(0.72 - depth * 0.17, 0.32, 1);
    const size = followed ? 1.35 : 1;
    const [w, h] = [0.19 * size, 0.14 * size];
    const corners = [at(-w, -h), at(w, -h), at(w, h), at(-w, h)];

    if (followed) {
      const colour = approved ? colours.approved : colours.followed;
      g.globalAlpha = 1;
      g.shadowColor = colour;
      g.shadowBlur = unit * 0.35;
      fill(corners, colour);
      g.shadowBlur = 0;
    }
    // An opaque base first, so sheets further back do not show through
    g.globalAlpha = fade;
    if (!followed) fill(corners, colours.ground);
    g.globalAlpha = fade * shade;
    if (!followed) {
      fill(corners, approved ? colours.approved : colours.sheet);
    }

    g.globalAlpha = fade * Math.min(1, shade + 0.15);
    const pen = Math.max(1, unit * 0.02);
    if (caught && !followed) {
      stroke([...corners, corners[0]], colours.followed, pen * 1.3);
    }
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

    drawMachine(false, time);
    // Furthest first. A followed sheet goes on top so it is never lost.
    placed = sheets
      .map((sheet) => placeSheet(sheet, time))
      .sort(
        (a, b) => Number(a.followed) - Number(b.followed) || b.depth - a.depth
      );
    placed.forEach(drawSheet);

    // Sheets move under a still mouse, so this is checked on every frame
    const { x, y } = mouse;
    caughtSheet = mouse.over ? sheetAt(x, y) : null;
    canvas.style.cursor =
      caughtSheet || (waiting && isGate(x, y)) ? 'pointer' : '';
    drawMachine(true, time);
    g.globalAlpha = 1;
    reportJob();
  };

  let placed: ReturnType<typeof placeSheet>[] = [];

  const jobStage = (x: number) => {
    if (job?.approved) return JOB_DONE;
    if (waiting) return JOB_WAIT;
    if (x < MACHINE.left) return 0;
    return x < (MACHINE.left + MACHINE.right) / 2 ? 1 : 2;
  };
  const reportJob = () => {
    const place = placed.find((item) => item.followed);
    if (!place) return;
    if (place.x > JOB_END_X || place.x < JOB_START_X) return endJob();
    const [x, y] = place.at(0, 0);
    onJob({ job: jobs, x, y, stage: jobStage(place.x) });
  };
  const endJob = () => {
    job = null;
    waiting = false;
    onJob(null);
  };

  // The sheet nearest to a point on the canvas, if it has yet to be approved
  const sheetAt = (x: number, y: number) => {
    let nearest: Sheet | null = null;
    let reach = unit * 0.35;
    for (const { sheet, home, fade, x: along } of placed) {
      const tooLate = along > JOB_STOPS[JOB_WAIT] - 0.3;
      if (fade < 0.6 || along < JOB_START_X + 0.2 || tooLate) continue;
      // Hold on to the caught sheet a little, so the choice does not flicker
      const grip = sheet === caughtSheet ? 0.7 : 1;
      const distance = Math.hypot(home[0] - x, home[1] - y) * grip;
      if (distance < reach) {
        nearest = sheet;
        reach = distance;
      }
    }
    return nearest;
  };
  const isGate = (x: number, y: number) => {
    const edges = [-MACHINE.depth, MACHINE.depth].flatMap((z) =>
      [-MACHINE.height, MACHINE.height].map((h) => project(GATE_X, h, z))
    );
    const xs = edges.map(([edge]) => edge);
    const ys = edges.map(([, edge]) => edge);
    return (
      x > Math.min(...xs) - 16 &&
      x < Math.max(...xs) + 16 &&
      y > Math.min(...ys) &&
      y < Math.max(...ys)
    );
  };

  let frame = 0;
  let onScreen = true;
  let playing = true;
  let clock = 0;
  let pace = 1;
  let last = 0;

  const drawNow = () => draw(lessMotion.matches && !job ? STILL_TIME : clock);

  // Moves the line on, slowing to a stop if a followed sheet reaches the gate
  const advance = (seconds: number) => {
    pace += ((job ? JOB_PACE : 1) - pace) * (1 - Math.exp(-seconds * 3));
    if (!job || job.approved) {
      clock += seconds * pace;
      return;
    }
    const left = job.waitAt - clock;
    clock += Math.min(left, seconds * pace * Math.min(1, left / 1.2 + 0.04));
    waiting = job.waitAt - clock < 0.01;
    sinceWaiting = waiting ? sinceWaiting + seconds : 0;
  };
  const tick = (ms: number) => {
    if (last) {
      const seconds = Math.min(0.1, (ms - last) / 1000);
      advance(seconds);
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
  new MutationObserver(drawNow).observe(root, {
    attributeFilter: ['data-theme']
  });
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

  const follow = (sheet: Sheet) => {
    if (lessMotion.matches && !job) clock = STILL_TIME;
    waiting = false;
    jobs++;
    job = {
      sheet,
      waitAt: clock + (JOB_STOPS[JOB_WAIT] - laneX(sheet, clock)) / SPEED,
      approved: false
    };
    update();
  };
  const approve = () => {
    if (!job || !waiting) return;
    job.approved = true;
    waiting = false;
    if (lessMotion.matches)
      clock += (GATE_X + 0.7 - JOB_STOPS[JOB_WAIT]) / SPEED;
    update();
  };

  canvas.addEventListener('click', ({ offsetX: x, offsetY: y }) => {
    const sheet = sheetAt(x, y);
    if (waiting && isGate(x, y)) approve();
    else if (sheet) follow(sheet);
  });

  return {
    setPlaying(value: boolean) {
      playing = value;
      update();
    },
    /** Follows a sheet that is about to go into the machine */
    followNext() {
      const time = lessMotion.matches ? STILL_TIME : clock;
      const distance = (sheet: Sheet) =>
        Math.abs(laneX(sheet, time) - JOB_STOPS[0]);
      // The middle lane at the front, where nothing hides the sheet
      const lane = sheets.filter(({ y, z }) => y === 0 && z < 0);
      follow(lane.reduce((a, b) => (distance(a) < distance(b) ? a : b)));
    },
    approve,
    stopFollowing() {
      endJob();
      update();
    },
    /** For visitors who ask for less motion: jumps to the next stage */
    nextStop() {
      if (!job) return;
      const x = laneX(job.sheet, clock);
      const next = JOB_STOPS.findIndex((stop) => stop > x + 0.01);
      if (next === -1) return;
      clock += (JOB_STOPS[next] - x) / SPEED;
      waiting = next === JOB_WAIT;
      update();
    }
  };
}
