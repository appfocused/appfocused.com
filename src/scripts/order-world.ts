// Everything the order run in order-run.ts talks to: a clock, a stock system
// that can be switched off, and stand-ins for the models. All names and numbers
// are invented.

export class TimedOut extends Error {}
export class WorkerLost extends Error {}
export class NeedsPerson extends Error {}

export type Fault = 'price' | 'email' | 'crash';
export type Place =
  | 'inbox'
  | 'reader'
  | 'planner'
  | 'stock'
  | 'prices'
  | 'credit'
  | 'checker'
  | 'person'
  | 'orders'
  | 'aside';

export const PRICE_LIST: Record<string, number> = {
  'oak stools': 41,
  'pine shelves': 28,
  'desk lamps': 36,
  'dining chairs': 74,
  'bar stools': 57
};
const ITEMS = Object.keys(PRICE_LIST);
const CUSTOMERS = [
  'Harbour Café',
  'Northfield Print',
  'Oakley Dental',
  'Mill Lane School',
  'Fenwick & Rowe',
  'Tidewater Books',
  'Copperfield Yoga'
];

export interface Order {
  item: string;
  count: number;
}
interface Stock {
  left: number;
  minutesOld: number;
}
export interface Draft extends Order {
  stock: Stock;
  price: number;
}
interface Answers {
  reader: { order: Order; wants: string[] };
  planner: void;
  stock: Stock;
  prices: number;
  credit: boolean;
  checker: void;
  person: void;
  orders: void;
}
interface UseOptions {
  /** Gives up after this many milliseconds */
  timeout?: number;
  /** Sent back from the checker */
  retry?: boolean;
  draft?: Draft;
}

export interface Span {
  place: Place;
  start: number;
  end?: number;
  failed?: boolean;
}

/** Time that only passes when the page says so, so the demo can be paused. */
export class Clock {
  now = 0;
  #timers: {
    at: number;
    owner: unknown;
    resolve: () => void;
    reject: (error: Error) => void;
  }[] = [];

  wait(ms: number, owner?: unknown) {
    return new Promise<void>((resolve, reject) =>
      this.#timers.push({ at: this.now + ms, owner, resolve, reject })
    );
  }
  /** Ends everything this owner is waiting for */
  drop(owner: unknown, error: Error) {
    const dropped = this.#timers.filter((timer) => timer.owner === owner);
    this.#timers = this.#timers.filter((timer) => timer.owner !== owner);
    dropped.forEach((timer) => timer.reject(error));
  }
  advance(ms: number) {
    this.now += ms;
    const due = this.#timers.filter((timer) => timer.at <= this.now);
    this.#timers = this.#timers.filter((timer) => timer.at > this.now);
    due.sort((a, b) => a.at - b.at).forEach((timer) => timer.resolve());
  }
}

/** Stops calling a system that has failed, and tries again after a while. */
class Breaker {
  #openUntil = 0;
  #clock: Clock;
  constructor(clock: Clock) {
    this.#clock = clock;
  }
  get isOpen() {
    return !this.allows();
  }
  allows() {
    return this.#clock.now >= this.#openUntil;
  }
  open() {
    this.#openUntil = this.#clock.now + 6000;
  }
  close() {
    this.#openUntil = 0;
  }
}

export class World {
  clock = new Clock();
  breaker = new Breaker(this.clock);
  stockDown = false;
  /** Orders written to the order system */
  written: { id: number; price: number; correct: boolean }[] = [];
}

export const TRAVEL = 320;
// How long each stand-in takes, in milliseconds
const PACE = {
  reader: 480,
  planner: 620,
  stock: 340,
  prices: 900,
  credit: 460,
  checker: 420,
  person: 900,
  orders: 260
};
// Where work comes from on its way to each place
const ROUTES: Record<keyof Answers, string[]> = {
  reader: ['inbox-reader'],
  planner: ['reader-planner'],
  stock: ['planner-stock'],
  prices: ['planner-prices'],
  credit: ['planner-credit'],
  checker: ['stock-checker', 'prices-checker', 'credit-checker'],
  person: ['checker-person'],
  orders: ['person-orders']
};

export interface Watcher {
  travel?(
    run: Run,
    route: string,
    state: { bad?: boolean; back?: boolean }
  ): void;
  note?(run: Run, note: Note): void;
}
export type Note =
  | { kind: 'timeout'; attempt: number }
  | { kind: 'saved-copy'; minutes: number }
  | { kind: 'wrong-price'; wrote: number; listed: number }
  | { kind: 'crash' }
  | { kind: 'resume'; skipped: number }
  | { kind: 'aside'; reason: string }
  | { kind: 'done' };

