import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { ReactNode } from 'react'

interface ProctorRouteProps {
  children: ReactNode
}

const ProctorRoute: React.FC<ProctorRouteProps> = ({ children }) => {
  const { isAuthenticated, user } = useAuth()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (user?.role !== 'PROCTOR') {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

export default ProctorRoute

