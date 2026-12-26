import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout'
import ProtectedRoute from './components/routing/ProtectedRoute'
import AdminRoute from './components/routing/AdminRoute'
import Dashboard from './pages/dashboard/Dashboard'
import { useAuthStore } from './context/AuthStore'

const Landing = lazy(() => import('./pages/landing/Landing'))
const Welcome = lazy(() => import('./pages/welcome/Welcome'))
const Login = lazy(() => import('./pages/auth/Login'))
const Register = lazy(() => import('./pages/auth/Register'))
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'))
const Offers = lazy(() => import('./pages/offers/Offers'))
const Compare = lazy(() => import('./pages/compare/Compare'))
const Calendar = lazy(() => import('./pages/calendar/Calendar'))
const Cards = lazy(() => import('./pages/cards/Cards'))
const Reminders = lazy(() => import('./pages/reminders/Reminders'))
const Savings = lazy(() => import('./pages/savings/Savings'))
const Settings = lazy(() => import('./pages/settings/Settings'))
const Trackers = lazy(() => import('./pages/trackers/Trackers'))
const TrackerForm = lazy(() => import('./pages/trackers/TrackerForm'))
const TrackerDetails = lazy(() => import('./pages/trackers/TrackerDetails'))
const Alerts = lazy(() => import('./pages/alerts/Alerts'))
const BankSources = lazy(() => import('./pages/admin/BankSources'))
const UserManagement = lazy(() => import('./pages/admin/UserManagement'))
const ApiDocs = lazy(() => import('./pages/admin/ApiDocs'))
const NotFound = lazy(() => import('./pages/NotFound'))

export default function App() {
  const token = useAuthStore(s => s.token)
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path='/login' element={<Login />} />
        <Route path='/register' element={<Register />} />
        <Route path='/reset-password' element={<ResetPassword />} />
        <Route path='/' element={token ? <Navigate to='/dashboard' replace /> : <Landing />} />
        <Route element={<ProtectedRoute token={token} />}>
          <Route element={<AppLayout />}>
            <Route path='/dashboard' element={<Dashboard />} />
            <Route path='/welcome' element={<Welcome />} />
            <Route path='/offers' element={<Offers />} />
            <Route path='/compare' element={<Compare />} />
            <Route path='/calendar' element={<Calendar />} />
            <Route path='/cards' element={<Cards />} />
            <Route path='/reminders' element={<Reminders />} />
            <Route path='/savings' element={<Savings />} />
            <Route path='/settings' element={<Settings />} />
            <Route path='/trackers' element={<Trackers />} />
            <Route path='/trackers/new' element={<TrackerForm />} />
            <Route path='/trackers/:id' element={<TrackerDetails />} />
            <Route path='/trackers/:id/edit' element={<TrackerForm />} />
            <Route path='/alerts' element={<Alerts />} />
            <Route path='/config' element={<Navigate to='/settings' replace />} />
            <Route element={<AdminRoute />}>
              <Route path='/admin/banks' element={<BankSources />} />
              <Route path='/admin/users' element={<UserManagement />} />
              <Route path='/api-docs' element={<ApiDocs />} />
            </Route>
          </Route>
        </Route>
        <Route path='*' element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}
