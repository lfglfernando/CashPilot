
import { Navigate, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { getAccessToken } from "../services/authStorage";

interface ProtectedRouteProps {
  children: ReactNode;
}

function ProtectedRoute({ children }: ProtectedRouteProps) {
  const location = useLocation();

  const token = getAccessToken();

  if (!token) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  return <>{children}</>;
}

export default ProtectedRoute;
