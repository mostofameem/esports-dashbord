import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuth } from "@/context/AuthContext";

/**
 * Route gate for the {@code /admin/**} section.
 *
 * <p>If the visitor has no token in storage, redirect to {@code /login} with
 * the original destination in {@code state.from} so a successful login can
 * send them back. Role checks can be layered here later (e.g. block non-admin
 * tokens) but the backend enforces the real authorisation.
 */
export function ProtectedRoute() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }
  return <Outlet />;
}
