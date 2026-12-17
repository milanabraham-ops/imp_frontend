import { Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import PageLoadingScreen from '../common/PageLoadingScreen'

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()

  if (loading) return <PageLoadingScreen />
  if (!user) return <Navigate to="/login" replace />
  if (user.mustChangePassword) return <Navigate to="/change-password" replace />
  return children
}
