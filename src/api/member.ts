import request from './index'
import type { ApiResponse, PageResult, MemberInfo, MemberQuery, MemberCreateData, MemberUpdateData } from '../types'

export function getMembers(params: MemberQuery) {
  return request.get<ApiResponse<PageResult<MemberInfo>>>('/members', { params })
}

export function getMemberById(id: number) {
  return request.get<ApiResponse<MemberInfo>>(`/members/${id}`)
}

export function createMember(data: MemberCreateData) {
  return request.post<ApiResponse<{ memberId: number }>>('/members', data)
}

export function updateMember(id: number, data: MemberUpdateData) {
  return request.put<ApiResponse<null>>(`/members/${id}`, data)
}

export function deleteMember(id: number) {
  return request.delete<ApiResponse<null>>(`/members/${id}`)
}

export function getMemberChildren(id: number) {
  return request.get<ApiResponse<MemberInfo[]>>(`/members/${id}/children`)
}

export function getMemberSpouse(id: number) {
  return request.get<ApiResponse<MemberInfo | null>>(`/members/${id}/spouse`)
}

export function getMembersByGeneration(gen: number) {
  return request.get<ApiResponse<MemberInfo[]>>(`/members/generation/${gen}`)
}

export function getMemberParents(id: number) {
  return request.get<ApiResponse<{ father: MemberInfo | null; mother: MemberInfo | null }>>(`/members/${id}/parents`)
}

export interface ImportError {
  line: number
  content: string
  error: string
}

export interface ImportMembersResult {
  successCount: number
  failCount: number
  errors: ImportError[]
}

export function importMembers(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return request.post<ApiResponse<ImportMembersResult>>('/members/import', formData)
}

export async function exportMembers(format: 'json' | 'csv') {
  const token = localStorage.getItem('token')
  const apiBase = import.meta.env['VITE_API_BASE_URL'] || ''
  const res = await fetch(`${apiBase}/api/members/export?format=${format}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!res.ok) {
    throw new Error('导出失败')
  }
  const blob = await res.blob()
  const disposition = res.headers.get('Content-Disposition') || ''
  const filenameMatch = disposition.match(/filename="?(.+?)"?$/)
  const filename = filenameMatch ? filenameMatch[1]! : `members.${format}`
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
