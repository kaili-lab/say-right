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

type D1Hooks = {
  /** Sees the SQL of every statement or batch and may delay it. */
  before?: (sql: string) => Promise<void>;
  /** Called once per round trip, with the number of rows it returned. */
  after?: (sql: string, rowCount: number) => void;
};

/** Wraps a D1 binding so that a test can act between a handler's reads and its writes, or record its queries. */
export function interceptD1(binding: D1Binding, { before, after }: D1Hooks) {
  const originals = new WeakMap<object, { statement: Statement; sql: string }>();

  function wrap(statement: Statement, sql: string): Statement {
    const run = (method: 'run' | 'all' | 'raw') => async () => {
      await before?.(sql);
      const result = await (statement[method] as () => Promise<unknown[] | { results?: unknown[] }>)();
      after?.(sql, Array.isArray(result) ? result.length : (result.results?.length ?? 0));
      return result;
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
      const sql = batch.map((item) => item.sql).join(';\n');
      await before?.(sql);
      const results: Array<{ results: unknown[] }> = await binding.batch(
        batch.map(({ statement }) => statement)
      );
      after?.(sql, results.reduce((sum, result) => sum + result.results.length, 0));
      return results;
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
