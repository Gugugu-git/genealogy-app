import request from './index'
import type { ApiResponse, MemberInfo } from '../types'

export interface RelationGraph {
  member: MemberInfo
  spouse: MemberInfo | null
  father: MemberInfo | null
  mother: MemberInfo | null
  children: MemberInfo[]
  siblings: MemberInfo[]
}

export interface BindSpouseData {
  memberId: number
  spouseId: number
}

export interface BindParentData {
  memberId: number
  parentId: number
  role: 'father' | 'mother'
}

export interface BindChildData {
  memberId: number
  childId: number
  role: 'father' | 'mother'
}

export interface ReorderSiblingsData {
  memberId: number
  siblingIds: number[]
}

export function getRelationGraph(memberId: number) {
  return request.get<ApiResponse<RelationGraph>>(`/relations/graph/${memberId}`)
}

export function bindSpouse(data: BindSpouseData) {
  return request.post<ApiResponse<null>>('/relations/spouse', data)
}

export function unbindSpouse(memberId: number) {
  return request.delete<ApiResponse<null>>(`/relations/spouse/${memberId}`)
}

export function bindParent(data: BindParentData) {
  return request.post<ApiResponse<null>>('/relations/parent', data)
}

export function bindChild(data: BindChildData) {
  return request.post<ApiResponse<null>>('/relations/child', data)
}

export function reorderSiblings(data: ReorderSiblingsData) {
  return request.put<ApiResponse<null>>('/relations/siblings/reorder', data)
}
