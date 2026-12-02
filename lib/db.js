import mysql from 'mysql2/promise';

export const hayBase = () => Boolean(process.env.DB_USER && process.env.DB_PASSWORD && process.env.DB_NAME);

export function pool() {
  if (!hayBase()) throw new Error('Faltan las variables DB_USER, DB_PASSWORD o DB_NAME');
  globalThis.__pool ??= mysql.createPool({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    connectionLimit: 5,
  });
  return globalThis.__pool;
}

export async function consultar(sql, valores = []) {
  const [filas] = await pool().execute(sql, valores);
  return filas;
}

export async function transaccion(fn) {
  const con = await pool().getConnection();
  try {
    await con.beginTransaction();
    const r = await fn(async (sql, v = []) => (await con.execute(sql, v))[0]);
    await con.commit();
    return r;
  } catch (e) {
    await con.rollback();
    throw e;
  } finally {
    con.release();
  }
}
