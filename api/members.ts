import { app } from './_base'
import { query, queryOne, insertReturning, execute } from './db'
import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env['JWT_SECRET'] || 'default-secret-key'

interface MemberInfo {
  memberId: number
  name: string
  gender: string
  generation: number
  birthDate: string | null
  deathDate: string | null
  fatherId: number | null
  motherId: number | null
  spouseId: number | null
  remark: string | null
}

interface MemberQuery {
  page?: number
  pageSize?: number
  keyword?: string
  generation?: number
  gender?: string
}

app.use('/api/members', async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '')
    if (!token) {
      return res.status(401).json({ code: 401, message: '未登录' })
    }
    
    jwt.verify(token, JWT_SECRET)
    next()
  } catch {
    return res.status(401).json({ code: 401, message: 'token 无效' })
  }
})

app.get('/api/members', async (req, res) => {
  try {
    const queryParams: MemberQuery = req.query as MemberQuery
    const page = queryParams.page || 1
    const pageSize = queryParams.pageSize || 10
    const offset = (page - 1) * pageSize

    let sql = 'SELECT * FROM member_info'
    const params: unknown[] = []
    let paramIndex = 1

    const conditions: string[] = []
    if (queryParams.keyword) {
      conditions.push(`name LIKE $${paramIndex++}`)
      params.push(`%${queryParams.keyword}%`)
    }
    if (queryParams.generation !== undefined && queryParams.generation !== null) {
      conditions.push(`generation = $${paramIndex++}`)
      params.push(queryParams.generation)
    }
    if (queryParams.gender) {
      conditions.push(`gender = $${paramIndex++}`)
      params.push(queryParams.gender)
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ')
    }

    const countSql = sql.replace('SELECT *', 'SELECT COUNT(*) as total')
    const countResult = await query<{ total: number }>(countSql, params)
    const total = countResult[0]?.total ?? 0

    sql += ` ORDER BY generation, name OFFSET $${paramIndex} LIMIT $${paramIndex + 1}`
    params.push(offset, pageSize)

    const list = await query<MemberInfo>(sql, params)

    res.json({
      code: 200,
      message: 'success',
      data: { list, total, page, pageSize },
    })
  } catch (error) {
    res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
  }
})

app.get('/api/members/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id)
    const member = await queryOne<MemberInfo>(
      'SELECT * FROM member_info WHERE memberid = $1',
      [id],
    )

    if (!member) {
      return res.status(404).json({ code: 404, message: '族员不存在' })
    }

    res.json({ code: 200, message: 'success', data: member })
  } catch (error) {
    res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
  }
})

app.post('/api/members', async (req, res) => {
  try {
    const { name, gender, generation, birthDate, deathDate, fatherId, motherId, spouseId, remark } = req.body

    if (!name) {
      return res.status(400).json({ code: 400, message: '姓名不能为空' })
    }
    if (gender !== '男' && gender !== '女') {
      return res.status(400).json({ code: 400, message: '性别必须为男或女' })
    }
    if (!generation || generation < 1) {
      return res.status(400).json({ code: 400, message: '世代必须大于0' })
    }

    const result = await insertReturning<{ memberid: number }>(
      'INSERT INTO member_info (name, gender, generation, birthdate, deathdate, fatherid, motherid, spouseid, remark) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING memberid',
      [name, gender, generation, birthDate || null, deathDate || null, fatherId || null, motherId || null, spouseId || null, remark || null],
    )

    const memberId = result.memberid

    if (spouseId) {
      await execute(
        'UPDATE member_info SET spouseid = $1 WHERE memberid = $2',
        [memberId, spouseId],
      )
    }

    res.json({ code: 200, message: '创建成功', data: { memberId } })
  } catch (error) {
    res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
  }
})

export default app
