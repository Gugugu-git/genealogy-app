import { useState, useCallback } from 'react'
import type { UserInfo } from '../types'

export function useAuth() {
  const [user, setUser] = useState<UserInfo | null>(null)
  const [loading, setLoading] = useState(false)

  const login = useCallback(async (_username: string, _password: string) => {
    setLoading(true)
    try {
      return true
    } finally {
      setLoading(false)
    }
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('token')
    setUser(null)
  }, [])

  return { user, loading, login, logout }
}
