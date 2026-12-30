import { Route, Routes } from 'react-router-dom'
import './admin.css'
import { AdminProvider } from './context/AdminContext'
import { AdminLayout } from './layout/AdminLayout'
import { AdminOverviewPage } from './pages/AdminOverviewPage'
import { LiveOperationsPage } from './pages/LiveOperationsPage'
import { UsersPage } from './pages/UsersPage'
import { UserDetailPage } from './pages/UserDetailPage'
import { SessionsDevicesPage } from './pages/SessionsDevicesPage'
import { IpManagementPage } from './pages/IpManagementPage'
import { CharactersAdminPage } from './pages/CharactersAdminPage'
import { GamesAdminPage } from './pages/GamesAdminPage'
import { GameAdminDetailPage } from './pages/GameAdminDetailPage'
import { LogExplorerPage } from './pages/LogExplorerPage'
import {
  ApiTracingPage,
  ErrorsIncidentsPage,
  EventExplorerPage,
} from './pages/ObservabilityPages'
import { InfrastructurePage, SecurityCenterPage } from './pages/InfraSecurityPages'
import {
  CmsModerationPage,
  OpsGovernancePage,
  RbacAuditPage,
} from './pages/GovernancePages'

export default function AdminApp() {
  return (
    <AdminProvider>
      <Routes>
        <Route element={<AdminLayout />}>
          <Route index element={<AdminOverviewPage />} />
          <Route path="live" element={<LiveOperationsPage />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="users/:userId" element={<UserDetailPage />} />
          <Route path="sessions" element={<SessionsDevicesPage />} />
          <Route path="ip-center" element={<IpManagementPage />} />
          <Route path="characters" element={<CharactersAdminPage />} />
          <Route path="games" element={<GamesAdminPage />} />
          <Route path="games/:gameId" element={<GameAdminDetailPage />} />
          <Route path="logs" element={<LogExplorerPage />} />
          <Route path="events" element={<EventExplorerPage />} />
          <Route path="errors" element={<ErrorsIncidentsPage />} />
          <Route path="api" element={<ApiTracingPage />} />
          <Route path="infrastructure" element={<InfrastructurePage />} />
          <Route path="security" element={<SecurityCenterPage />} />
          <Route path="rbac" element={<RbacAuditPage />} />
          <Route path="cms" element={<CmsModerationPage />} />
          <Route path="ops" element={<OpsGovernancePage />} />
          <Route path="*" element={<AdminOverviewPage />} />
        </Route>
      </Routes>
    </AdminProvider>
  )
}
