import { Navigate, useLocation } from 'react-router-dom';
import { getUser } from '../lib/api';

// UI guard only. The API enforces the same rules on every request.
const ProtectedRoute = ({ role, children }) => {
  const location = useLocation();
  const user = getUser();
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
};

export default ProtectedRoute;
