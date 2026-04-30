import request from './index'
import type { ApiResponse, LoginResponse, AuthUser, UserListItem } from '../types'

export async function login(data: { username: string; password: string }) {
  const response = await request.post<ApiResponse<LoginResponse>>('/auth/login', data)
  return response.data
}

export async function register(data: { username: string; password: string }) {
  const response = await request.post<ApiResponse<{ userId: number }>>('/auth/register', data)
  return response.data
}

export async function getMe() {
  const response = await request.get<ApiResponse<AuthUser>>('/auth/me')
  return response.data
}

export async function getUsers() {
  const response = await request.get<ApiResponse<UserListItem[]>>('/auth/users')
  return response.data
}

export async function updateUserRole(userId: number, roleId: number) {
  const response = await request.put<ApiResponse<null>>(`/auth/users/${userId}/role`, { roleId })
  return response.data
}

export async function deleteUser(userId: number) {
  const response = await request.delete<ApiResponse<null>>(`/auth/users/${userId}`)
  return response.data
}
