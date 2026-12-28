// Imita el binding de D1 sobre sql.js, para ejecutar functions/api tal cual en el navegador.
export function createD1(sqlite) {
  sqlite.run('PRAGMA foreign_keys = ON');

  const statement = (sql, args = []) => {
    const execute = () => {
      const prepared = sqlite.prepare(sql, args);
      try {
        const results = [];
        while (prepared.step()) results.push(prepared.getAsObject());
        return { results };
      } finally {
        prepared.free();
      }
    };
    return {
      execute,
      bind: (...values) => statement(sql, values),
      all: async () => execute(),
      run: async () => execute(),
      first: async () => execute().results[0] ?? null,
    };
  };

  return {
    prepare: (sql) => statement(sql),
    async batch(statements) {
      sqlite.run('BEGIN');
      try {
        const results = statements.map((s) => s.execute());
        sqlite.run('COMMIT');
        return results;
      } catch (error) {
        sqlite.run('ROLLBACK');
        throw error;
      }
    },
  };
}
