import type { VercelRequest, VercelResponse } from '@vercel/node'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import dotenv from 'dotenv'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { Pool } from 'pg'

dotenv.config()

const app = express()

app.use(helmet())
app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

const JWT_SECRET = process.env['JWT_SECRET'] || 'hu-clan-jwt-secret-2026'
const JWT_EXPIRES_IN = process.env['JWT_EXPIRES_IN'] || '7d'

const dbConfig = {
  host: process.env['DB_HOST'],
  port: Number(process.env['DB_PORT']) || 5432,
  user: process.env['DB_USER'],
  password: process.env['DB_PASSWORD'],
  database: process.env['DB_NAME'],
  ssl: process.env['NODE_ENV'] === 'production' ? { rejectUnauthorized: false } : false,
}

let pool: Pool | null = null

async function getConnection(): Promise<Pool> {
  if (pool) return pool
  pool = new Pool(dbConfig)
  await pool.connect()
  return pool
}

async function query<T extends Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]> {
  const conn = await getConnection()
  const result = await conn.query<T>(sql, params)
  return result.rows
}

async function queryOne<T extends Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | null> {
  const conn = await getConnection()
  const result = await conn.query<T>(sql, params)
  return result.rows.length > 0 ? result.rows[0] : null
}

async function execute(sql: string, params?: unknown[]): Promise<void> {
  const conn = await getConnection()
  await conn.query(sql, params)
}

async function insertReturning<T extends Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T> {
  const conn = await getConnection()
  const result = await conn.query<T>(sql, params)
  return result.rows[0]
}

async function authMiddleware(req: VercelRequest, res: VercelResponse, next: () => void) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '')
    if (!token) {
      return res.status(401).json({ code: 401, message: '未登录' })
    }
    
    jwt.verify(token, JWT_SECRET)
    next()
  } catch {
    return res.status(401).json({ code: 401, message: 'token 无效或已过期' })
  }
}

app.get('/api/health', async (_req: VercelRequest, res: VercelResponse) => {
  try {
    await getConnection()
    res.json({ status: 'ok', timestamp: new Date().toISOString() })
  } catch {
    res.status(503).json({ status: 'error', message: '数据库连接失败' })
  }
})

app.post('/api/auth/login', async (req: VercelRequest, res: VercelResponse) => {
  try {
    const { username, password } = req.body
    
    const users = await query<{ userid: number; username: string; password: string; roleid: number; status: number }>(
      'SELECT userid, username, password, roleid, status FROM user_info WHERE username = $1',
      [username],
    )

    if (users.length === 0) {
      return res.status(401).json({ code: 401, message: '用户名或密码错误' })
    }

    const user = users[0]

    if (user.status === 0) {
      return res.status(401).json({ code: 401, message: '账号已被禁用' })
    }

    const isPasswordValid = await bcrypt.compare(password, user.password)
    if (!isPasswordValid) {
      return res.status(401).json({ code: 401, message: '用户名或密码错误' })
    }

    const roles = await query<{ roleid: number; rolename: string; permissions: string | null }>(
      'SELECT roleid, rolename, permissions FROM role_info WHERE roleid = $1',
      [user.roleid],
    )
    const role = roles[0]

    const token = jwt.sign(
      { userId: user.userid, username: user.username, roleId: user.roleid, roleName: role.rolename },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN },
    )

    res.json({
      code: 200,
      message: '登录成功',
      data: {
        token,
        user: { userId: user.userid, username: user.username, roleId: user.roleid, roleName: role.rolename, permissions: role.permissions },
      },
    })
  } catch (error) {
    res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
  }
})

app.get('/api/members', async (req: VercelRequest, res: VercelResponse) => {
  await authMiddleware(req, res, async () => {
    try {
      const page = parseInt(req.query.page as string) || 1
      const pageSize = parseInt(req.query.pageSize as string) || 10
      const offset = (page - 1) * pageSize
      const keyword = req.query.keyword as string
      const generation = req.query.generation ? parseInt(req.query.generation as string) : undefined
      const gender = req.query.gender as string

      let sql = 'SELECT * FROM member_info'
      const params: unknown[] = []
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
      const countResult = await query<{ total: number }>(countSql, params)
      const total = countResult[0]?.total ?? 0

      sql += ` ORDER BY generation, name OFFSET $${paramIndex} LIMIT $${paramIndex + 1}`
      params.push(offset, pageSize)

      const list = await query(sql, params)

      res.json({ code: 200, message: 'success', data: { list, total, page, pageSize } })
    } catch (error) {
      res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
    }
  })
})

