import { app } from './_base'
import { query, queryOne, insertReturning, execute } from './db'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env['JWT_SECRET'] || 'default-secret-key'
const JWT_EXPIRES_IN = process.env['JWT_EXPIRES_IN'] || '7d'

interface UserInfo {
  userId: number
  username: string
  password: string
  roleId: number
  status: number
  createTime: Date
}

interface RoleInfo {
  roleId: number
  roleName: string
  permissions: string | null
}

interface AuthUser {
  userId: number
  username: string
  roleId: number
  roleName: string
  permissions: string | null
}

app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body
    
    const users = await query<UserInfo>(
      'SELECT userid, username, password, roleid, status, createtime FROM user_info WHERE username = $1',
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

    const roles = await query<RoleInfo>(
      'SELECT roleid, rolename, permissions FROM role_info WHERE roleid = $1',
      [user.roleId],
    )
    const role = roles[0]

    const token = jwt.sign(
      {
        userId: user.userId,
        username: user.username,
        roleId: user.roleId,
        roleName: role.roleName,
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN },
    )

    res.json({
      code: 200,
      message: '登录成功',
      data: {
        token,
        user: {
          userId: user.userId,
          username: user.username,
          roleId: user.roleId,
          roleName: role.roleName,
          permissions: role.permissions,
        },
      },
    })
  } catch (error) {
    res.status(500).json({ code: 500, message: '服务器内部错误', error: String(error) })
  }
})

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

export default app
