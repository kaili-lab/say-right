import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/d1';
import { migrate } from 'drizzle-orm/d1/migrator';
import { getPlatformProxy } from 'wrangler';
import * as schema from '../../src/db/schema';

type D1Binding = Parameters<typeof drizzle>[0];

/**
 * Starts an empty, migrated D1 in the local simulator and connects through the production driver.
 * Most tests use LibSQL; use this one where the two drivers or their limits differ.
 */
export async function startLocalD1() {
  const proxy = await getPlatformProxy<{ DB: D1Binding }>({
    configPath: fileURLToPath(new URL('./wrangler.d1.toml', import.meta.url)),
    persist: false,
    remoteBindings: false
  });
  const db = drizzle(proxy.env.DB, { schema });
  await migrate(db, { migrationsFolder: fileURLToPath(new URL('../../drizzle', import.meta.url)) });
  return { binding: proxy.env.DB, db, dispose: proxy.dispose };
}

type Statement = ReturnType<D1Binding['prepare']>;

/**
 * Wraps a D1 binding so that a test can act between a handler's reads and its writes.
 * `before` sees the SQL of every statement or batch and may delay it.
 */
export function interceptD1(binding: D1Binding, before: (sql: string) => Promise<void>) {
  const originals = new WeakMap<object, { statement: Statement; sql: string }>();

  function wrap(statement: Statement, sql: string): Statement {
    const run = (method: 'run' | 'all' | 'raw') => async () => {
      await before(sql);
      return (statement[method] as () => Promise<unknown>)();
    };
    const wrapped = {
      bind: (...params: unknown[]) => wrap(statement.bind(...params), sql),
      run: run('run'),
      all: run('all'),
      raw: run('raw')
    } as unknown as Statement;
    originals.set(wrapped, { statement, sql });
    return wrapped;
  }

  const intercepted = {
    prepare: (sql: string) => wrap(binding.prepare(sql), sql),
    batch: async (statements: Statement[]) => {
      const batch = statements.map((statement) => originals.get(statement)!);
      await before(batch.map(({ sql }) => sql).join(';\n'));
      return binding.batch(batch.map(({ statement }) => statement));
    }
  } as unknown as D1Binding;
  return drizzle(intercepted, { schema });
}

/** Holds the first callers until `parties` of them have arrived, then lets them all go. */
export function createBarrier(parties: number) {
  let release: () => void;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  let arrived = 0;
  return async () => {
    arrived += 1;
    if (arrived === parties) {
      release();
    }
    await released;
  };
}