app.get('/api/members/:id', async (req: VercelRequest, res: VercelResponse) => {
  await authMiddleware(req, res, async () => {
    try {
      const id = parseInt(req.params.id)
      const member = await queryOne('SELECT * FROM member_info WHERE memberid = $1', [id])
      if (!member) {
        return res.status(404).json({ code: 404, message: '族员不存在' })
      }
      res.json({ code: 200, message: 'success', data: member })
    } catch (error) {
      res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
    }
  })
})

app.post('/api/members', async (req: VercelRequest, res: VercelResponse) => {
  await authMiddleware(req, res, async () => {
    try {
      const { name, gender, generation, birthDate, deathDate, fatherId, motherId, spouseId, remark } = req.body

      if (!name) return res.status(400).json({ code: 400, message: '姓名不能为空' })
      if (gender !== '男' && gender !== '女') return res.status(400).json({ code: 400, message: '性别必须为男或女' })
      if (!generation || generation < 1) return res.status(400).json({ code: 400, message: '世代必须大于0' })

      const result = await insertReturning<{ memberid: number }>(
        'INSERT INTO member_info (name, gender, generation, birthdate, deathdate, fatherid, motherid, spouseid, remark) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING memberid',
        [name, gender, generation, birthDate || null, deathDate || null, fatherId || null, motherId || null, spouseId || null, remark || null],
      )

      const memberId = result.memberid
      if (spouseId) {
        await execute('UPDATE member_info SET spouseid = $1 WHERE memberid = $2', [memberId, spouseId])
      }

      res.json({ code: 200, message: '创建成功', data: { memberId } })
    } catch (error) {
      res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
    }
  })
})

app.put('/api/members/:id', async (req: VercelRequest, res: VercelResponse) => {
  await authMiddleware(req, res, async () => {
    try {
      const id = parseInt(req.params.id)
      const { name, gender, generation, birthDate, deathDate, fatherId, motherId, spouseId, remark } = req.body

      const existing = await queryOne('SELECT spouseid FROM member_info WHERE memberid = $1', [id])
      if (!existing) return res.status(404).json({ code: 404, message: '族员不存在' })

      if (gender && gender !== '男' && gender !== '女') return res.status(400).json({ code: 400, message: '性别必须为男或女' })

      const oldSpouseId = existing.spouseid as number | null
      if (spouseId !== undefined && spouseId !== oldSpouseId) {
        if (oldSpouseId) await execute('UPDATE member_info SET spouseid = NULL WHERE memberid = $1', [oldSpouseId])
        if (spouseId) {
          const spouse = await queryOne('SELECT memberid FROM member_info WHERE memberid = $1', [spouseId])
          if (!spouse) return res.status(400).json({ code: 400, message: '配偶不存在' })
          await execute('UPDATE member_info SET spouseid = $1 WHERE memberid = $2', [id, spouseId])
        }
      }

      const updates: string[] = []
      const params: unknown[] = []
      let paramIndex = 1

      if (name !== undefined) { updates.push(`name = $${paramIndex++}`); params.push(name) }
      if (gender !== undefined) { updates.push(`gender = $${paramIndex++}`); params.push(gender) }
      if (generation !== undefined) { updates.push(`generation = $${paramIndex++}`); params.push(generation) }
      if (birthDate !== undefined) { updates.push(`birthdate = $${paramIndex++}`); params.push(birthDate || null) }
      if (deathDate !== undefined) { updates.push(`deathdate = $${paramIndex++}`); params.push(deathDate || null) }
      if (fatherId !== undefined) { updates.push(`fatherid = $${paramIndex++}`); params.push(fatherId || null) }
      if (motherId !== undefined) { updates.push(`motherid = $${paramIndex++}`); params.push(motherId || null) }
      if (spouseId !== undefined) { updates.push(`spouseid = $${paramIndex++}`); params.push(spouseId || null) }
      if (remark !== undefined) { updates.push(`remark = $${paramIndex++}`); params.push(remark || null) }

      if (updates.length > 0) {
        params.push(id)
        await execute(`UPDATE member_info SET ${updates.join(', ')} WHERE memberid = $${paramIndex}`, params)
      }

      res.json({ code: 200, message: '更新成功', data: null })
    } catch (error) {
      res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
    }
  })
})

