import { Routes, Route, Navigate } from 'react-router-dom'
import { AppLayout } from './components/AppLayout'
import {
  LoginPage,
  RegisterPage,
  AuthGuard,
  UserManagePage,
} from './modules/auth'
import { TreePage } from './modules/tree'
import { MemberListPage, MemberDetailPage, MemberFormPage } from './modules/member'
import { RelationManagePage } from './modules/relation'
import { GenerationManagePage, GenerationMembersPage } from './modules/generation'
import { ImportPage } from './modules/import'
import {
  DashboardPage,
  LogManagePage,
  LogDetail,
  BackupManagePage,
} from './modules/system'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        path="/"
        element={
          <AuthGuard>
            <AppLayout />
          </AuthGuard>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="tree" element={<TreePage />} />
        <Route path="members" element={<MemberListPage />} />
        <Route path="members/new" element={<MemberFormPage />} />
        <Route path="members/:id" element={<MemberDetailPage />} />
        <Route path="members/:id/edit" element={<MemberFormPage />} />
        <Route path="relations" element={<RelationManagePage />} />
        <Route path="generations" element={<GenerationManagePage />} />
        <Route path="generations/:genId/members" element={<GenerationMembersPage />} />
        <Route path="import" element={<ImportPage />} />
        <Route
          path="system/logs"
          element={
            <AuthGuard requiredRole="管理员">
              <LogManagePage />
            </AuthGuard>
          }
        />
        <Route
          path="system/logs/:id"
          element={
            <AuthGuard requiredRole="管理员">
              <LogDetail />
            </AuthGuard>
          }
        />
        <Route
          path="system/backups"
          element={
            <AuthGuard requiredRole="管理员">
              <BackupManagePage />
            </AuthGuard>
          }
        />
        <Route
          path="users"
          element={
            <AuthGuard requiredRole="管理员">
              <UserManagePage />
            </AuthGuard>
          }
        />
      </Route>
    </Routes>
  )
}

export default App
