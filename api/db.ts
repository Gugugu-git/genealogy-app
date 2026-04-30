import { Pool, QueryResult } from 'pg'
import dotenv from 'dotenv'

dotenv.config()

const dbConfig = {
  host: process.env['DB_HOST'],
  port: Number(process.env['DB_PORT']) || 5432,
  user: process.env['DB_USER'],
  password: process.env['DB_PASSWORD'],
  database: process.env['DB_NAME'],
  ssl: process.env['NODE_ENV'] === 'production' ? { rejectUnauthorized: false } : false,
}

let pool: Pool | null = null

export async function getConnection(): Promise<Pool> {
  if (pool) {
    return pool
  }
  try {
    pool = new Pool(dbConfig)
    await pool.connect()
    console.log('PostgreSQL 数据库连接成功')
    return pool
  } catch (error) {
    console.error('PostgreSQL 数据库连接失败:', error)
    throw error
  }
}

export async function query<T extends Record<string, unknown>>(
  sqlQuery: string,
  params?: unknown[],
): Promise<T[]> {
  const conn = await getConnection()
  const result: QueryResult<T> = await conn.query(sqlQuery, params)
  return result.rows
}

export async function queryOne<T extends Record<string, unknown>>(
  sqlQuery: string,
  params?: unknown[],
): Promise<T | null> {
  const conn = await getConnection()
  const result: QueryResult<T> = await conn.query(sqlQuery, params)
  return result.rows.length > 0 ? result.rows[0] : null
}

export async function execute(sqlQuery: string, params?: unknown[]): Promise<void> {
  const conn = await getConnection()
  await conn.query(sqlQuery, params)
}

export async function insertReturning<T extends Record<string, unknown>>(
  sqlQuery: string,
  params?: unknown[],
): Promise<T> {
  const conn = await getConnection()
  const result: QueryResult<T> = await conn.query(sqlQuery, params)
  return result.rows[0]
}

export async function transaction<T>(
  callback: (client: Pool) => Promise<T>,
): Promise<T> {
  const conn = await getConnection()
  const client = await conn.connect()
  
  try {
    await client.query('BEGIN')
    const result = await callback(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