app.delete('/api/members/:id', async (req: VercelRequest, res: VercelResponse) => {
  await authMiddleware(req, res, async () => {
    try {
      const id = parseInt(req.params.id)
      const existing = await queryOne('SELECT spouseid FROM member_info WHERE memberid = $1', [id])
      if (!existing) return res.status(404).json({ code: 404, message: '族员不存在' })

      const childCount = await query<{ count: number }>(
        'SELECT COUNT(*) as count FROM member_info WHERE fatherid = $1 OR motherid = $1',
        [id],
      )
      if (childCount[0]?.count > 0) {
        return res.status(400).json({ code: 400, message: '该族员有子女关联，无法删除' })
      }

      if (existing.spouseid) {
        await execute('UPDATE member_info SET spouseid = NULL WHERE memberid = $1', [existing.spouseid])
      }

      await execute('DELETE FROM member_info WHERE memberid = $1', [id])
      res.json({ code: 200, message: '删除成功', data: null })
    } catch (error) {
      res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
    }
  })
})

app.get('/api/members/:id/children', async (req: VercelRequest, res: VercelResponse) => {
  await authMiddleware(req, res, async () => {
    try {
      const id = parseInt(req.params.id)
      const children = await query('SELECT * FROM member_info WHERE fatherid = $1 OR motherid = $1 ORDER BY birthdate', [id])
      res.json({ code: 200, message: 'success', data: children })
    } catch (error) {
      res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
    }
  })
})

app.get('/api/members/:id/spouse', async (req: VercelRequest, res: VercelResponse) => {
  await authMiddleware(req, res, async () => {
    try {
      const id = parseInt(req.params.id)
      const member = await queryOne<{ spouseid: number | null }>('SELECT spouseid FROM member_info WHERE memberid = $1', [id])
      if (!member || !member.spouseid) {
        return res.json({ code: 200, message: 'success', data: null })
      }
      const spouse = await queryOne('SELECT * FROM member_info WHERE memberid = $1', [member.spouseid])
      res.json({ code: 200, message: 'success', data: spouse || null })
    } catch (error) {
      res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
    }
  })
})

app.get('/api/members/:id/parents', async (req: VercelRequest, res: VercelResponse) => {
  await authMiddleware(req, res, async () => {
    try {
      const id = parseInt(req.params.id)
      const member = await queryOne<{ fatherid: number | null; motherid: number | null }>(
        'SELECT fatherid, motherid FROM member_info WHERE memberid = $1',
        [id],
      )
      if (!member) return res.status(404).json({ code: 404, message: '族员不存在' })

      const father = member.fatherid ? await queryOne('SELECT * FROM member_info WHERE memberid = $1', [member.fatherid]) : null
      const mother = member.motherid ? await queryOne('SELECT * FROM member_info WHERE memberid = $1', [member.motherid]) : null

      res.json({ code: 200, message: 'success', data: { father, mother } })
    } catch (error) {
      res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
    }
  })
})

app.get('/api/members/generation/:gen', async (req: VercelRequest, res: VercelResponse) => {
  await authMiddleware(req, res, async () => {
    try {
      const gen = parseInt(req.params.gen)
      const members = await query('SELECT * FROM member_info WHERE generation = $1 ORDER BY name', [gen])
      res.json({ code: 200, message: 'success', data: members })
    } catch (error) {
      res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
    }
  })
})

