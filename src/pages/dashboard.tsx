import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export function DashboardPage() {
  const { user } = useAuth();

  switch (user?.role) {
    case 'super_admin':
      return <Navigate to="/schools" replace />;
    case 'school_admin':
      return <Navigate to="/admin" replace />;
    case 'teacher':
      return <Navigate to="/teaching" replace />;
    case 'student':
      return <Navigate to="/student" replace />;
    case 'parent':
      return <Navigate to="/family" replace />;
    default:
      return <Navigate to="/account" replace />;
  }
}
