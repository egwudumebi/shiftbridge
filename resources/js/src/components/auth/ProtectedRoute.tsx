import { ReactNode, useContext } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { AuthContext, UserRole } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
}

export const ProtectedRoute = ({ children, allowedRoles }: ProtectedRouteProps) => {
  const authContext = useContext(AuthContext);
  const isAuthenticated = authContext?.isAuthenticated ?? false;
  const role = authContext?.role ?? null;
  const isLoading = authContext?.isLoading ?? true;
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 animate-spin text-accent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth?mode=login" state={{ from: location }} replace />;
  }

  if (allowedRoles && role) {
    // super_admin has access to admin routes
    const effectiveRole = role === 'super_admin' ? 'admin' : role;
    if (!allowedRoles.includes(role) && !allowedRoles.includes(effectiveRole as UserRole)) {
      // Redirect to their appropriate dashboard
      const dashboard = role === 'employer' ? '/employer' : 
        (role === 'admin' || role === 'super_admin') ? '/admin' : '/worker';
      return <Navigate to={dashboard} replace />;
    }
  }

  return <>{children}</>;
};