app.post('/api/members/import', async (req: VercelRequest, res: VercelResponse) => {
  await authMiddleware(req, res, async () => {
    try {
      const { data, format } = req.body
      if (!data) return res.status(400).json({ code: 400, message: '请提供导入数据' })

      let records: Record<string, unknown>[] = []
      
      if (format === 'json') {
        records = Array.isArray(data) ? data : []
      } else {
        const csv = String(data)
          .replace(/\r\n/g, '\n')
          .replace(/\r/g, '\n')
        const lines = csv.split('\n').filter(line => line.trim())
        if (lines.length < 2) return res.json({ code: 200, message: 'success', data: { successCount: 0, failCount: 0, errors: [] } })

        const headers = lines[0].split(',').map(h => h.toLowerCase().trim())
        for (let i = 1; i < lines.length; i++) {
          const fields = lines[i].split(',')
          const record: Record<string, unknown> = {}
          for (let j = 0; j < headers.length && j < fields.length; j++) {
            record[headers[j]] = fields[j].trim()
          }
          records.push(record)
        }
      }

      const errors: { line: number; content: string; error: string }[] = []
      const validItems: { name: string; gender: string; generation: number; birthDate: string | null; deathDate: string | null; fatherId: number | null; motherId: number | null; spouseId: number | null; remark: string | null }[] = []

      for (let i = 0; i < records.length; i++) {
        const item = records[i]
        const name = String(item['name'] ?? item['姓名'] ?? '')
        const gender = String(item['gender'] ?? item['性别'] ?? '')
        const genValue = item['generation'] ?? item['世代']
        const generation = Number(genValue)

        const itemErrors: string[] = []
        if (!name) itemErrors.push('姓名不能为空')
        if (!gender || (gender !== '男' && gender !== '女')) itemErrors.push('性别必须为"男"或"女"')
        if (isNaN(generation) || generation < 1) itemErrors.push('世代必须为正整数')

        if (itemErrors.length > 0) {
          errors.push({ line: i + 1, content: name || JSON.stringify(item), error: itemErrors.join('; ') })
        } else {
          validItems.push({
            name,
            gender,
            generation,
            birthDate: String(item['birthDate'] ?? item['出生日期'] ?? '') || null,
            deathDate: String(item['deathDate'] ?? item['逝世日期'] ?? '') || null,
            fatherId: item['fatherId'] ?? item['父亲ID'] ? Number(item['fatherId'] ?? item['父亲ID']) : null,
            motherId: item['motherId'] ?? item['母亲ID'] ? Number(item['motherId'] ?? item['母亲ID']) : null,
            spouseId: item['spouseId'] ?? item['配偶ID'] ? Number(item['spouseId'] ?? item['配偶ID']) : null,
            remark: String(item['remark'] ?? item['备注'] ?? '') || null,
          })
        }
      }

      let successCount = 0
      for (const item of validItems) {
        await execute(
          'INSERT INTO member_info (name, gender, generation, birthdate, deathdate, fatherid, motherid, spouseid, remark) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
          [item.name, item.gender, item.generation, item.birthDate, item.deathDate, item.fatherId, item.motherId, item.spouseId, item.remark],
        )
        successCount++
      }

      res.json({ code: 200, message: '导入完成', data: { successCount, failCount: errors.length, errors } })
    } catch (error) {
      res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
    }
  })
})

app.get('/api/members/export', async (req: VercelRequest, res: VercelResponse) => {
  await authMiddleware(req, res, async () => {
    try {
      const format = (req.query.format as string) || 'json'
      const members = await query('SELECT * FROM member_info ORDER BY generation, memberid')

      if (format === 'csv') {
        const header = 'memberId,name,gender,generation,birthDate,deathDate,remark'
        const rows = members.map(m => {
          const birthDate = m.birthdate || ''
          const deathDate = m.deathdate || ''
          const remark = m.remark || ''
          return `${m.memberid},${m.name},${m.gender},${m.generation},${birthDate},${deathDate},${remark}`
        })
        const csv = [header, ...rows].join('\n')
        res.setHeader('Content-Type', 'text/csv')
        res.setHeader('Content-Disposition', 'attachment; filename="members.csv"')
        res.send(csv)
      } else {
        res.json({ code: 200, message: 'success', data: members })
      }
    } catch (error) {
      res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
    }
  })
})

app.get('/api/generations', async (req: VercelRequest, res: VercelResponse) => {
  await authMiddleware(req, res, async () => {
    try {
      const generations = await query('SELECT * FROM generation_info ORDER BY generation')
      res.json({ code: 200, message: 'success', data: generations })
    } catch (error) {
      res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
    }
  })
})

app.post('/api/generations', async (req: VercelRequest, res: VercelResponse) => {
  await authMiddleware(req, res, async () => {
    try {
      const { generation, name, description } = req.body
      if (!generation || generation < 1) return res.status(400).json({ code: 400, message: '世代必须大于0' })
      if (!name) return res.status(400).json({ code: 400, message: '字辈名称不能为空' })

      const existing = await queryOne('SELECT generation FROM generation_info WHERE generation = $1', [generation])
      if (existing) return res.status(400).json({ code: 400, message: '该世代已存在' })

      await execute(
        'INSERT INTO generation_info (generation, name, description) VALUES ($1, $2, $3)',
        [generation, name, description || null],
      )

      res.json({ code: 200, message: '创建成功', data: null })
    } catch (error) {
      res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
    }
  })
})

