import request from './index'
import type { ApiResponse, PageResult, SystemLog, BackupLog, DashboardStats, LogQuery } from '../types'

export async function getLogs(params?: LogQuery) {
  const response = await request.get<ApiResponse<PageResult<SystemLog>>>('/system/logs', { params })
  return response.data
}

export async function getLogById(id: number) {
  const response = await request.get<ApiResponse<SystemLog>>(`/system/logs/${id}`)
  return response.data
}

export async function createBackup(data: { fileName: string; fileSize: number }) {
  const response = await request.post<ApiResponse<{ backupId: number }>>('/system/backup', data)
  return response.data
}

export async function getBackups() {
  const response = await request.get<ApiResponse<BackupLog[]>>('/system/backups')
  return response.data
}

export async function getStats() {
  const response = await request.get<ApiResponse<DashboardStats>>('/system/stats')
  return response.data
}
