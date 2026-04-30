import request from './index'
import type { ApiResponse } from '../types'

export interface ParsedMember {
  name: string
  gender: string
  generation: number
  birthDate?: string | null
  deathDate?: string | null
  fatherName?: string | null
  motherName?: string | null
  spouseNames: string[]
  childrenCount: number
  remark?: string | null
  rawLine: string
}

export interface ParsedError {
  line: number
  content: string
  error: string
}

export interface ParsedResult {
  members: ParsedMember[]
  errors: ParsedError[]
}

export interface ImportResult {
  successCount: number
  failCount: number
  errors: ParsedError[]
}

export function uploadTxt(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return request.post<ApiResponse<ImportResult>>('/import/txt', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

export function previewTxt(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return request.post<ApiResponse<ParsedResult>>('/import/txt/preview', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}
