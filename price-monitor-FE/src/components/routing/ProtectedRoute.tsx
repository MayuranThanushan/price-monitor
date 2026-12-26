import { Navigate, Outlet, useLocation } from 'react-router-dom'

// Remembers where the visitor was going, so a link in a reminder still opens after sign-in.
export default function ProtectedRoute({ token }: { token: string | null }) {
  const l = useLocation()
  return token ? <Outlet /> : <Navigate to='/login' replace state={{ from: l.pathname + l.search }} />
}
