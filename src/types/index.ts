export interface ApiResponse<T = unknown> {
  code: number
  message: string
  data: T
}

export interface PageParams {
  page: number
  pageSize: number
}

export interface PageResult<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}

export interface UserInfo {
  id: number
  username: string
  nickname: string
  avatar?: string
  role: 'admin' | 'editor' | 'viewer'
}

export interface AuthUser {
  userId: number
  username: string
  roleId: number
  roleName: string
  permissions: string | null
}

export interface LoginRequest {
  username: string
  password: string
}

export interface LoginResponse {
  token: string
  user: AuthUser
}

export interface RegisterRequest {
  username: string
  password: string
}

export interface UserListItem {
  userId: number
  username: string
  roleId: number
  roleName: string
  status: number
  createTime: string
}

export interface MemberInfo {
  memberId: number
  name: string
  gender: string
  generation: number
  birthDate?: string | null
  deathDate?: string | null
  fatherId?: number | null
  motherId?: number | null
  spouseId?: number | null
  children?: string | null
  remark?: string | null
}

export interface MemberQuery {
  keyword?: string | undefined
  generation?: number | undefined
  gender?: string | undefined
  page?: number | undefined
  pageSize?: number | undefined
}

export interface MemberCreateData {
  name: string
  gender: string
  generation: number
  birthDate?: string | undefined
  deathDate?: string | undefined
  fatherId?: number | undefined
  motherId?: number | undefined
  spouseId?: number | undefined
  remark?: string | undefined
}

export interface MemberUpdateData {
  name?: string | undefined
  gender?: string | undefined
  generation?: number | undefined
  birthDate?: string | undefined
  deathDate?: string | undefined
  fatherId?: number | undefined
  motherId?: number | undefined
  spouseId?: number | undefined
  remark?: string | undefined
}

export interface GenerationRule {
  genId: number
  generation: number
  character: string
  description?: string | undefined
  createTime: string
}

export interface Relation {
  id: number
  memberId: number
  relatedMemberId: number
  relationType: 'parent' | 'spouse' | 'child' | 'sibling'
}

export interface TreeNode extends Omit<MemberInfo, 'children'> {
  children?: TreeNode[]
  spouse?: MemberInfo
}

export interface SystemLog {
  logId: number
  userId: number | null
  username?: string
  action: string
  target: string | null
  detail: string | null
  createTime: string
}

export interface BackupLog {
  backupId: number
  fileName: string
  fileSize: number
  operatorId: number | null
  operatorName?: string
  createTime: string
}

export interface DashboardStats {
  totalMembers: number
  totalGenerations: number
  totalUsers: number
  todayLogs: number
  recentLogs: SystemLog[]
}

export interface LogQuery {
  page?: number
  pageSize?: number
  userId?: number
  action?: string
  startDate?: string
  endDate?: string
}
