import request from './index'
import type { ApiResponse, TreeNode } from '../types'

export interface TreeDataResult {
  tree: TreeNode[]
  generations: number[]
}

export function getTree() {
  return request.get<ApiResponse<TreeDataResult>>('/tree')
}

export function getTreeByGeneration(gen: number) {
  return request.get<ApiResponse<TreeDataResult>>(`/tree/generation/${gen}`)
}

export function getAncestors(id: number) {
  return request.get<ApiResponse<TreeNode[]>>(`/tree/${id}/ancestors`)
}

export function getDescendants(id: number) {
  return request.get<ApiResponse<TreeNode[]>>(`/tree/${id}/descendants`)
}