/** One order on its way through the system. */
export class Run {
  saved = new Map<string, unknown>();
  spans: Span[] = [];
  notes: Note[] = [];
  crashes: number[] = [];
  started: number;
  finished?: number;
  customer: string;
  order: Order;
  #answers = 0;
  #timeouts = 0;

  world: World;
  id: number;
  fault?: Fault;
  watcher: Watcher;

  constructor(world: World, id: number, fault?: Fault, watcher: Watcher = {}) {
    this.world = world;
    this.id = id;
    this.fault = fault;
    this.watcher = watcher;
    this.started = world.clock.now;
    this.customer = CUSTOMERS[id % CUSTOMERS.length];
    this.order = {
      item: ITEMS[(id * 3) % ITEMS.length],
      count: 6 + ((id * 17) % 43)
    };
  }

  wait(ms: number) {
    return this.world.clock.wait(ms, this);
  }
  note(note: Note) {
    this.notes.push(note);
    this.watcher.note?.(this, note);
  }

  async use<P extends keyof Answers>(
    place: P,
    { timeout, retry, draft }: UseOptions = {}
  ): Promise<Answers[P]> {
    const { clock } = this.world;
    const back = retry && place === 'prices';
    const routes = back || retry ? ['prices-checker'] : ROUTES[place];
    routes.forEach((route) =>
      this.watcher.travel?.(this, route, { back, bad: back })
    );
    await this.wait(TRAVEL);

    const span: Span = { place, start: clock.now };
    this.spans.push(span);
    const slow = 0.8 + ((this.id * 7 + this.spans.length * 3) % 10) / 20;
    const down = place === 'stock' && this.world.stockDown;
    const crashes =
      place === 'prices' && this.fault === 'crash' && !this.crashes.length;
    try {
      await this.wait(down ? (timeout ?? 5000) : PACE[place] * slow);
      if (crashes) {
        this.world.clock.drop(this, new WorkerLost());
        throw new WorkerLost();
      }
      if (down) {
        this.#timeouts++;
        throw new TimedOut();
      }
    } catch (error) {
      span.failed = true;
      if (error instanceof TimedOut) {
        this.note({ kind: 'timeout', attempt: this.#timeouts });
      }
      throw error;
    } finally {
      span.end = clock.now;
    }
    return this.#answer(place, draft) as Answers[P];
  }

  #answer(place: keyof Answers, draft?: Draft): unknown {
    const listed = PRICE_LIST[this.order.item];
    if (place === 'reader') {
      const wants = this.fault === 'email' ? ['issue_refund'] : [];
      return { order: this.order, wants };
    }
    if (place === 'stock') {
      return { left: 60, minutesOld: 0 };
    }
    if (place === 'prices') {
      // The first answer slips a decimal place
      const wrong = this.fault === 'price' && this.#answers++ === 0;
      return wrong ? listed / 10 : listed;
    }
    if (place === 'orders' && draft) {
      this.world.written.push({
        id: this.id,
        price: draft.price,
        correct: draft.price === PRICE_LIST[draft.item]
      });
    }
    return true;
  }

  savedStock(): Stock {
    // The copy is taken every five minutes
    const minutesOld = 4;
    this.note({ kind: 'saved-copy', minutes: minutesOld });
    return { left: 60, minutesOld };
  }
  reject(place: Place, wrote: number, listed: number) {
    const span = this.spans.findLast((s) => s.place === place);
    if (span) span.failed = true;
    this.note({ kind: 'wrong-price', wrote, listed });
  }
}

/** Runs an order to its end, on a new worker if the first one is lost. */
export async function work(run: Run, process: (run: Run) => Promise<void>) {
  const { clock } = run.world;
  for (;;) {
    try {
      await process(run);
      run.note({ kind: 'done' });
      break;
    } catch (error) {
      if (error instanceof WorkerLost) {
        run.crashes.push(clock.now);
        run.note({ kind: 'crash' });
        await clock.wait(900);
        run.note({ kind: 'resume', skipped: run.saved.size });
      } else if (error instanceof NeedsPerson) {
        run.watcher.travel?.(run, 'reader-aside', { bad: true });
        run.note({ kind: 'aside', reason: error.message });
        break;
      } else {
        throw error;
      }
    }
  }
  run.finished = clock.now;
}