app.put('/api/generations/:gen', async (req: VercelRequest, res: VercelResponse) => {
  await authMiddleware(req, res, async () => {
    try {
      const gen = parseInt(req.params.gen)
      const { name, description } = req.body

      const existing = await queryOne('SELECT generation FROM generation_info WHERE generation = $1', [gen])
      if (!existing) return res.status(404).json({ code: 404, message: '世代不存在' })

      await execute(
        'UPDATE generation_info SET name = $1, description = $2 WHERE generation = $3',
        [name, description || null, gen],
      )

      res.json({ code: 200, message: '更新成功', data: null })
    } catch (error) {
      res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
    }
  })
})

app.delete('/api/generations/:gen', async (req: VercelRequest, res: VercelResponse) => {
  await authMiddleware(req, res, async () => {
    try {
      const gen = parseInt(req.params.gen)

      const memberCount = await query<{ count: number }>(
        'SELECT COUNT(*) as count FROM member_info WHERE generation = $1',
        [gen],
      )
      if (memberCount[0]?.count > 0) {
        return res.status(400).json({ code: 400, message: '该世代下有族员，无法删除' })
      }

      await execute('DELETE FROM generation_info WHERE generation = $1', [gen])
      res.json({ code: 200, message: '删除成功', data: null })
    } catch (error) {
      res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
    }
  })
})

app.get('/api/tree/ancestors/:id', async (req: VercelRequest, res: VercelResponse) => {
  await authMiddleware(req, res, async () => {
    try {
      const id = parseInt(req.params.id)
      const ancestors: Record<string, unknown>[] = []
      let currentId = id

      while (currentId) {
        const member = await queryOne<{ memberid: number; name: string; gender: string; fatherid: number | null; motherid: number | null }>(
          'SELECT memberid, name, gender, fatherid, motherid FROM member_info WHERE memberid = $1',
          [currentId],
        )
        if (!member) break
        ancestors.push(member)
        currentId = member.fatherid || member.motherid || 0
      }

      res.json({ code: 200, message: 'success', data: ancestors.reverse() })
    } catch (error) {
      res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
    }
  })
})

app.get('/api/tree/descendants/:id', async (req: VercelRequest, res: VercelResponse) => {
  await authMiddleware(req, res, async () => {
    try {
      const id = parseInt(req.params.id)
      
      async function getDescendants(memberId: number): Promise<Record<string, unknown>[]> {
        const children = await query<{ memberid: number; name: string; gender: string; generation: number }>(
          'SELECT memberid, name, gender, generation FROM member_info WHERE fatherid = $1 OR motherid = $1 ORDER BY birthdate',
          [memberId],
        )
        
        const result: Record<string, unknown>[] = []
        for (const child of children) {
          const grandchildren = await getDescendants(child.memberid)
          result.push({ ...child, children: grandchildren })
        }
        return result
      }

      const member = await queryOne<{ memberid: number; name: string; gender: string; generation: number }>(
        'SELECT memberid, name, gender, generation FROM member_info WHERE memberid = $1',
        [id],
      )
      if (!member) return res.status(404).json({ code: 404, message: '族员不存在' })

      const children = await getDescendants(id)
      res.json({ code: 200, message: 'success', data: { ...member, children } })
    } catch (error) {
      res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
    }
  })
})

app.get('/api/relations/siblings/:id', async (req: VercelRequest, res: VercelResponse) => {
  await authMiddleware(req, res, async () => {
    try {
      const id = parseInt(req.params.id)
      const member = await queryOne<{ fatherid: number | null; motherid: number | null }>(
        'SELECT fatherid, motherid FROM member_info WHERE memberid = $1',
        [id],
      )
      if (!member) return res.status(404).json({ code: 404, message: '族员不存在' })

      const siblings = await query(
        'SELECT * FROM member_info WHERE (fatherid = $1 OR motherid = $1) AND memberid != $2 ORDER BY birthdate',
        [member.fatherid || member.motherid, id],
      )

      res.json({ code: 200, message: 'success', data: siblings })
    } catch (error) {
      res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
    }
  })
})

