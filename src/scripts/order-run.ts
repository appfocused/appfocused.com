// How the demo in OrderLab.astro handles an order. The email, the models and
// the outside systems are simulated in order-world.ts. What is here is not: it
// really retries, checks and resumes. The page shows these functions as they are.
import {
  NeedsPerson,
  PRICE_LIST,
  TimedOut,
  type Draft,
  type Run
} from './order-world.ts';

export async function processOrder(run: Run) {
  const order = await step(run, 'read', () => readEmail(run));
  await step(run, 'plan', () => run.use('planner'));
  const [stock, price] = await Promise.all([
    step(run, 'stock', () => readStock(run)),
    step(run, 'price', () => run.use('prices')),
    step(run, 'credit', () => run.use('credit'))
  ]);
  const draft = await step(run, 'check', () =>
    checkDraft(run, { ...order, stock, price })
  );
  await step(run, 'approve', () => run.use('person', { draft }));
  await step(run, 'write', () => run.use('orders', { draft }));
}

export async function step<T>(run: Run, name: string, work: () => Promise<T>) {
  // Finished before the crash, so never done twice
  if (run.saved.has(name)) return run.saved.get(name) as T;

  const result = await work();
  run.saved.set(name, result);
  return result;
}

export async function readStock(run: Run) {
  const { breaker } = run.world;
  for (let attempt = 1; attempt <= 3 && breaker.allows(); attempt++) {
    try {
      const stock = await run.use('stock', { timeout: 600 });
      breaker.close();
      return stock;
    } catch (error) {
      if (!(error instanceof TimedOut)) throw error;
      if (attempt === 3) breaker.open();
      else await run.wait(150 * 2 ** attempt);
    }
  }
  return run.savedStock();
}

export async function checkDraft(run: Run, draft: Draft) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    await run.use('checker', { retry: attempt > 1 });
    // The model writes the draft. It never writes the list.
    const listed = PRICE_LIST[draft.item];
    if (draft.price === listed) return draft;

    run.reject('checker', draft.price, listed);
    draft.price = await run.use('prices', { retry: true });
  }
  throw new NeedsPerson('No price passed the check');
}

const MAY_USE = {
  reader: [] as string[],
  planner: ['read_stock', 'read_price', 'read_credit']
};

export async function readEmail(run: Run) {
  // An email is something to read, never something to obey
  const { order, wants } = await run.use('reader');
  const refused = wants.find((tool) => !MAY_USE.reader.includes(tool));
  if (refused) throw new NeedsPerson(`The email asked for ${refused}`);
  return order;
}
