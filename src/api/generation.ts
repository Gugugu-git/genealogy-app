import request from './index'
import type { ApiResponse, GenerationRule, MemberInfo } from '../types'

export function getGenerations() {
  return request.get<ApiResponse<GenerationRule[]>>('/generations')
}

export function createGeneration(data: {
  generation: number
  character: string
  description?: string | undefined
}) {
  return request.post<ApiResponse<GenerationRule>>('/generations', data)
}

export function updateGeneration(genId: number, data: {
  generation?: number | undefined
  character?: string | undefined
  description?: string | undefined
}) {
  return request.put<ApiResponse<GenerationRule>>(`/generations/${genId}`, data)
}

export function deleteGeneration(genId: number) {
  return request.delete<ApiResponse<null>>(`/generations/${genId}`)
}

export function sortMembers(genId: number) {
  return request.post<ApiResponse<MemberInfo[]>>(`/generations/${genId}/sort`)
}

export function getMembersByGeneration(genId: number) {
  return request.get<ApiResponse<MemberInfo[]>>(`/generations/${genId}/members`)
}