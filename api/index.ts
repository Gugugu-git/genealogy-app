import type { VercelRequest, VercelResponse } from '@vercel/node'
import { Pool } from 'pg'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

const dbConfig = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
}

let pool: Pool | null = null

async function getConnection() {
  if (!pool) {
    pool = new Pool(dbConfig)
  }
  return pool
}

async function query(sql: string, params: any[] = []) {
  const conn = await getConnection()
  const result = await conn.query(sql, params)
  return result.rows
}

async function queryOne(sql: string, params: any[] = []) {
  const rows = await query(sql, params)
  return rows[0] || null
}

async function execute(sql: string, params: any[] = []) {
  const conn = await getConnection()
  await conn.query(sql, params)
}

const JWT_SECRET = process.env.JWT_SECRET || 'hu-clan-jwt-secret-2026'

async function verifyAuth(req: VercelRequest, res: VercelResponse): Promise<boolean> {
  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) {
    res.status(401).json({ code: 401, message: '未登录' })
    return false
  }
  try {
    jwt.verify(token, JWT_SECRET)
    return true
  } catch {
    res.status(401).json({ code: 401, message: 'token 无效或已过期' })
    return false
  }
}

async function handleHealth(req: VercelRequest, res: VercelResponse) {
  try {
    await getConnection()
    res.json({ status: 'ok', timestamp: new Date().toISOString() })
  } catch {
    res.status(503).json({ status: 'error', message: '数据库连接失败' })
  }
}

async function handleLogin(req: VercelRequest, res: VercelResponse) {
  try {
    const { username, password } = req.body
    const users = await query('SELECT userid, username, password, roleid, status FROM user_info WHERE username = $1', [username])
    
    if (users.length === 0) {
      return res.status(401).json({ code: 401, message: '用户名或密码错误' })
    }

    const user = users[0] as any
    if (user.status === 0) {
      return res.status(401).json({ code: 401, message: '账号已被禁用' })
    }

    const isValid = await bcrypt.compare(password, user.password)
    if (!isValid) {
      return res.status(401).json({ code: 401, message: '用户名或密码错误' })
    }

    const roles = await query('SELECT roleid, rolename, permissions FROM role_info WHERE roleid = $1', [user.roleid])
    const role = roles[0] as any

    const token = jwt.sign(
      { userId: user.userid, username: user.username, roleId: user.roleid, roleName: role.rolename },
      JWT_SECRET,
      { expiresIn: '7d' }
    )

    res.json({
      code: 200,
      message: '登录成功',
      data: {
        token,
        user: { userId: user.userid, username: user.username, roleId: user.roleid, roleName: role.rolename, permissions: role.permissions }
      }
    })
  } catch (error) {
    res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
  }
}

async function handleGetMembers(req: VercelRequest, res: VercelResponse) {
  if (!await verifyAuth(req, res)) return
  
  try {
    const page = Number((req.query as any).page) || 1
    const pageSize = Number((req.query as any).pageSize) || 10
    const offset = (page - 1) * pageSize
    const keyword = (req.query as any).keyword as string
    const generation = (req.query as any).generation ? Number((req.query as any).generation) : undefined
    const gender = (req.query as any).gender as string

    let sql = 'SELECT * FROM member_info'
    const params: any[] = []
    let paramIndex = 1
    const conditions: string[] = []

    if (keyword) {
      conditions.push(`name LIKE $${paramIndex++}`)
      params.push(`%${keyword}%`)
    }
    if (generation !== undefined) {
      conditions.push(`generation = $${paramIndex++}`)
      params.push(generation)
    }
    if (gender) {
      conditions.push(`gender = $${paramIndex++}`)
      params.push(gender)
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ')
    }

    const countSql = sql.replace('SELECT *', 'SELECT COUNT(*) as total')
    const countResult = await query(countSql, params)
    const total = (countResult[0] as any)?.total || 0

    sql += ` ORDER BY generation, name OFFSET $${paramIndex} LIMIT $${paramIndex + 1}`
    params.push(offset, pageSize)

    const list = await query(sql, params)

    res.json({ code: 200, message: 'success', data: { list, total, page, pageSize } })
  } catch (error) {
    res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
  }
}

async function handleGetStatistics(req: VercelRequest, res: VercelResponse) {
  if (!await verifyAuth(req, res)) return
  
  try {
    const memberCount = await query('SELECT COUNT(*) as count FROM member_info')
    const generationCount = await query('SELECT COUNT(*) as count FROM generation_info')
    const maleCount = await query('SELECT COUNT(*) as count FROM member_info WHERE gender = $1', ['男'])
    const femaleCount = await query('SELECT COUNT(*) as count FROM member_info WHERE gender = $1', ['女'])

    res.json({
      code: 200,
      message: 'success',
      data: {
        totalMembers: (memberCount[0] as any)?.count || 0,
        totalGenerations: (generationCount[0] as any)?.count || 0,
        maleCount: (maleCount[0] as any)?.count || 0,
        femaleCount: (femaleCount[0] as any)?.count || 0
      }
    })
  } catch (error) {
    res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const url = new URL(req.url || '', 'http://localhost')
  const path = url.pathname

  try {
    if (req.method === 'GET' && path === '/api/health') {
      await handleHealth(req, res)
    } else if (req.method === 'POST' && path === '/api/auth/login') {
      await handleLogin(req, res)
    } else if (req.method === 'GET' && path === '/api/members') {
      await handleGetMembers(req, res)
    } else if (req.method === 'GET' && path === '/api/system/statistics') {
      await handleGetStatistics(req, res)
    } else {
      res.status(404).json({ code: 404, message: 'Not found' })
    }
  } catch (error) {
    res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
  }
}