app.post('/api/relations/bind-spouse', async (req: VercelRequest, res: VercelResponse) => {
  await authMiddleware(req, res, async () => {
    try {
      const { memberId, spouseId } = req.body

      const member = await queryOne('SELECT spouseid FROM member_info WHERE memberid = $1', [memberId])
      if (!member) return res.status(404).json({ code: 404, message: '族员不存在' })

      const spouse = await queryOne('SELECT spouseid FROM member_info WHERE memberid = $1', [spouseId])
      if (!spouse) return res.status(404).json({ code: 404, message: '配偶不存在' })

      if (member.spouseid) await execute('UPDATE member_info SET spouseid = NULL WHERE memberid = $1', [member.spouseid])
      if (spouse.spouseid) await execute('UPDATE member_info SET spouseid = NULL WHERE memberid = $1', [spouse.spouseid])

      await execute('UPDATE member_info SET spouseid = $1 WHERE memberid = $2', [spouseId, memberId])
      await execute('UPDATE member_info SET spouseid = $1 WHERE memberid = $2', [memberId, spouseId])

      res.json({ code: 200, message: '绑定成功', data: null })
    } catch (error) {
      res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
    }
  })
})

app.post('/api/relations/bind-child', async (req: VercelRequest, res: VercelResponse) => {
  await authMiddleware(req, res, async () => {
    try {
      const { childId, fatherId, motherId } = req.body

      const child = await queryOne('SELECT memberid FROM member_info WHERE memberid = $1', [childId])
      if (!child) return res.status(404).json({ code: 404, message: '子族员不存在' })

      if (fatherId) {
        const father = await queryOne('SELECT memberid FROM member_info WHERE memberid = $1', [fatherId])
        if (!father) return res.status(404).json({ code: 404, message: '父亲不存在' })
      }
      if (motherId) {
        const mother = await queryOne('SELECT memberid FROM member_info WHERE memberid = $1', [motherId])
        if (!mother) return res.status(404).json({ code: 404, message: '母亲不存在' })
      }

      await execute('UPDATE member_info SET fatherid = $1, motherid = $2 WHERE memberid = $3', [fatherId || null, motherId || null, childId])
      res.json({ code: 200, message: '绑定成功', data: null })
    } catch (error) {
      res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
    }
  })
})

app.post('/api/relations/bind-parent', async (req: VercelRequest, res: VercelResponse) => {
  await authMiddleware(req, res, async () => {
    try {
      const { memberId, fatherId, motherId } = req.body

      const member = await queryOne('SELECT memberid FROM member_info WHERE memberid = $1', [memberId])
      if (!member) return res.status(404).json({ code: 404, message: '族员不存在' })

      if (fatherId) {
        const father = await queryOne('SELECT memberid FROM member_info WHERE memberid = $1', [fatherId])
        if (!father) return res.status(404).json({ code: 404, message: '父亲不存在' })
      }
      if (motherId) {
        const mother = await queryOne('SELECT memberid FROM member_info WHERE memberid = $1', [motherId])
        if (!mother) return res.status(404).json({ code: 404, message: '母亲不存在' })
      }

      await execute('UPDATE member_info SET fatherid = $1, motherid = $2 WHERE memberid = $3', [fatherId || null, motherId || null, memberId])
      res.json({ code: 200, message: '绑定成功', data: null })
    } catch (error) {
      res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
    }
  })
})

app.get('/api/system/logs', async (req: VercelRequest, res: VercelResponse) => {
  await authMiddleware(req, res, async () => {
    try {
      const logs = await query('SELECT * FROM system_log ORDER BY log_time DESC LIMIT 100')
      res.json({ code: 200, message: 'success', data: logs })
    } catch (error) {
      res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
    }
  })
})

app.get('/api/system/statistics', async (req: VercelRequest, res: VercelResponse) => {
  await authMiddleware(req, res, async () => {
    try {
      const memberCount = await query<{ count: number }>('SELECT COUNT(*) as count FROM member_info')
      const generationCount = await query<{ count: number }>('SELECT COUNT(*) as count FROM generation_info')
      const maleCount = await query<{ count: number }>('SELECT COUNT(*) as count FROM member_info WHERE gender = $1', ['男'])
      const femaleCount = await query<{ count: number }>('SELECT COUNT(*) as count FROM member_info WHERE gender = $1', ['女'])

      res.json({
        code: 200,
        message: 'success',
        data: {
          totalMembers: memberCount[0]?.count ?? 0,
          totalGenerations: generationCount[0]?.count ?? 0,
          maleCount: maleCount[0]?.count ?? 0,
          femaleCount: femaleCount[0]?.count ?? 0,
        },
      })
    } catch (error) {
      res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
    }
  })
})

export default app

export const config = {
  api: {
    bodyParser: true,
    externalResolver: true,
  },
}